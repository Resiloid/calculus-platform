'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/guild.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Hall' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = RationGen;
const W = 900;
const H = 540;
const PEOPLE_Y = 455;
const TITLES = { normal: 'Fractions', hard: 'Decimals' };

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  deck: [],
  index: 0,
  pieces: [],
  people: [],
  nextId: 1,
  drag: null,
  slice: null,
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

function decimals() { return S.runKind === 'hard'; }
function puzzle() { return S.deck[S.index]; }
function fmt(n, d) { return G.formatShare(n, d, decimals()); }

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🍎 Ration Distribution</h1>' +
    '<p>Cut the fruit. Give every traveller the same share. Right-drag to slice — the label is the piece you are cutting off. Left-drag pieces onto people, or onto each other to join them back.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The ration</h3><p>Equal shares as a fraction, then as a decimal.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">½</div><h3>Fractions</h3><p>Six tables. Labels as a/b. Sometimes fewer fruit than people, sometimes more.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">0.5</div><h3>Decimals</h3><p>The same work. The clerk writes 0.5 instead of 1/2.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Fractions' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>Equal shares for the road</h2>' +
    '<p class="lesson-lead">A table of travellers and a bowl of one kind of fruit. Everyone must hold the <strong>same amount</strong>. You are one of them.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Fewer fruit than people</strong><span>3 apples, 6 travellers → each needs 1/2. You cut wholes into halves.</span></div>' +
      '<div class="sym-card"><strong>Fewer people than fruit</strong><span>6 apples, 4 travellers → each needs 1 1/2. Some keep a whole and a half.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>The knife</h2>' +
    '<p><strong>Right-click and drag</strong> across a fruit, then release. A vertical cut snaps to a neat piece: 1/2, 1/3, 1/4, and so on. The label above the cut is the piece you are slicing off, written of one whole fruit.</p>' +
    '<p>Cutting a whole apple a third of the way yields <strong>1/3</strong> and <strong>2/3</strong>. Cutting a half in half yields two <strong>1/4</strong> pieces.</p>' +
    '<p>Drag two pieces onto each other to join them: <strong>1/2</strong> on <strong>1/2</strong> becomes a whole again. <strong>1/4</strong> on <strong>1/4</strong> becomes <strong>1/2</strong>.</p>' +
    '<p class="lesson-lead">Left-click and drag a piece onto a traveller to give it. Drag it back to the table if you change your mind.</p>';
}

function lesson2() {
  return '<h2>Fractions and decimals</h2>' +
    '<p>The share is fruit ÷ people. <strong>Fractions</strong> write it as a/b (or a mixed number). <strong>Decimals</strong> write the same amount as 0.5, 0.25, 1.5…</p>' +
    '<p>When every traveller holds that share and the table is empty, press <strong>Check</strong>. Wrong rations can be tried again, or given up.</p>' +
    '<p class="lesson-lead">The board is the universe of fruit for that table. Do not leave leftovers.</p>';
}

function playShell() {
  const pz = puzzle();
  const n = S.index + 1;
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>🍎 ' + TITLES[S.runKind] + '</h1>' +
    '<p>Table ' + n + ' of 6 · settled ' + S.score + '</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt">Share <b>' + pz.fruit + ' ' + pz.name + '</b> among <b>' + pz.people +
      ' travellers</b>. Each must hold the same amount.' +
      (S.revealed ? ' Each needs <b>' + fmt(pz.share.n, pz.share.d) + '</b>.' : '') +
    '</div>' +
    '<div class="board-frame"><canvas id="board" width="' + W + '" height="' + H + '"></canvas></div>' +
    '<div class="play-actions">' +
      '<button class="btn btn-primary" data-action="check">Check</button>' +
      '<button class="btn btn-secondary" data-action="retry">Try again</button>' +
      '<button class="btn btn-secondary" data-action="giveup">Give up</button>' +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">Right-drag to slice. Left-drag to give, or drop a piece on another to join them.</p>';
}

function pieceR(p) {
  return 16 + 22 * Math.sqrt(p.n / p.d);
}

function personX(i) {
  const P = S.people.length;
  return (i + 0.5) * (W / P);
}

function hitPiece(x, y) {
  let best = null, bestD = 1e9;
  S.pieces.forEach(function (p) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < pieceR(p) + 6 && d < bestD) { best = p; bestD = d; }
  });
  return best;
}

