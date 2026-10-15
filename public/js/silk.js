'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const OPS = SilkGen.OPS;

const _seenKey = 'silk-court-seen';
const _seenCourt = (function () {
  try { return sessionStorage.getItem(_seenKey) === '1'; } catch (e) { return false; }
})();
function markCourtSeen() {
  try { sessionStorage.setItem(_seenKey, '1'); } catch (e) { /* ignore */ }
}

let S = {
  screen: (_playMode === 'journey' && !_seenCourt) ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: (_playMode === 'journey' && !_seenCourt) ? 'classic' : null,
  deck: [],
  index: 0,
  fills: [],
  held: null,
  feedback: null,
  score: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  rushLeft: 60,
  rushTimer: null,
  survTimer: null,
};

function clearTimers() {
  clearInterval(S.rushTimer);
  clearTimeout(S.survTimer);
}

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    '<button class="btn btn-secondary" data-action="dict">Archnological dictionary</button>' +
    (S.screen !== 'menu' ? '<button class="btn btn-secondary" data-action="menu">Modes</button>' : '') +
    (extra || '') +
    '</div>';
}

function currentPuzzle() { return S.deck[S.index]; }

function bitTile(v, opts) {
  opts = opts || {};
  const cls = v ? 't' : 'f';
  const lab = v ? 'T' : 'F';
  const hold = opts.held === lab ? ' held' : '';
  const drag = opts.drag ? ' draggable="true" data-bit="' + lab + '" data-source="palette"' : '';
  return '<div class="tile tf ' + cls + hold + '"' + drag +
    (opts.pick ? ' data-action="hold" data-bit="' + lab + '"' : '') + '>' + lab +
    '<div class="cap">' + (v ? 'true silk' : 'false silk') + '</div></div>';
}

function tokenStrip(pz) {
  const toks = SilkGen.tokens(pz.formula);
  return '<div class="formula-static">' + toks.map(function (t) {
    if (t === 'lparen' || t === 'rparen') return '<div class="tile tile-paren">' + (t === 'lparen' ? '(' : ')') + '</div>';
    const op = OPS.find(function (o) { return o.id === t; });
    if (op) return '<div class="tile tile-op"><div class="glyph">' + op.glyph + '</div><div class="cap">' + op.label + '</div></div>';
    const atom = pz.pair[t];
    return '<div class="tile">' + SilkSprites.glyphHtml(atom.glyph, 3) + '<div class="cap">' + atom.name + '</div></div>';
  }).join('') + '</div>';
}

function lexiconHtml(pz, withBits) {
  return '<div class="lexicon">' + ['P', 'Q'].map(function (k) {
    const a = pz.pair[k];
    const bit = withBits && pz.env
      ? '<span class="bit ' + (pz.env[k] ? 't' : 'f') + '">' + (pz.env[k] ? 'T' : 'F') + '</span>'
      : '';
    return '<div class="lex-item">' + SilkSprites.glyphHtml(a.glyph, 3) +
      '<span><strong>' + a.name + '</strong>' + bit + '</span></div>';
  }).join('') + '</div>';
}

function renderMenu() {
  return '<div class="silk-hero">' +
    '<div class="silk-cast">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
      SilkSprites.spiderHtml('purple', 4) +
    '</div>' +
    '<div><h1>🕷️ Spider Kingdom</h1>' +
    '<p>Silk-folk do not say P and Q. Each thread is a symbol — a star, a moon, a web — and each is true silk or false silk. A ruling is a truth table in miniature.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>How they speak</h3><p>Two symbols, T or F, one or two connectives.</p></button>' +
      '<button class="mode-card dict" data-action="dict"><div class="mc-icon">📜</div><h3>Archnological dictionary</h3><p>Identity, De Morgan, absorption — the ten silk laws.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="classic"><div class="mc-icon">⚖️</div><h3>Classic</h3><p>20 rulings. One spider, two symbols, is the formula true silk?</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="disputes"><div class="mc-icon">▦</div><h3>Disputes</h3><p>Four spiders, four pairings. Drag T and F onto the table.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="rush"><div class="mc-icon">⏱️</div><h3>Rush</h3><p>One minute of rulings.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="survival"><div class="mc-icon">💀</div><h3>Survival</h3><p>One wrong ruling ends the audience.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Classic' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<div class="silk-cast" style="margin-bottom:12px">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    SilkSprites.spiderHtml('teal', 4) + '</div>' +
    '<h2>Named threads</h2>' +
    '<div class="speech">The court: “We do not hiss P. Read the mark. Each mark is silk or it is not.”</div>' +
    '<p>A statement here is a <strong>symbol</strong> — a star, a moon, a fang. Speakers may nickname a mark, but the law-book writes only the glyph. For any one speaker it is true or false, never both.</p>';
}

