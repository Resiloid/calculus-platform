'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = CoinadoGen;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const W = 640;
const H = 720;
const WALL = 22;
const BUCKET_W = 300;
const BUCKET_H = 62;
const COIN_R = 14;
const RAIL_W = 10;
const RAIL_H = 108;
const TITLES = { story: 'Story', hard: 'Hard', survival: 'Survival' };

const BANDS = [
  { pocket: 'R', t0: 0.00, t1: 0.14 },
  { pocket: 'Q', t0: 0.14, t1: 0.28 },
  { pocket: 'Z', t0: 0.28, t1: 0.40 },
  { pocket: 'N', t0: 0.40, t1: 0.60 },
  { pocket: 'Z', t0: 0.60, t1: 0.72 },
  { pocket: 'Q', t0: 0.72, t1: 0.86 },
  { pocket: 'R', t0: 0.86, t1: 1.00 },
];

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  points: 0,
  catches: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  timeLeft: 60,
  running: false,
  ended: false,
  coins: [],
  pegs: [],
  bucketX: W / 2,
  facing: 1,
  keys: { left: false, right: false },
  spawnAcc: 0,
  spawnDelay: 0,
  lastTs: 0,
  raf: 0,
  floaters: [],
  fb: null,
  binCounts: { N: 0, Z: 0, Q: 0, R: 0 },
  tightCatches: 0,
  glows: [],
  rng: G.rngFrom(Date.now() & 0xfffffff),
  _saved: null,
  _achs: [],
  _final: null,
};

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function nestChips() {
  return '<div class="nest-row">' +
    '<span class="nest-chip N">ℕ</span><span>⊂</span>' +
    '<span class="nest-chip Z">ℤ</span><span>⊂</span>' +
    '<span class="nest-chip Q">ℚ</span><span>⊂</span>' +
    '<span class="nest-chip R">ℝ</span></div>';
}

function renderMenu() {
  return '<div class="coin-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>ℕ Coi-nado</h1>' +
    '<p>A pachinko of market coins. Catch each value in a pocket that actually contains it — ℕ inside ℤ inside ℚ inside ℝ.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>How the chests nest</h3><p>ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ, and which pocket is legal.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">🪙</div><h3>Story</h3><p>One coin at a time. Slow. One minute. Streak bonuses.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🌪️</div><h3>Hard</h3><p>A hail of coins, faster falls, one minute. Streak bonuses.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="survival"><div class="mc-icon">🪣</div><h3>Survival</h3><p>Until the first miss or a coin in the wrong pocket.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Story' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<div class="coin-hero" style="margin-bottom:8px">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) + '</div>' +
    '<h2>Four nested number chests</h2>' +
    nestChips() +
    '<p>On this stall, <strong>ℕ = {0, 1, 2, …}</strong>. Every natural is an integer, every integer is rational, every rational is real:</p>' +
    '<div class="chalk">ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ</div>' +
    '<p>−3 is in ℤ (and ℚ, ℝ) but not ℕ. ½ is in ℚ and ℝ, not ℤ. √2 and π live in ℝ only.</p>';
}

function lesson1() {
  return '<h2>The nested bucket</h2>' +
    '<p>The catcher is one moving crate with pockets <strong>side by side</strong>, ℕ in the centre, then ℤ, ℚ, and ℝ on both wings — the same nesting, read left and right.</p>' +
    nestChips() +
    '<p>A coin may land in its <em>smallest</em> home or in any larger set that contains it. A 5 is legal in every pocket. Land it in ℕ — the tightest chest — and the pocket <strong>glows gold</strong> for double points. A π is legal only in ℝ. A miss off the crate is always wrong.</p>';
}

function lesson2() {
  return '<h2>Steer the crate</h2>' +
    '<p>Coins bounce through pegs. The crate can slide until its centre (ℕ) reaches either wall. Side rails travel with it. Move with <strong>← →</strong> or <strong>A D</strong>, or drag the board. Exact-pocket catches glow gold and pay double. Survival ends on the first drop or wrong pocket.</p>' +
    '<p style="color:var(--muted);margin-top:10px">Gold ℕ · silver ℤ · copper ℚ · violet ℝ — the rim colour is the tightest set.</p>';
}

