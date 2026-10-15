'use strict';

if (!api.requireAuth()) throw 0;
renderNav(_playMode === 'journey' ? 'journey' : 'practice');

const _params    = new URLSearchParams(window.location.search);
const _urlLevel  = _params.get('level');
const _playMode  = _params.get('mode') === 'journey' ? 'journey' : 'practice';
const _nodeId    = _params.get('node');
const _backHref  = _playMode === 'journey' ? '/market.html' : '/practice.html';
const _backLabel = _playMode === 'journey' ? '← Market' : '← Practice';
const user = api.getUser();

const LEVELS = (typeof Catalog !== 'undefined' ? Catalog.conceptsForGame('logic') : []);

const SYM = { not: '¬', and: '∧', or: '∨', impl: '→', iff: '↔' };

function rand(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pick(arr) { return arr[rand(0, arr.length - 1)]; }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function uid() { return Math.random().toString(36).slice(2, 9); }

function ev(f, env) {
  if (typeof f === 'string') return !!env[f];
  const op = f[0];
  if (op === 'not')  return !ev(f[1], env);
  if (op === 'and')  return ev(f[1], env) && ev(f[2], env);
  if (op === 'or')   return ev(f[1], env) || ev(f[2], env);
  if (op === 'impl') return !ev(f[1], env) || ev(f[2], env);
  if (op === 'iff')  return ev(f[1], env) === ev(f[2], env);
  return false;
}

function fmt(f) {
  if (typeof f === 'string') return f;
  const op = f[0];
  if (op === 'not') {
    const inner = typeof f[1] === 'string' ? f[1] : '(' + fmt(f[1]) + ')';
    return SYM.not + inner;
  }
  return '(' + fmt(f[1]) + ' ' + SYM[op] + ' ' + fmt(f[2]) + ')';
}

function assignments(atoms) {
  const n = 1 << atoms.length;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const env = {};
    atoms.forEach((a, k) => { env[a] = !!(i & (1 << (atoms.length - 1 - k))); });
    rows.push(env);
  }
  return rows;
}

function classify(f, atoms) {
  const rows = assignments(atoms);
  const vals = rows.map(e => ev(f, e));
  const allT = vals.every(Boolean);
  const allF = vals.every(v => !v);
  if (allT) return 'tautology';
  if (allF) return 'contradiction';
  return 'contingent';
}

function equivalent(a, b, atoms) {
  return assignments(atoms).every(env => ev(a, env) === ev(b, env));
}

function randEnv(atoms) {
  const env = {};
  atoms.forEach(a => { env[a] = Math.random() < 0.5; });
  return env;
}

function envLine(env) {
  return Object.keys(env).map(k => k + ' = ' + (env[k] ? 'T' : 'F')).join(', ');
}

function bit(v) { return v ? 'T' : 'F'; }

function choicePuzzle(promptHtml, choices, correctId, explain) {
  return {
    kind: 'choice',
    promptHtml: promptHtml,
    choices: choices,
    correctId: correctId,
    explain: explain || '',
  };
}

function simpleBin() {
  const atoms = ['P', 'Q'];
  const op = pick(['and', 'or', 'impl', 'iff']);
  return { atoms: atoms, f: [op, 'P', 'Q'], op: op };
}

function maybeNot(atom) {
  return Math.random() < 0.4 ? ['not', atom] : atom;
}

