'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/tower.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Tower' : '← Practice';
const _levelId  = _params.get('level') || 'fn-notation';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = FnGen;
const TOTAL = 6;
const LIVES = 3;
const ENDLESS_MARK = 15;

const META = {
  'fn-notation': {
    icon: '↦', title: 'Naming the Arrow', story: 'Naming', hard: 'True names', keeper: 'Notation Keeper',
    menu: 'A function is a named rule. Seat the writing f(x) = … that matches the Mapwright’s instruction — not a bare pile, and not “f = …”.',
    lesson: ['The named rule', 'f(x) is the writing', 'Seat the name'],
    lead: 'The tower keeps correspondences. Each mapping has a name and a rule. Function notation is that name: f(x) = the out-arrow in terms of x.',
    p1: '“Multiply by 2, then add 1” becomes f(x) = 2x + 1. The writing 2x + 1 = y is an equation. f = 2x + 1 drops the in-arrow. Seat only the function writing.',
    p2: 'Six chips. One is the true name. Endless: three false seats end the climb.',
  },
  'fn-eval': {
    icon: '🔌', title: 'The Plug', story: 'The Plug', hard: 'Deep plug', keeper: 'Plug Keeper',
    menu: 'Given f and an in-arrow a, seat f(a). Substitute x with a and simplify.',
    lesson: ['Plug the in-arrow', 'f(a) is a number', 'Seat the out-arrow'],
    lead: 'Evaluating a function means seating a number into the rule. If f(x) = 2x + 1, then f(3) = 7.',
    p1: 'Replace every x with the in-arrow, then compute. The graph’s height at that x is the same number.',
    p2: 'Six numbers. One is f(a). Three misses end Endless.',
  },
  'fn-domain': {
    icon: '📥', title: 'Allowed In', story: 'Allowed In', hard: 'Narrow gates', keeper: 'Domain Keeper',
    menu: 'The domain is the set of in-arrows the rule will take. Roots and bars refuse some x. Seat the domain.',
    lesson: ['What may enter', 'Bars and roots', 'Seat the domain'],
    lead: 'The domain is every in-arrow the mapping accepts. A linear rule takes all of ℝ. A bar refuses a zero nest. A principal root refuses a negative nest.',
    p1: '1/(x − 2) needs x ≠ 2. √(x − 3) needs x ≥ 3. Seat that restriction, not the range.',
    p2: 'Six writings. One is the domain.',
  },
  'fn-codomain': {
    icon: '📤', title: 'Declared Out', story: 'Declared Out', hard: 'Wide landings', keeper: 'Codomain Keeper',
    menu: 'In f: A → B, B is declared — the codomain. It may be larger than the image. Seat B.',
    lesson: ['A to B', 'Declared, not hit', 'Seat B'],
    lead: 'The writing f: A → B names two sets. A is the domain. B is the codomain: where out-arrows are allowed to land, whether or not every member of B is actually hit.',
    p1: 'If f: {1,2,3} → {0,1,2,3,4} and f(x) = x + 1, the image is {2,3,4}. The codomain is still {0,1,2,3,4}.',
    p2: 'Seat the declared B, not the image.',
  },
  'fn-range': {
    icon: '🎯', title: 'What Lands', story: 'What Lands', hard: 'True image', keeper: 'Range Keeper',
    menu: 'The range (image) is the set of out-arrows that actually land. Seat that set, not the declared B.',
    lesson: ['What actually lands', 'Image versus B', 'Seat the range'],
    lead: 'The range is the image: { f(x) : x in the domain }. It sits inside the codomain, and may be smaller.',
    p1: 'f(x) = x² on {−2,−1,0,1,2} has image {0,1,4}, even if B was named larger.',
    p2: 'Seat the image.',
  },
  'fn-linear': {
    icon: '📏', title: 'Straight Arrows', story: 'Straight Arrows', hard: 'Steep lines', keeper: 'Line Keeper',
    menu: 'A linear function is f(x) = mx + k. Seat the slope m, or f(0), the intercept.',
    lesson: ['mx + k', 'Slope and intercept', 'Seat m or f(0)'],
    lead: 'Linear mappings draw as lines. m is how much the out-arrow rises per one step of x. f(0) is where the line meets the out-axis.',
    p1: 'f(x) = 3x − 2 has slope 3 and intercept −2. Constant maps (m = 0) are still linear.',
    p2: 'Six numbers. One is asked.',
  },
  'fn-quad': {
    icon: '🌙', title: 'Bent Arrows', story: 'Bent Arrows', hard: 'Deep bowls', keeper: 'Bowl Keeper',
    menu: 'A quadratic is f(x) = ax² + bx + c. Seat whether the bowl opens up or down, or the vertex in-arrow −b/(2a).',
    lesson: ['ax² + bx + c', 'The bowl and the vertex', 'Seat the fact'],
    lead: 'Quadratic mappings draw as parabolas. The sign of a opens the bowl up or down. The vertex sits at x = −b / (2a).',
    p1: 'a > 0 opens up. a < 0 opens down. That axis is the in-arrow of the vertex.',
    p2: 'Six chips. One matches this quadratic.',
  },
  'fn-graph': {
    icon: '📈', title: 'The Drawn Map', story: 'The Drawn Map', hard: 'Sparse lattice', keeper: 'Graph Keeper',
    menu: 'The parchment is y = f(x). Seat a lattice point that lies on the graph.',
    lesson: ['Height is f(x)', 'Points on the drawing', 'Seat a true pair'],
    lead: 'The graph of f is the set of points (x, f(x)). A pair is on the drawing only when the height equals the rule.',
    p1: 'For f(x) = 2x − 1, (3, 5) is on the line because 2·3 − 1 = 5. (3, 4) is not.',
    p2: 'Six lattice pairs. One lies on the graph.',
  },
  'fn-transform': {
    icon: '↔️', title: 'Shift and Stretch', story: 'Shift and Stretch', hard: 'Cross shifts', keeper: 'Shift Keeper',
    menu: 'f(x − h) + k slides the graph: right by h when h is positive, up by k when k is positive. Seat the shift.',
    lesson: ['Inside then outside', 'Right with (x − h)', 'Seat the slide'],
    lead: 'Transformations move a known graph. Replacing x with (x − h) slides horizontally with h. Adding k slides vertically.',
    p1: '(x − 2)² + 3 is the square shifted right 2 and up 3. (x + 2) is left 2. Do not swap the numbers onto the other axis.',
    p2: 'Six shift writings. One is true.',
  },
  'fn-intersect': {
    icon: '✖️', title: 'Where They Meet', story: 'Where They Meet', hard: 'Steep crossings', keeper: 'Crossing Keeper',
    menu: 'Two mappings meet where f(x) = g(x). Seat that in-arrow x.',
    lesson: ['Shared out-arrow', 'Set f equal to g', 'Seat x'],
    lead: 'An intersection of graphs is a pair that lies on both. That happens at the x where the two rules agree.',
    p1: 'f(x) = x and g(x) = 4 − x meet when x = 4 − x, so x = 2. The height there is 2.',
    p2: 'Six numbers. One is the crossing x.',
  },
  'fn-inverse': {
    icon: '↩️', title: 'The Return Arrow', story: 'The Return Arrow', hard: 'Steep undoing', keeper: 'Inverse Keeper',
    menu: 'The inverse undoes f. Swap the names, isolate the new x, seat f⁻¹(x).',
    lesson: ['Undo the rule', 'Swap, then isolate', 'Seat f⁻¹(x)'],
    lead: 'If f sends a to b, f⁻¹ sends b back to a. For a linear rule, swap x and y in y = mx + k and isolate the new y.',
    p1: 'f(x) = 2x + 1. Set x = 2y + 1, then y = (x − 1)/2. That is f⁻¹(x).',
    p2: 'Six inverse writings. One undoes f. Completing the tower walks every function leaf.',
  },
};