function hitPerson(x, y) {
  if (y < PEOPLE_Y - 70) return -1;
  const i = Math.floor(x / (W / S.people.length));
  if (i < 0 || i >= S.people.length) return -1;
  return i;
}

function mergeTargetOf(dragged) {
  let best = null, bestD = 1e9;
  S.pieces.forEach(function (p) {
    if (p === dragged) return;
    const d = Math.hypot(p.x - dragged.x, p.y - dragged.y);
    const need = Math.min(pieceR(p), pieceR(dragged)) + 10;
    if (d < need && d < bestD) { best = p; bestD = d; }
  });
  return best;
}

function joinPieces(keep, add) {
  const sum = G.add(keep, add);
  keep.n = sum.n;
  keep.d = sum.d;
  S.pieces = S.pieces.filter(function (x) { return x !== add; });
}

function personTotal(pe) {
  return pe.held.reduce(function (acc, h) { return G.add(acc, h); }, { n: 0, d: 1 });
}

function drawBoard() {
  const canvas = document.getElementById('board');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const pz = puzzle();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#d2c0a0';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#8a6a40';
  ctx.fillRect(0, PEOPLE_Y - 78, W, H - (PEOPLE_Y - 78));
  ctx.strokeStyle = '#6a4a28';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  ctx.fillStyle = '#6a4a28';
  ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('the table', 14, 22);

  S.people.forEach(function (pe, i) {
    const x = personX(i);
    const tot = personTotal(pe);
    ctx.fillStyle = pe.you ? 'rgba(227,179,65,0.25)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x - 42, PEOPLE_Y - 72, 84, 100, 8) : ctx.rect(x - 42, PEOPLE_Y - 72, 84, 100);
    ctx.fill();
    Avatar.draw(ctx, pe.avatar, { x: x - 20, y: PEOPLE_Y - 64, scale: 2 });
    ctx.fillStyle = '#1a1410';
    ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pe.you ? 'you' : 'traveller', x, PEOPLE_Y + 22);
    ctx.font = '800 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(fmt(tot.n, tot.d), x, PEOPLE_Y + 38);
    ctx.textAlign = 'left';
    pe.held.forEach(function (h, k) {
      const hx = x - 28 + (k % 3) * 20;
      const hy = PEOPLE_Y - 78 - Math.floor(k / 3) * 16;
      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, Math.PI * 2);
      ctx.fillStyle = pz.kind.fill;
      ctx.fill();
      ctx.strokeStyle = '#1b1228';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  });

  S.pieces.forEach(function (p) {
    if (S.drag && S.drag.piece === p) return;
    const r = pieceR(p);
    RationSprites.drawFruit(ctx, pz.kind.key, p.x, p.y, r, p.n / p.d);
    ctx.fillStyle = '#1a1410';
    ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fmt(p.n, p.d), p.x, p.y + r + 14);
    ctx.textAlign = 'left';
  });

  if (S.slice && S.slice.piece) {
    const p = S.slice.piece;
    const r = pieceR(p);
    const x = Math.max(p.x - r + 2, Math.min(p.x + r - 2, S.slice.x));
    ctx.strokeStyle = '#1b1228';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, p.y - r - 8);
    ctx.lineTo(x, p.y + r + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    const t = (x - (p.x - r)) / (2 * r);
    const snapped = G.snapRatio(t);
    const off = G.reduce(p.n * snapped.n, p.d * snapped.d);
    ctx.fillStyle = '#1b1228';
    ctx.font = '800 16px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6e8';
    const label = fmt(off.n, off.d);
    const tw = ctx.measureText(label).width + 16;
    ctx.fillRect(x - tw / 2, p.y - r - 36, tw, 22);
    ctx.strokeStyle = '#1b1228';
    ctx.strokeRect(x - tw / 2, p.y - r - 36, tw, 22);
    ctx.fillStyle = '#1b1228';
    ctx.fillText(label, x, p.y - r - 20);
    ctx.textAlign = 'left';
  }

  if (S.drag) {
    const p = S.drag.piece;
    const r = pieceR(p);
    const tgt = S.drag.mergeTarget;
    if (tgt) {
      const tr = pieceR(tgt);
      ctx.strokeStyle = '#e3b341';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, tr + 6, 0, Math.PI * 2);
      ctx.stroke();
      const sum = G.add(tgt, p);
      const label = fmt(sum.n, sum.d);
      ctx.font = '800 14px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = '#fff6e8';
      ctx.fillRect(tgt.x - tw / 2, tgt.y - tr - 36, tw, 22);
      ctx.strokeStyle = '#e3b341';
      ctx.strokeRect(tgt.x - tw / 2, tgt.y - tr - 36, tw, 22);
      ctx.fillStyle = '#1b1228';
      ctx.fillText(label, tgt.x, tgt.y - tr - 20);
      ctx.textAlign = 'left';
    }
    RationSprites.drawFruit(ctx, pz.kind.key, p.x, p.y, r, p.n / p.d);
    ctx.fillStyle = '#1a1410';
    ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fmt(p.n, p.d), p.x, p.y + r + 14);
    ctx.textAlign = 'left';
  }
}