const GEN = {
  'log-statements': function (hard) {
    const facts = hard ? [
      { t: 'Every integer is a real number.', k: 'true' },
      { t: 'There exists a smallest positive real number.', k: 'false' },
      { t: 'A statement cannot be both true and false.', k: 'true' },
      { t: '“This sentence is false.”', k: 'not' },
      { t: 'If P is true, then the statement P is true.', k: 'true' },
      { t: '0 is a natural number in every textbook convention.', k: 'false' },
    ] : [
      { t: '2 + 2 = 4.', k: 'true' },
      { t: '3 is even.', k: 'false' },
      { t: 'Vienna is a city.', k: 'true' },
      { t: '7 < 2.', k: 'false' },
      { t: 'Is 5 prime?', k: 'not' },
      { t: 'Close the door.', k: 'not' },
    ];
    const f = pick(facts);
    const ids = { true: uid(), false: uid(), not: uid() };
    return choicePuzzle(
      '<div class="given">Decide the status of this sentence.</div><div class="formula">' + f.t + '</div>',
      [
        { id: ids.true,  label: 'True statement' },
        { id: ids.false, label: 'False statement' },
        { id: ids.not,   label: 'Not a statement' },
      ],
      ids[f.k],
      f.k === 'not'
        ? 'Questions and commands have no truth value. The liar paradox is not a well-formed statement here.'
        : (f.k === 'true' ? 'It is a declarative sentence that holds.' : 'It is a declarative sentence that fails.')
    );
  },

  'log-connectives': function (hard) {
    const { atoms, f, op } = simpleBin();
    const env = randEnv(atoms);
    const val = ev(f, env);
    const names = { and: 'conjunction ∧', or: 'disjunction ∨', impl: 'implication →', iff: 'biconditional ↔' };
    if (!hard) {
      const t = uid(), n = uid();
      return choicePuzzle(
        '<div class="given">Given ' + envLine(env) + '</div>' +
        '<div class="formula">' + fmt(f) + '</div>' +
        '<p>What is the truth value?</p>',
        shuffle([{ id: t, label: 'T' }, { id: n, label: 'F' }]),
        val ? t : n,
        names[op] + ' with these inputs evaluates to ' + bit(val) + '.'
      );
    }
    const ops = ['and', 'or', 'impl', 'iff'];
    const choices = ops.map(o => {
      const g = [o, 'P', 'Q'];
      return { id: o, html: '<span class="fm">' + fmt(g) + '</span><div>' + bit(ev(g, env)) + '</div>', val: ev(g, env) };
    });
    const target = pick(choices);
    const opts = shuffle(choices.map(c => ({ id: c.id, html: c.html })));
    return {
      kind: 'choice',
      promptHtml: '<div class="given">Given ' + envLine(env) + '</div><p>Which formula is <strong>' + bit(target.val) + '</strong>?</p>',
      choices: opts,
      correctId: target.id,
      explain: fmt([target.id, 'P', 'Q']) + ' is ' + bit(target.val) + ' here.',
    };
  },

  'log-order': function (hard) {
    const env = randEnv(['P', 'Q']);
    const a = ['or', ['not', 'P'], 'Q'];       // ¬P ∨ Q
    const b = ['not', ['or', 'P', 'Q']];        // ¬(P ∨ Q)
    const c = ['and', ['not', 'P'], 'Q'];       // ¬P ∧ Q
    const d = ['not', ['and', 'P', 'Q']];       // ¬(P ∧ Q)
    if (!hard) {
      const use = pick([a, b]);
      const t = uid(), n = uid();
      const val = ev(use, env);
      return choicePuzzle(
        '<div class="given">¬ binds tighter than ∨. Given ' + envLine(env) + '</div>' +
        '<div class="formula">' + fmt(use) + '</div><p>Value?</p>',
        shuffle([{ id: t, label: 'T' }, { id: n, label: 'F' }]),
        val ? t : n,
        'Evaluate the inner connective first as written with parentheses, then the rest. Result ' + bit(val) + '.'
      );
    }
    const options = [
      { id: 'a', f: a, label: '¬P ∨ Q' },
      { id: 'b', f: b, label: '¬(P ∨ Q)' },
      { id: 'c', f: c, label: '¬P ∧ Q' },
      { id: 'd', f: d, label: '¬(P ∧ Q)' },
    ];
    const want = pick(options);
    const val = ev(want.f, env);
    const matching = options.filter(o => ev(o.f, env) === val);
    const correct = matching.length === 1 ? matching[0] : want;
    return choicePuzzle(
      '<div class="given">Given ' + envLine(env) + '. Which grouping is <strong>' + bit(val) + '</strong>?</div>',
      shuffle(options.map(o => ({ id: o.id, html: '<span class="fm">' + o.label + '</span>' }))),
      correct.id,
      correct.label + ' evaluates to ' + bit(val) + ' under this assignment.'
    );
  },

  'log-truthtable': function (hard) {
    const f = pick([
      ['and', 'P', 'Q'],
      ['or', 'P', 'Q'],
      ['impl', 'P', 'Q'],
      ['iff', 'P', 'Q'],
      ['or', ['not', 'P'], 'Q'],
    ]);
    const env = randEnv(['P', 'Q']);
    const val = ev(f, env);
    if (!hard) {
      const t = uid(), n = uid();
      return choicePuzzle(
        '<div class="given">One row of the table for <span class="fm">' + fmt(f) + '</span></div>' +
        '<p>P = ' + bit(env.P) + ', Q = ' + bit(env.Q) + '. What goes in the result column?</p>',
        shuffle([{ id: t, label: 'T' }, { id: n, label: 'F' }]),
        val ? t : n,
        fmt(f) + ' = ' + bit(val) + ' on this row.'
      );
    }
    return {
      kind: 'tf-cells',
      promptHtml: '<div class="given">Fill this row for <span class="fm">' + fmt(f) + '</span></div>',
      cells: [
        { key: 'P', label: 'P', locked: true, value: env.P },
        { key: 'Q', label: 'Q', locked: true, value: env.Q },
        { key: 'r', label: fmt(f), locked: false, value: val },
      ],
      explain: 'The result column is ' + bit(val) + '.',
    };
  },

  'log-equiv': function (hard) {
    const pairs = [
      { a: ['impl', 'P', 'Q'], b: ['or', ['not', 'P'], 'Q'], ok: true, why: 'A → B is ¬A ∨ B.' },
      { a: ['not', ['and', 'P', 'Q']], b: ['or', ['not', 'P'], ['not', 'Q']], ok: true, why: "De Morgan." },
      { a: ['not', ['not', 'P']], b: 'P', ok: true, why: 'Double negation.' },
      { a: ['impl', 'P', 'Q'], b: ['impl', 'Q', 'P'], ok: false, why: 'The converse is not equivalent.' },
      { a: ['and', 'P', 'Q'], b: ['or', 'P', 'Q'], ok: false, why: '∧ is stronger than ∨.' },
      { a: ['impl', 'P', 'Q'], b: ['impl', ['not', 'Q'], ['not', 'P']], ok: true, why: 'Contrapositive.' },
    ];
    const p = pick(pairs);
    if (!hard) {
      const y = uid(), n = uid();
      return choicePuzzle(
        '<p>Are these equivalent?</p>' +
        '<div class="formula">' + fmt(p.a) + '</div><div class="formula">' + fmt(p.b) + '</div>',
        shuffle([{ id: y, label: 'Equivalent' }, { id: n, label: 'Not equivalent' }]),
        p.ok ? y : n,
        p.why
      );
    }
    const target = p.a;
    const cands = shuffle([
      p.b,
      ['impl', 'Q', 'P'],
      ['and', 'P', 'Q'],
      ['not', 'P'],
    ]);
    const opts = cands.map((f, i) => ({ id: 'c' + i, f: f, html: '<span class="fm">' + fmt(f) + '</span>' }));
    const correct = opts.find(o => equivalent(target, o.f, ['P', 'Q'])) || opts[0];
    return choicePuzzle(
      '<p>Which formula is equivalent to</p><div class="formula">' + fmt(target) + '</div>',
      opts.map(o => ({ id: o.id, html: o.html })),
      correct.id,
      fmt(correct.f) + ' agrees on every assignment of P and Q.'
    );
  },

  'log-tautology': function (hard) {
    const items = [
      { f: ['or', 'P', ['not', 'P']], k: 'tautology', why: 'P ∨ ¬P is always true (law of excluded middle).' },
      { f: ['and', 'P', ['not', 'P']], k: 'contradiction', why: 'P ∧ ¬P is never true.' },
      { f: ['impl', 'P', 'P'], k: 'tautology', why: 'P → P always holds.' },
      { f: ['and', 'P', 'Q'], k: 'contingent', why: 'True only when both P and Q are true.' },
      { f: ['impl', 'P', 'Q'], k: 'contingent', why: 'False when P is true and Q is false.' },
      { f: ['or', ['and', 'P', ['not', 'P']], 'Q'], k: 'contingent', why: 'The contradiction vanishes; this is just Q.' },
    ];
    const pool = hard ? items : items.slice(0, 5);
    const it = pick(pool);
    const ids = { tautology: uid(), contradiction: uid(), contingent: uid() };
    return choicePuzzle(
      '<p>Classify</p><div class="formula">' + fmt(it.f) + '</div>',
      [
        { id: ids.tautology, label: 'Tautology (always T)' },
        { id: ids.contradiction, label: 'Contradiction (always F)' },
        { id: ids.contingent, label: 'Contingent' },
      ],
      ids[it.k],
      it.why
    );
  },

  'log-demorgan': function () {
    const which = Math.random() < 0.5 ? 'and' : 'or';
    const src = ['not', [which, 'P', 'Q']];
    const right = which === 'and'
      ? ['or', ['not', 'P'], ['not', 'Q']]
      : ['and', ['not', 'P'], ['not', 'Q']];
    const wrongs = [
      ['and', ['not', 'P'], ['not', 'Q']],
      ['or', ['not', 'P'], ['not', 'Q']],
      ['not', ['or', 'P', 'Q']],
      'P',
    ].filter(w => fmt(w) !== fmt(right));
    const opts = shuffle([right].concat(wrongs.slice(0, 3))).map((f, i) => ({
      id: 'd' + i, f: f, html: '<span class="fm">' + fmt(f) + '</span>',
    }));
    const correct = opts.find(o => equivalent(src, o.f, ['P', 'Q']));
    return choicePuzzle(
      '<p>De Morgan: rewrite</p><div class="formula">' + fmt(src) + '</div>',
      opts.map(o => ({ id: o.id, html: o.html })),
      correct.id,
      which === 'and' ? '¬(P ∧ Q) ⇔ ¬P ∨ ¬Q' : '¬(P ∨ Q) ⇔ ¬P ∧ ¬Q'
    );
  },

  'log-dneg': function (hard) {
    const n = hard ? pick([2, 3, 4]) : 2;
    let f = 'P';
    for (let i = 0; i < n; i++) f = ['not', f];
    const simplified = (n % 2 === 0) ? 'P' : ['not', 'P'];
    const opts = shuffle([
      { id: 'p',  html: '<span class="fm">P</span>', f: 'P' },
      { id: 'np', html: '<span class="fm">¬P</span>', f: ['not', 'P'] },
      { id: 'bot', html: '<span class="fm">P ∧ ¬P</span>', f: ['and', 'P', ['not', 'P']] },
    ]);
    const correct = opts.find(o => equivalent(f, o.f, ['P']));
    return choicePuzzle(
      '<p>Simplify by cancelling double negations</p><div class="formula">' + fmt(f) + '</div>',
      opts.map(o => ({ id: o.id, html: o.html })),
      correct.id,
      n + ' negations reduce to ' + fmt(simplified) + '.'
    );
  },

  'log-impl': function () {
    const src = ['impl', 'P', 'Q'];
    const right = ['or', ['not', 'P'], 'Q'];
    const opts = shuffle([
      { id: 'r', f: right, html: '<span class="fm">¬P ∨ Q</span>' },
      { id: 'a', f: ['and', 'P', 'Q'], html: '<span class="fm">P ∧ Q</span>' },
      { id: 'c', f: ['impl', 'Q', 'P'], html: '<span class="fm">Q → P</span>' },
      { id: 'o', f: ['or', 'P', ['not', 'Q']], html: '<span class="fm">P ∨ ¬Q</span>' },
    ]);
    const correct = opts.find(o => equivalent(src, o.f, ['P', 'Q']));
    return choicePuzzle(
      '<p>Eliminate the implication — equivalent form of</p><div class="formula">P → Q</div>',
      opts.map(o => ({ id: o.id, html: o.html })),
      correct.id,
      'P → Q is false only when P is true and Q is false, which is exactly ¬P ∨ Q.'
    );
  },

  'log-contra': function (hard) {
    const src = 'P → Q';
    const items = [
      { id: 'contra', label: '¬Q → ¬P', good: true, tag: 'contrapositive' },
      { id: 'conv',   label: 'Q → P',   good: false, tag: 'converse' },
      { id: 'inv',    label: '¬P → ¬Q', good: false, tag: 'inverse' },
      { id: 'or',     label: 'P ∨ Q',   good: false, tag: 'unrelated' },
    ];
    if (!hard) {
      const y = items[0], n = pick(items.slice(1));
      return choicePuzzle(
        '<p>What is the contrapositive of</p><div class="formula">' + src + '</div>',
        shuffle([
          { id: y.id, html: '<span class="fm">' + y.label + '</span>' },
          { id: n.id, html: '<span class="fm">' + n.label + '</span>' },
        ]),
        y.id,
        'Contrapositive ¬Q → ¬P is equivalent to P → Q. Converse and inverse are not.'
      );
    }
    return choicePuzzle(
      '<p>Which formula is equivalent to P → Q (the contrapositive)?</p>',
      shuffle(items.map(i => ({ id: i.id, html: '<span class="fm">' + i.label + '</span><div style="font-size:12px;color:var(--muted)">' + i.tag + '</div>' }))),
      'contra',
      'Only the contrapositive is equivalent. Converse Q → P and inverse ¬P → ¬Q are equivalent to each other, not to the original.'
    );
  },

  'log-validity': function (hard) {
    const args = [
      { prem: ['P', 'P → Q'], conc: 'Q', valid: true, why: 'Modus Ponens — valid.' },
      { prem: ['P → Q', '¬Q'], conc: '¬P', valid: true, why: 'Modus Tollens — valid.' },
      { prem: ['P → Q', 'Q'], conc: 'P', valid: false, why: 'Affirming the consequent — invalid.' },
      { prem: ['P → Q', '¬P'], conc: '¬Q', valid: false, why: 'Denying the antecedent — invalid.' },
      { prem: ['P ∧ Q'], conc: 'P', valid: true, why: 'Simplification — if both, then each.' },
      { prem: ['P'], conc: 'P ∨ Q', valid: true, why: 'Addition — from P you may infer P ∨ Q.' },
    ];
    const pool = hard ? args : args.slice(0, 4);
    const a = pick(pool);
    const y = uid(), n = uid();
    return choicePuzzle(
      '<div class="given">Premises</div><div class="formula">' + a.prem.join(', ') + '</div>' +
      '<div class="given">Conclusion</div><div class="formula">' + a.conc + '</div>' +
      '<p>Is the argument valid?</p>',
      shuffle([{ id: y, label: 'Valid' }, { id: n, label: 'Invalid' }]),
      a.valid ? y : n,
      a.why
    );
  },

  'log-mp': function () {
    const opts = shuffle([
      { id: 'q',  label: 'Q', good: true },
      { id: 'p',  label: 'P', good: false },
      { id: 'nq', label: '¬Q', good: false },
      { id: 'np', label: '¬P', good: false },
    ]);
    return choicePuzzle(
      '<div class="given">Premises</div><div class="formula">P</div><div class="formula">P → Q</div>' +
      '<p>Modus Ponens: what follows?</p>',
      opts.map(o => ({ id: o.id, html: '<span class="fm">' + o.label + '</span>' })),
      'q',
      'From A and A → B you may infer B. Here B is Q.'
    );
  },

  'log-mt': function () {
    const opts = shuffle([
      { id: 'np', label: '¬P', good: true },
      { id: 'p',  label: 'P', good: false },
      { id: 'q',  label: 'Q', good: false },
      { id: 'nq', label: '¬Q', good: false },
    ]);
    return choicePuzzle(
      '<div class="given">Premises</div><div class="formula">P → Q</div><div class="formula">¬Q</div>' +
      '<p>Modus Tollens: what follows?</p>',
      opts.map(o => ({ id: o.id, html: '<span class="fm">' + o.label + '</span>' })),
      'np',
      'From A → B and ¬B you may infer ¬A. Here ¬A is ¬P.'
    );
  },

  'log-fallacy': function (hard) {
    const items = [
      { prem: 'P → Q,  Q', conc: 'P', name: 'Affirming the consequent', valid: false },
      { prem: 'P → Q,  ¬P', conc: '¬Q', name: 'Denying the antecedent', valid: false },
      { prem: 'P,  P → Q', conc: 'Q', name: 'Modus Ponens', valid: true },
      { prem: 'P → Q,  ¬Q', conc: '¬P', name: 'Modus Tollens', valid: true },
    ];
    const it = pick(hard ? items : items.filter(x => !x.valid));
    if (!hard) {
      const names = shuffle([
        'Affirming the consequent',
        'Denying the antecedent',
        'Modus Ponens',
        'False dilemma',
      ]);
      const opts = names.map((n, i) => ({ id: 'f' + i, label: n }));
      const correct = opts.find(o => o.label === it.name) || opts[0];
      return choicePuzzle(
        '<div class="given">This move is invalid.</div>' +
        '<div class="formula">' + it.prem + '  ⊢  ' + it.conc + '</div>' +
        '<p>Name the fallacy.</p>',
        opts,
        correct.id,
        it.name + ': it mimics a valid rule but swaps the pieces.'
      );
    }
    const y = uid(), n = uid();
    return choicePuzzle(
      '<div class="formula">' + it.prem + '  ⊢  ' + it.conc + '</div>' +
      '<p>Valid inference or fallacy?</p>',
      shuffle([
        { id: y, label: it.valid ? it.name + ' (valid)' : it.name + ' (fallacy)' },
        { id: n, label: it.valid ? 'Affirming the consequent (fallacy)' : 'Modus Ponens (valid)' },
      ]),
      y,
      it.valid ? it.name + ' is valid.' : it.name + ' is a fallacy.'
    );
  },
};