const M = META[_levelId] || META['fn-notation'];

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  deck: [],
  index: 0,
  usedKeys: [],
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

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>' + M.icon + ' ' + M.title + '</h1>' +
    '<p>' + M.menu + '</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>' + M.lesson[0] + '</h3><p>' + M.lead + '</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">' + M.icon + '</div><h3>' + M.story + '</h3><p>Six mappings. Seat the true chip.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🌑</div><h3>' + M.hard + '</h3><p>Six denser mappings.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>True seats score. Three misses end the climb. 15 earns ' + M.keeper + '.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Enter the floor' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<h2>' + M.lesson[0] + '</h2>' +
    '<div class="wander-row">' + Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) + '</div>' +
    '<p class="lesson-lead">' + M.lead + '</p>';
}

function lesson1() {
  return '<h2>' + M.lesson[1] + '</h2><p class="lesson-lead">' + M.p1 + '</p>';
}

function lesson2() {
  return '<h2>' + M.lesson[2] + '</h2><p class="lesson-lead">' + M.p2 + '</p>';
}

function svgPt(x, y) {
  const lo = -4, hi = 4, pad = 16;
  return {
    X: pad + ((x - lo) / (hi - lo)) * (200 - 2 * pad),
    Y: pad + ((hi - y) / (hi - lo)) * (200 - 2 * pad),
  };
}

