'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = DisputeGen;
const MAP = G.MAP;
const TITLES = { normal: 'Normal', hard: 'Hard' };

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  deck: [],
  index: 0,
  active: 0,
  circles: {},
  drawing: null,
  feedback: null,
  revealed: false,
  score: 0,
  misses: 0,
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

function puzzle() { return S.deck[S.index]; }

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>◎ Property Dispute</h1>' +
    '<p>The square is the day’s universe. The ledger names holdings with ∪, ∩, ∖, ∁, ×, and 𝒫. Encircle the goods each claim actually covers.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The symbols</h3><p>Union through identities, chalked once.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">📜</div><h3>Normal</h3><p>Six ledgers. One or two claims each.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">⚖️</div><h3>Hard</h3><p>Six ledgers. Up to six claims on the same plot.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2, lesson3];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Normal' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function demoPlot(id) {
  return '<canvas class="demo-plot" data-demo="' + id + '" width="240" height="200" aria-hidden="true"></canvas>';
}

function demoBlock(id, title, body) {
  return '<div class="demo-block">' +
    '<div class="demo-copy"><strong>' + title + '</strong><span>' + body + '</span></div>' +
    demoPlot(id) +
    '</div>';
}

function lesson0() {
  return '<div class="ds-hero" style="margin-bottom:8px">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) + '</div>' +
    '<h2>Holdings on the square</h2>' +
    '<p>A set is a crate of goods. The <strong>square plot is the universe</strong> for the day — every token you see is in it.</p>' +
    '<div class="chalk">A = {ore, lumber} &nbsp;·&nbsp; B = {cow, lumber}</div>' +
    '<p>You draw a loop around goods. The loop snaps to a proper circle. Whatever sits inside is your answer for that ledger line.</p>' +
    '<p style="color:var(--muted)">Each token is one thing: a single good, a pair-slip, or a packing crate — never two loose icons glued together.</p>';
}

function lesson1() {
  return '<h2>Four everyday operations</h2>' +
    '<p class="lesson-lead">A = ore + lumber (left and middle). B = lumber + cow (middle and right). Fish sits in neither.</p>' +
    '<div class="demo-grid">' +
      demoBlock('union', 'A ∪ B', 'Union — every good in A, in B, or in both. One wide circle around all three.') +
      demoBlock('inter', 'A ∩ B', 'Intersection — only the shared shelf. A tight circle on lumber alone.') +
      demoBlock('diff', 'A ∖ B', 'Difference — what remains in A after B takes its share. Circle only-A (ore).') +
      demoBlock('compl', 'Aᶜ', 'Complement — everything in the square that is not in A. Circle the other cluster.') +
    '</div>';
}

function lesson2() {
  return '<h2>Pairs and packings</h2>' +
    '<p class="lesson-lead">These tokens are still one object each. A pair-slip is one order. A crate is one packing.</p>' +
    '<div class="demo-stack">' +
      demoBlock('cart', 'A × B',
        'Cartesian product. A = {ore, lumber}, B = {cow, fish}. Circle every slip whose left stamp is from A and right stamp is from B. The two decoy slips on the right are not in the product — leave them out.') +
      demoBlock('power', '𝒫(A)',
        'Power set. A = {ore, lumber}. Circle every crate whose contents come only from A: the empty crate ∅, {ore}, {lumber}, and {ore, lumber}. Crates that smuggle cow or fish stay outside.') +
    '</div>';
}

function lesson3() {
  return '<h2>Awnings, identities, and the clerk</h2>' +
    '<div class="demo-grid">' +
      demoBlock('venn', 'Venn', 'Overlapping awnings. The lens (shared good) is ∩. The left crescent is ∖. The whole blot of A and B together is ∪.') +
      demoBlock('ident', 'Identities', 'Two writings that always name the same holding. Draw one circle for that holding — not two.') +
    '</div>' +
    '<p style="margin-top:12px">Tap a coloured line on the ledger, then draw on the plot. Draw again to replace it. When every claim has a circle, press <strong>Check</strong>.</p>' +
    '<p>Wrong circles read <em>incorrect ownership</em> — redraw, or give up this ledger.</p>' +
    '<p style="color:var(--muted);margin-top:10px">Normal: 1–2 claims. Hard: up to 6 on the same square.</p>';
}

function crateKey(pz) {
  return pz.named.map(function (n) {
    const names = n.ids.map(function (id) {
      const it = pz.items.find(function (x) { return x.id === id; });
      if (it) return it.name;
      const g = G.GOODS.find(function (x) { return x.key === id; });
      return g ? g.name : id;
    });
    return '<div><b>' + n.letter + '</b> = ' + n.owner + ' = {' + names.join(', ') + '}</div>';
  }).join('');
}

