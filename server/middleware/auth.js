const jwt = require('jsonwebtoken');
const db = require('../db');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: '无效的认证令牌' });
    }
    
    const userRecord = db.prepare('SELECT id, username, name, role, courtId, department FROM users WHERE id = ?').get(user.id);
    if (!userRecord) {
      return res.status(403).json({ error: '用户不存在' });
    }
    
    req.user = userRecord;
    next();
  });
};

const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: '权限不足' });
    }
    next();
  };
};

const applyDataScope = (req, res, next) => {
  const user = req.user;
  
  if (user.role === 'admin') {
    req.dataScope = { type: 'all' };
  } else if (user.role === 'judge') {
    req.dataScope = { type: 'court', courtId: user.courtId, userId: user.id };
  } else if (user.role === 'collaborator') {
    req.dataScope = { type: 'department', department: user.department };
  } else {
    req.dataScope = { type: 'none' };
  }
  
  next();
};

module.exports = { authenticateToken, requireRoles, applyDataScope };
