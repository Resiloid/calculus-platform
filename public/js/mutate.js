'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = MutateGen;
const TITLES = { normal: 'Beasts', hard: 'Traits', expert: 'Counts', final: 'Final' };

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  deck: [],
  index: 0,
  pairs: {},
  pending: null,
  mutants: {},
  creatures: [],
  hatched: false,
  clean: true,
  score: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  feedback: null,
  tip: null,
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

function resetBoard() {
  S.pairs = {};
  S.pending = null;
  S.mutants = {};
  S.hatched = false;
  S.feedback = null;
  S.tip = null;
}

function isCounts() {
  return puzzle() && puzzle().kind === 'counts';
}

function isFinal() {
  return puzzle() && puzzle().kind === 'final';
}

function needsSolve() {
  return isCounts() || isFinal();
}

function meetTotal() {
  return puzzle().products.length;
}

function roster() {
  return (S.creatures && S.creatures.length) ? S.creatures : MutateCreatures.ROSTER;
}

function mutantHtml(prod) {
  const key = G.mixKey(prod.idA, prod.idB);
  if (!S.mutants[key]) S.mutants[key] = MutateCreatures.pick(roster(), key, puzzle().seed);
  return MutateCreatures.html(S.mutants[key], {
    id: prod.idA, name: prod.nameA, emoji: prod.emojiA, color: prod.colorA,
  }, {
    id: prod.idB, name: prod.nameB, emoji: prod.emojiB, color: prod.colorB,
  }, prod.square);
}

function fmtSigned(n) {
  if (n < 0) return '−' + Math.abs(n);
  return String(n);
}

function filledCount() {
  return Object.keys(S.pairs).length;
}

function filledProducts() {
  const pz = puzzle();
  return pz.products.filter(function (p) { return S.pairs[p.key]; });
}

function hudBar() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>🧬 ' + TITLES[S.runKind] + '</h1>' +
    '<p>Hatch ' + (S.index + 1) + ' of 6 · first-try ' + S.score + '</p></div></div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🧬 Mutation Lab</h1>' +
    '<p>The wizard’s colleague sequences magical beasts. Every member of one bracket must meet every member of the other. Squares grow bigger. Mixes blend.</p></div></div>' +
    hud() +
    '<div class="mode-grid five">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The sequence</h3><p>Why (Horse+Pig)² needs four meetings.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">🐴</div><h3>Beasts</h3><p>Six hatches. (a±b)² and (a+b)(a−b).</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">🐾</div><h3>Traits</h3><p>na+nb templates. How much claw, fur, scale.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="expert"><div class="mc-icon">×</div><h3>Counts</h3><p>Same as Traits — you multiply the two counts and pick the mix.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="final"><div class="mc-icon">🐉</div><h3>Final</h3><p>Polynomials up to four members. Pick each product; a vat creature hatches from the mix.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2, lesson3, lesson4];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'First hatch' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>Each times each</h2>' +
    '<p class="lesson-lead">Two brackets sit on the bench. <strong>Every member of one must multiply every member of the other.</strong> That is four meetings, not two.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>(Horse + Pig)²</strong><span>Same as (Horse + Pig)(Horse + Pig). Horse meets Horse, Horse meets Pig, Pig meets Horse, Pig meets Pig.</span></div>' +
      '<div class="sym-card"><strong>Drag to meet</strong><span>Pull a creature from the left bracket onto each creature on the right. The grid fills as they meet.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>Bigger squares, blended mixes</h2>' +
    '<p>Horse on Horse is <strong>Horse²</strong> — the same beast, drawn bigger. Horse on Pig is a mix: a picture of both.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Horse² + 2 HorsePig + Pig²</strong><span>The two mixed meetings are the same kind of chimera, so they stand together as 2.</span></div>' +
      '<div class="sym-card"><strong>(Horse + Pig)(Horse − Pig)</strong><span>The mixed meetings cancel. What remains is Horse² − Pig².</span></div>' +
    '</div>' +
    '<p class="lesson-lead">Hover a symbol for its name. Hatch only when all four meetings are done.</p>';
}

