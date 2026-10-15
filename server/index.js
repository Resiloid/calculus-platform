const express = require('express');
const path    = require('path');
const cors    = require('cors');
const { init: initDb } = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/auth',    require('./routes/auth'));
app.use('/api/scores',  require('./routes/scores'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/journey', require('./routes/journey'));
app.use('/api/lab',     require('./routes/lab'));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Root → login
app.get('/', (_req, res) => res.redirect('/login.html'));

// Boot
initDb().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  🎨  ColorMath Platform  →  http://localhost:${PORT}\n`);
  });
}).catch(err => {
  console.error('Failed to initialise database:', err);
  process.exit(1);
});
