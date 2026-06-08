const db = require('../db');

const applyCourtFilter = (req, sql, params, courtField = 'c.courtId') => {
  if (req.dataScope.type === 'court') {
    sql += ` AND ${courtField} = ?`;
    params.push(req.dataScope.courtId);
  }
  return { sql, params };
};

const applyDepartmentFilter = (req, sql, params, deptField = 'cl.sourceDepartment') => {
  if (req.dataScope.type === 'department') {
    sql += ` AND ${deptField} = ?`;
    params.push(req.dataScope.department);
  }
  return { sql, params };
};

const buildDataScopeFilter = (req, options = {}) => {
  const {
    courtField = 'courtId',
    departmentField = 'sourceDepartment',
    tableAlias = '',
  } = options;

  const prefix = tableAlias ? `${tableAlias}.` : '';
  const result = {
    sql: '',
    params: [],
    isNone: false,
    isAll: req.dataScope.type === 'all',
    isCourt: req.dataScope.type === 'court',
    isDepartment: req.dataScope.type === 'department',
  };

  if (req.dataScope.type === 'court') {
    result.sql = ` AND ${prefix}${courtField} = ?`;
    result.params.push(req.dataScope.courtId);
  } else if (req.dataScope.type === 'department') {
    result.sql = ` AND ${prefix}${departmentField} = ?`;
    result.params.push(req.dataScope.department);
  } else if (req.dataScope.type === 'none') {
    result.isNone = true;
  }

  return result;
};

const checkDataScopeAccess = (req, record, options = {}) => {
  const { courtField = 'courtId', departmentField = 'sourceDepartment' } = options;

  if (req.dataScope.type === 'all') {
    return true;
  }

  if (req.dataScope.type === 'court') {
    return record[courtField] === req.dataScope.courtId;
  }

  if (req.dataScope.type === 'department') {
    return record[departmentField] === req.dataScope.department;
  }

  return false;
};

const getEmptyPageResult = (page, pageSize, recordKey = 'records') => ({
  [recordKey]: [],
  total: 0,
  page: parseInt(page),
  pageSize: parseInt(pageSize),
});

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

const queryWithDataScopeAndPagination = (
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
    scopeType = 'court',
    scopeField,
  } = options;

  const { page, pageSize, offset, limit } = req.pagination;

  if (req.dataScope?.type === 'none') {
    return getEmptyPageResult(page, pageSize, recordKey);
  }

  let filteredSql = sql;
  let filteredParams = [...params];

  if (req.dataScope?.type === 'court' && scopeType === 'court') {
    const field = scopeField || 'c.courtId';
    filteredSql += ` AND ${field} = ?`;
    filteredParams.push(req.dataScope.courtId);
  } else if (req.dataScope?.type === 'department' && scopeType === 'department') {
    const field = scopeField || 'cl.sourceDepartment';
    filteredSql += ` AND ${field} = ?`;
    filteredParams.push(req.dataScope.department);
  }

  const countSql = buildCountSql(filteredSql, selectPattern);
  const finalCountParams = countParams || filteredParams;
  const { total } = db.prepare(countSql).get(...finalCountParams);

  let querySql = filteredSql;
  if (orderBy) {
    querySql += ` ORDER BY ${orderBy}`;
  }
  querySql += ' LIMIT ? OFFSET ?';

  const queryParams = [...filteredParams, limit, offset];
  const records = db.prepare(querySql).all(...queryParams);

  return {
    [recordKey]: records,
    total,
    page,
    pageSize,
  };
};

module.exports = {
  applyCourtFilter,
  applyDepartmentFilter,
  buildDataScopeFilter,
  checkDataScopeAccess,
  getEmptyPageResult,
  buildCountSql,
  queryWithDataScopeAndPagination,
};
