const express = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");
const { parsePagination } = require("../middleware/common");
const { queryWithDataScopeAndPagination } = require("../utils/dataScope");

const router = express.Router();

const DATA_SELECT_PATTERN =
  "SELECT md.*, mp.name as pointName, mp.type as pointType, mp.region";

router.get("/points", authenticateToken, (req, res) => {
  const { type, region } = req.query;
  let sql = "SELECT * FROM monitoring_points WHERE 1=1";
  const params = [];

  if (type) {
    sql += " AND type = ?";
    params.push(type);
  }
  if (region) {
    sql += " AND region LIKE ?";
    params.push(`%${region}%`);
  }

  sql += " ORDER BY id";
  const points = db.prepare(sql).all(...params);
  res.json(points);
});

router.get("/points/:id", authenticateToken, (req, res) => {
  const point = db
    .prepare("SELECT * FROM monitoring_points WHERE id = ?")
    .get(req.params.id);
  if (!point) {
    return res.status(404).json({ error: "监测点不存在" });
  }
  res.json(point);
});

router.get(
  "/data",
  authenticateToken,
  parsePagination,
  (req, res) => {
    const { pointId, type, startTime, endTime } = req.query;

    let sql = `
    SELECT md.*, 
           mp.name as pointName,
           mp.type as pointType,
           mp.region
    FROM monitoring_data md
    LEFT JOIN monitoring_points mp ON md.pointId = mp.id
    WHERE 1=1
  `;
    const params = [];

    if (pointId) {
      sql += " AND md.pointId = ?";
      params.push(pointId);
    }
    if (type) {
      sql += " AND md.type = ?";
      params.push(type);
    }
    if (startTime) {
      sql += " AND md.monitorTime >= ?";
      params.push(startTime);
    }
    if (endTime) {
      sql += " AND md.monitorTime <= ?";
      params.push(endTime);
    }

    const result = queryWithDataScopeAndPagination(req, sql, params, {
      recordKey: "data",
      selectPattern: DATA_SELECT_PATTERN,
      orderBy: "md.monitorTime DESC",
      scopeType: "none",
    });

    res.json(result);
  }
);

router.get("/data/latest", authenticateToken, (req, res) => {
  const { pointId, type } = req.query;

  let pointSql = `
    SELECT mp.id as pointId
    FROM monitoring_points mp
    WHERE 1=1
  `;
  const pointParams = [];

  if (pointId) {
    pointSql += " AND mp.id = ?";
    pointParams.push(pointId);
  }
  if (type) {
    pointSql += " AND mp.type = ?";
    pointParams.push(type);
  }

  const points = db.prepare(pointSql).all(...pointParams);

  const data = [];
  for (const p of points) {
    const latest = db
      .prepare(
        `
      SELECT md.*,
             mp.name as pointName,
             mp.longitude as lng,
             mp.latitude as lat,
             mp.type as pointType,
             mp.region
      FROM monitoring_data md
      LEFT JOIN monitoring_points mp ON md.pointId = mp.id
      WHERE md.pointId = ?
      ORDER BY md.monitorTime DESC
      LIMIT 1
    `
      )
      .get(p.pointId);

    if (latest) {
      data.push(latest);
    }
  }

  res.json(data);
});

router.get("/data/trend", authenticateToken, (req, res) => {
  const { pointId, type, days = 30 } = req.query;

  const sql = `
    SELECT 
      DATE(monitorTime) as date,
      type,
      level,
      COUNT(*) as count,
      AVG(value) as value,
      GROUP_CONCAT(value, ',') as data_values
    FROM monitoring_data
    WHERE pointId = ? AND type = ?
      AND monitorTime >= DATE('now', '-' || ? || ' days')
    GROUP BY DATE(monitorTime), type, level
    ORDER BY date ASC
  `;

  const data = db.prepare(sql).all(pointId, type, days);
  res.json(data);
});

module.exports = router;
