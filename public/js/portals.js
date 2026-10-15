'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();
const avatarCfg = Avatar.fromUser(user);
const G = PortalsGen;
const TITLES = { normal: 'Dock', hard: 'Warp' };
const MAX_SCORE = 1000;

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'normal' : null,
  parcels: [],
  portals: [],
  selected: null,
  feedback: null,
  misses: 0,
  delivered: 0,
  startedAt: 0,
  elapsed: 0,
  ticking: false,
  _tick: null,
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

function remOf(p) { return p.exp - p.shrinkExp; }

function parcelAmt(p) { return G.fmtVal(p.coeffTenths, remOf(p)); }

function parcelScale(p) {
  const rem = remOf(p);
  const t = p.exp <= 0 ? 1 : (p.exp - rem) / p.exp;
  const clamped = Math.max(0, Math.min(1.25, t));
  return 1.65 - 0.95 * clamped;
}

function portalPx(coeffTenths) {
  const a = coeffTenths / 10;
  return Math.round(70 + a * 8);
}

function matchesPortal(p, gate) {
  return p.colorId === gate.colorId && remOf(p) === 0 && p.coeffTenths === gate.coeffTenths;
}

function tooSmallFor(p, gate) {
  return p.colorId === gate.colorId && remOf(p) < 0;
}

function hudBar() {
  const left = S.parcels.filter(function (p) { return !p.delivered; }).length;
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'md', scale: 3 }) +
    '<div><h1>🌀 ' + TITLES[S.runKind] + '</h1>' +
    '<p>Gates left ' + left + ' · <span class="clock" id="runClock">' + (S.elapsed / 1000).toFixed(1) + 's</span></p></div></div>';
}

function renderMenu() {
  return '<div class="ds-hero">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<div><h1>🌀 Delivery Portals</h1>' +
    '<p>The dock gates will only take a parcel whose leading digits fit — scientific notation, 1 ≤ a &lt; 10. Shrink by a power of ten, then drag through the matching color.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>The gates</h3><p>How 4500 of sun-silk becomes 4.5 × 10³.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="normal"><div class="mc-icon">10¹</div><h3>Dock</h3><p>Four parcels. Powers 10¹ to 10³. Timed.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="hard"><div class="mc-icon">10⁵</div><h3>Warp</h3><p>Six parcels. Deeper powers of ten.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'First dispatch' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2>The gates want a leading digit</h2>' +
    '<p class="lesson-lead">The wing shrank by any lid. Here the lid is always <strong>ten</strong>. Write a huge count as a × 10<sup>n</sup> with 1 ≤ a &lt; 10.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Parcel 4500</strong><span>Sun-silk, far too wide for the gate. That count is 4.5 × 10<sup>3</sup>.</span></div>' +
      '<div class="sym-card"><strong>Gate 4.5 × 10³</strong><span>Same color, mouth sized to 4.5. Shrink three tens and it fits.</span></div>' +
    '</div>';
}

function lesson1() {
  return '<h2>The shrinking spell is 10<sup>x</sup></h2>' +
    '<p>Pick a parcel, then a wand. 10<sup>3</sup> divides by a thousand at once. 10<sup>1</sup> three times is the same walk: 4500 → 450 → 45 → 4.5.</p>' +
    '<div class="sym-grid">' +
      '<div class="sym-card"><strong>Too big</strong><span>Still a whole extra ten. The gate will not take it — shrink again.</span></div>' +
      '<div class="sym-card"><strong>Too small</strong><span>You walked past \(a\). It slips through. The parcel restores; the clock does not.</span></div>' +
    '</div>';
}

function lesson2() {
  return '<h2>Color and size</h2>' +
    '<p>Every gate is a color and a coefficient. A viridian 4.5 will not take sun-silk 4.5. Drag only when the number on the parcel equals \(a\).</p>' +
    '<p class="lesson-lead">The dispatch ends when every gate is used. Faster clean runs score more.</p>';
}

function spellGridHtml() {
  let html = '<div class="spell-grid">';
  for (let k = 1; k <= 5; k++) {
    html += '<button class="spell-card" data-action="spell" data-k="' + k + '">' +
      '<div class="spell-sigil">10<sup>' + k + '</sup></div>' +
      '<span class="pick-label">Shrink 10<sup>' + k + '</sup></span></button>';
  }
  return html + '</div>';
}

