'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/valley.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Valley' : '← Practice';
const _levelId  = _params.get('level') || 'eq-linear';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = MistGen;
const TITLES = { story: 'Approach', hard: 'Deep mist', endless: 'Endless' };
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
  left: null,
  right: null,
  placed: null,
  clean: true,
  score: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  feedback: null,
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
    '<div><h1>🌫️ Misty Approach</h1>' +
    '<p>A lone wanderer waits at the mouth of the valley. Every sign is <b>ax + b = y</b>. Six stones lie under it — seat the one that is x. Endless keeps the fog moving: three misses and the path is lost.</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The mist road</h3><p>Why a true x opens the fog, and how ax + b = y always names the same kind of sign.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">🌫️</div><h3>Approach</h3><p>Six signs. Pick x from six numbers. The fog thins toward the waystones.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🌙</div><h3>Deep mist</h3><p>Larger packs of x, missing addends, and shadow values of x.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>Keep seating x. Score is true signs. Three misses and the path is lost. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Walk the approach' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<h2>A lone wanderer</h2>' +
    '<div class="wander-row">' +
      wandererHtml() +
      Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '</div>' +
    '<p class="lesson-lead">He stands where the market trail thins into mist. <em>“The valley of mist leads to untold treasures at the end — but only if one does not get lost in it.”</em></p>' +
    '<p>The mistwalker’s hoard shines far ahead, past the waystones. Every true sign you settle takes you one step closer. A false reading leaves you circling in fog.</p>';
}

function lesson1() {
  return '<h2>ax + b = y</h2>' +
    '<p class="lesson-lead">Every linear sign in this valley can be written that way. <b>a</b> is how many x sit on the left, <b>b</b> is the leftover, <b>y</b> is the other face.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>x + 5 = 14</strong><span>Here a is 1 and b is 5. The missing stone is x = 9, because 1×9 + 5 = 14.</span></div>' +
      '<div class="sym-card"><strong>3x = 12</strong><span>Here b is 0. Three copies of x make 12, so x = 4.</span></div>' +
    '</div>' +
    '<p>Six numbered stones lie under the sign. Only one of them is x. Seat it.</p>';
}

function lesson2() {
  return '<h2>The approach, not the hoard</h2>' +
    '<p class="lesson-lead">Six signs on the Approach. Each true x thins the fog. The Thicket waits farther in — four forks, the same change on both faces, until x stands alone.</p>' +
    '<p>Deep mist uses the same form, with thicker numbers. Endless never stops the signs: your score is how many x you seat, and three false stones end the run. Fifteen true seats earn a keeper mark for this craft.</p>';
}

function trailHtml() {
  if (isEndless()) {
    const lives = [];
    for (let i = 0; i < LIVES; i++) {
      lives.push('<div class="waystone ' + (i < livesLeft() ? 'now' : 'lost') + '" title="life"><div class="ws-gem"></div></div>');
    }
    const fog = Math.max(0.08, 0.48 - S.score * 0.015);
    return '<div class="trail-row endless">' +
      '<div class="lives-row">' + lives.join('') + '</div>' +
      '<div class="endless-count">True x · <b>' + S.score + '</b></div>' +
      '<div class="treasure-mark' + (S.score >= ENDLESS_MARK ? ' lit' : '') + '" title="15 true x">✨</div>' +
      '</div>' +
      '<div class="mist-fog" style="opacity:' + fog + '"></div>';
  }
  const stones = [];
  for (let i = 0; i < TOTAL; i++) {
    const cls = i < S.index ? 'done' : (i === S.index ? 'now' : '');
    stones.push('<div class="waystone ' + cls + '"><div class="ws-gem"></div><div class="ws-n">' + (i + 1) + '</div></div>');
  }
  const lit = S.index >= TOTAL - 1 && S.feedback && S.feedback.ok;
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

function renderPlay() {
  const pz = puzzle();
  const title = TITLES[S.runKind] || 'Approach';
  const placedOk = S.placed != null && S.placed === pz.x;
  const canWalk = placedOk && S.feedback && S.feedback.ok;

  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' true · ' + livesLeft() + ' ' + (livesLeft() === 1 ? 'life' : 'lives') + ' left</span>'
      : '<span>Sign ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );

  return extra +
    '<div class="mist-board" id="mistBoard">' +
      trailHtml() +
      '<div class="pawn-slot">' + Avatar.canvasHtml(avatarCfg, { className: 'sm', scale: 2 }) + '</div>' +
      '<div class="prompt"><b>' + title + '.</b> ' + pz.flavor + '</div>' +
      placeHtml(pz, placedOk) +
      fbHtml() +
      '<div class="play-actions">' +
        (canWalk && !isEndless()
          ? '<button class="btn btn-primary" data-action="next">' + (S.index >= TOTAL - 1 ? 'The fog thins' : 'Walk on') + '</button>'
          : '') +
      '</div>' +
    '</div>';
}

function placeHtml(pz, placedOk) {
  const shown = placedOk ? String(S.placed) : (S.placed == null ? '' : String(S.placed));
  const shards = pz.choices.map(function (n) {
    return '<button class="shard" data-kind="place" data-n="' + n + '">' + G.fmtSide({ x: 0, n: n }) + '</button>';
  }).join('');
  return '<div class="signpost"><div class="eq">' + pz.eq + '</div>' +
      '<div class="eq-sub">Seat x from the six stones</div></div>' +
    '<div class="socket-row">' +
      '<span class="socket-lab">x =</span>' +
      '<div class="socket' + (placedOk ? ' filled' : '') + '" data-well="place">' + (shown || '?') + '</div>' +
    '</div>' +
    (placedOk ? '' : '<div class="tray six" id="mistTray">' + shards + '</div>');
}

function startPuzzle() {
  const pz = puzzle();
  S.left = G.copy(pz.left);
  S.right = G.copy(pz.right);
  S.placed = null;
  S.clean = true;
  S.feedback = null;
}

function markMiss(msg) {
  S.clean = false;
  S.misses += 1;
  S.streak = 0;
  S.feedback = { ok: false, msg: msg };
}

function markOk(msg) {
  if (isEndless() || S.clean) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
  } else {
    S.streak = 0;
  }
  S.feedback = { ok: true, msg: msg };
}

