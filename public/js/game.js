'use strict';

// ════════════════════════════════════════════════════════════
// PLATFORM BOOTSTRAP  (auth check + nav + URL param)
// ════════════════════════════════════════════════════════════

if (!api.requireAuth()) throw 0;
renderNav(null);   // no active nav link — we're inside the game
const _params    = new URLSearchParams(window.location.search);
const _urlLevel  = _params.get('level');
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/trail.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Trail' : '← Practice';

// ════════════════════════════════════════════════════════════
// MATH ENGINE
// ════════════════════════════════════════════════════════════

const clamp = v => Math.max(0, Math.min(255, Math.round(v)));

// Vector (color) operations — clamped to [0, 255]
const vecAdd = (a, b) => ({ r: clamp(a.r+b.r), g: clamp(a.g+b.g), b: clamp(a.b+b.b) });
const vecSub = (a, b) => ({ r: clamp(a.r-b.r), g: clamp(a.g-b.g), b: clamp(a.b-b.b) });

// Matrix (3 rows, each an {r,g,b} color) operations
const matAdd = (A, B) => A.map((row, i) => vecAdd(row, B[i]));
const matSub = (A, B) => A.map((row, i) => vecSub(row, B[i]));

// Matrix × vector: result[i] = dot(A_row_i, v) / (3*255), scaled back to [0,255]
const matVecMul = (A, v) => {
  const n = x => clamp(Math.round(x / (3 * 255)));
  return {
    r: n(A[0].r*v.r + A[0].g*v.g + A[0].b*v.b),
    g: n(A[1].r*v.r + A[1].g*v.g + A[1].b*v.b),
    b: n(A[2].r*v.r + A[2].g*v.g + A[2].b*v.b),
  };
};

// Matrix × matrix: C[i].ch = sum_k(A[i][k] * B[k][ch]) / (3*255)
// Encoding: A[i][0]=A[i].r, A[i][1]=A[i].g, A[i][2]=A[i].b
const matMul = (A, B) => {
  const n = x => clamp(Math.round(x / (3 * 255)));
  return A.map(row => ({
    r: n(row.r*B[0].r + row.g*B[1].r + row.b*B[2].r),
    g: n(row.r*B[0].g + row.g*B[1].g + row.b*B[2].g),
    b: n(row.r*B[0].b + row.g*B[1].b + row.b*B[2].b),
  }));
};

// Column colors of a matrix (used for vertical-stripe display of B in multiplication)
// Col 0 = (B[0].r, B[1].r, B[2].r), etc.
const getColumns = M => [
  { r: M[0].r, g: M[1].r, b: M[2].r },
  { r: M[0].g, g: M[1].g, b: M[2].g },
  { r: M[0].b, g: M[1].b, b: M[2].b },
];

// ════════════════════════════════════════════════════════════
// UTILITIES
// ════════════════════════════════════════════════════════════

const rand       = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const randColor  = () => ({ r: rand(15, 240), g: rand(15, 240), b: rand(15, 240) });
const randMatrix = () => [randColor(), randColor(), randColor()];

const toCss    = c => `rgb(${c.r},${c.g},${c.b})`;
const colorEq  = (a, b) => a.r === b.r && a.g === b.g && a.b === b.b;
const matEq    = (A, B) => A.every((row, i) => colorEq(row, B[i]));

// Pick black or white text to contrast against a background color
const contrastText = c => (0.299*c.r + 0.587*c.g + 0.114*c.b) / 255 > 0.5 ? '#111' : '#fff';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Build a palette: 1 correct color + (size-1) distinct distractors, shuffled
function buildPalette(correct, size) {
  const distractors = [];
  let tries = 0;
  while (distractors.length < size - 1 && tries < size * 40) {
    tries++;
    const spread = rand(25, 75);
    const d = {
      r: clamp(correct.r + rand(-spread, spread)),
      g: clamp(correct.g + rand(-spread, spread)),
      b: clamp(correct.b + rand(-spread, spread)),
    };
    const dist = x => Math.abs(x.r-d.r) + Math.abs(x.g-d.g) + Math.abs(x.b-d.b);
    if (dist(correct) > 20 && distractors.every(x => dist(x) > 20)) {
      distractors.push(d);
    }
  }
  while (distractors.length < size - 1) {
    distractors.push({ r: rand(15, 240), g: rand(15, 240), b: rand(15, 240) });
  }
  return shuffle([correct, ...distractors]);
}

