'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = AlchemyGen;
const TITLES = { normal: 'Apprentice', hard: 'Adept' };

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  deck: [],
  index: 0,
  spell: null,
  locked: false,
  num: 1,
  den: 1,
  shrinks: 0,
  log: [],
  phase: 'idle',
  seated: false,
  pour: true,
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
  if (e < 0) return n + '<sup>−' + Math.abs(e) + '</sup>';
  return n + '<sup>' + e + '</sup>';
}

function amt() { return G.fmtAmt(S.num, S.den); }

function curValue() { return S.num / S.den; }

function targetValue() { return 1 / puzzle().targetDen; }

function matches() {
  return S.num * puzzle().targetDen === S.den;
}

function tooSmall() {
  return S.num * puzzle().targetDen < S.den;
}

function vialScale() {
  const pz = puzzle();
  const start = pz.start;
  const tgt = 1 / pz.targetDen;
  const cur = Math.max(curValue(), tgt / 8);
  const span = Math.log(start) - Math.log(tgt);
  const t = span === 0 ? 1 : (Math.log(start) - Math.log(cur)) / span;
  const clamped = Math.max(0, Math.min(1.25, t));
  return 1.7 - 1.0 * clamped;
}

function hudBar() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>🧪 ' + TITLES[S.runKind] + '</h1>' +
    '<p>Brew ' + (S.index + 1) + ' of 6 · seated ' + S.score + '</p></div></div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🧪 Alchemical Wing</h1>' +
    '<p>A giant vial is poured to a power of n. Pick a shrinking spell. Each shrink divides by the number on the wand. Seat the vial in the box marked with the negative power.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The spell</h3><p>How 25 of viridian shrinks to 1/25.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">⁻¹</div><h3>Apprentice</h3><p>Six pours. Boxes marked n<sup>−1</sup> or n<sup>−2</sup>.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">⁻⁴</div><h3>Adept</h3><p>Deeper negatives. Longer shrinks.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'First pour' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>The shrinking spell</h2>' +
    '<p class="lesson-lead">The hut grew piles by multiplying. The packing table divided back to one crate. Here the pour starts at a <strong>power</strong>, and the box wants a <strong>share</strong>.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Pour n<sup>X</sup></strong><span>The giant vial fills with that many measures of potion. 5<sup>2</sup> = 25 of viridian.</span></div>' +
      '<div class="sym-card"><strong>Box n<sup>−Y</sup></strong><span>The marker is a fraction: 5<sup>−2</sup> = 1/25. Same lid, exponent through zero and below.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>Through one, into a fraction</h2>' +
    '<p>Pick the wand whose number matches the potion. Each shrink ÷ that number. The chalkboard keeps the exponent.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>25 → 5 → 1</strong><span>5<sup>2</sup>, 5<sup>1</sup>, 5<sup>0</sup>. One whole vial is a nest of zero.</span></div>' +
      '<div class="sym-card"><strong>1 → 1/5 → 1/25</strong><span>5<sup>−1</sup>, 5<sup>−2</sup>. Negative means one over the positive power.</span></div>' +
    '</div>' +
    '<p class="lesson-lead">X and Y need not match. Pour 5<sup>2</sup> into a box marked 5<sup>−1</sup> and you shrink three times: 25 → 5 → 1 → 1/5.</p>';
}

function lesson2() {
  return '<h2>Seat the vial</h2>' +
    '<p>When the potion equals the fraction on the box, <strong>drag the vial into the box</strong>.</p>' +
    '<p>Too big: it will not fit — shrink again. Too small: it slips through — you overshot. Wrong wand never lands on that fraction.</p>' +
    '<p class="lesson-lead">The only law here: n<sup>−Y</sup> = 1/n<sup>Y</sup>.</p>';
}

function resetBrew() {
  const pz = puzzle();
  S.spell = null;
  S.locked = false;
  S.num = pz.start;
  S.den = 1;
  S.shrinks = 0;
  S.log = [{ amt: String(pz.start), exp: pz.startExp }];
  S.phase = 'idle';
  S.seated = false;
  S.pour = true;
  S.feedback = null;
}

function spellGridHtml() {
  let html = '<div class="spell-grid">';
  for (let k = 2; k <= 10; k++) {
    const chosen = S.spell === k ? ' chosen' : '';
    const dis = (S.locked && S.spell !== k) || S.seated || (S.feedback && S.feedback.ok);
    html += '<button class="spell-card' + chosen + '" data-action="spell" data-n="' + k + '"' +
      (dis ? ' disabled' : '') + '><div class="spell-sigil"><span>' + k + '</span></div>' +
      '<span class="pick-label">Spell ' + k + '</span></button>';
  }
  return html + '</div>';
}