function lesson1() {
  return '<h2>One voice, one row</h2>' +
    '<p>Classic, Rush, and Survival give you <strong>one spider</strong>. You see whether each glyph holds. Then a formula with one or two of Arachneed’s words. Rule it T or F.</p>' +
    '<p style="margin-top:10px;color:var(--muted)">Rank is unchanged: ¬, then ∧, then ∨, then → and ↔. Parentheses still bind a flip to a pair.</p>';
}

function lesson2() {
  return '<h2>Disputes — the full table</h2>' +
    '<p>Four silk-folk take the stand. Between them they cover every pairing: TT, TF, FT, FF — though not in that order, and never said as letters.</p>' +
    '<p style="margin-top:10px">Drag <strong>true silk (T)</strong> or <strong>false silk (F)</strong> into the ruling column. The dictionary of laws is always open if a glyph-flip looks like De Morgan’s tongue.</p>';
}

function dictToken(tok) {
  if (tok === 'lparen' || tok === 'rparen') {
    return '<div class="tile tile-paren">' + (tok === 'lparen' ? '(' : ')') + '</div>';
  }
  if (tok === 'T' || tok === 'F') {
    return '<div class="tile tf ' + (tok === 'T' ? 't' : 'f') + '">' + tok + '</div>';
  }
  if (tok === 'equiv') {
    return '<div class="tile tile-op"><div class="glyph">⇔</div><div class="cap">same</div></div>';
  }
  const op = OPS.find(function (o) { return o.id === tok; });
  if (op) return '<div class="tile tile-op"><div class="glyph">' + op.glyph + '</div><div class="cap">' + op.label + '</div></div>';
  return '<div class="tile">' + SilkSprites.glyphHtml(tok, 2) + '</div>';
}

function renderDict() {
  const key = (SilkDict.ATOMS || []).map(function (g) {
    return '<div class="dict-key-item">' + SilkSprites.glyphHtml(g, 3) + '</div>';
  }).join('');
  const cards = SilkDict.LAWS.map(function (law) {
    const lines = law.lines.map(function (line) {
      return '<div class="dict-line">' + line.map(dictToken).join('') + '</div>';
    }).join('');
    return '<div class="dict-law"><h3>' + law.name + '</h3>' + lines + '<p>' + law.gloss + '</p></div>';
  }).join('');
  return hud() + '<div class="dict-card"><h2>Archnological dictionary</h2>' +
    '<p style="color:var(--muted)">Laws are written in glyphs, not nicknames. T is tautology (always true silk). F is contradiction (always false).</p>' +
    '<div class="dict-key">' + key +
      '<div class="tile tf t">T</div><div class="tile tf f">F</div></div>' +
    '<div class="dict-grid">' + cards + '</div>' +
    '<div class="toolbar"><button class="btn btn-primary" data-action="dict-close">Close the book</button></div></div>';
}

function startRun(kind) {
  clearTimers();
  S.runKind = kind;
  S.screen = 'play';
  S.index = 0;
  S.fills = [null, null, null, null];
  S.held = null;
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.rushLeft = 60;
  S._saved = null;
  S._achs = [];
  if (kind === 'classic') S.deck = SilkGen.makeClassicDeck(Date.now() & 0xfffffff).deck;
  else if (kind === 'disputes') S.deck = SilkGen.makeDisputeDeck(Date.now() & 0xfffffff).deck;
  else S.deck = SilkGen.makeEvalDeck(80, Date.now() & 0xfffffff).deck;
  if (kind === 'rush') {
    S.rushTimer = setInterval(function () {
      S.rushLeft -= 1;
      if (S.rushLeft <= 0) { S.rushLeft = 0; finishRun(); return; }
      const t = document.getElementById('rushTimer');
      if (t) t.textContent = S.rushLeft + 's';
    }, 1000);
  }
  render();
}

function renderEval(pz) {
  const locked = !!S.feedback;
  return lexiconHtml(pz, true) + tokenStrip(pz) +
    (locked ? '' : '<div class="judge-tf">' +
      '<button class="t" data-action="eval" data-bit="T">True silk</button>' +
      '<button class="f" data-action="eval" data-bit="F">False silk</button></div>');
}