function playShell() {
  const timed = S.runKind !== 'survival';
  return '<div class="coin-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>ℕ ' + TITLES[S.runKind] + '</h1>' +
    '<p id="playSub">Catch coins in a set that contains them.</p></div>' +
    (timed ? '<div class="timer" id="runTimer">60s</div>' : '') +
    '</div>' + hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="play-wrap">' +
      '<div class="board-frame"><canvas id="pachinko" width="' + W + '" height="' + H + '"></canvas></div>' +
      '<aside class="play-side">' +
        '<h3>Pockets</h3>' +
        '<div class="nest-row play-counts">' +
          '<span class="nest-chip N">ℕ <b id="binN">0</b></span>' +
          '<span class="nest-chip Z">ℤ <b id="binZ">0</b></span>' +
          '<span class="nest-chip Q">ℚ <b id="binQ">0</b></span>' +
          '<span class="nest-chip R">ℝ <b id="binR">0</b></span>' +
        '</div>' +
        '<p>Legal = smallest set, or anything that contains it. <strong style="color:var(--yellow)">Exact pocket glows gold and pays double.</strong></p>' +
        '<div class="stat-row"><span>Points</span><span id="statPts">0</span></div>' +
        '<div class="stat-row"><span>Caught</span><span id="statCatch">0</span></div>' +
        '<div class="stat-row"><span>Exact</span><span id="statTight">0</span></div>' +
        '<div class="stat-row"><span>Missed</span><span id="statMiss">0</span></div>' +
        '<div class="combo" id="statCombo"></div>' +
        '<div class="fb-live" id="statFb"></div>' +
        '<p class="keys-hint">← → or A D · drag the board</p>' +
      '</aside>' +
    '</div>';
}

function makePegs() {
  const pegs = [];
  const top = 78;
  const rows = 7;
  const gapY = 46;
  const r = 6;
  // Leave a drop-lane wider than a coin so nothing can wedge on the wall.
  const minInset = WALL + COIN_R + r + 18;
  for (let row = 0; row < rows; row++) {
    const odd = row % 2 === 1;
    const cols = odd ? 7 : 6;
    const inset = odd ? minInset : minInset + 24;
    const span = W - inset * 2;
    for (let c = 0; c < cols; c++) {
      const x = inset + (cols === 1 ? span / 2 : span * c / (cols - 1));
      pegs.push({ x: x, y: top + row * gapY, r: r });
    }
  }
  return pegs;
}

function modeCfg(kind) {
  if (kind === 'hard') {
    return { gravity: 0.28, vmax: 9, spawn: 1.26, maxCoins: 7, between: 0.45, weights: { N: 22, Z: 24, Q: 26, R: 28 } };
  }
  if (kind === 'survival') {
    return { gravity: 0.14, vmax: 5.2, spawn: 1.05, maxCoins: 1, between: 0.45, weights: { N: 28, Z: 26, Q: 24, R: 22 } };
  }
  return { gravity: 0.11, vmax: 4.2, spawn: 0.9, maxCoins: 1, between: 0.7, weights: { N: 30, Z: 25, Q: 25, R: 20 } };
}

function spawnCoin() {
  const cfg = modeCfg(S.runKind);
  const spec = G.makeCoin(S.rng, cfg.weights);
  const slots = [W * 0.28, W * 0.4, W * 0.5, W * 0.6, W * 0.72];
  const x = slots[Math.floor(S.rng() * slots.length)];
  S.coins.push({
    x: x,
    y: 36,
    vx: (S.rng() - 0.5) * 1.4,
    vy: 0.4,
    r: COIN_R,
    kind: spec.kind,
    label: spec.label,
    speak: spec.speak,
    allowed: spec.allowed,
    stuck: 0,
  });
}

function pocketAt(px) {
  const left = S.bucketX - BUCKET_W / 2;
  const t = (px - left) / BUCKET_W;
  if (t < 0 || t > 1) return null;
  for (let i = 0; i < BANDS.length; i++) {
    if (t >= BANDS[i].t0 && t < BANDS[i].t1) return BANDS[i].pocket;
  }
  return 'R';
}

function bucketTop() { return H - 100; }

