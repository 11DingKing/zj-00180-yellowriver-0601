import request from "./request";

export const authAPI = {
  login: (data) => request.post("/auth/login", data),
  logout: () => request.post("/auth/logout"),
  getCurrentUser: () => request.get("/auth/me"),
};

export const courtAPI = {
  getList: (params) => request.get("/courts", { params }),
  getDetail: (id) => request.get(`/courts/${id}`),
  getCases: (id, params) => request.get(`/courts/${id}/cases`, { params }),
};

export const caseAPI = {
  getList: (params) => request.get("/cases", { params }),
  getDetail: (id) => request.get(`/cases/${id}`),
  create: (data) => request.post("/cases", data),
  updateStatus: (id, data) => request.put(`/cases/${id}/status`, data),
};

export const clueAPI = {
  getList: (params) => request.get("/clues", { params }),
  getDetail: (id) => request.get(`/clues/${id}`),
  create: (data) => request.post("/clues", data),
  updateStatus: (id, data) => request.put(`/clues/${id}/status`, data),
};

export const restorationAPI = {
  getList: (params) => request.get("/restorations", { params }),
  getDetail: (id) => request.get(`/restorations/${id}`),
  getByCase: (caseId) => request.get(`/restorations/case/${caseId}`),
  getOverdueList: (params) =>
    request.get("/restorations/overdue/list", { params }),
  create: (data) => request.post("/restorations", data),
  updatePayment: (id, data) => request.put(`/restorations/${id}/payment`, data),
  verify: (id) => request.put(`/restorations/${id}/verify`),
};

export const monitoringAPI = {
  getPoints: (params) => request.get("/monitoring/points", { params }),
  getPointDetail: (id) => request.get(`/monitoring/points/${id}`),
  getData: (params) => request.get("/monitoring/data", { params }),
  getLatestData: (params) => request.get("/monitoring/data/latest", { params }),
  getTrendData: (params) => request.get("/monitoring/data/trend", { params }),
};

export const protectionAPI = {
  getList: (params) => request.get("/protection", { params }),
  getDetail: (id) => request.get(`/protection/${id}`),
};

export const warningAPI = {
  getList: (params) => request.get("/warnings", { params }),
  getDetail: (id) => request.get(`/warnings/${id}`),
  getUnhandledCount: () => request.get("/warnings/unhandled/count"),
  getOverdueByCourt: () => request.get("/warnings/overdue/by-court"),
  getOverdueSummary: () => request.get("/warnings/overdue/summary"),
  handle: (id, data) => request.put(`/warnings/${id}/handle`, data),
  urge: (id, data) => request.post(`/warnings/${id}/urge`, data),
  generate: () => request.post("/warnings/generate"),
  checkOverdue: () => request.post("/warnings/check-overdue"),
};

export const dashboardAPI = {
  getOverview: () => request.get("/dashboard/overview"),
  getCasesByCourt: () => request.get("/dashboard/cases-by-court"),
  getCasesByType: () => request.get("/dashboard/cases-by-type"),
  getCasesTrend: () => request.get("/dashboard/cases-trend"),
  getRestorationRate: () => request.get("/dashboard/restoration-rate"),
  getProtectionStatus: () => request.get("/dashboard/protection-status"),
  getCrossRegionTransfer: () => request.get("/dashboard/cross-region-transfer"),
};

export const statisticsAPI = {
  getCaseTrend: (params) => request.get("/statistics/case-trend", { params }),
  getCaseTypeDistribution: () =>
    request.get("/statistics/case-type-distribution"),
  getRestorationAnalysis: () => request.get("/statistics/restoration-analysis"),
  getCrossRegionSummary: (params) =>
    request.get("/statistics/cross-region-summary", { params }),
  getCourtPerformance: () => request.get("/statistics/court-performance"),
  getProtectionCoverage: () => request.get("/statistics/protection-coverage"),
};
