const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'pemdes-parungkamal-2026';

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Token diperlukan' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token tidak valid' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Akses admin diperlukan' });
  next();
};

module.exports = { auth, adminOnly, SECRET };
