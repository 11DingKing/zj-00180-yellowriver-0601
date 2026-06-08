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
  const { page = 1, pageSize = 20, handled, type, level } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT w.*,
           u.name as handlerName
    FROM warnings w
    LEFT JOIN users u ON w.handlerId = u.id
    WHERE 1=1
  `;
  const params = [];

  if (handled !== undefined) {
    sql += " AND w.handled = ?";
    params.push(handled === "true" ? 1 : 0);
  }
  if (type) {
    sql += " AND w.type = ?";
    params.push(type);
  }
  if (level) {
    sql += " AND w.level = ?";
    params.push(level);
  }

  const countSql = sql.replace(
    "SELECT w.*, u.name as handlerName",
    "SELECT COUNT(*) as total",
  );
  const { total } = db.prepare(countSql).get(...params);

  sql += " ORDER BY w.createdAt DESC, w.level DESC LIMIT ? OFFSET ?";
  params.push(parseInt(pageSize), offset);

  const warnings = db.prepare(sql).all(...params);

  res.json({
    warnings,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize),
  });
});

router.get(
  "/unhandled/count",
  authenticateToken,
  applyDataScope,
  (req, res) => {
    const sql = `
    SELECT type, level, COUNT(*) as count
    FROM warnings
    WHERE handled = 0
    GROUP BY type, level
    ORDER BY level DESC
  `;

    const result = db.prepare(sql).all();

    const counts = {
      total: 0,
      byType: {},
      byLevel: { high: 0, medium: 0, low: 0 },
    };

    result.forEach((r) => {
      counts.total += r.count;
      counts.byType[r.type] = (counts.byType[r.type] || 0) + r.count;
      counts.byLevel[r.level] += r.count;
    });

    res.json(counts);
  },
);

router.put(
  "/:id/handle",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const warningId = req.params.id;
    const { remark } = req.body;

    const warning = db
      .prepare("SELECT * FROM warnings WHERE id = ?")
      .get(warningId);
    if (!warning) {
      return res.status(404).json({ error: "预警不存在" });
    }

    db.prepare(
      `
    UPDATE warnings 
    SET handled = 1, handledAt = ?, handlerId = ?
    WHERE id = ?
  `,
    ).run(dayjs().format("YYYY-MM-DD HH:mm:ss"), req.user.id, warningId);

    res.json({ message: "预警已处理" });
  },
);

router.post(
  "/check-overdue",
  authenticateToken,
  requireRoles("admin"),
  (req, res) => {
    const now = dayjs().format("YYYY-MM-DD");

    const overdueRestorations = db
      .prepare(
        `
    SELECT r.*, c.caseNumber, c.title
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE r.deadline < ? 
      AND r.status NOT IN ('completed', 'verified')
      AND r.id NOT IN (
        SELECT relatedId FROM warnings 
        WHERE type = 'restoration_overdue' AND handled = 0
      )
  `,
      )
      .all(now);

    let createdCount = 0;
    overdueRestorations.forEach((r) => {
      db.prepare(
        `
      INSERT INTO warnings (type, relatedId, title, message, level)
      VALUES ('restoration_overdue', ?, ?, ?, 'high')
    `,
      ).run(
        r.id,
        "生态修复逾期预警",
        `案件「${r.caseNumber} ${r.title}」的生态修复义务已逾期，截止日期：${r.deadline}`,
      );
      createdCount++;
    });

    res.json({ message: `检查完成，新增 ${createdCount} 条逾期预警` });
  },
);

router.get('/overdue/by-court', authenticateToken, (req, res) => {
  const sql = `
    SELECT 
      court.id as courtId,
      court.name as courtName,
      court.region,
      court.type,
      court.longitude,
      court.latitude,
      COUNT(w.id) as overdueCount,
      SUM(CASE WHEN w.urgeCount > 0 THEN 1 ELSE 0 END) as urgedCount,
      SUM(CASE WHEN w.handled = 1 THEN 1 ELSE 0 END) as handledCount,
      SUM(w.urgeCount) as totalUrgeCount
    FROM courts court
    LEFT JOIN warnings w ON court.id = w.courtId AND w.type = 'restoration_overdue'
    GROUP BY court.id
    ORDER BY overdueCount DESC
  `;

  const data = db.prepare(sql).all();
  res.json(data);
});

router.get('/overdue/summary', authenticateToken, (req, res) => {
  const now = dayjs().format('YYYY-MM-DD');
  
  const totalOverdue = db.prepare(`
    SELECT COUNT(*) as count FROM warnings 
    WHERE type = 'restoration_overdue' AND handled = 0
  `).get().count;

  const totalUrged = db.prepare(`
    SELECT COUNT(*) as count FROM warnings 
    WHERE type = 'restoration_overdue' AND handled = 0 AND urgeCount > 0
  `).get().count;

  const totalHandled = db.prepare(`
    SELECT COUNT(*) as count FROM warnings 
    WHERE type = 'restoration_overdue' AND handled = 1
  `).get().count;

  const byCourt = db.prepare(`
    SELECT 
      court.id,
      court.name,
      court.region,
      COUNT(w.id) as overdueCount,
      SUM(CASE WHEN w.handled = 1 THEN 1 ELSE 0 END) as resolvedCount
    FROM courts court
    LEFT JOIN warnings w ON court.id = w.courtId AND w.type = 'restoration_overdue'
    GROUP BY court.id
    ORDER BY overdueCount DESC
  `).all();

  const byDays = db.prepare(`
    SELECT 
      CASE 
        WHEN julianday(?) - julianday(r.deadline) <= 7 THEN '7天内'
        WHEN julianday(?) - julianday(r.deadline) <= 30 THEN '8-30天'
        WHEN julianday(?) - julianday(r.deadline) <= 90 THEN '31-90天'
        ELSE '90天以上'
      END as period,
      COUNT(*) as count
    FROM restorations r
    WHERE r.deadline < ? AND r.status NOT IN ('completed', 'verified')
    GROUP BY period
    ORDER BY period
  `).all(now, now, now, now);

  res.json({
    totalOverdue,
    totalUrged,
    totalHandled,
    byCourt,
    byDays
  });
});

router.get('/:id', authenticateToken, applyDataScope, (req, res) => {
  const warning = db.prepare(`
    SELECT w.*,
           u.name as handlerName,
           court.name as courtName,
           c.caseNumber,
           c.title as caseTitle,
           c.status as caseStatus,
           c.plaintiff,
           c.defendant,
           c.judgeId,
           judge.name as judgeName,
           r.status as restorationStatus,
           r.deadline as restorationDeadline,
           r.amount as restorationAmount,
           r.paidAmount as restorationPaidAmount,
           r.type as restorationType,
           r.description as restorationDescription
    FROM warnings w
    LEFT JOIN users u ON w.handlerId = u.id
    LEFT JOIN courts court ON w.courtId = court.id
    LEFT JOIN cases c ON w.caseId = c.id
    LEFT JOIN users judge ON c.judgeId = judge.id
    LEFT JOIN restorations r ON w.relatedId = r.id
    WHERE w.id = ?
  `).get(req.params.id);

  if (!warning) {
    return res.status(404).json({ error: '预警不存在' });
  }

  if (req.dataScope.type === 'court' && warning.courtId !== req.dataScope.courtId) {
    return res.status(403).json({ error: '权限不足' });
  }

  const urges = db.prepare(`
    SELECT wu.*, u.name as operatorName
    FROM warning_urges wu
    LEFT JOIN users u ON wu.operatorId = u.id
    WHERE wu.warningId = ?
    ORDER BY wu.createdAt DESC
  `).all(req.params.id);

  res.json({ ...warning, urges });
});

router.put('/:id/handle', authenticateToken, requireRoles('admin', 'judge'), (req, res) => {
  const warningId = req.params.id;
  const { remark } = req.body;

  const warning = db.prepare('SELECT * FROM warnings WHERE id = ?').get(warningId);
  if (!warning) {
    return res.status(404).json({ error: '预警不存在' });
  }

  if (req.user.role === 'judge' && warning.courtId !== req.user.courtId) {
    return res.status(403).json({ error: '权限不足，只能处理本法庭的预警' });
  }

  db.prepare(`
    UPDATE warnings 
    SET handled = 1, handledAt = ?, handlerId = ?, remark = ?
    WHERE id = ?
  `).run(dayjs().format('YYYY-MM-DD HH:mm:ss'), req.user.id, remark, warningId);

  res.json({ message: '预警已处理' });
});

router.post('/:id/urge', authenticateToken, requireRoles('admin', 'judge'), (req, res) => {
  const warningId = req.params.id;
  const { message, type = 'remind' } = req.body;

  const warning = db.prepare('SELECT * FROM warnings WHERE id = ?').get(warningId);
  if (!warning) {
    return res.status(404).json({ error: '预警不存在' });
  }

  if (req.user.role === 'judge' && warning.courtId !== req.user.courtId) {
    return res.status(403).json({ error: '权限不足，只能催办本法庭的预警' });
  }

  if (warning.handled) {
    return res.status(400).json({ error: '预警已处理，无需催办' });
  }

  const insertUrge = db.prepare(`
    INSERT INTO warning_urges (warningId, operatorId, type, message)
    VALUES (?, ?, ?, ?)
  `);

  insertUrge.run(warningId, req.user.id, type, message);

  db.prepare(`
    UPDATE warnings 
    SET urgeCount = urgeCount + 1, lastUrgeAt = ?
    WHERE id = ?
  `).run(dayjs().format('YYYY-MM-DD HH:mm:ss'), warningId);

  const updatedWarning = db.prepare('SELECT * FROM warnings WHERE id = ?').get(warningId);

  res.json({ 
    message: '催办成功', 
    urgeCount: updatedWarning.urgeCount,
    lastUrgeAt: updatedWarning.lastUrgeAt
  });
});

router.post('/generate', authenticateToken, requireRoles('admin'), (req, res) => {
  const now = dayjs().format('YYYY-MM-DD');
  
  const transaction = db.transaction(() => {
    const toBeWarned = db.prepare(`
      SELECT r.id, r.caseId, c.caseNumber, c.title, c.courtId
      FROM restorations r
      LEFT JOIN cases c ON r.caseId = c.id
      WHERE r.deadline < ? 
        AND r.status NOT IN ('completed', 'verified')
        AND r.id NOT IN (
          SELECT relatedId FROM warnings 
          WHERE type = 'restoration_overdue' AND handled = 0
        )
    `).all(now);

    const insertStmt = db.prepare(`
      INSERT INTO warnings (type, relatedId, caseId, courtId, title, message, level)
      VALUES ('restoration_overdue', ?, ?, ?, ?, ?, 'high')
    `);

    let createdCount = 0;
    toBeWarned.forEach((r) => {
      const overdueDays = dayjs().diff(dayjs(r.deadline), 'day');
      insertStmt.run(
        r.id,
        r.caseId,
        r.courtId,
        '生态修复逾期预警',
        `案件「${r.caseNumber} ${r.title}」的生态修复义务已逾期${overdueDays}天，请及时督办。`
      );
      createdCount++;
    });

    return createdCount;
  });

  const createdCount = transaction();
  res.json({ message: `预警生成完成，新增 ${createdCount} 条逾期预警`, createdCount });
});

module.exports = router;
