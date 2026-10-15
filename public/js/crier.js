'use strict';

if (!api.requireAuth()) throw 0;

const _params   = new URLSearchParams(window.location.search);
const _playMode = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId   = _params.get('node');
const _backHref = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const KEYS = [
  { id: 'true',  label: 'True' },
  { id: 'false', label: 'False' },
  { id: 'not',   label: 'Not a statement' },
];

let S = {
  screen: _playMode === 'journey' ? 'classic' : 'menu',
  runKind: _playMode === 'journey' ? 'classic' : null,
  world: null,
  board: [],
  deck: [],
  index: 0,
  answer: null,
  feedback: null,
  score: 0,
  total: 0,
  rushLeft: 60,
  rushTimer: null,
  duel: null,
};

function boardHtml() {
  return '<div class="board"><h4>Today’s board</h4>' +
    S.board.map(r =>
      '<div class="board-row' + (r.closed ? ' shut' : '') + '"><span>' + r.name +
      (r.closed ? ' (closed)' : '') + '</span><span>' + r.price + ' gold</span></div>'
    ).join('') + '</div>';
}

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function renderMenu() {
  return '<div class="crier-hero">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    '<div><h1>📢 The Market Crier</h1>' +
    '<p>He calls the prices. You judge each cry: true, false, or not a statement. Use the board — truth is about <em>this</em> market today.</p></div></div>' +
    hud() +
    '<div class="mode-grid">' +
      '<button class="mode-card" data-action="start" data-kind="classic"><div class="mc-icon">📖</div><h3>Classic</h3><p>Story run. 10 cries. The crier waits while you think.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="competitive"><div class="mc-icon">⚔️</div><h3>Duel</h3><p>30 cries, two players, same board. More correct wins; a tie goes to whoever finished first.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="rush"><div class="mc-icon">⏱️</div><h3>Rush</h3><p>One minute. Judge as many cries as you can.</p></button>' +
    '</div>';
}

function startClassic() {
  const pack = CrierGen.makeDeck(10, Date.now() & 0xfffffff);
  S.runKind = 'classic';
  S.screen = 'classic';
  S.world = pack.world;
  S.board = pack.board;
  S.deck = pack.deck;
  S.index = 0;
  S.answer = null;
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  render();
}

