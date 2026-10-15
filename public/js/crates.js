'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = CratesGen;
const TITLES = { normal: 'Apprentice', hard: 'Adept' };
const VISIBLE = 16;
const MAX_EMPTIES = 7;
const MAX_CRATES = 10000;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  rng: G.rngFrom(Date.now() & 0xfffffff),
  index: 0,
  puzzle: null,
  crateCount: 1,
  empties: 0,
  phase: 'idle',
  feedback: null,
  score: 0,
  misses: 0,
  clean: true,
  attempts: 0,
  bestStreak: 0,
  streak: 0,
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

function sup(n, e) {
  return n + '<sup>' + e + '</sup>';
}

function crateHtml(n, cls) {
  return '<div class="magic-crate ' + (cls || '') + '"><span class="mc-seal">' + n + '</span></div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>✨ Mysterious Crates</h1>' +
    '<p>Nine numbered crates. Empty one and it becomes more of itself. The wizard wants a count of loot — that nest is a power.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The nest</h3><p>How a crate of 5 becomes 125 rings.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">²</div><h3>Apprentice</h3><p>Six treasures. Bases 2–10, nests of two or three.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">⁴</div><h3>Adept</h3><p>Deeper nests. Empty farther before you look.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Pick a crate' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>Nine crates in the grass</h2>' +
    '<p class="lesson-lead">Each crate wears a number from <strong>2</strong> to <strong>10</strong>. The wizard hid treasure in the lineage of the crate you pick — not in a different lid.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Pick first</strong><span>You choose the number. The wizard then names how many pieces they want from that nest.</span></div>' +
      '<div class="sym-card"><strong>One treasure</strong><span>Look inside at the right depth and that many rings, coins, or gems fall out.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>Empty makes more of itself</h2>' +
    '<p>Press <strong>Empty the crates</strong>. Every crate of 5 becomes <strong>five</strong> crates of 5. A crate of 3 becomes three crates of 3.</p>' +
    '<div class="power-demo">' +
      crateHtml(5, 'sm') + '<span class="arrow">empty →</span>' +
      crateHtml(5, 'sm') + crateHtml(5, 'sm') + crateHtml(5, 'sm') + crateHtml(5, 'sm') + crateHtml(5, 'sm') +
    '</div>' +
    '<p>Empty those five and you have <strong>25</strong> crates of 5. The count multiplies by the lid each time.</p>' +
    '<p class="lesson-lead">One crate sitting still is a nest of zero: ' + sup(5, 0) + ' = 1. After one emptying you have ' + sup(5, 1) + ' = 5 crates.</p>';
}

function lesson2() {
  return '<h2>Loot is one more multiply</h2>' +
    '<p>When you <strong>Check for loot</strong>, every crate spills its own number of pieces. Five crates of 5 spill <strong>25</strong> rings. Twenty-five crates spill <strong>125</strong>.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>' + sup(5, 1) + ' = 5</strong><span>Do not empty. Check at once. Five rings — a nest of one.</span></div>' +
      '<div class="sym-card"><strong>' + sup(5, 2) + ' = 25</strong><span>Empty once (5 crates), then check.</span></div>' +
      '<div class="sym-card"><strong>' + sup(5, 3) + ' = 125</strong><span>Empty twice (1 → 5 → 25 crates), then check.</span></div>' +
      '<div class="sym-card"><strong>Too soon / too late</strong><span>Wrong count. The crates spend themselves. Start the nest again.</span></div>' +
    '</div>' +
    '<p class="lesson-lead">The chalkboard writes the power after you find the treasure. Count the nestings; do not guess.</p>';
}

function renderPick() {
  const n = S.index + 1;
  let cells = '';
  for (let k = 2; k <= 10; k++) {
    cells += '<button class="pick-crate" data-action="pick" data-n="' + k + '">' +
      crateHtml(k) + '<span class="pick-label">Crate ' + k + '</span></button>';
  }
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>✨ ' + TITLES[S.runKind] + '</h1>' +
    '<p>Treasure ' + n + ' of 6 · found ' + S.score + '</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="pick-lead">Pick a crate. The wizard will name a treasure from <b>that</b> number.</div>' +
    '<div class="pick-grid">' + cells + '</div>';
}

