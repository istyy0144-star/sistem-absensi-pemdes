const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'pemdes-parungkamal-2026';

// Middleware khusus export: terima token dari header ATAU query param
const authExport = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.query.token;
  if (!token) return res.status(401).json({ error: 'Token diperlukan' });
  try {
    req.user = jwt.verify(token, SECRET);
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Akses admin' });
    next();
  } catch {
    res.status(401).json({ error: 'Token tidak valid' });
  }
};

module.exports = { authExport };
