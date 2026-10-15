'use strict';
/**
 * Quest Board Kerfuffle — notice generator
 *
 * Syllabus: 1.Logic / log-connectives  (¬ ∧ ∨ → ↔)
 * Each notice is English; the key is a token sequence Arachneed can read.
 */
(function (root, factory) {
  const KerfuffleGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = KerfuffleGen;
  else root.KerfuffleGen = KerfuffleGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const OPS = [
    { id: 'not',  glyph: '¬', label: 'NOT',  speak: 'not' },
    { id: 'and',  glyph: '∧', label: 'AND',  speak: 'and' },
    { id: 'or',   glyph: '∨', label: 'OR',   speak: 'or' },
    { id: 'impl', glyph: '→', label: 'THEN', speak: 'then' },
    { id: 'iff',  glyph: '↔', label: 'IFF',  speak: 'if and only if' },
  ];

  const ATOM_DEFS = [
    { id: 'boar',    name: 'Boar',    phrase: function (n) { return 'you bring ' + n + ' boar hides'; } },
    { id: 'gold',    name: 'Gold',    phrase: function (n) { return 'you receive ' + n + ' gold'; } },
    { id: 'wolf',    name: 'Wolf',    phrase: function (n) { return 'you bring ' + n + ' wolf pelts'; } },
    { id: 'apple',   name: 'Apple',   phrase: function (n) { return 'you deliver ' + n + ' crates of apples'; } },
    { id: 'fish',    name: 'Fish',    phrase: function (n) { return 'you catch ' + n + ' river pike'; } },
    { id: 'lantern', name: 'Lantern', phrase: function (n) { return 'you light ' + n + ' night lanterns'; } },
    { id: 'crate',   name: 'Crate',   phrase: function (n) { return 'you haul ' + n + ' supply crates'; } },
  ];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function randInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function liveAtom(def, n) {
    return { id: def.id, name: def.name, n: n, clause: def.phrase(n) };
  }

  function twoAtoms(rng) {
    const a = pick(rng, ATOM_DEFS);
    let b = pick(rng, ATOM_DEFS);
    let g = 0;
    while (b.id === a.id && g++ < 10) b = pick(rng, ATOM_DEFS);
    return [liveAtom(a, randInt(rng, 2, 9)), liveAtom(b, randInt(rng, 2, 9))];
  }

  function decoyFor(rng, usedIds) {
    const pool = ATOM_DEFS.filter(function (d) { return usedIds.indexOf(d.id) < 0; });
    return liveAtom(pick(rng, pool.length ? pool : ATOM_DEFS), randInt(rng, 2, 9));
  }

  function lexiconOf(atoms) {
    return atoms.map(function (a) {
      return { id: a.id, name: a.name, clause: a.clause, n: a.n };
    });
  }

  function speak(tokens, lex) {
    const name = {};
    lex.forEach(function (a) { name[a.id] = a.name; });
    return tokens.map(function (t) {
      const op = OPS.find(function (o) { return o.id === t; });
      return op ? op.glyph : (name[t] || t);
    }).join(' ');
  }

  function puzzle(text, answer, atoms, explain) {
    const lexAtoms = atoms.filter(function (a, i, arr) {
      return arr.findIndex(function (x) { return x.id === a.id; }) === i;
    });
    return {
      text: text,
      answer: answer,
      lexicon: lexiconOf(lexAtoms),
      explain: explain,
      read: speak(answer, lexAtoms),
    };
  }

  function genImpl(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      'If ' + P.clause + ' then ' + Q.clause + '.',
      [P.id, 'impl', Q.id],
      [P, Q, d],
      '“If P then Q” is P → Q. Arachneed reads ' + P.name + ' → ' + Q.name + '.'
    );
  }

  function genImplRev(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      cap(Q.clause) + ' if ' + P.clause + '.',
      [P.id, 'impl', Q.id],
      [P, Q, d],
      '“Q if P” is still P → Q, not Q → P. Arachneed reads ' + P.name + ' → ' + Q.name + '.'
    );
  }

  function genOnlyIf(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      cap(P.clause) + ' only if ' + Q.clause + '.',
      [P.id, 'impl', Q.id],
      [P, Q, d],
      '“P only if Q” is P → Q. Arachneed reads ' + P.name + ' → ' + Q.name + '.'
    );
  }

  function genAnd(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      cap(P.clause) + ' and ' + Q.clause + '.',
      [P.id, 'and', Q.id],
      [P, Q, d],
      '“P and Q” is P ∧ Q. Both must hold. Arachneed reads ' + P.name + ' ∧ ' + Q.name + '.'
    );
  }

  function genOr(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      cap(P.clause) + ' or ' + Q.clause + '.',
      [P.id, 'or', Q.id],
      [P, Q, d],
      '“P or Q” is P ∨ Q (at least one). Arachneed reads ' + P.name + ' ∨ ' + Q.name + '.'
    );
  }

  function genIff(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      cap(P.clause) + ' if and only if ' + Q.clause + '.',
      [P.id, 'iff', Q.id],
      [P, Q, d],
      '“If and only if” is ↔. Each side exactly when the other. Arachneed reads ' + P.name + ' ↔ ' + Q.name + '.'
    );
  }

  function genNot(rng) {
    const P = liveAtom(pick(rng, ATOM_DEFS), randInt(rng, 2, 9));
    const d = decoyFor(rng, [P.id]);
    return puzzle(
      'It is not the case that ' + P.clause + '.',
      ['not', P.id],
      [P, d],
      'Negation is ¬. Arachneed reads ¬ ' + P.name + '.'
    );
  }

  function genNotImpl(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      'If it is not the case that ' + P.clause + ' then ' + Q.clause + '.',
      ['not', P.id, 'impl', Q.id],
      [P, Q, d],
      '“If not P then Q” is ¬P → Q. Arachneed reads ¬ ' + P.name + ' → ' + Q.name + '.'
    );
  }

  function genImplNotQ(rng) {
    const pair = twoAtoms(rng);
    const P = pair[0], Q = pair[1];
    const d = decoyFor(rng, [P.id, Q.id]);
    return puzzle(
      'If ' + P.clause + ' then it is not the case that ' + Q.clause + '.',
      [P.id, 'impl', 'not', Q.id],
      [P, Q, d],
      '“If P then not Q” is P → ¬Q. Arachneed reads ' + P.name + ' → ¬ ' + Q.name + '.'
    );
  }

  const KINDS = {
    impl: genImpl,
    impl_rev: genImplRev,
    only_if: genOnlyIf,
    and: genAnd,
    or: genOr,
    iff: genIff,
    not: genNot,
    not_impl: genNotImpl,
    impl_notq: genImplNotQ,
  };

  const CLASSIC_PLAN = [
    'impl', 'and', 'or', 'iff', 'not',
    'impl', 'and', 'or', 'iff', 'not',
    'impl_rev', 'only_if', 'not_impl', 'impl_notq', 'and',
    'or', 'iff', 'impl', 'not', 'only_if',
  ];

  function makeDeck(count, seed, plan) {
    const rng = rngFrom(seed || Date.now());
    const kinds = plan || null;
    const deck = [];
    const seen = {};
    let i = 0;
    while (deck.length < count) {
      const kind = kinds ? kinds[deck.length % kinds.length] : pick(rng, Object.keys(KINDS));
      const item = KINDS[kind](rng);
      if (seen[item.text] && i++ < 40) continue;
      seen[item.text] = true;
      deck.push(item);
    }
    return { deck: deck, seed: seed };
  }

  function makeClassicDeck(seed) {
    return makeDeck(CLASSIC_PLAN.length, seed, CLASSIC_PLAN);
  }

  return {
    OPS: OPS,
    ATOM_DEFS: ATOM_DEFS,
    makeDeck: makeDeck,
    makeClassicDeck: makeClassicDeck,
    CLASSIC_PLAN: CLASSIC_PLAN,
  };
});
