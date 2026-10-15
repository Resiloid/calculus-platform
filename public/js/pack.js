'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = PackGen;
const TITLES = { normal: 'Apprentice', hard: 'Adept' };
const VISIBLE = 12;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  deck: [],
  index: 0,
  crateN: null,
  locked: false,
  layers: [],
  phase: 'idle',
  feedback: null,
  score: 0,
  misses: 0,
  clean: true,
  bestStreak: 0,
  streak: 0,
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

function sup(n, e) {
  return n + '<sup>' + e + '</sup>';
}

function crateHtml(n, cls) {
  return '<div class="magic-crate ' + (cls || '') + '"><span class="mc-seal">' + n + '</span></div>';
}

function lootChips(key, count) {
  if (!window.CratesSprites) return '';
  const show = Math.min(count, VISIBLE);
  const url = CratesSprites.dataUrl(key, 2);
  let html = '';
  for (let i = 0; i < show; i++) {
    html += '<span class="loot-chip" style="background-image:url(' + url + ')"></span>';
  }
  if (count > show) html += '<span class="pack-count">+' + (count - show) + '</span>';
  return html;
}

function crateRow(n, count) {
  const show = Math.min(count, VISIBLE);
  let html = '';
  for (let i = 0; i < show; i++) html += crateHtml(n, 'sm');
  if (count > show) html += '<div class="crate-more">+' + (count - show) + '</div>';
  return html;
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>📦 Arcane Packaging</h1>' +
    '<p>Orders of loot sit at the top of the table. Pick a numbered crate and pack downward. The layers are the partial powers — the lid that reaches one crate is the root.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The table</h3><p>How 125 rings pack back into a crate of 5.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">√</div><h3>Apprentice</h3><p>Six orders. Squares and cubes.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">∛</div><h3>Adept</h3><p>Deeper roots. Taller stacks.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'First order' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>Packing is the nest backwards</h2>' +
    '<p class="lesson-lead">At the hut, emptying a crate of 5 grew the pile: 1 → 5 → 25 → 125 rings. That growth is a <strong>power</strong>. Here the wizard already has the loot. You pack it back into one crate.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Emptying multiplies</strong><span>Each empty × the lid. 5³ = 125.</span></div>' +
      '<div class="sym-card"><strong>Packing divides</strong><span>Each pack ÷ the lid. The lid that finishes at one crate is the root.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>Top to bottom — partial powers</h2>' +
    '<p>The order sits at the <strong>top</strong>. Packing adds a layer <strong>below</strong>. Read the stack downward and you are peeling one exponent at a time.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>125 rings</strong><span>' + sup(5, 3) + ' — the full power, the top of the table.</span></div>' +
      '<div class="sym-card"><strong>25 crates of 5</strong><span>' + sup(5, 2) + ' — a partial power. The square still hiding inside the cube.</span></div>' +
      '<div class="sym-card"><strong>5 crates of 5</strong><span>' + sup(5, 1) + ' — one more pack from a single crate.</span></div>' +
      '<div class="sym-card"><strong>1 crate of 5</strong><span>∛125 = 5. The root is the lid that made every layer divide evenly.</span></div>' +
    '</div>';
}

function lesson2() {
  return '<h2>The order</h2>' +
    '<p>Pick a crate from 2 to 10, then press <strong>Pack</strong>. If the pile does not split by that lid, leftover remains — try another crate.</p>' +
    '<p>A <strong>square root</strong> is two packs (9 → 3 → 1 with crate 3). A <strong>cube root</strong> is three packs (8 → 4 → 2 → 1 with crate 2, so ∛8 = 2).</p>' +
    '<p class="lesson-lead">Roots are not a new operation. They are the same nest, read from the loot down to one crate.</p>';
}

function resetOrder() {
  const pz = puzzle();
  S.crateN = null;
  S.locked = false;
  S.layers = [{ count: pz.target, kind: 'loot', exp: null }];
  S.phase = 'idle';
  S.feedback = null;
}

function layerPow(layer, n) {
  if (n == null || layer.exp == null) return '';
  return '<span class="pack-pow">' + sup(n, layer.exp) + '</span>';
}

