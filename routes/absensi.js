const router = require('express').Router();
const db = require('../db/database');
const { auth, adminOnly } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

function getSetting(kunci) {
  const r = db.prepare('SELECT nilai FROM pengaturan WHERE kunci = ?').get(kunci);
  return r ? r.nilai : null;
}

function hitungTerlambat(jamMasuk) {
  const batasJam = getSetting('jam_masuk') || '08:00';
  const [bH, bM] = batasJam.split(':').map(Number);
  const [jH, jM] = jamMasuk.split(':').map(Number);
  const batasMenit = bH * 60 + bM;
  const masukmenit = jH * 60 + jM;
  return Math.max(0, masukmenit - batasMenit);
}

function hitungPotongan(terlambatMenit, status) {
  const potonganAbsen = parseFloat(getSetting('potongan_tidak_absen') || '100000');
  const potonganTerlambatPerJam = parseFloat(getSetting('potongan_terlambat_per_jam') || '10000');

  if (status === 'alpa') return { potongan_absen: potonganAbsen, potongan_terlambat: 0 };
  if (['izin', 'sakit', 'cuti', 'tugas_luar'].includes(status)) return { potongan_absen: 0, potongan_terlambat: 0 };

  const jam = terlambatMenit / 60;
  return { potongan_absen: 0, potongan_terlambat: Math.floor(jam) * potonganTerlambatPerJam };
}

// Absen masuk
router.post('/masuk', auth, upload.single('foto'), (req, res) => {
  const { lokasi_lat, lokasi_lng } = req.body;
  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toTimeString().slice(0, 5);

  const existing = db.prepare('SELECT * FROM absensi WHERE karyawan_id = ? AND tanggal = ?').get(req.user.id, today);
  if (existing && existing.jam_masuk) return res.status(400).json({ error: 'Sudah absen masuk hari ini' });

  const terlambatMenit = hitungTerlambat(now);
  const { potongan_absen, potongan_terlambat } = hitungPotongan(terlambatMenit, 'hadir');
  const foto = req.file ? `/uploads/${req.file.filename}` : null;

  if (existing) {
    db.prepare(`UPDATE absensi SET jam_masuk=?, foto_masuk=?, lokasi_lat=?, lokasi_lng=?, terlambat_menit=?, potongan_terlambat=?, status='hadir' WHERE id=?`)
      .run(now, foto, lokasi_lat, lokasi_lng, terlambatMenit, potongan_terlambat, existing.id);
  } else {
    db.prepare(`INSERT INTO absensi (karyawan_id,tanggal,jam_masuk,foto_masuk,lokasi_lat,lokasi_lng,status,terlambat_menit,potongan_terlambat,potongan_absen) VALUES (?,?,?,?,?,?,'hadir',?,?,?)`)
      .run(req.user.id, today, now, foto, lokasi_lat, lokasi_lng, terlambatMenit, potongan_terlambat, potongan_absen);
  }

  res.json({ message: 'Absen masuk berhasil', jam: now, terlambat: terlambatMenit, potongan: potongan_terlambat });
});

// Absen keluar
router.post('/keluar', auth, upload.single('foto'), (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toTimeString().slice(0, 5);

  const absensi = db.prepare('SELECT * FROM absensi WHERE karyawan_id = ? AND tanggal = ?').get(req.user.id, today);
  if (!absensi || !absensi.jam_masuk) return res.status(400).json({ error: 'Belum absen masuk' });
  if (absensi.jam_keluar) return res.status(400).json({ error: 'Sudah absen keluar hari ini' });

  const foto = req.file ? `/uploads/${req.file.filename}` : null;
  db.prepare('UPDATE absensi SET jam_keluar=?, foto_keluar=? WHERE id=?').run(now, foto, absensi.id);
  res.json({ message: 'Absen keluar berhasil', jam: now });
});

// Izin / Sakit / Cuti / Tugas Luar
router.post('/izin', auth, upload.single('dokumen'), (req, res) => {
  const { status, keterangan, tanggal } = req.body;
  const tgl = tanggal || new Date().toISOString().split('T')[0];
  const statusValid = ['izin', 'sakit', 'cuti', 'tugas_luar'];
  if (!statusValid.includes(status)) return res.status(400).json({ error: 'Status tidak valid' });

  const existing = db.prepare('SELECT * FROM absensi WHERE karyawan_id = ? AND tanggal = ?').get(req.user.id, tgl);
  const foto = req.file ? `/uploads/${req.file.filename}` : null;

  if (existing) {
    db.prepare('UPDATE absensi SET status=?, keterangan=?, foto_masuk=?, potongan_absen=0, potongan_terlambat=0 WHERE id=?')
      .run(status, keterangan, foto, existing.id);
  } else {
    db.prepare('INSERT INTO absensi (karyawan_id,tanggal,status,keterangan,foto_masuk,potongan_absen,potongan_terlambat) VALUES (?,?,?,?,?,0,0)')
      .run(req.user.id, tgl, status, keterangan, foto);
  }
  res.json({ message: `${status} berhasil diajukan` });
});

