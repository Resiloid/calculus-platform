'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const KEYS = [
  { id: 'true',  label: 'True' },
  { id: 'false', label: 'False' },
  { id: 'not',   label: 'Not a set' },
];

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'classic' : null,
  deck: [],
  index: 0,
  feedback: null,
  score: 0,
  total: 0,
  rushLeft: 60,
  rushTimer: null,
};

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function renderMenu() {
  return '<div class="roster-hero">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    '<div><h1>{ } The Roster</h1>' +
    '<p>The bin-keeper chalks what is in the crate. You judge each writing: true, false, or not even a set.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>How the chalk works</h3><p>Braces, elements, and ∈.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="classic"><div class="mc-icon">📋</div><h3>Classic</h3><p>12 labels. The keeper waits while you think.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="rush"><div class="mc-icon">⏱️</div><h3>Rush</h3><p>One minute of crates.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Classic' : 'Got it') : 'Next') +
      '</button></div></div>';
}

function lesson0() {
  return '<div class="roster-hero" style="margin-bottom:12px">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) + '</div>' +
    '<h2>Roster braces</h2>' +
    '<p>A set is a collection of elements. Roster notation lists them inside <strong>{ }</strong>.</p>' +
    '<div class="chalk">{1, 4, 4, 7}</div>' +
    '<p>Order does not matter. Repeats do not add a new member. {1, 4, 4, 7} has three elements: 1, 4, and 7.</p>' +
    '<p style="color:var(--muted);margin-top:10px">∅ and {} both name the empty crate — a set with nothing in it.</p>';
}

function lesson1() {
  return '<h2>∈ and “not a set”</h2>' +
    '<p><strong>∈</strong> means “is an element of”. The thing on the right must be a set.</p>' +
    '<div class="chalk">3 ∈ {1, 3, 5}</div>' +
    '<p>True. Round brackets <strong>(1, 3, 5)</strong> name an ordered triple, not a set. Broken chalk like <strong>{1, 3, 5</strong> is not notation at all — choose <em>Not a set</em>.</p>' +
    '<p style="margin-top:10px">{1} is a set whose only element is 1. That is not the same as the number 1, so {1} ∈ {1, 2} is false.</p>';
}

function startRun(kind) {
  clearInterval(S.rushTimer);
  S.runKind = kind;
  S.screen = 'play';
  S.index = 0;
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  S._saved = null;
  S._achs = [];
  S.rushLeft = 60;
  const n = kind === 'classic' ? 12 : 80;
  S.deck = RosterGen.makeDeck(n, Date.now() & 0xfffffff).deck;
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

function currentQ() { return S.deck[S.index]; }

function judgeButtons() {
  return '<div class="judge-row">' + KEYS.map(function (k) {
    return '<button class="judge-btn ' + k.id + '" data-action="judge" data-key="' + k.id + '">' + k.label + '</button>';
  }).join('') + '</div>';
}

function renderPlay() {
  const q = currentQ();
  const n = S.index + 1;
  const sub = S.runKind === 'classic'
    ? 'Label ' + n + ' of 12 · ✓ ' + S.score
    : '✓ ' + S.score + ' · ' + S.total + ' judged';
  const extra = S.runKind === 'rush' ? '<div class="timer" id="rushTimer">' + S.rushLeft + 's</div>' : '';
  let fb = '';
  if (S.feedback) {
    const ok = S.feedback === 'ok';
    fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' +
      (ok ? 'The keeper nods. ' : 'The chalk disagrees. ') + q.explain + '</div>' +
      '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next crate</button></div>';
  }
  return '<div class="roster-hero">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
    '<div><h1>{ } ' + (S.runKind === 'rush' ? 'Rush' : 'Classic') + '</h1><p>' + sub + '</p></div>' + extra +
    '</div>' + hud() +
    '<div class="legend">True — the claim holds · False — the claim fails · Not a set — the writing is not roster notation</div>' +
    '<div class="cry-card">' +
      '<div class="given">The bin-keeper chalked</div>' +
      '<div class="chalk">' + q.chalk + '</div>' +
      '<div class="claim-line">' + q.claim + '</div>' +
      (S.feedback && S.runKind === 'classic' ? '' : (S.runKind === 'rush' || !S.feedback ? judgeButtons() : '')) +
      (S.runKind === 'classic' ? fb : '') +
    '</div>';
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
  const total = S.runKind === 'classic' ? 12 : (S.total || 1);
  S._final = { score: S.score, total: total, stars: starsFrom(S.score, total) };
  render();
  api.scores.submit({
    game_id: 'sets',
    level_id: 'set-notation',
    score: S.score,
    total: total,
    difficulty: S.runKind,
    stars: S._final.stars,
    best_streak: S.score,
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
  const title = S.runKind === 'rush' ? 'The chalk dust settles.' : 'The crate is labelled.';
  return '<div class="complete-card">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">' + title + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' correct</p>' + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      '<button class="btn btn-secondary" data-action="menu">Modes</button>' +
      '<button class="btn btn-primary" data-action="again">Play again</button></div></div>';
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'lesson') app.innerHTML = renderLesson();
  else if (S.screen === 'play') app.innerHTML = renderPlay();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
}

function judge(key) {
  const q = currentQ();
  const ok = key === q.key;
  S.total += 1;
  if (ok) S.score += 1;
  if (S.runKind === 'rush') {
    S.index += 1;
    if (S.index >= S.deck.length - 2) {
      S.deck = S.deck.concat(RosterGen.makeDeck(40, Date.now() & 0xfffffff).deck);
    }
    render();
    return;
  }
  S.feedback = ok ? 'ok' : 'bad';
  render();
}

function nextQ() {
  S.index += 1;
  S.feedback = null;
  if (S.index >= 12) finishRun();
  else render();
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearInterval(S.rushTimer); window.location.href = _backHref; return; }
  if (act === 'menu') { clearInterval(S.rushTimer); S.screen = 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < 1) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun('classic');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'next') { nextQ(); return; }
  if (S.feedback) return;
  if (act === 'judge') judge(el.dataset.key);
});

render();
