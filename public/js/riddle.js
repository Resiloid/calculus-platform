'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/valley.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Valley' : '← Practice';
const _levelId   = _params.get('level') || 'eq-words';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = RiddleGen;
const TOTAL = 6;
const LIVES = 3;
const ENDLESS_MARK = 15;
const OPS = [
  { type: 'op', op: '+', lab: '+' },
  { type: 'op', op: '-', lab: '−' },
  { type: 'op', op: '*', lab: '×' },
  { type: 'op', op: '/', lab: '÷' },
  { type: 'op', op: '=', lab: '=' },
  { type: 'lp', lab: '(' },
  { type: 'rp', lab: ')' },
  { type: 'pow2', lab: '²' },
];
const ISO_OPS = [
  { id: 'add', mark: '+' },
  { id: 'sub', mark: '−' },
  { id: 'mul', mark: '×' },
  { id: 'div', mark: '÷' },
  { id: 'sqrt', mark: '√' },
];

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'story' : null,
  deck: [],
  index: 0,
  used: [],
  field: [],
  cursor: 1,
  selected: null,
  phase: 'assemble',
  eq: null,
  isoOp: 'sub',
  isoVal: null,
  clean: true,
  score: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  feedback: null,
  assembled: false,
  solved: false,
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

function wandererHtml() {
  return '<div class="wanderer" title="The lone wanderer" aria-hidden="true">' +
    '<div class="cloak"></div><div class="hood"></div><div class="face"></div><div class="staff"></div>' +
    '</div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🎭 Riddler Beyond the Mists</h1>' +
    '<p>Past the hoard a voice asks in fog. Read the riddle. Drag counts from the text into the <b>mind field</b> — “21 apples” becomes 21. Seat the operations. When the writing is the story’s equation, isolate <b>x</b>.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The riddle</h3><p>Why a count in words is a number in the field, and how both faces still isolate x.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="story"><div class="mc-icon">🎭</div><h3>Riddles</h3><p>Six riddles. Linear and quadratic. First-try writings and isolations score.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="endless"><div class="mc-icon">∞</div><h3>Endless</h3><p>The voice never stops. Score is true riddles. Three misses end the run. 15 earns a keeper mark.</p></button>' +
    '</div>';
}

function lesson0() {
  return '<h2>Beyond the hoard</h2>' +
    '<div class="wander-row">' + wandererHtml() +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '</div>' +
    '<p class="lesson-lead">The chest is open. Further on, a hooded asker waits in the last mist. <em>“I do not write signs. I speak them. You must hear a number, then write it.”</em></p>' +
    '<p>Every riddle hides a linear or quadratic equation. The unknown starts in the mind field as <b>x of something</b> — x of apples, x of paces.</p>';
}

function lesson1() {
  return '<h2>The mind field</h2>' +
    '<p class="lesson-lead">The field begins empty except for x. Drag a count from the text. “21 apples” — drag <b>21</b> or <b>apples</b> — and the field receives <b>21</b>.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Build the writing</strong><span>Seat +, −, ×, ÷, =, brackets, and ² around x until both faces name the same story.</span></div>' +
      '<div class="sym-card"><strong>Then isolate</strong><span>The field becomes a sign. The same change lands on both faces until it reads x = a number.</span></div>' +
    '</div>' +
    '<p>A scrap that is not a count has no number. Do not seat it. A false writing, or a change that thickens the fog, is a miss.</p>';
}

