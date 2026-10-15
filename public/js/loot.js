'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/guild.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Hall' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = LootGen;
const W = 900;
const H = 540;
const PEOPLE_Y = 450;
const TITLES = { normal: 'Contracts', hard: 'Vault', rush: 'Time crunch' };
const CRUNCH_MAX = 500;
const TABLES = 6;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  deck: [],
  index: 0,
  tokens: [],
  people: [],
  nextId: 1,
  drag: null,
  slice: null,
  split: null,
  feedback: null,
  revealed: false,
  score: 0,
  misses: 0,
  attempts: 0,
  bestStreak: 0,
  streak: 0,
  questStarted: 0,
  crunchPts: 0,
  _raf: 0,
  _saved: null,
  _achs: [],
  _final: null,
};

function puzzle() { return S.deck[S.index]; }
function isRush() { return S.runKind === 'rush'; }
function isVault() { return S.runKind === 'hard'; }

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🪙 Quest Spoils</h1>' +
    '<p>The chest is back. Each contract names a percent of the spoils. Split gold by typing a number. Slice sacks like fruit. Whole items stay whole.</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The cut</h3><p>n% of the chest is a share. Gold, sacks, and items.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">📜</div><h3>Contracts</h3><p>Six quests. Gold only. Pay each adventurer their percent.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🧰</div><h3>Vault</h3><p>Gold, divisible sacks, and items with prices. Value must match the share.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="rush"><div class="mc-icon">⏱️</div><h3>Time crunch</h3><p>Six gold cuts. Faster correct splits score more.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Contracts' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>The contract is a percent</h2>' +
    '<p class="lesson-lead">A quest pays gold. Each adventurer holds a written share of the spoils — 40%, 25%, 10%. You are in the party. <strong>n% of the chest</strong> is (n ÷ 100) × gold.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>200g · 40%</strong><span>You take 80g. Old Fen’s 25% is 50g. Mira’s 35% is 70g.</span></div>' +
      '<div class="sym-card"><strong>Check the board</strong><span>When every contract is paid and the table is empty, press Check.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>Splitting the pile</h2>' +
    '<p><strong>Gold:</strong> left-click a pile and type how many coins to take off. That amount becomes a new pile. Drag piles onto adventurers. Drop two gold piles together to join them.</p>' +
    '<p><strong>Sacks and potions:</strong> right-drag to slice, the same as fruit at the Hall of shares. The label is the piece coming off. Drop matching sacks together to join them.</p>' +
    '<p class="lesson-lead">Left-drag a piece onto a person to give it. Drag it back from them if you change your mind.</p>';
}

function lesson2() {
  return '<h2>Vault and time</h2>' +
    '<p><strong>Vault:</strong> the chest holds gold, divisible resources, and whole items (a sword, a ring). Items have a price and cannot be cut. Each adventurer’s <em>value</em> — gold + (amount × unit price) + item prices — must equal their percent of the total.</p>' +
    '<p><strong>Time crunch:</strong> six gold contracts. A correct cut scores more the faster you are. A miss scores nothing for that quest; the clock keeps running if you try again.</p>' +
    '<p class="lesson-lead">Percents, fractions, and decimals name the same share. Here the contract writes the percent.</p>';
}

function contractChips(pz) {
  return '<div class="contracts">' + pz.party.map(function (p) {
    return '<span class="contract-chip">' + (p.you ? 'you' : p.name) + ' · ' + p.pct + '%</span>';
  }).join('') + '</div>';
}

