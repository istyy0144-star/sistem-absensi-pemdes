const router = require('express').Router();
const db = require('../db/database');
const { auth, adminOnly } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Profil sendiri
router.get('/profil', auth, (req, res) => {
  const u = db.prepare('SELECT id,nama,jabatan,username,role,tunj_jab,tunj_istri,jml_anak,tunj_anak,per_bulan,foto_wajah FROM karyawan WHERE id=?').get(req.user.id);
  res.json(u);
});

// Update foto wajah (Face ID)
router.put('/foto-wajah', auth, (req, res) => {
  const { foto_wajah } = req.body;
  db.prepare('UPDATE karyawan SET foto_wajah=? WHERE id=?').run(foto_wajah, req.user.id);
  res.json({ message: 'Foto wajah berhasil disimpan' });
});

// ADMIN: List karyawan
router.get('/', auth, adminOnly, (req, res) => {
  const data = db.prepare(`SELECT id,nama,jabatan,username,role,tunj_jab,tunj_istri,jml_anak,tunj_anak,per_bulan,aktif FROM karyawan ORDER BY nama`).all();
  res.json(data);
});

// ADMIN: Tambah karyawan
router.post('/', auth, adminOnly, (req, res) => {
  const { nama, jabatan, username, password, tunj_jab, tunj_istri, jml_anak, tunj_anak, per_bulan } = req.body;
  try {
    db.prepare(`INSERT INTO karyawan (nama,jabatan,username,password,role,tunj_jab,tunj_istri,jml_anak,tunj_anak,per_bulan) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(nama, jabatan, username, bcrypt.hashSync(password || 'password123', 10), 'karyawan', tunj_jab || 0, tunj_istri || 0, jml_anak || 0, tunj_anak || 0, per_bulan || 0);
    res.json({ message: 'Karyawan berhasil ditambahkan' });
  } catch (e) {
    res.status(400).json({ error: 'Username sudah digunakan' });
  }
});

// ADMIN: Edit karyawan
router.put('/:id', auth, adminOnly, (req, res) => {
  const { nama, jabatan, tunj_jab, tunj_istri, jml_anak, tunj_anak, per_bulan, aktif, password } = req.body;
  const k = db.prepare('SELECT * FROM karyawan WHERE id=?').get(req.params.id);
  if (!k) return res.status(404).json({ error: 'Tidak ditemukan' });

  if (password) db.prepare('UPDATE karyawan SET password=? WHERE id=?').run(bcrypt.hashSync(password, 10), req.params.id);
  db.prepare(`UPDATE karyawan SET nama=?,jabatan=?,tunj_jab=?,tunj_istri=?,jml_anak=?,tunj_anak=?,per_bulan=?,aktif=? WHERE id=?`)
    .run(nama || k.nama, jabatan || k.jabatan, tunj_jab ?? k.tunj_jab, tunj_istri ?? k.tunj_istri,
      jml_anak ?? k.jml_anak, tunj_anak ?? k.tunj_anak, per_bulan ?? k.per_bulan, aktif ?? k.aktif, req.params.id);
  res.json({ message: 'Karyawan diperbarui' });
});

module.exports = router;