function stackHtml() {
  const pz = puzzle();
  const n = S.crateN;
  let html = '<div class="pack-stack">';
  S.layers.forEach(function (layer, i) {
    const last = i === S.layers.length - 1;
    const cls = (i === 0 ? ' top' : '') + (S.feedback && S.feedback.ok && last ? ' done' : (last ? ' now' : ''));
    let visual;
    let label;
    if (layer.kind === 'loot') {
      visual = lootChips(pz.lootKey, layer.count);
      label = layer.count + ' ' + (layer.count === 1 ? pz.lootSingular : pz.lootName);
    } else {
      visual = crateRow(n, layer.count);
      label = layer.count + (layer.count === 1 ? ' crate' : ' crates') + ' of ' + n;
    }
    html += '<div class="pack-layer' + cls + '"><div class="pack-visual">' + visual +
      '</div><div><div class="pack-count">' + label + '</div>' + layerPow(layer, n) + '</div></div>';
    if (!last) html += '<div class="pack-arrow">↓ pack</div>';
  });
  html += '</div>';
  return html;
}

function chalkHtml() {
  const pz = puzzle();
  const n = S.crateN;
  let items = '<li class="now">Order: ' + pz.target + ' ' + pz.lootName + '</li>';
  if (!n) {
    items += '<li>Pick a crate. Pack down until one remains.</li>';
  } else {
    S.layers.forEach(function (layer, i) {
      if (layer.exp != null) {
        if (layer.kind === 'loot') items += '<li>' + pz.target + ' = ' + sup(n, layer.exp) + '</li>';
        else if (layer.count > 1) items += '<li>' + sup(n, layer.exp) + ' = ' + layer.count + ' crates</li>';
        else items += '<li class="now">' + G.rootMark(S.layers[0].exp) + pz.target + ' = ' + n + '</li>';
      } else if (i === 0) {
        items += '<li>' + layer.count + ' ' + pz.lootName + '</li>';
      } else {
        items += '<li>' + S.layers[i - 1].count + ' ÷ ' + n + ' = ' + layer.count + '</li>';
      }
    });
  }
  if (S.feedback && S.feedback.ok) {
    items += '<li class="now">The layers were the partial powers.</li>';
  }
  return '<div class="chalk"><h3>Nest, reversed</h3><ol>' + items + '</ol></div>';
}

function pickGridHtml() {
  let cells = '';
  for (let k = 2; k <= 10; k++) {
    const chosen = S.crateN === k ? ' chosen' : '';
    const locked = S.locked && S.crateN !== k ? ' locked' : '';
    const dis = S.locked && S.crateN !== k;
    cells += '<button class="pick-crate' + chosen + locked + '" data-action="pick" data-n="' + k + '"' +
      (dis || (S.feedback && S.feedback.ok) ? ' disabled' : '') + '>' +
      crateHtml(k) + '<span class="pick-label">Crate ' + k + '</span></button>';
  }
  return '<div class="pick-grid slim">' + cells + '</div>';
}

function playShell() {
  const pz = puzzle();
  const n = S.index + 1;
  const busy = S.phase === 'packing';
  const resolved = S.feedback && S.feedback.ok;
  const last = S.layers[S.layers.length - 1];
  const canPack = !busy && !resolved && S.crateN && last.count > 1;
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>📦 ' + TITLES[S.runKind] + '</h1>' +
    '<p>Order ' + n + ' of 6 · packed ' + S.score + '</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt">Pack <b>' + pz.target + ' ' + pz.lootName +
      '</b> into one crate. Read the stack from the <b>top</b> down.</div>' +
    pickGridHtml() +
    '<div class="yard pack-yard" id="yard">' +
      stackHtml() +
      '<div class="side-col">' +
        '<div class="wizard-card"><div class="wizard-fig"><div class="wiz-hat"></div><div class="wiz-head"></div><div class="wiz-body"></div></div>' +
          '<p>' + wizardSpeech() + '</p></div>' +
        chalkHtml() +
      '</div>' +
    '</div>' +
    '<div class="play-actions">' +
      (resolved
        ? '<button class="btn btn-primary" data-action="next">Next order</button>'
        : '<button class="btn btn-primary" data-action="pack"' + (canPack ? '' : ' disabled') + '>Pack</button>' +
          '<button class="btn btn-secondary" data-action="retry">Start over</button>') +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">Each pack divides the current layer by the lid. Leftover means that crate is not a root of this pile.</p>';
}