function playShell() {
  const pz = puzzle();
  const n = S.index + 1;
  const crunch = isRush()
    ? ' · <span class="crunch-clock" id="crunchClock">0.0s</span> · ' + S.crunchPts + ' pts'
    : ' · settled ' + S.score;
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>🪙 ' + TITLES[S.runKind] + '</h1>' +
    '<p>Quest ' + n + ' of ' + TABLES + crunch + '</p></div></div>' +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt"><b>' + pz.quest + '</b> — chest worth <b>' + pz.total + 'g</b>. Pay each contract.' +
      (S.revealed ? revealLine(pz) : '') +
      contractChips(pz) +
    '</div>' +
    '<div class="board-wrap"><div class="board-frame"><canvas id="board" width="' + W + '" height="' + H + '"></canvas></div>' +
      '<div id="splitPop" class="split-pop" hidden>' +
        '<label>Take from this pile</label>' +
        '<input id="splitAmt" type="number" min="1" step="1">' +
        '<div class="split-row">' +
          '<button class="btn btn-secondary" type="button" data-action="split-cancel">Cancel</button>' +
          '<button class="btn btn-primary" type="button" data-action="split-ok">Split</button>' +
        '</div></div></div>' +
    '<div class="play-actions">' +
      '<button class="btn btn-primary" data-action="check">Check</button>' +
      '<button class="btn btn-secondary" data-action="retry">Try again</button>' +
      '<button class="btn btn-secondary" data-action="giveup">Give up</button>' +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">' + (isVault()
      ? 'Gold: click and type a number. Sacks: right-drag to slice. Items stay whole. Left-drag to give.'
      : 'Left-click a gold pile and type how much to take off. Drag piles onto the party.') + '</p>';
}

function revealLine(pz) {
  return ' ' + pz.party.map(function (p) {
    return (p.you ? 'You' : p.name) + ' needed <b>' + G.shareOf(pz, p) + 'g</b>';
  }).join('. ') + '.';
}

function tokenR(t) {
  if (t.kind === 'gold') return 22 + Math.min(16, Math.sqrt(t.amount) * 0.4);
  if (t.kind === 'item') return 26;
  const amt = t.n / t.d;
  return 16 + 16 * Math.sqrt(Math.min(amt, 8) / 4);
}

function personX(i) {
  return (i + 0.5) * (W / S.people.length);
}

function hitToken(x, y, except) {
  let best = null, bestD = 1e9;
  S.tokens.forEach(function (t) {
    if (t === except) return;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < tokenR(t) + 6 && d < bestD) { best = t; bestD = d; }
  });
  return best;
}

function hitPerson(x, y) {
  if (y < PEOPLE_Y - 70) return -1;
  const i = Math.floor(x / (W / S.people.length));
  if (i < 0 || i >= S.people.length) return -1;
  return i;
}

function canJoin(a, b) {
  if (a.kind === 'gold' && b.kind === 'gold') return true;
  return a.kind === 'res' && b.kind === 'res' && a.key === b.key && a.unit === b.unit;
}

function joinTokens(keep, add) {
  if (keep.kind === 'gold') keep.amount += add.amount;
  else {
    const s = G.addFrac({ n: keep.n, d: keep.d }, { n: add.n, d: add.d });
    keep.n = s.n; keep.d = s.d;
  }
  S.tokens = S.tokens.filter(function (x) { return x !== add; });
}

function mergeTargetOf(dragged) {
  let best = null, bestD = 1e9;
  S.tokens.forEach(function (t) {
    if (t === dragged || !canJoin(t, dragged)) return;
    const d = Math.hypot(t.x - dragged.x, t.y - dragged.y);
    const need = Math.min(tokenR(t), tokenR(dragged)) + 10;
    if (d < need && d < bestD) { best = t; bestD = d; }
  });
  return best;
}

function personValue(pe) {
  return pe.held.reduce(function (s, t) { return s + G.tokenValue(t); }, 0);
}

function tokenLabel(t) {
  if (t.kind === 'gold') return t.amount + 'g';
  if (t.kind === 'item') return t.name + ' · ' + t.price + 'g';
  const q = G.fmtQty(t.n, t.d);
  const nm = (t.n === t.d) ? t.name : (t.n / t.d <= 1 ? t.name : t.names);
  return q + ' ' + nm + ' · ' + t.unit + 'g each';
}

