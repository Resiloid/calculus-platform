'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/valley.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Valley' : '← Practice';
const _levelId  = _params.get('level') || 'eq-frac';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = GorgeGen;
const TITLES = { story: 'Gorge', hard: 'Deep cleft', endless: 'Endless' };
const TOTAL = 6;
const LIVES = 3;
const ENDLESS_MARK = 15;
const OPS = [
  { id: 'add', mark: '+' },
  { id: 'sub', mark: '−' },
  { id: 'mul', mark: '×' },
  { id: 'div', mark: '÷' },
];

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  deck: [],
  index: 0,
  usedX: [],
  eq: null,
  op: 'mul',
  valText: '',
  clean: true,
  score: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  feedback: null,
  solved: false,
  _advance: null,
  _rng: null,
  _saved: null,
  _achs: [],
  _final: null,
};

function puzzle() { return S.deck[S.index]; }
function isEndless() { return S.runKind === 'endless'; }
function livesLeft() { return Math.max(0, LIVES - S.misses); }

function clearAdvance() {
  if (S._advance) {
    window.clearTimeout(S._advance);
    S._advance = null;
  }
}

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function wandererHtml() {
  return '<div class="wanderer" title="The lone wanderer" aria-hidden="true">' +
    '<div class="cloak"></div><div class="hood"></div><div class="face"></div><div class="staff"></div>' +
    '</div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>⛰️ The Split Gorge</h1>' +
    '<p>The path breaks over a cleft. Every slab holds a <b>fraction</b>. Type a change — <b>+ 3</b>, <b>× 9</b>, <b>− 5/9</b> — and both faces take it. Walk until the slab reads <b>x = a number</b>.</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The cleft</h3><p>Why a fraction on a sign still isolates like the Thicket, if both faces take the same change.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">⛰️</div><h3>Gorge</h3><p>Six signs. x over a den, leftovers like 5/9. Type the operation yourself.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🪨</div><h3>Deep cleft</h3><p>x on both lips, shadow values, dens that want an LCD.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>Keep isolating x. Score is true signs. Three false steps and the lip crumbles. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Enter the gorge' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<h2>The path splits</h2>' +
    '<div class="wander-row">' +
      wandererHtml() +
      Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '</div>' +
    '<p class="lesson-lead">The wanderer stands at a broken slab. <em>“Beyond the thicket the signs fracture. A piece of x on one lip, a leftover fraction on the other. Your kit writes the change — both faces must take it.”</em></p>' +
    '<p>The Thicket offered four forks. Here you <b>choose</b> the operation and the value: + − × ÷ and a number, a fraction, or a pack of x.</p>';
}

function lesson1() {
  return '<h2>Fractions on both faces</h2>' +
    '<p class="lesson-lead">A sign like <b>x/3 + 5/9 = 7</b> still isolates. Subtract 5/9 from both faces, then multiply both by 3. Or multiply by 9 first to clear every den.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>− 5/9</strong><span>Peels the leftover. Both faces stay equal. Then × 3 lifts x.</span></div>' +
      '<div class="sym-card"><strong>× 9</strong><span>The common den. 3x + 5 = 63, then peel and divide. Same x.</span></div>' +
    '</div>' +
    '<p>Type <b>5/9</b> or <b>9</b> in the kit. You can also type <b>x</b> or <b>x/2</b> when x sits on both lips.</p>';
}

function lesson2() {
  return '<h2>Six slabs across the cleft</h2>' +
    '<p class="lesson-lead">Every task holds a fraction. Later slabs look like x over a den plus a leftover over another den. Isolate x six times. x itself may be a fraction.</p>' +
    '<p>Deep cleft uses the same kit with thicker dens and x on both faces. Endless never stops the slabs: your score is how many you isolate, and three false steps (changes that thicken the sign) end the run. Fifteen true isolations earn a keeper mark. Ascent through the Fog waits farther up — powers and roots on both faces.</p>';
}

