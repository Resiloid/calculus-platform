'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _levelId   = _params.get('level') || 'alg-order';
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = ShipGen;

const IS_RUSH  = _levelId === 'alg-order-rush';
const IS_SOLVE = _levelId === 'alg-order-2';
const TITLES = {
  'alg-order': 'Shipment Orders',
  'alg-order-rush': 'Shipment Rush Hour',
  'alg-order-2': 'Shipment Orders 2',
};
const TITLE = TITLES[_levelId] || 'Shipment Orders';
const DECK_KIND = IS_SOLVE ? 'hard' : (IS_RUSH ? 'rush' : 'basic');
const RUSH_SPAWN = 350;
const RUSH_MAX = 5;
const RUSH_BASE = 100;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? (IS_RUSH ? 'play' : 'lesson') : 'menu',
  lessonPage: 0,
  runKind: IS_RUSH ? 'rush' : 'classic',
  deck: [],
  index: 0,
  working: [],
  original: [],
  answer: '',
  drag: null,
  feedback: null,
  shipping: false,
  shake: false,
  orderMiss: false,
  score: 0,
  total: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  combo: 0,
  rushLeft: 60,
  rushTimer: null,
  rushRaf: null,
  floaters: [],
  nextFloater: 1,
  lastTick: 0,
  _saved: null,
  _achs: [],
  _final: null,
};

function puzzle() { return S.deck[S.index]; }

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function comboMult(c) {
  if (c >= 10) return 5;
  if (c >= 7) return 4;
  if (c >= 4) return 3;
  if (c >= 2) return 2;
  return 1;
}

function renderMenu() {
  const startKind = IS_RUSH ? 'rush' : 'classic';
  const startLabel = IS_RUSH ? 'Start Rush Hour' : 'Start orders';
  const startIcon = IS_RUSH ? '⏱️' : '📦';
  const startBlurb = IS_RUSH
    ? 'Sixty seconds. Slips drift on the water — tap each operation in rank. Combos raise the score.'
    : (IS_SOLVE
      ? 'Ten heavier slips, up to seven operations. Write how many items leave the dock.'
      : 'Ten slips. Drag a pile onto the next operation — brackets, then powers, then ×÷, then +−.');
  const lessonBlurb = IS_SOLVE
    ? 'Read the whole slip. Rank still holds. Type the total items shipped.'
    : '× and ^ take a bare number, not another pile. Brackets, then powers, then ×÷, then +−.';
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>⚓ ' + TITLE + '</h1>' +
    '<p>' + (IS_RUSH
      ? 'The tide will not wait. Tap the operations in order. A combo keeps the barge moving.'
      : 'The barge waits. Cargo piles are goods; the number beside × or ^ is a bare count.') +
    '</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      (IS_RUSH ? '' :
        '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The dock</h3><p>' +
        lessonBlurb + '</p></button>') +
      '<button class="mode-card" data-action="start" data-kind="' + startKind + '"><div class="mc-icon">' + startIcon +
        '</div><h3>' + startLabel + '</h3><p>' + startBlurb + '</p></button>' +
    '</div>';
}

function lessonPages() {
  if (IS_SOLVE) return [lessonS0, lessonS1, lessonS2];
  return [lesson0, lesson1, lesson2];
}

function renderLesson() {
  const pages = lessonPages();
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'First slip' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>Rank on the dock</h2>' +
    '<p class="lesson-lead">A slip is piles of cargo and bare counts. You do not walk left to right blindly.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Brackets, then powers</strong><span>(3 bananas + 2) × 4 packs the brackets first. 2 bananas ^ 3 is 8 bananas — the 3 is a bare count, not a pile.</span></div>' +
      '<div class="sym-card"><strong>Then ×÷, then +−</strong><span>9 bananas × 3 + 5 fish: pack the bananas first. Same rank goes left to right.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>Drag onto the operation</h2>' +
    '<p>A pile shows fruit, fish, crates. A <strong>bare number</strong> has no picture — that is the count you multiply, divide, or raise to.</p>' +
    '<p>You never multiply a pile by another pile, and you never raise a pile to a pile. Drag either neighbour onto the operation you must do next.</p>' +
    '<p class="lesson-lead">The wrong operation shakes the slip.</p>';
}