function lesson2() {
  return '<h2>Six voices, then endless</h2>' +
    '<p class="lesson-lead">Six riddles on this stop. Some are simple: x + 5 = 21. Some are squares: x² = 36, or (x + 2)² = 49. Endless keeps asking; three misses close the mist. Fifteen true riddles earn Riddle Keeper.</p>' +
    '<p>The number you isolate must be the wanderer’s count — the x the story asked for.</p>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Ask the riddler' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function trailHtml() {
  if (isEndless()) {
    const lives = [];
    for (let i = 0; i < LIVES; i++) {
      lives.push('<div class="waystone ' + (i < livesLeft() ? 'now' : 'lost') + '" title="life"><div class="ws-gem"></div></div>');
    }
    return '<div class="trail-row endless">' +
      '<div class="lives-row">' + lives.join('') + '</div>' +
      '<div class="endless-count">True riddles · <b>' + S.score + '</b></div>' +
      '<div class="treasure-mark' + (S.score >= ENDLESS_MARK ? ' lit' : '') + '">✨</div>' +
      '</div>';
  }
  const stones = [];
  for (let i = 0; i < TOTAL; i++) {
    const cls = i < S.index ? 'done' : (i === S.index ? 'now' : '');
    stones.push('<div class="waystone ' + cls + '"><div class="ws-gem"></div><div class="ws-n">' + (i + 1) + '</div></div>');
  }
  return '<div class="trail-row">' +
    '<div class="trail-line-mini"></div>' +
    stones.join('') +
    '</div>';
}

function fbHtml() {
  if (!S.feedback) return '';
  return '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.msg + '</div>';
}

function storyHtml(pz) {
  return pz.parts.map(function (p) {
    if (p.bit) {
      return '<button class="riddle-bit" data-value="' + p.value + '">' + p.text + '</button>';
    }
    return '<span>' + p.t + '</span>';
  }).join('');
}

function fieldHtml() {
  const parts = [];
  for (let i = 0; i <= S.field.length; i++) {
    parts.push('<span class="mind-gap' + (S.cursor === i ? ' cur' : '') + (S.selected ? ' want' : '') + '" data-gap="' + i + '"></span>');
    if (i >= S.field.length) break;
    const tok = S.field[i];
    const locked = tok.type === 'x';
    parts.push(
      '<span class="mind-chip' + (locked ? ' locked' : '') + '" data-tok="' + i + '" data-field-i="' + i + '">' +
        (locked ? '<span class="x-lab">' + puzzle().unknown + '</span>' : G.tokenLabel(tok)) +
        (locked ? '' : '<button class="chip-x" data-action="drop-tok" data-i="' + i + '" aria-label="remove">×</button>') +
      '</span>'
    );
  }
  return '<div class="mind-field" id="mindField" data-well="field">' +
    '<div class="mind-lab">Mind field · drag chips to slide them</div>' +
    '<div class="mind-row">' + parts.join('') + '</div>' +
    '</div>';
}

function assembleHtml(pz) {
  const parsed = G.parseTokens(S.field);
  const okWrite = parsed && G.matchesTarget(parsed, pz.target);
  const scraps = (pz.decoys || []).map(function (n) {
    return '<button class="riddle-bit scrap" data-value="' + n + '" data-decoy="1">' + n + '</button>';
  }).join('');
  const ops = OPS.map(function (o) {
    const sel = S.selected && S.selected.kind === 'op' && S.selected.lab === o.lab ? ' selected' : '';
    return '<button class="op-chip' + sel + '" data-op-lab="' + o.lab + '">' + o.lab + '</button>';
  }).join('');
  return '<div class="riddle-text">' + storyHtml(pz) + '</div>' +
    (scraps ? '<div class="scrap-row"><span class="scrap-lab">Mist scraps</span>' + scraps + '</div>' : '') +
    fieldHtml() +
    '<div class="op-tray">' + ops + '</div>' +
    '<div class="play-actions">' +
      '<button class="btn btn-secondary" data-action="clear-field">Clear field</button>' +
      '<button class="btn btn-primary" data-action="seal"' + (okWrite ? '' : ' disabled') + '>The writing holds</button>' +
    '</div>' +
    (okWrite ? '<p class="seal-hint">The faces name the same story. Seal the writing, then isolate x.</p>' : '');
}

function isolateHtml(pz) {
  const vals = [];
  const seen = {};
  (pz.values || []).concat([1, 2, pz.answer]).forEach(function (n) {
    if (n > 0 && !seen[n]) { seen[n] = 1; vals.push(n); }
  });
  const opBtns = ISO_OPS.map(function (o) {
    return '<button class="iso-op' + (S.isoOp === o.id ? ' selected' : '') + '" data-iso-op="' + o.id + '">' + o.mark + '</button>';
  }).join('');
  const valBtns = vals.map(function (n) {
    return '<button class="iso-val' + (S.isoVal === n ? ' selected' : '') + '" data-iso-val="' + n + '">' + n + '</button>';
  }).join('');
  return '<div class="riddle-text dim">' + storyHtml(pz) + '</div>' +
    '<div class="signpost"><div class="eq">' + G.fmtEq(S.eq) + '</div>' +
      '<div class="eq-sub">both faces take the same change</div></div>' +
    '<div class="iso-kit">' +
      '<div class="iso-ops">' + opBtns + '</div>' +
      (S.isoOp === 'sqrt' ? '' : '<div class="iso-vals">' + valBtns + '</div>') +
      '<button class="btn btn-primary" data-action="apply">Apply to both faces</button>' +
    '</div>';
}

function renderPlay() {
  const pz = puzzle();
  const extra = hud(
    (isEndless()
      ? '<span>Endless · ' + S.score + ' true · ' + livesLeft() + ' ' + (livesLeft() === 1 ? 'life' : 'lives') + ' left</span>'
      : '<span>Riddle ' + (S.index + 1) + ' of ' + TOTAL + ' · first-try ' + S.score + '</span>') +
    '<button class="btn btn-secondary" data-action="menu">Modes</button>'
  );
  return extra +
    '<div class="riddle-board" id="riddleBoard">' +
      trailHtml() +
      '<div class="pawn-slot">' + Avatar.canvasHtml(avatarCfg, { className: 'sm', scale: 2 }) + '</div>' +
      '<div class="prompt"><b>' + (S.phase === 'assemble' ? 'Hear the count.' : 'Isolate x.') + '</b> ' +
        (S.phase === 'assemble'
          ? 'Drag a number or its noun into the mind field. Drag chips inside the field to slide them.'
          : 'The writing is true. Change both faces until it reads x = ' + (pz.kind === 'quad' ? 'the side' : 'the count') + '.') +
      '</div>' +
      (S.phase === 'assemble' ? assembleHtml(pz) : isolateHtml(pz)) +
      fbHtml() +
    '</div>';
}

function loadPuzzle() {
  S.field = [{ type: 'x' }];
  S.cursor = 1;
  S.selected = null;
  S.phase = 'assemble';
  S.eq = null;
  S.isoOp = puzzle().kind === 'quad' ? 'sqrt' : 'sub';
  S.isoVal = null;
  S.clean = true;
  S.feedback = null;
  S.assembled = false;
  S.solved = false;
}

function markMiss(msg) {
  S.clean = false;
  S.misses += 1;
  S.streak = 0;
  S.feedback = { ok: false, msg: msg };
}

function scheduleAdvance(endRun) {
  clearAdvance();
  S._advance = window.setTimeout(function () {
    S._advance = null;
    if (endRun || (isEndless() && livesLeft() <= 0)) finishRun();
    else nextPuzzle();
  }, 900);
}

function insertTok(tok) {
  const at = Math.max(0, Math.min(S.cursor, S.field.length));
  S.field.splice(at, 0, tok);
  S.cursor = at + 1;
}

function moveFieldTok(from, to) {
  if (from == null || from < 0 || from >= S.field.length) return;
  if (to == null || to < 0) return;
  const tok = S.field[from];
  S.field.splice(from, 1);
  if (to > from) to -= 1;
  to = Math.max(0, Math.min(to, S.field.length));
  S.field.splice(to, 0, tok);
  S.cursor = to + 1;
}

function destFromX(clientX) {
  const chips = document.querySelectorAll('#mindField .mind-chip');
  for (let i = 0; i < chips.length; i++) {
    const box = chips[i].getBoundingClientRect();
    if (clientX < box.left + box.width / 2) return i;
  }
  return S.field.length;
}

function destFromHit(hit, clientX) {
  if (!hit) return null;
  if (hit.dataset.gap != null) return Number(hit.dataset.gap);
  if (hit.dataset.tok != null || hit.dataset.well === 'field') return destFromX(clientX);
  return null;
}

function tryInsertValue(n, decoy) {
  if (S.phase !== 'assemble' || S.assembled) return;
  if (decoy || n == null || n === '') {
    S.selected = null;
    if (isEndless()) {
      markMiss('That scrap is not a count in this riddle.');
      scheduleAdvance(livesLeft() <= 0);
    } else {
      markMiss('That scrap is not a count in this riddle.');
    }
    render();
    return;
  }
  insertTok({ type: 'num', n: Number(n) });
  S.selected = null;
  S.feedback = null;
  render();
}

function tryInsertOp(lab) {
  const spec = OPS.find(function (o) { return o.lab === lab; });
  if (!spec) return;
  const tok = spec.type === 'op' ? { type: 'op', op: spec.op } : { type: spec.type };
  insertTok(tok);
  S.selected = null;
  S.feedback = null;
  render();
}

function sealWriting() {
  if (S.phase !== 'assemble' || S.assembled) return;
  const parsed = G.parseTokens(S.field);
  if (!parsed || !G.matchesTarget(parsed, puzzle().target)) {
    if (isEndless()) {
      markMiss('That writing is not the riddle. Read the counts again.');
      scheduleAdvance(livesLeft() <= 0);
    } else {
      markMiss('That writing is not the riddle. Read the counts again.');
    }
    render();
    return;
  }
  S.assembled = true;
  S.eq = { L: parsed.L, R: parsed.R };
  S.phase = 'isolate';
  S.feedback = { ok: true, msg: 'The writing holds. Both faces take the same change until x stands alone.' };
  render();
}

function applyIso() {
  if (S.phase !== 'isolate' || S.solved) return;
  const kind = S.isoOp;
  let n = S.isoVal;
  if (kind !== 'sqrt' && (n == null || n === '')) {
    S.feedback = { ok: false, msg: 'Pick a value for that change.' };
    render();
    return;
  }
  if (kind === 'sqrt') n = 0;
  const next = G.applyOp(S.eq, kind, n);
  if (!next) {
    S.feedback = { ok: false, msg: kind === 'sqrt'
      ? '√ wants a square on one face (x² or (x+a)²) and a square number on the other.'
      : 'That change cannot land. ÷ needs a value that splits every term.' };
    render();
    return;
  }
  const from = G.copyEq(S.eq);
  if (G.fmtEq(from) === G.fmtEq(next)) {
    S.feedback = { ok: false, msg: 'Both faces already look like that.' };
    render();
    return;
  }
  S.eq = next;
  if (G.isSolved(S.eq, puzzle().answer)) {
    S.solved = true;
    if (isEndless() || S.clean) {
      S.score += 1;
      S.streak += 1;
      if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    } else {
      S.streak = 0;
    }
    S.feedback = { ok: true, msg: 'x = ' + puzzle().answer + '. The riddler nods. The mist thins.' };
    render();
    if (isEndless() && livesLeft() <= 0) scheduleAdvance(true);
    else scheduleAdvance(false);
    return;
  }
  const closer = G.dist(S.eq, puzzle().answer) < G.dist(from, puzzle().answer);
  if (closer) {
    S.feedback = { ok: true, msg: 'Both faces take the change. The unknown thins.' };
    render();
    return;
  }
  S.clean = false;
  S.misses += 1;
  S.streak = 0;
  S.feedback = { ok: false, msg: 'Both faces take it — true, but the fog thickens.' };
  if (isEndless() && livesLeft() <= 0) {
    render();
    scheduleAdvance(true);
    return;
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
    render();
  }).catch(function () { S._saved = 'error'; render(); });
}

