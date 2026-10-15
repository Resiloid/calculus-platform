'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/catacombs.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Catacombs' : '← Practice';
const _levelId  = _params.get('level') || 'sys-deep';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = SysGen;
const LO = G.GRID_LO;
const HI = G.GRID_HI;
const N = HI - LO + 1;
const CANDLE = 1.05;
const TOTAL = 6;
const ENDLESS_MARK = 15;
const ISO_NS = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
const TITLES = { story: 'Deepest Depths', hard: 'The Abyss', endless: 'Endless' };
const HOARD_CLOTHES = Avatar.HOARD_CLOTHES || ['shadow-tunic', 'shadow-mail', 'shadow-robe', 'shadow-vest'];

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
  calcNote: '',
  stepsLeft: 0,
  stepCap: 0,
  work: null,
  known: { x: null, y: null },
  combined: null,
  modal: null,
  isoOp: null,
  calcX: '',
  calcY: '',
  _advance: null,
  _rng: null,
  _saved: null,
  _achs: [],
  _unlocks: [],
  _final: null,
};

function puzzle() { return S.deck[S.index]; }
function isEndless() { return S.runKind === 'endless'; }
function isElim() { const pz = puzzle(); return pz && pz.method === 'elim'; }
function isSub() { const pz = puzzle(); return pz && pz.method === 'sub'; }
function e1(pz) { return { a: pz.a, b: pz.b, c: pz.c }; }
function e2(pz) { return { a: pz.d, b: pz.e, c: pz.f }; }
function fmtW(eq) { return G.fmtEq(eq.a, eq.b, eq.c); }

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
    '<div><h1>🕳️ Deepest Depths</h1>' +
    '<p>The lowest maps mix every craft you already hold. Each parchment is either elimination or substitution — never both on one task. Six hard shafts. Completing a six opens the Treasure in the Dark.</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>Either or</h3><p>Three maps cancel a letter. Three rearrange how many x per y. Each task uses only one craft.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">🕳️</div><h3>Deepest Depths</h3><p>Six hard blank parchments. Elimination or substitution, then walk.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🌑</div><h3>The Abyss</h3><p>Another six mixed maps. Completing them also opens the treasure.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>Each chamber gives only the steps to the shaft. Spend them and the dark folds you back. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Enter the depths' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<h2>The deepest maps</h2>' +
    '<div class="wander-row">' + Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) + '</div>' +
    '<p class="lesson-lead">Six hard parchments wait in the lowest dark. Each map uses either elimination or substitution — never both on the same task. Three of each, shuffled. The parchment is still blank. The shaft is still the integer pair (x, y).</p>';
}

function lesson1() {
  return '<h2>Either cancel, or nest</h2>' +
    '<p class="lesson-lead">If the map is elimination, drag one writing onto the other and pick + or − so a letter cancels. Isolate, then seat that value into the other writing.</p>' +
    '<p>If the map is substitution, rearrange one writing to see how many x per y, seat that into the other, isolate what remains, then seat the pair and walk.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Elimination</strong><span>drag · +/−</span></div>' +
      '<div class="sym-card"><strong>Substitution</strong><span>rearrange · plug</span></div>' +
    '</div>';
}

function lesson2() {
  return '<h2>Treasure in the Dark</h2>' +
    '<p class="lesson-lead">Walk to the shaft once you hold the pair. Endless still budgets only the Manhattan steps; spend them and the chamber folds back.</p>' +
    '<p>Finish a six (Depths or Abyss) and the Treasure in the Dark opens — four shadow garments for character creation. Triple Crypt waits beyond, still in dusk.</p>';
}

function svgPt(x, y) {
  const pad = 18;
  const span = HI - LO;
  const X = pad + ((x - LO) / span) * (200 - 2 * pad);
  const Y = pad + ((HI - y) / span) * (200 - 2 * pad);
  return { X: X, Y: Y };
}

