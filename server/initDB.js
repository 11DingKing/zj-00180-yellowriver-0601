const Database = require("better-sqlite3");
const path = require("path");
const bcrypt = require("bcryptjs");
const dayjs = require("dayjs");
require("dotenv").config();

const dbPath = path.join(
  __dirname,
  process.env.DB_PATH || "./data/yellowriver.db",
);
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

console.log("开始初始化数据库...");

db.exec(`
  CREATE TABLE IF NOT EXISTS courts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL,
    region TEXT,
    address TEXT,
    contact TEXT,
    phone TEXT,
    description TEXT,
    longitude REAL,
    latitude REAL,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    updatedAt TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    courtId INTEGER,
    department TEXT,
    phone TEXT,
    email TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (courtId) REFERENCES courts(id)
  );

  CREATE TABLE IF NOT EXISTS cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    caseNumber TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'filing',
    courtId INTEGER NOT NULL,
    judgeId INTEGER,
    clueId INTEGER,
    plaintiff TEXT,
    defendant TEXT,
    description TEXT,
    amount REAL DEFAULT 0,
    filingDate TEXT,
    hearingDate TEXT,
    judgmentDate TEXT,
    closedDate TEXT,
    location TEXT,
    longitude REAL,
    latitude REAL,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    updatedAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (courtId) REFERENCES courts(id),
    FOREIGN KEY (judgeId) REFERENCES users(id),
    FOREIGN KEY (clueId) REFERENCES clues(id)
  );

  CREATE TABLE IF NOT EXISTS case_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    caseId INTEGER NOT NULL,
    status TEXT NOT NULL,
    description TEXT,
    operatorId INTEGER,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (caseId) REFERENCES cases(id),
    FOREIGN KEY (operatorId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS clues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT,
    source TEXT,
    sourceDepartment TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    submitterId INTEGER,
    handlerId INTEGER,
    caseId INTEGER,
    location TEXT,
    longitude REAL,
    latitude REAL,
    submittedAt TEXT,
    reviewedAt TEXT,
    transferredAt TEXT,
    filedAt TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    updatedAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (submitterId) REFERENCES users(id),
    FOREIGN KEY (handlerId) REFERENCES users(id),
    FOREIGN KEY (caseId) REFERENCES cases(id)
  );

  CREATE TABLE IF NOT EXISTS restorations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    caseId INTEGER NOT NULL,
    type TEXT,
    description TEXT,
    location TEXT,
    area REAL,
    amount REAL DEFAULT 0,
    paidAmount REAL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    deadline TEXT,
    startDate TEXT,
    completedDate TEXT,
    verifiedDate TEXT,
    judgeId INTEGER,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    updatedAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (caseId) REFERENCES cases(id),
    FOREIGN KEY (judgeId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS restoration_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restorationId INTEGER NOT NULL,
    amount REAL NOT NULL,
    payDate TEXT,
    payer TEXT,
    remark TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (restorationId) REFERENCES restorations(id)
  );

  CREATE TABLE IF NOT EXISTS monitoring_points (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    type TEXT NOT NULL,
    region TEXT,
    address TEXT,
    longitude REAL,
    latitude REAL,
    status TEXT DEFAULT 'active',
    description TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS monitoring_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pointId INTEGER NOT NULL,
    type TEXT NOT NULL,
    value REAL NOT NULL,
    unit TEXT,
    level TEXT,
    monitorTime TEXT NOT NULL,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (pointId) REFERENCES monitoring_points(id)
  );

  CREATE TABLE IF NOT EXISTS protection_objects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    level TEXT NOT NULL,
    region TEXT,
    address TEXT,
    area REAL,
    status TEXT DEFAULT 'protected',
    description TEXT,
    longitude REAL,
    latitude REAL,
    establishedDate TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    updatedAt TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS warnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    relatedId INTEGER,
    caseId INTEGER,
    courtId INTEGER,
    title TEXT NOT NULL,
    message TEXT,
    level TEXT NOT NULL DEFAULT 'medium',
    handled INTEGER DEFAULT 0,
    handledAt TEXT,
    handlerId INTEGER,
    remark TEXT,
    urgeCount INTEGER DEFAULT 0,
    lastUrgeAt TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (handlerId) REFERENCES users(id),
    FOREIGN KEY (caseId) REFERENCES cases(id),
    FOREIGN KEY (courtId) REFERENCES courts(id)
  );

  CREATE TABLE IF NOT EXISTS warning_urges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    warningId INTEGER NOT NULL,
    operatorId INTEGER NOT NULL,
    type TEXT NOT NULL DEFAULT 'remind',
    message TEXT,
    createdAt TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (warningId) REFERENCES warnings(id),
    FOREIGN KEY (operatorId) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_cases_court ON cases(courtId);
  CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
  CREATE INDEX IF NOT EXISTS idx_cases_type ON cases(type);
  CREATE INDEX IF NOT EXISTS idx_cases_date ON cases(filingDate);
  CREATE INDEX IF NOT EXISTS idx_clues_status ON clues(status);
  CREATE INDEX IF NOT EXISTS idx_restorations_status ON restorations(status);
  CREATE INDEX IF NOT EXISTS idx_restorations_deadline ON restorations(deadline);
  CREATE INDEX IF NOT EXISTS idx_monitoring_data_point ON monitoring_data(pointId);
  CREATE INDEX IF NOT EXISTS idx_monitoring_data_time ON monitoring_data(monitorTime);
  CREATE INDEX IF NOT EXISTS idx_warnings_handled ON warnings(handled);
  CREATE INDEX IF NOT EXISTS idx_warnings_type ON warnings(type);
  CREATE INDEX IF NOT EXISTS idx_warnings_court ON warnings(courtId);
  CREATE INDEX IF NOT EXISTS idx_warnings_case ON warnings(caseId);
  CREATE INDEX IF NOT EXISTS idx_warning_urges_warning ON warning_urges(warningId);
`);