// ════════════════════════════════════════════════════════════
// LEVEL DEFINITIONS
// ════════════════════════════════════════════════════════════

const LEVELS = [
  { id: 'vec-add', label: 'Vector Addition',    icon: '➕', desc: 'Add two color vectors together' },
  { id: 'vec-sub', label: 'Vector Subtraction', icon: '➖', desc: 'Subtract one color vector from another' },
  { id: 'mat-add', label: 'Matrix Addition',    icon: '🟦', desc: 'Add two 3×3 color matrices row by row' },
  { id: 'mat-sub', label: 'Matrix Subtraction', icon: '🟥', desc: 'Subtract two 3×3 color matrices row by row' },
  { id: 'mat-vec', label: 'Matrix × Vector',    icon: '🔀', desc: 'Transform a color vector with a matrix' },
  { id: 'mat-mul', label: 'Matrix × Matrix',    icon: '⚡', desc: 'Multiply two 3×3 color matrices' },
];

// ════════════════════════════════════════════════════════════
// STATE
// ════════════════════════════════════════════════════════════

let G = {
  screen:          'menu',   // 'menu' | 'game' | 'complete'
  difficulty:      'easy',   // 'easy' | 'hard'
  levelId:         null,
  puzzle:          null,     // { a, b, op, result, rtype, atype, btype }
  palettes:        null,     // flat color[] for vector; color[][] for matrix
  answer:          null,     // color | (color|null)[] for matrix
  feedback:        null,     // null | 'correct' | 'incorrect'
  score:           0,
  total:           0,
  streak:          0,
  bestStreak:      0,
  puzzleCount:     0,
  puzzlesPerLevel: 5,
  // Score submission state (used on complete screen)
  submitStatus:    null,     // null | 'submitting' | 'done' | 'error'
  newAchievements: [],
};

// ════════════════════════════════════════════════════════════
// PUZZLE GENERATION
// ════════════════════════════════════════════════════════════

function makePuzzle(levelId) {
  switch (levelId) {
    case 'vec-add': {
      const a = randColor(), b = randColor();
      return { a, b, op: '+', result: vecAdd(a, b), rtype: 'vector', atype: 'vector', btype: 'vector' };
    }
    case 'vec-sub': {
      const a = randColor(), b = randColor();
      return { a, b, op: '−', result: vecSub(a, b), rtype: 'vector', atype: 'vector', btype: 'vector' };
    }
    case 'mat-add': {
      const A = randMatrix(), B = randMatrix();
      return { a: A, b: B, op: '+', result: matAdd(A, B), rtype: 'matrix', atype: 'matrix', btype: 'matrix' };
    }
    case 'mat-sub': {
      const A = randMatrix(), B = randMatrix();
      return { a: A, b: B, op: '−', result: matSub(A, B), rtype: 'matrix', atype: 'matrix', btype: 'matrix' };
    }
    case 'mat-vec': {
      const A = randMatrix(), v = randColor();
      return { a: A, b: v, op: '×', result: matVecMul(A, v), rtype: 'vector', atype: 'matrix', btype: 'vector' };
    }
    case 'mat-mul': {
      const A = randMatrix(), B = randMatrix();
      return { a: A, b: B, op: '×', result: matMul(A, B), rtype: 'matrix', atype: 'matrix', btype: 'matrix-v' };
    }
  }
}