function resolveCoin(coin, ok, pocket) {
  const caught = !!pocket && ok;
  const tight = caught && pocket === coin.kind;
  let gain = 0;
  if (caught) {
    S.catches += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    const base = S.runKind === 'survival' ? 1 : 10 * S.streak;
    gain = tight ? base * 2 : base;
    S.points += gain;
    if (pocket && S.binCounts[pocket] != null) S.binCounts[pocket] += 1;
    if (tight) {
      S.tightCatches += 1;
      S.glows.push({ pocket: pocket, x: coin.x, y: coin.y, life: 0.7 });
    }
  } else {
    S.misses += 1;
    S.streak = 0;
  }
  S.fb = { ok: caught, tight: tight, text: G.explain(coin, pocket, !!pocket) };
  S.floaters.push({
    x: coin.x,
    y: coin.y,
    text: caught ? ('+' + gain + (tight ? ' ★' : '')) : '✗',
    ok: caught,
    gold: tight,
    life: tight ? 1 : 0.8,
  });
  updateHud();
  if (!caught && S.runKind === 'survival') endRun();
}

function step(dt) {
  if (!S.running || S.ended) return;
  const cfg = modeCfg(S.runKind);
  let gravity = cfg.gravity;
  let spawn = cfg.spawn;
  let maxCoins = cfg.maxCoins;
  if (S.runKind === 'survival') {
    const extra = Math.floor(S.catches / 6);
    gravity += extra * 0.025;
    spawn = Math.max(0.48, cfg.spawn - extra * 0.08);
    maxCoins = extra >= 3 ? 2 : 1;
  }

  const speed = (S.keys.left ? -1 : 0) + (S.keys.right ? 1 : 0);
  if (speed) {
    S.bucketX += speed * 380 * dt;
    S.facing = speed < 0 ? -1 : 1;
  }
  // Centre (ℕ) can travel the full board so exact pockets reach wall coins.
  S.bucketX = Math.max(WALL + 6, Math.min(W - WALL - 6, S.bucketX));

  const timeUp = S.runKind !== 'survival' && S.timeLeft <= 0;
  S.spawnAcc += dt;
  const canSpawn = !timeUp && !S.ended && S.coins.length < maxCoins && S.spawnAcc >= S.spawnDelay;
  if (canSpawn && (S.runKind === 'hard' || S.coins.length === 0)) {
    spawnCoin();
    S.spawnAcc = 0;
    S.spawnDelay = spawn;
  }

  const top = bucketTop();
  for (let i = S.coins.length - 1; i >= 0; i--) {
    const c = S.coins[i];
    c.vy = Math.min(cfg.vmax + (S.runKind === 'survival' ? extraV(S.catches) : 0), c.vy + gravity);
    c.x += c.vx;
    c.y += c.vy;
    unstick(c);
    for (let p = 0; p < S.pegs.length; p++) bouncePeg(c, S.pegs[p]);
    unstick(c);
    bounceRails(c);
    if (c.y + c.r >= top) {
      const pocket = pocketAt(c.x);
      const ok = pocket ? G.pocketOk(c.kind, pocket) : false;
      S.coins.splice(i, 1);
      S.spawnDelay = Math.max(S.spawnDelay, cfg.between);
      S.spawnAcc = 0;
      resolveCoin(c, ok, pocket);
      if (S.ended) break;
      continue;
    }
    if (c.y > H + 40) {
      S.coins.splice(i, 1);
      resolveCoin(c, false, null);
      if (S.ended) break;
    }
  }

  for (let f = S.floaters.length - 1; f >= 0; f--) {
    S.floaters[f].life -= dt;
    S.floaters[f].y -= 28 * dt;
    if (S.floaters[f].life <= 0) S.floaters.splice(f, 1);
  }

  for (let g = S.glows.length - 1; g >= 0; g--) {
    S.glows[g].life -= dt;
    if (S.glows[g].life <= 0) S.glows.splice(g, 1);
  }

  if (S.runKind !== 'survival') {
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      if (S.coins.length === 0) endRun();
    }
  }
}

function bouncePeg(c, peg) {
  const dx = c.x - peg.x;
  const dy = c.y - peg.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const min = c.r + peg.r;
  if (dist >= min) return;
  let nx = dx / dist;
  let ny = dy / dist;
  // Prefer a downward / inward slide over a wall-wedge.
  if (Math.abs(nx) > 0.85 && Math.abs(ny) < 0.4) {
    nx = c.x < W / 2 ? 0.75 : -0.75;
    ny = 0.66;
    const nlen = Math.hypot(nx, ny);
    nx /= nlen; ny /= nlen;
  }
  const overlap = min - dist + 0.4;
  c.x += nx * overlap;
  c.y += ny * overlap;
  const rel = c.vx * nx + c.vy * ny;
  if (rel < 0) {
    c.vx -= 1.55 * rel * nx;
    c.vy -= 1.55 * rel * ny;
  }
  c.vx += (S.rng() - 0.5) * 0.45;
  c.vy = Math.max(c.vy, 0.35);
}