console.log("表结构创建完成，开始插入示例数据...");

const courts = [
  {
    name: "黄河流域第一巡回法庭",
    code: "YH-001",
    type: "circuit",
    region: "青海省",
    address: "西宁市城东区",
    longitude: 101.78,
    latitude: 36.62,
    phone: "0971-12345678",
  },
  {
    name: "黄河流域第二巡回法庭",
    code: "YH-002",
    type: "circuit",
    region: "甘肃省",
    address: "兰州市城关区",
    longitude: 103.82,
    latitude: 36.06,
    phone: "0931-12345678",
  },
  {
    name: "黄河流域第三巡回法庭",
    code: "YH-003",
    type: "circuit",
    region: "宁夏回族自治区",
    address: "银川市兴庆区",
    longitude: 106.28,
    latitude: 38.47,
    phone: "0951-12345678",
  },
  {
    name: "黄河流域第四巡回法庭",
    code: "YH-004",
    type: "circuit",
    region: "内蒙古自治区",
    address: "呼和浩特市新城区",
    longitude: 111.75,
    latitude: 40.84,
    phone: "0471-12345678",
  },
  {
    name: "黄河流域第五巡回法庭",
    code: "YH-005",
    type: "circuit",
    region: "陕西省",
    address: "西安市雁塔区",
    longitude: 108.95,
    latitude: 34.27,
    phone: "029-12345678",
  },
  {
    name: "黄河流域第六巡回法庭",
    code: "YH-006",
    type: "circuit",
    region: "山西省",
    address: "太原市小店区",
    longitude: 112.55,
    latitude: 37.87,
    phone: "0351-12345678",
  },
  {
    name: "黄河流域第七巡回法庭",
    code: "YH-007",
    type: "circuit",
    region: "河南省",
    address: "郑州市金水区",
    longitude: 113.65,
    latitude: 34.76,
    phone: "0371-12345678",
  },
  {
    name: "黄河流域第八巡回法庭",
    code: "YH-008",
    type: "circuit",
    region: "山东省",
    address: "济南市历下区",
    longitude: 117.0,
    latitude: 36.67,
    phone: "0531-12345678",
  },
  {
    name: "南水北调中线沿线法院",
    code: "NSBD-001",
    type: "nsbd",
    region: "湖北省",
    address: "丹江口市",
    longitude: 111.53,
    latitude: 32.55,
    phone: "0719-12345678",
  },
  {
    name: "南水北调东线沿线法院",
    code: "NSBD-002",
    type: "nsbd",
    region: "江苏省",
    address: "扬州市邗江区",
    longitude: 119.42,
    latitude: 32.39,
    phone: "0514-12345678",
  },
];