// ── State ────────────────────────────────────────────────────
let G = {
  screen: 'game',
  difficulty: 'easy',
  levelId: _urlLevel,
  puzzle: null,
  answer: null,
  feedback: null,
  score: 0,
  total: 0,
  streak: 0,
  bestStreak: 0,
  puzzleCount: 1,
  puzzlesPerLevel: 5,
  submitStatus: null,
  newAchievements: [],
};

function makePuzzle() {
  const gen = GEN[G.levelId];
  if (!gen) return choicePuzzle('<p>Unknown stall.</p>', [{ id: 'x', label: 'OK' }], 'x', '');
  return gen(G.difficulty === 'hard');
}

function startRun() {
  G.puzzle = makePuzzle();
  G.answer = G.puzzle.kind === 'tf-cells' ? {} : null;
  G.feedback = null;
  G.score = 0;
  G.total = 0;
  G.streak = 0;
  G.bestStreak = 0;
  G.puzzleCount = 1;
  G.submitStatus = null;
  G.newAchievements = [];
  G.screen = 'game';
  render();
}

function isReady() {
  if (!G.puzzle) return false;
  if (G.puzzle.kind === 'choice') return !!G.answer;
  if (G.puzzle.kind === 'tf-cells') {
    return G.puzzle.cells.filter(c => !c.locked).every(c => G.answer[c.key] === true || G.answer[c.key] === false);
  }
  return false;
}

