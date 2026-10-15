'use strict';

if (!api.requireAuth()) throw 0;

const _params    = new URLSearchParams(window.location.search);
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();

renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const OPS = Kerfuffle2Gen.OPS;

let S = {
  screen: _playMode === 'journey' ? 'lesson' : 'menu',
  lessonPage: 0,
  runKind: _playMode === 'journey' ? 'classic' : null,
  deck: [],
  index: 0,
  feedback: null,
  score: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  rushLeft: 60,
  rushTimer: null,
  survTimer: null,
};

function hud(extra) {
  return '<div class="hud">' +
    '<button class="btn btn-secondary" data-action="back">' + _backLabel + '</button>' +
    (extra || '') +
    '</div>';
}

function rankBar() {
  return '<div class="rank-bar">' +
    '<span>1 ¬ NOT</span><span>2 ∧ AND</span><span>3 ∨ OR</span><span>4 → THEN / ↔ IFF</span>' +
    '<em>same rank → parentheses</em></div>';
}

function atomName(id, pz) {
  const lex = (pz && pz.lexicon) || [];
  const a = lex.find(function (x) { return x.id === id; });
  return a ? a.name : id;
}

function tokenTile(token, pz, opts) {
  opts = opts || {};
  if (token === 'lparen' || token === 'rparen') {
    return '<div class="tile tile-paren">' + (token === 'lparen' ? '(' : ')') + '</div>';
  }
  const op = OPS.find(function (o) { return o.id === token; });
  if (op) {
    const hit = opts.hit ? ' op-hit" data-action="hit-op" data-index="' + opts.index + '"' : '"';
    return '<div class="tile tile-op' + hit + '>' +
      '<div class="glyph">' + op.glyph + '</div><div class="cap">' + op.label + '</div></div>';
  }
  return '<div class="tile atom-dim">' +
    KerfuffleSprites.atomCanvasHtml(token, 3) +
    '<div class="cap">' + atomName(token, pz) + '</div></div>';
}

function stripHtml(tokens, pz, hitOps) {
  if (!tokens || !tokens.length) return '';
  return '<div class="formula-static">' + tokens.map(function (t, i) {
    const isOp = OPS.some(function (o) { return o.id === t; });
    return tokenTile(t, pz, { hit: hitOps && isOp, index: i });
  }).join('') + '</div>';
}

function lexiconHtml(pz) {
  if (!pz.lexicon || !pz.lexicon.length) return '';
  return '<div class="lexicon">' + pz.lexicon.map(function (a) {
    return '<div class="lex-item">' + KerfuffleSprites.atomCanvasHtml(a.id, 3) +
      '<span><strong>' + a.name + '</strong> — ' + a.clause + '</span></div>';
  }).join('') + '</div>';
}

function currentPuzzle() {
  return S.deck[S.index];
}

function renderMenu() {
  return '<div class="kf-hero">' +
    '<div class="kf-cast">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
      KerfuffleSprites.npcCanvasHtml(4) +
    '</div>' +
    '<div><h1>🔢 Quest Board Kerfuffle 2</h1>' +
    '<p>The notices stack now. <strong>Arachneed</strong> still cannot read letters — but he also cannot tell which word to do first unless you teach him rank, and parentheses when two words share a rank.</p></div></div>' +
    hud() +
    '<div class="mode-grid four">' +
      '<button class="mode-card" data-action="lesson"><div class="mc-icon">📖</div><h3>Rank &amp; parentheses</h3><p>¬ then ∧ then ∨ then → / ↔. Same rank needs ( ).</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="classic"><div class="mc-icon">📋</div><h3>Classic</h3><p>20 stacked notices. Group them, or tap the first word he must resolve.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="rush"><div class="mc-icon">⏱️</div><h3>Rush</h3><p>One minute. As many correct groupings as you can.</p></button>' +
      '<button class="mode-card" data-action="start" data-kind="survival"><div class="mc-icon">💀</div><h3>Survival</h3><p>One mistake and he webs the wrong post. The run ends.</p></button>' +
    '</div>';
}

function renderLesson() {
  const pages = [lesson0, lesson1, lesson2, lesson3];
  const last = S.lessonPage >= pages.length - 1;
  return hud() + '<div class="lesson-card">' + pages[S.lessonPage]() +
    '<div class="toolbar">' +
      (S.lessonPage > 0 ? '<button class="btn btn-secondary" data-action="lesson-prev">Back</button>' : '') +
      '<button class="btn btn-primary" data-action="lesson-next">' +
        (last ? (_playMode === 'journey' ? 'Start Classic' : 'Got it') : 'Next') +
      '</button>' +
    '</div></div>';
}

function lesson0() {
  return '<div class="kf-cast" style="margin-bottom:12px">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
    KerfuffleSprites.npcCanvasHtml(4) +
    '</div>' +
    '<h2>The notices stack</h2>' +
    '<div class="speech">Arachneed: “Two words. Three words. Which thread first? If I guess, I hunt the wrong beast.”</div>' +
    '<p>Kerfuffle 1 was one connective. Now a notice can mix several of his words. He always does them in a <strong>fixed rank</strong> unless you wrap a task in parentheses.</p>';
}

