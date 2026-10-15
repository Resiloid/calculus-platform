'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const OPS = KerfuffleGen.OPS;

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'classic' : null,
  deck: [],
  index: 0,
  slots: [],
  feedback: null,
  score: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  rushLeft: 60,
  rushTimer: null,
};

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function atomTile(id, name, where) {
  return '<div class="tile' + (where === 'formula' ? ' in-formula' : '') + '" draggable="true" data-token="' + id +
    '" data-source="' + where + '">' +
    KerfuffleSprites.atomCanvasHtml(id, 3) +
    '<div class="cap">' + name + '</div></div>';
}

function opTile(op, where) {
  return '<div class="tile tile-op' + (where === 'formula' ? ' in-formula' : '') + '" draggable="true" data-token="' + op.id +
    '" data-source="' + where + '">' +
    '<div class="glyph">' + op.glyph + '</div><div class="cap">' + op.label + '</div></div>';
}

function tokenTile(token, where) {
  const op = OPS.find(function (o) { return o.id === token; });
  if (op) return opTile(op, where);
  const pz = currentPuzzle();
  const lex = (pz && pz.lexicon) || [];
  const a = lex.find(function (x) { return x.id === token; });
  return atomTile(token, a ? a.name : token, where);
}

function currentPuzzle() {
  return S.deck[S.index];
}

function matches(slots, answer) {
  if (slots.join('\0') === answer.join('\0')) return true;
  if (slots.length === 3 && answer.length === 3) {
    const op = answer[1];
    if ((op === 'and' || op === 'or' || op === 'iff') &&
        slots[1] === op && slots[0] === answer[2] && slots[2] === answer[0]) return true;
  }
  return false;
}

function renderMenu() {
  return '<div class="kf-hero">' +
    '<div class="kf-cast">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
      KerfuffleSprites.npcCanvasHtml(4) +
    '</div>' +
    '<div><h1>🕸️ Quest Board Kerfuffle</h1>' +
    '<p><strong>Arachneed</strong> wants every posting on the board, but he cannot read the letters. He speaks only in connectives. Translate each notice into his language.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>Arachneed’s language</h3><p>¬ ∧ ∨ → ↔ — not, and, or, then, if and only if.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="classic"><div class="mc-icon">📋</div><h3>Classic</h3><p>20 notices. Drag pictures and connectives into the formula he can read.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="rush"><div class="mc-icon">⏱️</div><h3>Rush</h3><p>He already ran off. Translate as many as you can in one minute.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (S.lessonPage >= 2 ? (_playMode === 'journey' ? 'Start Classic' : 'Got it') : 'Next') +
      '</button>' +
    '</div></div>';
}

function lesson0() {
  return '<div class="kf-cast" style="margin-bottom:12px">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    KerfuffleSprites.npcCanvasHtml(4) +
    '</div>' +
    '<h2>The board is a mess</h2>' +
    '<div class="speech">Arachneed: “The letters swim. Give me pictures. Give me my words. Then I hunt.”</div>' +
    '<p>Each quest notice is ordinary English. Arachneed only sees <strong>atoms</strong> (a boar for a hide-quest, a coin pile for the reward) and <strong>connectives</strong> — the five words of his language.</p>';
}

function lesson1() {
  const cards = OPS.map(function (op) {
    const gloss = {
      not:  'Flip a claim. “It is not the case that…”',
      and:  'Both. Hides <em>and</em> gold.',
      or:   'At least one. Hides <em>or</em> pike.',
      impl: 'If this, then that. Hides, <em>then</em> gold.',
      iff:  'Exactly when. Gold <em>if and only if</em> hides.',
    };
    return '<div class="op-card"><div class="glyph">' + op.glyph + '</div><h3>' + op.label + '</h3><p>' + gloss[op.id] + '</p></div>';
  }).join('');
  return '<h2>Arachneed’s language</h2>' +
    '<p style="color:var(--muted)">Five glyphs. That is the whole tongue.</p>' +
    '<div class="ops-grid">' + cards + '</div>';
}