const insertCourt = db.prepare(`
  INSERT INTO courts (name, code, type, region, address, longitude, latitude, phone)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

courts.forEach((court) => {
  insertCourt.run(
    court.name,
    court.code,
    court.type,
    court.region,
    court.address,
    court.longitude,
    court.latitude,
    court.phone,
  );
});

console.log("法庭数据插入完成");

const hashedPassword = bcrypt.hashSync("123456", 10);

const users = [
  {
    username: "admin",
    password: "123456",
    name: "系统管理员",
    role: "admin",
    phone: "13800138000",
  },
  {
    username: "judge1",
    password: "123456",
    name: "张明法官",
    role: "judge",
    courtId: 1,
    phone: "13800138001",
  },
  {
    username: "judge2",
    password: "123456",
    name: "李华法官",
    role: "judge",
    courtId: 5,
    phone: "13800138002",
  },
  {
    username: "judge3",
    password: "123456",
    name: "王强法官",
    role: "judge",
    courtId: 7,
    phone: "13800138003",
  },
  {
    username: "collab1",
    password: "123456",
    name: "环保局-刘科",
    role: "collaborator",
    department: "生态环境厅",
    phone: "13800138004",
  },
  {
    username: "collab2",
    password: "123456",
    name: "自然资源厅-陈局",
    role: "collaborator",
    department: "自然资源厅",
    phone: "13800138005",
  },
  {
    username: "collab3",
    password: "123456",
    name: "水利局-赵处",
    role: "collaborator",
    department: "水利厅",
    phone: "13800138006",
  },
];

const insertUser = db.prepare(`
  INSERT INTO users (username, password, name, role, courtId, department, phone)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

users.forEach((user) => {
  insertUser.run(
    user.username,
    user.password,
    user.name,
    user.role,
    user.courtId,
    user.department,
    user.phone,
  );
});

console.log("用户数据插入完成");

const caseTypes = [
  "water_pollution",
  "soil_pollution",
  "air_pollution",
  "illegal_mining",
  "deforestation",
  "wildlife_protection",
  "wetland_destruction",
  "other",
];
const caseStatuses = [
  "filing",
  "assigned",
  "hearing",
  "judgment",
  "restoration",
  "completed",
  "closed",
];

function randomDate(start, end) {
  return dayjs(start)
    .add(Math.floor(Math.random() * dayjs(end).diff(start, "day")), "day")
    .format("YYYY-MM-DD");
}

function randomDateTime(start, end) {
  return (
    randomDate(start, end) +
    " " +
    String(Math.floor(Math.random() * 24)).padStart(2, "0") +
    ":" +
    String(Math.floor(Math.random() * 60)).padStart(2, "0") +
    ":00"
  );
}

const cases = [];
for (let i = 1; i <= 50; i++) {
  const type = caseTypes[Math.floor(Math.random() * caseTypes.length)];
  const status = caseStatuses[Math.floor(Math.random() * caseStatuses.length)];
  const courtId = Math.floor(Math.random() * 10) + 1;
  const judgeCourt = [2, 5, 7].includes(courtId)
    ? courtId === 1
      ? 2
      : courtId === 5
        ? 3
        : 4
    : 2;
  const filingDate = randomDate("2023-01-01", "2024-12-01");

  const caseData = {
    caseNumber: `(2024)黄环资字第${String(i).padStart(4, "0")}号`,
    title: getCaseTitle(type, i),
    type,
    status,
    courtId,
    judgeId: Math.random() > 0.3 ? judgeCourt : null,
    plaintiff: getRandomPlaintiff(),
    defendant: getRandomDefendant(),
    description: getCaseDescription(type),
    amount: Math.round(Math.random() * 500 + 10) / 10,
    filingDate,
    hearingDate:
      status !== "filing" ? randomDate(filingDate, "2024-12-15") : null,
    judgmentDate: ["judgment", "restoration", "completed", "closed"].includes(
      status,
    )
      ? randomDate(filingDate, "2024-12-20")
      : null,
    closedDate: ["completed", "closed"].includes(status)
      ? randomDate(filingDate, "2024-12-25")
      : null,
    location: courts[courtId - 1].region + "某区域",
    longitude: courts[courtId - 1].longitude + (Math.random() - 0.5) * 2,
    latitude: courts[courtId - 1].latitude + (Math.random() - 0.5) * 2,
  };
  cases.push(caseData);
}

function getCaseTitle(type, i) {
  const titles = {
    water_pollution: [
      `黄河支流某河段水污染责任纠纷`,
      `某化工企业非法排污损害赔偿案`,
      `饮用水水源地污染公益诉讼`,
      `工业废水排放超标行政处罚案`,
    ],
    soil_pollution: [
      `某矿区土壤污染责任纠纷`,
      `固体废弃物非法倾倒损害赔偿`,
      `农田土壤重金属污染治理案`,
    ],
    air_pollution: [
      `某企业废气超标排放行政处罚`,
      `大气污染责任纠纷公益诉讼`,
      `燃煤锅炉超标排放整治案`,
    ],
    illegal_mining: [
      `黄河河道非法采砂刑事案`,
      `无证开采矿产资源破坏生态`,
      `矿山生态修复责任纠纷案`,
    ],
    deforestation: [
      `滥伐林木刑事附带民事公益诉讼`,
      `非法占用林地责任纠纷案`,
      `防护林带破坏赔偿案`,
    ],
    wildlife_protection: [
      `非法猎捕濒危野生动物案`,
      `破坏野生动物栖息地责任纠纷`,
      `国家级保护动物伤害赔偿案`,
    ],
    wetland_destruction: [
      `湿地生态系统破坏公益诉讼`,
      `非法围垦湿地责任纠纷案`,
      `湿地公园保护行政诉讼`,
    ],
    other: [
      `生态环境损害赔偿协议司法确认`,
      `自然资源资产产权纠纷`,
      `生态保护补偿机制纠纷案`,
    ],
  };
  return titles[type][i % titles[type].length];
}

function getRandomPlaintiff() {
  const plaintiffs = [
    "人民检察院",
    "生态环境厅",
    "自然资源厅",
    "某村民委员会",
    "黄河水利委员会",
  ];
  return plaintiffs[Math.floor(Math.random() * plaintiffs.length)];
}

function getRandomDefendant() {
  const defendants = [
    "某化工有限公司",
    "某矿业集团",
    "某建筑工程公司",
    "某造纸厂",
    "张某某",
    "李某某",
    "王某某",
    "某养殖专业合作社",
  ];
  return defendants[Math.floor(Math.random() * defendants.length)];
}

function getCaseDescription(type) {
  const descriptions = {
    water_pollution:
      "被告在生产过程中，未按规定处理工业废水，直接向黄河支流排放，导致河段水质恶化，严重影响沿岸居民饮水安全和生态环境。",
    soil_pollution:
      "被告长期在厂区内堆放工业废渣，未采取有效防渗措施，导致周边土壤和地下水受到重金属污染，需进行土壤修复治理。",
    illegal_mining:
      "被告未取得采矿许可证，擅自在黄河河道内非法采砂，破坏河道生态环境，影响防洪安全，造成国家矿产资源损失。",
    deforestation:
      "被告未经林业主管部门批准，擅自砍伐防护林林木，破坏森林资源和生态屏障，影响区域水土保持功能。",
    wildlife_protection:
      "被告违反野生动物保护法规，在禁猎区、禁猎期使用禁用工具猎捕国家二级保护动物，造成野生动物种群数量下降。",
    wetland_destruction:
      "被告非法围垦湿地，改变湿地用途，破坏湿地生态系统，影响湿地蓄洪、净化水质、生物多样性保护等功能。",
  };
  return (
    descriptions[type] ||
    "被告实施的行为造成了生态环境损害，依法应当承担相应的法律责任和生态修复义务。"
  );
}

const insertCase = db.prepare(`
  INSERT INTO cases (caseNumber, title, type, status, courtId, judgeId, plaintiff, defendant, description, amount, filingDate, hearingDate, judgmentDate, closedDate, location, longitude, latitude)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

cases.forEach((c, index) => {
  const caseId = insertCase.run(
    c.caseNumber,
    c.title,
    c.type,
    c.status,
    c.courtId,
    c.judgeId,
    c.plaintiff,
    c.defendant,
    c.description,
    c.amount,
    c.filingDate,
    c.hearingDate,
    c.judgmentDate,
    c.closedDate,
    c.location,
    c.longitude,
    c.latitude,
  ).lastInsertRowid;

  const statusFlow = [
    "filing",
    "assigned",
    "hearing",
    "judgment",
    "restoration",
    "completed",
    "closed",
  ];
  const currentIndex = statusFlow.indexOf(c.status);
  const insertProgress = db.prepare(`
    INSERT INTO case_progress (caseId, status, description, operatorId, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (let i = 0; i <= currentIndex; i++) {
    const status = statusFlow[i];
    const progressDesc = {
      filing: "案件已立案受理",
      assigned: "案件已分配承办法官",
      hearing: "案件已开庭审理",
      judgment: "案件已作出裁判",
      restoration: "进入生态修复执行阶段",
      completed: "生态修复义务已履行完毕",
      closed: "案件已结案归档",
    };
    insertProgress.run(
      caseId,
      status,
      progressDesc[status],
      c.judgeId || 1,
      randomDateTime(c.filingDate, "2024-12-25"),
    );
  }

  if (
    ["restoration", "completed", "closed"].includes(c.status) &&
    Math.random() > 0.3
  ) {
    const deadline = dayjs(c.judgmentDate || c.filingDate)
      .add(6, "month")
      .format("YYYY-MM-DD");
    const isOverdue =
      dayjs().isAfter(dayjs(deadline)) && c.status === "restoration";
    const restorationStatus = isOverdue
      ? "overdue"
      : c.status === "completed" || c.status === "closed"
        ? "completed"
        : "in_progress";

    const insertRestoration = db.prepare(`
      INSERT INTO restorations (caseId, type, description, location, area, amount, paidAmount, status, deadline, startDate, completedDate, judgeId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const paidAmount =
      restorationStatus === "completed"
        ? c.amount
        : Math.round(c.amount * Math.random() * 100) / 100;

    insertRestoration.run(
      caseId,
      "生态修复",
      "根据生效裁判文书，被告需在指定区域开展生态修复工作，包括植被恢复、水质改善、生物多样性保护等措施。",
      c.location,
      Math.round(Math.random() * 100 + 10),
      c.amount,
      paidAmount,
      restorationStatus,
      deadline,
      dayjs(c.judgmentDate || c.filingDate)
        .add(1, "month")
        .format("YYYY-MM-DD"),
      restorationStatus === "completed"
        ? dayjs(deadline).subtract(1, "month").format("YYYY-MM-DD")
        : null,
      c.judgeId || 2,
    );
  }
});

console.log("案件数据插入完成");

const clueSources = [
  "生态环境厅移送",
  "自然资源厅移送",
  "水利厅移送",
  "群众举报",
  "媒体曝光",
  "上级交办",
  "巡查发现",
];
const clueStatuses = [
  "pending",
  "reviewing",
  "transferred",
  "filed",
  "rejected",
];

for (let i = 1; i <= 30; i++) {
  const status = clueStatuses[Math.floor(Math.random() * clueStatuses.length)];
  const sourceDept =
    clueSources[Math.floor(Math.random() * clueSources.length)];
  const submitterId =
    sourceDept === "生态环境厅移送"
      ? 5
      : sourceDept === "自然资源厅移送"
        ? 6
        : sourceDept === "水利厅移送"
          ? 7
          : 1;
  const submittedAt = randomDateTime("2024-01-01", "2024-12-20");
  const hasCase = status === "filed" && Math.random() > 0.5;
  const caseId = hasCase ? Math.floor(Math.random() * 50) + 1 : null;

  db.prepare(
    `
    INSERT INTO clues (title, description, type, source, sourceDepartment, status, submitterId, handlerId, caseId, location, longitude, latitude, submittedAt, reviewedAt, transferredAt, filedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    `生态破坏线索-${i}`,
    `发现可能存在的生态环境违法行为，涉及${["水污染", "土壤污染", "非法采矿", "滥伐林木"][Math.floor(Math.random() * 4)]}，请相关部门核查处理。`,
    caseTypes[Math.floor(Math.random() * caseTypes.length)],
    sourceDept,
    sourceDept.includes("厅") ? sourceDept : "其他",
    status,
    submitterId,
    Math.random() > 0.3 ? 2 : null,
    caseId,
    courts[Math.floor(Math.random() * 10)].region,
    100 + Math.random() * 20,
    30 + Math.random() * 15,
    submittedAt,
    ["reviewing", "transferred", "filed", "rejected"].includes(status)
      ? randomDateTime(submittedAt, "2024-12-22")
      : null,
    ["transferred", "filed"].includes(status)
      ? randomDateTime(submittedAt, "2024-12-23")
      : null,
    status === "filed" ? randomDateTime(submittedAt, "2024-12-24") : null,
  );

  if (caseId) {
    db.prepare("UPDATE cases SET clueId = ? WHERE id = ?").run(i, caseId);
  }
}

console.log("线索数据插入完成");

const monitoringTypes = [
  "water_quality",
  "air_quality",
  "soil",
  "biodiversity",
  "wetland",
];
const monitoringLevels = ["excellent", "good", "moderate", "poor", "severe"];

for (let i = 1; i <= 20; i++) {
  const type =
    monitoringTypes[Math.floor(Math.random() * monitoringTypes.length)];
  const court = courts[i % courts.length];
  db.prepare(
    `
    INSERT INTO monitoring_points (name, code, type, region, address, longitude, latitude, status, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    `${court.region}${["水质", "空气", "土壤", "生态", "湿地"][monitoringTypes.indexOf(type)]}监测站-${i}`,
    `MP-${String(i).padStart(4, "0")}`,
    type,
    court.region,
    court.address + "附近",
    court.longitude + (Math.random() - 0.5) * 1,
    court.latitude + (Math.random() - 0.5) * 1,
    "active",
    `${type === "water_quality" ? "水质" : type === "air_quality" ? "空气质量" : type === "soil" ? "土壤" : type === "biodiversity" ? "生物多样性" : "湿地"}常规监测点`,
  );
}

console.log("监测点数据插入完成");

for (let pointId = 1; pointId <= 20; pointId++) {
  const point = db
    .prepare("SELECT * FROM monitoring_points WHERE id = ?")
    .get(pointId);
  for (let day = 0; day < 30; day++) {
    const monitorTime = dayjs()
      .subtract(day, "day")
      .format("YYYY-MM-DD HH:mm:ss");
    let value, level;

    if (point.type === "water_quality") {
      value = Math.round((Math.random() * 30 + 5) * 100) / 100;
      level =
        value < 10
          ? "excellent"
          : value < 20
            ? "good"
            : value < 30
              ? "moderate"
              : value < 40
                ? "poor"
                : "severe";
    } else if (point.type === "air_quality") {
      value = Math.round((Math.random() * 150 + 20) * 100) / 100;
      level =
        value < 50
          ? "excellent"
          : value < 100
            ? "good"
            : value < 150
              ? "moderate"
              : value < 200
                ? "poor"
                : "severe";
    } else if (point.type === "soil") {
      value = Math.round((Math.random() * 500 + 100) * 100) / 100;
      level =
        value < 200
          ? "excellent"
          : value < 300
            ? "good"
            : value < 400
              ? "moderate"
              : value < 500
                ? "poor"
                : "severe";
    } else {
      value = Math.round((Math.random() * 100 + 50) * 100) / 100;
      level =
        value > 85
          ? "excellent"
          : value > 70
            ? "good"
            : value > 55
              ? "moderate"
              : value > 40
                ? "poor"
                : "severe";
    }

    db.prepare(
      `
      INSERT INTO monitoring_data (pointId, type, value, unit, level, monitorTime)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    ).run(
      pointId,
      point.type,
      value,
      point.type === "water_quality"
        ? "mg/L"
        : point.type === "air_quality"
          ? "μg/m³"
          : point.type === "soil"
            ? "mg/kg"
            : "指数",
      level,
      monitorTime,
    );
  }
}

console.log("监测数据插入完成");

const protectionTypes = [
  "endangered_species",
  "wetland",
  "forest",
  "water_source",
  "cultural_relic",
];
const protectionLevels = ["national", "provincial", "municipal"];
const protectionStatuses = ["protected", "endangered", "damaged"];

const protectionNames = [
  {
    name: "黄河上游湿地国家级自然保护区",
    type: "wetland",
    level: "national",
    region: "青海省",
  },
  {
    name: "中华水韭保护地",
    type: "endangered_species",
    level: "national",
    region: "甘肃省",
  },
  {
    name: "贺兰山天然林保护区",
    type: "forest",
    level: "national",
    region: "宁夏回族自治区",
  },
  {
    name: "河套平原水源保护区",
    type: "water_source",
    level: "provincial",
    region: "内蒙古自治区",
  },
  {
    name: "壶口瀑布地质公园",
    type: "cultural_relic",
    level: "national",
    region: "陕西省",
  },
  {
    name: "汾河源头湿地保护区",
    type: "wetland",
    level: "provincial",
    region: "山西省",
  },
  {
    name: "小浪底水库水源地",
    type: "water_source",
    level: "national",
    region: "河南省",
  },
  {
    name: "黄河三角洲国家级自然保护区",
    type: "wetland",
    level: "national",
    region: "山东省",
  },
  {
    name: "大鲵国家级自然保护区",
    type: "endangered_species",
    level: "national",
    region: "湖北省",
  },
  {
    name: "丹江口库区水源保护区",
    type: "water_source",
    level: "national",
    region: "湖北省",
  },
  {
    name: "长江流域珍稀鱼类保护区",
    type: "endangered_species",
    level: "national",
    region: "江苏省",
  },
  {
    name: "太行山天然公益林",
    type: "forest",
    level: "provincial",
    region: "河南省",
  },
];

protectionNames.forEach((p, i) => {
  const court = courts.find((c) => c.region === p.region) || courts[0];
  db.prepare(
    `
    INSERT INTO protection_objects (name, type, level, region, address, area, status, description, longitude, latitude, establishedDate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    p.name,
    p.type,
    p.level,
    p.region,
    court.address,
    Math.round(Math.random() * 5000 + 100),
    protectionStatuses[Math.floor(Math.random() * protectionStatuses.length)],
    `${p.level === "national" ? "国家级" : p.level === "provincial" ? "省级" : "市级"}${p.type === "wetland" ? "湿地" : p.type === "forest" ? "森林" : p.type === "water_source" ? "水源地" : p.type === "endangered_species" ? "濒危物种" : "文物"}保护对象`,
    court.longitude + (Math.random() - 0.5) * 2,
    court.latitude + (Math.random() - 0.5) * 2,
    randomDate("2000-01-01", "2020-12-31"),
  );
});

console.log("保护对象数据插入完成");

const warningTypes = [
  "restoration_overdue",
  "monitoring_abnormal",
  "clue_pending",
];
const warningLevels = ["high", "medium", "low"];

const overdueRestorations = db
  .prepare(
    `
  SELECT r.id, r.caseId, c.caseNumber, c.title, c.courtId
  FROM restorations r
  LEFT JOIN cases c ON r.caseId = c.id
  WHERE r.deadline < ? 
    AND r.status NOT IN ('completed', 'verified')
`,
  )
  .all(dayjs().format("YYYY-MM-DD"));

overdueRestorations.forEach((r) => {
  db.prepare(
    `
    INSERT INTO warnings (type, relatedId, caseId, courtId, title, message, level)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    "restoration_overdue",
    r.id,
    r.caseId,
    r.courtId,
    "生态修复逾期预警",
    `案件「${r.caseNumber} ${r.title}」的生态修复义务已逾期，截止日期已过，请及时督办。`,
    "high",
  );
});

const abnormalMonitorData = db
  .prepare(
    `
  SELECT md.*, mp.name as pointName, mp.region
  FROM monitoring_data md
  LEFT JOIN monitoring_points mp ON md.pointId = mp.id
  WHERE md.level IN ('poor', 'severe')
  ORDER BY md.monitorTime DESC
  LIMIT 10
`,
  )
  .all();

abnormalMonitorData.forEach((md) => {
  db.prepare(
    `
    INSERT INTO warnings (type, relatedId, title, message, level)
    VALUES (?, ?, ?, ?, ?)
  `,
  ).run(
    "monitoring_abnormal",
    md.id,
    "监测数据异常预警",
    `监测点「${md.pointName}」(${md.region})监测数据异常，等级：${md.level === "poor" ? "差" : "重度污染"}，请关注。`,
    md.level === "severe" ? "high" : "medium",
  );
});

const pendingClues = db
  .prepare(
    `
  SELECT * FROM clues WHERE status = 'pending'
`,
  )
  .all();

pendingClues.forEach((c) => {
  db.prepare(
    `
    INSERT INTO warnings (type, relatedId, title, message, level)
    VALUES (?, ?, ?, ?, ?)
  `,
  ).run(
    "clue_pending",
    c.id,
    "线索待处理提醒",
    `线索「${c.title}」仍待处理，请及时审核。`,
    "low",
  );
});

console.log("预警数据插入完成");

console.log("\n✅ 数据库初始化完成！");
console.log("\n📋 示例账户：");
console.log("  管理员: admin / 123456");
console.log("  法官: judge1 / 123456 (黄河流域第一巡回法庭)");
console.log("  法官: judge2 / 123456 (黄河流域第五巡回法庭)");
console.log("  协作部门: collab1 / 123456 (生态环境厅)");
console.log("  协作部门: collab2 / 123456 (自然资源厅)");
console.log("\n📊 数据统计：");
console.log(
  `  法庭: ${db.prepare("SELECT COUNT(*) FROM courts").get()["COUNT(*)"]} 个`,
);
console.log(
  `  用户: ${db.prepare("SELECT COUNT(*) FROM users").get()["COUNT(*)"]} 个`,
);
console.log(
  `  案件: ${db.prepare("SELECT COUNT(*) FROM cases").get()["COUNT(*)"]} 件`,
);
console.log(
  `  线索: ${db.prepare("SELECT COUNT(*) FROM clues").get()["COUNT(*)"]} 条`,
);
console.log(
  `  修复项目: ${db.prepare("SELECT COUNT(*) FROM restorations").get()["COUNT(*)"]} 个`,
);
console.log(
  `  监测点: ${db.prepare("SELECT COUNT(*) FROM monitoring_points").get()["COUNT(*)"]} 个`,
);
console.log(
  `  监测数据: ${db.prepare("SELECT COUNT(*) FROM monitoring_data").get()["COUNT(*)"]} 条`,
);
console.log(
  `  保护对象: ${db.prepare("SELECT COUNT(*) FROM protection_objects").get()["COUNT(*)"]} 个`,
);
console.log(
  `  预警: ${db.prepare("SELECT COUNT(*) FROM warnings").get()["COUNT(*)"]} 条`,
);

db.close();