function lesson2() {
  return '<h2>Trait sequencing</h2>' +
    '<p>Later the scientist stops using whole animals. The templates are <strong>n Claw + m Fur</strong> — how much of each trait the creature should get.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Numbers multiply too</strong><span>2 Claw × 3 Fur = 6 ClawFur. The meetings are the same; the counts ride along.</span></div>' +
      '<div class="sym-card"><strong>Like traits add</strong><span>Two mixed meetings still combine. (2a+3b)² ends with 4a² + 12ab + 9b².</span></div>' +
    '</div>' +
    '<p class="lesson-lead">The only law here: each member of one bracket times each member of the other.</p>';
}

function lesson3() {
  return '<h2>Counts — multiply it yourself</h2>' +
    '<p>Traits still ride along, but the scientist will not tally for you. Drag a meeting, then <strong>drag the product</strong> onto the number well, then <strong>choose the mix</strong>.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>2 × 3 is 6, not 5</strong><span>Drag the product onto the well. Adding the counts is the usual trap.</span></div>' +
      '<div class="sym-card"><strong>Then pick the trait</strong><span>Fang on Fang is Fang² (bigger). Fang on Fur is the mix. Wrong mix, the sequence will not continue.</span></div>' +
    '</div>' +
    '<p class="lesson-lead">Same four meetings. You write the multiplication.</p>';
}

function lesson4() {
  return '<h2>Final sequencing</h2>' +
    '<p>The vat now holds <strong>polynomials</strong> — up to four members in a bracket. Each still meets each. You multiply the counts and pick the trait mix, same as Counts.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>More meetings</strong><span>A 3×4 sequence is twelve meetings. Like mixes still combine in the result row.</span></div>' +
      '<div class="sym-card"><strong>The creature hatches</strong><span>A correct mix pulls a beast from the roster — claws, fur, scales painted on a random vat-born.</span></div>' +
    '</div>' +
    '<p class="lesson-lead">Hatch only when every member of one bracket has met every member of the other.</p>';
}

function mixFace(prod, squareBig, hideChrome) {
  const signCls = prod.sign < 0 ? 'neg' : 'pos';
  const sign = prod.sign < 0 ? '−' : '+';
  const showCoef = !hideChrome && prod.coef > 1;
  const chrome = hideChrome ? '' :
    (showCoef ? '<span class="prod-coef">' + prod.coef + '</span>' : '') +
    '<span class="prod-sign ' + signCls + '">' + sign + '</span>';
  if (prod.square) {
    return '<div class="mix-face square"' + (hideChrome ? '' : ' data-tip="' + esc(prodTip(prod)) + '"') + '>' +
      chrome +
      '<span class="emo" style="font-size:' + (squareBig ? '42px' : '32px') + '">' + prod.emojiA + '</span></div>';
  }
  return '<div class="mix-face hybrid"' + (hideChrome ? '' : ' data-tip="' + esc(prodTip(prod)) + '"') + '>' +
    '<div class="mix-disc" style="background:linear-gradient(90deg,' + prod.colorA + ',' + prod.colorB + ')"></div>' +
    chrome +
    '<span class="mix-a">' + prod.emojiA + '</span>' +
    '<span class="mix-b">' + prod.emojiB + '</span></div>';
}

function prodTip(prod) {
  const mag = prod.coef;
  const body = mag > 1 ? mag + prod.label : prod.label;
  return (prod.sign < 0 ? '−' : '') + body;
}

