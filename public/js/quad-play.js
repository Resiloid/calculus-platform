'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/valley.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Valley' : '← Practice';
const _path = (window.location.pathname || '').toLowerCase();
const _levelId = _params.get('level') || (
  _path.indexOf('summit') >= 0 ? 'eq-summit'
    : _path.indexOf('vieta2') >= 0 ? 'eq-vieta-2'
      : _path.indexOf('vieta') >= 0 ? 'eq-vieta-1'
        : _path.indexOf('disc2') >= 0 ? 'eq-disc-2'
          : 'eq-disc-1'
);

const META = {
  'eq-vieta-1': {
    kind: 'vieta-1',
    icon: '∑',
    title: "Vieta's Pitfalls 1",
    story: 'Pitfalls',
    keeper: 'Pitfalls Keeper',
    menu: 'Every quadratic sign is ax² + bx + c = 0. Drag a, b, and c into Vieta’s two writings: the sum of roots is −b/a, the product is c/a. Endless keeps the pits moving: three false seats end the run.',
    lessonTitle: 'The two writings',
    completeOk: 'Both writings hold. The left fork thins toward Pitfalls 2.',
    completeMid: 'You leave the first pits. Some writings needed a second look.',
  },
  'eq-vieta-2': {
    kind: 'vieta-2',
    icon: '∑',
    title: "Vieta's Pitfalls 2",
    story: 'Deep pits',
    keeper: 'Pair Keeper',
    menu: 'Compute the two roots yourself. Seat x₁ and x₂. Values that cannot be roots go on the discard cairn. Sometimes there is no real pair — seat ∅ and throw the numbers away. Endless: three false seats end the run.',
    lessonTitle: 'Compute, then discard',
    completeOk: 'The pair is true. The left fork is walked.',
    completeMid: 'You leave the deep pits. Some pairs needed a second look.',
  },
  'eq-disc-1': {
    kind: 'disc-1',
    icon: 'Δ',
    title: 'Discrimmed Root Valley 1',
    story: 'Root Valley',
    keeper: 'Delta Keeper',
    menu: 'Drag a, b, and c into the discriminant and the quadratic root writing. D = b² − 4ac, and x = (−b ± √D) / (2a). Endless: three false seats end the run.',
    lessonTitle: 'D and the root writing',
    completeOk: 'D and the root writing hold. The right fork thins toward Valley 2.',
    completeMid: 'You leave the first valley. Some writings needed a second look.',
  },
  'eq-disc-2': {
    kind: 'disc-2',
    icon: 'Δ',
    title: 'Discrimmed Root Valley 2',
    story: 'Deep valley',
    keeper: 'Valley Keeper',
    menu: 'Compute D, then x₁ and x₂. Seat the true values. Discard numbers that cannot be roots. When D is negative, seat D and ∅. Endless: three false seats end the run.',
    lessonTitle: 'Compute D, then the roots',
    completeOk: 'The valley is true. The right fork is walked.',
    completeMid: 'You leave the deep valley. Some roots needed a second look.',
  },
  'eq-summit': {
    kind: 'summit',
    total: 4,
    icon: '🏔️',
    title: 'Summit of Knowledge',
    story: 'Summit',
    keeper: 'Summit Keeper',
    menu: 'Four signs mix the two forks. Seat a, b, and c into Vieta and D; compute sum, product, and D; find the roots; and when D is negative, seat ∅ while Vieta’s sum and product still sit. Completing the summit opens the mistwalker’s hoard. Endless: three false seats end the run.',
    lessonTitle: 'Both crafts, one ridge',
    completeOk: 'The summit is true. The mistwalker’s hoard opens — four fog-glow arms for your character.',
    completeMid: 'You leave the summit. The hoard still opens, even if some signs needed a second look.',
  },
};

