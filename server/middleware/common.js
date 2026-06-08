const db = require('../db');
const { getEmptyPageResult } = require('../utils/dataScope');
const { sendPageResult, sendSuccess, sendError, sendNotFound, sendForbidden, sendBadRequest } = require('../utils/response');

const parsePagination = (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.pageSize) || 20;
  const offset = (page - 1) * pageSize;

  req.pagination = {
    page,
    pageSize,
    offset,
    limit: pageSize,
  };

  next();
};

const buildCountSql = (selectSql, selectPattern) => {
  let countSql = selectSql;

  if (selectPattern) {
    countSql = countSql.replace(selectPattern, 'SELECT COUNT(*) as total');
  } else {
    const selectMatch = countSql.match(/^SELECT\s+[\s\S]*?\s+FROM/i);
    if (selectMatch) {
      countSql = countSql.replace(selectMatch[0], 'SELECT COUNT(*) as total FROM ');
    }
  }

  const orderByMatch = countSql.match(/\s+ORDER\s+BY[\s\S]*$/i);
  if (orderByMatch) {
    countSql = countSql.replace(orderByMatch[0], '');
  }

  const limitMatch = countSql.match(/\s+LIMIT[\s\S]*$/i);
  if (limitMatch) {
    countSql = countSql.replace(limitMatch[0], '');
  }

  return countSql;
};

const queryWithPagination = (
  req,
  sql,
  params = [],
  options = {}
) => {
  const {
    recordKey = 'records',
    selectPattern,
    countParams,
    orderBy,
  } = options;

  const { page, pageSize, offset, limit } = req.pagination;

  if (req.dataScope?.type === 'none') {
    return getEmptyPageResult(page, pageSize, recordKey);
  }

  const countSql = buildCountSql(sql, selectPattern);
  const finalCountParams = countParams || params;
  const { total } = db.prepare(countSql).get(...finalCountParams);

  let querySql = sql;
  if (orderBy) {
    querySql += ` ORDER BY ${orderBy}`;
  }
  querySql += ' LIMIT ? OFFSET ?';

  const queryParams = [...params, limit, offset];
  const records = db.prepare(querySql).all(...queryParams);

  return {
    [recordKey]: records,
    total,
    page,
    pageSize,
  };
};

const sendPage = (res, result) => {
  res.json(result);
};

const wrapResponseHelpers = (req, res, next) => {
  res.sendPage = (result) => sendPage(res, result);
  res.sendSuccess = (data) => sendSuccess(res, data);
  res.sendNotFound = (message) => sendNotFound(res, message);
  res.sendForbidden = (message) => sendForbidden(res, message);
  res.sendBadRequest = (message) => sendBadRequest(res, message);
  next();
};

const checkCourtAccess = (req, record, courtField = 'courtId') => {
  if (req.dataScope.type === 'all') return true;
  if (req.dataScope.type === 'court') {
    return record[courtField] === req.dataScope.courtId;
  }
  return false;
};

const checkDepartmentAccess = (req, record, deptField = 'sourceDepartment') => {
  if (req.dataScope.type === 'all') return true;
  if (req.dataScope.type === 'department') {
    return record[deptField] === req.dataScope.department;
  }
  return false;
};

module.exports = {
  parsePagination,
  buildCountSql,
  queryWithPagination,
  wrapResponseHelpers,
  checkCourtAccess,
  checkDepartmentAccess,
  sendPageResult,
  sendSuccess,
  sendError,
  sendNotFound,
  sendForbidden,
  sendBadRequest,
};