function combinedTip(term) {
  const mag = Math.abs(term.coef);
  const body = mag === 1 ? term.label : mag + term.label;
  return (term.coef < 0 ? '−' : '') + body;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function chipHtml(term, side, idx) {
  const tip = (term.coef > 1 ? term.coef : '') + term.name;
  return '<div class="term-chip" role="button"' +
    ' aria-label="' + esc(side + ' ' + (term.sign < 0 ? 'minus ' : '') + tip) + '"' +
    ' data-side="' + side + '" data-idx="' + idx + '"' +
    ' data-tip="' + esc((term.sign < 0 ? '−' : '') + tip) + '"' +
    ' style="border-color:' + term.color + '">' +
    (term.coef > 1 ? '<span class="coef-badge' + (needsSolve() ? ' loud' : '') + '">' + term.coef + '</span>' : '') +
    '<span class="sign-badge' + (term.sign < 0 ? ' neg' : '') + '">' + (term.sign < 0 ? '−' : '+') + '</span>' +
    '<span class="emo">' + term.emoji + '</span>' +
    '<span class="lab-name">' + term.name + '</span></div>';
}

function cellHtml(i, j) {
  const key = G.pairKey(i, j);
  const filled = S.pairs[key];
  const pz = puzzle();
  const prod = pz.products.find(function (p) { return p.key === key; });
  const pend = S.pending && S.pending.key === key;
  if (pend) {
    const L = pz.left[i];
    const R = pz.right[j];
    const numTxt = S.pending.num != null ? fmtSigned(S.pending.num) : '?';
    const mixChoice = S.pending.mix && pz.choices[key].symbols.find(function (s) { return s.key === S.pending.mix; });
    function factorTxt(t) { return (t.sign < 0 ? '−' : '') + t.coef; }
    return '<div class="foil-cell pending" data-cell="' + key + '" data-i="' + i + '" data-j="' + j + '"' +
      ' role="button" aria-label="solve meeting ' + (i + 1) + ' ' + (j + 1) + '">' +
      '<div class="solve-eq">' + factorTxt(L) + ' × ' + factorTxt(R) +
        ' = <span class="num-well' + (S.pending.num != null ? ' set' : '') + '" data-well="num">' + numTxt + '</span></div>' +
      '<div class="sym-well' + (mixChoice ? ' set' : '') + '" data-well="mix">' +
        (mixChoice
          ? mixFace({ square: mixChoice.square, sign: 1, coef: 1, emojiA: mixChoice.emojiA, emojiB: mixChoice.emojiB, colorA: mixChoice.colorA, colorB: mixChoice.colorB, label: mixChoice.label }, false, true)
          : '<span>trait</span>') +
      '</div></div>';
  }
  return '<div class="foil-cell' + (filled ? ' filled' : '') + '" data-cell="' + key + '" data-i="' + i + '" data-j="' + j + '"' +
    ' role="button" aria-label="' + esc(filled ? prodTip(prod) : 'empty meeting ' + (i + 1) + ' ' + (j + 1)) + '">' +
    (filled ? (isFinal() ? mutantHtml(prod) : mixFace(prod, true)) : '') +
    '</div>';
}

function solveTrayHtml() {
  if (!S.pending || !needsSolve()) return '';
  const pz = puzzle();
  const ch = pz.choices[S.pending.key];
  const nums = ch.numbers.map(function (n) {
    return '<button type="button" class="num-chip" data-n="' + n + '"' +
      ' aria-label="product ' + fmtSigned(n) + '">' + fmtSigned(n) + '</button>';
  }).join('');
  const syms = ch.symbols.map(function (s) {
    return '<button type="button" class="sym-pick" data-mix="' + s.key + '"' +
      ' aria-label="' + esc(s.label) + '">' +
      mixFace({ square: s.square, sign: 1, coef: 1, emojiA: s.emojiA, emojiB: s.emojiB, colorA: s.colorA, colorB: s.colorB, label: s.label }, false, true) +
      '<span class="sym-lab">' + esc(s.label) + '</span></button>';
  }).join('');
  return '<div class="solve-tray" id="solveTray">' +
    '<p class="solve-label">Drag the product onto the number well, then the mix onto the trait well.</p>' +
    '<div class="num-bank">' + nums + '</div>' +
    '<div class="sym-bank">' + syms + '</div></div>';
}

function resultRowHtml() {
  const prods = filledProducts();
  const combined = G.orderedCombined(puzzle().left, prods);
  if (!prods.length) {
    return '<div class="result-row" id="resultRow"><span class="lab-note">The formula grows here.</span></div>';
  }
  const ready = filledCount() === meetTotal();
  let html = '<div class="result-row' + (ready ? ' ready' : '') + '" id="resultRow">';
  combined.forEach(function (t, i) {
    const gone = t.coef === 0;
    const mag = Math.abs(t.coef);
    const op = t.coef < 0 ? '−' : (i === 0 && t.coef > 0 ? '' : '+');
    if (i > 0 || t.coef < 0) {
      html += '<span class="result-op' + (t.coef < 0 ? ' neg' : '') + '">' + (gone ? '+' : op) + '</span>';
    }
    html += '<div class="result-token' + (gone ? ' gone' : '') + '" data-tip="' + esc(combinedTip(t)) + '">' +
      (gone ? '<span class="tok-n">0</span>' : (mag > 1 ? '<span class="tok-n">' + mag + '</span>' : '')) +
      (isFinal()
        ? mutantHtml(t)
        : mixFace({
        square: t.square,
        sign: t.coef < 0 ? -1 : 1,
        coef: 1,
        emojiA: t.emojiA,
        emojiB: t.emojiB,
        colorA: t.colorA,
        colorB: t.colorB,
        label: t.label,
      }, true, true)) +
    '</div>';
  });
  return html + '</div>';
}

function chalkHtml() {
  const pz = puzzle();
  const prods = filledProducts();
  let items = '<li class="now">' + pz.promptEmoji + '</li>';
  prods.forEach(function (p) {
    items += '<li>' + prodTip(p) + '</li>';
  });
  if (filledCount() === meetTotal()) {
    const line = pz.expected.map(function (t, i) {
      const mag = Math.abs(t.coef);
      const body = mag === 1 ? t.label : mag + ' ' + t.label;
      const op = t.coef < 0 ? ' − ' : (i === 0 ? '' : ' + ');
      return (i === 0 && t.coef < 0 ? '−' : op) + body;
    }).join('');
    items += '<li class="now">' + line + '</li>';
  }
  return '<div class="chalk"><h3>The sequence</h3><ol>' + items + '</ol></div>';
}

function scientistSpeech() {
  const n = filledCount();
  const need = meetTotal();
  if (S.hatched) return 'Hatched. Each member of one bracket met each member of the other.';
  if (S.feedback && S.feedback.sci) return S.feedback.sci;
  if (needsSolve() && S.pending) {
    if (S.pending.num == null) return 'Multiply the two counts. Drag the product onto the number well — not the sum.';
    if (!S.pending.mix) return isFinal()
      ? 'Pick the trait mix. A correct mix pulls a creature from the vat roster.'
      : 'Now choose the trait. Same on same is bigger. Different traits mix.';
    return 'Number and mix both sit. That meeting will seal.';
  }
  if (n === 0) {
    if (isFinal()) return 'Polynomials now. Every member of one bracket meets every member of the other. Write each product, pick the mix.';
    if (isCounts()) return 'Meet each pair, then write the product yourself and pick the mix. Four meetings.';
    return puzzle().kind === 'traits'
      ? 'Drag each left-hand trait onto every trait in the other bracket. Numbers multiply too. Four meetings.'
      : 'Drag each left-hand creature onto every creature in the other bracket. Four meetings.';
  }
  if (n < need) return (need - n) + ' meeting' + (need - n === 1 ? '' : 's') + ' still open. Each times each.';
  return isFinal() ? 'The vat is full. Hatch the sequence.' : 'The formula is whole. Hatch the beast.';
}

function foilHtml() {
  const pz = puzzle();
  const nL = pz.left.length;
  const nR = pz.right.length;
  const wide = nL > 2 || nR > 2;
  let html = '<div class="foil' + (wide ? ' wide' : '') + '" id="foil" style="' +
    'grid-template-columns:72px repeat(' + nR + ',minmax(64px,1fr));' +
    'grid-template-rows:64px repeat(' + nL + ',minmax(72px,1fr))">';
  html += '<div class="foil-corner">×</div>';
  pz.right.forEach(function (t, j) { html += chipHtml(t, 'right', j); });
  pz.left.forEach(function (t, i) {
    html += chipHtml(t, 'left', i);
    pz.right.forEach(function (_r, j) { html += cellHtml(i, j); });
  });
  return html + '</div>';
}

function playShell() {
  const pz = puzzle();
  const resolved = S.hatched;
  return hudBar() +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt">Sequence <b>' + pz.prompt + '</b>. ' +
      (needsSolve()
        ? 'Meet each pair, then drag the product and pick the mix.'
        : 'Drag left onto right until every member has met every member.') + '</div>' +
    '<div class="lab" id="lab">' +
        '<div class="lab-grid">' +
          '<div class="foil-wrap">' +
            foilHtml() +
            '<div class="meet-count">' + filledCount() + ' / ' + meetTotal() + ' meetings</div>' +
            (needsSolve() ? solveTrayHtml() : '') +
            resultRowHtml() +
            '<p class="lab-note">' + (resolved ? 'The beast holds the formula.' : (filledCount() === meetTotal() ? 'Hatch when the row matches the expansion.' : (needsSolve() ? (isFinal() ? 'Correct mixes hatch a vat creature.' : 'Multiply the counts. Then choose square or mix.') : 'Squares grow bigger. Mixes are a picture of both.'))) + '</p>' +
          '</div>' +
          '<div class="side-col">' +
            '<div class="wizard-card"><div class="sci-fig"><div class="sci-hair"></div><div class="sci-head"></div><div class="sci-body"></div></div>' +
              '<p>' + scientistSpeech() + '</p></div>' +
            chalkHtml() +
          '</div>' +
        '</div>' +
      '</div>' +
    '<div class="play-actions">' +
      (resolved
        ? '<button class="btn btn-primary" data-action="next">Next sequence</button>'
        : '<button class="btn btn-primary" data-action="hatch">Hatch</button>' +
          '<button class="btn btn-secondary" data-action="retry">Clear tray</button>') +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">' + (needsSolve()
      ? 'Drag a product onto the number well, then a trait onto the mix well. Hatch after every meeting.'
      : 'Hover a symbol for its name. Hatch only after all unique pairings.') + '</p>';
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  if (!S.feedback) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.msg + '</div>';
}