function iconKey(t) {
  if (t.kind === 'gold') return 'gold';
  if (t.kind === 'item') return t.key;
  return t.key;
}

function tokenAmount(t) {
  if (t.kind === 'res') return Math.min(1, t.n / t.d);
  return 1;
}

function layoutTokens(pz) {
  const raw = pz.tokens;
  const n = raw.length;
  const cols = Math.min(n, 5);
  const rows = Math.ceil(n / cols) || 1;
  const gapX = Math.min(110, (W - 80) / cols);
  const x0 = (W - gapX * (cols - 1)) / 2;
  S.tokens = raw.map(function (t, i) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return Object.assign({ id: S.nextId++ }, t, {
      x: x0 + col * gapX,
      y: 70 + row * 110 + (rows === 1 ? 40 : 0),
    });
  });
}

function makePeople(pz) {
  const heads = Avatar.optionIds('head');
  const torsos = Avatar.optionIds('torso');
  const weapons = Avatar.optionIds('weapon');
  return pz.party.map(function (p, i) {
    return {
      name: p.name,
      pct: p.pct,
      you: p.you,
      held: [],
      avatar: p.you ? avatarCfg : {
        head: heads[(i * 3) % heads.length],
        torso: torsos[(i * 5) % torsos.length],
        weapon: weapons[(i * 2) % weapons.length],
      },
    };
  });
}