function wizardSpeech() {
  const pz = puzzle();
  if (S.feedback && S.feedback.ok) {
    return 'Yes. ' + G.rootMark(S.layers[0].exp) + pz.target + ' = ' + S.crateN +
      '. You walked the power from the top down.';
  }
  if (S.feedback && S.feedback.bad) return S.feedback.wizard || 'That lid does not finish the nest.';
  if (!S.crateN) return 'An order of ' + pz.target + ' ' + pz.lootName + '. Choose the crate that can hold this nest.';
  return 'Pack downward. Every even split is a partial power of crate ' + S.crateN + '.';
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  if (!S.feedback) { el.innerHTML = ''; return; }
  if (S.feedback.ok) {
    el.innerHTML = '<div class="fb ok">' + S.feedback.msg + '</div>';
    return;
  }
  el.innerHTML = '<div class="fb bad">' + S.feedback.msg + '</div>';
}

function annotateLayers() {
  const n = S.crateN;
  if (!n) return;
  const done = S.layers[S.layers.length - 1].count === 1;
  if (!done) {
    S.layers.forEach(function (layer) { layer.exp = null; });
    return;
  }
  const k = S.layers.length - 1;
  S.layers.forEach(function (layer, i) { layer.exp = k - i; });
}

function pickCrate(n) {
  if (S.locked || (S.feedback && S.feedback.ok)) return;
  S.crateN = n;
  S.feedback = null;
  S.layers[0].exp = null;
  renderPlay();
}

function doPack() {
  if (S.phase !== 'idle' || (S.feedback && S.feedback.ok) || !S.crateN) return;
  const last = S.layers[S.layers.length - 1];
  const n = S.crateN;
  if (last.count <= 1) return;
  if (last.count % n !== 0) {
    if (!S.locked) {
      S.feedback = {
        ok: false,
        bad: true,
        msg: last.count + ' does not split into crates of ' + n + '. Leftover. Try another lid.',
        wizard: last.count + ' ÷ ' + n + ' is not a whole nest. That crate is not a root of this pile.',
      };
      S.crateN = null;
      renderPlay();
      return;
    }
    S.clean = false;
    S.misses += 1;
    S.streak = 0;
    S.feedback = {
      ok: false,
      bad: true,
      msg: last.count + ' will not pack into ' + n + '. The nest is stuck. Start the order again.',
      wizard: 'You divided evenly at first, then the layer would not split. That lid is not the root of the whole pile.',
    };
    S.crateN = null;
    S.locked = false;
    S.layers = [{ count: puzzle().target, kind: 'loot', exp: null }];
    renderPlay();
    return;
  }
  S.phase = 'packing';
  S.locked = true;
  S.feedback = null;
  renderPlay();
  setTimeout(function () {
    const next = last.count / n;
    S.layers.push({ count: next, kind: 'crates', exp: null });
    annotateLayers();
    if (next === 1) {
      if (S.clean) S.score += 1;
      S.streak += 1;
      if (S.streak > S.bestStreak) S.bestStreak = S.streak;
      const k = S.layers[0].exp;
      S.feedback = {
        ok: true,
        msg: G.rootMark(k) + puzzle().target + ' = ' + n + '. The top was ' + n + '<sup>' + k + '</sup>; each layer below dropped the exponent by one.',
      };
    }
    S.phase = 'idle';
    renderPlay();
  }, 420);
}

function retry() {
  if (S.feedback && S.feedback.ok) return;
  resetOrder();
  renderPlay();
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
    level_id: 'pow-roots',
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
  S.clean = true;
  resetOrder();
  renderPlay();
}

function startRun(kind) {
  S.runKind = kind;
  S.deck = G.makeDeck(kind === 'hard', (Date.now() ^ (kind === 'hard' ? 41 : 7)) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.clean = true;
  S._saved = null;
  S._achs = [];
  resetOrder();
  S.screen = 'play';
  render();
}

function renderComplete() {
  const f = S._final || { score: 0, total: 6, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">The orders are packed.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' orders packed first try</p>' + save + ach +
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
  if (act === 'pick') { pickCrate(Number(el.dataset.n)); return; }
  if (act === 'pack') { doPack(); return; }
  if (act === 'retry') { retry(); return; }
  if (act === 'next') { nextPuzzle(); return; }
});

render();