// Pre-generate palettes once per puzzle so they don't reshuffle on re-render
function makePalettes(puzzle) {
  if (puzzle.rtype === 'vector') {
    return buildPalette(puzzle.result, 12);
  }
  return puzzle.result.map(row => buildPalette(row, 8));
}

function initAnswer(rtype) {
  return rtype === 'vector' ? null : [null, null, null];
}

// ════════════════════════════════════════════════════════════
// RENDERING — DISPLAY COMPONENTS
// ════════════════════════════════════════════════════════════

// Render a single color/vector as a labeled swatch
function renderColor(c, isPlaceholder = false) {
  if (isPlaceholder) {
    return `<div class="color-display">
      <div class="color-box empty"><span>?</span></div>
    </div>`;
  }
  const tc = contrastText(c);
  return `<div class="color-display">
    <div class="color-box" style="background:${toCss(c)};color:${tc}">
      <span class="rgb-text">rgb(${c.r},<br>${c.g},<br>${c.b})</span>
    </div>
  </div>`;
}

// Render a 3×3 matrix as horizontal colored stripes (for A, and B in add/sub)
function renderMatrixH(M) {
  const stripes = M.map(row => {
    const tc = contrastText(row);
    return `<div class="mat-h-stripe" style="background:${toCss(row)};color:${tc}">
      <span class="rgb-text">rgb(${row.r},${row.g},${row.b})</span>
    </div>`;
  }).join('');
  return `<div class="matrix-display">
    <div class="matrix-box h-stripes">${stripes}</div>
  </div>`;
}

// Render a 3×3 matrix as vertical colored stripes using column colors (for B in multiplication)
function renderMatrixV(M) {
  const cols = getColumns(M);
  const stripes = cols.map((col, j) => {
    const tc = contrastText(col);
    return `<div class="mat-v-stripe" style="background:${toCss(col)};color:${tc}" title="Col ${j+1}: rgb(${col.r},${col.g},${col.b})">
      <span class="rgb-text">rgb(${col.r},${col.g},${col.b})</span>
    </div>`;
  }).join('');
  const colLabels = cols.map(col =>
    `<div class="matrix-col-label" style="color:${toCss(col)};filter:brightness(1.5)">▲</div>`
  ).join('');
  return `<div class="matrix-display">
    <div class="matrix-box v-stripes">${stripes}</div>
    <div class="matrix-col-labels">${colLabels}</div>
  </div>`;
}

// Render a placeholder matrix (? for the answer slot)
function renderMatrixPlaceholder() {
  const stripes = [0, 1, 2].map(i =>
    `<div class="mat-h-stripe" style="background:#21262d;color:#8b949e">
      <span class="rgb-text">Row ${i+1} ?</span>
    </div>`
  ).join('');
  return `<div class="matrix-display">
    <div class="matrix-box h-stripes" style="border-style:dashed">${stripes}</div>
  </div>`;
}

// Route operand to the right renderer
function renderOperand(operand, type) {
  if (type === 'vector')   return renderColor(operand);
  if (type === 'matrix')   return renderMatrixH(operand);
  if (type === 'matrix-v') return renderMatrixV(operand);
  return '';
}

// Answer preview in the = slot (fills in as player makes selections)
function renderAnswerSlot(answer, rtype) {
  if (rtype === 'vector') {
    return answer ? renderColor(answer) : renderColor(null, true);
  }
  // Matrix: show partial fills
  if (!answer || answer.every(r => r === null)) return renderMatrixPlaceholder();
  const stripes = answer.map((row, i) => {
    if (!row) {
      return `<div class="mat-h-stripe" style="background:#21262d;color:#8b949e">
        <span class="rgb-text">Row ${i+1} ?</span>
      </div>`;
    }
    const tc = contrastText(row);
    return `<div class="mat-h-stripe" style="background:${toCss(row)};color:${tc}">
      <span class="rgb-text">rgb(${row.r},${row.g},${row.b})</span>
    </div>`;
  }).join('');
  return `<div class="matrix-display">
    <div class="matrix-box h-stripes">${stripes}</div>
  </div>`;
}