// Riwayat absensi karyawan
router.get('/riwayat', auth, (req, res) => {
  const { bulan, tahun } = req.query;
  const thn = tahun || new Date().getFullYear();
  const bln = bulan || (new Date().getMonth() + 1).toString().padStart(2, '0');
  const data = db.prepare(`SELECT * FROM absensi WHERE karyawan_id = ? AND strftime('%Y-%m', tanggal) = ? ORDER BY tanggal DESC`)
    .all(req.user.id, `${thn}-${String(bln).padStart(2, '0')}`);
  res.json(data);
});

// Status absensi hari ini
router.get('/hari-ini', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const data = db.prepare('SELECT * FROM absensi WHERE karyawan_id = ? AND tanggal = ?').get(req.user.id, today);
  res.json(data || null);
});

// ADMIN: Semua absensi
router.get('/semua', auth, adminOnly, (req, res) => {
  const { bulan, tahun, karyawan_id } = req.query;
  let sql = `SELECT a.*, k.nama, k.jabatan FROM absensi a JOIN karyawan k ON a.karyawan_id = k.id WHERE 1=1`;
  const params = [];

  if (bulan && tahun) {
    sql += ` AND strftime('%Y-%m', a.tanggal) = ?`;
    params.push(`${tahun}-${String(bulan).padStart(2, '0')}`);
  }
  if (karyawan_id) { sql += ` AND a.karyawan_id = ?`; params.push(karyawan_id); }
  sql += ` ORDER BY a.tanggal DESC, k.nama`;

  res.json(db.prepare(sql).all(...params));
});

// ADMIN: Edit absensi
router.put('/:id', auth, adminOnly, (req, res) => {
  const { jam_masuk, jam_keluar, status, keterangan } = req.body;
  const absensi = db.prepare('SELECT * FROM absensi WHERE id = ?').get(req.params.id);
  if (!absensi) return res.status(404).json({ error: 'Data tidak ditemukan' });

  const terlambatMenit = jam_masuk ? hitungTerlambat(jam_masuk) : absensi.terlambat_menit;
  const { potongan_absen, potongan_terlambat } = hitungPotongan(terlambatMenit, status || absensi.status);

  db.prepare(`UPDATE absensi SET jam_masuk=?,jam_keluar=?,status=?,keterangan=?,terlambat_menit=?,potongan_terlambat=?,potongan_absen=? WHERE id=?`)
    .run(jam_masuk || absensi.jam_masuk, jam_keluar || absensi.jam_keluar, status || absensi.status,
      keterangan || absensi.keterangan, terlambatMenit, potongan_terlambat, potongan_absen, req.params.id);

  res.json({ message: 'Data absensi diperbarui' });
});

// Rekap slip gaji bulanan (untuk export)
router.get('/rekap-gaji', auth, (req, res) => {
  const { bulan, tahun, karyawan_id } = req.query;
  const thn = tahun || new Date().getFullYear();
  const bln = String(bulan || new Date().getMonth() + 1).padStart(2, '0');
  const periode = `${thn}-${bln}`;

  let whereKaryawan = req.user.role === 'admin' ? '' : `AND k.id = ${req.user.id}`;
  if (req.user.role === 'admin' && karyawan_id) whereKaryawan = `AND k.id = ${karyawan_id}`;

  const karyawanList = db.prepare(`SELECT * FROM karyawan WHERE role = 'karyawan' AND aktif = 1 ${whereKaryawan} ORDER BY nama`).all();

  const result = karyawanList.map(k => {
    const absensiList = db.prepare(`SELECT * FROM absensi WHERE karyawan_id = ? AND strftime('%Y-%m', tanggal) = ?`).all(k.id, periode);
    const hariKerja = absensiList.filter(a => ['hadir', 'izin', 'sakit', 'cuti', 'tugas_luar'].includes(a.status)).length;
    const totalPotonganTerlambat = absensiList.reduce((s, a) => s + (a.potongan_terlambat || 0), 0);
    const totalPotonganAbsen = absensiList.reduce((s, a) => s + (a.potongan_absen || 0), 0);
    const totalPotongan = totalPotonganTerlambat + totalPotonganAbsen;
    const gajiDiterima = Math.max(0, k.per_bulan - totalPotongan);

    return {
      id: k.id, nama: k.nama, jabatan: k.jabatan,
      tunj_jab: k.tunj_jab, tunj_istri: k.tunj_istri,
      jml_anak: k.jml_anak, tunj_anak: k.tunj_anak,
      per_bulan: k.per_bulan,
      hari_kerja: hariKerja,
      terlambat_total: absensiList.reduce((s, a) => s + (a.terlambat_menit || 0), 0),
      potongan_terlambat: totalPotonganTerlambat,
      potongan_absen: totalPotonganAbsen,
      total_potongan: totalPotongan,
      gaji_diterima: gajiDiterima,
      absensi: absensiList
    };
  });

  res.json(result);
});

module.exports = router;
