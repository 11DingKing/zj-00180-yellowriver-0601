const express = require("express");
const db = require("../db");
const dayjs = require("dayjs");
const {
  authenticateToken,
  requireRoles,
  applyDataScope,
} = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticateToken, applyDataScope, (req, res) => {
  const { page = 1, pageSize = 20, status, caseId, overdue } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT r.*, 
           c.caseNumber,
           c.title as caseTitle,
           court.name as courtName
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    LEFT JOIN courts court ON c.courtId = court.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    sql += " AND r.status = ?";
    params.push(status);
  }
  if (caseId) {
    sql += " AND r.caseId = ?";
    params.push(caseId);
  }
  if (overdue === "true") {
    sql += " AND r.deadline < ? AND r.status NOT IN ('completed', 'verified')";
    params.push(dayjs().format("YYYY-MM-DD"));
  }

  if (req.dataScope.type === "court") {
    sql += " AND c.courtId = ?";
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === "none") {
    return res.json({
      restorations: [],
      total: 0,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  const countSql = sql.replace(
    "SELECT r.*, c.caseNumber, c.title as caseTitle, court.name as courtName",
    "SELECT COUNT(*) as total",
  );
  const { total } = db.prepare(countSql).get(...params);

  sql += " ORDER BY r.deadline ASC LIMIT ? OFFSET ?";
  params.push(parseInt(pageSize), offset);

  const restorations = db.prepare(sql).all(...params);

  res.json({
    restorations,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize),
  });
});

router.get("/:id", authenticateToken, applyDataScope, (req, res) => {
  const restoration = db
    .prepare(
      `
    SELECT r.*, 
           c.caseNumber,
           c.title as caseTitle,
           court.name as courtName,
           u.name as judgeName
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    LEFT JOIN courts court ON c.courtId = court.id
    LEFT JOIN users u ON c.judgeId = u.id
    WHERE r.id = ?
  `,
    )
    .get(req.params.id);

  if (!restoration) {
    return res.status(404).json({ error: "修复记录不存在" });
  }

  if (req.dataScope.type === "court") {
    const caseData = db
      .prepare("SELECT courtId FROM cases WHERE id = ?")
      .get(restoration.caseId);
    if (caseData.courtId !== req.dataScope.courtId) {
      return res.status(403).json({ error: "权限不足" });
    }
  }

  res.json(restoration);
});

router.post(
  "/",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const { caseId, type, location, area, amount, deadline, description } =
      req.body;

    const caseData = db.prepare("SELECT * FROM cases WHERE id = ?").get(caseId);
    if (!caseData) {
      return res.status(404).json({ error: "案件不存在" });
    }

    if (req.user.role === "judge" && caseData.courtId !== req.user.courtId) {
      return res.status(403).json({ error: "权限不足" });
    }

    const info = db
      .prepare(
        `
    INSERT INTO restorations (caseId, type, location, area, amount, deadline, status, description)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
  `,
      )
      .run(caseId, type, location, area, amount, deadline, description);

    db.prepare(
      `
    UPDATE cases SET status = 'restoration', updatedAt = ? WHERE id = ?
  `,
    ).run(dayjs().format("YYYY-MM-DD HH:mm:ss"), caseId);

    db.prepare(
      `
    INSERT INTO case_progress (caseId, status, description, operatorId)
    VALUES (?, 'restoration', '进入生态修复阶段', ?)
  `,
    ).run(caseId, req.user.id);

    res.json({ id: info.lastInsertRowid, message: "修复记录创建成功" });
  },
);

router.put(
  "/:id/payment",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const { paidAmount } = req.body;
    const restorationId = req.params.id;

    const restoration = db
      .prepare("SELECT * FROM restorations WHERE id = ?")
      .get(restorationId);
    if (!restoration) {
      return res.status(404).json({ error: "修复记录不存在" });
    }

    const caseData = db
      .prepare("SELECT courtId FROM cases WHERE id = ?")
      .get(restoration.caseId);
    if (req.user.role === "judge" && caseData.courtId !== req.user.courtId) {
      return res.status(403).json({ error: "权限不足" });
    }

    const newPaidAmount = (restoration.paidAmount || 0) + paidAmount;
    const status =
      newPaidAmount >= restoration.amount ? "completed" : restoration.status;

    db.prepare(
      `
    UPDATE restorations 
    SET paidAmount = ?, paidAt = ?, status = ?, updatedAt = ?
    WHERE id = ?
  `,
    ).run(
      newPaidAmount,
      dayjs().format("YYYY-MM-DD HH:mm:ss"),
      status,
      dayjs().format("YYYY-MM-DD HH:mm:ss"),
      restorationId,
    );

    if (status === "completed") {
      db.prepare(
        `
      UPDATE warnings SET handled = 1, handledAt = ?, handlerId = ?
      WHERE type = 'restoration_overdue' AND relatedId = ?
    `,
      ).run(dayjs().format("YYYY-MM-DD HH:mm:ss"), req.user.id, restorationId);
    }

    res.json({ message: "赔偿金额更新成功" });
  },
);

router.put(
  "/:id/verify",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const restorationId = req.params.id;

    const restoration = db
      .prepare("SELECT * FROM restorations WHERE id = ?")
      .get(restorationId);
    if (!restoration) {
      return res.status(404).json({ error: "修复记录不存在" });
    }

    const caseData = db
      .prepare("SELECT courtId FROM cases WHERE id = ?")
      .get(restoration.caseId);
    if (req.user.role === "judge" && caseData.courtId !== req.user.courtId) {
      return res.status(403).json({ error: "权限不足" });
    }

    db.prepare(
      `
    UPDATE restorations 
    SET status = 'verified', verifiedDate = ?, updatedAt = ?
    WHERE id = ?
  `,
    ).run(
      dayjs().format("YYYY-MM-DD HH:mm:ss"),
      dayjs().format("YYYY-MM-DD HH:mm:ss"),
      restorationId,
    );

    db.prepare(
      `
    UPDATE cases SET status = 'closed', updatedAt = ? WHERE id = ?
  `,
    ).run(dayjs().format("YYYY-MM-DD HH:mm:ss"), restoration.caseId);

    db.prepare(
      `
    INSERT INTO case_progress (caseId, status, description, operatorId)
    VALUES (?, 'completed', '生态修复验收通过，案件结案', ?)
  `,
    ).run(restoration.caseId, req.user.id);

    res.json({ message: "修复验收通过" });
  },
);

module.exports = router;