function chalkHtml() {
  let items = '';
  S.parcels.forEach(function (p) {
    const now = S.selected === p.id && !p.delivered;
    const sci = G.fmtSci(p.coeffTenths, p.exp);
    if (p.delivered) {
      items += '<li>' + p.name + ': ' + sci + ' seated</li>';
    } else {
      items += '<li class="' + (now ? 'now' : '') + '">' + p.name + ' ' + parcelAmt(p) +
        ' → ' + sci + '</li>';
    }
  });
  return '<div class="chalk"><h3>The docket</h3><ol>' + items + '</ol></div>';
}

function wizardSpeech() {
  if (S.feedback && S.feedback.wizard) return S.feedback.wizard;
  const left = S.parcels.filter(function (p) { return !p.delivered; }).length;
  if (!left) return 'Every gate took its parcel. The dock is quiet.';
  if (!S.selected) return 'The portals opened at the wrong size. Pick a parcel, shrink by a power of ten, then drag it through its color.';
  const p = S.parcels.find(function (x) { return x.id === S.selected; });
  if (!p) return 'Pick a parcel.';
  if (remOf(p) === 0) return 'That is the leading digits. Drag ' + p.name + ' through the matching gate.';
  return p.name + ' is still ' + parcelAmt(p) + '. The gate wants ' + G.fmtCoeff(p.coeffTenths) + '.';
}

function powBadge(p) {
  if (!p.shrinkExp) return '';
  return '<div class="parcel-pow">10<sup>' + p.shrinkExp + '</sup></div>';
}

function dockHtml() {
  let parcels = '';
  S.parcels.forEach(function (p) {
    const scale = p.delivered ? 0.4 : parcelScale(p);
    const placed = p.left != null && p.top != null && !p.delivered;
    const pos = placed ? 'left:' + p.left + 'px;top:' + p.top + 'px;' : '';
    parcels += '<div class="parcel-wrap' + (S.selected === p.id ? ' selected' : '') +
      (p.delivered ? ' gone' : '') + (placed ? ' placed' : '') +
      '" data-id="' + p.id + '" id="parcel-' + p.id + '"' +
      (placed ? ' style="' + pos + '"' : '') + '>' +
      '<div class="parcel" style="--ink:' + p.color + ';transform:scale(' + scale + ')">' +
        '<div class="parcel-amt">' + parcelAmt(p) + '</div>' +
        powBadge(p) +
      '</div>' +
      '<div class="parcel-tag">' + p.name + '</div></div>';
  });
  let portals = '';
  S.portals.forEach(function (g) {
    const px = portalPx(g.coeffTenths);
    const p = S.parcels.find(function (x) { return x.id === g.id; });
    const ready = p && !p.delivered && remOf(p) === 0;
    portals += '<div class="portal' + (g.filled ? ' filled' : '') + (ready ? ' open' : '') +
      '" data-id="' + g.id + '" id="portal-' + g.id + '" style="--ink:' + g.color +
      ';width:' + px + 'px;height:' + px + 'px">' +
      '<div class="gate-cap">' + g.name + '</div>' +
      '<div class="sci">' + G.fmtSci(g.coeffTenths, g.exp) + '</div></div>';
  });
  return '<div class="dock" id="dock">' +
    '<div class="dock-grid">' +
      '<div class="dock-col"><h3>Parcels</h3><div class="parcel-row">' + parcels + '</div></div>' +
      '<div class="dock-col"><h3>Portals</h3><div class="portal-row">' + portals + '</div></div>' +
    '</div>' +
    '<p class="dock-note">Shrink with 10<sup>x</sup>, then drag into the gate of the same color.</p>' +
  '</div>';
}

function playShell() {
  const busy = S.parcels.every(function (p) { return p.delivered; });
  return hudBar() +
    hud('<button class="btn btn-secondary" data-action="menu">Modes</button>') +
    '<div class="prompt">Shrink each parcel by a power of ten until it matches its gate. Color and size both matter. The clock is running.</div>' +
    spellGridHtml() +
    '<div class="yard pack-yard">' +
      dockHtml() +
      '<div class="side-col">' +
        '<div class="wizard-card"><div class="wizard-fig"><div class="wiz-hat"></div><div class="wiz-head"></div><div class="wiz-body"></div></div>' +
          '<p>' + wizardSpeech() + '</p></div>' +
        chalkHtml() +
      '</div>' +
    '</div>' +
    '<div class="play-actions">' +
      '<button class="btn btn-secondary" data-action="restore"' + (S.selected && !busy ? '' : ' disabled') + '>Restore parcel</button>' +
    '</div>' +
    '<div id="playFb"></div>' +
    '<p class="hint">10<sup>n</sup> moves the decimal point n places. Stop when 1 ≤ a &lt; 10, then drag.</p>';
}