// ════════════════════════════════════════════════════════════
// RENDERING — ANSWER CONSTRUCTION
// ════════════════════════════════════════════════════════════

function renderEasyMode(puzzle, answer, palettes) {
  const { rtype } = puzzle;

  if (rtype === 'vector') {
    const swatches = palettes.map((c, idx) => {
      const selected = answer && colorEq(c, answer);
      return `<div class="swatch ${selected ? 'selected' : ''}"
                   style="background:${toCss(c)}"
                   data-action="pick-vec"
                   data-idx="${idx}"
                   title="rgb(${c.r},${c.g},${c.b})">
        <span class="swatch-tip">rgb(${c.r},${c.g},${c.b})</span>
      </div>`;
    }).join('');
    return `<div class="palette-section">
      <div class="section-title">Pick the result color:</div>
      <div class="palette-grid">${swatches}</div>
    </div>`;
  }

  // Matrix: one palette per row
  const rowPalettes = [0, 1, 2].map(rowIdx => {
    const pal = palettes[rowIdx];
    const sel = answer && answer[rowIdx];
    const swatches = pal.map((c, idx) => {
      const selected = sel && colorEq(c, sel);
      return `<div class="swatch ${selected ? 'selected' : ''}"
                   style="background:${toCss(c)}"
                   data-action="pick-row"
                   data-row="${rowIdx}"
                   data-idx="${idx}"
                   title="rgb(${c.r},${c.g},${c.b})">
        <span class="swatch-tip">rgb(${c.r},${c.g},${c.b})</span>
      </div>`;
    }).join('');
    return `<div class="row-palette">
      <div class="row-palette-label">R${rowIdx+1}</div>
      <div class="palette-grid">${swatches}</div>
    </div>`;
  }).join('');

  return `<div class="palette-section">
    <div class="section-title">Pick a color for each result row:</div>
    <div class="row-palette-group">${rowPalettes}</div>
  </div>`;
}

function renderHardMode(puzzle, answer) {
  const { rtype } = puzzle;

  if (rtype === 'vector') {
    const a = answer || { r: '', g: '', b: '' };
    return `<div class="hard-section">
      <div class="section-title">Enter the result RGB values (0 – 255):</div>
      <div class="hard-vec-inputs">
        <div class="channel-group r">
          <label>R</label>
          <input type="number" min="0" max="255" value="${a.r}"
                 class="channel-input" data-action="hard-vec" data-channel="r" placeholder="0–255">
        </div>
        <div class="channel-group g">
          <label>G</label>
          <input type="number" min="0" max="255" value="${a.g}"
                 class="channel-input" data-action="hard-vec" data-channel="g" placeholder="0–255">
        </div>
        <div class="channel-group b">
          <label>B</label>
          <input type="number" min="0" max="255" value="${a.b}"
                 class="channel-input" data-action="hard-vec" data-channel="b" placeholder="0–255">
        </div>
      </div>
    </div>`;
  }

  // Matrix: 3 rows × 3 channels
  const rows = [0, 1, 2].map(rowIdx => {
    const row = (answer && answer[rowIdx]) || { r: '', g: '', b: '' };
    return `<div class="hard-mat-row">
      <span class="row-num">R${rowIdx+1}</span>
      <div class="channel-group r">
        <label>R</label>
        <input type="number" min="0" max="255" value="${row.r}"
               class="channel-input" data-action="hard-mat" data-row="${rowIdx}" data-channel="r" placeholder="R">
      </div>
      <div class="channel-group g">
        <label>G</label>
        <input type="number" min="0" max="255" value="${row.g}"
               class="channel-input" data-action="hard-mat" data-row="${rowIdx}" data-channel="g" placeholder="G">
      </div>
      <div class="channel-group b">
        <label>B</label>
        <input type="number" min="0" max="255" value="${row.b}"
               class="channel-input" data-action="hard-mat" data-row="${rowIdx}" data-channel="b" placeholder="B">
      </div>
    </div>`;
  }).join('');

  return `<div class="hard-section">
    <div class="section-title">Enter RGB for each result row (0 – 255):</div>
    <div class="hard-matrix-rows">${rows}</div>
  </div>`;
}