function toBoard(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (W / r.width),
    y: (ev.clientY - r.top) * (H / r.height),
  };
}

function bindBoard() {
  const canvas = document.getElementById('board');
  if (!canvas) return;
  canvas.oncontextmenu = function (ev) { ev.preventDefault(); };

  canvas.onpointerdown = function (ev) {
    if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
    const pt = toBoard(ev, canvas);
    if (ev.button === 2) {
      const p = hitPiece(pt.x, pt.y);
      if (!p) return;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      S.slice = { piece: p, x: pt.x };
      drawBoard();
      return;
    }
    if (ev.button !== 0) return;
    const p = hitPiece(pt.x, pt.y);
    if (p) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      S.drag = { piece: p, from: 'board', person: -1, ox: pt.x - p.x, oy: pt.y - p.y };
      drawBoard();
      return;
    }
    const pi = hitPerson(pt.x, pt.y);
    if (pi >= 0 && S.people[pi].held.length) {
      const last = S.people[pi].held.pop();
      const np = {
        id: S.nextId++, x: pt.x, y: pt.y, n: last.n, d: last.d,
      };
      S.pieces.push(np);
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      S.drag = { piece: np, from: 'person', person: pi, ox: 0, oy: 0 };
      drawBoard();
    }
  };

  canvas.onpointermove = function (ev) {
    const pt = toBoard(ev, canvas);
    if (S.slice) {
      S.slice.x = pt.x;
      drawBoard();
      return;
    }
    if (S.drag) {
      S.drag.piece.x = pt.x - S.drag.ox;
      S.drag.piece.y = pt.y - S.drag.oy;
      S.drag.mergeTarget = hitPerson(pt.x, pt.y) >= 0 ? null : mergeTargetOf(S.drag.piece);
      drawBoard();
    }
  };

  canvas.onpointerup = function (ev) {
    const pt = toBoard(ev, canvas);
    if (S.slice) {
      finishSlice();
      S.slice = null;
      drawBoard();
      return;
    }
    if (S.drag) {
      const p = S.drag.piece;
      const pi = hitPerson(pt.x, pt.y);
      if (pi >= 0) {
        S.people[pi].held.push({ n: p.n, d: p.d });
        S.pieces = S.pieces.filter(function (x) { return x !== p; });
      } else {
        const tgt = mergeTargetOf(p);
        if (tgt) {
          joinPieces(tgt, p);
          tgt.y = Math.min(tgt.y, PEOPLE_Y - 100);
          tgt.x = Math.max(40, Math.min(W - 40, tgt.x));
        } else {
          p.y = Math.min(p.y, PEOPLE_Y - 100);
          p.x = Math.max(40, Math.min(W - 40, p.x));
        }
      }
      S.drag = null;
      drawBoard();
    }
  };
  canvas.onpointercancel = canvas.onpointerup;
}

function finishSlice() {
  const sl = S.slice;
  if (!sl || !sl.piece) return;
  const p = sl.piece;
  const r = pieceR(p);
  const x = Math.max(p.x - r + 2, Math.min(p.x + r - 2, sl.x));
  const t = (x - (p.x - r)) / (2 * r);
  const snapped = G.snapRatio(t);
  if (snapped.n <= 0 || snapped.n >= snapped.d) return;
  const left = G.reduce(p.n * snapped.n, p.d * snapped.d);
  const right = G.reduce(p.n * (snapped.d - snapped.n), p.d * snapped.d);
  if (left.n <= 0 || right.n <= 0) return;
  S.pieces = S.pieces.filter(function (x) { return x !== p; });
  S.pieces.push({
    id: S.nextId++, x: p.x - r * 0.55, y: p.y, n: left.n, d: left.d,
  });
  S.pieces.push({
    id: S.nextId++, x: p.x + r * 0.55, y: p.y, n: right.n, d: right.d,
  });
}