function chalkHtml() {
  const pz = puzzle();
  let items = '<li class="now">Pour ' + pz.start + ' = ' + sup(pz.n, pz.startExp) +
    ' · box ' + sup(pz.n, -pz.negExp) + ' = 1/' + pz.targetDen + '</li>';
  S.log.forEach(function (row, i) {
    const now = i === S.log.length - 1 && !S.seated;
    if (row.exp != null) {
      items += '<li class="' + (now ? 'now' : '') + '">' + row.amt + ' = ' + sup(pz.n, row.exp) + '</li>';
    } else {
      items += '<li class="' + (now ? 'now' : '') + '">' + row.amt + '</li>';
    }
  });
  if (S.seated) {
    items += '<li class="now">' + sup(pz.n, -pz.negExp) + ' = 1/' + pz.n + '<sup>' + pz.negExp + '</sup></li>';
  }
  return '<div class="chalk"><h3>The pour</h3><ol>' + items + '</ol></div>';
}

function wizardSpeech() {
  const pz = puzzle();
  if (S.seated) {
    return 'Seated. ' + sup(pz.n, -pz.negExp) + ' is one over ' + sup(pz.n, pz.negExp) + '.';
  }
  if (S.feedback && S.feedback.bad) return S.feedback.wizard || 'The vial does not match the box.';
  if (!S.spell) return 'I poured ' + pz.start + ' measures of ' + pz.potion + '. The box wants 1/' + pz.targetDen + '. Pick a shrinking spell.';
  return 'Shrink until the vial is 1/' + pz.targetDen + ', then drag it into the box.';
}

function vialMarkup(pz, scale, extraClass) {
  const fill = S.den === 1 ? Math.min(86, 40 + 8 * Math.log(S.num + 1)) : 72;
  return '<div class="vial' + (extraClass ? ' ' + extraClass : '') + '" id="vial" style="transform:scale(' + scale + ')">' +
    '<div class="vial-neck"></div>' +
    '<div class="vial-body"><div class="vial-liquid' + (S.pour ? ' pour' : '') +
      '" style="--pot:' + pz.color + ';--fill:' + fill + '%"></div>' +
      '<div class="vial-amt">' + amt() + '</div></div>' +
  '</div>';
}

function benchHtml() {
  const pz = puzzle();
  const ready = matches() && !S.seated;
  return '<div class="bench" id="bench">' +
    '<div class="bench-grid">' +
      '<div class="vial-stage">' +
        (S.seated
          ? '<div class="vial-ghost">Seated in the box.</div>'
          : '<div class="vial-wrap' + (ready ? ' ready' : '') + '" id="vialWrap" role="button" aria-label="Potion vial">' +
              vialMarkup(pz, vialScale()) + '</div>') +
      '</div>' +
      '<div class="pour-gap"></div>' +
      '<div class="neg-box' + (ready ? ' open' : '') + (S.seated ? ' filled' : '') + '" id="negBox" aria-label="Fraction box 1/' + pz.targetDen + '">' +
        (S.seated
          ? '<div class="vial mini"><div class="vial-neck"></div>' +
            '<div class="vial-body"><div class="vial-liquid" style="--pot:' + pz.color + ';--fill:78%"></div></div></div>' +
            '<div class="frac">1/' + pz.targetDen + '</div>' +
            '<div class="pow">' + sup(pz.n, -pz.negExp) + '</div>'
          : '<div class="box-cap">BOX</div>' +
            '<div class="frac">1/' + pz.targetDen + '</div>' +
            '<div class="pow">' + sup(pz.n, -pz.negExp) + '</div>') +
      '</div>' +
    '</div>' +
    '<p class="bench-note">' + (S.seated ? 'The vial fits the mark.' : (ready ? 'Drag the vial into the box.' : 'Shrink, then seat.')) + '</p>' +
  '</div>';
}

function playShell() {
  const pz = puzzle();
  const busy = S.phase === 'shrinking';
  const resolved = S.feedback && S.feedback.ok;
  const canShrink = !busy && !resolved && S.spell && !S.seated && S.shrinks < 10;
  return hudBar() +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt">Pour <b>' + pz.start + '</b> of ' + pz.potion + ' (' + sup(pz.n, pz.startExp) +
      '). Box: <b>1/' + pz.targetDen + '</b> = ' + sup(pz.n, -pz.negExp) + '.</div>' +
    spellGridHtml() +
    '<div class="yard pack-yard">' +
      benchHtml() +
      '<div class="side-col">' +
        '<div class="wizard-card"><div class="wizard-fig"><div class="wiz-hat"></div><div class="wiz-head"></div><div class="wiz-body"></div></div>' +
          '<p>' + wizardSpeech() + '</p></div>' +
        chalkHtml() +
      '</div>' +
    '</div>' +
    '<div class="play-actions">' +
      (resolved
        ? '<button class="btn btn-primary" data-action="next">Next pour</button>'
        : '<button class="btn btn-primary" data-action="shrink"' + (canShrink ? '' : ' disabled') + '>Shrink</button>' +
          '<button class="btn btn-secondary" data-action="retry">Pour again</button>') +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">Each shrink divides by the wand. Drag into the box only when the measures match the fraction.</p>';
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  if (!S.feedback) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.msg + '</div>';
}