function clipLine(m, b) {
  const pts = [];
  const yL = m * (-4) + b;
  const yR = m * 4 + b;
  pts.push({ x: -4, y: yL });
  pts.push({ x: 4, y: yR });
  return pts;
}

function graphHtml(g) {
  if (!g) return '';
  const axes = [];
  const o = svgPt(0, 0);
  axes.push('<line x1="' + svgPt(-4, 0).X + '" y1="' + o.Y + '" x2="' + svgPt(4, 0).X + '" y2="' + o.Y + '" class="axis"/>');
  axes.push('<line x1="' + o.X + '" y1="' + svgPt(0, 4).Y + '" x2="' + o.X + '" y2="' + svgPt(0, -4).Y + '" class="axis"/>');
  let curves = '';
  function poly(pts, cls) {
    const d = pts.map(function (p) {
      const q = svgPt(p.x, p.y);
      return q.X + ',' + q.Y;
    }).join(' ');
    return '<polyline class="' + cls + '" points="' + d + '"/>';
  }
  if (g.type === 'line' || g.type === 'two') {
    curves += poly(clipLine(g.m != null ? g.m : g.m1, g.b != null ? g.b : g.b1), 'fn-g1');
    if (g.type === 'two') curves += poly(clipLine(g.m2, g.b2), 'fn-g2');
  }
  if (g.type === 'quad') {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -4 + i * 8 / 24;
      pts.push({ x: x, y: g.a * x * x + g.b * x + g.c });
    }
    curves += poly(pts, 'fn-g1');
  }
  if (g.markX != null) {
    const m = svgPt(g.markX, g.markY);
    curves += '<circle class="fn-mark" cx="' + m.X + '" cy="' + m.Y + '" r="4"/>';
  }
  return '<svg class="fn-graph" viewBox="0 0 200 200" aria-label="Graph">' +
    '<rect class="skin" x="0" y="0" width="200" height="200"/>' +
    axes.join('') + curves + '</svg>';
}