function trailHtml() {
  if (isEndless()) {
    const lives = [];
    for (let i = 0; i < LIVES; i++) {
      lives.push('<div class="waystone ' + (i < livesLeft() ? 'now' : 'lost') + '" title="life"><div class="ws-gem"></div></div>');
    }
    const fog = Math.max(0.08, 0.5 - S.score * 0.015);
    return '<div class="trail-row endless">' +
      '<div class="lives-row">' + lives.join('') + '</div>' +
      '<div class="endless-count">Isolated · <b>' + S.score + '</b></div>' +
      '<div class="treasure-mark' + (S.score >= ENDLESS_MARK ? ' lit' : '') + '" title="15 isolations">✨</div>' +
      '</div>' +
      '<div class="mist-fog" style="opacity:' + fog + '"></div>';
  }
  const stones = [];
  for (let i = 0; i < TOTAL; i++) {
    const cls = i < S.index ? 'done' : (i === S.index ? 'now' : '');
    stones.push('<div class="waystone ' + cls + '"><div class="ws-gem"></div><div class="ws-n">' + (i + 1) + '</div></div>');
  }
  const lit = S.solved && S.index >= TOTAL - 1;
  const fog = Math.max(0.12, 0.55 - S.index * 0.08);
  return '<div class="trail-row">' +
    '<div class="trail-line-mini"></div>' +
    stones.join('') +
    '<div class="treasure-mark' + (lit || S.index >= TOTAL ? ' lit' : '') + '" title="Mistwalker’s hoard">✨</div>' +
    '</div>' +
    '<div class="mist-fog" style="opacity:' + fog + '"></div>';
}

function fbHtml() {
  if (!S.feedback) return '';
  return '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.msg + '</div>';
}

