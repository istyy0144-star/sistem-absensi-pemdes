require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// Routes API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/absensi', require('./routes/absensi'));
app.use('/api/karyawan', require('./routes/karyawan'));
app.use('/api/export', require('./routes/export'));
app.use('/api/pengaturan', require('./routes/pengaturan'));

// SPA fallback
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server Absensi Pemdes Parungkamal berjalan di http://localhost:${PORT}`));
