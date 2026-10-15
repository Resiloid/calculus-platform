const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const db       = require('../db');
const { JWT_SECRET } = require('../middleware/auth');
const { publicUser, Avatar } = require('../user');

const router = express.Router();

const AVATAR_COLORS = [
  '#58a6ff', '#3fb950', '#bf91f3', '#e3b341',
  '#f85149', '#39d353', '#ff7b72', '#79c0ff',
];

function registerAllowed() {
  if (process.env.ALLOW_REGISTER === '1' || process.env.ALLOW_REGISTER === 'true') return true;
  if (process.env.NODE_ENV === 'production') return false;
  return true;
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    if (!registerAllowed()) {
      return res.status(403).json({ error: 'Registration is closed. Use an assigned playtest account.' });
    }
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Username and password are required' });
    if (username.length < 3 || username.length > 20)
      return res.status(400).json({ error: 'Username must be 3–20 characters' });
    if (!/^[a-zA-Z0-9_]+$/.test(username))
      return res.status(400).json({ error: 'Username may only contain letters, numbers and underscores' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    if (db.get('SELECT id FROM users WHERE username = ?', [username]))
      return res.status(409).json({ error: 'Username already taken' });

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor  = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const avatar       = Avatar.random();
    const { lastInsertRowid: userId } = db.run(
      'INSERT INTO users (username, password_hash, avatar_color, avatar_head, avatar_torso, avatar_weapon) VALUES (?, ?, ?, ?, ?, ?)',
      [username, passwordHash, avatarColor, avatar.head, avatar.torso, avatar.weapon]
    );

    const token = jwt.sign({ userId, username }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: publicUser({
      id: userId, username, avatar_color: avatarColor,
      avatar_head: avatar.head, avatar_torso: avatar.torso, avatar_weapon: avatar.weapon,
    }) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Username and password are required' });

    const user = db.get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) return res.status(401).json({ error: 'Invalid username or password' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid username or password' });

    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
