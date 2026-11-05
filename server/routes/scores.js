const express = require('express');
const db      = require('../db');
const { requireAuth } = require('../middleware/auth');
const ALL_ACHIEVEMENTS  = require('../achievements');
const { Avatar } = require('../user');

const router = express.Router();

// ── Achievement checker ───────────────────────────────────────
function checkAndAward(userId, result) {
  const has   = key => !!db.get('SELECT id FROM achievements WHERE user_id = ? AND achievement_key = ?', [userId, key]);
  const award = key => { if (!has(key)) db.run('INSERT INTO achievements (user_id, achievement_key) VALUES (?, ?)', [userId, key]); };
  const newly = [];
  const tryAward = key => { if (!has(key)) { award(key); newly.push(key); } };

  // Compile all levels this user has completed (including the current result already inserted)
  const completedLevels = db.all('SELECT DISTINCT level_id FROM game_results WHERE user_id = ?', [userId]).map(r => r.level_id);
  const allLevelIds = ['vec-add', 'vec-sub', 'mat-add', 'mat-sub', 'mat-vec', 'mat-mul'];

  const totalGames = db.get('SELECT COUNT(*) as c FROM game_results WHERE user_id = ?', [userId]).c;
  if (totalGames === 1) tryAward('first-win');

  if (result.best_streak >= 5)  tryAward('streak-5');
  if (result.best_streak >= 10) tryAward('streak-10');

  if (result.stars === 3 && result.difficulty === 'easy') tryAward('3stars-easy');
  if (result.stars === 3 && result.difficulty === 'hard') tryAward('3stars-hard');

  if (result.difficulty === 'hard') tryAward('hard-any');

  if (result.level_id === 'log-statements' && result.score === result.total) {
    if (result.difficulty === 'classic' && result.total >= 10) tryAward('crier-classic-perfect');
    if (result.difficulty === 'competitive' && result.total >= 30) tryAward('crier-duel-perfect');
    if (result.difficulty === 'rush' && result.total >= 8) tryAward('crier-rush-perfect');
  }
  if (result.level_id === 'log-connectives' && result.score === result.total) {
    if (result.difficulty === 'classic' && result.total >= 20) tryAward('kerfuffle-classic-perfect');
    if (result.difficulty === 'rush' && result.total >= 8) tryAward('kerfuffle-rush-perfect');
  }
  if (result.level_id === 'log-order') {
    if (result.score === result.total && result.difficulty === 'classic' && result.total >= 20) tryAward('kerfuffle2-classic-perfect');
    if (result.score === result.total && result.difficulty === 'rush' && result.total >= 8) tryAward('kerfuffle2-rush-perfect');
    if (result.difficulty === 'survival' && result.score >= 10) tryAward('kerfuffle2-survival-10');
  }
  if (result.level_id === 'log-truthtable') {
    if (result.score === result.total && result.difficulty === 'classic' && result.total >= 20) tryAward('silk-classic-perfect');
    if (result.score === result.total && result.difficulty === 'disputes' && result.total >= 8) tryAward('silk-disputes-perfect');
    if (result.score === result.total && result.difficulty === 'rush' && result.total >= 8) tryAward('silk-rush-perfect');
    if (result.difficulty === 'survival' && result.score >= 10) tryAward('silk-survival-10');
  }
  if (result.level_id === 'set-notation' && result.score === result.total) {
    if (result.difficulty === 'classic' && result.total >= 12) tryAward('roster-classic-perfect');
    if (result.difficulty === 'rush' && result.total >= 8) tryAward('roster-rush-perfect');
  }
  if (result.level_id === 'set-numbers') {
    // Story/Hard: a clean run has best_streak === number of coins resolved (no misses).
    const n = result.total;
    const clean = n > 0 && result.best_streak === n;
    if (result.difficulty === 'story' && clean && n >= 8) tryAward('coinado-story-perfect');
    if (result.difficulty === 'hard' && clean && n >= 12) tryAward('coinado-hard-perfect');
    if (result.difficulty === 'survival' && result.score >= 15) tryAward('coinado-survival-15');
    if (result.best_streak >= 8) tryAward('coinado-streak-8');
  }
  if (result.level_id === 'set-ops' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'normal') tryAward('dispute-normal-perfect');
    if (result.difficulty === 'hard') tryAward('dispute-hard-perfect');
  }
  if (result.level_id === 'frac-dec' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'normal') tryAward('ration-fractions-perfect');
    if (result.difficulty === 'hard') tryAward('ration-decimals-perfect');
  }
  if (result.level_id === 'pct-share') {
    if (result.difficulty === 'normal' && result.score === result.total && result.total >= 6) tryAward('loot-contracts-perfect');
    if (result.difficulty === 'hard' && result.score === result.total && result.total >= 6) tryAward('loot-vault-perfect');
    if (result.difficulty === 'rush' && result.best_streak >= 6 && result.score >= 600) tryAward('loot-crunch-clear');
  }
  if (result.level_id === 'alg-order' && result.score === result.total && result.difficulty === 'classic' && result.total >= 10) {
    tryAward('ship-classic-perfect');
  }
  if (result.level_id === 'alg-order-rush' && result.difficulty === 'rush' && result.score >= 1200 && result.best_streak >= 6) {
    tryAward('ship-rush-perfect');
  }
  if (result.level_id === 'alg-order-2' && result.score === result.total && result.difficulty === 'classic' && result.total >= 10) {
    tryAward('ship2-classic-perfect');
  }
  if (result.level_id === 'pow-crates' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'normal') tryAward('crates-apprentice-perfect');
    if (result.difficulty === 'hard') tryAward('crates-adept-perfect');
  }
  if (result.level_id === 'pow-roots' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'normal') tryAward('pack-apprentice-perfect');
    if (result.difficulty === 'hard') tryAward('pack-adept-perfect');
  }
  if (result.level_id === 'pow-neg' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'normal') tryAward('alchemy-apprentice-perfect');
    if (result.difficulty === 'hard') tryAward('alchemy-adept-perfect');
  }

  if (result.level_id === 'sci-note' && result.stars === 3) {
    if (result.difficulty === 'normal') tryAward('portals-dock-fast');
    if (result.difficulty === 'hard') tryAward('portals-warp-fast');
  }
  if (result.level_id === 'bin-expand' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'normal') tryAward('mutate-beasts-perfect');
    if (result.difficulty === 'hard') tryAward('mutate-traits-perfect');
    if (result.difficulty === 'expert') tryAward('mutate-counts-perfect');
    if (result.difficulty === 'final') tryAward('mutate-final-perfect');
  }
  if (result.level_id === 'eq-linear' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-trail-perfect');
    if (result.difficulty === 'hard') tryAward('mist-thicket-perfect');
  }
  if (result.level_id === 'eq-ops' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-ops-story-perfect');
    if (result.difficulty === 'hard') tryAward('mist-ops-hard-perfect');
  }
  if (result.level_id === 'eq-frac' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-frac-story-perfect');
    if (result.difficulty === 'hard') tryAward('mist-frac-hard-perfect');
  }
  if (result.level_id === 'eq-powroot' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-pow-story-perfect');
    if (result.difficulty === 'hard') tryAward('mist-pow-hard-perfect');
  }
  if (result.level_id === 'eq-vieta-1' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-vieta1-story-perfect');
  }
  if (result.level_id === 'eq-vieta-2' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-vieta2-story-perfect');
  }
  if (result.level_id === 'eq-disc-1' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-disc1-story-perfect');
  }
  if (result.level_id === 'eq-disc-2' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-disc2-story-perfect');
  }
  if (result.level_id === 'eq-summit' && result.difficulty !== 'endless' && result.total >= 4) {
    tryAward('mist-hoard-arms');
    if (result.score === result.total) tryAward('mist-summit-story-perfect');
  }
  if (result.level_id === 'eq-words' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('mist-riddle-story-perfect');
  }
  if (result.level_id === 'sys-graph' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('cat-cave-story-perfect');
    if (result.difficulty === 'hard') tryAward('cat-cave-hard-perfect');
  }
  if (result.level_id === 'sys-elim' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('cat-elim-story-perfect');
    if (result.difficulty === 'hard') tryAward('cat-elim-hard-perfect');
  }
  if (result.level_id === 'sys-sub' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('cat-sub-story-perfect');
    if (result.difficulty === 'hard') tryAward('cat-sub-hard-perfect');
  }
  if (result.level_id === 'sys-2var' && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('cat-seals-story-perfect');
    if (result.difficulty === 'hard') tryAward('cat-seals-hard-perfect');
  }
  if (result.level_id === 'sys-deep' && result.difficulty !== 'endless' && result.total >= 6) {
    tryAward('cat-dark-clothes');
    if (result.score === result.total) {
      if (result.difficulty === 'story') tryAward('cat-deep-story-perfect');
      if (result.difficulty === 'hard') tryAward('cat-deep-hard-perfect');
    }
  }
  if (result.difficulty === 'endless' && result.score >= 15) {
    if (result.level_id === 'eq-linear') tryAward('mist-eq-linear-endless-15');
    if (result.level_id === 'eq-ops') tryAward('mist-eq-ops-endless-15');
    if (result.level_id === 'eq-frac') tryAward('mist-eq-frac-endless-15');
    if (result.level_id === 'eq-powroot') tryAward('mist-eq-powroot-endless-15');
    if (result.level_id === 'eq-vieta-1') tryAward('mist-eq-vieta-1-endless-15');
    if (result.level_id === 'eq-vieta-2') tryAward('mist-eq-vieta-2-endless-15');
    if (result.level_id === 'eq-disc-1') tryAward('mist-eq-disc-1-endless-15');
    if (result.level_id === 'eq-disc-2') tryAward('mist-eq-disc-2-endless-15');
    if (result.level_id === 'eq-summit') tryAward('mist-eq-summit-endless-15');
    if (result.level_id === 'eq-words') tryAward('mist-eq-words-endless-15');
    if (result.level_id === 'sys-2var') tryAward('cat-sys-2var-endless-15');
    if (result.level_id === 'sys-graph') tryAward('cat-sys-graph-endless-15');
    if (result.level_id === 'sys-elim') tryAward('cat-sys-elim-endless-15');
    if (result.level_id === 'sys-sub') tryAward('cat-sys-sub-endless-15');
    if (result.level_id === 'sys-deep') tryAward('cat-sys-deep-endless-15');
    if (result.level_id.indexOf('fn-') === 0) tryAward('twr-' + result.level_id + '-endless-15');
  }

  const FN_IDS = ['fn-notation','fn-eval','fn-domain','fn-codomain','fn-range','fn-linear','fn-quad','fn-graph','fn-transform','fn-intersect','fn-inverse'];
  if (FN_IDS.indexOf(result.level_id) >= 0 && result.score === result.total && result.total >= 6) {
    if (result.difficulty === 'story') tryAward('twr-' + result.level_id + '-story-perfect');
  }

  if (['vec-add','vec-sub'].every(l => completedLevels.includes(l))) tryAward('vec-both');
  if (['mat-add','mat-sub'].every(l => completedLevels.includes(l))) tryAward('mat-arith');
  if (result.level_id === 'mat-mul') tryAward('mat-mul-any');
  if (allLevelIds.every(l => completedLevels.includes(l))) tryAward('all-levels');

  return newly.map(key => ALL_ACHIEVEMENTS.find(a => a.key === key)).filter(Boolean);
}

