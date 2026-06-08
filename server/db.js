const Database = require("better-sqlite3");
const path = require("path");
require("dotenv").config();

const dbPath = path.join(
  __dirname,
  process.env.DB_PATH || "./data/yellowriver.db",
);
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

module.exports = db;
