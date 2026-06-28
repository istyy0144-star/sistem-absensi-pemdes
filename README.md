# 🏛️ Sistem Absensi Pemdes Parungkamal

Sistem absensi digital dengan fitur slip gaji otomatis untuk Perangkat Desa Parungkamal, Kecamatan Lumbir, Kabupaten Banyumas.

---

## ⚡ Cara Instalasi & Menjalankan

### Prasyarat
- Node.js versi 16 ke atas
- npm

### Langkah-langkah

```bash
# 1. Masuk ke folder proyek
cd absensi-pemdes-parungkamal

# 2. Install dependencies
npm install

# 3. Jalankan server
npm start
```

Server berjalan di: **http://localhost:3000**

---

## 🔐 Akun Default

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Karyawan | `andi` | `password123` |
| Karyawan | `sudiyanto` | `password123` |
| Karyawan | `bahtiar` | `password123` |
| *(dan semua karyawan lainnya)* | *(nama depan)* | `password123` |

---

## 🖥️ Akses Sistem

| Pengguna | URL | Keterangan |
|----------|-----|------------|
| Karyawan | `http://localhost:3000` | Login → otomatis ke halaman mobile |
| Admin | `http://localhost:3000` | Login admin → otomatis ke dashboard |

---

## 📱 Fitur Karyawan (Mobile)

- ✅ **Absen Masuk/Keluar** dengan kamera (Face ID)
- 📍 **Deteksi Lokasi GPS** otomatis saat absen
- 📝 **Pengajuan Izin/Sakit/Cuti/Tugas Luar**
- 📋 **Riwayat Absensi** per bulan
- 💰 **Slip Gaji Digital** dengan potongan otomatis
- 👤 **Update Face ID** dari profil
- 🔑 **Ganti Password** mandiri

---

## 🖥️ Fitur Admin (Website)

- 📊 **Dashboard** rekap absensi harian real-time
- 📋 **Kelola Absensi** (lihat & edit semua data)
- 💰 **Rekap Slip Gaji** bulanan otomatis
- 👥 **Manajemen Karyawan** (tambah/edit/nonaktifkan)
- ⚙️ **Pengaturan Sistem** (jam kerja, tarif potongan, lokasi kantor)
- 📥 **Export Excel** absensi detail, rekap absensi, dan slip gaji

---

## 💸 Aturan Potongan Gaji (Default)

| Kondisi | Potongan |
|---------|---------|
| Tidak Hadir (Alpa) | Rp 100.000 |
| Terlambat per Jam | Rp 10.000 |
| Izin / Sakit / Cuti / Tugas Luar | Rp 0 |

> Aturan ini dapat diubah di halaman **Pengaturan** panel admin.

---

## 📁 Struktur Proyek

```
absensi-pemdes/
├── server.js              # Entry point Express.js
├── db/
│   └── database.js        # SQLite + seed data awal
├── routes/
│   ├── auth.js            # Login & ganti password
│   ├── absensi.js         # Absensi masuk/keluar/izin/rekap
│   ├── karyawan.js        # CRUD karyawan
│   ├── export.js          # Export Excel absensi & slip gaji
│   └── pengaturan.js      # Pengaturan sistem
├── middleware/
│   ├── auth.js            # JWT middleware
│   └── authExport.js      # JWT via query param (untuk download)
├── public/
│   ├── index.html         # Halaman login
│   ├── karyawan.html      # App mobile karyawan
│   ├── admin.html         # Dashboard admin
│   ├── css/style.css      # Stylesheet utama
│   ├── js/utils.js        # Helper JS (API, kamera, dll)
│   └── uploads/           # Foto absensi & dokumen
└── .env                   # Konfigurasi environment
```

---

## 🔧 Konfigurasi

Edit file `.env` untuk mengubah:
```env
PORT=3000
JWT_SECRET=ganti-dengan-secret-kuat
```

---

## 📊 Data Karyawan Awal (dari Slip Gaji Maret 2026)

Data karyawan sudah diisi otomatis sesuai slip gaji:
1. Andi Hermanto — SEKDES — Rp 808.500
2. Sudiyanto — KADUS I — Rp 512.330
3. Bahtiar Dwiyo Kusmono — KADUS III — Rp 459.247
4. Sutir — KASIE Pemerintahan — Rp 300.000
5. Warsono — KASIE Kesejahteraan — Rp 406.165
6. Chanah Fahru Nisa — KASIE Pelayanan — Rp 353.082
7. Supangat — KAUR Perencanaan — Rp 459.247
8. Sri Pujiyati — KAUR Umum — Rp 512.330
9. Kusdi — KAUR Keuangan — Rp 459.247

---

Dibuat untuk Desa Parungkamal © 2026