function resetTable() {
  const pz = puzzle();
  S.nextId = 1;
  S.drag = null;
  S.slice = null;
  S.split = null;
  S.feedback = null;
  S.revealed = false;
  layoutTokens(pz);
  S.people = makePeople(pz);
  hideSplit();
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
  ctx.fillText('the chest', 14, 22);

  S.people.forEach(function (pe, i) {
    const x = personX(i);
    const val = personValue(pe);
    ctx.fillStyle = pe.you ? 'rgba(227,179,65,0.25)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 48, PEOPLE_Y - 72, 96, 108, 8);
    else ctx.rect(x - 48, PEOPLE_Y - 72, 96, 108);
    ctx.fill();
    Avatar.draw(ctx, pe.avatar, { x: x - 20, y: PEOPLE_Y - 64, scale: 2 });
    ctx.fillStyle = '#1a1410';
    ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pe.you ? 'you' : pe.name, x, PEOPLE_Y + 18);
    ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(pe.pct + '% · ' + Math.round(val) + 'g', x, PEOPLE_Y + 34);
    ctx.textAlign = 'left';
    pe.held.forEach(function (h, k) {
      const hx = x - 32 + (k % 4) * 16;
      const hy = PEOPLE_Y - 78 - Math.floor(k / 4) * 14;
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fillStyle = h.kind === 'gold' ? '#e3b341' : (h.kind === 'item' ? '#c5d0dc' : '#8bd17c');
      ctx.fill();
      ctx.strokeStyle = '#1b1228';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  });

  S.tokens.forEach(function (t) {
    if (S.drag && S.drag.token === t) return;
    drawToken(ctx, t);
  });

  if (S.slice && S.slice.token) {
    const t = S.slice.token;
    const r = tokenR(t);
    const x = Math.max(t.x - r + 2, Math.min(t.x + r - 2, S.slice.x));
    ctx.strokeStyle = '#1b1228';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, t.y - r - 8);
    ctx.lineTo(x, t.y + r + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    const frac = (x - (t.x - r)) / (2 * r);
    const snapped = G.snapRatio(frac);
    const off = G.reduce(t.n * snapped.n, t.d * snapped.d);
    const label = G.fmtQty(off.n, off.d);
    ctx.font = '800 16px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = '#fff6e8';
    ctx.fillRect(x - tw / 2, t.y - r - 36, tw, 22);
    ctx.strokeStyle = '#1b1228';
    ctx.strokeRect(x - tw / 2, t.y - r - 36, tw, 22);
    ctx.fillStyle = '#1b1228';
    ctx.fillText(label, x, t.y - r - 20);
    ctx.textAlign = 'left';
  }

  if (S.drag) {
    const t = S.drag.token;
    const tgt = S.drag.mergeTarget;
    if (tgt) {
      const tr = tokenR(tgt);
      ctx.strokeStyle = '#e3b341';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tgt.x, tgt.y, tr + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawToken(ctx, t);
  }
}

function drawToken(ctx, t) {
  const r = tokenR(t);
  LootSprites.drawIcon(ctx, iconKey(t), t.x, t.y, r, tokenAmount(t));
  ctx.fillStyle = '#1a1410';
  ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(tokenLabel(t), t.x, t.y + r + 14);
  ctx.textAlign = 'left';
}

function toBoard(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (W / r.width),
    y: (ev.clientY - r.top) * (H / r.height),
  };
}

function hideSplit() {
  S.split = null;
  const pop = document.getElementById('splitPop');
  if (pop) pop.hidden = true;
}

function showSplit(token, canvas) {
  S.split = { token: token };
  const pop = document.getElementById('splitPop');
  const inp = document.getElementById('splitAmt');
  if (!pop || !inp) return;
  const wrap = canvas.parentElement.parentElement;
  const br = canvas.getBoundingClientRect();
  const wr = wrap.getBoundingClientRect();
  const sx = br.left + (token.x / W) * br.width - wr.left;
  const sy = br.top + (token.y / H) * br.height - wr.top;
  pop.hidden = false;
  pop.style.left = Math.max(8, Math.min(wrap.clientWidth - 200, sx + 24)) + 'px';
  pop.style.top = Math.max(8, sy - 10) + 'px';
  inp.value = '';
  inp.max = String(token.amount - 1);
  inp.focus();
}

function placeNear(x, y) {
  let nx = Math.min(W - 50, x + 70);
  let ny = Math.min(PEOPLE_Y - 110, y + 18);
  let guard = 0;
  while (guard < 14 && S.tokens.some(function (t) { return Math.hypot(t.x - nx, t.y - ny) < 52; })) {
    nx += 48;
    if (nx > W - 50) { nx = 70; ny += 54; }
    guard += 1;
  }
  return { x: nx, y: Math.min(ny, PEOPLE_Y - 110) };
}

function applySplit() {
  if (!S.split || !S.split.token) return;
  const t = S.split.token;
  const inp = document.getElementById('splitAmt');
  const n = Math.round(Number(inp && inp.value));
  if (!n || n < 1 || n >= t.amount) { hideSplit(); return; }
  t.amount -= n;
  const pos = placeNear(t.x, t.y);
  S.tokens.push({
    id: S.nextId++, kind: 'gold', amount: n,
    x: pos.x, y: pos.y,
  });
  hideSplit();
  drawBoard();
}

function finishSlice() {
  const sl = S.slice;
  if (!sl || !sl.token || sl.token.kind !== 'res') return;
  const t = sl.token;
  const r = tokenR(t);
  const x = Math.max(t.x - r + 2, Math.min(t.x + r - 2, sl.x));
  const frac = (x - (t.x - r)) / (2 * r);
  const snapped = G.snapRatio(frac);
  if (snapped.n <= 0 || snapped.n >= snapped.d) return;
  const left = G.reduce(t.n * snapped.n, t.d * snapped.d);
  const right = G.reduce(t.n * (snapped.d - snapped.n), t.d * snapped.d);
  if (left.n <= 0 || right.n <= 0) return;
  S.tokens = S.tokens.filter(function (x) { return x !== t; });
  const base = { kind: 'res', key: t.key, name: t.name, names: t.names, unit: t.unit };
  S.tokens.push(Object.assign({ id: S.nextId++, x: t.x - r * 0.55, y: t.y }, base, left));
  S.tokens.push(Object.assign({ id: S.nextId++, x: t.x + r * 0.55, y: t.y }, base, right));
}

function bindBoard() {
  const canvas = document.getElementById('board');
  if (!canvas) return;
  canvas.oncontextmenu = function (ev) { ev.preventDefault(); };

  canvas.onpointerdown = function (ev) {
    if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
    hideSplit();
    const pt = toBoard(ev, canvas);
    if (ev.button === 2) {
      const t = hitToken(pt.x, pt.y);
      if (!t || t.kind !== 'res') return;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      S.slice = { token: t, x: pt.x };
      drawBoard();
      return;
    }
    if (ev.button !== 0) return;
    const t = hitToken(pt.x, pt.y);
    if (t) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      S.drag = { token: t, from: 'board', moved: false, x0: pt.x, y0: pt.y, ox: pt.x - t.x, oy: pt.y - t.y, mergeTarget: null };
      drawBoard();
      return;
    }
    const pi = hitPerson(pt.x, pt.y);
    if (pi >= 0 && S.people[pi].held.length) {
      const last = S.people[pi].held.pop();
      const np = Object.assign({ id: S.nextId++, x: pt.x, y: pt.y }, last);
      S.tokens.push(np);
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      S.drag = { token: np, from: 'person', moved: true, ox: 0, oy: 0, mergeTarget: null };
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
      if (!S.drag.moved && Math.hypot(pt.x - S.drag.x0, pt.y - S.drag.y0) > 8) S.drag.moved = true;
      if (S.drag.moved) {
        S.drag.token.x = pt.x - S.drag.ox;
        S.drag.token.y = pt.y - S.drag.oy;
        S.drag.mergeTarget = hitPerson(pt.x, pt.y) >= 0 ? null : mergeTargetOf(S.drag.token);
        drawBoard();
      }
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
      const t = S.drag.token;
      if (!S.drag.moved && t.kind === 'gold' && t.amount > 1 && S.drag.from === 'board') {
        S.drag = null;
        showSplit(t, canvas);
        drawBoard();
        return;
      }
      const pi = hitPerson(pt.x, pt.y);
      if (pi >= 0) {
        const held = { kind: t.kind };
        if (t.kind === 'gold') held.amount = t.amount;
        else if (t.kind === 'item') { held.key = t.key; held.name = t.name; held.price = t.price; }
        else { held.key = t.key; held.name = t.name; held.names = t.names; held.n = t.n; held.d = t.d; held.unit = t.unit; }
        S.people[pi].held.push(held);
        S.tokens = S.tokens.filter(function (x) { return x !== t; });
      } else {
        const tgt = mergeTargetOf(t);
        if (tgt) {
          joinTokens(tgt, t);
          tgt.y = Math.min(tgt.y, PEOPLE_Y - 100);
          tgt.x = Math.max(40, Math.min(W - 40, tgt.x));
        } else {
          t.y = Math.min(t.y, PEOPLE_Y - 100);
          t.x = Math.max(40, Math.min(W - 40, t.x));
        }
      }
      S.drag = null;
      drawBoard();
    }
  };
  canvas.onpointercancel = canvas.onpointerup;
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  const heroP = document.querySelector('.ds-hero p');
  if (heroP) {
    const n = S.index + 1;
    const crunch = isRush()
      ? ' · <span class="crunch-clock" id="crunchClock">' + (elapsedMs() / 1000).toFixed(1) + 's</span> · ' + S.crunchPts + ' pts'
      : ' · settled ' + S.score;
    heroP.innerHTML = 'Quest ' + n + ' of ' + TABLES + crunch;
  }
  if (!S.feedback) { el.innerHTML = ''; return; }
  if (S.feedback.ok) {
    const extra = isRush() ? ' +' + S.feedback.pts + ' pts.' : '';
    el.innerHTML = '<div class="fb ok">The contracts are paid.' + extra + '</div>' +
      (isRush() ? '' : '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next quest</button></div>');
    return;
  }
  if (S.feedback.gaveUp) {
    el.innerHTML = '<div class="fb bad">Unequal cut. Each percent of ' + puzzle().total + 'g is written above.</div>' +
      '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next quest</button></div>';
    return;
  }
  el.innerHTML = '<div class="fb bad">' + S.feedback.msg + '</div>';
}