function lesson2() {
  return '<h2>Ship</h2>' +
    '<p>When one pile remains, press <strong>Ship</strong>. The goods load into a crate and the barge leaves.</p>' +
    '<p class="lesson-lead">Ten slips. Later docks ask you to write the total, or to tap drifting slips against the clock.</p>';
}

function lessonS0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>Write the total</h2>' +
    '<p class="lesson-lead">These manifests are longer — up to seven operations. You do not drag. You compute the whole slip and write how many items leave the dock.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Same rank</strong><span>Brackets, then powers, then ×÷, then +−. Bare numbers still sit on × and ^.</span></div>' +
      '<div class="sym-card"><strong>One number</strong><span>Mixed piles become a mixed crate. The answer is still a single count of items.</span></div>' +
    '</div>';
}

function lessonS1() {
  return '<h2>The clerk’s box</h2>' +
    '<p>Read the slip the way you packed Shipment Orders. Work inside ( ) first, then powers, then × and ÷, then + and −.</p>' +
    '<p class="lesson-lead">Type the integer. Ship checks the clerk’s ledger.</p>';
}

function lessonS2() {
  return '<h2>Ten manifests</h2>' +
    '<p>A wrong total stays on the dock — try again. A clean slip is one you ship on the first try.</p>' +
    '<p class="lesson-lead">The pictures are the same cargo as the first dock.</p>';
}

function tokenHtml(t, i, mode) {
  mode = mode || 'drag';
  if (t.kind === 'num') {
    const raw = !t.good;
    const label = raw ? String(t.n) : (t.n + ' ' + G.noun(t.good, t.n));
    const goodAttr = raw ? '' : ' data-good="' + t.good + '"';
    const extra = (mode === 'static' ? ' static' : '') + (raw ? ' raw' : '');
    const role = mode === 'static' ? '' : ' role="button" tabindex="0"';
    return '<div class="term' + extra + '"' + role + ' data-i="' + i + '"' + goodAttr +
      ' aria-label="' + label + '"><span>' + t.n + '</span>' +
      (raw ? '' : '<span class="good-name">' + G.noun(t.good, t.n) + '</span>') +
      '</div>';
  }
  if (t.kind === 'op') {
    const click = mode === 'click' ? ' data-action="rush-op"' : '';
    return '<div class="op" role="button" tabindex="0" data-i="' + i + '"' + click + ' aria-label="' +
      (G.OP_LABEL[t.op] || t.op) + '">' + (G.OP_LABEL[t.op] || t.op) + '</div>';
  }
  if (t.kind === 'lparen') return '<span class="paren" data-i="' + i + '">(</span>';
  if (t.kind === 'rparen') return '<span class="paren" data-i="' + i + '">)</span>';
  return '';
}

function playOrders() {
  const n = S.index + 1;
  const ready = G.done(S.working);
  const exprClass = 'expr' + (S.shake ? ' shake' : '') + (S.shipping ? ' shipping' : '');
  const fb = S.feedback
    ? '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.text + '</div>'
    : '';
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>⚓ ' + TITLE + '</h1><p>Clean slips ' + S.score + ' / 10 · order ' + n + ' of 10</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="slip">' +
      '<div class="slip-head">Shipment slip</div>' +
      '<div class="slip-orig">Manifest: ' + G.formatExpr(S.original) + '</div>' +
      '<div class="' + exprClass + '" id="expr">' + S.working.map(function (t, i) { return tokenHtml(t, i, 'drag'); }).join('') + '</div>' +
    '</div>' + fb +
    '<div class="dock">' +
      '<div class="crate' + (S.shipping ? ' loading sail' : '') + '" id="crate" aria-hidden="true"></div>' +
      '<div class="dock-actions">' +
        '<button class="btn btn-primary" data-action="ship"' + (ready && !S.shipping ? '' : ' disabled') + '>Ship</button>' +
      '</div></div>' +
    '<p class="hint">Drag a pile or a bare number onto a neighbouring operation. Rank: brackets, then powers, then ×÷, then +−.</p>';
}

