'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/catacombs.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Catacombs' : '← Practice';
const _levelId  = _params.get('level') || 'sys-graph';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = SysGen;
const LO = G.GRID_LO;
const HI = G.GRID_HI;
const N = HI - LO + 1;
const CANDLE = 1.55;
const TOTAL = 6;
const LIVES = 3;
const ENDLESS_MARK = 15;
const TITLES = { story: 'Pitch Black Cave', hard: 'Deeper dark', endless: 'Endless' };

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  deck: [],
  index: 0,
  usedKeys: [],
  px: 0,
  py: 0,
  facing: 1,
  clean: true,
  score: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  feedback: null,
  falling: false,
  calcX: '',
  calcY: '',
  calcNote: '',
  stepsLeft: 0,
  stepCap: 0,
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

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🕯️ Pitch Black Cave</h1>' +
    '<p>As you enter the catacombs you realize the cavern is covered in complete darkness. Only a small candle lights a patch of ground around you. Scribbles on parchment seem to detail a way forward. What do they mean?</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The parchment</h3><p>Two linear writings are two lines. Their crossing is the shaft that drops you deeper.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">🕯️</div><h3>Pitch Black Cave</h3><p>Six maps. First both lines, then the crossing marked, then one line, then only the writings.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🌑</div><h3>Deeper dark</h3><p>Six maps with no graph — only the system, the candle, and the calculator.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>Keep finding shafts. Each map gives only the steps to the hole. Spend them and the chamber folds back. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Light the candle' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<h2>Complete darkness</h2>' +
    '<div class="wander-row">' + Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) + '</div>' +
    '<p class="lesson-lead">As you enter the catacombs you realize that the cavern is covered in complete darkness. Only the light of a small candle lights a small patch of ground around you.</p>' +
    '<p>You find scribbles on a piece of parchment seemingly detailing a way forward. What do they mean?</p>';
}

function lesson1() {
  return '<h2>Two writings, two lines</h2>' +
    '<p class="lesson-lead">Each linear equation is a straight line on the parchment. A pair (x, y) that satisfies <b>both</b> is where the lines cross. That crossing is a shaft in the floor.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>x + y = 5</strong><span>Every pair on this line works for the first writing — (2, 3), (0, 5), (4, 1)…</span></div>' +
      '<div class="sym-card"><strong>x − y = 1</strong><span>Together with the first, only (3, 2) sits on both. Walk there.</span></div>' +
    '</div>' +
    '<p>Move with <b>WASD</b>, the arrow buttons, or a tap on the floor. The parchment uses the same coordinates as the cave.</p>';
}

function lesson2() {
  return '<h2>Six maps, then deeper</h2>' +
    '<p class="lesson-lead">Map 1 shows both lines. Maps 2–3 mark the crossing. Maps 4–5 leave only one line. Map 6 is writings alone.</p>' +
    '<p>Under the cave, rearrange one writing to see how many x per y, then substitute into the other. Seat the pair, walk to the shaft, drop. The Elimination Vault waits deeper — blank maps, add or subtract until a letter falls.</p>';
}

function svgPt(x, y) {
  const pad = 18;
  const span = HI - LO;
  const X = pad + ((x - LO) / span) * (200 - 2 * pad);
  const Y = pad + ((HI - y) / span) * (200 - 2 * pad);
  return { X: X, Y: Y };
}