function renderFb() {
  const el = document.getElementById('playFb');
  if (!el) return;
  if (!S.feedback) { el.innerHTML = ''; return; }
  el.innerHTML = '<div class="fb ' + (S.feedback.ok ? 'ok' : 'bad') + '">' + S.feedback.msg + '</div>';
}

function selectedParcel() {
  return S.parcels.find(function (p) { return p.id === S.selected; }) || null;
}

function pickParcel(id) {
  const p = S.parcels.find(function (x) { return x.id === id; });
  if (!p || p.delivered) return;
  S.selected = id;
  S.feedback = null;
  renderPlay();
}

function applySpell(k) {
  const p = selectedParcel();
  if (!p || p.delivered) {
    S.feedback = { ok: false, msg: 'Pick a parcel first.', wizard: 'Touch a parcel, then a wand.' };
    renderPlay();
    return;
  }
  p.shrinkExp = Math.min(p.shrinkExp + k, p.exp + 2);
  S.feedback = {
    ok: remOf(p) === 0,
    msg: remOf(p) === 0
      ? p.name + ' is ' + G.fmtCoeff(p.coeffTenths) + '. Drag it through the ' + p.name + ' gate.'
      : p.name + ' is now ' + parcelAmt(p) + '.',
    wizard: remOf(p) === 0
      ? 'The leading digits fit. Same color, then seat.'
      : (remOf(p) < 0 ? 'That is smaller than a. Restore, or you will slip through.' : null),
  };
  renderPlay();
}

function restoreSelected() {
  const p = selectedParcel();
  if (!p || p.delivered) return;
  p.shrinkExp = 0;
  S.feedback = { ok: false, msg: p.name + ' restored to ' + parcelAmt(p) + '.', wizard: 'Shrink again. The clock kept walking.' };
  renderPlay();
}

function tryDeliver(parcelId, portalId) {
  const p = S.parcels.find(function (x) { return x.id === parcelId; });
  const g = S.portals.find(function (x) { return x.id === portalId; });
  if (!p || !g || p.delivered || g.filled) return;
  if (p.colorId !== g.colorId) {
    S.feedback = {
      ok: false,
      msg: p.name + ' does not match the ' + g.name + ' gate.',
      wizard: 'Color first. Size second.',
    };
    renderPlay();
    return;
  }
  if (matchesPortal(p, g)) {
    p.delivered = true;
    g.filled = true;
    S.delivered += 1;
    S.selected = null;
    S.feedback = {
      ok: true,
      msg: G.fmtSci(p.coeffTenths, p.exp) + ' — ' + p.name + ' seated.',
    };
    if (S.parcels.every(function (x) { return x.delivered; })) {
      renderPlay();
      finishRun();
      return;
    }
    renderPlay();
    return;
  }
  if (tooSmallFor(p, g)) {
    S.misses += 1;
    p.shrinkExp = 0;
    S.feedback = {
      ok: false,
      msg: p.name + ' slipped through the gate. Restored.',
      wizard: 'Past a. Restore and shrink until 1 ≤ a &lt; 10.',
    };
    renderPlay();
    return;
  }
  S.feedback = {
    ok: false,
    msg: parcelAmt(p) + ' is still bigger than ' + G.fmtCoeff(g.coeffTenths) + '. Shrink more.',
    wizard: 'Too much parcel left. The mouth is only the leading digits.',
  };
  renderPlay();
}

function bindDrag() {
  const dock = document.getElementById('dock');
  if (!dock) return;
  document.querySelectorAll('.parcel-wrap').forEach(function (wrap) {
    if (wrap.classList.contains('gone')) return;
    wrap.addEventListener('pointerdown', function (ev) {
      const id = wrap.dataset.id;
      const p = S.parcels.find(function (x) { return x.id === id; });
      if (!p || p.delivered) return;
      S.selected = id;
      ev.preventDefault();
      try { wrap.setPointerCapture(ev.pointerId); } catch (err) {}
      const r = wrap.getBoundingClientRect();
      const b = dock.getBoundingClientRect();
      if (p.left == null || p.top == null) {
        p.left = r.left - b.left;
        p.top = r.top - b.top;
      }
      const dx = ev.clientX - r.left;
      const dy = ev.clientY - r.top;
      wrap.classList.add('dragging', 'placed');
      wrap.style.position = 'absolute';
      wrap.style.left = p.left + 'px';
      wrap.style.top = p.top + 'px';
      function move(e) {
        const left = e.clientX - b.left - dx;
        const top = e.clientY - b.top - dy;
        wrap.style.left = left + 'px';
        wrap.style.top = top + 'px';
      }
      function up() {
        wrap.removeEventListener('pointermove', move);
        wrap.removeEventListener('pointerup', up);
        wrap.classList.remove('dragging');
        const maxL = Math.max(0, b.width - wrap.offsetWidth);
        const maxT = Math.max(0, b.height - wrap.offsetHeight);
        p.left = Math.max(0, Math.min(maxL, parseFloat(wrap.style.left) || 0));
        p.top = Math.max(0, Math.min(maxT, parseFloat(wrap.style.top) || 0));
        wrap.style.left = p.left + 'px';
        wrap.style.top = p.top + 'px';
        const pr = wrap.getBoundingClientRect();
        let hit = null;
        document.querySelectorAll('.portal').forEach(function (gate) {
          const gr = gate.getBoundingClientRect();
          const overlap = !(pr.right < gr.left - 12 || pr.left > gr.right + 12 ||
            pr.bottom < gr.top - 12 || pr.top > gr.bottom + 12);
          if (overlap) hit = gate.dataset.id;
        });
        if (hit) tryDeliver(id, hit);
        else {
          document.querySelectorAll('.parcel-wrap').forEach(function (el) {
            el.classList.toggle('selected', el.dataset.id === id);
          });
        }
      }
      wrap.addEventListener('pointermove', move);
      wrap.addEventListener('pointerup', up);
    });
  });
}