// ════════════════════════════════════════════════════════════
// RENDERING — FEEDBACK
// ════════════════════════════════════════════════════════════

function renderFeedback(feedback, result, rtype) {
  if (!feedback) return '';

  if (feedback === 'correct') {
    const streakBadge = G.streak > 1
      ? `<span class="sc-streak">🔥 ${G.streak}× streak!</span>`
      : '';
    return `<div class="feedback-banner correct">✓ Correct! ${streakBadge}</div>`;
  }

  // Incorrect — show correct answer
  let answerDisplay = '';
  if (rtype === 'vector') {
    const tc = contrastText(result);
    answerDisplay = `<span class="feedback-answer-color"
                          style="background:${toCss(result)};color:${tc}">
      rgb(${result.r},${result.g},${result.b})
    </span>`;
  } else {
    const rowsHtml = result.map(row => {
      const tc = contrastText(row);
      return `<div class="feedback-mat-row" style="background:${toCss(row)};color:${tc}">
        rgb(${row.r},${row.g},${row.b})
      </div>`;
    }).join('');
    answerDisplay = `<div class="feedback-answer-matrix">${rowsHtml}</div>`;
  }

  return `<div class="feedback-banner incorrect">
    <span>✗ Not quite — the answer was:</span> ${answerDisplay}
  </div>`;
}

// ════════════════════════════════════════════════════════════
// RENDERING — SCREENS
// ════════════════════════════════════════════════════════════

function renderMenu() {
  const levelCards = LEVELS.map(lv => `
    <button class="level-card" data-action="start" data-level="${lv.id}">
      <div class="lv-icon">${lv.icon}</div>
      <div class="lv-name">${lv.label}</div>
      <div class="lv-desc">${lv.desc}</div>
    </button>
  `).join('');

  return `<div class="menu-screen">
    <div class="menu-hero">
      <div class="hero-logo">🎨</div>
      <h1 class="hero-title">ColorMath</h1>
      <p class="hero-sub">Learn vectors &amp; matrices through color.<br>
         Each number (0–255) is an RGB channel.</p>
    </div>

    <div class="diff-toggle">
      <button class="diff-btn ${G.difficulty === 'easy' ? 'active' : ''}"
              data-action="diff" data-val="easy">
        <span class="di">🎨</span>
        <span class="dn">Easy</span>
        <span class="dd">Pick the answer from a color palette</span>
      </button>
      <button class="diff-btn ${G.difficulty === 'hard' ? 'active' : ''}"
              data-action="diff" data-val="hard">
        <span class="di">🔢</span>
        <span class="dn">Hard</span>
        <span class="dd">Type the exact RGB numbers (0–255)</span>
      </button>
    </div>

    <div class="level-grid">${levelCards}</div>
  </div>`;
}