function scheduleAdvance(endRun) {
  clearAdvance();
  S._advance = window.setTimeout(function () {
    S._advance = null;
    if (endRun || (isEndless() && livesLeft() <= 0)) finishRun();
    else nextPuzzle();
  }, 700);
}

function offerPlace(n) {
  const pz = puzzle();
  if (!pz || (S.feedback && S.feedback.ok)) return;
  if (isEndless() && S.feedback && S.feedback.ok === false) return;
  S.placed = n;
  if (n === pz.x) {
    markOk('The stone seats. x = ' + n + '. The fog thins ahead.');
    if (isEndless()) scheduleAdvance();
  } else if (isEndless()) {
    markMiss('That shard does not balance. The fog closes on this sign.');
    scheduleAdvance(livesLeft() <= 0);
  } else {
    markMiss('That shard does not balance the sign. Try another piece.');
    S.placed = null;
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
    startPuzzle();
    render();
    return;
  }
  if (!(S.feedback && S.feedback.ok)) return;
  S.index += 1;
  if (S.index >= TOTAL) { finishRun(); return; }
  startPuzzle();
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
  startPuzzle();
  S.screen = 'play';
  render();
}

function renderComplete() {
  const f = S._final || { score: 0, total: TOTAL, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  const keeper = 'Approach Keeper';
  let hoard;
  let scoreLine;
  let heading;
  if (isEndless()) {
    heading = 'Endless — the path is lost';
    scoreLine = '<p><strong>' + f.score + '</strong> true sign' + (f.score === 1 ? '' : 's') + ' before the fog closed</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true seats. You keep this craft — ' + keeper + '.</p>'
      : '<p>Fifteen true seats earn the ' + keeper + ' mark for this equation type.</p>';
  } else {
    heading = (TITLES[S.runKind] || 'Approach') + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try signs</p>';
    hoard = f.score === TOTAL
      ? '<p>The approach is true. The fog thins — waystones wait farther in.</p>'
      : '<p>You leave the mouth of the valley. Some signs needed a second look.</p>';
  }
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>🌫️ ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine +
    hoard + save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Walk again</button></div></div>';
}

function bindDrag() {
  const tray = document.getElementById('mistTray');
  const board = document.getElementById('mistBoard');
  if (!tray || !board) return;
  tray.querySelectorAll('.shard').forEach(function (chip) {
    chip.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      try { chip.setPointerCapture(ev.pointerId); } catch (err) {}
      chip.classList.add('dragging');
      const ghost = document.createElement('div');
      ghost.className = 'ghost-chip';
      ghost.textContent = chip.textContent;
      ghost.style.left = ev.clientX + 'px';
      ghost.style.top = ev.clientY + 'px';
      const startX = ev.clientX;
      const startY = ev.clientY;
      document.body.appendChild(ghost);
      let hit = null;
      let moved = false;
      const wellKind = chip.dataset.kind;

      function wellAt(x, y) {
        board.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
        ghost.style.visibility = 'hidden';
        const under = document.elementFromPoint(x, y);
        ghost.style.visibility = 'visible';
        if (!under) return null;
        const well = under.closest('[data-well="' + wellKind + '"]');
        if (well) {
          well.classList.add('hot');
          return well;
        }
        return null;
      }

      function move(e) {
        ghost.style.left = e.clientX + 'px';
        ghost.style.top = e.clientY + 'px';
        if (Math.abs(e.clientX - startX) > 6 || Math.abs(e.clientY - startY) > 6) moved = true;
        hit = wellAt(e.clientX, e.clientY);
      }
      function up() {
        chip.removeEventListener('pointermove', move);
        chip.removeEventListener('pointerup', up);
        chip.classList.remove('dragging');
        ghost.remove();
        board.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
        if (hit || !moved) offerPlace(Number(chip.dataset.n));
      }
      chip.addEventListener('pointermove', move);
      chip.addEventListener('pointerup', up);
      hit = wellAt(ev.clientX, ev.clientY);
    });
  });
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
  if (S.screen === 'play') bindDrag();
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'noop') return;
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
  if (act === 'next') { nextPuzzle(); return; }
});

render();