function lesson2() {
  return '<h2>A worked notice</h2>' +
    '<div class="notice"><h4>Pinned to the board</h4><p>If you bring 5 boar hides then you will get 7 gold.</p></div>' +
    '<div class="lexicon">' +
      '<div class="lex-item">' + KerfuffleSprites.atomCanvasHtml('boar', 3) + '<span><strong>Boar</strong> — you bring 5 boar hides</span></div>' +
      '<div class="lex-item">' + KerfuffleSprites.atomCanvasHtml('gold', 3) + '<span><strong>Gold</strong> — you receive 7 gold</span></div>' +
    '</div>' +
    '<p>Drag the pictures and the connective into order:</p>' +
    '<div class="example-row">' +
      atomTile('boar', 'Boar', 'demo') +
      opTile(OPS.find(function (o) { return o.id === 'impl'; }), 'demo') +
      atomTile('gold', 'Gold', 'demo') +
    '</div>' +
    '<p style="color:var(--muted)">That is P → Q. “Q if P” is the same arrow. “P only if Q” is also P → Q. Do not reverse the arrow unless the English does.</p>';
}

function startClassic() {
  clearInterval(S.rushTimer);
  const pack = KerfuffleGen.makeClassicDeck(Date.now() & 0xfffffff);
  S.runKind = 'classic';
  S.screen = 'play';
  S.deck = pack.deck;
  S.index = 0;
  S.slots = [];
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  render();
}

function startRush() {
  const pack = KerfuffleGen.makeDeck(80, Date.now() & 0xfffffff);
  S.runKind = 'rush';
  S.screen = 'play';
  S.deck = pack.deck;
  S.index = 0;
  S.slots = [];
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.rushLeft = 60;
  S._saved = null;
  S._achs = [];
  clearInterval(S.rushTimer);
  S.rushTimer = setInterval(function () {
    S.rushLeft -= 1;
    if (S.rushLeft <= 0) {
      S.rushLeft = 0;
      clearInterval(S.rushTimer);
      finishRun();
      return;
    }
    const t = document.getElementById('rushTimer');
    if (t) t.textContent = S.rushLeft + 's';
  }, 1000);
  render();
}

function lexiconHtml(pz) {
  return '<div class="lexicon">' + pz.lexicon.map(function (a) {
    return '<div class="lex-item">' + KerfuffleSprites.atomCanvasHtml(a.id, 3) +
      '<span><strong>' + a.name + '</strong> — ' + a.clause + '</span></div>';
  }).join('') + '</div>';
}

function formulaHtml() {
  const inner = S.slots.length
    ? S.slots.map(function (t, i) {
        return '<div class="tile-wrap" data-slot="' + i + '">' + tokenTile(t, 'formula') + '</div>';
      }).join('')
    : '<div class="hint">Drag atoms and connectives here — or tap them below.</div>';
  return '<div class="formula-strip" data-drop="formula">' + inner + '</div>';
}

function paletteHtml(pz) {
  const atoms = pz.lexicon.map(function (a) { return atomTile(a.id, a.name, 'palette'); }).join('');
  const ops = OPS.map(function (op) { return opTile(op, 'palette'); }).join('');
  return '<div class="palette">' +
    '<h4>Quest pictures</h4><div class="palette-row">' + atoms + '</div>' +
    '<h4>Arachneed’s words</h4><div class="palette-row">' + ops + '</div>' +
    '</div>';
}

function renderPlay() {
  const pz = currentPuzzle();
  const n = S.index + 1;
  const title = S.runKind === 'rush' ? 'Rush' : 'Classic';
  const sub = S.runKind === 'rush'
    ? '✓ ' + S.score + ' correct · ' + S.total + ' translated'
    : 'Notice ' + n + ' of 20 · ✓ ' + S.score;
  const timer = S.runKind === 'rush' ? '<div class="timer" id="rushTimer">' + S.rushLeft + 's</div>' : '';
  let fb = '';
  if (S.feedback) {
    const ok = S.feedback === 'ok';
    fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' +
      (ok ? 'Arachneed clicks. ' : 'He tilts his head. ') + pz.explain +
      '</div><div class="toolbar"><button class="btn btn-primary" data-action="next">Next notice</button></div>';
  }
  const tools = S.feedback ? '' : (
    '<div class="toolbar">' +
      '<button class="btn btn-secondary" data-action="undo">Undo</button>' +
      '<button class="btn btn-secondary" data-action="clear">Clear</button>' +
      '<button class="btn btn-primary" data-action="check">Check</button>' +
    '</div>'
  );
  return '<div class="kf-hero">' +
    '<div class="kf-cast">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
      KerfuffleSprites.npcCanvasHtml(3) +
    '</div>' +
    '<div><h1>🕸️ ' + title + '</h1><p>' + sub + '</p></div>' + timer +
    '</div>' + hud() +
    '<div class="notice"><h4>Pinned to the board</h4><p>' + pz.text + '</p></div>' +
    lexiconHtml(pz) +
    formulaHtml() +
    (S.feedback ? '' : paletteHtml(pz)) +
    tools + fb;
}