function nextPuzzle() {
  if (isEndless()) {
    S.index += 1;
    while (S.deck.length <= S.index) {
      S.deck.push(G.nextEndless(S._rng, S.score, S.used));
    }
    loadPuzzle();
    render();
    return;
  }
  S.index += 1;
  if (S.index >= TOTAL) { finishRun(); return; }
  loadPuzzle();
  render();
}

function startRun(kind) {
  clearAdvance();
  S.runKind = kind;
  S._rng = G.rngFrom((Date.now() ^ (kind === 'endless' ? 53 : 17)) & 0xfffffff);
  S.used = [];
  S.deck = kind === 'endless'
    ? [G.nextEndless(S._rng, 0, S.used)]
    : G.makeDeck((Date.now() ^ 17) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S._saved = null;
  S._achs = [];
  S._final = null;
  loadPuzzle();
  S.screen = 'play';
  render();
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
    heading = 'Endless — the voice fades';
    scoreLine = '<p><strong>' + f.score + '</strong> true riddle' + (f.score === 1 ? '' : 's') + ' before the mist closed</p>';
    hoard = f.score >= ENDLESS_MARK
      ? '<p>Fifteen true riddles. You keep this craft — Riddle Keeper.</p>'
      : '<p>Fifteen true riddles earn the Riddle Keeper mark.</p>';
  } else {
    heading = 'Riddles complete';
    scoreLine = '<p><strong>' + f.score + ' / ' + f.total + '</strong> first-try riddles</p>';
    hoard = f.score === TOTAL
      ? '<p>The riddler is answered. The last mist thins.</p>'
      : '<p>You leave the asker. Some writings needed a second hearing.</p>';
  }
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>🎭 ' + heading + '</h2>' +
    '<p>' + starsHtml(f.stars) + '</p>' +
    scoreLine + hoard + save +
    (ach ? '<div style="margin-top:10px">' + ach + '</div>' : '') +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Ask again</button></div></div>';
}