function playSolve() {
  const n = S.index + 1;
  const fb = S.feedback
    ? '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.text + '</div>'
    : '';
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>⚓ ' + TITLE + '</h1><p>Clean slips ' + S.score + ' / 10 · order ' + n + ' of 10</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="slip">' +
      '<div class="slip-head">Shipment slip</div>' +
      '<div class="expr static-expr" id="expr">' +
        S.original.map(function (t, i) { return tokenHtml(t, i, 'static'); }).join('') +
      '</div>' +
    '</div>' + fb +
    '<div class="dock">' +
      '<div class="crate' + (S.shipping ? ' loading sail' : '') + '" id="crate" aria-hidden="true"></div>' +
      '<form class="dock-actions solve-form" data-action="ship-form">' +
        '<label class="solve-label">Total items shipped' +
          '<input id="shipTotal" class="solve-input" type="text" inputmode="numeric" autocomplete="off" value="' +
          (S.answer || '') + '" ' + (S.shipping ? 'disabled' : '') + '>' +
        '</label>' +
        '<button class="btn btn-primary" data-action="ship" type="button"' + (S.shipping ? ' disabled' : '') + '>Ship</button>' +
      '</form></div>' +
    '<p class="hint">Compute the whole slip. The pictures are the same cargo as Shipment Orders.</p>';
}

function rushHudHtml() {
  const mult = comboMult(S.combo);
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>⚓ ' + TITLE + '</h1><p>' + S.score + ' pts · cleared ' + S.total +
      (S.misses ? ' · ' + S.misses + ' miss' + (S.misses === 1 ? '' : 'es') : '') + '</p></div>' +
    '<div class="rush-meta">' +
      (S.combo >= 2 ? '<div class="combo">COMBO ×' + mult + '</div>' : '<div class="combo dim">combo</div>') +
      '<div class="timer" id="rushTimer">' + S.rushLeft + 's</div>' +
    '</div></div>';
}

function floaterHtml(f) {
  return '<div class="floater' + (f.shake ? ' shake' : '') + (f.pop ? ' pop' : '') +
    '" data-floater="' + f.id + '" style="left:' + f.x + 'px;top:' + f.y + 'px">' +
    '<div class="expr">' + f.tokens.map(function (t, i) { return tokenHtml(t, i, 'click'); }).join('') + '</div>' +
    '</div>';
}

function harborBox() {
  const el = document.getElementById('harbor');
  if (!el) return { w: 900, h: 440 };
  return { w: el.clientWidth, h: el.clientHeight };
}

function floaterEl(id) {
  return document.querySelector('[data-floater="' + id + '"]');
}

function measureFloater(f) {
  const el = floaterEl(f.id);
  if (!el) return;
  f.w = el.offsetWidth;
  f.h = el.offsetHeight;
}

function placeFloater(f) {
  const el = floaterEl(f.id);
  if (!el) return;
  el.style.left = f.x + 'px';
  el.style.top = f.y + 'px';
}

function floaterHits(a, b, pad) {
  pad = pad == null ? 10 : pad;
  return Math.abs(a.x - b.x) * 2 < (a.w + b.w + pad) &&
    Math.abs(a.y - b.y) * 2 < (a.h + b.h + pad);
}

function findSpawnPoint(f) {
  const box = harborBox();
  const margin = 8;
  const others = S.floaters.filter(function (x) { return x.id !== f.id && !x.pop; });
  for (let n = 0; n < 28; n++) {
    f.x = f.w / 2 + margin + Math.random() * Math.max(20, box.w - f.w - margin * 2);
    f.y = f.h / 2 + margin + Math.random() * Math.max(20, box.h - f.h - margin * 2);
    let clear = true;
    for (let i = 0; i < others.length; i++) {
      if (floaterHits(f, others[i], 16)) { clear = false; break; }
    }
    if (clear) return;
  }
}

