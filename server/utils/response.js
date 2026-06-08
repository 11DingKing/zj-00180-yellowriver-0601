const sendPageResult = (res, records, total, page, pageSize, recordKey) => {
  res.json({
    [recordKey]: records,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize),
  });
};

const sendSuccess = (res, data) => {
  res.json(data);
};

const sendError = (res, status, message) => {
  res.status(status).json({ error: message });
};

const sendNotFound = (res, message) => {
  res.status(404).json({ error: message });
};

const sendForbidden = (res, message = '权限不足') => {
  res.status(403).json({ error: message });
};

const sendBadRequest = (res, message) => {
  res.status(400).json({ error: message });
};

module.exports = {
  sendPageResult,
  sendSuccess,
  sendError,
  sendNotFound,
  sendForbidden,
  sendBadRequest,
};