function starsFrom(score, total) {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}

function finishRun() {
  clearInterval(S.rushTimer);
  S.screen = 'complete';
  const total = S.runKind === 'classic' ? 20 : (S.total || 1);
  const score = S.score;
  S._final = { score: score, total: total, stars: starsFrom(score, total) };
  render();
  api.scores.submit({
    game_id: 'logic',
    level_id: 'log-connectives',
    score: score,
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
  const title = S.runKind === 'rush' ? 'He already left.' : 'The board is clear.';
  return '<div class="complete-card">' +
    '<div class="kf-cast" style="justify-content:center">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
      KerfuffleSprites.npcCanvasHtml(4) +
    '</div>' +
    '<h2 style="margin-top:10px">' + title + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' correct</p>' + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      (_playMode === 'practice' ? '<button class="btn btn-secondary" data-action="menu">Modes</button>' : '') +
      '<button class="btn btn-primary" data-action="again">Play again</button>' +
    '</div></div>';
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
  KerfuffleSprites.hydrate(app);
}

function addToken(id) {
  if (S.feedback || S.screen !== 'play') return;
  if (S.slots.length >= 6) return;
  S.slots.push(id);
  if (S.runKind === 'rush') {
    const pz = currentPuzzle();
    if (S.slots.length === pz.answer.length) {
      submitSlots();
      return;
    }
  }
  render();
}

function removeSlot(i) {
  if (S.feedback) return;
  S.slots.splice(i, 1);
  render();
}

function submitSlots() {
  if (!S.slots.length) return;
  const pz = currentPuzzle();
  const ok = matches(S.slots, pz.answer);
  S.total += 1;
  if (ok) {
    S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
  } else {
    S.streak = 0;
  }
  if (S.runKind === 'rush') {
    S.index += 1;
    S.slots = [];
    S.feedback = null;
    if (S.index >= S.deck.length) {
      const more = KerfuffleGen.makeDeck(40, Date.now() & 0xfffffff);
      S.deck = S.deck.concat(more.deck);
    }
    render();
    return;
  }
  S.feedback = ok ? 'ok' : 'bad';
  render();
}

function nextClassic() {
  S.index += 1;
  S.slots = [];
  S.feedback = null;
  if (S.index >= 20) finishRun();
  else render();
}

let _dragCopy = false;

document.addEventListener('click', function (e) {
  if (_dragCopy) { _dragCopy = false; return; }
  const el = e.target.closest('[data-action], [data-token], [data-slot]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearInterval(S.rushTimer); window.location.href = _backHref; return; }
  if (act === 'menu') { clearInterval(S.rushTimer); S.screen = 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < 2) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startClassic();
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') {
    if (el.dataset.kind === 'rush') startRush();
    else startClassic();
    return;
  }
  if (act === 'again') {
    if (S.runKind === 'rush') startRush();
    else startClassic();
    return;
  }
  if (act === 'undo') {
    if (!S.feedback) { S.slots.pop(); render(); }
    return;
  }
  if (act === 'clear') {
    if (!S.feedback) { S.slots = []; render(); }
    return;
  }
  if (act === 'check') { if (!S.feedback) submitSlots(); return; }
  if (act === 'next') { nextClassic(); return; }

  if (el.dataset.source === 'palette' && el.dataset.token) {
    addToken(el.dataset.token);
    return;
  }
  if (el.dataset.source === 'formula' || el.dataset.slot != null) {
    const wrap = el.closest('[data-slot]');
    if (wrap) removeSlot(Number(wrap.dataset.slot));
  }
});

document.addEventListener('dragstart', function (e) {
  const t = e.target.closest('[data-token]');
  if (!t || t.dataset.source !== 'palette') return;
  _dragCopy = true;
  e.dataTransfer.setData('text/plain', t.dataset.token);
  e.dataTransfer.effectAllowed = 'copy';
});

document.addEventListener('dragover', function (e) {
  if (e.target.closest('[data-drop="formula"]')) {
    e.preventDefault();
    e.target.closest('[data-drop="formula"]').classList.add('hot');
  }
});

document.addEventListener('dragleave', function (e) {
  const z = e.target.closest('[data-drop="formula"]');
  if (z) z.classList.remove('hot');
});

document.addEventListener('drop', function (e) {
  const z = e.target.closest('[data-drop="formula"]');
  if (!z) return;
  e.preventDefault();
  z.classList.remove('hot');
  const tok = e.dataTransfer.getData('text/plain');
  if (tok) addToken(tok);
});

if (_playMode === 'journey') render();
else render();
