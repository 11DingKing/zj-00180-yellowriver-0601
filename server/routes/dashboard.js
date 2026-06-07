const express = require('express');
const db = require('../db');
const dayjs = require('dayjs');
const { authenticateToken, applyDataScope } = require('../middleware/auth');

const router = express.Router();

router.get('/overview', authenticateToken, applyDataScope, (req, res) => {
  let courtFilter = '';
  const params = [];

  if (req.dataScope.type === 'court') {
    courtFilter = 'AND courtId = ?';
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'none') {
    return res.json({
      totalCases: 0, pendingCases: 0, completedCases: 0,
      totalRestorations: 0, completedRestorations: 0,
      pendingClues: 0, monitoringPoints: 0, protectionObjects: 0
    });
  }

  const totalCases = db.prepare(`
    SELECT COUNT(*) as count FROM cases WHERE 1=1 ${courtFilter}
  `).get(...params).count;

  const pendingCases = db.prepare(`
    SELECT COUNT(*) as count FROM cases 
    WHERE status NOT IN ('completed', 'closed') ${courtFilter}
  `).get(...params).count;

  const completedCases = db.prepare(`
    SELECT COUNT(*) as count FROM cases 
    WHERE status IN ('completed', 'closed') ${courtFilter}
  `).get(...params).count;

  let restorationFilter = courtFilter ? `AND c.courtId IN (${courtFilter.replace('AND courtId = ?', '?')})` : '';
  const restoParams = courtFilter ? [...params] : [];

  const totalRestorations = db.prepare(`
    SELECT COUNT(*) as count FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE 1=1 ${restorationFilter}
  `).get(...restoParams).count;

  const completedRestorations = db.prepare(`
    SELECT COUNT(*) as count FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE r.status IN ('completed', 'verified') ${restorationFilter}
  `).get(...restoParams).count;

  const pendingClues = db.prepare(`
    SELECT COUNT(*) as count FROM clues 
    WHERE status IN ('pending', 'reviewing', 'transferred')
  `).get().count;

  const monitoringPoints = db.prepare('SELECT COUNT(*) as count FROM monitoring_points').get().count;
  const protectionObjects = db.prepare('SELECT COUNT(*) as count FROM protection_objects').get().count;

  const restorationRate = totalRestorations > 0 ? Math.round((completedRestorations / totalRestorations) * 100) : 0;

  res.json({
    totalCases,
    pendingCases,
    completedCases,
    totalRestorations,
    completedRestorations,
    restorationRate,
    pendingClues,
    monitoringPoints,
    protectionObjects
  });
});

router.get('/cases-by-court', authenticateToken, applyDataScope, (req, res) => {
  let courtFilter = '';
  const params = [];

  if (req.dataScope.type === 'court') {
    courtFilter = 'WHERE c.courtId = ?';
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
      COUNT(c.id) as total,
      SUM(CASE WHEN c.status NOT IN ('completed', 'closed') THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN c.status IN ('completed', 'closed') THEN 1 ELSE 0 END) as completed
    FROM courts court
    LEFT JOIN cases c ON court.id = c.courtId
    ${courtFilter}
    GROUP BY court.id
    ORDER BY total DESC
  `).all(...params);

  res.json(data);
});

router.get('/cases-by-type', authenticateToken, applyDataScope, (req, res) => {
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
      COUNT(*) as count
    FROM cases
    WHERE 1=1 ${courtFilter}
    GROUP BY type
    ORDER BY count DESC
  `).all(...params);

  res.json(data);
});

router.get('/cases-trend', authenticateToken, applyDataScope, (req, res) => {
  const months = 12;
  let courtFilter = '';
  const params = [months];

  if (req.dataScope.type === 'court') {
    courtFilter = 'AND courtId = ?';
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'none') {
    return res.json([]);
  }

  const filingData = db.prepare(`
    SELECT 
      strftime('%Y-%m', filingDate) as month,
      COUNT(*) as filingCount
    FROM cases
    WHERE filingDate >= date('now', '-' || ? || ' months')
      ${courtFilter}
    GROUP BY strftime('%Y-%m', filingDate)
    ORDER BY month ASC
  `).all(...params);

  const closedParams = [...params];
  const closedData = db.prepare(`
    SELECT 
      strftime('%Y-%m', closedDate) as month,
      COUNT(*) as closedCount
    FROM cases
    WHERE closedDate >= date('now', '-' || ? || ' months')
      AND closedDate IS NOT NULL
      ${courtFilter}
    GROUP BY strftime('%Y-%m', closedDate)
    ORDER BY month ASC
  `).all(...closedParams);

  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const month = dayjs().subtract(i, 'month').format('YYYY-MM');
    const filing = filingData.find(f => f.month === month)?.filingCount || 0;
    const closed = closedData.find(c => c.month === month)?.closedCount || 0;
    result.push({ month, filing, closed });
  }

  res.json(result);
});

router.get('/restoration-rate', authenticateToken, applyDataScope, (req, res) => {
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
      COUNT(r.id) as total,
      SUM(CASE WHEN r.status IN ('completed', 'verified') THEN 1 ELSE 0 END) as completed,
      ROUND(
        CASE WHEN COUNT(r.id) > 0 
        THEN SUM(CASE WHEN r.status IN ('completed', 'verified') THEN 1 ELSE 0 END) * 100.0 / COUNT(r.id)
        ELSE 0 END,
        2
      ) as rate
    FROM courts court
    LEFT JOIN cases c ON court.id = c.courtId
    LEFT JOIN restorations r ON c.id = r.caseId
    WHERE r.id IS NOT NULL ${courtFilter}
    GROUP BY court.id
    ORDER BY rate DESC
  `).all(...params);

  res.json(data);
});

router.get('/protection-status', authenticateToken, (req, res) => {
  const data = db.prepare(`
    SELECT 
      status,
      COUNT(*) as count
    FROM protection_objects
    GROUP BY status
    ORDER BY count DESC
  `).all();

  res.json(data);
});

router.get('/cross-region-transfer', authenticateToken, (req, res) => {
  const months = 6;
  
  const data = db.prepare(`
    SELECT 
      strftime('%Y-%m', submittedAt) as month,
      sourceDepartment,
      COUNT(*) as count
    FROM clues
    WHERE submittedAt >= date('now', '-' || ? || ' months')
      AND status IN ('transferred', 'filed')
    GROUP BY strftime('%Y-%m', submittedAt), sourceDepartment
    ORDER BY month ASC
  `).all(months);

  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const month = dayjs().subtract(i, 'month').format('YYYY-MM');
    const monthData = data.filter(d => d.month === month);
    const depts = {};
    monthData.forEach(d => {
      depts[d.sourceDepartment] = d.count;
    });
    result.push({
      month,
      ...depts,
      total: monthData.reduce((sum, d) => sum + d.count, 0)
    });
  }

  res.json(result);
});

module.exports = router;