const M = META[_levelId] || META['eq-vieta-1'];
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = QuadGen;
const TOTAL = M.total || 6;
const LIVES = 3;
const ENDLESS_MARK = 15;
const HOARD_ARMS = ['mist-sword', 'mist-staff', 'mist-bow', 'mist-axe'];

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  deck: [],
  index: 0,
  used: [],
  seats: {},
  discard: [],
  selected: null,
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
  _unlocks: [],
  _final: null,
};

function puzzle() { return S.deck[S.index]; }
function isEndless() { return S.runKind === 'endless'; }
function livesLeft() { return Math.max(0, LIVES - S.misses); }
function isCalc(pz) {
  pz = pz || puzzle();
  if (M.kind === 'summit') return !!(pz && pz.layout !== 'both-formulas');
  return M.kind === 'vieta-2' || M.kind === 'disc-2';
}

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
    '<div><h1>' + M.icon + ' ' + M.title + '</h1><p>' + M.menu + '</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The mist road</h3><p>' + M.lessonTitle + '. Why the writings hold, and how a false seat leaves you circling.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">' + M.icon + '</div><h3>' + M.story + '</h3><p>' + TOTAL + ' signs. Seat the true pieces. First-try seats score.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>Keep seating. Score is true signs. Three misses and the path is lost. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function lesson0() {
  if (M.kind === 'summit') {
    return '<h2>Both forks, one ridge</h2>' +
      '<div class="wander-row">' + wandererHtml() +
      Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
      '</div>' +
      '<p class="lesson-lead">The left pits taught Vieta. The right valley taught D and the root writing. Here the two crafts sit on the same four signs.</p>' +
      '<p>Every sign is still <b>ax² + bx + c = 0</b>. Some writings want a, b, and c dropped in. Others want you to compute the sum, the product, D, and the roots — and to throw away what cannot sit.</p>';
  }
  return '<h2>A fork in the fog</h2>' +
    '<div class="wander-row">' + wandererHtml() +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '</div>' +
    '<p class="lesson-lead">Past the ridge the trail splits. Both forks must be walked. The left pits teach Vieta. The right valley teaches the discriminant and the root writing.</p>' +
    '<p>Every sign here is a quadratic, written <b>ax² + bx + c = 0</b>. a, b, and c are the three parts you will move — or compute from.</p>';
}

function lesson1() {
  if (M.kind === 'vieta-1') {
    return '<h2>Vieta’s two writings</h2>' +
      '<p class="lesson-lead">If x₁ and x₂ are the roots of ax² + bx + c = 0, then:</p>' +
      '<div class="sym-grid">' +
        '<div class="sym-card"><strong>x₁ + x₂ = −b / a</strong><span>The sum of the roots is the opposite of b, over a.</span></div>' +
        '<div class="sym-card"><strong>x₁ · x₂ = c / a</strong><span>The product of the roots is c over a.</span></div>' +
      '</div>' +
      '<p>Read a, b, and c from the sign. Drag each part into the pit that asks for it. The minus in −b is already written — seat b itself.</p>';
  }
  if (M.kind === 'disc-1') {
    return '<h2>D and the root writing</h2>' +
      '<p class="lesson-lead">The discriminant decides the roots. Then the quadratic formula names them:</p>' +
      '<div class="sym-grid">' +
        '<div class="sym-card"><strong>D = b² − 4ac</strong><span>Square b, then subtract four copies of a times c.</span></div>' +
        '<div class="sym-card"><strong>x = (−b ± √D) / (2a)</strong><span>The two roots sit on either side of the ±.</span></div>' +
      '</div>' +
      '<p>Drag a, b, and c from the sign into those writings. The minus in −b is already written — seat b itself.</p>';
  }
  if (M.kind === 'vieta-2') {
    return '<h2>Compute the pair</h2>' +
      '<p class="lesson-lead">No more filling the writings for you. From ax² + bx + c = 0, find x₁ and x₂ (the numbers that make the sign true).</p>' +
      '<div class="sym-grid">' +
        '<div class="sym-card"><strong>Seat the true pair</strong><span>x₁ and x₂ may swap places. A double root fills both wells with the same number.</span></div>' +
        '<div class="sym-card"><strong>Discard the rest</strong><span>Sums, products, sign flips, leftover a or b — if it is not a root, throw it on the cairn.</span></div>' +
      '</div>' +
      '<p>Sometimes D is negative and no real pair exists. Seat <b>∅</b> and discard every number.</p>';
  }
  if (M.kind === 'summit') {
    return '<h2>Mix and match</h2>' +
      '<p class="lesson-lead">Each of the four signs uses both crafts. The layout changes from sign to sign.</p>' +
      '<div class="sym-grid">' +
        '<div class="sym-card"><strong>Vieta</strong><span>x₁ + x₂ = −b/a and x₁ · x₂ = c/a. Sometimes you seat a, b, c. Sometimes you compute the sum and the product.</span></div>' +
        '<div class="sym-card"><strong>Discriminant</strong><span>D = b² − 4ac. Seat D, or fill the writing. When D is negative, seat ∅ — Vieta’s sum and product still hold.</span></div>' +
      '</div>' +
      '<p>Throw decoys on the cairn. A false seat on Endless costs a life.</p>';
  }
  return '<h2>Compute D, then the roots</h2>' +
    '<p class="lesson-lead">First D = b² − 4ac. Then x = (−b ± √D) / (2a). Seat D, x₁, and x₂.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>D &gt; 0</strong><span>Two distinct real roots. Seat both. Discard decoys.</span></div>' +
      '<div class="sym-card"><strong>D = 0</strong><span>A double root. The same x sits in both wells.</span></div>' +
      '<div class="sym-card"><strong>D &lt; 0</strong><span>No real x. Seat the negative D and ∅. Discard every number that pretends to be a root.</span></div>' +
    '</div>';
}

