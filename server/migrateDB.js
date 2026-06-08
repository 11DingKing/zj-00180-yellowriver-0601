const Database = require("better-sqlite3");
const path = require("path");
const dayjs = require("dayjs");
require("dotenv").config();

const dbPath = path.join(
  __dirname,
  process.env.DB_PATH || "./data/yellowriver.db",
);
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

console.log("开始数据库迁移...");

const migrations = [
  {
    version: 1,
    description: "扩展warnings表，添加courtId, caseId, urgeCount等字段",
    up: () => {
      const columns = db
        .prepare("PRAGMA table_info(warnings)")
        .all()
        .map((c) => c.name);

      if (!columns.includes("courtId")) {
        db.exec(`ALTER TABLE warnings ADD COLUMN courtId INTEGER`);
      }
      if (!columns.includes("caseId")) {
        db.exec(`ALTER TABLE warnings ADD COLUMN caseId INTEGER`);
      }
      if (!columns.includes("urgeCount")) {
        db.exec(`ALTER TABLE warnings ADD COLUMN urgeCount INTEGER DEFAULT 0`);
      }
      if (!columns.includes("lastUrgeAt")) {
        db.exec(`ALTER TABLE warnings ADD COLUMN lastUrgeAt TEXT`);
      }
      console.log("  ✓ warnings表字段扩展完成");
    },
  },
  {
    version: 2,
    description: "创建warning_urges催办记录表",
    up: () => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS warning_urges (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          warningId INTEGER NOT NULL,
          operatorId INTEGER NOT NULL,
          type TEXT NOT NULL DEFAULT 'remind',
          message TEXT,
          createdAt TEXT DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (warningId) REFERENCES warnings(id),
          FOREIGN KEY (operatorId) REFERENCES users(id)
        )
      `);
      db.exec(
        `CREATE INDEX IF NOT EXISTS idx_warning_urges_warning ON warning_urges(warningId)`,
      );
      console.log("  ✓ warning_urges表创建完成");
    },
  },
  {
    version: 3,
    description: "修复现有warnings数据，补充courtId和caseId",
    up: () => {
      const warningsToUpdate = db.prepare(`
        SELECT w.id, w.relatedId, w.type
        FROM warnings w
        WHERE w.courtId IS NULL AND w.type = 'restoration_overdue'
      `).all();

      const updateStmt = db.prepare(`
        UPDATE warnings 
        SET courtId = (SELECT c.courtId FROM restorations r LEFT JOIN cases c ON r.caseId = c.id WHERE r.id = ?),
            caseId = (SELECT r.caseId FROM restorations r WHERE r.id = ?)
        WHERE id = ?
      `);

      let updated = 0;
      warningsToUpdate.forEach((w) => {
        const result = updateStmt.run(w.relatedId, w.relatedId, w.id);
        if (result.changes > 0) updated++;
      });
      console.log(`  ✓ 已修复 ${updated} 条预警数据的courtId和caseId`);
    },
  },
  {
    version: 4,
    description: "为逾期修复生成缺失的预警",
    up: () => {
      const now = dayjs().format("YYYY-MM-DD");
      const overdueRestorations = db.prepare(`
        SELECT r.id, r.caseId, c.caseNumber, c.title, c.courtId
        FROM restorations r
        LEFT JOIN cases c ON r.caseId = c.id
        WHERE r.deadline < ? 
          AND r.status NOT IN ('completed', 'verified')
          AND r.id NOT IN (
            SELECT relatedId FROM warnings 
            WHERE type = 'restoration_overdue'
          )
      `).all(now);

      const insertStmt = db.prepare(`
        INSERT INTO warnings (type, relatedId, caseId, courtId, title, message, level)
        VALUES ('restoration_overdue', ?, ?, ?, ?, ?, 'high')
      `);

      let created = 0;
      overdueRestorations.forEach((r) => {
        insertStmt.run(
          r.id,
          r.caseId,
          r.courtId,
          "生态修复逾期预警",
          `案件「${r.caseNumber} ${r.title}」的生态修复义务已逾期，请及时督办。`,
        );
        created++;
      });
      console.log(`  ✓ 已生成 ${created} 条缺失的逾期预警`);
    },
  },
];

migrations.forEach((migration) => {
  console.log(`\n执行迁移 v${migration.version}: ${migration.description}`);
  try {
    migration.up();
  } catch (error) {
    console.error(`  ✗ 迁移失败:`, error.message);
  }
});

console.log("\n✅ 数据库迁移完成！");

db.close();