function layoutFruit(pz) {
  const n = pz.fruit;
  const gap = Math.min(90, (W - 80) / n);
  const x0 = (W - gap * (n - 1)) / 2;
  S.pieces = [];
  for (let i = 0; i < n; i++) {
    S.pieces.push({ id: S.nextId++, x: x0 + i * gap, y: 170, n: 1, d: 1 });
  }
}

function makePeople(pz) {
  const heads = Avatar.optionIds('head');
  const torsos = Avatar.optionIds('torso');
  const weapons = Avatar.optionIds('weapon');
  const out = [];
  for (let i = 0; i < pz.people; i++) {
    if (i === 0) {
      out.push({ you: true, avatar: avatarCfg, held: [] });
    } else {
      out.push({
        you: false,
        avatar: {
          head: heads[(i * 3) % heads.length],
          torso: torsos[(i * 5) % torsos.length],
          weapon: weapons[(i * 2) % weapons.length],
        },
        held: [],
      });
    }
  }
  return out;
}

function resetTable() {
  const pz = puzzle();
  S.nextId = 1;
  S.drag = null;
  S.slice = null;
  S.feedback = null;
  S.revealed = false;
  layoutFruit(pz);
  S.people = makePeople(pz);
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  const heroP = document.querySelector('.ds-hero p');
  if (heroP) heroP.textContent = 'Table ' + (S.index + 1) + ' of 6 · settled ' + S.score;
  if (!S.feedback) { el.innerHTML = ''; return; }
  if (S.feedback.ok) {
    el.innerHTML = '<div class="fb ok">Every traveller holds ' + fmt(puzzle().share.n, puzzle().share.d) + '. The table is fair.</div>' +
      '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next table</button></div>';
    return;
  }
  if (S.feedback.gaveUp) {
    el.innerHTML = '<div class="fb bad">Unequal rations. Each traveller needed ' + fmt(puzzle().share.n, puzzle().share.d) + '.</div>' +
      '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next table</button></div>';
    return;
  }
  el.innerHTML = '<div class="fb bad">' + S.feedback.msg + '</div>';
}

function check() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  const pz = puzzle();
  S.attempts += 1;
  if (S.pieces.length) {
    S.feedback = { ok: false, msg: 'Leftover fruit on the table. Give it all away.' };
    renderFb();
    return;
  }
  const target = pz.share;
  const fair = S.people.every(function (pe) { return G.eq(personTotal(pe), target); });
  if (fair) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    S.feedback = { ok: true };
  } else {
    S.feedback = { ok: false, msg: 'Not equal rations. Each traveller must hold the same amount.' };
  }
  renderFb();
  drawBoard();
}

function retry() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  resetTable();
  renderFb();
  drawBoard();
}

function giveUp() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  S.misses += 1;
  S.streak = 0;
  S.revealed = true;
  S.feedback = { ok: false, gaveUp: true };
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  bindBoard();
  renderFb();
  drawBoard();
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
    game_id: 'algebra',
    level_id: 'frac-dec',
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
  resetTable();
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  bindBoard();
  renderFb();
  drawBoard();
}

function startRun(kind) {
  S.runKind = kind;
  S.screen = 'play';
  S.deck = RationGen.makeDeck(kind === 'hard', Date.now() & 0xfffffff).deck;
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.attempts = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  resetTable();
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  bindBoard();
  renderFb();
  drawBoard();
}

function renderComplete() {
  const f = S._final || { score: 0, total: 6, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">The table is clear.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' tables settled</p>' + save + ach +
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
    if (!document.getElementById('board')) {
      app.innerHTML = playShell();
      Avatar.hydrate(app);
      bindBoard();
      renderFb();
      drawBoard();
    } else {
      renderFb();
      drawBoard();
    }
    return;
  } else app.innerHTML = renderComplete();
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
  if (act === 'check') { check(); return; }
  if (act === 'retry') { retry(); return; }
  if (act === 'giveup') { giveUp(); return; }
  if (act === 'next') { nextPuzzle(); return; }
});

render();