function check() {
  const p = G.puzzle;
  let ok = false;
  if (p.kind === 'choice') ok = G.answer === p.correctId;
  if (p.kind === 'tf-cells') {
    ok = p.cells.filter(c => !c.locked).every(c => G.answer[c.key] === c.value);
  }
  const streak = ok ? G.streak + 1 : 0;
  G.feedback = ok ? 'correct' : 'incorrect';
  G.score += ok ? 1 : 0;
  G.total += 1;
  G.streak = streak;
  G.bestStreak = Math.max(G.bestStreak, streak);
  render();
  setTimeout(nextPuzzle, ok ? 1400 : 2600);
}

function nextPuzzle() {
  if (G.screen !== 'game') return;
  if (G.puzzleCount >= G.puzzlesPerLevel) {
    const pct = G.total > 0 ? G.score / G.total : 0;
    const stars = pct >= 0.8 ? 3 : pct >= 0.5 ? 2 : 1;
    G.screen = 'complete';
    G.submitStatus = 'submitting';
    render();
    api.scores.submit({
      game_id: 'logic',
      level_id: G.levelId,
      score: G.score,
      total: G.total,
      difficulty: G.difficulty,
      stars: stars,
      best_streak: G.bestStreak,
      play_mode: _playMode,
      node_id: _nodeId,
    }).then(result => {
      G.submitStatus = (!result || result.error) ? 'error' : 'done';
      G.newAchievements = (result && result.newAchievements) || [];
      render();
    }).catch(() => { G.submitStatus = 'error'; render(); });
    return;
  }
  G.puzzleCount += 1;
  G.puzzle = makePuzzle();
  G.answer = G.puzzle.kind === 'tf-cells' ? {} : null;
  G.feedback = null;
  render();
}