function renderTable(pz) {
  const p = pz.pair.P, q = pz.pair.Q;
  const rows = pz.rows.map(function (r, i) {
    const fill = S.fills[i];
    const inner = fill == null ? '<span style="color:var(--muted)">drop T / F</span>'
      : bitTile(fill === 'T', {});
    return '<tr>' +
      '<td class="who">' + SilkSprites.spiderHtml(r.tint, 2) + ' <strong>' + r.spider + '</strong></td>' +
      '<td>' + (r.P ? 'T' : 'F') + '</td>' +
      '<td>' + (r.Q ? 'T' : 'F') + '</td>' +
      '<td class="drop-cell" data-drop="cell" data-cell="' + i + '">' + inner + '</td>' +
      '</tr>';
  }).join('');
  return lexiconHtml(pz, false) + tokenStrip(pz) +
    (S.feedback ? '' : '<div class="tf-row">' + bitTile(true, { drag: true, pick: true, held: S.held }) +
      bitTile(false, { drag: true, pick: true, held: S.held }) + '</div>') +
    '<table class="silk-table"><thead><tr>' +
      '<th>Voice</th><th>' + SilkSprites.glyphHtml(p.glyph, 2) + ' ' + p.name + '</th>' +
      '<th>' + SilkSprites.glyphHtml(q.glyph, 2) + ' ' + q.name + '</th>' +
      '<th>Ruling</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    (S.feedback ? '' : '<div class="toolbar"><button class="btn btn-secondary" data-action="clear-fills">Clear</button>' +
      '<button class="btn btn-primary" data-action="check-table">Check table</button></div>');
}

function renderPlay() {
  const pz = currentPuzzle();
  const titles = { classic: 'Classic', rush: 'Rush', survival: 'Survival', disputes: 'Disputes' };
  const n = S.index + 1;
  const sub = S.runKind === 'classic' ? 'Ruling ' + n + ' of 20 · ✓ ' + S.score
    : S.runKind === 'disputes' ? 'Table ' + n + ' of 8 · ✓ ' + S.score
    : S.runKind === 'rush' ? '✓ ' + S.score + ' · ' + S.total + ' judged'
    : 'Streak ' + S.score + ' · one miss ends it';
  const extra = S.runKind === 'rush' ? '<div class="timer" id="rushTimer">' + S.rushLeft + 's</div>'
    : S.runKind === 'survival' ? '<div>❤️</div>' : '';
  const speaker = pz.kind === 'eval'
    ? SilkSprites.spiderHtml(pz.tint, 3)
    : SilkSprites.spiderHtml('purple', 3);
  let fb = '';
  if (S.feedback) {
    const ok = S.feedback === 'ok';
    fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'The court accepts. ' : 'The silk snaps. ') + pz.explain + '</div>';
    if (S.runKind === 'classic' || S.runKind === 'disputes') {
      fb += '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next</button></div>';
    }
  }
  const body = pz.kind === 'table' ? renderTable(pz) : renderEval(pz);
  const claim = pz.kind === 'eval' ? pz.text + ' ' + pz.ask : pz.ask;
  return '<div class="silk-hero">' +
    '<div class="silk-cast">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) + speaker +
    '</div>' +
    '<div><h1>🕷️ ' + titles[S.runKind] + '</h1><p>' + sub + '</p></div>' + extra +
    '</div>' + hud() +
    '<div class="claim"><h4>Silk court</h4><p>' + claim + '</p></div>' +
    body + fb;
}

function starsFrom(score, total, kind) {
  if (kind === 'survival') {
    if (score >= 10) return 3;
    if (score >= 5) return 2;
    return 1;
  }
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}

