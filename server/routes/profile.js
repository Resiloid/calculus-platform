const express = require('express');
const db      = require('../db');
const { requireAuth }    = require('../middleware/auth');
const ALL_ACHIEVEMENTS   = require('../achievements');
const { publicUser, Avatar } = require('../user');

const router = express.Router();

// GET /api/profile
router.get('/', requireAuth, (req, res) => {
  try {
    const user = db.get(
      'SELECT id, username, avatar_color, avatar_head, avatar_torso, avatar_weapon, created_at FROM users WHERE id = ?',
      [req.userId]
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    const stats = db.get(`
      SELECT
        COUNT(*)           AS total_games,
        SUM(score)         AS total_correct,
        SUM(total)         AS total_questions,
        MAX(best_streak)   AS best_streak,
        SUM(stars)         AS total_stars
      FROM game_results WHERE user_id = ?
    `, [req.userId]);

    const levelBests = db.all(`
      SELECT level_id, difficulty,
             MAX(stars)                          AS best_stars,
             ROUND(MAX(score * 100.0 / total))   AS best_pct,
             COUNT(*)                             AS attempts
      FROM game_results WHERE user_id = ?
      GROUP BY level_id, difficulty
      ORDER BY level_id, difficulty
    `, [req.userId]);

    const myKeys = new Set(
      db.all('SELECT achievement_key FROM achievements WHERE user_id = ?', [req.userId]).map(r => r.achievement_key)
    );
    const myDates = {};
    db.all('SELECT achievement_key, unlocked_at FROM achievements WHERE user_id = ?', [req.userId])
      .forEach(r => myDates[r.achievement_key] = r.unlocked_at);

    const achievements = ALL_ACHIEVEMENTS.map(a => ({
      ...a,
      unlocked:    myKeys.has(a.key),
      unlocked_at: myDates[a.key] || null,
    }));

    res.json({
      user: { ...publicUser(user), created_at: user.created_at },
      stats,
      levelBests,
      achievements,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/profile — update avatar color and/or pixel-art loadout
router.put('/', requireAuth, (req, res) => {
  try {
    const { avatarColor, avatar } = req.body;
    if (avatarColor && /^#[0-9a-fA-F]{6}$/.test(avatarColor)) {
      db.run('UPDATE users SET avatar_color = ? WHERE id = ?', [avatarColor, req.userId]);
    }
    if (avatar && typeof avatar === 'object') {
      const loadout = Avatar.normalize(avatar);
      const unlocks = db.listUnlocks(req.userId);
      const topt = Avatar.getOption('torso', loadout.torso);
      const wopt = Avatar.getOption('weapon', loadout.weapon);
      if (topt && topt.unlock && unlocks.indexOf(topt.unlock) < 0) {
        return res.status(403).json({ error: 'That garment is still in the Treasure in the Dark.' });
      }
      if (wopt && wopt.unlock && unlocks.indexOf(wopt.unlock) < 0) {
        return res.status(403).json({ error: 'That arm is still in the mistwalker’s hoard.' });
      }
      db.run(
        'UPDATE users SET avatar_head = ?, avatar_torso = ?, avatar_weapon = ? WHERE id = ?',
        [loadout.head, loadout.torso, loadout.weapon, req.userId]
      );
    }
    const user = db.get(
      'SELECT id, username, avatar_color, avatar_head, avatar_torso, avatar_weapon FROM users WHERE id = ?',
      [req.userId]
    );
    res.json(publicUser(user));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/profile/achievements
router.get('/achievements', requireAuth, (req, res) => {
  try {
    const myDates = {};
    db.all('SELECT achievement_key, unlocked_at FROM achievements WHERE user_id = ?', [req.userId])
      .forEach(r => myDates[r.achievement_key] = r.unlocked_at);

    res.json(ALL_ACHIEVEMENTS.map(a => ({
      ...a,
      unlocked:    !!myDates[a.key],
      unlocked_at: myDates[a.key] || null,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
