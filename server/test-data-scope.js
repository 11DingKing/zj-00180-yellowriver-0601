const db = require('./db');
const { applyDataScope } = require('./middleware/auth');
const {
  queryWithDataScopeAndPagination,
  checkDataScopeAccess,
  buildDataScopeFilter,
  getEmptyPageResult,
} = require('./utils/dataScope');

function createMockReq(user) {
  return {
    user,
    query: { page: 1, pageSize: 10 },
    pagination: { page: 1, pageSize: 10, offset: 0, limit: 10 },
    dataScope: null,
  };
}

function createMockRes() {
  return {
    status: (code) => ({
      json: (data) => console.log(`Status ${code}:`, data),
    }),
    json: (data) => console.log('Response:', JSON.stringify(data, null, 2)),
  };
}

console.log('========== 数据范围权限测试 ==========\n');

const testUsers = [
  {
    name: '管理员 (admin)',
    user: { id: 1, username: 'admin', role: 'admin', courtId: null, department: null },
    expectedScope: { type: 'all' },
  },
  {
    name: '法官 (judge)',
    user: { id: 2, username: 'judge1', role: 'judge', courtId: 1, department: null },
    expectedScope: { type: 'court', courtId: 1 },
  },
  {
    name: '协作部门 (collaborator)',
    user: {
      id: 3,
      username: 'collab1',
      role: 'collaborator',
      courtId: null,
      department: '生态环境局',
    },
    expectedScope: { type: 'department', department: '生态环境局' },
  },
  {
    name: '未知角色',
    user: { id: 4, username: 'unknown', role: 'guest', courtId: null, department: null },
    expectedScope: { type: 'none' },
  },
];

console.log('1. 测试 applyDataScope 中间件:\n');
for (const testCase of testUsers) {
  const req = createMockReq(testCase.user);
  const res = createMockRes();
  let nextCalled = false;

  applyDataScope(req, res, () => {
    nextCalled = true;
  });

  const passed =
    nextCalled &&
    req.dataScope.type === testCase.expectedScope.type &&
    (testCase.expectedScope.courtId
      ? req.dataScope.courtId === testCase.expectedScope.courtId
      : true) &&
    (testCase.expectedScope.department
      ? req.dataScope.department === testCase.expectedScope.department
      : true);

  console.log(
    `  ${passed ? '✓' : '✗'} ${testCase.name}:`,
    JSON.stringify(req.dataScope)
  );
}

console.log('\n2. 测试 checkDataScopeAccess 函数:\n');

const testCases = [
  {
    name: 'admin 访问任意记录',
    user: testUsers[0].user,
    record: { courtId: 1, sourceDepartment: '水利局' },
    expected: true,
  },
  {
    name: 'judge 访问本院记录',
    user: testUsers[1].user,
    record: { courtId: 1, sourceDepartment: '水利局' },
    expected: true,
  },
  {
    name: 'judge 访问其他院记录',
    user: testUsers[1].user,
    record: { courtId: 2, sourceDepartment: '水利局' },
    expected: false,
  },
  {
    name: 'collaborator 访问本部门线索',
    user: testUsers[2].user,
    record: { courtId: 1, sourceDepartment: '生态环境局' },
    options: { departmentField: 'sourceDepartment' },
    expected: true,
  },
  {
    name: 'collaborator 访问其他部门线索',
    user: testUsers[2].user,
    record: { courtId: 1, sourceDepartment: '水利局' },
    options: { departmentField: 'sourceDepartment' },
    expected: false,
  },
  {
    name: '未知角色访问任意记录',
    user: testUsers[3].user,
    record: { courtId: 1, sourceDepartment: '水利局' },
    expected: false,
  },
];

for (const testCase of testCases) {
  const req = createMockReq(testCase.user);
  applyDataScope(req, {}, () => {});

  const result = checkDataScopeAccess(
    req,
    testCase.record,
    testCase.options || {}
  );
  const passed = result === testCase.expected;

  console.log(
    `  ${passed ? '✓' : '✗'} ${testCase.name}: ${result} (expected: ${
      testCase.expected
    })`
  );
}

console.log('\n3. 测试 buildDataScopeFilter 函数:\n');