function parchmentSvg(pz) {
  const vis = pz.vis || { lines: 2, mark: false, which: 0 };
  const axes = [];
  const o = svgPt(0, 0);
  const L = svgPt(LO, 0);
  const R = svgPt(HI, 0);
  const B = svgPt(0, LO);
  const T = svgPt(0, HI);
  axes.push('<line x1="' + L.X + '" y1="' + o.Y + '" x2="' + R.X + '" y2="' + o.Y + '" class="axis"/>');
  axes.push('<line x1="' + o.X + '" y1="' + T.Y + '" x2="' + o.X + '" y2="' + B.Y + '" class="axis"/>');
  for (let k = LO; k <= HI; k++) {
    if (!k) continue;
    const hx = svgPt(k, 0);
    const vy = svgPt(0, k);
    axes.push('<text class="tick" x="' + hx.X + '" y="' + (o.Y + 12) + '" text-anchor="middle">' + k + '</text>');
    axes.push('<text class="tick" x="' + (o.X - 8) + '" y="' + (vy.Y + 4) + '" text-anchor="end">' + k + '</text>');
  }
  axes.push('<text class="tick" x="' + (R.X - 2) + '" y="' + (o.Y - 6) + '">x</text>');
  axes.push('<text class="tick" x="' + (o.X + 8) + '" y="' + (T.Y + 10) + '">y</text>');

  function line(a, b, c, cls) {
    const pts = G.linePts(a, b, c, LO - 1, HI + 1);
    if (pts.length < 2) return '';
    const p1 = svgPt(pts[0].x, pts[0].y);
    const p2 = svgPt(pts[1].x, pts[1].y);
    return '<line x1="' + p1.X + '" y1="' + p1.Y + '" x2="' + p2.X + '" y2="' + p2.Y + '" class="' + cls + '"/>';
  }

  let graphs = '';
  if (vis.lines >= 2) {
    graphs += line(pz.a, pz.b, pz.c, 'g1');
    graphs += line(pz.d, pz.e, pz.f, 'g2');
  } else if (vis.lines === 1) {
    if (vis.which === 1) graphs += line(pz.d, pz.e, pz.f, 'g2');
    else graphs += line(pz.a, pz.b, pz.c, 'g1');
  }
  if (vis.mark) {
    const m = svgPt(pz.x, pz.y);
    graphs += '<circle class="cross-mark" cx="' + m.X + '" cy="' + m.Y + '" r="6"/>';
  }
  const me = svgPt(S.px, S.py);
  graphs += '<circle class="you" cx="' + me.X + '" cy="' + me.Y + '" r="5"/>';
  return '<svg class="parchment" viewBox="0 0 200 200" aria-label="Parchment map">' +
    '<rect class="skin" x="0" y="0" width="200" height="200"/>' +
    axes.join('') + graphs + '</svg>';
}

function visCaption(pz) {
  const v = pz.vis || { lines: 2, mark: false };
  if (v.lines <= 0) return 'No graph — only the writings. Calculate the crossing, then walk.';
  if (v.lines === 1) return 'One line remains. The other writing still holds. Find where they would meet.';
  if (v.mark) return 'Both lines, and the crossing is marked. Walk to it.';
  return 'Both lines. The shaft is where they cross.';
}

function floorHtml(pz) {
  const cells = [];
  for (let row = 0; row < N; row++) {
    const y = HI - row;
    for (let col = 0; col < N; col++) {
      const x = LO + col;
      const dx = S.px - x;
      const dy = S.py - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const lit = dist <= CANDLE;
      const here = S.px === x && S.py === y;
      const hole = x === pz.x && y === pz.y;
      const showHole = hole && (lit || S.falling);
      let cls = 'cell';
      if (lit) cls += ' lit';
      else cls += ' dark';
      if (here) cls += ' here';
      if (showHole) cls += ' hole';
      cells.push(
        '<button class="' + cls + '" data-action="step-to" data-x="' + x + '" data-y="' + y + '"' +
          ' aria-label="' + x + ', ' + y + '">' +
          (here ? '<span class="pawn">' + Avatar.canvasHtml(avatarCfg, { className: 'cave', scale: 2 }) + '</span>' : '') +
          (showHole && !here ? '<span class="shaft">▼</span>' : '') +
        '</button>'
      );
    }
  }
  return '<div class="cave-floor" style="grid-template-columns:repeat(' + N + ',1fr)">' + cells.join('') + '</div>';
}

function padHtml() {
  return '<div class="dpad" aria-label="Move">' +
    '<span></span><button data-action="nudge" data-dx="0" data-dy="1">▲</button><span></span>' +
    '<button data-action="nudge" data-dx="-1" data-dy="0">◀</button>' +
    '<button data-action="nudge" data-dx="0" data-dy="0">·</button>' +
    '<button data-action="nudge" data-dx="1" data-dy="0">▶</button>' +
    '<span></span><button data-action="nudge" data-dx="0" data-dy="-1">▼</button><span></span>' +
  '</div>';
}

function eqLegend(pz) {
  return '<div class="eq-legend">' +
    '<span class="eq-g1"><i class="swatch"></i>' + pz.eq1 + '</span>' +
    '<span class="eq-g2"><i class="swatch"></i>' + pz.eq2 + '</span>' +
  '</div>';
}

function calcHtml(pz) {
  return '<div class="calc-pane">' +
    '<div class="calc-lab">Writings · how many x per y, then substitute</div>' +
    '<div class="calc-eqs">' + eqLegend(pz) + '</div>' +
    '<div class="calc-btns">' +
      '<button class="btn btn-g1" data-action="rear" data-which="1" data-v="x">① for x</button>' +
      '<button class="btn btn-g1" data-action="rear" data-which="1" data-v="y">① for y</button>' +
      '<button class="btn btn-g2" data-action="rear" data-which="2" data-v="x">② for x</button>' +
      '<button class="btn btn-g2" data-action="rear" data-which="2" data-v="y">② for y</button>' +
    '</div>' +
    (S.calcNote ? '<p class="calc-note">' + S.calcNote + '</p>' : '<p class="calc-note dim">Rearrange one writing, substitute into the other, then seat x and y.</p>') +
    '<div class="calc-seat">' +
      '<label>x <input id="caveX" inputmode="numeric" value="' + (S.calcX || '') + '"></label>' +
      '<label>y <input id="caveY" inputmode="numeric" value="' + (S.calcY || '') + '"></label>' +
      '<button class="btn btn-primary" data-action="check-pair">Check pair</button>' +
    '</div>' +
  '</div>';
}

