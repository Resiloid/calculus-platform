// Database layer — sql.js (pure-JS SQLite, no native compilation needed)
const initSqlJs = require('sql.js');
const fs        = require('fs');
const path      = require('path');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, '..', 'colormath.db');
let _db = null;

async function init() {
  const SQL = await initSqlJs();

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (fs.existsSync(DB_PATH)) {
    _db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    _db = new SQL.Database();
  }

  _db.exec(`PRAGMA foreign_keys = ON`);

  _db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT    UNIQUE NOT NULL,
      password_hash TEXT    NOT NULL,
      avatar_color  TEXT    NOT NULL DEFAULT '#58a6ff',
      avatar_head   TEXT    NOT NULL DEFAULT 'short',
      avatar_torso  TEXT    NOT NULL DEFAULT 'tunic',
      avatar_weapon TEXT    NOT NULL DEFAULT 'sword',
      created_at    TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS game_results (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id      INTEGER NOT NULL REFERENCES users(id),
      game_id      TEXT    NOT NULL DEFAULT 'colormath',
      level_id     TEXT    NOT NULL,
      play_mode    TEXT    NOT NULL DEFAULT 'practice',
      node_id      TEXT,
      score        INTEGER NOT NULL,
      total        INTEGER NOT NULL,
      difficulty   TEXT    NOT NULL,
      stars        INTEGER NOT NULL,
      best_streak  INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         INTEGER NOT NULL REFERENCES users(id),
      achievement_key TEXT    NOT NULL,
      unlocked_at     TEXT    DEFAULT (datetime('now')),
      UNIQUE(user_id, achievement_key)
    );

    CREATE TABLE IF NOT EXISTS lab_creatures (
      id    INTEGER PRIMARY KEY AUTOINCREMENT,
      slug  TEXT UNIQUE NOT NULL,
      name  TEXT NOT NULL,
      hue   TEXT NOT NULL,
      shape TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_unlocks (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id),
      unlock_key  TEXT    NOT NULL,
      granted_at  TEXT    DEFAULT (datetime('now')),
      UNIQUE(user_id, unlock_key)
    );
  `);

  _migrate();
  await _seedPlaytesters();
  _save();
  return _db;
}

function _hasColumn(table, col) {
  return all(`PRAGMA table_info(${table})`).some(c => c.name === col);
}

function _migrate() {
  if (!_hasColumn('users', 'avatar_head')) {
    _db.exec(`ALTER TABLE users ADD COLUMN avatar_head TEXT NOT NULL DEFAULT 'short'`);
  }
  if (!_hasColumn('users', 'avatar_torso')) {
    _db.exec(`ALTER TABLE users ADD COLUMN avatar_torso TEXT NOT NULL DEFAULT 'tunic'`);
  }
  if (!_hasColumn('users', 'avatar_weapon')) {
    _db.exec(`ALTER TABLE users ADD COLUMN avatar_weapon TEXT NOT NULL DEFAULT 'sword'`);
  }
  if (!_hasColumn('game_results', 'play_mode')) {
    _db.exec(`ALTER TABLE game_results ADD COLUMN play_mode TEXT NOT NULL DEFAULT 'practice'`);
  }
  if (!_hasColumn('game_results', 'node_id')) {
    _db.exec(`ALTER TABLE game_results ADD COLUMN node_id TEXT`);
  }

  _seedLabCreatures();

  const testUser = get('SELECT id FROM users WHERE username = ?', ['testuser']);
  if (testUser) {
    _ensureTestJourney(testUser.id, 'wizard', 'pow-crates', 'mkt-crates', 'normal');
    _ensureTestJourney(testUser.id, 'valley', 'eq-vieta-1', 'val-vieta-1', 'story');
    _ensureTestJourney(testUser.id, 'valley', 'eq-vieta-2', 'val-vieta-2', 'story');
    _ensureTestJourney(testUser.id, 'valley', 'eq-disc-1', 'val-disc-1', 'story');
    _ensureTestJourney(testUser.id, 'valley', 'eq-disc-2', 'val-disc-2', 'story');
    _ensureTestJourney(testUser.id, 'valley', 'eq-summit', 'val-summit', 'story');
    _ensureTestJourney(testUser.id, 'catacombs', 'sys-graph', 'cat-graph', 'story');
    _ensureTestJourney(testUser.id, 'catacombs', 'sys-elim', 'cat-elim', 'story');
    _ensureTestJourney(testUser.id, 'catacombs', 'sys-sub', 'cat-sub', 'story');
    _ensureTestJourney(testUser.id, 'catacombs', 'sys-2var', 'cat-seals', 'story');
  }
}

function _ensureTestJourney(userId, gameId, levelId, nodeId, difficulty, total = 6) {
  const cleared = get(
    `SELECT id FROM game_results WHERE user_id = ? AND play_mode = 'journey' AND node_id = ?`,
    [userId, nodeId]
  );
  if (cleared) return;
  run(
    `INSERT INTO game_results (user_id, game_id, level_id, play_mode, node_id, score, total, difficulty, stars, best_streak)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [userId, gameId, levelId, 'journey', nodeId, total, total, difficulty, 3, total]
  );
}

