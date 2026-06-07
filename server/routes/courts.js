const express = require('express');
const db = require('../db');
const { authenticateToken, applyDataScope } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, applyDataScope, (req, res) => {
  const { type, region } = req.query;
  let sql = 'SELECT * FROM courts WHERE 1=1';
  const params = [];

  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }
  if (region) {
    sql += ' AND region LIKE ?';
    params.push(`%${region}%`);
  }

  if (req.dataScope.type === 'court') {
    sql += ' AND id = ?';
    params.push(req.dataScope.courtId);
  }

  sql += ' ORDER BY id';
  const courts = db.prepare(sql).all(...params);
  res.json(courts);
});

router.get('/:id', authenticateToken, (req, res) => {
  const court = db.prepare('SELECT * FROM courts WHERE id = ?').get(req.params.id);
  if (!court) {
    return res.status(404).json({ error: '法庭不存在' });
  }

  const caseStats = db.prepare(`
    SELECT 
      status,
      COUNT(*) as count
    FROM cases 
    WHERE courtId = ?
    GROUP BY status
  `).all(req.params.id);

  const stats = {};
  caseStats.forEach(s => stats[s.status] = s.count);

  res.json({ ...court, stats });
});

router.get('/:id/cases', authenticateToken, applyDataScope, (req, res) => {
  const { page = 1, pageSize = 20, status, type } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT c.*, 
           court.name as courtName, 
           u.name as judgeName
    FROM cases c
    LEFT JOIN courts court ON c.courtId = court.id
    LEFT JOIN users u ON c.judgeId = u.id
    WHERE c.courtId = ?
  `;
  const params = [req.params.id];

  if (status) {
    sql += ' AND c.status = ?';
    params.push(status);
  }
  if (type) {
    sql += ' AND c.type = ?';
    params.push(type);
  }

  if (req.dataScope.type === 'court' && req.dataScope.courtId === parseInt(req.params.id)) {
  } else if (req.dataScope.type !== 'all') {
    return res.status(403).json({ error: '权限不足' });
  }

  const countSql = sql.replace('SELECT c.*, court.name as courtName, u.name as judgeName', 'SELECT COUNT(*) as total');
  const { total } = db.prepare(countSql).get(...params);

  sql += ' ORDER BY c.filingDate DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);

  const cases = db.prepare(sql).all(...params);

  res.json({ cases, total, page: parseInt(page), pageSize: parseInt(pageSize) });
});

module.exports = router;
