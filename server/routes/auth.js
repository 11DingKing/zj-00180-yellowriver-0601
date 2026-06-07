const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  
  if (!user) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  if (password === user.password || bcrypt.compareSync(password, user.password)) {
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    const court = user.courtId ? db.prepare('SELECT name, code, type, region FROM courts WHERE id = ?').get(user.courtId) : null;

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        courtId: user.courtId,
        court: court,
        department: user.department,
        phone: user.phone
      }
    });
  } else {
    res.status(401).json({ error: '用户名或密码错误' });
  }
});

router.get('/me', authenticateToken, (req, res) => {
  const court = req.user.courtId ? db.prepare('SELECT name, code, type, region FROM courts WHERE id = ?').get(req.user.courtId) : null;
  
  res.json({
    ...req.user,
    court
  });
});

router.post('/logout', authenticateToken, (req, res) => {
  res.json({ message: '登出成功' });
});

module.exports = router;
