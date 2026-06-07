const express = require('express');
const db = require('../db');
const { authenticateToken, applyDataScope } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  const { type, level, region, status } = req.query;
  let sql = 'SELECT * FROM protection_objects WHERE 1=1';
  const params = [];

  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }
  if (level) {
    sql += ' AND level = ?';
    params.push(level);
  }
  if (region) {
    sql += ' AND region LIKE ?';
    params.push(`%${region}%`);
  }
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }

  sql += ' ORDER BY id';
  const objects = db.prepare(sql).all(...params);
  res.json(objects);
});

router.get('/:id', authenticateToken, (req, res) => {
  const obj = db.prepare('SELECT * FROM protection_objects WHERE id = ?').get(req.params.id);
  if (!obj) {
    return res.status(404).json({ error: '保护对象不存在' });
  }

  const relatedCases = db.prepare(`
    SELECT c.id, c.caseNumber, c.title, c.status, c.filingDate
    FROM cases c
    WHERE c.description LIKE ?
    ORDER BY c.filingDate DESC
    LIMIT 10
  `).all(`%${obj.name}%`);

  res.json({ ...obj, relatedCases });
});

module.exports = router;