function elapsedMs() { return Date.now() - S.questStarted; }

function tickCrunch() {
  if (S.screen !== 'play' || !isRush() || (S.feedback && (S.feedback.ok || S.feedback.gaveUp))) return;
  const el = document.getElementById('crunchClock');
  if (el) el.textContent = (elapsedMs() / 1000).toFixed(1) + 's';
  S._raf = requestAnimationFrame(tickCrunch);
}

function check() {
  if (S.feedback && (S.feedback.ok || S.feedback.gaveUp)) return;
  hideSplit();
  const pz = puzzle();
  S.attempts += 1;
  if (S.tokens.length) {
    S.feedback = { ok: false, msg: 'Loot still on the table. Give it all away.' };
    renderFb();
    return;
  }
  const fair = S.people.every(function (pe, i) {
    return G.nearly(personValue(pe), G.shareOf(pz, pz.party[i]));
  });
  if (fair) {
    const pts = isRush() ? G.crunchPoints(elapsedMs(), true) : 1;
    S.score += isRush() ? pts : 1;
    if (isRush()) S.crunchPts = S.score;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    S.feedback = { ok: true, pts: pts };
    renderFb();
    drawBoard();
    if (isRush()) setTimeout(function () { if (S.feedback && S.feedback.ok) nextPuzzle(); }, 700);
    return;
  }
  S.feedback = { ok: false, msg: 'The values do not match the contracts. Each percent of the chest must be paid.' };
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
  hideSplit();
  S.misses += 1;
  S.streak = 0;
  S.revealed = true;
  S.feedback = { ok: false, gaveUp: true };
  if (isRush()) S.crunchPts = S.score;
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
  cancelAnimationFrame(S._raf);
  S.screen = 'complete';
  const total = isRush() ? TABLES * CRUNCH_MAX : TABLES;
  S._final = { score: S.score, total: total, stars: starsFrom(S.score, total) };
  render();
  api.scores.submit({
    game_id: 'algebra',
    level_id: 'pct-share',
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
  S.index += 1;
  if (S.index >= TABLES) { finishRun(); return; }
  resetTable();
  S.questStarted = Date.now();
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  bindBoard();
  renderFb();
  drawBoard();
  if (isRush()) tickCrunch();
}

function startRun(kind) {
  cancelAnimationFrame(S._raf);
  S.runKind = kind;
  S.screen = 'play';
  S.deck = G.makeDeck(kind === 'hard', Date.now() & 0xfffffff).deck;
  S.index = 0;
  S.score = 0;
  S.crunchPts = 0;
  S.misses = 0;
  S.attempts = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  resetTable();
  S.questStarted = Date.now();
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  bindBoard();
  renderFb();
  drawBoard();
  if (isRush()) tickCrunch();
}

function renderComplete() {
  const f = S._final || { score: 0, total: TABLES, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  const unit = isRush() ? ' pts' : ' quests paid';
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">The chest is empty.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + unit + '</p>' + save + ach +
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
      if (isRush()) tickCrunch();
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
  if (act === 'menu') { cancelAnimationFrame(S._raf); hideSplit(); S.screen = 'menu'; render(); return; }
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
  if (act === 'split-cancel') { hideSplit(); return; }
  if (act === 'split-ok') { applySplit(); return; }
});

document.addEventListener('keydown', function (e) {
  if (!S.split) return;
  if (e.key === 'Enter') { e.preventDefault(); applySplit(); }
  if (e.key === 'Escape') hideSplit();
});

render();