function renderChoices(p) {
  return '<div class="choice-grid">' + p.choices.map(c => {
    const sel = G.answer === c.id ? ' selected' : '';
    const body = c.html || c.label;
    return '<button class="choice-btn' + sel + '" data-action="pick" data-id="' + c.id + '"' +
      (G.feedback ? ' disabled' : '') + '>' + body + '</button>';
  }).join('') + '</div>';
}

function renderCells(p) {
  return '<div class="tf-row">' + p.cells.map(c => {
    const val = c.locked ? c.value : G.answer[c.key];
    const cls = val === true ? ' on-t' : val === false ? ' on-f' : '';
    const label = val === true ? 'T' : val === false ? 'F' : '?';
    return '<div class="tf-cell"><span class="lab">' + c.label + '</span>' +
      (c.locked
        ? '<button class="tf-toggle' + cls + '" disabled>' + bit(c.value) + '</button>'
        : '<button class="tf-toggle' + cls + '" data-action="toggle" data-key="' + c.key + '"' +
          (G.feedback ? ' disabled' : '') + '>' + label + '</button>') +
      '</div>';
  }).join('') + '</div>';
}

function renderGame() {
  const lv = LEVELS.find(l => l.id === G.levelId) || { icon: '⚖️', label: G.levelId, desc: '' };
  const pct = Math.round(((G.puzzleCount - 1) / G.puzzlesPerLevel) * 100);
  const p = G.puzzle;
  const fb = G.feedback === 'correct'
    ? '<div class="feedback ok">Correct. ' + (p.explain || '') + '</div>'
    : G.feedback === 'incorrect'
    ? '<div class="feedback bad">Not quite. ' + (p.explain || '') + '</div>'
    : '';

  return '<div class="stall-banner">' +
    Avatar.canvasHtml(Avatar.fromUser(user), { className: 'md', scale: 3 }) +
    '<div class="stall-copy"><h2>' + lv.icon + ' ' + lv.label + '</h2><p>' + lv.desc + '</p></div></div>' +
    '<div class="game-topbar">' +
      '<button class="back-btn" data-action="menu">' + _backLabel + '</button>' +
      '<div class="game-title">Stall puzzle ' + G.puzzleCount + ' / ' + G.puzzlesPerLevel + '</div>' +
      '<div class="diff-mini">' +
        '<button data-action="diff" data-val="easy" class="' + (G.difficulty === 'easy' ? 'active' : '') + '">Easy</button>' +
        '<button data-action="diff" data-val="hard" class="' + (G.difficulty === 'hard' ? 'active' : '') + '">Hard</button>' +
      '</div>' +
      '<div class="game-score">✓ ' + G.score + ' / ' + G.total +
        (G.streak > 1 ? '<span class="sc-streak">🔥' + G.streak + '</span>' : '') + '</div>' +
    '</div>' +
    '<div class="progress-wrap"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
    '<div class="puzzle-card' + (G.feedback ? ' state-' + G.feedback : '') + '">' +
      '<div class="prompt">' + p.promptHtml + '</div>' +
      (p.kind === 'choice' ? renderChoices(p) : renderCells(p)) +
      fb +
    '</div>' +
    '<div class="game-actions">' +
      '<button class="btn-secondary" data-action="skip"' + (G.feedback ? ' disabled' : '') + '>Skip</button>' +
      '<button class="btn-primary" data-action="check"' + (isReady() && !G.feedback ? '' : ' disabled') + '>Check</button>' +
    '</div>';
}