function unstick(c) {
  const left = WALL + c.r;
  const right = W - WALL - c.r;
  if (c.x < left) {
    c.x = left + 0.6;
    c.vx = Math.max(1.25, Math.abs(c.vx) * 0.45);
    c.vy = Math.max(c.vy, 1.6);
  } else if (c.x > right) {
    c.x = right - 0.6;
    c.vx = -Math.max(1.25, Math.abs(c.vx) * 0.45);
    c.vy = Math.max(c.vy, 1.6);
  }
  const speed = Math.hypot(c.vx, c.vy);
  c.stuck = speed < 0.5 ? (c.stuck || 0) + 1 : 0;
  if (c.stuck > 10) {
    c.vy = Math.max(c.vy, 2.2);
    c.vx = (c.x < W / 2 ? 1.4 : -1.4);
    c.stuck = 0;
  }
}

function railBounds() {
  const left = S.bucketX - BUCKET_W / 2;
  const top = bucketTop();
  return {
    leftX: left - RAIL_W,
    rightX: left + BUCKET_W,
    y0: top - RAIL_H,
    y1: top + BUCKET_H,
  };
}

function bounceRails(c) {
  const r = railBounds();
  if (c.y + c.r < r.y0 || c.y - c.r > r.y1) return;
  if (c.x + c.r > r.leftX && c.x - c.r < r.leftX + RAIL_W) {
    c.x = r.leftX + RAIL_W + c.r + 0.4;
    c.vx = Math.abs(c.vx) * 0.45 + 1.1;
    c.vy = Math.max(c.vy, 0.8);
  }
  if (c.x - c.r < r.rightX + RAIL_W && c.x + c.r > r.rightX) {
    c.x = r.rightX - c.r - 0.4;
    c.vx = -Math.abs(c.vx) * 0.45 - 1.1;
    c.vy = Math.max(c.vy, 0.8);
  }
}

function extraV(catches) {
  return Math.min(3, Math.floor(catches / 6) * 0.6);
}