function _unlockAllPlayable(userId) {
  const Catalog = require('../public/js/catalog');
  Catalog.allNodes().forEach(node => {
    if (node.coming) return;
    const concept = Catalog.conceptById(node.conceptId);
    if (!concept || concept.coming) return;
    const gameId = concept.gameId || 'colormath';
    const difficulty = (concept.scoreModes && concept.scoreModes[0] && concept.scoreModes[0].id) || 'story';
    const total = node.conceptId === 'eq-summit' ? 4 : 6;
    _ensureTestJourney(userId, gameId, node.conceptId, node.id, difficulty, total);
  });
  grantUnlock(userId, 'mist-hoard');
  grantUnlock(userId, 'dark-hoard');
}

async function _seedPlaytesters() {
  const bcrypt = require('bcryptjs');
  const Avatar = require('../public/js/avatar');
  const colors = [
    '#58a6ff', '#3fb950', '#bf91f3', '#e3b341', '#f85149',
    '#39d353', '#ff7b72', '#79c0ff', '#d2a8ff', '#7ee787',
  ];
  const alreadyThirty = !!get('SELECT id FROM users WHERE username = ?', ['player30']);
  for (let i = 1; i <= 30; i++) {
    const username = 'player' + i;
    const password = 'playtest' + i;
    const row = get('SELECT id FROM users WHERE username = ?', [username]);
    if (row) {
      if (!alreadyThirty) {
        const hash = await bcrypt.hash(password, 10);
        run('UPDATE users SET password_hash = ? WHERE id = ?', [hash, row.id]);
        console.log('  updated playtester password ' + username);
      }
    } else {
      const hash = await bcrypt.hash(password, 10);
      const avatar = Avatar.random();
      run(
        'INSERT INTO users (username, password_hash, avatar_color, avatar_head, avatar_torso, avatar_weapon) VALUES (?,?,?,?,?,?)',
        [username, hash, colors[(i - 1) % colors.length], avatar.head, avatar.torso, avatar.weapon]
      );
      console.log('  seeded playtester ' + username);
    }
  }
  const player1 = get('SELECT id FROM users WHERE username = ?', ['player1']);
  if (player1) _unlockAllPlayable(player1.id);
}

function _seedLabCreatures() {
  const n = get('SELECT COUNT(*) AS c FROM lab_creatures');
  if (n && n.c > 0) return;
  const MutateCreatures = require('../public/js/mutate-creatures');
  MutateCreatures.ROSTER.forEach(function (c) {
    run(
      'INSERT INTO lab_creatures (slug, name, hue, shape) VALUES (?,?,?,?)',
      [c.slug, c.name, c.hue, c.shape]
    );
  });
}

function _save() {
  if (_db) fs.writeFileSync(DB_PATH, Buffer.from(_db.export()));
}

// SELECT many rows
function all(sql, params = []) {
  const stmt = _db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

// SELECT one row (or null)
function get(sql, params = []) {
  const stmt = _db.prepare(sql);
  if (params.length) stmt.bind(params);
  const found = stmt.step();
  const row   = found ? stmt.getAsObject() : null;
  stmt.free();
  return row;
}

// INSERT / UPDATE / DELETE
function run(sql, params = []) {
  _db.run(sql, params.length ? params : undefined);
  const row = get('SELECT last_insert_rowid() as id');
  _save();
  return { lastInsertRowid: row ? row.id : null };
}

function listUnlocks(userId) {
  return all('SELECT unlock_key FROM user_unlocks WHERE user_id = ?', [userId]).map(r => r.unlock_key);
}

function grantUnlock(userId, key) {
  const has = get('SELECT id FROM user_unlocks WHERE user_id = ? AND unlock_key = ?', [userId, key]);
  if (has) return false;
  run('INSERT INTO user_unlocks (user_id, unlock_key) VALUES (?, ?)', [userId, key]);
  return true;
}

module.exports = { init, all, get, run, listUnlocks, grantUnlock };
