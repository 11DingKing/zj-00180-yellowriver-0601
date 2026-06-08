const db = require('../db');
const dayjs = require('dayjs');

class WarningScheduler {
  constructor() {
    this.timer = null;
    this.isRunning = false;
  }

  start(intervalMs = 24 * 60 * 60 * 1000) {
    if (this.timer) {
      console.log('预警定时任务已在运行中');
      return;
    }

    console.log('启动预警定时任务，间隔：', intervalMs, 'ms');
    this.checkAndGenerateWarnings();
    this.timer = setInterval(() => {
      this.checkAndGenerateWarnings();
    }, intervalMs);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('预警定时任务已停止');
    }
  }

  checkAndGenerateWarnings() {
    if (this.isRunning) {
      console.log('预警生成任务正在执行，跳过本次执行');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();
    console.log('[' + dayjs().format('YYYY-MM-DD HH:mm:ss') + '] 开始检查并生成逾期预警...');

    try {
      const now = dayjs().format('YYYY-MM-DD');
      
      const transaction = db.transaction(() => {
        const toBeWarned = db.prepare(`
          SELECT r.id, r.caseId, c.caseNumber, c.title, c.courtId
          FROM restorations r
          LEFT JOIN cases c ON r.caseId = c.id
          WHERE r.deadline < ? 
            AND r.status NOT IN ('completed', 'verified')
            AND r.id NOT IN (
              SELECT relatedId FROM warnings 
              WHERE type = 'restoration_overdue' AND handled = 0
            )
        `).all(now);

        const insertStmt = db.prepare(`
          INSERT INTO warnings (type, relatedId, caseId, courtId, title, message, level)
          VALUES ('restoration_overdue', ?, ?, ?, ?, ?, 'high')
        `);

        let createdCount = 0;
        toBeWarned.forEach((r) => {
          const overdueDays = dayjs().diff(dayjs(r.deadline), 'day');
          insertStmt.run(
            r.id,
            r.caseId,
            r.courtId,
            '生态修复逾期预警',
            `案件「${r.caseNumber} ${r.title}」的生态修复义务已逾期${overdueDays}天，请及时督办。`
          );
          createdCount++;
        });

        return createdCount;
      });

      const createdCount = transaction();
      const duration = Date.now() - startTime;
      console.log(`[${dayjs().format('YYYY-MM-DD HH:mm:ss')}] 预警检查完成，新增 ${createdCount} 条预警，耗时 ${duration}ms`);

      return createdCount;
    } catch (error) {
      console.error('预警生成任务执行失败:', error);
      return 0;
    } finally {
      this.isRunning = false;
    }
  }

  checkUrgeReminders() {
    console.log('检查需要自动催办的预警...');
    try {
      const now = dayjs();
      const needUrge = db.prepare(`
        SELECT w.*, c.caseNumber, c.title, court.name as courtName
        FROM warnings w
        LEFT JOIN cases c ON w.caseId = c.id
        LEFT JOIN courts court ON w.courtId = court.id
        WHERE w.type = 'restoration_overdue' 
          AND w.handled = 0
          AND (
            w.lastUrgeAt IS NULL 
            OR julianday(?) - julianday(w.lastUrgeAt) >= 7
          )
          AND julianday(?) - julianday(w.createdAt) >= 3
      `).all(now.format('YYYY-MM-DD'), now.format('YYYY-MM-DD'));

      console.log(`发现 ${needUrge.length} 条预警需要自动催办提醒`);
      return needUrge;
    } catch (error) {
      console.error('催办提醒检查失败:', error);
      return [];
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      hasTimer: !!this.timer,
      nextCheck: this.timer ? '每24小时执行一次' : '未启动'
    };
  }
}

const scheduler = new WarningScheduler();

module.exports = scheduler;