function showTip(text, x, y) {
  S.tip = { text: text, x: x + 14, y: y + 14 };
  let el = document.getElementById('mixTip');
  if (!el) {
    el = document.createElement('div');
    el.className = 'mix-tip';
    el.id = 'mixTip';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.style.left = S.tip.x + 'px';
  el.style.top = S.tip.y + 'px';
}

function hideTip() {
  S.tip = null;
  const el = document.getElementById('mixTip');
  if (el) el.remove();
}

function fillPair(i, j) {
  if (S.hatched) return;
  const key = G.pairKey(i, j);
  if (S.pairs[key]) return;
  if (needsSolve()) {
    if (!S.pending || S.pending.key !== key) {
      S.pending = { key: key, i: i, j: j, num: null, mix: null };
    }
    S.feedback = null;
    renderPlay();
    return;
  }
  S.pairs[key] = true;
  S.feedback = null;
  renderPlay();
}

function pendingProd() {
  if (!S.pending) return null;
  return puzzle().products.find(function (p) { return p.key === S.pending.key; });
}

function trySealPending() {
  const prod = pendingProd();
  if (!prod || S.pending.num == null || !S.pending.mix) return false;
  const wantNum = prod.sign * prod.coef;
  const wantMix = G.mixKey(prod.idA, prod.idB);
  if (S.pending.num !== wantNum || S.pending.mix !== wantMix) return false;
  S.pairs[S.pending.key] = true;
  S.pending = null;
  S.feedback = null;
  renderPlay();
  return true;
}

function missCount(sci, msg) {
  S.clean = false;
  S.misses += 1;
  S.streak = 0;
  S.feedback = { ok: false, sci: sci, msg: msg };
  renderPlay();
}

function offerNum(value) {
  if (S.hatched) return;
  if (!S.pending) {
    S.feedback = { ok: false, sci: 'Meet two traits first, then drop the product.', msg: 'Start a meeting, then drag a number onto the well.' };
    renderPlay();
    return;
  }
  const prod = pendingProd();
  const L = puzzle().left[prod.i];
  const R = puzzle().right[prod.j];
  const want = prod.sign * prod.coef;
  if (value !== want) {
    const sum = L.coef + R.coef;
    const trap = Math.abs(value) === sum
      ? L.coef + ' + ' + R.coef + ' is a sum. Multiply: ' + L.coef + ' × ' + R.coef + '.'
      : L.coef + ' × ' + R.coef + ' is not ' + fmtSigned(value) + '.';
    missCount('The well wants the product of the two counts.', trap);
    return;
  }
  S.pending.num = value;
  S.feedback = null;
  if (!trySealPending()) renderPlay();
}

function offerMix(mixKey) {
  if (S.hatched) return;
  if (!S.pending) {
    S.feedback = { ok: false, sci: 'Meet two traits first, then pick the mix.', msg: 'Start a meeting, then choose square or mix.' };
    renderPlay();
    return;
  }
  const prod = pendingProd();
  const want = G.mixKey(prod.idA, prod.idB);
  if (mixKey !== want) {
    const right = prod.square ? 'Same trait on same trait is the bigger square.' : 'Different traits mix — a picture of both.';
    missCount('That is not the trait of this meeting.', right);
    return;
  }
  S.pending.mix = mixKey;
  S.feedback = null;
  if (!trySealPending()) renderPlay();
}

function hatch() {
  if (S.hatched) return;
  const n = filledCount();
  const need = meetTotal();
  if (n < need) {
    S.clean = false;
    S.misses += 1;
    S.streak = 0;
    S.feedback = {
      ok: false,
      sci: 'Every member of one bracket must meet every member of the other. ' + need + ' meetings — not ' + n + '.',
      msg: 'Incomplete sequence. ' + n + ' of ' + need + ' meetings. Keep dragging.',
    };
    renderPlay();
    return;
  }
  S.hatched = true;
  if (S.clean) S.score += 1;
  S.streak += 1;
  if (S.streak > S.bestStreak) S.bestStreak = S.streak;
  const pz = puzzle();
  S.feedback = {
    ok: true,
    msg: pz.prompt + ' expands to the row. The beast is hatched.',
  };
  renderPlay();
}

function bindPlay() {
  const foil = document.getElementById('foil');
  if (!foil || S.hatched) return;

  foil.querySelectorAll('.foil-cell [data-tip]').forEach(function (el) {
    el.addEventListener('pointerenter', function (ev) {
      showTip(el.getAttribute('data-tip'), ev.clientX, ev.clientY);
    });
    el.addEventListener('pointermove', function (ev) {
      if (S.tip) showTip(el.getAttribute('data-tip'), ev.clientX, ev.clientY);
    });
    el.addEventListener('pointerleave', hideTip);
  });

  const result = document.getElementById('resultRow');
  if (result) {
    result.querySelectorAll('[data-tip]').forEach(function (el) {
      el.addEventListener('pointerenter', function (ev) {
        showTip(el.getAttribute('data-tip'), ev.clientX, ev.clientY);
      });
      el.addEventListener('pointermove', function (ev) {
        if (S.tip) showTip(el.getAttribute('data-tip'), ev.clientX, ev.clientY);
      });
      el.addEventListener('pointerleave', hideTip);
    });
  }

  function bindSide(side) {
    const other = side === 'left' ? 'right' : 'left';
    foil.querySelectorAll('.term-chip[data-side="' + side + '"]').forEach(function (chip) {
      chip.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        const srcIdx = Number(chip.dataset.idx);
        const pz = puzzle();
        const src = pz[side][srcIdx];
        try { chip.setPointerCapture(ev.pointerId); } catch (err) {}
        chip.classList.add('dragging');

        const ghost = document.createElement('div');
        ghost.className = 'ghost-chip term-chip';
        ghost.innerHTML = '<span class="emo">' + src.emoji + '</span><span class="lab-name">' + src.name + '</span>';
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
        document.body.appendChild(ghost);
        let lastHit = null;

        function hotAt(x, y) {
          foil.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
          ghost.style.visibility = 'hidden';
          const under = document.elementFromPoint(x, y);
          ghost.style.visibility = 'visible';
          if (!under || !foil.contains(under)) return null;
          const otherChip = under.closest('.term-chip[data-side="' + other + '"]');
          const cell = under.closest('.foil-cell');
          let i;
          let j;
          if (otherChip) {
            otherChip.classList.add('hot');
            i = side === 'left' ? srcIdx : Number(otherChip.dataset.idx);
            j = side === 'left' ? Number(otherChip.dataset.idx) : srcIdx;
          } else if (cell) {
            if (side === 'left' && Number(cell.dataset.i) !== srcIdx) return null;
            if (side === 'right' && Number(cell.dataset.j) !== srcIdx) return null;
            cell.classList.add('hot');
            i = Number(cell.dataset.i);
            j = Number(cell.dataset.j);
          } else {
            showTip((src.sign < 0 ? '−' : '') + (src.coef > 1 ? src.coef : '') + src.name, x, y);
            return null;
          }
          const prod = G.productOf(pz.left[i], pz.right[j]);
          if (needsSolve()) {
            const L = pz.left[i];
            const R = pz.right[j];
            showTip(L.coef + ' × ' + R.coef + ' — pick the product and the mix', x, y);
          } else {
            showTip(prodTip(prod), x, y);
          }
          return { i: i, j: j };
        }

        function move(e) {
          ghost.style.left = e.clientX + 'px';
          ghost.style.top = e.clientY + 'px';
          lastHit = hotAt(e.clientX, e.clientY);
        }

        function up() {
          chip.removeEventListener('pointermove', move);
          chip.removeEventListener('pointerup', up);
          chip.classList.remove('dragging');
          ghost.remove();
          foil.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
          hideTip();
          if (lastHit) fillPair(lastHit.i, lastHit.j);
        }

        chip.addEventListener('pointermove', move);
        chip.addEventListener('pointerup', up);
        lastHit = hotAt(ev.clientX, ev.clientY);
      });
    });
  }
  bindSide('left');
  bindSide('right');
  bindSolve();
}