function crateFieldHtml() {
  const pz = S.puzzle;
  const n = pz.n;
  const show = Math.min(S.crateCount, VISIBLE);
  const open = S.phase === 'looting' || (S.feedback && S.feedback.looted);
  const burst = S.phase === 'emptying' ? ' burst' : '';
  let html = '';
  for (let i = 0; i < show; i++) {
    html += crateHtml(n, 'sm' + (open ? ' open' : '') + burst);
  }
  if (S.crateCount > show) {
    html += '<div class="crate-more">+' + (S.crateCount - show) + ' more</div>';
  }
  return html;
}

function chalkHtml() {
  const pz = S.puzzle;
  const n = pz.n;
  let items = '';
  for (let e = 0; e <= S.empties; e++) {
    const count = G.powInt(n, e);
    const now = e === S.empties && !(S.feedback && S.feedback.ok);
    items += '<li class="' + (now ? 'now' : '') + '">' +
      sup(n, e) + ' = ' + count + (count === 1 ? ' crate' : ' crates') + '</li>';
  }
  if (S.feedback && S.feedback.ok) {
    items += '<li class="now">' + sup(n, pz.exp) + ' = ' + pz.target + ' ' + pz.lootName + '</li>';
  }
  return '<div class="chalk"><h3>Nest</h3><ol>' + items + '</ol></div>';
}

function wizardSpeech() {
  const pz = S.puzzle;
  if (S.feedback && S.feedback.ok) {
    return 'Yes. ' + pz.target + ' ' + pz.lootName + ' — that is ' + pz.n + ' nested ' + pz.exp + ' times.';
  }
  if (S.feedback && S.feedback.bad) {
    return S.feedback.wizard || 'Wrong nest. The crates are spent. Begin again from one.';
  }
  return 'I want <b>' + pz.target + ' ' + pz.lootName + '</b> from crate ' + pz.n +
    '. Empty until the nest is right, then look.';
}

function playShell() {
  const pz = S.puzzle;
  const n = S.index + 1;
  const busy = S.phase === 'emptying' || S.phase === 'looting';
  const resolved = S.feedback && S.feedback.ok;
  const canEmpty = !busy && !resolved && S.empties < MAX_EMPTIES && S.crateCount < MAX_CRATES;
  const canLoot = !busy && !resolved;
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>✨ ' + TITLES[S.runKind] + '</h1>' +
    '<p>Treasure ' + n + ' of 6 · found ' + S.score + '</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt">Crate <b>' + pz.n + '</b> · need <b>' + pz.target + ' ' + pz.lootName +
      '</b>. Now <b>' + S.crateCount + '</b> crate' + (S.crateCount === 1 ? '' : 's') + '.</div>' +
    '<div class="yard" id="yard">' +
      '<div class="crate-field" id="crateField">' + crateFieldHtml() +
        '<div class="loot-layer" id="lootLayer"></div></div>' +
      '<div class="side-col">' +
        '<div class="wizard-card"><div class="wizard-fig"><div class="wiz-hat"></div><div class="wiz-head"></div><div class="wiz-body"></div></div>' +
          '<p>' + wizardSpeech() + '</p></div>' +
        chalkHtml() +
      '</div>' +
    '</div>' +
    '<div class="play-actions">' +
      (resolved
        ? '<button class="btn btn-primary" data-action="next">Next crate</button>'
        : '<button class="btn btn-primary" data-action="empty"' + (canEmpty ? '' : ' disabled') + '>Empty the crates</button>' +
          '<button class="btn btn-secondary" data-action="loot"' + (canLoot ? '' : ' disabled') + '>Check for loot</button>') +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">Each empty multiplies the pile by the lid. Check when the loot should equal the wizard’s count.</p>';
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  if (!S.feedback) { el.innerHTML = ''; return; }
  if (S.feedback.ok) {
    el.innerHTML = '<div class="fb ok">' + S.puzzle.target + ' ' + S.puzzle.lootName +
      ' — ' + S.puzzle.n + '<sup>' + S.puzzle.exp + '</sup>. The nest matches.</div>';
    return;
  }
  el.innerHTML = '<div class="fb bad">' + S.feedback.msg + '</div>';
}