function startRush() {
  const pack = CrierGen.makeDeck(80, Date.now() & 0xfffffff);
  S.runKind = 'rush';
  S.screen = 'rush';
  S.world = pack.world;
  S.board = pack.board;
  S.deck = pack.deck;
  S.index = 0;
  S.answer = null;
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  S.rushLeft = 60;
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

function startDuel() {
  const pack = CrierGen.makeDeck(30, Date.now() & 0xfffffff);
  S.runKind = 'competitive';
  S.screen = 'duel';
  S.world = pack.world;
  S.board = pack.board;
  S.deck = pack.deck;
  S.duel = {
    p1: { i: 0, score: 0, total: 0, done: false, finishedAt: null },
    p2: { i: 0, score: 0, total: 0, done: false, finishedAt: null },
    startedAt: Date.now(),
  };
  render();
}

function currentCry() {
  return S.deck[S.index];
}

function judgeButtons(prefix) {
  return '<div class="judge-row">' + KEYS.map(k =>
    '<button class="judge-btn ' + k.id + '" data-action="judge" data-who="' + (prefix || '') +
    '" data-key="' + k.id + '">' + k.label + '</button>'
  ).join('') + '</div>';
}

function renderClassic() {
  const cry = currentCry();
  const n = S.index + 1;
  let fb = '';
  if (S.feedback) {
    const ok = S.feedback === 'ok';
    fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' +
      (ok ? 'The crier nods. ' : 'The board disagrees. ') + cry.explain + '</div>' +
      '<div style="margin-top:12px"><button class="btn btn-primary" data-action="next">Next cry</button></div>';
  }
  return '<div class="crier-hero">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
    '<div><h1>📢 Classic</h1><p>Cry ' + n + ' of 10 · ✓ ' + S.score + '</p></div></div>' +
    hud() + boardHtml() +
    '<div class="cry-card"><div class="given" style="color:var(--muted);font-size:13px;font-weight:700">The crier shouts</div>' +
    '<div class="cry-text">“' + cry.text + '”</div>' +
    (S.feedback ? '' : judgeButtons('')) + fb + '</div>';
}

function renderRush() {
  const cry = currentCry();
  return '<div class="crier-hero">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
    '<div><h1>📢 Rush</h1><p>✓ ' + S.score + ' correct · ' + S.total + ' judged</p></div>' +
    '<div class="timer" id="rushTimer">' + S.rushLeft + 's</div></div>' +
    hud() + boardHtml() +
    '<div class="cry-card"><div class="cry-text">“' + cry.text + '”</div>' +
    judgeButtons('') + '</div>';
}

function duelPane(id, label) {
  const p = S.duel[id];
  if (p.done) {
    return '<div class="duel-pane ' + id + ' done"><h3>' + label + '</h3><p>Done — ' + p.score + ' / 30</p></div>';
  }
  const cry = S.deck[p.i];
  return '<div class="duel-pane ' + id + '"><h3>' + label + ' · ' + (p.i + 1) + '/30 · ✓ ' + p.score + '</h3>' +
    '<div class="cry-text" style="font-size:18px">“' + cry.text + '”</div>' +
    judgeButtons(id) + '</div>';
}

function renderDuel() {
  return '<div class="crier-hero">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
    '<div><h1>📢 Duel</h1><p>Same board. Same 30 cries. Work your own column.</p></div></div>' +
    hud() + boardHtml() +
    '<div class="duel">' + duelPane('p1', 'Player 1 (you)') + duelPane('p2', 'Player 2') + '</div>';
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
  let score = S.score, total = S.total, extra = '';
  if (S.runKind === 'classic') { total = 10; }
  if (S.runKind === 'competitive') {
    const a = S.duel.p1, b = S.duel.p2;
    score = a.score;
    total = 30;
    let winner = 'Tie';
    if (a.score !== b.score) winner = a.score > b.score ? 'Player 1' : 'Player 2';
    else if (a.finishedAt && b.finishedAt) winner = a.finishedAt <= b.finishedAt ? 'Player 1 (faster)' : 'Player 2 (faster)';
    extra = '<p>P1 ' + a.score + '/30 · P2 ' + b.score + '/30</p><p><strong>' + winner + ' wins.</strong></p>';
  }
  S._final = { score: score, total: total, extra: extra, stars: starsFrom(score, total || 1) };
  render();
  api.scores.submit({
    game_id: 'logic',
    level_id: 'log-statements',
    score: score,
    total: total || 1,
    difficulty: S.runKind,
    stars: S._final.stars,
    best_streak: score,
    play_mode: _playMode,
    node_id: _nodeId,
  }).then(function (r) {
    S._saved = !r || r.error ? 'error' : 'ok';
    S._achs = (r && r.newAchievements) || [];
    render();
  }).catch(function () { S._saved = 'error'; render(); });
}

function renderComplete() {
  const f = S._final || { score: 0, total: 0, stars: 1, extra: '' };
  const save = S._saved === 'error' ? '<p style="color:var(--red)">Could not save.</p>'
    : S._saved === 'ok' ? '<p style="color:var(--green)">Saved to the leaderboard.</p>' : '<p style="color:var(--muted)">Saving…</p>';
  const ach = (S._achs || []).map(a => '<div>' + a.icon + ' ' + a.name + '</div>').join('');
  const title = S.runKind === 'classic' ? 'The square is quieter.'
    : S.runKind === 'rush' ? 'Time!' : 'Duel over';
  return '<div class="complete-card">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    '<h2 style="margin-top:10px">' + title + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    '<p>' + f.score + ' / ' + f.total + ' correct</p>' + (f.extra || '') + save + ach +
    '<div class="complete-btns">' +
      '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
      (_playMode === 'practice' ? '<button class="btn btn-secondary" data-action="menu">Modes</button>' : '') +
      '<button class="btn btn-primary" data-action="again">Play again</button>' +
    '</div></div>';
}

function render() {
  const app = document.getElementById('app');
  if (S.screen === 'menu') app.innerHTML = renderMenu();
  else if (S.screen === 'classic') app.innerHTML = renderClassic();
  else if (S.screen === 'rush') app.innerHTML = renderRush();
  else if (S.screen === 'duel') app.innerHTML = renderDuel();
  else app.innerHTML = renderComplete();
  Avatar.hydrate(app);
}

function judgeClassicOrRush(key) {
  const cry = currentCry();
  const ok = key === cry.key;
  S.total += 1;
  if (ok) S.score += 1;
  if (S.runKind === 'rush') {
    S.index += 1;
    if (S.index >= S.deck.length) {
      const more = CrierGen.makeDeck(40, Date.now() & 0xfffffff);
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
  S.answer = null;
  S.feedback = null;
  if (S.index >= 10) finishRun();
  else render();
}

function judgeDuel(who, key) {
  const p = S.duel[who];
  if (!p || p.done) return;
  const cry = S.deck[p.i];
  p.total += 1;
  if (key === cry.key) p.score += 1;
  p.i += 1;
  if (p.i >= 30) {
    p.done = true;
    p.finishedAt = Date.now();
  }
  if (S.duel.p1.done && S.duel.p2.done) finishRun();
  else render();
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearInterval(S.rushTimer); window.location.href = _backHref; return; }
  if (act === 'menu') { clearInterval(S.rushTimer); S.screen = 'menu'; render(); return; }
  if (act === 'start') {
    const k = el.dataset.kind;
    if (k === 'classic') startClassic();
    else if (k === 'rush') startRush();
    else startDuel();
    return;
  }
  if (act === 'again') {
    if (S.runKind === 'classic') startClassic();
    else if (S.runKind === 'rush') startRush();
    else startDuel();
    return;
  }
  if (act === 'next') { nextClassic(); return; }
  if (act === 'judge') {
    const who = el.dataset.who;
    const key = el.dataset.key;
    if (S.screen === 'duel') judgeDuel(who, key);
    else if (!S.feedback) judgeClassicOrRush(key);
  }
});

if (_playMode === 'journey') startClassic();
else render();