function lesson1() {
  return '<h2>The rank of his language</h2>' +
    '<p style="color:var(--muted)">Tighter rank fires first — like multiplication before addition.</p>' +
    '<div class="rank-ladder">' +
      '<div class="rank-step"><div class="n">RANK 1</div><div class="glyph">¬</div><p><strong>NOT</strong><br>Flip a picture. Always first.</p></div>' +
      '<div class="rank-step"><div class="n">RANK 2</div><div class="glyph">∧</div><p><strong>AND</strong><br>Do both tasks.</p></div>' +
      '<div class="rank-step"><div class="n">RANK 3</div><div class="glyph">∨</div><p><strong>OR</strong><br>At least one task.</p></div>' +
      '<div class="rank-step"><div class="n">RANK 4</div><div class="glyph">→  ↔</div><p><strong>THEN / IFF</strong><br>Same rank. Need ( ).</p></div>' +
    '</div>' +
    '<p>So ¬P ∧ Q → R is already ((¬P) ∧ Q) → R. He does not get to choose that order.</p>';
}

function lesson2() {
  return '<h2>When he needs parentheses</h2>' +
    '<div class="speech">Arachneed: “Two arrows on one thread. I will not guess. Give me ( ).”</div>' +
    '<p><strong>Same rank.</strong> THEN → and IFF ↔ do not outrank each other. P → Q ↔ R is ambiguous. Write (P → Q) ↔ R or P → (Q ↔ R).</p>' +
    '<p style="margin-top:10px"><strong>Override.</strong> If the English wants a looser word to fire first, you must wrap it. Default ¬P ∨ Q only flips the boar. “Not (boar or gold)” is ¬(P ∨ Q) — parentheses required.</p>';
}

function lesson3() {
  return '<h2>A stacked notice</h2>' +
    '<div class="notice"><h4>Pinned to the board</h4><p>If you bring 5 boar hides and you receive 7 gold, then you light 3 night lanterns.</p></div>' +
    '<p>AND outranks THEN, so the default grouping — no extra parentheses needed — is:</p>' +
    '<div class="example-row" style="margin:12px 0">' +
      '<div class="tile tile-paren">(</div>' +
      '<div class="tile">' + KerfuffleSprites.atomCanvasHtml('boar', 3) + '<div class="cap">Boar</div></div>' +
      '<div class="tile tile-op"><div class="glyph">∧</div><div class="cap">AND</div></div>' +
      '<div class="tile">' + KerfuffleSprites.atomCanvasHtml('gold', 3) + '<div class="cap">Gold</div></div>' +
      '<div class="tile tile-paren">)</div>' +
      '<div class="tile tile-op"><div class="glyph">→</div><div class="cap">THEN</div></div>' +
      '<div class="tile">' + KerfuffleSprites.atomCanvasHtml('lantern', 3) + '<div class="cap">Lantern</div></div>' +
    '</div>' +
    '<p style="color:var(--muted)">If the board had meant “boar, and (gold then lanterns)”, it would need parentheses around the arrow, because AND is tighter.</p>';
}

function clearTimers() {
  clearInterval(S.rushTimer);
  clearTimeout(S.survTimer);
}

function startRun(kind) {
  clearTimers();
  const pack = kind === 'classic'
    ? Kerfuffle2Gen.makeClassicDeck(Date.now() & 0xfffffff)
    : Kerfuffle2Gen.makeDeck(80, Date.now() & 0xfffffff);
  S.runKind = kind;
  S.screen = 'play';
  S.deck = pack.deck;
  S.index = 0;
  S.feedback = null;
  S.score = 0;
  S.total = 0;
  S.streak = 0;
  S.bestStreak = 0;
  S.rushLeft = 60;
  S._saved = null;
  S._achs = [];
  if (kind === 'rush') {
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
  }
  render();
}