function resetNest() {
  S.crateCount = 1;
  S.empties = 0;
  S.phase = 'idle';
  S.feedback = null;
}

function beginPuzzle(n) {
  S.puzzle = G.makePuzzle(n, S.runKind === 'hard', S.rng);
  S.clean = true;
  resetNest();
  S.screen = 'play';
}

function emptyCrates() {
  if (S.phase !== 'idle' || (S.feedback && S.feedback.ok)) return;
  if (S.empties >= MAX_EMPTIES || S.crateCount >= MAX_CRATES) return;
  S.phase = 'emptying';
  S.feedback = null;
  renderPlay();
  setTimeout(function () {
    S.crateCount *= S.puzzle.n;
    S.empties += 1;
    S.phase = 'idle';
    renderPlay();
  }, 520);
}

function showerLoot(count, key) {
  const layer = document.getElementById('lootLayer');
  if (!layer || !window.CratesSprites) return;
  const bits = Math.min(28, Math.max(8, count > 40 ? 24 : count));
  const url = CratesSprites.dataUrl(key, 2);
  for (let i = 0; i < bits; i++) {
    const el = document.createElement('div');
    el.className = 'loot-bit';
    el.style.left = (8 + Math.random() * 84) + '%';
    el.style.top = (4 + Math.random() * 18) + '%';
    el.style.backgroundImage = 'url(' + url + ')';
    el.style.animationDelay = (Math.random() * 0.28) + 's';
    layer.appendChild(el);
  }
}

function checkLoot() {
  if (S.phase !== 'idle' || (S.feedback && S.feedback.ok)) return;
  const pz = S.puzzle;
  const got = S.crateCount * pz.n;
  S.phase = 'looting';
  S.attempts += 1;
  renderPlay();
  showerLoot(got, pz.lootKey);
  setTimeout(function () {
    if (got === pz.target) {
      if (S.clean) S.score += 1;
      S.streak += 1;
      if (S.streak > S.bestStreak) S.bestStreak = S.streak;
      S.feedback = { ok: true, looted: true };
      S.phase = 'idle';
    } else {
      S.clean = false;
      S.misses += 1;
      S.streak = 0;
      const word = got === 1 ? pz.lootSingular : pz.lootName;
      S.feedback = {
        ok: false,
        bad: true,
        looted: true,
        msg: got + ' ' + word + ' fell. The wizard wanted ' + pz.target + ' ' + pz.lootName +
          '. The crates are spent — start the nest again.',
        wizard: 'That was ' + pz.n + ' × ' + S.crateCount + ' = ' + got + '. I asked for ' + pz.target + '.',
      };
      S.crateCount = 1;
      S.empties = 0;
      S.phase = 'idle';
    }
    renderPlay();
  }, 980);
}

function starsFrom(score, total) {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}

function finishRun() {
  S.screen = 'complete';
  S._final = { score: S.score, total: 6, stars: starsFrom(S.score, 6) };
  render();
  api.scores.submit({
    game_id: 'wizard',
    level_id: 'pow-crates',
    score: S.score,
    total: 6,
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
  S.index += 1;
  if (S.index >= 6) { finishRun(); return; }
  S.puzzle = null;
  S.screen = 'pick';
  render();
}

function startRun(kind) {
  S.runKind = kind;
  S.rng = G.rngFrom((Date.now() ^ (kind === 'hard' ? 99 : 17)) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.attempts = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  S.puzzle = null;
  S.feedback = null;
  S.clean = true;
  S.screen = 'pick';
  render();
}

function renderComplete() {
  const f = S._final || { score: 0, total: 6, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">The yard is quiet.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' treasures found</p>' + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Play again</button></div></div>';
}

function renderPlay() {
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  renderFb();
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'pick') app.innerHTML = renderPick();
  else if (S.screen === 'play') { renderPlay(); return; }
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { window.location.href = _backHref; return; }
  if (act === 'menu') { S.screen = 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < 2) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun('normal');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'pick') { beginPuzzle(Number(el.dataset.n)); render(); return; }
  if (act === 'empty') { emptyCrates(); return; }
  if (act === 'loot') { checkLoot(); return; }
  if (act === 'next') { nextPuzzle(); return; }
});

render();