function renderGame() {
  const { puzzle, answer, palettes, difficulty, feedback, score, total, streak,
          puzzleCount, puzzlesPerLevel, levelId } = G;
  const lv = LEVELS.find(l => l.id === levelId);
  const { a, b, op, result, rtype, atype, btype } = puzzle;

  const progressPct = Math.round(((puzzleCount - 1) / puzzlesPerLevel) * 100);
  const ready = isAnswerReady();

  // Hint line explaining the operation for advanced levels
  let opExplain = '';
  if (levelId === 'mat-vec') opExplain = `<div class="op-explain">Each result channel = dot-product of the matching matrix row with the vector, ÷ (3×255)</div>`;
  if (levelId === 'mat-mul') opExplain = `<div class="op-explain">B is shown as vertical column-stripes. Each result row = A-row dot B-columns, ÷ (3×255)</div>`;

  return `<div class="game-screen">
    <div class="game-topbar">
      <button class="back-btn" data-action="menu">${_backLabel}</button>
      <div class="game-title">${lv.icon} ${lv.label}</div>
      <div class="game-score">
        <span class="sc-correct">✓ ${score}</span>
        <span> / ${total}</span>
        ${streak > 1 ? `<span class="sc-streak">🔥${streak}</span>` : ''}
      </div>
    </div>

    <div class="progress-wrap">
      <div class="progress-fill" style="width:${progressPct}%"></div>
      <span class="progress-label">${puzzleCount} / ${puzzlesPerLevel}</span>
    </div>

    <div class="puzzle-card ${feedback ? 'state-' + feedback : ''}">
      ${opExplain}
      <div class="puzzle-equation">
        <div class="eq-part">
          <div class="eq-label">A</div>
          ${renderOperand(a, atype)}
        </div>
        <div class="eq-op">${op}</div>
        <div class="eq-part">
          <div class="eq-label">B</div>
          ${renderOperand(b, btype)}
        </div>
        <div class="eq-equals">=</div>
        <div class="eq-part">
          <div class="eq-label">?</div>
          ${renderAnswerSlot(answer, rtype)}
        </div>
      </div>

      ${difficulty === 'easy'
        ? renderEasyMode(puzzle, answer, palettes)
        : renderHardMode(puzzle, answer)}

      ${renderFeedback(feedback, result, rtype)}
    </div>

    <div class="game-actions">
      <button class="btn-secondary" data-action="skip" ${feedback ? 'disabled' : ''}>Skip</button>
      <button class="btn-primary" data-action="check"
              ${ready && !feedback ? '' : 'disabled'}>
        Check Answer
      </button>
    </div>
  </div>`;
}

function renderComplete() {
  const { score, total, levelId, submitStatus, newAchievements, bestStreak } = G;
  const lv   = LEVELS.find(l => l.id === levelId);
  const pct  = total > 0 ? Math.round((score / total) * 100) : 0;
  const stars = pct >= 80 ? 3 : pct >= 50 ? 2 : 1;

  const submitLine = submitStatus === 'submitting'
    ? `<div class="submit-status">Saving score…</div>`
    : submitStatus === 'error'
    ? `<div class="submit-status" style="color:var(--red)">Could not save score.</div>`
    : '';

  const achHtml = (newAchievements || []).map(a => `
    <div class="new-achievement">
      <span>${a.icon}</span>
      <div>
        <strong>${a.name}</strong>
        <span>Achievement unlocked!</span>
      </div>
    </div>
  `).join('');

  return `<div class="complete-screen">
    <div class="complete-card">
      <div class="complete-icon">${lv.icon}</div>
      <h2>Level Complete!</h2>
      <div class="complete-lvname">${lv.label}</div>
      <div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <div class="complete-score">${score} / ${total} correct &nbsp;·&nbsp; ${pct}%</div>
      ${bestStreak > 1 ? `<div class="complete-streak">🔥 Best streak: ${bestStreak}</div>` : ''}
      <div class="complete-bar">
        <div class="complete-bar-fill" style="width:${pct}%"></div>
      </div>
      ${submitLine}
      ${achHtml}
      <div class="complete-btns">
        <button class="btn-secondary" data-action="menu">${_backLabel}</button>
        <button class="btn-primary"   data-action="retry">Play Again</button>
      </div>
    </div>
  </div>`;
}

// ════════════════════════════════════════════════════════════
// ANSWER VALIDATION
// ════════════════════════════════════════════════════════════