// POST /api/scores — submit a game result
router.post('/', requireAuth, (req, res) => {
  try {
    const {
      game_id = 'colormath',
      level_id,
      score, total, difficulty, stars,
      best_streak = 0,
      play_mode = 'practice',
      node_id = null,
    } = req.body;
    if (!level_id || score == null || !total || !difficulty || stars == null)
      return res.status(400).json({ error: 'Missing required fields' });

    const mode = play_mode === 'journey' ? 'journey' : 'practice';

    db.run(
      'INSERT INTO game_results (user_id, game_id, level_id, play_mode, node_id, score, total, difficulty, stars, best_streak) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [req.userId, game_id, level_id, mode, node_id, score, total, difficulty, stars, best_streak]
    );

    const newAchievements = checkAndAward(req.userId, { level_id, score, total, difficulty, stars, best_streak });
    const newUnlocks = [];
    if (level_id === 'eq-summit' && difficulty !== 'endless' && Number(total) >= 4) {
      if (db.grantUnlock(req.userId, 'mist-hoard')) newUnlocks.push('mist-hoard');
    }
    if (level_id === 'sys-deep' && difficulty !== 'endless' && Number(total) >= 6) {
      if (db.grantUnlock(req.userId, 'dark-hoard')) newUnlocks.push('dark-hoard');
    }
    res.json({ success: true, newAchievements, newUnlocks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/scores/leaderboard/:level_id?difficulty=easy|hard
router.get('/leaderboard/:level_id', (req, res) => {
  try {
    const { level_id } = req.params;
    const { difficulty } = req.query;

    const params  = [level_id];
    const diffClause = difficulty ? 'AND gr.difficulty = ?' : '';
    if (difficulty) params.push(difficulty);

    const rows = db.all(`
      SELECT
        u.username,
        u.avatar_color,
        u.avatar_head,
        u.avatar_torso,
        u.avatar_weapon,
        MAX(gr.stars)                          AS best_stars,
        ROUND(MAX(gr.score * 100.0 / gr.total)) AS best_pct,
        COUNT(*)                                AS attempts,
        MAX(gr.completed_at)                    AS last_played
      FROM game_results gr
      JOIN users u ON gr.user_id = u.id
      WHERE gr.level_id = ? ${diffClause}
      GROUP BY gr.user_id
      ORDER BY best_pct DESC, best_stars DESC
      LIMIT 100
    `, params);

    res.json(rows.map(r => ({
      username: r.username,
      avatarColor: r.avatar_color,
      avatar: Avatar.normalize({
        head: r.avatar_head, torso: r.avatar_torso, weapon: r.avatar_weapon,
      }),
      best_stars: r.best_stars,
      best_pct: r.best_pct,
      attempts: r.attempts,
      last_played: r.last_played,
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/scores/my — current user's recent results
router.get('/my', requireAuth, (req, res) => {
  try {
    const rows = db.all(
      'SELECT * FROM game_results WHERE user_id = ? ORDER BY completed_at DESC LIMIT 2000',
      [req.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/scores/export — research dump (all playtest results)
router.get('/export', (req, res) => {
  const key = process.env.RESEARCH_EXPORT_KEY;
  if (!key) return res.status(404).json({ error: 'Export is not enabled' });
  const given = req.query.key || req.headers['x-export-key'];
  if (given !== key) return res.status(401).json({ error: 'Invalid export key' });

  try {
    const rows = db.all(`
      SELECT
        u.username,
        gr.game_id,
        gr.level_id,
        gr.play_mode,
        gr.node_id,
        gr.score,
        gr.total,
        gr.difficulty,
        gr.stars,
        gr.best_streak,
        gr.completed_at
      FROM game_results gr
      JOIN users u ON u.id = gr.user_id
      ORDER BY gr.completed_at ASC, gr.id ASC
    `);

    if ((req.query.format || '') === 'csv') {
      const header = 'username,game_id,level_id,play_mode,node_id,score,total,difficulty,stars,best_streak,completed_at';
      const lines = rows.map(r => [
        r.username, r.game_id, r.level_id, r.play_mode, r.node_id,
        r.score, r.total, r.difficulty, r.stars, r.best_streak, r.completed_at,
      ].map(v => {
        const s = v == null ? '' : String(v);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(','));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="playtest-scores.csv"');
      return res.send([header].concat(lines).join('\n'));
    }

    res.json({ count: rows.length, results: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
