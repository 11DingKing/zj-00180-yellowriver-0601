const express = require('express');
const db = require('../db');
const dayjs = require('dayjs');
const { authenticateToken, applyDataScope } = require('../middleware/auth');

const router = express.Router();

router.get('/case-trend', authenticateToken, applyDataScope, (req, res) => {
  const { months = 12 } = req.query;
  let courtFilter = '';
  const params = [months];

  if (req.dataScope.type === 'court') {
    courtFilter = 'AND courtId = ?';
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'none') {
    return res.json([]);
  }

  const data = db.prepare(`
    SELECT 
      strftime('%Y-%m', filingDate) as month,
      type,
      COUNT(*) as count
    FROM cases
    WHERE filingDate >= date('now', '-' || ? || ' months')
      ${courtFilter}
    GROUP BY strftime('%Y-%m', filingDate), type
    ORDER BY month ASC, count DESC
  `).all(...params);

  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const month = dayjs().subtract(i, 'month').format('YYYY-MM');
    const monthData = data.filter(d => d.month === month);
    const types = {};
    monthData.forEach(d => {
      types[d.type] = d.count;
    });
    result.push({
      month,
      ...types,
      total: monthData.reduce((sum, d) => sum + d.count, 0)
    });
  }

  res.json(result);
});

router.get('/case-type-distribution', authenticateToken, applyDataScope, (req, res) => {
  let courtFilter = '';
  const params = [];

  if (req.dataScope.type === 'court') {
    courtFilter = 'AND courtId = ?';
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'none') {
    return res.json([]);
  }

  const data = db.prepare(`
    SELECT 
      type,
      COUNT(*) as count,
      ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM cases WHERE 1=1 ${courtFilter}), 2) as percentage
    FROM cases
    WHERE 1=1 ${courtFilter}
    GROUP BY type
    ORDER BY count DESC
  `).all(...params);

  res.json(data);
});

router.get('/restoration-analysis', authenticateToken, applyDataScope, (req, res) => {
  let courtFilter = '';
  const params = [];

  if (req.dataScope.type === 'court') {
    courtFilter = 'AND c.courtId = ?';
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'none') {
    return res.json({
      byType: [],
      byStatus: [],
      totalAmount: 0,
      paidAmount: 0,
      paymentRate: 0,
      completionRate: 0
    });
  }

  const byType = db.prepare(`
    SELECT 
      r.type,
      COUNT(*) as count,
      SUM(r.amount) as totalAmount,
      SUM(r.paidAmount) as paidAmount
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE 1=1 ${courtFilter}
    GROUP BY r.type
    ORDER BY count DESC
  `).all(...params);

  const byStatus = db.prepare(`
    SELECT 
      r.status,
      COUNT(*) as count
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE 1=1 ${courtFilter}
    GROUP BY r.status
    ORDER BY count DESC
  `).all(...params);

  const totals = db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(r.amount) as totalAmount,
      SUM(r.paidAmount) as paidAmount,
      SUM(CASE WHEN r.status IN ('completed', 'verified') THEN 1 ELSE 0 END) as completed
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE 1=1 ${courtFilter}
  `).get(...params);

  res.json({
    byType,
    byStatus,
    totalAmount: totals.totalAmount || 0,
    paidAmount: totals.paidAmount || 0,
    paymentRate: totals.totalAmount > 0 ? Math.round((totals.paidAmount / totals.totalAmount) * 100) : 0,
    completionRate: totals.total > 0 ? Math.round((totals.completed / totals.total) * 100) : 0
  });
});

router.get('/cross-region-summary', authenticateToken, (req, res) => {
  const { months = 6 } = req.query;

  const bySource = db.prepare(`
    SELECT 
      source,
      sourceDepartment,
      COUNT(*) as total,
      SUM(CASE WHEN status = 'filed' THEN 1 ELSE 0 END) as filed,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      ROUND(
        CASE WHEN COUNT(*) > 0 
        THEN SUM(CASE WHEN status = 'filed' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)
        ELSE 0 END,
        2
      ) as filingRate
    FROM clues
    WHERE submittedAt >= date('now', '-' || ? || ' months')
    GROUP BY source, sourceDepartment
    ORDER BY total DESC
  `).all(months);

  const monthlyTrend = db.prepare(`
    SELECT 
      strftime('%Y-%m', submittedAt) as month,
      COUNT(*) as total,
      SUM(CASE WHEN status = 'filed' THEN 1 ELSE 0 END) as filed
    FROM clues
    WHERE submittedAt >= date('now', '-' || ? || ' months')
    GROUP BY strftime('%Y-%m', submittedAt)
    ORDER BY month ASC
  `).all(months);

  res.json({
    bySource,
    monthlyTrend,
    total: bySource.reduce((sum, b) => sum + b.total, 0),
    filed: bySource.reduce((sum, b) => sum + b.filed, 0)
  });
});

router.get('/court-performance', authenticateToken, applyDataScope, (req, res) => {
  let courtFilter = '';
  const params = [];

  if (req.dataScope.type === 'court') {
    courtFilter = 'AND c.courtId = ?';
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'none') {
    return res.json([]);
  }

  const data = db.prepare(`
    SELECT 
      court.id,
      court.name,
      court.type,
      court.region,
      COUNT(c.id) as totalCases,
      SUM(CASE WHEN c.status IN ('completed', 'closed') THEN 1 ELSE 0 END) as completedCases,
      ROUND(
        CASE WHEN COUNT(c.id) > 0 
        THEN SUM(CASE WHEN c.status IN ('completed', 'closed') THEN 1 ELSE 0 END) * 100.0 / COUNT(c.id)
        ELSE 0 END,
        2
      ) as completionRate,
      COUNT(r.id) as totalRestorations,
      SUM(CASE WHEN r.status IN ('completed', 'verified') THEN 1 ELSE 0 END) as completedRestorations,
      ROUND(
        CASE WHEN COUNT(r.id) > 0 
        THEN SUM(CASE WHEN r.status IN ('completed', 'verified') THEN 1 ELSE 0 END) * 100.0 / COUNT(r.id)
        ELSE 0 END,
        2
      ) as restorationRate
    FROM courts court
    LEFT JOIN cases c ON court.id = c.courtId
    LEFT JOIN restorations r ON c.id = r.caseId
    WHERE 1=1 ${courtFilter}
    GROUP BY court.id
    ORDER BY totalCases DESC
  `).all(...params);

  res.json(data);
});

router.get('/protection-coverage', authenticateToken, (req, res) => {
  const byType = db.prepare(`
    SELECT 
      type,
      level,
      COUNT(*) as count,
      SUM(area) as totalArea
    FROM protection_objects
    GROUP BY type, level
    ORDER BY type, level
  `).all();

  const byRegion = db.prepare(`
    SELECT 
      region,
      COUNT(*) as count,
      SUM(area) as totalArea
    FROM protection_objects
    GROUP BY region
    ORDER BY count DESC
  `).all();

  const byStatus = db.prepare(`
    SELECT 
      status,
      COUNT(*) as count
    FROM protection_objects
    GROUP BY status
  `).all();

  res.json({ byType, byRegion, byStatus });
});

module.exports = router;
