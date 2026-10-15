'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/valley.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Valley' : '← Practice';
const _levelId  = _params.get('level') || 'eq-ops';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = ThicketGen;
const TITLES = { story: 'Thicket', hard: 'Deep bramble', endless: 'Endless' };
const TOTAL = 6;
const LIVES = 3;
const ENDLESS_MARK = 15;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  deck: [],
  index: 0,
  usedX: [],
  eq: null,
  paths: [],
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
    '<div><h1>🌿 Misty Thicket</h1>' +
    '<p>Four forks from every clearing. Each path writes one change — the same <b>+ − × ÷</b> on both faces. Walk until the sign reads <b>x = a number</b>. Some forks thin the fog. Some grow brambles.</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>Both faces</h3><p>Why the same operation must land on both sides, and how that isolates x.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">🌿</div><h3>Thicket</h3><p>Six signs. Four forks each. Peel leftovers, gather x, divide the pack.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🕸️</div><h3>Deep bramble</h3><p>x on both faces, shadow values, and forks that thicken fast.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>Keep isolating x. Score is true signs. Three bramble walks and the path is lost. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Enter the thicket' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<h2>The thicket forks</h2>' +
    '<div class="wander-row">' +
      wandererHtml() +
      Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '</div>' +
    '<p class="lesson-lead">The wanderer points into the brambles. <em>“Every clearing writes a sign. Four paths leave it. Walk a path and both faces of the sign take that change.”</em></p>' +
    '<p>The Approach asked you to seat x. Here you <b>make</b> x by undoing what clutters the sign — the same step on the left and on the right, so the two faces stay equal.</p>';
}

function lesson1() {
  return '<h2>The same change, both faces</h2>' +
    '<p class="lesson-lead">From <b>x + 5 = 12</b>, the fork marked <b>− 5</b> subtracts 5 from both faces: x = 7. That is the true reading.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>− 5</strong><span>Thins the fog. Undo the leftover so x stands alone.</span></div>' +
      '<div class="sym-card"><strong>× 2</strong><span>Grows brambles. 2x + 10 = 24 is still true — but farther from x.</span></div>' +
    '</div>' +
    '<p>A pack like <b>3x = 12</b> wants <b>÷ 3</b>. If x sits on both faces, subtract x from both so it lives on one side first.</p>';
}

function lesson2() {
  return '<h2>Six signs, then the hoard-road</h2>' +
    '<p class="lesson-lead">Six clearings on the Thicket path. Each time the sign reads <b>x = a number</b>, you step onto a new set of forks with a new equation.</p>' +
    '<p>Deep bramble uses the same craft with thicker numbers. Endless never stops the forks: your score is how many signs you isolate, and three bramble walks end the run. Fifteen true isolations earn a keeper mark. The Split Gorge waits farther in — fraction signs and a kit you type yourself.</p>';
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

function pathHtml(path, i, slot) {
  return '<button class="path-fork ' + slot + '"' +
    ' data-action="walk" data-i="' + i + '"' +
    (path.simplify ? ' data-thin="1"' : '') +
    (S.solved ? ' disabled' : '') + '>' +
    '<span class="fork-lab">both faces</span>' +
    '<span class="fork-op">' + path.label + '</span>' +
    '</button>';
}

function renderPlay() {
  const pz = puzzle();
  const title = TITLES[S.runKind] || 'Thicket';
  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' isolated · ' + livesLeft() + ' ' + (livesLeft() === 1 ? 'life' : 'lives') + ' left</span>'
      : '<span>Sign ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );
  const slots = ['nw', 'ne', 'sw', 'se'];
  const forks = (S.solved ? '' : S.paths.map(function (p, i) {
    return pathHtml(p, i, slots[i] || 'nw');
  }).join(''));

  return extra +
    '<div class="thicket-board" id="thicketBoard">' +
      trailHtml() +
      '<div class="prompt"><b>' + title + '.</b> ' + (S.solved
        ? 'The sign is isolated. The next clearing waits.'
        : pz.flavor) + '</div>' +
      '<div class="cross">' +
        forks +
        '<div class="clearing' + (S.solved ? ' solved' : '') + '">' +
          '<div class="pawn-slot">' + Avatar.canvasHtml(avatarCfg, { className: 'sm', scale: 2 }) + '</div>' +
          '<div class="signpost"><div class="eq">' + G.fmtEq(S.eq) + '</div>' +
            '<div class="eq-sub">' + (S.solved ? 'x is named' : 'Four forks. Same change on both faces.') + '</div></div>' +
        '</div>' +
      '</div>' +
      fbHtml() +
    '</div>';
}

function loadPuzzle() {
  const pz = puzzle();
  S.eq = G.copyEq(pz.start);
  S.paths = G.makePaths(S._rng, S.eq);
  S.clean = true;
  S.feedback = null;
  S.solved = false;
}

function scheduleAdvance(endRun) {
  clearAdvance();
  S._advance = window.setTimeout(function () {
    S._advance = null;
    if (endRun || (isEndless() && livesLeft() <= 0 && !S.solved)) finishRun();
    else nextPuzzle();
  }, 900);
}

function walkPath(i) {
  if (S.solved) return;
  const path = S.paths[i];
  if (!path) return;
    const from = G.copyEq(S.eq);
    S.eq = G.copyEq(path.next);
    const simplify = G.isSolved(S.eq) || G.dist(S.eq) < G.dist(from);
    if (G.isSolved(S.eq)) {
    S.solved = true;
    S.paths = [];
    if (isEndless() || S.clean) {
      S.score += 1;
      S.streak += 1;
      if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    } else {
      S.streak = 0;
    }
    const x = G.solvedX(S.eq);
    S.feedback = { ok: true, msg: 'The sign reads x = ' + x + '. The fog thins to a new clearing.' };
    render();
    if (isEndless() && livesLeft() <= 0) scheduleAdvance(true);
    else scheduleAdvance(false);
    return;
  }
  if (simplify) {
    S.feedback = { ok: true, msg: 'Both faces take ' + path.label + '. The brambles thin.' };
    S.paths = G.makePaths(S._rng, S.eq);
    render();
    return;
  }
  S.clean = false;
  S.misses += 1;
  S.streak = 0;
  S.feedback = { ok: false, msg: 'Both faces take ' + path.label + ' — true, but the brambles thicken.' };
  if (isEndless() && livesLeft() <= 0) {
    S.paths = [];
    render();
    scheduleAdvance(true);
    return;
  }
  S.paths = G.makePaths(S._rng, S.eq);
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
    heading = 'Endless — the thicket closes';
    scoreLine = '<p><strong>' + f.score + '</strong> isolated sign' + (f.score === 1 ? '' : 's') + ' before the brambles won</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true isolations. You keep this craft — Thicket Keeper.</p>'
      : '<p>Fifteen true isolations earn the Thicket Keeper mark for this equation type.</p>';
  } else {
    heading = (TITLES[S.runKind] || 'Thicket') + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try isolations</p>';
    hoard = f.score === TOTAL
      ? '<p>The thicket is true. The fog thins toward the hoard-road.</p>'
      : '<p>You leave the brambles. Some forks grew before they thinned.</p>';
  }
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>🌿 ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine +
    hoard + save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Walk again</button></div></div>';
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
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
  if (act === 'walk') { walkPath(Number(el.dataset.i)); return; }
});

render();