function renderPlay() {
  const pz = currentPuzzle();
  const titles = { classic: 'Classic', rush: 'Rush', survival: 'Survival' };
  const sub = S.runKind === 'classic'
    ? 'Notice ' + (S.index + 1) + ' of 20 · ✓ ' + S.score
    : S.runKind === 'rush'
      ? '✓ ' + S.score + ' correct · ' + S.total + ' judged'
      : 'Streak ' + S.score + ' · one miss ends it';
  const extra = S.runKind === 'rush'
    ? '<div class="timer" id="rushTimer">' + S.rushLeft + 's</div>'
    : S.runKind === 'survival'
      ? '<div class="hearts">❤️</div>'
      : '';
  let body;
  if (pz.kind === 'first') {
    body = '<p style="color:var(--muted);margin-bottom:8px">Tap the connective he must resolve ' +
      (pz.text.indexOf('next') >= 0 ? 'next' : 'first') + '.</p>' +
      stripHtml(pz.display, pz, !S.feedback);
  } else {
    const shown = pz.display ? stripHtml(pz.display, pz, false) : '';
    const locked = !!S.feedback;
    body = shown + '<div class="choice-col">' + pz.choices.map(function (c) {
      const inner = c.tokens
        ? '<div class="strip">' + c.tokens.map(function (t) { return tokenTile(t, pz, {}); }).join('') + '</div>'
        : '<strong>Ask for parentheses.</strong> Same-rank words are ambiguous.';
      return '<button class="choice-btn" data-action="pick" data-id="' + c.id + '"' +
        (locked ? ' disabled' : '') + '>' + inner +
        '<div class="hint">' + c.hint + '</div></button>';
    }).join('') + '</div>';
  }
  let fb = '';
  if (S.feedback) {
    const ok = S.feedback === 'ok';
    fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '">' +
      (ok ? 'Arachneed nods. ' : 'Wrong thread. ') + pz.explain + '</div>';
    if (S.runKind === 'classic') {
      fb += '<div class="toolbar"><button class="btn btn-primary" data-action="next">Next notice</button></div>';
    }
  }
  return '<div class="kf-hero">' +
    '<div class="kf-cast">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
      KerfuffleSprites.npcCanvasHtml(3) +
    '</div>' +
    '<div><h1>🔢 ' + titles[S.runKind] + '</h1><p>' + sub + '</p></div>' + extra +
    '</div>' + hud() + rankBar() +
    '<div class="notice"><h4>Pinned to the board</h4><p>' + pz.text + '</p></div>' +
    lexiconHtml(pz) + body + fb;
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
  S.screen = 'complete';
  let total = S.total || 1;
  if (S.runKind === 'classic') total = 20;
  if (S.runKind === 'survival') total = Math.max(S.score + (S.feedback === 'bad' ? 1 : 0), 1);
  S._final = { score: S.score, total: total, stars: starsFrom(S.score, total, S.runKind) };
  render();
  api.scores.submit({
    game_id: 'logic',
    level_id: 'log-order',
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
  const title = S.runKind === 'rush' ? 'Time!'
    : S.runKind === 'survival' ? 'He webbed the wrong post.' : 'The stack is clear.';
  const scoreLine = S.runKind === 'survival'
    ? '<p>' + f.score + ' notice' + (f.score === 1 ? '' : 's') + ' before the miss</p>'
    : '<p>' + f.score + ' / ' + f.total + ' correct</p>';
  return '<div class="complete-card">' +
    '<div class="kf-cast" style="justify-content:center">' +
      Avatar.canvasHtml(Avatar.fromUser(user), { className: 'lg', scale: 4 }) +
      KerfuffleSprites.npcCanvasHtml(4) +
    '</div>' +
    '<h2 style="margin-top:10px">' + title + '</h2>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(f.stars) + '☆'.repeat(3 - f.stars) + '</div>' +
    scoreLine + save + ach +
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

function growDeck() {
  if (S.index >= S.deck.length - 2) {
    const more = Kerfuffle2Gen.makeDeck(40, Date.now() & 0xfffffff);
    S.deck = S.deck.concat(more.deck);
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
  if (S.runKind === 'rush') {
    S.index += 1;
    S.feedback = null;
    growDeck();
    render();
    return;
  }
  if (S.runKind === 'survival' && ok) {
    S.index += 1;
    S.feedback = null;
    growDeck();
    render();
    return;
  }
  render();
}

function nextClassic() {
  S.index += 1;
  S.feedback = null;
  if (S.index >= 20) finishRun();
  else render();
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const act = el.dataset.action;
  if (act === 'back') { clearTimers(); window.location.href = _backHref; return; }
  if (act === 'menu') { clearTimers(); S.screen = 'menu'; render(); return; }
  if (act === 'lesson') { S.screen = 'lesson'; S.lessonPage = 0; render(); return; }
  if (act === 'lesson-prev') { S.lessonPage = Math.max(0, S.lessonPage - 1); render(); return; }
  if (act === 'lesson-next') {
    if (S.lessonPage < 3) { S.lessonPage += 1; render(); }
    else if (_playMode === 'journey') startRun('classic');
    else { S.screen = 'menu'; render(); }
    return;
  }
  if (act === 'start') { startRun(el.dataset.kind); return; }
  if (act === 'again') { startRun(S.runKind); return; }
  if (act === 'next') { nextClassic(); return; }
  if (S.feedback) return;
  if (act === 'hit-op') {
    const pz = currentPuzzle();
    if (pz.kind !== 'first') return;
    judge(Number(el.dataset.index) === pz.answerIndex);
    return;
  }
  if (act === 'pick') {
    const pz = currentPuzzle();
    if (pz.kind !== 'pick') return;
    judge(el.dataset.id === pz.correctId);
  }
});

render();