function parchmentSvg() {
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
  const me = svgPt(S.px, S.py);
  axes.push('<circle class="you" cx="' + me.X + '" cy="' + me.Y + '" r="5"/>');
  return '<svg class="parchment" viewBox="0 0 200 200" aria-label="Blank parchment">' +
    '<rect class="skin" x="0" y="0" width="200" height="200"/>' +
    axes.join('') + '</svg>';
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

function knownHtml() {
  const x = S.known.x != null ? G.uminus(S.known.x) : '?';
  const y = S.known.y != null ? G.uminus(S.known.y) : '?';
  return '<div class="known-row">Found · x = <b>' + x + '</b> · y = <b>' + y + '</b></div>';
}

function chipHtml(which, text, cls) {
  return '<button type="button" class="eq-chip ' + cls + '" data-eq="' + which + '">' +
    '<i class="swatch"></i>' + which + ' · ' + text + '</button>';
}

function eqLegend(pz) {
  return '<div class="eq-legend">' +
    '<span class="eq-g1"><i class="swatch"></i>' + pz.eq1 + '</span>' +
    '<span class="eq-g2"><i class="swatch"></i>' + pz.eq2 + '</span>' +
  '</div>';
}

function calcHtmlSub(pz) {
  return '<div class="calc-pane">' +
    '<div class="calc-lab">Substitution · rearrange how many x per y, then seat that into the other</div>' +
    '<div class="calc-eqs">' + eqLegend(pz) + '</div>' +
    '<div class="calc-btns">' +
      '<button class="btn btn-g1" data-action="rear" data-which="1" data-v="x">① for x</button>' +
      '<button class="btn btn-g1" data-action="rear" data-which="1" data-v="y">① for y</button>' +
      '<button class="btn btn-g2" data-action="rear" data-which="2" data-v="x">② for x</button>' +
      '<button class="btn btn-g2" data-action="rear" data-which="2" data-v="y">② for y</button>' +
    '</div>' +
    (S.calcNote ? '<p class="calc-note">' + S.calcNote + '</p>' : '<p class="calc-note dim">Rearrange one writing, seat it into the other, then seat x and y and walk.</p>') +
    '<div class="calc-seat">' +
      '<label>x <input id="caveX" inputmode="numeric" value="' + (S.calcX || '') + '"></label>' +
      '<label>y <input id="caveY" inputmode="numeric" value="' + (S.calcY || '') + '"></label>' +
      '<button class="btn btn-primary" data-action="check-pair">Check pair</button>' +
    '</div>' +
  '</div>';
}

function calcHtmlElim(pz) {
  const workLine = S.work
    ? '<div class="work-line">Working · ' + fmtW(S.work) + '</div>'
    : '<div class="work-line dim">Drag one writing onto the other, then pick + or −.</div>';
  const ops = ['mul', 'div'];
  const labs = { mul: '×', div: '÷' };
  const opBtns = ops.map(function (op) {
    const on = S.isoOp === op ? ' on' : '';
    return '<button class="btn iso-op' + on + '" data-action="iso-op" data-op="' + op + '">' + labs[op] + '</button>';
  }).join('');
  const nBtns = ISO_NS.map(function (n) {
    return '<button class="btn iso-n" data-action="iso-n" data-n="' + n + '">' + G.uminus(n) + '</button>';
  }).join('');
  const plug = '<div class="calc-btns">' +
    '<button class="btn btn-g1" data-action="plug" data-which="1"' + (S.known.x == null && S.known.y == null ? ' disabled' : '') + '>Seat into ①</button>' +
    '<button class="btn btn-g2" data-action="plug" data-which="2"' + (S.known.x == null && S.known.y == null ? ' disabled' : '') + '>Seat into ②</button>' +
    '<button class="btn btn-secondary" data-action="clear-slate">Clear the slate</button>' +
  '</div>';
  return '<div class="calc-pane">' +
    '<div class="calc-lab">Writings · drag one onto the other · + or − cancels a letter</div>' +
    '<div class="calc-eqs elim-eqs">' +
      chipHtml('①', pz.eq1, 'eq-g1') +
      chipHtml('②', pz.eq2, 'eq-g2') +
    '</div>' +
    (S.combined ? '<div class="work-line">① ' + (S.combined.sign === 1 ? '+' : '−') + ' ② → ' + fmtW(S.combined.eq) + '</div>' : '') +
    workLine +
    knownHtml() +
    '<div class="iso-row"><span class="iso-lab">Both faces</span>' + opBtns + '</div>' +
    '<div class="iso-row">' + nBtns +
      '<button class="btn btn-secondary" data-action="iso-flip">× (−1)</button>' +
    '</div>' +
    plug +
    (S.calcNote ? '<p class="calc-note">' + S.calcNote + '</p>' : '<p class="calc-note dim">Cancel a letter, isolate it, then seat that value into the other writing.</p>') +
  '</div>';
}

function calcHtml(pz) {
  return pz.method === 'sub' ? calcHtmlSub(pz) : calcHtmlElim(pz);
}

function modalHtml() {
  if (!S.modal) return '';
  const pz = puzzle();
  const srcTxt = S.modal.src === '①' ? pz.eq1 : pz.eq2;
  const dstTxt = S.modal.dst === '①' ? pz.eq1 : pz.eq2;
  const srcCls = S.modal.src === '①' ? 'eq-g1' : 'eq-g2';
  const dstCls = S.modal.dst === '①' ? 'eq-g1' : 'eq-g2';
  return '<div class="elim-modal" role="dialog" aria-label="Add or subtract">' +
    '<div class="elim-modal-card">' +
      '<p class="calc-lab">Dragged ' + S.modal.src + ' onto ' + S.modal.dst + '</p>' +
      '<p class="' + srcCls + '">' + S.modal.src + ' · ' + srcTxt + '</p>' +
      '<p class="' + dstCls + '">' + S.modal.dst + ' · ' + dstTxt + '</p>' +
      '<p>Add them, or subtract the one underneath?</p>' +
      '<div class="elim-ops">' +
        '<button class="btn btn-primary elim-sign" data-action="elim-op" data-sign="1">+</button>' +
        '<button class="btn btn-primary elim-sign" data-action="elim-op" data-sign="-1">−</button>' +
      '</div>' +
      '<button class="btn btn-secondary" data-action="elim-cancel">Not now</button>' +
    '</div></div>';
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

function visCaption(pz) {
  if (pz.method === 'sub') {
    return 'This map is substitution. Rearrange one writing, seat it into the other, then walk.';
  }
  return 'This map is elimination. Drag one writing onto the other, cancel a letter, then walk.';
}

function renderPlay() {
  const pz = puzzle();
  const title = TITLES[S.runKind] || 'Deepest Depths';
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
        '<div class="parchment-wrap"><div class="parch-lab">Parchment · empty · ' + (pz.method === 'sub' ? 'substitution' : 'elimination') + '</div>' + parchmentSvg() + '</div>' +
        '<div class="floor-wrap">' + floorHtml(pz) + padHtml() + '</div>' +
      '</div>' +
      calcHtml(pz) +
      fbHtml() +
    '</div>' +
    modalHtml();
}

function resetWorkspace() {
  S.work = null;
  S.known = { x: null, y: null };
  S.combined = null;
  S.modal = null;
  S.isoOp = null;
  S.calcNote = '';
  S.calcX = '';
  S.calcY = '';
}

function startPuzzle() {
  const pz = puzzle();
  S.px = pz.startX;
  S.py = pz.startY;
  S.facing = 1;
  S.clean = true;
  S.feedback = null;
  S.falling = false;
  resetWorkspace();
  const need = G.stepNeed(pz);
  S.stepCap = need;
  S.stepsLeft = isEndless() ? need : need;
}

function resetSituation() {
  const pz = puzzle();
  S.px = pz.startX;
  S.py = pz.startY;
  S.falling = false;
  resetWorkspace();
  S.stepsLeft = S.stepCap;
  S.feedback = { ok: false, msg: 'No steps left. The chamber folds. Same writings, same start.' };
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

function scheduleAdvance() {
  clearAdvance();
  S._advance = window.setTimeout(function () {
    S._advance = null;
    nextPuzzle();
  }, 850);
}

function tryMove(dx, dy) {
  if (S.falling || (S.feedback && S.feedback.ok) || S.modal) return;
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

function eqOf(which) {
  const pz = puzzle();
  return which === '①' ? e1(pz) : e2(pz);
}

function afterSolved() {
  const sol = S.work ? G.readSolved(S.work) : null;
  if (sol) S.known[sol.v] = sol.n;
  if (S.known.x != null && S.known.y != null) {
    S.calcNote = 'Both unknowns are seated. The crossing is ' + G.fmtPair({ x: S.known.x, y: S.known.y }) + '. Walk there.';
  }
}

function doCombine(sign) {
  if (!S.modal) return;
  const src = eqOf(S.modal.src);
  const dst = eqOf(S.modal.dst);
  const eq = G.combine(src, dst, sign);
  S.combined = { eq: eq, sign: sign, src: S.modal.src, dst: S.modal.dst };
  S.work = eq;
  S.modal = null;
  const gone = G.cancelled(eq);
  if (gone) {
    S.calcNote = 'The ' + gone + ' cancelled. Isolate what remains, then seat it into the other writing.';
    afterSolved();
  } else if (!eq.a && !eq.b) {
    S.calcNote = 'Both letters cancelled. Try the other sign.';
  } else {
    S.calcNote = 'Both unknowns remain. Try the other sign.';
  }
  render();
}

function doIsoN(n) {
  if (!S.work) {
    S.calcNote = 'Combine the writings first.';
    render();
    return;
  }
  if (!S.isoOp) {
    S.calcNote = 'Pick × or ÷, then a number. It lands on both faces.';
    render();
    return;
  }
  const next = G.applyIso(S.work, S.isoOp, n);
  if (!next) {
    S.calcNote = 'That does not divide both faces evenly.';
    render();
    return;
  }
  S.work = next;
  S.isoOp = null;
  afterSolved();
  if (S.known.x == null || S.known.y == null) S.calcNote = 'Both faces: now ' + fmtW(S.work) + '.';
  render();
}

function doFlip() {
  if (!S.work) {
    S.calcNote = 'Combine the writings first.';
    render();
    return;
  }
  S.work = G.applyIso(S.work, 'mul', -1);
  S.isoOp = null;
  afterSolved();
  if (S.known.x == null || S.known.y == null) S.calcNote = 'Flipped both faces: ' + fmtW(S.work) + '.';
  render();
}

function doPlug(which) {
  if (S.known.x == null && S.known.y == null) {
    S.calcNote = 'Isolate x or y first, then seat that value.';
    render();
    return;
  }
  const src = eqOf(which === '2' ? '②' : '①');
  S.work = G.substKnown(src, S.known);
  afterSolved();
  if (S.known.x == null || S.known.y == null) {
    S.calcNote = 'Seated into ' + (which === '2' ? '②' : '①') + ': ' + fmtW(S.work) + '. Isolate what remains.';
  }
  render();
}

function pullInputs() {
  const xEl = document.getElementById('caveX');
  const yEl = document.getElementById('caveY');
  if (xEl) S.calcX = xEl.value;
  if (yEl) S.calcY = yEl.value;
}

function doRearrange(which, v) {
  pullInputs();
  const pz = puzzle();
  const src = which === '2' ? [pz.d, pz.e, pz.f] : [pz.a, pz.b, pz.c];
  const dst = which === '2' ? [pz.a, pz.b, pz.c] : [pz.d, pz.e, pz.f];
  const line = G.rearrange(src[0], src[1], src[2], v);
  if (!line) {
    S.calcNote = 'That writing does not name ' + v + ' — the coefficient is 0.';
    render();
    return;
  }
  const plugged = G.plugEq(src[0], src[1], src[2], dst[0], dst[1], dst[2], v);
  S.calcNote = line + '. Seated into the other writing: ' + (plugged || 'that letter is missing there') + '. Isolate what remains, then the pair.';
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
    S._unlocks = (r && r.newUnlocks) || [];
    if (S._unlocks.indexOf('dark-hoard') >= 0) {
      const u = api.getUser() || {};
      const unlocks = (u.unlocks || []).slice();
      if (unlocks.indexOf('dark-hoard') < 0) unlocks.push('dark-hoard');
      api.setAuth(api.getToken(), Object.assign({}, u, { unlocks: unlocks }));
    }
    render();
  }).catch(function () { S._saved = 'error'; render(); });
}

function nextPuzzle() {
  if (isEndless()) {
    S.index += 1;
    while (S.deck.length <= S.index) {
      S.deck.push(G.nextDeep(S._rng, S.index, S.usedKeys, 'endless'));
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
    ? [G.nextDeep(S._rng, 0, S.usedKeys, 'endless')]
    : G.makeDeepDeck(kind, (Date.now() ^ (kind === 'hard' ? 91 : 17)) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  S._unlocks = [];
  S._final = null;
  startPuzzle();
  S.screen = 'play';
  render();
}

function hoardClothesHtml() {
  return '<div class="hoard-arms">' + HOARD_CLOTHES.map(function (id) {
    const opt = Avatar.getOption('torso', id);
    const cfg = Avatar.normalize({ head: avatarCfg.head, torso: id, weapon: avatarCfg.weapon });
    return '<div class="hoard-arm">' +
      Avatar.canvasHtml(cfg, { className: 'lg shadow-glow', scale: 4 }) +
      '<span>' + ((opt && opt.name) || id) + '</span></div>';
  }).join('') + '</div>';
}

function renderComplete() {
  const f = S._final || { score: 0, total: TOTAL, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  const keeper = 'Depths Keeper';
  const showClothes = !isEndless();
  let hoard;
  let scoreLine;
  let heading;
  if (isEndless()) {
    heading = 'Endless — you left the depths';
    scoreLine = '<p><strong>' + f.score + '</strong> true shaft' + (f.score === 1 ? '' : 's') + '</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true shafts. You keep this craft — ' + keeper + '.</p>'
      : '<p>Fifteen true shafts earn the ' + keeper + ' mark.</p>';
  } else {
    heading = (TITLES[S.runKind] || 'Deepest Depths') + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try shafts</p>';
    hoard = '<p>The Treasure in the Dark opens. Four shadow garments wait for character creation. Triple Crypt still sleeps beyond.</p>';
  }
  return '<div class="complete-card' + (showClothes ? ' hoard-card' : '') + '">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>🕳️ ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine + hoard +
    (showClothes ? hoardClothesHtml() : '') +
    save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Walk again</button></div></div>';
}

function bindDrag() {
  if (!isElim()) return;
  const board = document.getElementById('caveBoard');
  if (!board || S.modal) return;
  board.querySelectorAll('.eq-chip').forEach(function (chip) {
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

      function wellAt(x, y) {
        board.querySelectorAll('.eq-chip').forEach(function (h) { h.classList.remove('hot'); });
        ghost.style.visibility = 'hidden';
        const under = document.elementFromPoint(x, y);
        ghost.style.visibility = 'visible';
        if (!under) return null;
        const well = under.closest('.eq-chip');
        if (well && well !== chip) {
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
        board.querySelectorAll('.eq-chip').forEach(function (h) { h.classList.remove('hot'); });
        if (moved && hit && hit.dataset.eq && hit.dataset.eq !== chip.dataset.eq) {
          S.modal = { src: chip.dataset.eq, dst: hit.dataset.eq };
          S.feedback = null;
          render();
        }
      }
      chip.addEventListener('pointermove', move);
      chip.addEventListener('pointerup', up);
    });
  });
}

function render() {
  if (S.screen === 'play' && isSub()) pullInputs();
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
  if (S.screen === 'play') bindDrag();
}

document.addEventListener('click', function (e) {
  const svg = e.target.closest && e.target.closest('svg.parchment');
  if (svg && S.screen === 'play' && !S.modal && !e.target.closest('[data-action]')) {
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
  if (act === 'elim-op') { doCombine(Number(el.dataset.sign)); return; }
  if (act === 'elim-cancel') { S.modal = null; render(); return; }
  if (act === 'iso-op') { S.isoOp = el.dataset.op; render(); return; }
  if (act === 'iso-n') { doIsoN(Number(el.dataset.n)); return; }
  if (act === 'iso-flip') { doFlip(); return; }
  if (act === 'plug') { doPlug(el.dataset.which); return; }
  if (act === 'clear-slate') { resetWorkspace(); S.calcNote = 'Writings restored.'; render(); return; }
  if (act === 'rear') { doRearrange(el.dataset.which, el.dataset.v); return; }
  if (act === 'check-pair') { checkPair(); return; }
});

document.addEventListener('keydown', function (e) {
  if (S.screen !== 'play' || S.modal) return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const map = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const step = map[e.code];
  if (!step) return;
  e.preventDefault();
  tryMove(step[0], step[1]);
});

render();
