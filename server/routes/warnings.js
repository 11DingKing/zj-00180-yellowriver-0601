const express = require('express');
const db = require('../db');
const dayjs = require('dayjs');
const { authenticateToken, requireRoles, applyDataScope } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, applyDataScope, (req, res) => {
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
    sql += ' AND w.handled = ?';
    params.push(handled === 'true' ? 1 : 0);
  }
  if (type) {
    sql += ' AND w.type = ?';
    params.push(type);
  }
  if (level) {
    sql += ' AND w.level = ?';
    params.push(level);
  }

  const countSql = sql.replace(
    'SELECT w.*, u.name as handlerName',
    'SELECT COUNT(*) as total'
  );
  const { total } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY w.createdAt DESC, w.level DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);

  const warnings = db.prepare(sql).all(...params);

  res.json({ warnings, total, page: parseInt(page), pageSize: parseInt(pageSize) });
});

router.get('/unhandled/count', authenticateToken, applyDataScope, (req, res) => {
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
    byLevel: { high: 0, medium: 0, low: 0 }
  };
  
  result.forEach(r => {
    counts.total += r.count;
    counts.byType[r.type] = (counts.byType[r.type] || 0) + r.count;
    counts.byLevel[r.level] += r.count;
  });

  res.json(counts);
});

router.put('/:id/handle', authenticateToken, requireRoles('admin', 'judge'), (req, res) => {
  const warningId = req.params.id;
  const { remark } = req.body;

  const warning = db.prepare('SELECT * FROM warnings WHERE id = ?').get(warningId);
  if (!warning) {
    return res.status(404).json({ error: '预警不存在' });
  }

  db.prepare(`
    UPDATE warnings 
    SET handled = 1, handledAt = ?, handlerId = ?
    WHERE id = ?
  `).run(dayjs().format('YYYY-MM-DD HH:mm:ss'), req.user.id, warningId);

  res.json({ message: '预警已处理' });
});

router.post('/check-overdue', authenticateToken, requireRoles('admin'), (req, res) => {
  const now = dayjs().format('YYYY-MM-DD');
  
  const overdueRestorations = db.prepare(`
    SELECT r.*, c.caseNumber, c.title
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE r.deadline < ? 
      AND r.status NOT IN ('completed', 'verified')
      AND r.id NOT IN (
        SELECT relatedId FROM warnings 
        WHERE type = 'restoration_overdue' AND handled = 0
      )
  `).all(now);

  let createdCount = 0;
  overdueRestorations.forEach(r => {
    db.prepare(`
      INSERT INTO warnings (type, relatedId, title, message, level)
      VALUES ('restoration_overdue', ?, ?, ?, 'high')
    `).run(
      r.id,
      '生态修复逾期预警',
      `案件「${r.caseNumber} ${r.title}」的生态修复义务已逾期，截止日期：${r.deadline}`
    );
    createdCount++;
  });

  res.json({ message: `检查完成，新增 ${createdCount} 条逾期预警` });
});

module.exports = router;
