const router = require('express').Router();
const XLSX = require('xlsx');
const db = require('../db/database');
const { authExport } = require('../middleware/authExport');

function getSetting(k) {
  const r = db.prepare('SELECT nilai FROM pengaturan WHERE kunci=?').get(k);
  return r ? r.nilai : '';
}

function namabulan(n) {
  return ['','Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][n];
}

function fmt(n) { return (n || 0).toLocaleString('id-ID'); }

router.get("/absensi", authExport, (req, res) => {
  const { bulan, tahun, karyawan_id, tipe } = req.query;
  const thn = tahun || new Date().getFullYear();
  const bln = String(bulan || new Date().getMonth() + 1).padStart(2, '0');

  let sql = `SELECT a.*, k.nama, k.jabatan FROM absensi a JOIN karyawan k ON a.karyawan_id = k.id WHERE strftime('%Y-%m', a.tanggal)=?`;
  const params = [`${thn}-${bln}`];
  if (karyawan_id) { sql += ` AND a.karyawan_id=?`; params.push(karyawan_id); }
  sql += ` ORDER BY k.nama, a.tanggal`;

  const data = db.prepare(sql).all(...params);
  const wb = XLSX.utils.book_new();

  if (tipe === 'rekap') {
    // Rekap per karyawan
    const header = [['No','Nama','Jabatan','Total Hadir','Terlambat (mnt)','Izin','Sakit','Cuti','Tugas Luar','Alpa','Potongan Terlambat','Potongan Alpa','Total Potongan']];
    const karyawanMap = {};
    data.forEach(a => {
      if (!karyawanMap[a.karyawan_id]) karyawanMap[a.karyawan_id] = { nama: a.nama, jabatan: a.jabatan, rows: [] };
      karyawanMap[a.karyawan_id].rows.push(a);
    });

    const rows = Object.values(karyawanMap).map((k, i) => {
      const hadir = k.rows.filter(r => r.status === 'hadir').length;
      const terlambat = k.rows.reduce((s, r) => s + (r.terlambat_menit || 0), 0);
      const izin = k.rows.filter(r => r.status === 'izin').length;
      const sakit = k.rows.filter(r => r.status === 'sakit').length;
      const cuti = k.rows.filter(r => r.status === 'cuti').length;
      const tugas = k.rows.filter(r => r.status === 'tugas_luar').length;
      const alpa = k.rows.filter(r => r.status === 'alpa').length;
      const potTerlambat = k.rows.reduce((s, r) => s + (r.potongan_terlambat || 0), 0);
      const potAbsen = k.rows.reduce((s, r) => s + (r.potongan_absen || 0), 0);
      return [i+1, k.nama, k.jabatan, hadir, terlambat, izin, sakit, cuti, tugas, alpa, potTerlambat, potAbsen, potTerlambat+potAbsen];
    });

    const ws = XLSX.utils.aoa_to_sheet([
      [`REKAP ABSENSI - ${namabulan(parseInt(bln))} ${thn}`], [],
      ...header, ...rows
    ]);
    ws['!merges'] = [{s:{r:0,c:0}, e:{r:0,c:12}}];
    ws['!cols'] = [{wch:5},{wch:25},{wch:20},{wch:12},{wch:15},{wch:8},{wch:8},{wch:8},{wch:12},{wch:8},{wch:18},{wch:15},{wch:15}];
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Absensi');
  } else {
    // Detail per hari
    const header = [['No','Tanggal','Nama','Jabatan','Jam Masuk','Jam Keluar','Status','Terlambat (mnt)','Keterangan','Pot. Terlambat','Pot. Alpa']];
    const rows = data.map((a, i) => [
      i+1, a.tanggal, a.nama, a.jabatan,
      a.jam_masuk || '-', a.jam_keluar || '-',
      a.status?.toUpperCase() || '-',
      a.terlambat_menit || 0, a.keterangan || '-',
      a.potongan_terlambat || 0, a.potongan_absen || 0
    ]);
    const ws = XLSX.utils.aoa_to_sheet([
      [`DATA ABSENSI - ${namabulan(parseInt(bln))} ${thn}`], [],
      ...header, ...rows
    ]);
    ws['!cols'] = [{wch:5},{wch:12},{wch:25},{wch:20},{wch:12},{wch:12},{wch:12},{wch:15},{wch:20},{wch:16},{wch:12}];
    XLSX.utils.book_append_sheet(wb, ws, 'Absensi');
  }

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', `attachment; filename=absensi-${thn}-${bln}.xlsx`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

router.get("/slip-gaji", authExport, (req, res) => {
  const { bulan, tahun, karyawan_id } = req.query;
  const thn = tahun || new Date().getFullYear();
  const bln = String(bulan || new Date().getMonth() + 1).padStart(2, '0');
  const periode = `${thn}-${bln}`;
  const instansi = getSetting('nama_instansi');

  let whereK = `WHERE role='karyawan' AND aktif=1`;
  if (karyawan_id) whereK += ` AND id=${karyawan_id}`;
  const karyawanList = db.prepare(`SELECT * FROM karyawan ${whereK} ORDER BY nama`).all();

  const wb = XLSX.utils.book_new();

  // Sheet 1: Rekap semua
  const rekapRows = [[`DAFTAR PEMBAYARAN HONORARIUM`], [`${instansi}`], [`Bulan : ${namabulan(parseInt(bln))} ${thn}`], [],
    ['No','Nama','Jabatan','Tunj. Jabatan','Tunj. Istri','Jml Anak','Tunj. Anak','Gaji Pokok','Pot. Terlambat','Pot. Alpa','Total Potongan','Gaji Diterima','Tanda Tangan']];

  let totalPot = 0, totalGaji = 0;

  karyawanList.forEach((k, i) => {
    const absList = db.prepare(`SELECT * FROM absensi WHERE karyawan_id=? AND strftime('%Y-%m', tanggal)=?`).all(k.id, periode);
    const potTerlambat = absList.reduce((s, a) => s + (a.potongan_terlambat || 0), 0);
    const potAbsen = absList.reduce((s, a) => s + (a.potongan_absen || 0), 0);
    const totalPotongan = potTerlambat + potAbsen;
    const gajiDiterima = Math.max(0, k.per_bulan - totalPotongan);
    totalPot += totalPotongan;
    totalGaji += gajiDiterima;

    rekapRows.push([i+1, k.nama, k.jabatan, k.tunj_jab, k.tunj_istri, k.jml_anak, k.tunj_anak,
      k.per_bulan, potTerlambat, potAbsen, totalPotongan, gajiDiterima, '']);
  });

  rekapRows.push(['','','','','','','','Jumlah','','','',totalGaji,'']);
  const wsRekap = XLSX.utils.aoa_to_sheet(rekapRows);
  wsRekap['!merges'] = [{s:{r:0,c:0},e:{r:0,c:12}},{s:{r:1,c:0},e:{r:1,c:12}},{s:{r:2,c:0},e:{r:2,c:12}}];
  wsRekap['!cols'] = [{wch:5},{wch:25},{wch:20},{wch:14},{wch:12},{wch:8},{wch:12},{wch:14},{wch:16},{wch:12},{wch:15},{wch:14},{wch:15}];
  XLSX.utils.book_append_sheet(wb, wsRekap, 'Rekap Gaji');

  // Sheet 2: Slip per karyawan
  const slipRows = [[`SLIP GAJI - ${namabulan(parseInt(bln))} ${thn}`],[`${instansi}`],[],
    ['Nama','Jabatan','Tunj. Jabatan','Tunj. Istri','Tunj. Anak','Gaji Pokok','Pot. Terlambat','Pot. Alpa','Total Potongan','Gaji Diterima']];

  karyawanList.forEach(k => {
    const absList = db.prepare(`SELECT * FROM absensi WHERE karyawan_id=? AND strftime('%Y-%m', tanggal)=?`).all(k.id, periode);
    const potTerlambat = absList.reduce((s, a) => s + (a.potongan_terlambat || 0), 0);
    const potAbsen = absList.reduce((s, a) => s + (a.potongan_absen || 0), 0);
    const totalPotongan = potTerlambat + potAbsen;
    const gajiDiterima = Math.max(0, k.per_bulan - totalPotongan);
    slipRows.push([k.nama, k.jabatan, k.tunj_jab, k.tunj_istri, k.tunj_anak, k.per_bulan, potTerlambat, potAbsen, totalPotongan, gajiDiterima]);
  });

  const wsSlip = XLSX.utils.aoa_to_sheet(slipRows);
  wsSlip['!cols'] = [{wch:25},{wch:20},{wch:14},{wch:12},{wch:12},{wch:14},{wch:16},{wch:12},{wch:15},{wch:14}];
  XLSX.utils.book_append_sheet(wb, wsSlip, 'Slip Gaji');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', `attachment; filename=slip-gaji-${thn}-${bln}.xlsx`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

module.exports = router;