function renderComplete() {
  const lv = LEVELS.find(l => l.id === G.levelId) || { icon: '⚖️', label: G.levelId };
  const pct = G.total > 0 ? Math.round((G.score / G.total) * 100) : 0;
  const stars = pct >= 80 ? 3 : pct >= 50 ? 2 : 1;
  const ach = (G.newAchievements || []).map(a =>
    '<div class="new-achievement"><span>' + a.icon + '</span><div><strong>' + a.name + '</strong><div>Unlocked</div></div></div>'
  ).join('');
  const sub = G.submitStatus === 'submitting' ? '<p style="color:var(--muted)">Saving…</p>'
    : G.submitStatus === 'error' ? '<p style="color:var(--red)">Could not save score.</p>' : '';
  return '<div class="complete-card">' +
    '<div style="font-size:40px">' + lv.icon + '</div>' +
    '<h2>Stall cleared</h2>' +
    '<p>' + lv.label + '</p>' +
    '<div style="margin:8px 0">' + '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' +
    '<p>' + G.score + ' / ' + G.total + ' · ' + pct + '%</p>' +
    sub + ach +
    '<div class="complete-btns">' +
      '<button class="btn-secondary" data-action="menu">' + _backLabel + '</button>' +
      '<button class="btn-primary" data-action="retry">Trade again</button>' +
    '</div></div>';
}

