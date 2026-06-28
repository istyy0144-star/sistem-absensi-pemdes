const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/database');
const { SECRET } = require('../middleware/auth');

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM karyawan WHERE username = ? AND aktif = 1').get(username);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Username atau password salah' });
  const token = jwt.sign({ id: user.id, nama: user.nama, jabatan: user.jabatan, role: user.role }, SECRET, { expiresIn: '24h' });
  res.json({ token, user: { id: user.id, nama: user.nama, jabatan: user.jabatan, role: user.role } });
});

router.post('/change-password', require('../middleware/auth').auth, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const user = db.prepare('SELECT * FROM karyawan WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(oldPassword, user.password))
    return res.status(400).json({ error: 'Password lama salah' });
  db.prepare('UPDATE karyawan SET password = ? WHERE id = ?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
  res.json({ message: 'Password berhasil diubah' });
});

module.exports = router;