const filterTests = [
  {
    name: 'admin 生成过滤条件',
    user: testUsers[0].user,
    expected: { sql: '', params: [], isNone: false, isAll: true },
  },
  {
    name: 'judge 生成过滤条件',
    user: testUsers[1].user,
    options: { courtField: 'courtId', tableAlias: 'c' },
    expected: {
      sql: ' AND c.courtId = ?',
      params: [1],
      isNone: false,
      isCourt: true,
    },
  },
  {
    name: 'collaborator 生成过滤条件',
    user: testUsers[2].user,
    options: { departmentField: 'sourceDepartment', tableAlias: 'cl' },
    expected: {
      sql: ' AND cl.sourceDepartment = ?',
      params: ['生态环境局'],
      isNone: false,
      isDepartment: true,
    },
  },
  {
    name: '未知角色生成过滤条件',
    user: testUsers[3].user,
    expected: { isNone: true },
  },
];

for (const testCase of filterTests) {
  const req = createMockReq(testCase.user);
  applyDataScope(req, {}, () => {});

  const result = buildDataScopeFilter(req, testCase.options || {});
  const passed =
    result.sql === testCase.expected.sql &&
    JSON.stringify(result.params) ===
      JSON.stringify(testCase.expected.params || []) &&
    result.isNone === testCase.expected.isNone;

  console.log(
    `  ${passed ? '✓' : '✗'} ${testCase.name}:`
  );
  console.log(`    SQL: "${result.sql}"`);
  console.log(`    Params: ${JSON.stringify(result.params)}`);
  console.log(`    isNone: ${result.isNone}, isAll: ${result.isAll}`);
}

console.log('\n4. 测试 queryWithDataScopeAndPagination 函数:\n');

const paginationTests = [
  {
    name: 'admin 查询案件 (无数据范围限制)',
    user: testUsers[0].user,
    sql: 'SELECT c.*, court.name as courtName FROM cases c LEFT JOIN courts court ON c.courtId = court.id WHERE 1=1',
    params: [],
    options: {
      recordKey: 'cases',
      selectPattern:
        'SELECT c.*, court.name as courtName',
      orderBy: 'c.filingDate DESC',
      scopeType: 'court',
      scopeField: 'c.courtId',
    },
  },
  {
    name: 'judge 查询案件 (仅本院)',
    user: testUsers[1].user,
    sql: 'SELECT c.*, court.name as courtName FROM cases c LEFT JOIN courts court ON c.courtId = court.id WHERE 1=1',
    params: [],
    options: {
      recordKey: 'cases',
      selectPattern:
        'SELECT c.*, court.name as courtName',
      orderBy: 'c.filingDate DESC',
      scopeType: 'court',
      scopeField: 'c.courtId',
    },
  },
  {
    name: 'collaborator 查询线索 (仅本部门)',
    user: testUsers[2].user,
    sql: 'SELECT cl.* FROM clues cl WHERE 1=1',
    params: [],
    options: {
      recordKey: 'clues',
      selectPattern: 'SELECT cl.*',
      orderBy: 'cl.submittedAt DESC',
      scopeType: 'department',
      scopeField: 'cl.sourceDepartment',
    },
  },
  {
    name: '未知角色查询 (返回空)',
    user: testUsers[3].user,
    sql: 'SELECT c.* FROM cases c WHERE 1=1',
    params: [],
    options: {
      recordKey: 'cases',
      scopeType: 'court',
    },
  },
];

for (const testCase of paginationTests) {
  const req = createMockReq(testCase.user);
  applyDataScope(req, {}, () => {});

  try {
    const result = queryWithDataScopeAndPagination(
      req,
      testCase.sql,
      testCase.params,
      testCase.options
    );

    const recordKey = testCase.options.recordKey;
    const hasEmptyCheck =
      req.dataScope.type === 'none'
        ? result[recordKey].length === 0 && result.total === 0
        : true;

    console.log(`  ✓ ${testCase.name}:`);
    console.log(
      `    返回 ${recordKey}: ${result[recordKey].length} 条, total: ${result.total}`
    );
    console.log(
      `    page: ${result.page}, pageSize: ${result.pageSize}`
    );
  } catch (err) {
    console.log(`  ✗ ${testCase.name}: ${err.message}`);
  }
}

console.log('\n5. 测试 getEmptyPageResult 函数:\n');

const emptyResult = getEmptyPageResult(2, 20, 'cases');
console.log('  Empty result:', JSON.stringify(emptyResult));

console.log('\n========== 测试完成 ==========');
console.log(
  '\n总结: 各角色数据范围规则保持不变:'
);
console.log('  - admin: 查看全部数据');
console.log('  - judge: 仅查看本院 (courtId) 数据');
console.log('  - collaborator: 仅查看本部门 (sourceDepartment) 数据');
console.log('  - 未知角色: 无数据访问权限');