function bindSolve() {
  const tray = document.getElementById('solveTray');
  const foil = document.getElementById('foil');
  if (!tray || !foil || S.hatched) return;

  function bindBank(sel, kind) {
    tray.querySelectorAll(sel).forEach(function (chip) {
      chip.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        try { chip.setPointerCapture(ev.pointerId); } catch (err) {}
        chip.classList.add('dragging');
        const ghost = document.createElement('div');
        ghost.className = 'ghost-chip term-chip';
        ghost.innerHTML = chip.innerHTML;
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
        const startX = ev.clientX;
        const startY = ev.clientY;
        document.body.appendChild(ghost);
        let hitWell = null;
        let moved = false;

        function wellAt(x, y) {
          foil.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
          ghost.style.visibility = 'hidden';
          const under = document.elementFromPoint(x, y);
          ghost.style.visibility = 'visible';
          if (!under) return null;
          const well = under.closest('[data-well="' + kind + '"]') ||
            (under.closest('.foil-cell.pending') && foil.querySelector('[data-well="' + kind + '"]'));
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
          hitWell = wellAt(e.clientX, e.clientY);
        }
        function up() {
          chip.removeEventListener('pointermove', move);
          chip.removeEventListener('pointerup', up);
          chip.classList.remove('dragging');
          ghost.remove();
          foil.querySelectorAll('.hot').forEach(function (h) { h.classList.remove('hot'); });
          if (hitWell || !moved) {
            if (kind === 'num') offerNum(Number(chip.dataset.n));
            else offerMix(chip.dataset.mix);
          }
        }
        chip.addEventListener('pointermove', move);
        chip.addEventListener('pointerup', up);
        hitWell = wellAt(ev.clientX, ev.clientY);
      });
    });
  }
  bindBank('.num-chip', 'num');
  bindBank('.sym-pick', 'mix');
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
    level_id: 'bin-expand',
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
  resetBoard();
  renderPlay();
}

function startRun(kind) {
  S.runKind = kind;
  S.deck = G.makeDeck(kind, (Date.now() ^ (kind === 'final' ? 29 : (kind === 'expert' ? 23 : (kind === 'hard' ? 17 : 9)))) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.clean = true;
  S._saved = null;
  S._achs = [];
  resetBoard();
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
    '<h2 style="margin-top:10px">The lab is still humming.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' sequences hatched first try</p>' + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Play again</button></div></div>';
}

function renderPlay() {
  hideTip();
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  renderFb();
  bindPlay();
}

function render() {
  hideTip();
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
    if (S.lessonPage < 4) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun('normal');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'hatch') { hatch(); return; }
  if (act === 'retry') {
    S.clean = false;
    resetBoard();
    renderPlay();
    return;
  }
  if (act === 'next') { nextPuzzle(); return; }
});

api.lab.creatures().then(function (rows) {
  if (Array.isArray(rows) && rows.length) S.creatures = rows;
});

render();