function playShell() {
  const pz = puzzle();
  const n = S.index + 1;
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>◎ ' + TITLES[S.runKind] + '</h1>' +
    '<p>Ledger ' + n + ' of 6 · settled ' + S.score + '</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="play-grid">' +
      '<div class="ledger">' +
        '<h3>The ledger</h3>' +
        '<div class="crates">' + crateKey(pz) + '</div>' +
        '<div id="claimList"></div>' +
        '<div class="play-actions">' +
          '<button class="btn btn-primary" data-action="check">Check</button>' +
          '<button class="btn btn-secondary" data-action="retry">Try again</button>' +
          '<button class="btn btn-secondary" data-action="giveup">Give up</button>' +
        '</div>' +
        '<div id="playFb"></div>' +
        '<p class="hint">Select a claim, then draw on the plot. The stroke snaps to a circle.</p>' +
      '</div>' +
      '<div class="map-frame"><canvas id="plot" width="' + MAP + '" height="' + MAP + '"></canvas></div>' +
    '</div>';
}

function fitCircle(pts) {
  if (!pts || pts.length < 3) return null;
  let sx = 0, sy = 0;
  pts.forEach(function (p) { sx += p.x; sy += p.y; });
  const cx = sx / pts.length;
  const cy = sy / pts.length;
  let r = 0;
  pts.forEach(function (p) { r = Math.max(r, Math.hypot(p.x - cx, p.y - cy)); });
  if (r < 12) r = 12;
  return { x: cx, y: cy, r: r };
}

function inside(item, circ) {
  if (!circ) return false;
  return Math.hypot(item.x - circ.x, item.y - circ.y) <= circ.r + 10;
}

function idsInCircle(pz, circ) {
  if (!circ) return [];
  return pz.items.filter(function (it) { return inside(it, circ); }).map(function (it) { return it.id; }).sort();
}