function trailHtml() {
  if (isEndless()) {
    return '<div class="trail-row endless">' +
      '<div class="endless-count">Steps left · <b>' + S.stepsLeft + '</b> / ' + S.stepCap + '</div>' +
      '<div class="endless-count">True shafts · <b>' + S.score + '</b></div></div>';
  }
  const stones = [];
  for (let i = 0; i < TOTAL; i++) {
    const cls = i < S.index ? 'done' : (i === S.index ? 'now' : '');
    stones.push('<div class="waystone ' + cls + '"><div class="ws-gem"></div><div class="ws-n">' + (i + 1) + '</div></div>');
  }
  return '<div class="trail-row">' + stones.join('') + '</div>';
}

function fbHtml() {
  if (!S.feedback) return '';
  return '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.msg + '</div>';
}

function renderPlay() {
  const pz = puzzle();
  const title = TITLES[S.runKind] || 'Pitch Black Cave';
  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' true · ' + S.stepsLeft + ' step' + (S.stepsLeft === 1 ? '' : 's') + '</span>' +
        '<button class="btn btn-secondary" data-action="leave">Leave with score</button>'
      : '<span>Map ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );
  return extra +
    '<div class="cave-board" id="caveBoard">' +
      trailHtml() +
      '<div class="prompt"><b>' + title + '.</b> ' + visCaption(pz) +
        ' You are at (' + G.uminus(S.px) + ', ' + G.uminus(S.py) + ').</div>' +
      '<div class="cave-stage">' +
        '<div class="parchment-wrap"><div class="parch-lab">Parchment</div>' + eqLegend(pz) + parchmentSvg(pz) + '</div>' +
        '<div class="floor-wrap">' + floorHtml(pz) + padHtml() + '</div>' +
      '</div>' +
      calcHtml(pz) +
      fbHtml() +
    '</div>';
}

function pullInputs() {
  const xEl = document.getElementById('caveX');
  const yEl = document.getElementById('caveY');
  if (xEl) S.calcX = xEl.value;
  if (yEl) S.calcY = yEl.value;
}

function startPuzzle() {
  const pz = puzzle();
  S.px = pz.startX;
  S.py = pz.startY;
  S.facing = 1;
  S.clean = true;
  S.feedback = null;
  S.falling = false;
  S.calcX = '';
  S.calcY = '';
  S.calcNote = '';
  const need = G.stepNeed(pz);
  S.stepCap = need;
  S.stepsLeft = isEndless() ? need : need;
}

function resetSituation() {
  const pz = puzzle();
  S.px = pz.startX;
  S.py = pz.startY;
  S.falling = false;
  S.calcX = '';
  S.calcY = '';
  S.calcNote = '';
  S.stepsLeft = S.stepCap;
  S.feedback = { ok: false, msg: 'No steps left. The chamber folds. Same writings, same start.' };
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
    if (endRun) finishRun();
    else nextPuzzle();
  }, 850);
}

function tryMove(dx, dy) {
  if (S.falling || (S.feedback && S.feedback.ok)) return;
  pullInputs();
  const nx = S.px + dx;
  const ny = S.py + dy;
  if (!G.onGrid(nx, ny)) return;
  if (dx) S.facing = dx;
  S.px = nx;
  S.py = ny;
  const pz = puzzle();
  if (S.px === pz.x && S.py === pz.y) {
    S.falling = true;
    markOk('The ground gives way. The crossing was ' + G.fmtPair(pz) + '.');
    scheduleAdvance();
    render();
    return;
  }
  if (isEndless()) {
    S.stepsLeft -= 1;
    if (S.stepsLeft <= 0) {
      resetSituation();
      render();
      return;
    }
  }
  S.feedback = null;
  render();
}

function stepToward(x, y) {
  const dx = x === S.px ? 0 : (x > S.px ? 1 : -1);
  const dy = y === S.py ? 0 : (y > S.py ? 1 : -1);
  if (dx && dy) {
    if (Math.abs(x - S.px) >= Math.abs(y - S.py)) tryMove(dx, 0);
    else tryMove(0, dy);
    return;
  }
  tryMove(dx, dy);
}