function lesson2() {
  const next = M.kind === 'vieta-1'
    ? 'Pitfalls 2 waits after this stop: you will compute the pair yourself.'
    : M.kind === 'disc-1'
      ? 'Valley 2 waits after this stop: you will compute D and the roots yourself.'
      : M.kind === 'summit'
        ? 'Walk all four signs and the mistwalker’s hoard opens: four fog-glow weapons for character creation.'
        : 'The other fork is a separate walk — both must be explored.';
  return '<h2>' + M.story + (M.kind === 'summit' ? ' — then the hoard' : ', not the hoard') + '</h2>' +
    '<p class="lesson-lead">' + TOTAL + ' signs on this stop. Each true seating thins the fog. ' + next + '</p>' +
    '<p>Endless never stops the signs: your score is how many you seat, and three false seats end the run. Fifteen true seats earn a keeper mark for this craft.</p>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Walk this fork' : 'Got it') : 'Next') +
      '</button></div></div>';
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
      '<div class="endless-count">True signs · <b>' + S.score + '</b></div>' +
      '<div class="treasure-mark' + (S.score >= ENDLESS_MARK ? ' lit' : '') + '" title="15 true signs">✨</div>' +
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

function chipById(id) {
  const pz = puzzle();
  return pz.chips.find(function (c) { return c.id === id; }) || null;
}

function occupiedIds() {
  const ids = {};
  Object.keys(S.seats).forEach(function (k) {
    if (S.seats[k]) ids[S.seats[k]] = 1;
  });
  S.discard.forEach(function (id) { ids[id] = 1; });
  return ids;
}

function wellHtml(id, fallback) {
  const chipId = S.seats[id];
  const chip = chipId ? chipById(chipId) : null;
  const sel = S.selected ? ' want' : '';
  return '<span class="well' + (chip ? ' filled' : sel) + '" data-well="' + id + '">' +
    (chip ? chip.label : (fallback || '□')) + '</span>';
}