function bounceWalls(f, box) {
  const pad = 8;
  const minX = f.w / 2 + pad;
  const maxX = box.w - f.w / 2 - pad;
  const minY = f.h / 2 + pad;
  const maxY = box.h - f.h / 2 - pad;
  if (minX > maxX) f.x = box.w / 2;
  else {
    if (f.x < minX) { f.x = minX; f.vx = Math.abs(f.vx); }
    if (f.x > maxX) { f.x = maxX; f.vx = -Math.abs(f.vx); }
  }
  if (minY > maxY) f.y = box.h / 2;
  else {
    if (f.y < minY) { f.y = minY; f.vy = Math.abs(f.vy); }
    if (f.y > maxY) { f.y = maxY; f.vy = -Math.abs(f.vy); }
  }
}

function resolveCollisions() {
  const live = S.floaters.filter(function (f) { return !f.pop && f.w && f.h; });
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const ox = (a.w + b.w) / 2 + 10 - Math.abs(a.x - b.x);
      const oy = (a.h + b.h) / 2 + 10 - Math.abs(a.y - b.y);
      if (ox <= 0 || oy <= 0) continue;
      if (ox < oy) {
        const dir = a.x < b.x ? -1 : 1;
        a.x += dir * ox / 2;
        b.x -= dir * ox / 2;
        const va = a.vx, vb = b.vx;
        a.vx = vb;
        b.vx = va;
        if (Math.abs(a.vx) < 12) a.vx = 18 * dir;
        if (Math.abs(b.vx) < 12) b.vx = -18 * dir;
      } else {
        const dir = a.y < b.y ? -1 : 1;
        a.y += dir * oy / 2;
        b.y -= dir * oy / 2;
        const va = a.vy, vb = b.vy;
        a.vy = vb;
        b.vy = va;
        if (Math.abs(a.vy) < 12) a.vy = 18 * dir;
        if (Math.abs(b.vy) < 12) b.vy = -18 * dir;
      }
    }
  }
}

function playRush() {
  return rushHudHtml() +
    hud() +
    '<div class="harbor" id="harbor">' +
      S.floaters.map(floaterHtml).join('') +
    '</div>' +
    '<p class="hint">Tap the next operation on any slip. A clean streak multiplies the points. More slips drift in as you score.</p>';
}