function doRearrange(which, v) {
  pullInputs();
  const pz = puzzle();
  const src = which === '2' ? [pz.d, pz.e, pz.f] : [pz.a, pz.b, pz.c];
  const line = G.rearrange(src[0], src[1], src[2], v);
  if (!line) {
    S.calcNote = 'That writing does not name ' + v + ' — the coefficient is 0.';
    render();
    return;
  }
  const hint = G.substHint(pz.a, pz.b, pz.c, pz.d, pz.e, pz.f, v, Number(which));
  S.calcNote = line + '. ' + (hint || 'Substitute into the other writing.');
  render();
}

function checkPair() {
  pullInputs();
  const pz = puzzle();
  const x = Number(String(S.calcX).replace('−', '-').replace(',', '.'));
  const y = Number(String(S.calcY).replace('−', '-').replace(',', '.'));
  if (!isFinite(x) || !isFinite(y)) {
    S.calcNote = 'Seat both x and y as numbers.';
    render();
    return;
  }
  const ok1 = pz.a * x + pz.b * y === pz.c;
  const ok2 = pz.d * x + pz.e * y === pz.f;
  if (ok1 && ok2) {
    S.calcNote = 'Both writings hold. The crossing is ' + G.fmtPair({ x: x, y: y }) + '. Walk there.';
    render();
    return;
  }
  S.clean = false;
  S.calcNote = !ok1 && !ok2
    ? 'Neither writing holds that pair.'
    : (!ok1 ? 'The first writing does not hold.' : 'The second writing does not hold.');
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
  const total = isEndless() ? Math.max(S.score, 1) : TOTAL;
  S._final = { score: S.score, total: total, stars: starsFrom(S.score, total) };
  render();
  api.scores.submit({
    game_id: 'catacombs',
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
      S.deck.push(G.nextCave(S._rng, S.index, S.usedKeys, 'endless'));
    }
    startPuzzle();
    render();
    return;
  }
  S.index += 1;
  if (S.index >= TOTAL) { finishRun(); return; }
  startPuzzle();
  render();
}

function startRun(kind) {
  clearAdvance();
  S.runKind = kind;
  S._rng = G.rngFrom((Date.now() ^ (kind === 'hard' ? 91 : kind === 'endless' ? 53 : 17)) & 0xfffffff);
  S.usedKeys = [];
  S.deck = kind === 'endless'
    ? [G.nextCave(S._rng, 0, S.usedKeys, 'endless')]
    : G.makeCaveDeck(kind, (Date.now() ^ (kind === 'hard' ? 91 : 17)) & 0xfffffff);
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
  const keeper = 'Cave Keeper';
  let hoard;
  let scoreLine;
  let heading;
  if (isEndless()) {
    heading = 'Endless — you left the dark';
    scoreLine = '<p><strong>' + f.score + '</strong> true shaft' + (f.score === 1 ? '' : 's') + '</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true crossings. You keep this craft — ' + keeper + '.</p>'
      : '<p>Fifteen true crossings earn the ' + keeper + ' mark.</p>';
  } else {
    heading = (TITLES[S.runKind] || 'Pitch Black Cave') + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try shafts</p>';
    hoard = f.score === TOTAL
      ? '<p>The parchment told the truth. Deeper crypts wait beyond the dark.</p>'
      : '<p>You leave the cave. Some crossings needed a second reading.</p>';
  }
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>🕯️ ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine + hoard + save +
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
  const svg = e.target.closest && e.target.closest('svg.parchment');
  if (svg && S.screen === 'play' && !e.target.closest('[data-action]')) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const loc = pt.matrixTransform(ctm.inverse());
      const pad = 18;
      const span = HI - LO;
      const x = Math.round(LO + (loc.x - pad) / (200 - 2 * pad) * span);
      const y = Math.round(HI - (loc.y - pad) / (200 - 2 * pad) * span);
      if (G.onGrid(x, y)) stepToward(x, y);
    }
    return;
  }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearAdvance(); window.location.href = _backHref; return; }
  if (act === 'menu') { clearAdvance(); S.screen = 'menu'; render(); return; }
  if (act === 'leave') { finishRun(); return; }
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
  if (act === 'nudge') {
    const dx = Number(el.dataset.dx);
    const dy = Number(el.dataset.dy);
    if (dx || dy) tryMove(dx, dy);
    return;
  }
  if (act === 'step-to') {
    stepToward(Number(el.dataset.x), Number(el.dataset.y));
    return;
  }
  if (act === 'rear') { doRearrange(el.dataset.which, el.dataset.v); return; }
  if (act === 'check-pair') { checkPair(); return; }
});

document.addEventListener('keydown', function (e) {
  if (S.screen !== 'play') return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const map = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const step = map[e.code];
  if (!step) return;
  e.preventDefault();
  tryMove(step[0], step[1]);
});

render();
