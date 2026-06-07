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
  const { page = 1, pageSize = 20, status, type, courtId, keyword } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT c.*, 
           court.name as courtName, 
           u.name as judgeName,
           r.id as restorationId,
           r.status as restorationStatus
    FROM cases c
    LEFT JOIN courts court ON c.courtId = court.id
    LEFT JOIN users u ON c.judgeId = u.id
    LEFT JOIN restorations r ON c.id = r.caseId
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    sql += " AND c.status = ?";
    params.push(status);
  }
  if (type) {
    sql += " AND c.type = ?";
    params.push(type);
  }
  if (courtId) {
    sql += " AND c.courtId = ?";
    params.push(courtId);
  }
  if (keyword) {
    sql +=
      " AND (c.caseNumber LIKE ? OR c.title LIKE ? OR c.plaintiff LIKE ? OR c.defendant LIKE ?)";
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }

  if (req.dataScope.type === "court") {
    sql += " AND c.courtId = ?";
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === "none") {
    return res.json({
      cases: [],
      total: 0,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  const countSql = sql.replace(
    "SELECT c.*, court.name as courtName, u.name as judgeName, r.id as restorationId, r.status as restorationStatus",
    "SELECT COUNT(*) as total",
  );
  const { total } = db.prepare(countSql).get(...params);

  sql += " ORDER BY c.filingDate DESC LIMIT ? OFFSET ?";
  params.push(parseInt(pageSize), offset);

  const cases = db.prepare(sql).all(...params);

  res.json({
    cases,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize),
  });
});

router.get("/:id", authenticateToken, applyDataScope, (req, res) => {
  const caseData = db
    .prepare(
      `
    SELECT c.*, 
           court.name as courtName, 
           u.name as judgeName,
           clue.title as clueTitle
    FROM cases c
    LEFT JOIN courts court ON c.courtId = court.id
    LEFT JOIN users u ON c.judgeId = u.id
    LEFT JOIN clues clue ON c.clueId = clue.id
    WHERE c.id = ?
  `,
    )
    .get(req.params.id);

  if (!caseData) {
    return res.status(404).json({ error: "案件不存在" });
  }

  if (
    req.dataScope.type === "court" &&
    caseData.courtId !== req.dataScope.courtId
  ) {
    return res.status(403).json({ error: "权限不足" });
  }

  const progress = db
    .prepare(
      `
    SELECT cp.*, u.name as operatorName
    FROM case_progress cp
    LEFT JOIN users u ON cp.operatorId = u.id
    WHERE cp.caseId = ?
    ORDER BY cp.createdAt ASC
  `,
    )
    .all(req.params.id);

  const restoration = db
    .prepare(
      `
    SELECT * FROM restorations WHERE caseId = ?
  `,
    )
    .get(req.params.id);

  res.json({ ...caseData, progress, restoration });
});

router.post(
  "/",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const {
      caseNumber,
      title,
      type,
      courtId,
      plaintiff,
      defendant,
      amount,
      filingDate,
      description,
      clueId,
    } = req.body;

    const existing = db
      .prepare("SELECT id FROM cases WHERE caseNumber = ?")
      .get(caseNumber);
    if (existing) {
      return res.status(400).json({ error: "案号已存在" });
    }

    const info = db
      .prepare(
        `
    INSERT INTO cases (caseNumber, title, type, status, courtId, plaintiff, defendant, amount, filingDate, description, clueId, judgeId)
    VALUES (?, ?, ?, 'filing', ?, ?, ?, ?, ?, ?, ?, ?)
  `,
      )
      .run(
        caseNumber,
        title,
        type,
        courtId,
        plaintiff,
        defendant,
        amount,
        filingDate,
        description,
        clueId,
        req.user.id,
      );

    db.prepare(
      `
    INSERT INTO case_progress (caseId, status, description, operatorId)
    VALUES (?, 'filing', '案件立案', ?)
  `,
    ).run(info.lastInsertRowid, req.user.id);

    if (clueId) {
      db.prepare(
        "UPDATE clues SET status = ?, caseId = ?, handledAt = ? WHERE id = ?",
      ).run(
        "filed",
        info.lastInsertRowid,
        dayjs().format("YYYY-MM-DD HH:mm:ss"),
        clueId,
      );
    }

    res.json({ id: info.lastInsertRowid, message: "案件创建成功" });
  },
);

router.put(
  "/:id/status",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const { status, remark } = req.body;
    const caseId = req.params.id;

    const caseData = db.prepare("SELECT * FROM cases WHERE id = ?").get(caseId);
    if (!caseData) {
      return res.status(404).json({ error: "案件不存在" });
    }

    if (req.user.role === "judge" && caseData.courtId !== req.user.courtId) {
      return res.status(403).json({ error: "权限不足" });
    }

    const updateFields = [];
    const params = [];

    if (status === "assigned") {
      updateFields.push("judgeId = ?");
      params.push(req.user.id);
    } else if (status === "hearing") {
      updateFields.push("hearingDate = ?");
      params.push(dayjs().format("YYYY-MM-DD HH:mm:ss"));
    } else if (status === "judgment") {
      updateFields.push("judgmentDate = ?");
      params.push(dayjs().format("YYYY-MM-DD HH:mm:ss"));
    } else if (status === "closed" || status === "completed") {
      updateFields.push("closedDate = ?");
      params.push(dayjs().format("YYYY-MM-DD HH:mm:ss"));
    }

    updateFields.push("status = ?");
    updateFields.push("updatedAt = ?");
    params.push(status, dayjs().format("YYYY-MM-DD HH:mm:ss"), caseId);

    db.prepare(`UPDATE cases SET ${updateFields.join(", ")} WHERE id = ?`).run(
      ...params,
    );

    db.prepare(
      `
    INSERT INTO case_progress (caseId, status, description, operatorId)
    VALUES (?, ?, ?, ?)
  `,
    ).run(caseId, status, remark || "状态更新", req.user.id);

    res.json({ message: "状态更新成功" });
  },
);

module.exports = router;
