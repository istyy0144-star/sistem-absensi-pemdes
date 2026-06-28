const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'absensi.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS karyawan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    jabatan TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'karyawan',
    tunj_jab REAL DEFAULT 0,
    tunj_istri REAL DEFAULT 0,
    jml_anak INTEGER DEFAULT 0,
    tunj_anak REAL DEFAULT 0,
    per_bulan REAL DEFAULT 0,
    foto_wajah TEXT,
    aktif INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS absensi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    karyawan_id INTEGER NOT NULL,
    tanggal DATE NOT NULL,
    jam_masuk TIME,
    jam_keluar TIME,
    status TEXT DEFAULT 'hadir',
    keterangan TEXT,
    foto_masuk TEXT,
    foto_keluar TEXT,
    lokasi_lat REAL,
    lokasi_lng REAL,
    terlambat_menit INTEGER DEFAULT 0,
    potongan_terlambat REAL DEFAULT 0,
    potongan_absen REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (karyawan_id) REFERENCES karyawan(id),
    UNIQUE(karyawan_id, tanggal)
  );

  CREATE TABLE IF NOT EXISTS pengaturan (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kunci TEXT UNIQUE NOT NULL,
    nilai TEXT NOT NULL
  );

  INSERT OR IGNORE INTO pengaturan (kunci, nilai) VALUES
    ('jam_masuk', '08:00'),
    ('jam_keluar', '16:00'),
    ('potongan_tidak_absen', '100000'),
    ('potongan_terlambat_per_jam', '10000'),
    ('radius_lokasi', '100'),
    ('lokasi_lat', '-7.5166'),
    ('lokasi_lng', '109.2167'),
    ('nama_instansi', 'Desa Parungkamal Kecamatan Lumbir Kabupaten Banyumas');
`);

// Seed data karyawan dari slip gaji
const bcrypt = require('bcryptjs');
const hash = bcrypt.hashSync('password123', 10);
const adminHash = bcrypt.hashSync('admin123', 10);

const karyawan = [
  { nama: 'ANDI HERMANTO', jabatan: 'SEKDES', username: 'andi', tunj_jab: 490000, tunj_istri: 159250, jml_anak: 2, tunj_anak: 159250, per_bulan: 808500 },
  { nama: 'SUDIYANTO', jabatan: 'KADUS I', username: 'sudiyanto', tunj_jab: 300000, tunj_istri: 106165, jml_anak: 2, tunj_anak: 106165, per_bulan: 512330 },
  { nama: 'BAHTIAR DWIYO KUSMONO', jabatan: 'KADUS III', username: 'bahtiar', tunj_jab: 300000, tunj_istri: 106165, jml_anak: 1, tunj_anak: 53082, per_bulan: 459247 },
  { nama: 'SUTIR', jabatan: 'KASIE PEMERINTAHAN', username: 'sutir', tunj_jab: 300000, tunj_istri: 0, jml_anak: 0, tunj_anak: 0, per_bulan: 300000 },
  { nama: 'WARSONO', jabatan: 'KASIE KESEJAHTERAAN', username: 'warsono', tunj_jab: 300000, tunj_istri: 106165, jml_anak: 0, tunj_anak: 0, per_bulan: 406165 },
  { nama: 'CHANAH FAHRU NISA', jabatan: 'KASIE PELAYANAN', username: 'chanah', tunj_jab: 300000, tunj_istri: 0, jml_anak: 1, tunj_anak: 53082, per_bulan: 353082 },
  { nama: 'SUPANGAT', jabatan: 'KAUR PERENCANAAN', username: 'supangat', tunj_jab: 300000, tunj_istri: 106165, jml_anak: 1, tunj_anak: 53082, per_bulan: 459247 },
  { nama: 'SRI PUJIYATI', jabatan: 'KAUR UMUM', username: 'sri', tunj_jab: 300000, tunj_istri: 106165, jml_anak: 2, tunj_anak: 106165, per_bulan: 512330 },
  { nama: 'KUSDI', jabatan: 'KAUR KEUANGAN', username: 'kusdi', tunj_jab: 300000, tunj_istri: 106165, jml_anak: 1, tunj_anak: 53082, per_bulan: 459247 },
];

const insertKaryawan = db.prepare(`
  INSERT OR IGNORE INTO karyawan (nama, jabatan, username, password, role, tunj_jab, tunj_istri, jml_anak, tunj_anak, per_bulan)
  VALUES (@nama, @jabatan, @username, @password, @role, @tunj_jab, @tunj_istri, @jml_anak, @tunj_anak, @per_bulan)
`);

karyawan.forEach(k => insertKaryawan.run({ ...k, password: hash, role: 'karyawan' }));

// Admin
db.prepare(`INSERT OR IGNORE INTO karyawan (nama, jabatan, username, password, role, per_bulan) VALUES (?, ?, ?, ?, ?, ?)`)
  .run('Administrator', 'ADMIN', 'admin', adminHash, 'admin', 0);

// KADUS II - kosong data
db.prepare(`INSERT OR IGNORE INTO karyawan (nama, jabatan, username, password, role, tunj_jab, per_bulan) VALUES (?, ?, ?, ?, ?, ?, ?)`)
  .run('KADUS II', 'KADUS II', 'kadus2', hash, 'karyawan', 0, 0);

module.exports = db;