function tickClock() {
  if (!S.ticking || S.screen !== 'play') return;
  S.elapsed = Date.now() - S.startedAt;
  const el = document.getElementById('runClock');
  if (el) el.textContent = (S.elapsed / 1000).toFixed(1) + 's';
  S._tick = requestAnimationFrame(tickClock);
}

function starsFrom(score, total) {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.8) return 3;
  if (pct >= 0.5) return 2;
  return 1;
}

function finishRun() {
  S.ticking = false;
  if (S._tick) cancelAnimationFrame(S._tick);
  S.elapsed = Date.now() - S.startedAt;
  const score = G.timePoints(S.elapsed, S.parcels.length, S.misses);
  S.screen = 'complete';
  S._final = { score: score, total: MAX_SCORE, stars: starsFrom(score, MAX_SCORE), elapsed: S.elapsed, misses: S.misses };
  render();
  api.scores.submit({
    game_id: 'wizard',
    level_id: 'sci-note',
    score: score,
    total: MAX_SCORE,
    difficulty: S.runKind,
    stars: S._final.stars,
    best_streak: S.parcels.length,
    play_mode: _playMode,
    node_id: _nodeId,
  }).then(function (r) {
    S._saved = !r || r.error ? 'error' : 'ok';
    S._achs = (r && r.newAchievements) || [];
    render();
  }).catch(function () { S._saved = 'error'; render(); });
}

function placeParcelsInitial() {
  const cols = 2;
  const cellW = 142;
  const cellH = 170;
  S.parcels.forEach(function (p, i) {
    p.left = 12 + (i % cols) * cellW;
    p.top = 36 + Math.floor(i / cols) * cellH;
  });
}

function startRun(kind) {
  S.runKind = kind;
  const d = G.makeDispatch(kind === 'hard', (Date.now() ^ (kind === 'hard' ? 21 : 7)) & 0xfffffff);
  S.parcels = d.parcels;
  S.portals = d.portals;
  placeParcelsInitial();
  S.selected = null;
  S.feedback = null;
  S.misses = 0;
  S.delivered = 0;
  S.startedAt = Date.now();
  S.elapsed = 0;
  S.ticking = true;
  S._saved = null;
  S._achs = [];
  S.screen = 'play';
  render();
  if (S._tick) cancelAnimationFrame(S._tick);
  S._tick = requestAnimationFrame(tickClock);
}

function renderComplete() {
  const f = S._final || { score: 0, total: MAX_SCORE, stars: 1, elapsed: 0, misses: 0 };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--muted)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(function (a) { return '<div>' + a.icon + ' ' + a.name + '</div>'; }).join('');
  return '<div class="complete-card">' +
    Avatar.canvasHtml(avatarCfg, { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">The gates are still.</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' · ' + (f.elapsed / 1000).toFixed(1) + 's · ' + f.misses + ' slip' + (f.misses === 1 ? '' : 's') + '</p>' +
    save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Dispatch again</button></div></div>';
}

function renderPlay() {
  const app = document.getElementById('app');
  app.innerHTML = playShell();
  Avatar.hydrate(app);
  renderFb();
  bindDrag();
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
  if (act === 'menu') { S.ticking = false; S.screen = 'menu'; render(); return; }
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
  if (act === 'spell') { applySpell(Number(el.dataset.k)); return; }
  if (act === 'restore') { restoreSelected(); return; }
});

render();