function trailHtml() {
  if (isEndless()) {
    const lives = [];
    for (let i = 0; i < LIVES; i++) {
      lives.push('<div class="waystone ' + (i < livesLeft() ? 'now' : 'lost') + '"><div class="ws-gem"></div></div>');
    }
    return '<div class="trail-row endless">' +
      '<div class="lives-row">' + lives.join('') + '</div>' +
      '<div class="endless-count">True · <b>' + S.score + '</b></div></div>';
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

function placeHtml(pz, placedOk) {
  const shown = S.placed
    ? ((pz.choices.filter(function (c) { return c.id === S.placed; })[0] || {}).label || S.placed)
    : '?';
  const shards = pz.choices.map(function (c) {
    return '<button class="shard" data-action="pick" data-id="' + c.id + '">' + c.label + '</button>';
  }).join('');
  return '<div class="signpost"><div class="eq">' + (pz.writing || M.title) + '</div></div>' +
    (pz.graph ? '<div class="fn-graph-wrap">' + graphHtml(pz.graph) + '</div>' : '') +
    '<div class="socket-row">' +
      '<span class="socket-lab">' + pz.socketLab + ' =</span>' +
      '<div class="socket' + (placedOk ? ' filled' : '') + '">' + shown + '</div>' +
    '</div>' +
    (placedOk ? '' : '<div class="tray six" id="fnTray">' + shards + '</div>');
}

function renderPlay() {
  const pz = puzzle();
  const placedOk = !!(S.feedback && S.feedback.ok);
  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' true · ' + livesLeft() + ' ' + (livesLeft() === 1 ? 'life' : 'lives') + ' left</span>'
      : '<span>Map ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );
  return extra +
    '<div class="mist-board fn-board" id="fnBoard">' +
      trailHtml() +
      '<div class="pawn-slot">' + Avatar.canvasHtml(avatarCfg, { className: 'sm', scale: 2 }) + '</div>' +
      '<div class="prompt"><b>' + M.title + '.</b> ' + pz.prompt + '</div>' +
      placeHtml(pz, placedOk) +
      fbHtml() +
      '<div class="play-actions">' +
        (placedOk && !isEndless()
          ? '<button class="btn btn-primary" data-action="next">' + (S.index >= TOTAL - 1 ? 'The floor opens' : 'Climb on') + '</button>'
          : '') +
      '</div>' +
    '</div>';
}

function startPuzzle() {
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

function offerPlace(id) {
  const pz = puzzle();
  if (!pz || (S.feedback && S.feedback.ok)) return;
  if (isEndless() && S.feedback && S.feedback.ok === false) return;
  S.placed = id;
  if (id === pz.answer) {
    markOk(pz.okMsg);
    if (isEndless()) scheduleAdvance();
  } else if (isEndless()) {
    markMiss(pz.badMsg);
    scheduleAdvance(livesLeft() <= 0);
  } else {
    markMiss(pz.badMsg);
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
    game_id: 'tower',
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
      S.deck.push(G.nextEndless(_levelId, S._rng, S.usedKeys));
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
  S.usedKeys = [];
  S.deck = kind === 'endless'
    ? [G.nextEndless(_levelId, S._rng, S.usedKeys)]
    : G.makeDeck(_levelId, kind, (Date.now() ^ (kind === 'hard' ? 91 : 17)) & 0xfffffff);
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

function starsHtml(n) {
  return '⭐'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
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
    heading = 'Endless — the arrows closed';
    scoreLine = '<p><strong>' + f.score + '</strong> true mapping' + (f.score === 1 ? '' : 's') + '</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true seats. You keep this craft — ' + M.keeper + '.</p>'
      : '<p>Fifteen true seats earn the ' + M.keeper + ' mark.</p>';
  } else {
    heading = M.story + ' complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try mappings</p>';
    hoard = f.score === TOTAL
      ? '<p>This floor of the Mapwright’s Tower holds.</p>'
      : '<p>You leave the floor. Some arrows needed a second look.</p>';
  }
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>' + M.icon + ' ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine + hoard + save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Climb again</button></div></div>';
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
  if (act === 'next') { nextPuzzle(); return; }
  if (act === 'pick') { offerPlace(el.dataset.id); return; }
});

render();