function isAnswerReady() {
  const { answer, puzzle, difficulty } = G;
  if (!puzzle || !answer) return false;
  const { rtype } = puzzle;

  if (rtype === 'vector') {
    if (difficulty === 'easy') return answer !== null && answer.r !== undefined;
    return answer.r !== '' && answer.g !== '' && answer.b !== '' &&
           answer.r !== undefined && answer.g !== undefined && answer.b !== undefined;
  }
  // matrix
  if (difficulty === 'easy') return answer.every(row => row !== null);
  return answer.every(row => row && row.r !== '' && row.g !== '' && row.b !== '');
}

// ════════════════════════════════════════════════════════════
// GAME CONTROLLER
// ════════════════════════════════════════════════════════════

function render() {
  const app = document.getElementById('app');
  if      (G.screen === 'menu')     app.innerHTML = renderMenu();
  else if (G.screen === 'game')     app.innerHTML = renderGame();
  else if (G.screen === 'complete') app.innerHTML = renderComplete();
}

function startLevel(levelId) {
  const puzzle   = makePuzzle(levelId);
  const palettes = makePalettes(puzzle);
  G = {
    ...G, screen: 'game', levelId,
    puzzle, palettes,
    answer: initAnswer(puzzle.rtype),
    feedback: null, score: 0, total: 0,
    streak: 0, bestStreak: 0,
    puzzleCount: 1,
    submitStatus: null, newAchievements: [],
  };
  render();
}

function nextPuzzle() {
  if (G.screen !== 'game') return;       // guard against stale timeouts
  if (G.puzzleCount >= G.puzzlesPerLevel) {
    const pct   = G.total > 0 ? G.score / G.total : 0;
    const stars = pct >= 0.8 ? 3 : pct >= 0.5 ? 2 : 1;
    G = { ...G, screen: 'complete', submitStatus: 'submitting', newAchievements: [] };
    render();
    // Submit the score; update state when response arrives
    api.scores.submit({
      level_id:    G.levelId,
      score:       G.score,
      total:       G.total,
      difficulty:  G.difficulty,
      stars,
      best_streak: G.bestStreak,
      play_mode:   _playMode,
      node_id:     _nodeId,
    }).then(result => {
      if (!result || result.error) {
        G = { ...G, submitStatus: 'error' };
      } else {
        G = { ...G, submitStatus: 'done', newAchievements: result.newAchievements || [] };
      }
      render();
    }).catch(() => {
      G = { ...G, submitStatus: 'error' };
      render();
    });
    return;
  }
  const puzzle   = makePuzzle(G.levelId);
  const palettes = makePalettes(puzzle);
  G = { ...G, puzzle, palettes, answer: initAnswer(puzzle.rtype), feedback: null, puzzleCount: G.puzzleCount + 1 };
  render();
}

function checkAnswer() {
  const { puzzle, answer, difficulty } = G;
  const { result, rtype } = puzzle;

  let correct = false;
  if (rtype === 'vector') {
    const ans = difficulty === 'hard'
      ? { r: Number(answer.r), g: Number(answer.g), b: Number(answer.b) }
      : answer;
    correct = colorEq(ans, result);
  } else {
    const ans = difficulty === 'hard'
      ? answer.map(row => ({ r: Number(row.r), g: Number(row.g), b: Number(row.b) }))
      : answer;
    correct = matEq(ans, result);
  }

  const newStreak = correct ? G.streak + 1 : 0;
  G = {
    ...G,
    feedback:    correct ? 'correct' : 'incorrect',
    score:       G.score + (correct ? 1 : 0),
    total:       G.total + 1,
    streak:      newStreak,
    bestStreak:  Math.max(G.bestStreak, newStreak),
  };
  render();

  setTimeout(nextPuzzle, correct ? 1400 : 2800);
}

// ════════════════════════════════════════════════════════════
// EVENT HANDLING
// ════════════════════════════════════════════════════════════