function sameSet(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function solutionCircle(pz, claim) {
  const hits = pz.items.filter(function (it) { return claim.target.indexOf(it.id) !== -1; });
  if (!hits.length) return { x: 56, y: 56, r: 28 };
  let sx = 0, sy = 0;
  hits.forEach(function (it) { sx += it.x; sy += it.y; });
  const cx = sx / hits.length;
  const cy = sy / hits.length;
  let r = 36;
  hits.forEach(function (it) { r = Math.max(r, Math.hypot(it.x - cx, it.y - cy) + 28); });
  return { x: cx, y: cy, r: r };
}

function drawPlot() {
  const canvas = document.getElementById('plot');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const pz = puzzle();
  ctx.fillStyle = '#d2c0a0';
  ctx.fillRect(0, 0, MAP, MAP);
  ctx.imageSmoothingEnabled = false;
  ctx.strokeStyle = '#6a4a28';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, MAP - 6, MAP - 6);
  ctx.fillStyle = '#8a6a40';
  ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('the day’s universe', 12, 22);

  const claims = pz.claims;
  claims.forEach(function (c) {
    const circ = S.circles[c.id];
    if (!circ) return;
    ctx.beginPath();
    ctx.arc(circ.x, circ.y, circ.r, 0, Math.PI * 2);
    ctx.fillStyle = c.color + '33';
    ctx.fill();
    ctx.strokeStyle = c.color;
    ctx.lineWidth = S.active === claims.indexOf(c) ? 4 : 2;
    ctx.stroke();
  });

  if (S.revealed) {
    claims.forEach(function (c) {
      const circ = solutionCircle(pz, c);
      ctx.beginPath();
      ctx.arc(circ.x, circ.y, circ.r, 0, Math.PI * 2);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  if (S.drawing && S.drawing.pts.length) {
    ctx.beginPath();
    ctx.strokeStyle = claims[S.active] ? claims[S.active].color : '#333';
    ctx.lineWidth = 2;
    S.drawing.pts.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  pz.items.forEach(function (it) {
    DisputeSprites.drawToken(ctx, it, it.x, it.y);
  });

  Avatar.draw(ctx, avatarCfg, { x: MAP - 52, y: MAP - 62, scale: 2, facing: -1 });
}

function renderClaims() {
  const box = document.getElementById('claimList');
  if (!box) return;
  const pz = puzzle();
  box.innerHTML = pz.claims.map(function (c, i) {
    const marked = S.feedback && S.feedback.rows ? S.feedback.rows[i] : '';
    const cls = 'claim' + (i === S.active ? ' active' : '') + (marked ? ' ' + marked : '');
    return '<button class="' + cls + '" data-action="claim" data-i="' + i + '" style="--claim:' + c.color + '">' +
      '<span class="swatch" style="background:' + c.color + '"></span>' + c.text + '</button>';
  }).join('');
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  const heroP = document.querySelector('.ds-hero p');
  if (heroP) heroP.textContent = 'Ledger ' + (S.index + 1) + ' of 6 · settled ' + S.score;
  if (!S.feedback) { el.innerHTML = ''; return; }
  if (S.feedback.ok) {
    el.innerHTML = '<div class="fb ok">The clerk nods. Ownership matches the ledger.</div>' +
      '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next ledger</button></div>';
    return;
  }
  if (S.feedback.gaveUp) {
    el.innerHTML = '<div class="fb bad">Incorrect ownership. The dashed circles are the true holdings.</div>' +
      '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next ledger</button></div>';
    return;
  }
  el.innerHTML = '<div class="fb bad">Incorrect ownership. Redraw the marked claims, or give up this ledger.</div>';
}

function toMap(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (MAP / r.width),
    y: (ev.clientY - r.top) * (MAP / r.height),
  };
}

function bindPlot() {
  const canvas = document.getElementById('plot');
  if (!canvas) return;
  canvas.onpointerdown = function (ev) {
    if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
    try { canvas.setPointerCapture(ev.pointerId); } catch (err) { /* synthetic or already captured */ }
    S.drawing = { pts: [toMap(ev, canvas)] };
    drawPlot();
  };
  canvas.onpointermove = function (ev) {
    if (!S.drawing) return;
    S.drawing.pts.push(toMap(ev, canvas));
    drawPlot();
  };
  canvas.onpointerup = finishDraw;
  canvas.onpointercancel = finishDraw;
  function finishDraw() {
    if (!S.drawing) return;
    const circ = fitCircle(S.drawing.pts);
    S.drawing = null;
    const pz = puzzle();
    const claim = pz.claims[S.active];
    if (circ && claim) S.circles[claim.id] = circ;
    drawPlot();
  }
}

function startRun(kind) {
  S.runKind = kind;
  S.screen = 'play';
  S.deck = DisputeGen.makeDeck(kind === 'hard', Date.now() & 0xfffffff).deck;
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.attempts = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  resetPuzzle();
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  renderClaims();
  renderFb();
  bindPlot();
  drawPlot();
}

function resetPuzzle() {
  S.active = 0;
  S.circles = {};
  S.drawing = null;
  S.feedback = null;
  S.revealed = false;
}

function refreshPlay() {
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  renderClaims();
  renderFb();
  bindPlot();
  drawPlot();
}

function check() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  const pz = puzzle();
  const rows = pz.claims.map(function (c) {
    const circ = S.circles[c.id];
    if (!circ) return 'bad';
    const got = idsInCircle(pz, circ);
    return sameSet(got, c.target) ? 'ok' : 'bad';
  });
  const all = rows.every(function (x) { return x === 'ok'; });
  S.attempts += 1;
  if (all) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    S.feedback = { ok: true, rows: rows };
  } else {
    S.feedback = { ok: false, rows: rows };
  }
  renderClaims();
  renderFb();
  drawPlot();
}

function retry() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  S.circles = {};
  S.feedback = null;
  renderClaims();
  renderFb();
  drawPlot();
}

function giveUp() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  S.misses += 1;
  S.streak = 0;
  S.revealed = true;
  S.feedback = { ok: false, gaveUp: true, rows: puzzle().claims.map(function () { return 'bad'; }) };
  renderClaims();
  renderFb();
  drawPlot();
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
    game_id: 'sets',
    level_id: 'set-ops',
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
  resetPuzzle();
  refreshPlay();
}

function renderComplete() {
  const f = S._final || { score: 0, total: 6, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--green)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">The square is quiet.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' ledgers settled</p>' + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Play again</button></div></div>';
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') {
    if (!document.getElementById('plot')) refreshPlay();
    else { renderClaims(); renderFb(); drawPlot(); }
    return;
  } else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
  if (window.DisputeSprites) DisputeSprites.hydrate(app);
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
    if (S.lessonPage < 3) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun('normal');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'claim') { S.active = Number(el.dataset.i); renderClaims(); drawPlot(); return; }
  if (act === 'check') { check(); return; }
  if (act === 'retry') { retry(); return; }
  if (act === 'giveup') { giveUp(); return; }
  if (act === 'next') { nextPuzzle(); return; }
});

render();