function pickSpell(n) {
  if (S.locked || S.seated || (S.feedback && S.feedback.ok)) return;
  S.spell = n;
  S.feedback = null;
  S.pour = false;
  renderPlay();
}

function doShrink() {
  if (!S.spell || S.seated || S.phase !== 'idle' || (S.feedback && S.feedback.ok)) return;
  S.phase = 'shrinking';
  S.locked = true;
  S.pour = false;
  S.feedback = null;
  renderPlay();
  setTimeout(function () {
    S.den *= S.spell;
    const g = G.gcd(S.num, S.den);
    S.num /= g; S.den /= g;
    S.shrinks += 1;
    const pz = puzzle();
    const exp = (S.spell === pz.n) ? (pz.startExp - S.shrinks) : null;
    S.log.push({ amt: amt(), exp: exp });
    S.phase = 'idle';
    renderPlay();
  }, 380);
}

function trySeat() {
  if (S.seated || (S.feedback && S.feedback.ok)) return;
  const pz = puzzle();
  if (matches()) {
    S.seated = true;
    if (S.clean) S.score += 1;
    S.streak += 1;
    if (S.streak > S.bestStreak) S.bestStreak = S.streak;
    S.feedback = {
      ok: true,
      msg: sup(pz.n, -pz.negExp) + ' = 1/' + pz.n + '<sup>' + pz.negExp + '</sup>. The vial matches the box.',
    };
    renderPlay();
    return;
  }
  if (tooSmall()) {
    S.clean = false;
    S.misses += 1;
    S.streak = 0;
    const fb = {
      ok: false,
      bad: true,
      msg: amt() + ' is smaller than 1/' + pz.targetDen + '. The vial slipped through. Pour again.',
      wizard: 'You shrank past the box. Negative is exact — not smaller than the mark.',
    };
    resetBrew();
    S.feedback = fb;
    renderPlay();
    return;
  }
  S.feedback = {
    ok: false,
    bad: true,
    msg: amt() + ' still bigger than 1/' + pz.targetDen + '. Shrink until it matches, then drag.',
    wizard: 'Too much potion left. The box will not take a fat vial.',
  };
  renderPlay();
}

function bindVial() {
  const wrap = document.getElementById('vialWrap');
  const box = document.getElementById('negBox');
  const bench = document.getElementById('bench');
  if (!wrap || !box || !bench || S.seated) return;
  wrap.addEventListener('pointerdown', function (ev) {
    if (S.phase !== 'idle' || S.seated) return;
    ev.preventDefault();
    try { wrap.setPointerCapture(ev.pointerId); } catch (err) {}
    const r = wrap.getBoundingClientRect();
    const b = bench.getBoundingClientRect();
    const dx = ev.clientX - r.left;
    const dy = ev.clientY - r.top;
    wrap.classList.add('dragging');
    wrap.style.position = 'absolute';
    wrap.style.left = (r.left - b.left) + 'px';
    wrap.style.top = (r.top - b.top) + 'px';
    wrap.style.transform = wrap.style.transform;
    function move(e) {
      wrap.style.left = (e.clientX - b.left - dx) + 'px';
      wrap.style.top = (e.clientY - b.top - dy) + 'px';
    }
    function up() {
      wrap.removeEventListener('pointermove', move);
      wrap.removeEventListener('pointerup', up);
      wrap.classList.remove('dragging');
      const vial = document.getElementById('vial') || wrap;
      const vr = vial.getBoundingClientRect();
      const br = box.getBoundingClientRect();
      const hit = !(vr.right < br.left - 20 || vr.left > br.right + 20 ||
                    vr.bottom < br.top - 20 || vr.top > br.bottom + 20);
      wrap.style.position = '';
      wrap.style.left = '';
      wrap.style.top = '';
      if (hit) trySeat();
    }
    wrap.addEventListener('pointermove', move);
    wrap.addEventListener('pointerup', up);
  });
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
    level_id: 'pow-neg',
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
  resetBrew();
  renderPlay();
}

function startRun(kind) {
  S.runKind = kind;
  S.deck = G.makeDeck(kind === 'hard', (Date.now() ^ (kind === 'hard' ? 13 : 5)) & 0xfffffff);
  S.index = 0;
  S.score = 0;
  S.misses = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.clean = true;
  S._saved = null;
  S._achs = [];
  resetBrew();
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
    '<h2 style="margin-top:10px">The wing is stoppered.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' vials seated first try</p>' + save + ach +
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
  bindVial();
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
  if (act === 'spell') { pickSpell(Number(el.dataset.n)); return; }
  if (act === 'shrink') { doShrink(); return; }
  if (act === 'retry') { resetBrew(); renderPlay(); return; }
  if (act === 'next') { nextPuzzle(); return; }
});

render();