function render() {
  const app = document.getElementById('app');
  app.innerHTML = G.screen === 'complete' ? renderComplete() : renderGame();
  if (typeof Avatar !== 'undefined') Avatar.hydrate(app);
}

document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'menu') { window.location.href = _backHref; return; }
  if (action === 'retry') { startRun(); return; }
  if (action === 'diff') {
    if (G.feedback || G.total > 0) return;
    G.difficulty = el.dataset.val;
    G.puzzle = makePuzzle();
    G.answer = G.puzzle.kind === 'tf-cells' ? {} : null;
    render();
    return;
  }
  if (action === 'pick') {
    if (G.feedback) return;
    G.answer = el.dataset.id;
    render();
    return;
  }
  if (action === 'toggle') {
    if (G.feedback) return;
    const k = el.dataset.key;
    const cur = G.answer[k];
    G.answer[k] = cur === true ? false : true;
    render();
    return;
  }
  if (action === 'check') {
    if (!el.disabled && !G.feedback) check();
    return;
  }
  if (action === 'skip') {
    if (G.feedback) return;
    G.total += 1;
    G.streak = 0;
    nextPuzzle();
  }
});

if (!_urlLevel || !GEN[_urlLevel]) {
  document.getElementById('app').innerHTML =
    '<p>Pick a stall in the <a href="/market.html">Market</a> or from <a href="/practice.html">Practice</a>.</p>';
} else {
  startRun();
}