function bindDrag() {
  const board = document.getElementById('riddleBoard');
  if (!board || S.phase !== 'assemble') return;
  board.querySelectorAll('.riddle-bit, .op-chip, .mind-chip').forEach(function (chip) {
    chip.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest && ev.target.closest('.chip-x')) return;
      ev.preventDefault();
      ev.stopPropagation();
      try { chip.setPointerCapture(ev.pointerId); } catch (err) {}
      chip.classList.add('dragging');
      const ghost = document.createElement('div');
      ghost.className = 'ghost-chip';
      ghost.textContent = (chip.querySelector && chip.querySelector('.x-lab'))
        ? chip.querySelector('.x-lab').textContent
        : chip.textContent.replace('×', '').trim();
      ghost.style.left = ev.clientX + 'px';
      ghost.style.top = ev.clientY + 'px';
      const startX = ev.clientX;
      const startY = ev.clientY;
      document.body.appendChild(ghost);
      let hit = null;
      let lastX = ev.clientX;
      let moved = false;

      function wellAt(x, y) {
        board.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
        ghost.style.visibility = 'hidden';
        const under = document.elementFromPoint(x, y);
        ghost.style.visibility = 'visible';
        if (!under) return null;
        const well = under.closest('[data-gap], [data-tok], [data-well]');
        if (well) {
          well.classList.add('hot');
          return well;
        }
        return null;
      }

      function move(e) {
        lastX = e.clientX;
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
        const dest = destFromHit(hit, lastX);
        const fromField = chip.dataset.fieldI != null ? Number(chip.dataset.fieldI) : null;
        if (moved && dest != null && fromField != null) {
          moveFieldTok(fromField, dest);
          S.selected = null;
          S.feedback = null;
          render();
          return;
        }
        if (hit && fromField == null) {
          if (dest != null) S.cursor = dest;
          if (chip.dataset.value != null) tryInsertValue(chip.dataset.value, chip.dataset.decoy);
          else if (chip.dataset.opLab) tryInsertOp(chip.dataset.opLab);
          return;
        }
        if (!moved) {
          if (fromField != null) {
            S.cursor = fromField + 1;
            S.selected = null;
            render();
            return;
          }
          if (chip.dataset.value != null) {
            S.selected = { kind: 'num', n: chip.dataset.value, decoy: !!chip.dataset.decoy };
          } else if (chip.dataset.opLab) {
            S.selected = { kind: 'op', lab: chip.dataset.opLab };
          }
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
  if (S.screen === 'play' && S.phase === 'assemble' && S.selected) {
    const gap = e.target.closest('[data-gap]');
    const tok = e.target.closest('[data-tok]');
    const field = e.target.closest('[data-well="field"]');
    if (gap || tok || field) {
      if (gap) S.cursor = Number(gap.dataset.gap);
      else if (tok) S.cursor = destFromHit(tok, e.clientX);
      if (S.selected.kind === 'num') tryInsertValue(S.selected.n, S.selected.decoy);
      else tryInsertOp(S.selected.lab);
      return;
    }
  }
  const el = e.target.closest('[data-action]');
  if (el) {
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
    if (act === 'clear-field') {
      S.field = [{ type: 'x' }];
      S.cursor = 1;
      S.feedback = null;
      render();
      return;
    }
    if (act === 'drop-tok') {
      const i = Number(el.dataset.i);
      if (S.field[i] && S.field[i].type !== 'x') {
        S.field.splice(i, 1);
        if (S.cursor > i) S.cursor -= 1;
        S.feedback = null;
        render();
      }
      return;
    }
    if (act === 'seal') { sealWriting(); return; }
    if (act === 'apply') { applyIso(); return; }
  }
  const isoOp = e.target.closest('[data-iso-op]');
  if (isoOp && S.screen === 'play') {
    S.isoOp = isoOp.dataset.isoOp;
    render();
    return;
  }
  const isoVal = e.target.closest('[data-iso-val]');
  if (isoVal && S.screen === 'play') {
    S.isoVal = Number(isoVal.dataset.isoVal);
    render();
    return;
  }
  const gap = e.target.closest('[data-gap]');
  if (gap && S.screen === 'play' && S.phase === 'assemble' && !e.target.closest('[data-action]')) {
    S.cursor = Number(gap.dataset.gap);
    render();
    return;
  }
  const mind = e.target.closest('[data-tok]');
  if (mind && S.screen === 'play' && S.phase === 'assemble' && !e.target.closest('[data-action]')) {
    S.cursor = Number(mind.dataset.tok) + 1;
    render();
  }
});

render();