function formulaHtml(pz) {
  const layout = pz.layout || M.kind;
  if (layout === 'vieta-1' || layout === 'both-formulas') {
    let body = '<div class="formula">x<sub>1</sub> + x<sub>2</sub> = −' + wellHtml('sum-b') + ' / ' + wellHtml('sum-a') + '</div>' +
      '<div class="formula">x<sub>1</sub> · x<sub>2</sub> = ' + wellHtml('prod-c') + ' / ' + wellHtml('prod-a') + '</div>';
    if (layout === 'both-formulas') {
      body += '<div class="formula">D = ' + wellHtml('d-b') + '<sup>2</sup> − 4' + wellHtml('d-a') + wellHtml('d-c') + '</div>';
    }
    return '<div class="formula-card">' + body + '</div>';
  }
  if (layout === 'disc-1') {
    return '<div class="formula-card">' +
      '<div class="formula">D = ' + wellHtml('d-b') + '<sup>2</sup> − 4' + wellHtml('d-a') + wellHtml('d-c') + '</div>' +
      '<div class="formula">x = ( −' + wellHtml('x-b') + ' ± √D ) / ( 2' + wellHtml('x-a') + ' )</div>' +
      '</div>';
  }
  if (layout === 'vieta-d') {
    return '<div class="formula-card">' +
      '<div class="formula">x<sub>1</sub> + x<sub>2</sub> = ' + wellHtml('sum') + '</div>' +
      '<div class="formula">x<sub>1</sub> · x<sub>2</sub> = ' + wellHtml('prod') + '</div>' +
      '<div class="formula">D = ' + wellHtml('D') + '</div>' +
      '</div>';
  }
  if (layout === 'none-vieta') {
    return '<div class="formula-card">' +
      '<div class="formula">D = ' + wellHtml('D') + '</div>' +
      '<div class="formula">x<sub>1</sub>, x<sub>2</sub> = ' + wellHtml('pair', '∅') + '</div>' +
      '<div class="formula">x<sub>1</sub> + x<sub>2</sub> = ' + wellHtml('sum') + '</div>' +
      '<div class="formula">x<sub>1</sub> · x<sub>2</sub> = ' + wellHtml('prod') + '</div>' +
      '</div>';
  }
  let body = '';
  if (layout === 'disc-2' || layout === 'roots-d') {
    body += '<div class="formula">D = ' + wellHtml('D') + '</div>';
  }
  if (pz.needNone) {
    body += '<div class="formula">x<sub>1</sub>, x<sub>2</sub> = ' + wellHtml('pair', '∅') + '</div>';
  } else {
    body += '<div class="formula">x<sub>1</sub> = ' + wellHtml('x1') +
      '<span class="formula-gap"></span>x<sub>2</sub> = ' + wellHtml('x2') + '</div>';
  }
  return '<div class="formula-card">' + body + '</div>';
}

function discardHtml(pz) {
  if (!pz.mustDiscard) return '';
  const chips = S.discard.map(function (id) {
    const ch = chipById(id);
    return '<span class="discarded">' + (ch ? ch.label : '?') + '</span>';
  }).join('');
  return '<div class="discard-cairn' + (S.selected ? ' want' : '') + '" data-well="discard">' +
    '<div class="cairn-lab">Discard</div>' +
    '<div class="cairn-hold">' + (chips || '<span class="cairn-hint">non-roots, fakes, anything that cannot sit</span>') + '</div>' +
    '</div>';
}

function trayHtml(pz) {
  if (S.feedback && S.feedback.ok) return '';
  const used = occupiedIds();
  const chips = pz.chips.filter(function (c) { return !used[c.id]; }).map(function (c) {
    const sel = S.selected === c.id ? ' selected' : '';
    return '<button class="shard' + sel + '" data-chip="' + c.id + '">' + c.label + '</button>';
  }).join('');
  return '<div class="tray" id="quadTray">' + chips + '</div>';
}