function drawMachine(ctx) {
  ctx.fillStyle = '#1c1814';
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a2218');
  g.addColorStop(1, '#14100c');
  ctx.fillStyle = g;
  ctx.fillRect(12, 12, W - 24, H - 24);

  ctx.strokeStyle = '#6a4a28';
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, W - 32, H - 32);

  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(24, 22, W - 48, 44);
  ctx.fillStyle = '#e3b341';
  ctx.font = '700 16px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COI-NADO', W / 2, 50);

  S.pegs.forEach(function (peg) {
    ctx.beginPath();
    ctx.arc(peg.x, peg.y, peg.r, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a227';
    ctx.fill();
    ctx.strokeStyle = '#6a4a18';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const top = bucketTop();
  const left = S.bucketX - BUCKET_W / 2;
  const rails = railBounds();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(rails.leftX, rails.y0, RAIL_W, rails.y1 - rails.y0);
  ctx.fillRect(rails.rightX, rails.y0, RAIL_W, rails.y1 - rails.y0);
  ctx.fillStyle = '#8a6a18';
  ctx.fillRect(rails.leftX + 2, rails.y0, 3, rails.y1 - rails.y0);
  ctx.fillRect(rails.rightX + 5, rails.y0, 3, rails.y1 - rails.y0);

  BANDS.forEach(function (b) {
    const x = left + b.t0 * BUCKET_W;
    const w = (b.t1 - b.t0) * BUCKET_W;
    const col = G.COLORS[b.pocket];
    const n = S.binCounts[b.pocket] || 0;
    const gold = S.glows.some(function (g) { return g.pocket === b.pocket; });
    ctx.fillStyle = gold ? '#f5d76e' : col.fill;
    ctx.fillRect(x, top, w, BUCKET_H);
    ctx.strokeStyle = gold ? '#fff3b0' : col.rim;
    ctx.lineWidth = gold ? 4 : 2;
    ctx.strokeRect(x, top, w, BUCKET_H);
    if (gold) {
      ctx.save();
      ctx.shadowColor = '#ffe566';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = '#ffe566';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, top + 2, w - 4, BUCKET_H - 4);
      ctx.restore();
    }
    ctx.fillStyle = gold ? '#3a2808' : col.ink;
    ctx.textAlign = 'center';
    ctx.font = '800 15px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(G.SYM[b.pocket], x + w / 2, top + 22);
    ctx.font = '800 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(String(n), x + w / 2, top + 46);
  });
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, BUCKET_W, BUCKET_H);

  const avScale = 2;
  const avW = 20 * avScale;
  const avH = 24 * avScale;
  Avatar.draw(ctx, avatarCfg, {
    x: S.bucketX - avW / 2,
    y: top - avH + 8,
    scale: avScale,
    facing: S.facing,
  });

  S.coins.forEach(function (c) {
    const col = G.COLORS[c.kind];
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = col.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = col.rim;
    ctx.stroke();
    ctx.fillStyle = col.ink;
    const size = c.label.length > 3 ? 10 : c.label.length > 2 ? 11 : 13;
    ctx.font = '800 ' + size + 'px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label, c.x, c.y + 0.5);
    ctx.textBaseline = 'alphabetic';
  });

  S.floaters.forEach(function (f) {
    ctx.globalAlpha = Math.max(0, f.life / (f.gold ? 1 : 0.8));
    ctx.fillStyle = f.gold ? '#e3b341' : (f.ok ? '#3fb950' : '#f85149');
    ctx.font = '800 18px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  });
}

function updateHud() {
  const pts = document.getElementById('statPts');
  if (!pts) return;
  pts.textContent = String(S.points);
  document.getElementById('statCatch').textContent = String(S.catches);
  const tightEl = document.getElementById('statTight');
  if (tightEl) tightEl.textContent = String(S.tightCatches || 0);
  document.getElementById('statMiss').textContent = String(S.misses);
  ['N', 'Z', 'Q', 'R'].forEach(function (k) {
    const el = document.getElementById('bin' + k);
    if (el) el.textContent = String(S.binCounts[k] || 0);
  });
  const combo = document.getElementById('statCombo');
  if (S.runKind !== 'survival' && S.streak >= 2) combo.textContent = S.streak + ' streak!';
  else combo.textContent = S.streak ? (S.streak + ' in a row') : '';
  const fb = document.getElementById('statFb');
  if (S.fb) {
    fb.className = 'fb-live ' + (S.fb.tight ? 'gold' : (S.fb.ok ? 'ok' : 'bad'));
    fb.textContent = S.fb.text;
  }
  const t = document.getElementById('runTimer');
  if (t) t.textContent = Math.ceil(S.timeLeft) + 's';
  const sub = document.getElementById('playSub');
  if (sub) {
    sub.textContent = S.runKind === 'survival'
      ? (S.catches + ' caught · first miss ends it')
      : (S.points + ' pts · ' + S.catches + ' caught');
  }
}

function loop(ts) {
  if (!S.running) return;
  const dt = Math.min(0.05, (ts - S.lastTs) / 1000 || 0.016);
  S.lastTs = ts;
  step(dt);
  const canvas = document.getElementById('pachinko');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    drawMachine(ctx);
  }
  if (S.running) S.raf = requestAnimationFrame(loop);
}

function bindCanvas() {
  const canvas = document.getElementById('pachinko');
  if (!canvas) return;
  function toX(ev) {
    const r = canvas.getBoundingClientRect();
    return (ev.clientX - r.left) * (W / r.width);
  }
  function aim(ev) {
    S.bucketX = toX(ev);
    S.facing = S.bucketX < W / 2 ? -1 : 1;
  }
  canvas.onpointerdown = function (ev) { canvas.setPointerCapture(ev.pointerId); aim(ev); };
  canvas.onpointermove = function (ev) {
    if (ev.buttons || ev.pointerType === 'touch') aim(ev);
  };
}

function startRun(kind) {
  stopLoop();
  S.runKind = kind;
  S.screen = 'play';
  S.points = 0;
  S.catches = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.timeLeft = 60;
  S.running = true;
  S.ended = false;
  S.coins = [];
  S.pegs = makePegs();
  S.bucketX = W / 2;
  S.facing = 1;
  S.spawnAcc = 0.5;
  S.spawnDelay = kind === 'hard' ? 0.6 : 0.4;
  S.floaters = [];
  S.fb = null;
  S.binCounts = { N: 0, Z: 0, Q: 0, R: 0 };
  S.tightCatches = 0;
  S.glows = [];
  S.rng = G.rngFrom(Date.now() & 0xfffffff);
  S._saved = null;
  S._achs = [];
  S._final = null;
  setPlaying(true);
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  bindCanvas();
  S.lastTs = performance.now();
  S.raf = requestAnimationFrame(loop);
}

function stopLoop() {
  S.running = false;
  if (S.raf) cancelAnimationFrame(S.raf);
  S.raf = 0;
}

function setPlaying(on) {
  document.body.classList.toggle('playing', !!on);
}

function starsFrom() {
  if (S.runKind === 'survival') {
    if (S.catches >= 15) return 3;
    if (S.catches >= 8) return 2;
    return 1;
  }
  const resolved = S.catches + S.misses;
  const acc = resolved > 0 ? S.catches / resolved : 0;
  if (acc >= 0.8 && S.catches >= 6) return 3;
  if (acc >= 0.5 && S.catches >= 3) return 2;
  return 1;
}

function endRun() {
  if (S.ended) return;
  S.ended = true;
  stopLoop();
  const resolved = Math.max(1, S.catches + S.misses);
  const score = S.runKind === 'survival' ? S.catches : S.points;
  const total = S.runKind === 'survival' ? Math.max(S.catches + (S.misses ? 1 : 0), 1) : resolved;
  S._final = {
    score: score,
    total: total,
    stars: starsFrom(),
    points: S.points,
    catches: S.catches,
    misses: S.misses,
    tight: S.tightCatches,
  };
  S.screen = 'complete';
  render();
  api.scores.submit({
    game_id: 'sets',
    level_id: 'set-numbers',
    score: score,
    total: total,
    difficulty: S.runKind,
    stars: S._final.stars,
    best_streak: S.bestStreak,
    play_mode: _playMode,
    node_id: _nodeId,
  }).then(function (r) {
    S._saved = !r || r.error ? 'error' : 'ok';
    S._achs = (r && r.newAchievements) || [];
    render();
  }).catch(function () { S._saved = 'error'; render(); });
}

function renderComplete() {
  const f = S._final || { score: 0, total: 1, stars: 1, points: 0, catches: 0, misses: 0, tight: 0 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--green)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  const title = S.runKind === 'survival' ? 'The crate went empty.'
    : S.runKind === 'hard' ? 'The hail stops.'
    : 'The last coin settles.';
  const scoreLine = S.runKind === 'survival'
    ? '<p>' + f.catches + ' coin' + (f.catches === 1 ? '' : 's') + ' before the miss' +
      (f.tight ? ' · ' + f.tight + ' exact' : '') + '</p>'
    : '<p><strong>' + f.points + '</strong> points · ' + f.catches + ' caught · ' +
      (f.tight || 0) + ' exact · ' + f.misses + ' missed</p>' +
      (S.bestStreak ? '<p style="color:var(--yellow)">Best streak ' + S.bestStreak + '</p>' : '');
  const bins = S.binCounts || { N: 0, Z: 0, Q: 0, R: 0 };
  const binLine = '<p style="margin-top:8px;font-size:14px">ℕ ' + bins.N + ' · ℤ ' + bins.Z + ' · ℚ ' + bins.Q + ' · ℝ ' + bins.R + '</p>';
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">' + title + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    scoreLine + binLine + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Play again</button></div></div>';
}

function render() {
  if (S.screen === 'play') {
    if (!document.getElementById('pachinko')) {
      const app = document.getElementById('app');
      app.innerHTML = playShell();
      Avatar.hydrate(app);
      bindCanvas();
    }
    updateHud();
    return;
  }
  stopLoop();
  setPlaying(false);
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { S.keys.left = true; e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { S.keys.right = true; e.preventDefault(); }
});
document.addEventListener('keyup', function (e) {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') S.keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') S.keys.right = false;
});

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { stopLoop(); window.location.href = _backHref; return; }
  if (act === 'menu') { stopLoop(); S.screen = 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < 2) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun('story');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
});

render();
