const express = require("express");
const db = require("../db");
const dayjs = require("dayjs");
const {
  authenticateToken,
  requireRoles,
  applyDataScope,
} = require("../middleware/auth");
const { parsePagination } = require("../middleware/common");
const {
  queryWithDataScopeAndPagination,
  checkDataScopeAccess,
} = require("../utils/dataScope");
const { sendNotFound, sendForbidden } = require("../utils/response");

const router = express.Router();

const SELECT_PATTERN =
  "SELECT cl.*, submitter.name as submitterName, handler.name as handlerName, c.caseNumber, c.title as caseTitle";

router.get(
  "/",
  authenticateToken,
  applyDataScope,
  parsePagination,
  (req, res) => {
    const { status, source } = req.query;

    let sql = `
    SELECT cl.*, 
           submitter.name as submitterName,
           handler.name as handlerName,
           c.caseNumber,
           c.title as caseTitle
    FROM clues cl
    LEFT JOIN users submitter ON cl.submitterId = submitter.id
    LEFT JOIN users handler ON cl.handlerId = handler.id
    LEFT JOIN cases c ON cl.caseId = c.id
    WHERE 1=1
  `;
    const params = [];

    if (status) {
      sql += " AND cl.status = ?";
      params.push(status);
    }
    if (source) {
      sql += " AND cl.source = ?";
      params.push(source);
    }

    const result = queryWithDataScopeAndPagination(req, sql, params, {
      recordKey: "clues",
      selectPattern: SELECT_PATTERN,
      orderBy: "cl.submittedAt DESC",
      scopeType: "department",
      scopeField: "cl.sourceDepartment",
    });

    res.json(result);
  }
);

router.get(
  "/:id",
  authenticateToken,
  applyDataScope,
  (req, res) => {
    const clue = db
      .prepare(
        `
    SELECT cl.*, 
           submitter.name as submitterName,
           handler.name as handlerName,
           c.caseNumber,
           c.title as caseTitle
    FROM clues cl
    LEFT JOIN users submitter ON cl.submitterId = submitter.id
    LEFT JOIN users handler ON cl.handlerId = handler.id
    LEFT JOIN cases c ON cl.caseId = c.id
    WHERE cl.id = ?
  `
      )
      .get(req.params.id);

    if (!clue) {
      return sendNotFound(res, "线索不存在");
    }

    if (
      !checkDataScopeAccess(req, clue, {
        departmentField: "sourceDepartment",
      })
    ) {
      return sendForbidden(res);
    }

    res.json(clue);
  }
);

router.post(
  "/",
  authenticateToken,
  requireRoles("admin", "collaborator"),
  (req, res) => {
    const { title, description, source, sourceDepartment } = req.body;

    const info = db
      .prepare(
        `
    INSERT INTO clues (title, description, source, sourceDepartment, status, submitterId, submittedAt)
    VALUES (?, ?, ?, ?, 'pending', ?, ?)
  `
      )
      .run(
        title,
        description,
        source,
        sourceDepartment,
        req.user.id,
        dayjs().format("YYYY-MM-DD HH:mm:ss")
      );

    db.prepare(
      `
    INSERT INTO warnings (type, relatedId, title, message, level)
    VALUES ('clue_pending', ?, ?, ?, 'medium')
  `
    ).run(
      info.lastInsertRowid,
      "新线索待处理",
      `线索「${title}」等待审核处理`
    );

    res.json({ id: info.lastInsertRowid, message: "线索提交成功" });
  }
);

router.put(
  "/:id/status",
  authenticateToken,
  requireRoles("admin", "judge"),
  (req, res) => {
    const { status, remark } = req.body;
    const clueId = req.params.id;

    const clue = db.prepare("SELECT * FROM clues WHERE id = ?").get(clueId);
    if (!clue) {
      return sendNotFound(res, "线索不存在");
    }

    db.prepare(
      `
    UPDATE clues 
    SET status = ?, handlerId = ?, handledAt = ?
    WHERE id = ?
  `
    ).run(
      status,
      req.user.id,
      dayjs().format("YYYY-MM-DD HH:mm:ss"),
      clueId
    );

    if (status === "transferred") {
      db.prepare(
        `
        INSERT INTO warnings (type, relatedId, title, message, level)
        VALUES ('clue_pending', ?, ?, ?, 'low')
      `
      ).run(
        clueId,
        "线索已移送",
        `线索「${clue.title}」已移送相关部门`
      );
    } else if (status === "rejected") {
      db.prepare(
        `
        UPDATE warnings SET handled = 1, handledAt = ?, handlerId = ?
        WHERE type = 'clue_pending' AND relatedId = ?
      `
      ).run(
        dayjs().format("YYYY-MM-DD HH:mm:ss"),
        req.user.id,
        clueId
      );
    }

    res.json({ message: "状态更新成功" });
  }
);

module.exports = router;