function calcHtml() {
  if (S.solved) return '';
  const ops = OPS.map(function (o) {
    return '<button type="button" class="op-btn' + (S.op === o.id ? ' on' : '') + '" data-action="op" data-op="' + o.id + '">' + o.mark + '</button>';
  }).join('');
  const chips = G.hintValues(S.eq).map(function (h) {
    return '<button type="button" class="chip" data-action="chip" data-v="' + h + '">' + h + '</button>';
  }).join('');
  return '<div class="calc">' +
    '<div class="calc-lab">Both faces take</div>' +
    '<div class="calc-row">' +
      '<div class="calc-ops">' + ops + '</div>' +
      '<input id="gorgeVal" class="calc-val" type="text" inputmode="text" autocomplete="off" spellcheck="false" placeholder="2  or  5/9  or  x/3" value="' + String(S.valText).replace(/"/g, '&quot;') + '">' +
      '<button type="button" class="btn btn-primary" data-action="apply">Apply</button>' +
    '</div>' +
    (chips ? '<div class="chips">' + chips + '</div>' : '') +
    '</div>';
}

function renderPlay() {
  const pz = puzzle();
  const title = TITLES[S.runKind] || 'Gorge';
  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' isolated · ' + livesLeft() + ' ' + (livesLeft() === 1 ? 'life' : 'lives') + ' left</span>'
      : '<span>Sign ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );
  return extra +
    '<div class="gorge-board">' +
      trailHtml() +
      '<div class="prompt"><b>' + title + '.</b> ' + (S.solved
        ? 'The slab is isolated. The next lip waits.'
        : pz.flavor) + '</div>' +
      '<div class="pawn-slot">' + Avatar.canvasHtml(avatarCfg, { className: 'sm', scale: 2 }) + '</div>' +
      '<div class="signpost' + (S.solved ? ' solved' : '') + '"><div class="eq">' + G.fmtEq(S.eq) + '</div>' +
        '<div class="eq-sub">' + (S.solved ? 'x is named' : 'Type the same change onto both faces.') + '</div></div>' +
      calcHtml() +
      fbHtml() +
    '</div>';
}

function syncVal() {
  const el = document.getElementById('gorgeVal');
  if (el) S.valText = el.value;
}

function loadPuzzle() {
  const pz = puzzle();
  S.eq = G.copyEq(pz.start);
  S.clean = true;
  S.feedback = null;
  S.solved = false;
  S.valText = '';
  S.op = 'mul';
}

function scheduleAdvance(endRun) {
  clearAdvance();
  S._advance = window.setTimeout(function () {
    S._advance = null;
    if (endRun || (isEndless() && livesLeft() <= 0 && !S.solved)) finishRun();
    else nextPuzzle();
  }, 900);
}

function applyMove() {
  if (S.solved) return;
  syncVal();
  const move = G.parseVal(S.valText);
  if (!move) {
    S.feedback = { ok: false, msg: 'The kit needs a value: 2, −3, 3/4, or x/3.' };
    render();
    return;
  }
  const next = G.applyOp(S.eq, S.op, move);
  if (!next) {
    S.feedback = { ok: false, msg: 'That change cannot land (× and ÷ need a non-zero number, not a pack of x).' };
    render();
    return;
  }
  const from = G.copyEq(S.eq);
  if (G.fmtEq(from) === G.fmtEq(next) && G.dist(from) === G.dist(next)) {
    S.feedback = { ok: false, msg: 'Both faces already look like that. Pick a real change.' };
    render();
    return;
  }
  S.eq = next;
  const label = G.opLabel(S.op, move);
  const simplify = G.isSolved(S.eq) || G.dist(S.eq) < G.dist(from);
  if (G.isSolved(S.eq)) {
    S.solved = true;
    if (isEndless() || S.clean) {
      S.score += 1;
      S.streak += 1;
      if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    } else {
      S.streak = 0;
    }
    S.feedback = { ok: true, msg: 'The slab reads x = ' + G.fmtPlain(G.solvedX(S.eq)) + '. The next lip waits.' };
    render();
    if (isEndless() && livesLeft() <= 0) scheduleAdvance(true);
    else scheduleAdvance(false);
    return;
  }
  S.valText = '';
  if (simplify) {
    S.feedback = { ok: true, msg: 'Both faces take ' + label + '. The cleft thins.' };
    render();
    return;
  }
  S.clean = false;
  S.misses += 1;
  S.streak = 0;
  S.feedback = { ok: false, msg: 'Both faces take ' + label + ' — true, but the cleft thickens.' };
  if (isEndless() && livesLeft() <= 0) {
    render();
    scheduleAdvance(true);
    return;
  }
  render();
}

function starsFrom(score, total) {
  if (isEndless()) {
    if (score >= ENDLESS_MARK) return 3;
    if (score >= 8) return 2;
    return 1;
  }
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}

function finishRun() {
  if (S.screen === 'complete') return;
  clearAdvance();
  S.screen = 'complete';
  const total = isEndless() ? Math.max(S.score + S.misses, 1) : TOTAL;
  S._final = { score: S.score, total: total, stars: starsFrom(S.score, total) };
  render();
  api.scores.submit({
    game_id: 'valley',
    level_id: _levelId,
    score: S.score,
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

function nextPuzzle() {
  if (isEndless()) {
    S.index += 1;
    while (S.deck.length <= S.index) {
      S.deck.push(G.nextEndless(S._rng, S.score, S.usedX));
    }
    loadPuzzle();
    render();
    return;
  }
  S.index += 1;
  if (S.index >= TOTAL) { finishRun(); return; }
  loadPuzzle();
  render();
}

function startRun(kind) {
  clearAdvance();
  S.runKind = kind;
  S._rng = G.rngFrom((Date.now() ^ (kind === 'hard' ? 91 : kind === 'endless' ? 53 : 17)) & 0xfffffff);
  S.usedX = [];
  S.deck = kind === 'endless'
    ? [G.nextEndless(S._rng, 0, S.usedX)]
    : G.makeDeck(kind, (Date.now() ^ (kind === 'hard' ? 91 : 17)) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  S._final = null;
  loadPuzzle();
  S.screen = 'play';
  render();
}

function renderComplete() {
  const f = S._final || { score: 0, total: TOTAL, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  let hoard;
  let scoreLine;
  let heading;
  if (isEndless()) {
    heading = 'Endless — the lip crumbles';
    scoreLine = '<p><strong>' + f.score + '</strong> isolated sign' + (f.score === 1 ? '' : 's') + ' before the cleft closed</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true isolations. You keep this craft — Gorge Keeper.</p>'
      : '<p>Fifteen true isolations earn the Gorge Keeper mark for this equation type.</p>';
  } else {
    heading = (TITLES[S.runKind] || 'Gorge') + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try isolations</p>';
    hoard = f.score === TOTAL
      ? '<p>The gorge is true. The fog thins toward the hoard-road.</p>'
      : '<p>You leave the cleft. Some changes thickened before they thinned.</p>';
  }
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>⛰️ ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine +
    hoard + save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Walk again</button></div></div>';
}

function focusVal() {
  const el = document.getElementById('gorgeVal');
  if (!el) return;
  el.focus();
  const n = el.value.length;
  try { el.setSelectionRange(n, n); } catch (err) {}
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
  if (S.screen === 'play' && !S.solved) focusVal();
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearAdvance(); window.location.href = _backHref; return; }
  if (act === 'menu') { clearAdvance(); S.screen = 'menu'; render(); return; }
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
  if (act === 'op') { syncVal(); S.op = el.dataset.op; render(); return; }
  if (act === 'chip') { S.valText = el.dataset.v; render(); return; }
  if (act === 'apply') { applyMove(); return; }
});

document.addEventListener('keydown', function (e) {
  if (S.screen !== 'play' || S.solved) return;
  if (e.key === 'Enter' && e.target && e.target.id === 'gorgeVal') {
    e.preventDefault();
    applyMove();
  }
});

render();
