const router = require('express').Router();
const db = require('../db/database');
const { auth, adminOnly } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const data = db.prepare('SELECT kunci, nilai FROM pengaturan').all();
  const result = {};
  data.forEach(r => result[r.kunci] = r.nilai);
  res.json(result);
});

router.put('/', auth, adminOnly, (req, res) => {
  const update = db.prepare('INSERT OR REPLACE INTO pengaturan (kunci, nilai) VALUES (?, ?)');
  const updateMany = db.transaction((items) => {
    for (const [kunci, nilai] of Object.entries(items)) update.run(kunci, String(nilai));
  });
  updateMany(req.body);
  res.json({ message: 'Pengaturan disimpan' });
});

module.exports = router;
