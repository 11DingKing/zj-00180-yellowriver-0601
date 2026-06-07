const express = require("express");
const db = require("../db");
const dayjs = require("dayjs");
const { authenticateToken, applyDataScope } = require("../middleware/auth");

const router = express.Router();

router.get("/case-trend", authenticateToken, applyDataScope, (req, res) => {
  const { months = 12 } = req.query;
  let courtFilter = "";
  const params = [months];

  if (req.dataScope.type === "court") {
    courtFilter = "AND courtId = ?";
    params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === "none") {
    return res.json([]);
  }

  const data = db
    .prepare(
      `
    SELECT 
      strftime('%Y-%m', filingDate) as month,
      COUNT(*) as filed,
      SUM(CASE WHEN status IN ('completed', 'closed') THEN 1 ELSE 0 END) as closed
    FROM cases
    WHERE filingDate >= date('now', '-' || ? || ' months')
      ${courtFilter}
    GROUP BY strftime('%Y-%m', filingDate)
    ORDER BY month ASC
  `,
    )
    .all(...params);

  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const month = dayjs().subtract(i, "month").format("YYYY-MM");
    const monthData = data.find((d) => d.month === month);
    result.push({
      month,
      filed: monthData ? monthData.filed : 0,
      closed: monthData ? monthData.closed : 0,
    });
  }

  res.json(result);
});

router.get(
  "/case-type-distribution",
  authenticateToken,
  applyDataScope,
  (req, res) => {
    let courtFilter = "";
    const params = [];

    if (req.dataScope.type === "court") {
      courtFilter = "AND courtId = ?";
      params.push(req.dataScope.courtId);
    } else if (req.dataScope.type === "none") {
      return res.json([]);
    }

    const data = db
      .prepare(
        `
    SELECT 
      type,
      COUNT(*) as count,
      ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM cases WHERE 1=1 ${courtFilter}), 2) as percentage
    FROM cases
    WHERE 1=1 ${courtFilter}
    GROUP BY type
    ORDER BY count DESC
  `,
      )
      .all(...params);

    res.json(data);
  },
);

router.get(
  "/restoration-analysis",
  authenticateToken,
  applyDataScope,
  (req, res) => {
    let courtFilter = "";
    const params = [];

    if (req.dataScope.type === "court") {
      courtFilter = "AND c.courtId = ?";
      params.push(req.dataScope.courtId);
    } else if (req.dataScope.type === "none") {
      return res.json({
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
        verified: 0,
        totalAmount: 0,
        paidAmount: 0,
        paymentRate: 0,
        completionRate: 0,
      });
    }

    const statusCounts = db
      .prepare(
        `
    SELECT 
      r.status,
      COUNT(*) as count
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE 1=1 ${courtFilter}
    GROUP BY r.status
  `,
      )
      .all(...params);

    const statusMap = {};
    statusCounts.forEach(s => {
      statusMap[s.status] = s.count;
    });

    const totals = db
      .prepare(
        `
    SELECT 
      COUNT(*) as total,
      SUM(r.amount) as totalAmount,
      SUM(r.paidAmount) as paidAmount,
      SUM(CASE WHEN r.status IN ('completed', 'verified') THEN 1 ELSE 0 END) as completed
    FROM restorations r
    LEFT JOIN cases c ON r.caseId = c.id
    WHERE 1=1 ${courtFilter}
  `,
      )
      .get(...params);

    res.json({
      total: totals.total || 0,
      pending: statusMap.pending || 0,
      inProgress: statusMap.in_progress || 0,
      completed: statusMap.completed || 0,
      overdue: statusMap.overdue || 0,
      verified: statusMap.verified || 0,
      totalAmount: Math.round((totals.totalAmount || 0) * 100) / 100,
      paidAmount: Math.round((totals.paidAmount || 0) * 100) / 100,
      paymentRate:
        totals.totalAmount > 0
          ? Math.round((totals.paidAmount / totals.totalAmount) * 100)
          : 0,
      completionRate:
        totals.total > 0
          ? Math.round((totals.completed / totals.total) * 100)
          : 0,
    });
  },
);

router.get("/cross-region-summary", authenticateToken, (req, res) => {
  const { months = 6 } = req.query;

  const bySource = db
    .prepare(
      `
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
  `,
    )
    .all(months);

  const result = bySource.map((item, index) => ({
    id: index + 1,
    fromDept: item.sourceDepartment || item.source,
    toDept: "法院",
    count: item.total,
    filedCount: item.filed,
    filedRate: item.filingRate / 100,
  }));

  res.json(result);
});

router.get(
  "/court-performance",
  authenticateToken,
  applyDataScope,
  (req, res) => {
    let courtFilter = "";
    const params = [];

    if (req.dataScope.type === "court") {
      courtFilter = "AND c.courtId = ?";
      params.push(req.dataScope.courtId);
    } else if (req.dataScope.type === "none") {
      return res.json([]);
    }

    const data = db
      .prepare(
        `
    SELECT 
      court.id,
      court.name as courtName,
      court.type as courtType,
      court.region,
      COUNT(c.id) as filedCount,
      SUM(CASE WHEN c.status IN ('completed', 'closed') THEN 1 ELSE 0 END) as closedCount,
      ROUND(
        CASE WHEN COUNT(c.id) > 0 
        THEN SUM(CASE WHEN c.status IN ('completed', 'closed') THEN 1 ELSE 0 END) * 100.0 / COUNT(c.id)
        ELSE 0 END,
        2
      ) as closeRate,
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
    ORDER BY filedCount DESC
  `,
      )
      .all(...params);

    const result = data.map(item => ({
      ...item,
      closeRate: item.closeRate / 100,
      restorationRate: item.restorationRate / 100,
    }));

    res.json(result);
  },
);

router.get("/protection-coverage", authenticateToken, (req, res) => {
  const byType = db
    .prepare(
      `
    SELECT 
      type,
      level,
      COUNT(*) as count,
      SUM(area) as totalArea
    FROM protection_objects
    GROUP BY type, level
    ORDER BY type, level
  `,
    )
    .all();

  const byRegion = db
    .prepare(
      `
    SELECT 
      region,
      COUNT(*) as count,
      SUM(area) as totalArea
    FROM protection_objects
    GROUP BY region
    ORDER BY count DESC
  `,
    )
    .all();

  const byStatus = db
    .prepare(
      `
    SELECT 
      status,
      COUNT(*) as count
    FROM protection_objects
    GROUP BY status
  `,
    )
    .all();

  res.json({ byType, byRegion, byStatus });
});

module.exports = router;