function finishRun() {
  clearTimers();
  markCourtSeen();
  S.screen = 'complete';
  let total = S.total || 1;
  if (S.runKind === 'classic') total = 20;
  if (S.runKind === 'disputes') total = 8;
  if (S.runKind === 'survival') total = Math.max(S.score + (S.feedback === 'bad' ? 1 : 0), 1);
  S._final = { score: S.score, total: total, stars: starsFrom(S.score, total, S.runKind) };
  render();
  api.scores.submit({
    game_id: 'logic',
    level_id: 'log-truthtable',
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

function renderComplete() {
  const f = S._final || { score: 0, total: 0, stars: 1 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--green)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  const title = S.runKind === 'rush' ? 'The lamps gutter.'
    : S.runKind === 'survival' ? 'The audience is over.'
    : S.runKind === 'disputes' ? 'The four voices rest.' : 'The court is quiet.';
  const scoreLine = S.runKind === 'survival'
    ? '<p>' + f.score + ' ruling' + (f.score === 1 ? '' : 's') + ' before the miss</p>'
    : '<p>' + f.score + ' / ' + f.total + ' correct</p>';
  return '<div class="complete-card">' +
    '<div class="silk-cast" style="justify-content:center">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
      SilkSprites.spiderHtml('amber', 4) +
    '</div>' +
    '<h2 style="margin-top:10px">' + title + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    scoreLine +
    (S.runKind === 'classic' ? '<p style="color:var(--muted)">The four voices are waiting. Disputes is the full table.</p>' : '') +
    save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      (S.runKind === 'classic'
        ? '<button class="btn btn-secondary" data-action="again">Classic again</button>' +
          '<button class="btn btn-primary" data-action="start" data-kind="disputes">The disputes</button>'
        : '<button class="btn btn-primary" data-action="again">Play again</button>') +
    '</div></div>';
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'dict') app.innerHTML = renderDict();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
  SilkSprites.hydrate(app);
}

function growDeck() {
  if (S.runKind === 'disputes') return;
  if (S.index >= S.deck.length - 2) {
    S.deck = S.deck.concat(SilkGen.makeEvalDeck(40, Date.now() & 0xfffffff).deck);
  }
}

function judge(ok) {
  S.total += 1;
  if (ok) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    S.feedback = 'ok';
  } else {
    S.streak = 0;
    S.feedback = 'bad';
  }
  if (S.runKind === 'survival' && !ok) {
    render();
    S.survTimer = setTimeout(finishRun, 900);
    return;
  }
  if (S.runKind === 'rush' || (S.runKind === 'survival' && ok)) {
    S.index += 1;
    S.fills = [null, null, null, null];
    S.held = null;
    S.feedback = null;
    growDeck();
    render();
    return;
  }
  render();
}

function nextPuzzle() {
  S.index += 1;
  S.fills = [null, null, null, null];
  S.held = null;
  S.feedback = null;
  const cap = S.runKind === 'disputes' ? 8 : 20;
  if (S.index >= cap) finishRun();
  else render();
}

function checkTable() {
  const pz = currentPuzzle();
  if (S.fills.some(function (x) { return x == null; })) return;
  const ok = pz.rows.every(function (r, i) { return S.fills[i] === (r.val ? 'T' : 'F'); });
  judge(ok);
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action], [data-drop="cell"]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearTimers(); window.location.href = _backHref; return; }
  if (act === 'menu') { clearTimers(); markCourtSeen(); S.screen = 'menu'; render(); return; }
  if (act === 'dict') { S._from = S.screen; S.screen = 'dict'; render(); return; }
  if (act === 'dict-close') { S.screen = S._from || 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < 2) { S.lessonPage += 1; render(); }
    else {
      markCourtSeen();
      if (_playMode === 'journey') startRun('classic');
      else { S.screen = 'menu'; render(); }
    }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'next') { nextPuzzle(); return; }
  if (S.feedback) return;
  if (act === 'eval') {
    const pz = currentPuzzle();
    judge((el.dataset.bit === 'T') === pz.answer);
    return;
  }
  if (act === 'hold') { S.held = el.dataset.bit; render(); return; }
  if (act === 'clear-fills') { S.fills = [null, null, null, null]; render(); return; }
  if (act === 'check-table') { checkTable(); return; }
  if (el.dataset.drop === 'cell' && S.held) {
    S.fills[Number(el.dataset.cell)] = S.held;
    render();
  }
});

document.addEventListener('dragstart', function (e) {
  const t = e.target.closest('[data-bit][data-source="palette"]');
  if (!t) return;
  e.dataTransfer.setData('text/plain', t.dataset.bit);
  S.held = t.dataset.bit;
});
document.addEventListener('dragover', function (e) {
  const z = e.target.closest('[data-drop="cell"]');
  if (!z) return;
  e.preventDefault();
  z.classList.add('hot');
});
document.addEventListener('dragleave', function (e) {
  const z = e.target.closest('[data-drop="cell"]');
  if (z) z.classList.remove('hot');
});
document.addEventListener('drop', function (e) {
  const z = e.target.closest('[data-drop="cell"]');
  if (!z || S.feedback) return;
  e.preventDefault();
  const bit = e.dataTransfer.getData('text/plain') || S.held;
  if (!bit) return;
  S.fills[Number(z.dataset.cell)] = bit;
  render();
});

render();