function renderPlay() {
  const pz = puzzle();
  const title = isEndless() ? 'Endless' : M.story;
  const canWalk = S.feedback && S.feedback.ok;
  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' true · ' + livesLeft() + ' ' + (livesLeft() === 1 ? 'life' : 'lives') + ' left</span>'
      : '<span>Sign ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );
  return extra +
    '<div class="quad-board" id="quadBoard">' +
      trailHtml() +
      '<div class="pawn-slot">' + Avatar.canvasHtml(avatarCfg, { className: 'sm', scale: 2 }) + '</div>' +
      '<div class="prompt"><b>' + title + '.</b> ' + pz.flavor + '</div>' +
      '<div class="signpost"><div class="eq">' + G.fmtEq(pz.q) + '</div>' +
        '<div class="eq-sub">ax² + bx + c = 0</div></div>' +
      formulaHtml(pz) +
      discardHtml(pz) +
      trayHtml(pz) +
      fbHtml() +
      '<div class="play-actions">' +
        (canWalk && !isEndless()
          ? '<button class="btn btn-primary" data-action="next">' + (S.index >= TOTAL - 1 ? 'The fog thins' : 'Walk on') + '</button>'
          : '') +
      '</div>' +
    '</div>';
}

function startPuzzle() {
  S.seats = {};
  S.discard = [];
  S.selected = null;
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
  }, 800);
}

function remainingRootKeys(pz, skipSlot) {
  const wants = pz.slots.filter(function (s) { return s.need === 'root'; }).map(function (s) { return s.key; });
  pz.slots.forEach(function (s) {
    if (s.need !== 'root' || s.id === skipSlot) return;
    const ch = chipById(S.seats[s.id]);
    if (!ch) return;
    const i = wants.indexOf(ch.key);
    if (i >= 0) wants.splice(i, 1);
  });
  return wants;
}

function chipFitsSlot(chip, slot) {
  if (!chip || !slot || chip.role === 'fake') return false;
  if (slot.need === 'root') return remainingRootKeys(puzzle(), slot.id).indexOf(chip.key) >= 0;
  return chip.key === slot.key;
}

function fakesLeft(pz) {
  const used = occupiedIds();
  return pz.chips.filter(function (c) {
    return c.role === 'fake' && !used[c.id];
  });
}

function allSlotsFilled(pz) {
  return pz.slots.every(function (s) { return S.seats[s.id]; });
}

function seatsCorrect(pz) {
  return pz.slots.every(function (s) {
    const ch = chipById(S.seats[s.id]);
    return chipFitsSlot(ch, s);
  });
}

function puzzleComplete(pz) {
  if (!allSlotsFilled(pz) || !seatsCorrect(pz)) return false;
  if (pz.mustDiscard && fakesLeft(pz).length) return false;
  return true;
}

function finishIfDone(pz) {
  if (!puzzleComplete(pz)) return;
  const msg = pz.needNone
    ? (M.kind === 'summit'
      ? 'No real pair. ∅ seats. Vieta’s sum and product still hold.'
      : 'No real pair. ∅ seats. The false numbers stay on the cairn.')
    : (pz.mustDiscard
      ? 'The true values seat. The rest is discarded.'
      : 'The writings hold. a, b, and c sit where they belong.');
  markOk(msg);
  if (isEndless()) scheduleAdvance();
}

