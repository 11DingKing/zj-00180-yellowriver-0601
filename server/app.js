const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const courtRoutes = require("./routes/courts");
const caseRoutes = require("./routes/cases");
const clueRoutes = require("./routes/clues");
const restorationRoutes = require("./routes/restorations");
const monitoringRoutes = require("./routes/monitoring");
const protectionRoutes = require("./routes/protection");
const warningRoutes = require("./routes/warnings");
const dashboardRoutes = require("./routes/dashboard");
const statisticsRoutes = require("./routes/statistics");
const warningScheduler = require("./services/warningScheduler");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/courts", courtRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/clues", clueRoutes);
app.use("/api/restorations", restorationRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/protection", protectionRoutes);
app.use("/api/warnings", warningRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/statistics", statisticsRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "黄河流域生态司法保护一体化平台后端服务运行正常",
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "服务器内部错误", message: err.message });
});

app.use((req, res) => {
  res.status(404).json({ error: "接口不存在" });
});

app.listen(PORT, () => {
  console.log(`🚀 黄河流域生态司法保护一体化平台后端服务启动成功`);
  console.log(`📡 服务地址: http://localhost:${PORT}`);
  console.log(`💡 健康检查: http://localhost:${PORT}/api/health`);

  if (process.env.ENABLE_WARNING_SCHEDULER !== "false") {
    warningScheduler.start(24 * 60 * 60 * 1000);
    console.log(`⏰ 预警定时任务已启动，每24小时自动检查逾期修复`);
  } else {
    console.log(`⏰ 预警定时任务已禁用`);
  }
});

module.exports = app;
