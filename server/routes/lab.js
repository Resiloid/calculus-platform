'use strict';

const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/creatures', requireAuth, (_req, res) => {
  try {
    const rows = db.all('SELECT id, slug, name, hue, shape FROM lab_creatures ORDER BY id LIMIT 10');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Could not load the vat roster.' });
  }
});

module.exports = router;