function trySeat(chipId, wellId) {
  const pz = puzzle();
  if (!pz || (S.feedback && S.feedback.ok)) return;
  if (isEndless() && S.feedback && S.feedback.ok === false) return;
  const chip = chipById(chipId);
  if (!chip) return;
  const used = occupiedIds();
  if (used[chipId]) return;

  function fail(msg) {
    S.selected = null;
    if (isEndless()) {
      markMiss(msg);
      scheduleAdvance(livesLeft() <= 0);
    } else {
      markMiss(msg);
    }
    render();
  }

  if (wellId === 'discard') {
    if (!pz.mustDiscard) return;
    if (chip.role === 'fake') {
      S.discard.push(chipId);
      S.selected = null;
      S.feedback = null;
      finishIfDone(pz);
      render();
      return;
    }
    fail('That piece is needed. It is not discard.');
    return;
  }

  const slot = pz.slots.find(function (s) { return s.id === wellId; });
  if (!slot) return;
  if (S.seats[slot.id]) return;

  if (chipFitsSlot(chip, slot)) {
    S.seats[slot.id] = chipId;
    S.selected = null;
    S.feedback = null;
    finishIfDone(pz);
    render();
    return;
  }
  fail(pz.mustDiscard
    ? 'That value cannot sit there. Compute again, or discard it if it is not viable.'
    : 'That part does not belong in this pit. Read a, b, and c from the sign.');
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
    S._unlocks = (r && r.newUnlocks) || [];
    if (S._unlocks.indexOf('mist-hoard') >= 0) {
      const u = api.getUser() || {};
      const unlocks = (u.unlocks || []).slice();
      if (unlocks.indexOf('mist-hoard') < 0) unlocks.push('mist-hoard');
      api.setAuth(api.getToken(), Object.assign({}, u, { unlocks: unlocks }));
    }
    render();
  }).catch(function () { S._saved = 'error'; render(); });
}

function nextPuzzle() {
  if (isEndless()) {
    S.index += 1;
    while (S.deck.length <= S.index) {
      S.deck.push(G.nextEndless(M.kind, S._rng, S.score, S.used));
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
  S._rng = G.rngFrom((Date.now() ^ (kind === 'endless' ? 53 : 17)) & 0xfffffff);
  S.used = [];
  S.deck = kind === 'endless'
    ? [G.nextEndless(M.kind, S._rng, 0, S.used)]
    : G.makeDeck(M.kind, (Date.now() ^ 17) & 0xfffffff);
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

function hoardArmsHtml() {
  return '<div class="hoard-arms">' + HOARD_ARMS.map(function (id) {
    const opt = Avatar.getOption('weapon', id);
    const cfg = Avatar.normalize({ head: avatarCfg.head, torso: avatarCfg.torso, weapon: id });
    return '<div class="hoard-arm">' +
      Avatar.canvasHtml(cfg, { className: 'lg mist-glow', scale: 4 }) +
      '<span>' + ((opt && opt.name) || id) + '</span></div>';
  }).join('') + '</div>';
}

function renderComplete() {
  const f = S._final || { score: 0, total: TOTAL, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  let hoard;
  let scoreLine;
  let heading;
  const showArms = !isEndless() && M.kind === 'summit';
  if (isEndless()) {
    heading = 'Endless — the path is lost';
    scoreLine = '<p><strong>' + f.score + '</strong> true sign' + (f.score === 1 ? '' : 's') + ' before the fog closed</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true seats. You keep this craft — ' + M.keeper + '.</p>'
      : '<p>Fifteen true seats earn the ' + M.keeper + ' mark for this equation type.</p>';
  } else {
    heading = M.story + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try signs</p>';
    hoard = f.score === TOTAL ? '<p>' + M.completeOk + '</p>' : '<p>' + M.completeMid + '</p>';
  }
  return '<div class="complete-card' + (showArms ? ' hoard-card' : '') + '">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>' + M.icon + ' ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine +
    hoard +
    (showArms ? hoardArmsHtml() : '') +
    save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Walk again</button></div></div>';
}

function bindDrag() {
  const tray = document.getElementById('quadTray');
  const board = document.getElementById('quadBoard');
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

      function wellAt(x, y) {
        board.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
        ghost.style.visibility = 'hidden';
        const under = document.elementFromPoint(x, y);
        ghost.style.visibility = 'visible';
        if (!under) return null;
        const well = under.closest('[data-well]');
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
        const id = chip.dataset.chip;
        if (hit) trySeat(id, hit.dataset.well);
        else if (!moved) {
          S.selected = S.selected === id ? null : id;
          render();
        }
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
  const well = e.target.closest('[data-well]');
  if (well && S.screen === 'play' && S.selected) {
    trySeat(S.selected, well.dataset.well);
    return;
  }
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