function renderComplete() {
  const f = S._final || { score: 0, total: 10, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>'
    : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  const line = IS_RUSH
    ? (f.score + ' points in a minute · best combo ' + S.bestStreak)
    : (IS_SOLVE
      ? (f.score + ' / ' + f.total + ' totals correct on the first try')
      : (f.score + ' / ' + f.total + ' slips packed clean'));
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">' + (IS_RUSH ? 'The tide turned.' : 'The dock is clear.') + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + line + '</p>' + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      (_playMode === 'practice' ? '<button class="btn btn-secondary" data-action="menu">Modes</button>' : '') +
      '<button class="btn btn-primary" data-action="again">Play again</button></div></div>';
}

function loadPuzzle() {
  const pz = puzzle();
  S.original = G.copyAll(pz.tokens);
  S.working = G.copyAll(pz.tokens);
  S.answer = '';
  S.feedback = null;
  S.shipping = false;
  S.shake = false;
  S.orderMiss = false;
  S.drag = null;
}

function targetFloaters() {
  return Math.min(RUSH_MAX, 2 + Math.floor(S.score / RUSH_SPAWN));
}

function spawnFloater() {
  const extra = G.makeDeck('rush', 1, (Date.now() + S.nextFloater * 97) & 0xfffffff);
  const pz = extra.deck[0];
  if (!pz) return;
  const box = harborBox();
  const f = {
    id: S.nextFloater++,
    tokens: G.copyAll(pz.tokens),
    x: box.w / 2,
    y: box.h / 2,
    vx: (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 50),
    vy: (Math.random() < 0.5 ? -1 : 1) * (32 + Math.random() * 46),
    w: 180,
    h: 72,
    shake: false,
    pop: false,
  };
  S.floaters.push(f);
  const harbor = document.getElementById('harbor');
  if (harbor) {
    harbor.insertAdjacentHTML('beforeend', floaterHtml(f));
    ShipSprites.hydrate(harbor.lastElementChild);
    measureFloater(f);
    findSpawnPoint(f);
    placeFloater(f);
  }
}

function ensureFloaters() {
  while (S.floaters.length < targetFloaters()) spawnFloater();
}

function startRushLoop() {
  cancelAnimationFrame(S.rushRaf);
  S.lastTick = 0;
  function step(ts) {
    if (S.screen !== 'play' || !IS_RUSH) return;
    if (!S.lastTick) S.lastTick = ts;
    const dt = Math.min(0.05, (ts - S.lastTick) / 1000);
    S.lastTick = ts;
    const box = harborBox();
    S.floaters.forEach(function (f) {
      if (f.pop) return;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      bounceWalls(f, box);
    });
    resolveCollisions();
    S.floaters.forEach(function (f) {
      if (f.pop) return;
      bounceWalls(f, box);
      placeFloater(f);
    });
    S.rushRaf = requestAnimationFrame(step);
  }
  S.rushRaf = requestAnimationFrame(step);
}

function startRun(kind) {
  clearInterval(S.rushTimer);
  cancelAnimationFrame(S.rushRaf);
  S.runKind = kind;
  S.screen = 'play';
  S.score = 0;
  S.total = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.combo = 0;
  S._saved = null;
  S._achs = [];
  S.rushLeft = 60;
  S.floaters = [];
  S.nextFloater = 1;
  if (kind === 'rush') {
    S.deck = [];
    S.floaters = [];
    S.rushTimer = setInterval(function () {
      S.rushLeft -= 1;
      if (S.rushLeft <= 0) {
        S.rushLeft = 0;
        clearInterval(S.rushTimer);
        finishRun();
        return;
      }
      const t = document.getElementById('rushTimer');
      if (t) t.textContent = S.rushLeft + 's';
    }, 1000);
    render();
    ensureFloaters();
    startRushLoop();
    return;
  }
  S.deck = G.makeDeck(DECK_KIND, 10, Date.now() & 0xfffffff).deck;
  S.index = 0;
  loadPuzzle();
  render();
}

function starsFrom(score, total) {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}

function finishRun() {
  clearInterval(S.rushTimer);
  cancelAnimationFrame(S.rushRaf);
  S.screen = 'complete';
  const total = IS_RUSH ? 1500 : 10;
  const score = S.score;
  S._final = { score: score, total: total, stars: starsFrom(score, total) };
  render();
  api.scores.submit({
    game_id: 'port',
    level_id: _levelId,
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

function nextOrder() {
  S.index += 1;
  if (S.index >= 10) { finishRun(); return; }
  loadPuzzle();
  render();
  if (IS_SOLVE) {
    const inp = document.getElementById('shipTotal');
    if (inp) inp.focus();
  }
}

function shipPacked() {
  if (S.shipping || !G.done(S.working)) return;
  S.shipping = true;
  S.feedback = { ok: true, text: 'Loaded. The crate leaves the dock.' };
  if (!S.orderMiss) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
  } else {
    S.streak = 0;
  }
  render();
  setTimeout(function () { S.shipping = false; nextOrder(); }, 900);
}

function shipSolve() {
  if (S.shipping) return;
  const inp = document.getElementById('shipTotal');
  const raw = inp ? inp.value : S.answer;
  S.answer = raw;
  const n = parseInt(String(raw).replace(/\s/g, ''), 10);
  const want = puzzle().value;
  if (n !== n) {
    S.feedback = { ok: false, text: 'Write how many items leave the dock.' };
    render();
    document.getElementById('shipTotal').focus();
    return;
  }
  if (n !== want) {
    S.orderMiss = true;
    S.misses += 1;
    S.streak = 0;
    S.feedback = { ok: false, text: 'The clerk shakes their head. Work the ranks again.' };
    render();
    const again = document.getElementById('shipTotal');
    if (again) { again.focus(); again.select(); }
    return;
  }
  S.shipping = true;
  S.feedback = { ok: true, text: want + ' items. The crate leaves the dock.' };
  if (!S.orderMiss) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
  } else {
    S.streak = 0;
  }
  render();
  setTimeout(function () { S.shipping = false; nextOrder(); }, 900);
}

function applyDrop(numI, opI) {
  if (S.shipping) return;
  if (!G.adjacent(S.working, numI, opI)) {
    S.feedback = { ok: false, text: 'Drop a pile or a bare number onto a neighbouring operation.' };
    flashShake();
    renderPlaySoft();
    return;
  }
  const next = G.findNextOp(S.working);
  if (opI !== next) {
    S.orderMiss = true;
    S.misses += 1;
    S.streak = 0;
    S.feedback = { ok: false, text: G.whyNot(S.working, opI) };
    flashShake();
    renderPlaySoft();
    return;
  }
  const r = G.applyAt(S.working, opI);
  if (!r.ok) {
    S.feedback = { ok: false, text: 'That will not pack as a whole number.' };
    flashShake();
    renderPlaySoft();
    return;
  }
  S.working = r.tokens;
  S.feedback = G.done(S.working)
    ? { ok: true, text: 'The slip is one pile. Press Ship.' }
    : { ok: true, text: G.formatExpr(S.working) };
  render();
}

function flashShake() {
  S.shake = true;
  setTimeout(function () {
    S.shake = false;
    const el = document.getElementById('expr');
    if (el) el.classList.remove('shake');
  }, 360);
}

function renderPlaySoft() {
  const app = document.getElementById('app');
  const oldFb = app && app.querySelector('.fb');
  if (oldFb && S.feedback) {
    oldFb.className = 'fb ' + (S.feedback.ok ? 'ok' : 'bad');
    oldFb.textContent = S.feedback.text;
    const expr = document.getElementById('expr');
    if (expr) expr.classList.toggle('shake', S.shake);
  } else {
    render();
  }
}

function updateRushHud() {
  const hero = document.querySelector('.ds-hero');
  if (!hero) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = rushHudHtml();
  hero.replaceWith(wrap.firstChild);
  Avatar.hydrate(document.querySelector('.ds-hero'));
}

function rushClickOp(floaterId, opI) {
  const f = S.floaters.find(function (x) { return x.id === floaterId; });
  if (!f || f.pop) return;
  const next = G.findNextOp(f.tokens);
  if (opI !== next) {
    S.combo = 0;
    S.misses += 1;
    f.shake = true;
    const el = document.querySelector('[data-floater="' + f.id + '"]');
    if (el) {
      el.classList.add('shake');
      setTimeout(function () { el.classList.remove('shake'); f.shake = false; }, 320);
    }
    updateRushHud();
    return;
  }
  S.combo += 1;
  if (S.combo > S.bestStreak) S.bestStreak = S.combo;
  const r = G.applyAt(f.tokens, opI);
  if (!r.ok) return;
  f.tokens = r.tokens;
  const el = document.querySelector('[data-floater="' + f.id + '"]');
  if (G.done(f.tokens)) {
    const mult = comboMult(S.combo);
    const gained = RUSH_BASE * mult;
    S.score += gained;
    S.total += 1;
    f.pop = true;
    if (el) {
      el.classList.add('pop');
      el.insertAdjacentHTML('beforeend', '<div class="pts">+' + gained + (mult > 1 ? ' ×' + mult : '') + '</div>');
    }
    setTimeout(function () {
      S.floaters = S.floaters.filter(function (x) { return x.id !== f.id; });
      if (el && el.parentNode) el.parentNode.removeChild(el);
      ensureFloaters();
    }, 420);
    updateRushHud();
    return;
  }
  if (el) {
    el.querySelector('.expr').innerHTML = f.tokens.map(function (t, i) { return tokenHtml(t, i, 'click'); }).join('');
    ShipSprites.hydrate(el);
    measureFloater(f);
  }
  updateRushHud();
}

function clearGhost() {
  const g = document.getElementById('shipGhost');
  if (g) g.remove();
  document.querySelectorAll('.term.dragging').forEach(function (el) { el.classList.remove('dragging'); });
  document.querySelectorAll('.op.drop-hot').forEach(function (el) { el.classList.remove('drop-hot'); });
}

function ghostFromTerm(term) {
  const g = document.createElement('div');
  g.id = 'shipGhost';
  g.className = 'ghost';
  g.innerHTML = term.innerHTML;
  document.body.appendChild(g);
  const canvas = term.querySelector('canvas');
  const dest = g.querySelector('canvas');
  if (canvas && dest) {
    const ctx = dest.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0);
  }
  return g;
}

function bindDrag() {
  const expr = document.getElementById('expr');
  if (!expr || IS_SOLVE || IS_RUSH) return;
  expr.addEventListener('pointerdown', function (e) {
    if (S.shipping) return;
    const term = e.target.closest('.term');
    if (!term || !expr.contains(term)) return;
    e.preventDefault();
    S.drag = { numI: Number(term.dataset.i), term: term };
    term.classList.add('dragging');
    const g = ghostFromTerm(term);
    g.style.left = e.clientX + 'px';
    g.style.top = e.clientY + 'px';
    try { term.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
}

function onMove(e) {
  if (!S.drag) return;
  const g = document.getElementById('shipGhost');
  if (g) {
    g.style.left = e.clientX + 'px';
    g.style.top = e.clientY + 'px';
  }
  document.querySelectorAll('.op.drop-hot').forEach(function (el) { el.classList.remove('drop-hot'); });
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const op = under && under.closest ? under.closest('.op') : null;
  if (op && G.adjacent(S.working, S.drag.numI, Number(op.dataset.i))) op.classList.add('drop-hot');
}

function onUp(e) {
  if (!S.drag) return;
  const numI = S.drag.numI;
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const op = under && under.closest ? under.closest('.op') : null;
  clearGhost();
  S.drag = null;
  if (op) applyDrop(numI, Number(op.dataset.i));
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'complete') app.innerHTML = renderComplete();
  else if (IS_RUSH) {
    app.innerHTML = playRush();
  } else if (IS_SOLVE) {
    app.innerHTML = playSolve();
  } else {
    app.innerHTML = playOrders();
    bindDrag();
  }
  Avatar.hydrate(app);
  ShipSprites.hydrate(app);
  if (IS_SOLVE && S.screen === 'play') {
    const inp = document.getElementById('shipTotal');
    if (inp && !S.shipping) inp.focus();
  }
}

document.addEventListener('pointermove', onMove);
document.addEventListener('pointerup', onUp);
document.addEventListener('pointercancel', function () {
  clearGhost();
  S.drag = null;
});

document.addEventListener('click', function (e) {
  const rushOp = e.target.closest('[data-action="rush-op"]');
  if (rushOp && IS_RUSH && S.screen === 'play') {
    const card = rushOp.closest('[data-floater]');
    if (card) rushClickOp(Number(card.dataset.floater), Number(rushOp.dataset.i));
    return;
  }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearInterval(S.rushTimer); cancelAnimationFrame(S.rushRaf); window.location.href = _backHref; return; }
  if (act === 'menu') { clearInterval(S.rushTimer); cancelAnimationFrame(S.rushRaf); S.screen = 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < lessonPages().length - 1) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun(IS_RUSH ? 'rush' : 'classic');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'ship') {
    if (IS_SOLVE) shipSolve();
    else shipPacked();
    return;
  }
});

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' || !IS_SOLVE || S.screen !== 'play') return;
  if (document.activeElement && document.activeElement.id === 'shipTotal') {
    e.preventDefault();
    shipSolve();
  }
});

if (S.screen === 'play' && _playMode === 'journey' && IS_RUSH) startRun('rush');
else render();