// Click delegation — covers menu, easy-mode swatches, and buttons
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  switch (action) {

    case 'diff':
      G = { ...G, difficulty: el.dataset.val };
      render();
      break;

    case 'start':
      startLevel(el.dataset.level);
      break;

    case 'menu':
      window.location.href = _backHref;
      break;

    case 'retry':
      startLevel(G.levelId);
      break;

    case 'check':
      if (!el.disabled && !G.feedback) checkAnswer();
      break;

    case 'skip':
      if (!G.feedback) {
        G = { ...G, total: G.total + 1, streak: 0 };
        nextPuzzle();
      }
      break;

    case 'pick-vec': {
      if (G.feedback) break;
      const c = G.palettes[Number(el.dataset.idx)];
      G = { ...G, answer: c };
      render();
      break;
    }

    case 'pick-row': {
      if (G.feedback) break;
      const rowIdx = Number(el.dataset.row);
      const c      = G.palettes[rowIdx][Number(el.dataset.idx)];
      const newAns = [...(G.answer || [null, null, null])];
      newAns[rowIdx] = c;
      G = { ...G, answer: newAns };
      render();
      break;
    }
  }
});

// Input handling for hard mode — avoids full re-render so inputs keep focus
document.addEventListener('input', e => {
  const el = e.target;
  const action = el.dataset.action;
  if (action !== 'hard-vec' && action !== 'hard-mat') return;

  const raw = el.value.trim();
  const val = raw === '' ? '' : Math.max(0, Math.min(255, Math.round(Number(raw) || 0)));
  const ch  = el.dataset.channel;

  if (action === 'hard-vec') {
    G.answer = { ...(G.answer || { r: '', g: '', b: '' }), [ch]: val };
    updateVecPreview();
  } else {
    const rowIdx = Number(el.dataset.row);
    const rows   = G.answer ? [...G.answer] : [null, null, null];
    rows[rowIdx] = { ...(rows[rowIdx] || { r: '', g: '', b: '' }), [ch]: val };
    G.answer = rows;
    updateMatRowPreview(rowIdx);
  }

  // Sync the Check button enabled state without a full re-render
  syncCheckButton();
});

// Directly update the answer-slot preview for vectors (no full re-render)
function updateVecPreview() {
  const a = G.answer;
  if (!a || a.r === '' || a.g === '' || a.b === '') return;
  const c   = { r: Number(a.r), g: Number(a.g), b: Number(a.b) };
  const box = document.querySelector('.color-box.empty, .color-box');
  if (!box) return;
  box.style.background = toCss(c);
  box.style.color = contrastText(c);
  box.classList.remove('empty');
  const label = box.querySelector('.rgb-text');
  if (label) label.textContent = `rgb(${c.r},${c.g},${c.b})`;
}

// Directly update a single matrix row stripe in the answer slot
function updateMatRowPreview(rowIdx) {
  const row = G.answer && G.answer[rowIdx];
  if (!row || row.r === '' || row.g === '' || row.b === '') return;
  const c      = { r: Number(row.r), g: Number(row.g), b: Number(row.b) };
  const stripe = document.querySelectorAll('.eq-part:last-child .mat-h-stripe')[rowIdx];
  if (!stripe) return;
  stripe.style.background = toCss(c);
  stripe.style.color = contrastText(c);
  stripe.classList.remove('empty');
  const label = stripe.querySelector('.rgb-text');
  if (label) label.textContent = `rgb(${c.r},${c.g},${c.b})`;
}

// Update just the Check button enabled state
function syncCheckButton() {
  const btn = document.querySelector('[data-action="check"]');
  if (!btn) return;
  const ready = isAnswerReady();
  btn.disabled = !ready || !!G.feedback;
}

// ════════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════════

// Auto-start a specific level when reached from courses page (?level=vec-add etc.)
if (_urlLevel && LEVELS.some(l => l.id === _urlLevel)) {
  startLevel(_urlLevel);
} else {
  render();
}
