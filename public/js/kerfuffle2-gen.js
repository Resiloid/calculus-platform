'use strict';
/**
 * Quest Board Kerfuffle 2 — order of operations
 * Syllabus: 1.Logic / log-order
 * Rank: ¬ then ∧ then ∨ then → and ↔ (same rank: parentheses required).
 */
(function (root, factory) {
  const Base = (typeof module === 'object' && module.exports)
    ? require('./kerfuffle-gen')
    : root.KerfuffleGen;
  const K2 = factory(Base);
  if (typeof module === 'object' && module.exports) module.exports = K2;
  else root.Kerfuffle2Gen = K2;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Base) {

  const OPS = Base.OPS;
  const ATOM_DEFS = Base.ATOM_DEFS;
  const OP_BY = {};
  OPS.forEach(function (o) { OP_BY[o.id] = o; });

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

  function live(def, n) {
    return { id: def.id, name: def.name, n: n, clause: def.phrase(n) };
  }

  function nAtoms(rng, k) {
    const pool = ATOM_DEFS.slice();
    const out = [];
    while (out.length < k && pool.length) {
      const i = Math.floor(rng() * pool.length);
      out.push(live(pool.splice(i, 1)[0], randInt(rng, 2, 9)));
    }
    return out;
  }

  function lexOf(atoms) {
    return atoms.map(function (a) {
      return { id: a.id, name: a.name, clause: a.clause, n: a.n };
    });
  }

  function firstPuzzle(prompt, display, answerIndex, atoms, explain) {
    return {
      kind: 'first',
      text: prompt,
      display: display,
      answerIndex: answerIndex,
      lexicon: lexOf(atoms),
      explain: explain,
    };
  }

  function pickPuzzle(prompt, display, choices, correctId, atoms, explain) {
    return {
      kind: 'pick',
      text: prompt,
      display: display || null,
      choices: choices,
      correctId: correctId,
      lexicon: lexOf(atoms),
      explain: explain,
    };
  }

  function genFirstNot(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return firstPuzzle(
      'No parentheses on this notice. Which of Arachneed’s words does he resolve first?',
      ['not', P.id, 'and', Q.id, 'impl', R.id],
      0,
      a,
      'Negation is rank 1 — he always flips first. Then AND, then THEN. So ¬' + P.name + ' before anything else.'
    );
  }

  function genFirstAnd(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return firstPuzzle(
      'Which word does he resolve first? AND outranks OR.',
      [P.id, 'and', Q.id, 'or', R.id],
      1,
      a,
      'AND is rank 2, OR is rank 3. He does ' + P.name + ' ∧ ' + Q.name + ' before the OR.'
    );
  }

  function genFirstOr(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return firstPuzzle(
      'Which word does he resolve first? OR outranks THEN.',
      [P.id, 'or', Q.id, 'impl', R.id],
      1,
      a,
      'OR is rank 3, THEN is rank 4. He forks ' + P.name + ' ∨ ' + Q.name + ' before the arrow.'
    );
  }

  function genSecondAfterNot(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return firstPuzzle(
      'He already knows to flip first. After negation, which word is next?',
      ['not', P.id, 'and', Q.id, 'or', R.id],
      2,
      a,
      'After ¬, AND still outranks OR. Next is ' + P.name + ' ∧ ' + Q.name + '.'
    );
  }

  function genGroupNotOr(rng) {
    const a = nAtoms(rng, 2);
    const P = a[0], Q = a[1];
    return pickPuzzle(
      'The board wrote no parentheses. What is the default grouping of ¬ ' + P.name + ' ∨ ' + Q.name + '?',
      ['not', P.id, 'or', Q.id],
      [
        { id: 'tight', tokens: ['lparen', 'not', P.id, 'rparen', 'or', Q.id], hint: 'Flip first, then OR' },
        { id: 'wide', tokens: ['not', 'lparen', P.id, 'or', Q.id, 'rparen'], hint: 'OR first, then flip the whole fork' },
      ],
      'tight',
      a,
      '¬ binds tighter than ∨, so this is (¬' + P.name + ') ∨ ' + Q.name + ', not ¬(' + P.name + ' ∨ ' + Q.name + ').'
    );
  }

  function genGroupNotAnd(rng) {
    const a = nAtoms(rng, 2);
    const P = a[0], Q = a[1];
    return pickPuzzle(
      'Default grouping, no parentheses: ¬ ' + P.name + ' ∧ ' + Q.name + '.',
      ['not', P.id, 'and', Q.id],
      [
        { id: 'tight', tokens: ['lparen', 'not', P.id, 'rparen', 'and', Q.id], hint: 'Flip first, then AND' },
        { id: 'wide', tokens: ['not', 'lparen', P.id, 'and', Q.id, 'rparen'], hint: 'AND first, then flip both' },
      ],
      'tight',
      a,
      'Negation only eats the next atom. Default is (¬' + P.name + ') ∧ ' + Q.name + '.'
    );
  }

  function genOverrideNotOr(rng) {
    const a = nAtoms(rng, 2);
    const P = a[0], Q = a[1];
    return pickPuzzle(
      'It is not the case that (' + P.clause + ' or ' + Q.clause + '). That grouping fights the default — he needs parentheses.',
      null,
      [
        { id: 'wide', tokens: ['not', 'lparen', P.id, 'or', Q.id, 'rparen'], hint: 'Flip the whole OR' },
        { id: 'tight', tokens: ['lparen', 'not', P.id, 'rparen', 'or', Q.id], hint: 'Only flip the first picture' },
      ],
      'wide',
      a,
      '“Not (P or Q)” is ¬(' + P.name + ' ∨ ' + Q.name + '). Default without parens would have flipped only ' + P.name + '.'
    );
  }

  function genDefaultAndImpl(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return pickPuzzle(
      'If ' + P.clause + ' and ' + Q.clause + ', then ' + R.clause + '. The board wrote no parentheses. Default grouping?',
      [P.id, 'and', Q.id, 'impl', R.id],
      [
        { id: 'def', tokens: ['lparen', P.id, 'and', Q.id, 'rparen', 'impl', R.id], hint: 'AND first, then THEN' },
        { id: 'ovr', tokens: [P.id, 'and', 'lparen', Q.id, 'impl', R.id, 'rparen'], hint: 'THEN first, then AND' },
      ],
      'def',
      a,
      'AND outranks THEN, so P ∧ Q → R is already (' + P.name + ' ∧ ' + Q.name + ') → ' + R.name + '.'
    );
  }

  function genOverrideAndImpl(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return pickPuzzle(
      cap(P.clause) + ', and if ' + Q.clause + ' then ' + R.clause + '. This is not the default — parentheses required.',
      null,
      [
        { id: 'ovr', tokens: [P.id, 'and', 'lparen', Q.id, 'impl', R.id, 'rparen'], hint: 'THEN inside the AND' },
        { id: 'def', tokens: ['lparen', P.id, 'and', Q.id, 'rparen', 'impl', R.id], hint: 'AND first (default rank)' },
      ],
      'ovr',
      a,
      'Without parens, AND would fire first. To do the arrow inside the AND you write ' + P.name + ' ∧ (' + Q.name + ' → ' + R.name + ').'
    );
  }

  function genDefaultOrImpl(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return pickPuzzle(
      'If ' + P.clause + ' or ' + Q.clause + ', then ' + R.clause + '. Default grouping?',
      [P.id, 'or', Q.id, 'impl', R.id],
      [
        { id: 'def', tokens: ['lparen', P.id, 'or', Q.id, 'rparen', 'impl', R.id], hint: 'OR first, then THEN' },
        { id: 'ovr', tokens: [P.id, 'or', 'lparen', Q.id, 'impl', R.id, 'rparen'], hint: 'THEN first, then OR' },
      ],
      'def',
      a,
      'OR outranks THEN, so this is already (' + P.name + ' ∨ ' + Q.name + ') → ' + R.name + '.'
    );
  }

  function genSameRankLeft(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return pickPuzzle(
      cap(P.clause) + ' if and only if the following: if ' + Q.clause + ' then ' + R.clause + '. THEN and IFF share a rank — parentheses required.',
      [P.id, 'iff', Q.id, 'impl', R.id],
      [
        { id: 'left', tokens: [P.id, 'iff', 'lparen', Q.id, 'impl', R.id, 'rparen'], hint: 'IFF of P with (Q → R)' },
        { id: 'right', tokens: ['lparen', P.id, 'iff', Q.id, 'rparen', 'impl', R.id], hint: '(P ↔ Q) then R' },
      ],
      'left',
      a,
      '→ and ↔ do not outrank each other. The notice wants ' + P.name + ' ↔ (' + Q.name + ' → ' + R.name + ').'
    );
  }

  function genSameRankRight(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return pickPuzzle(
      'If ' + P.clause + ', then you have: ' + Q.clause + ' if and only if ' + R.clause + '. Same-rank words — pick the parentheses.',
      [P.id, 'impl', Q.id, 'iff', R.id],
      [
        { id: 'right', tokens: [P.id, 'impl', 'lparen', Q.id, 'iff', R.id, 'rparen'], hint: 'THEN into (Q ↔ R)' },
        { id: 'left', tokens: ['lparen', P.id, 'impl', Q.id, 'rparen', 'iff', R.id], hint: '(P → Q) IFF R' },
      ],
      'right',
      a,
      'Same rank, so the English has to choose. This one is ' + P.name + ' → (' + Q.name + ' ↔ ' + R.name + ').'
    );
  }

  function genSameRankMustParen(rng) {
    const a = nAtoms(rng, 3);
    const P = a[0], Q = a[1], R = a[2];
    return pickPuzzle(
      'The crier wrote ' + P.name + ' → ' + Q.name + ' ↔ ' + R.name + ' with no parentheses. What should Arachneed do?',
      [P.id, 'impl', Q.id, 'iff', R.id],
      [
        { id: 'ask', tokens: null, hint: 'Refuse — same-rank words need parentheses' },
        { id: 'left', tokens: ['lparen', P.id, 'impl', Q.id, 'rparen', 'iff', R.id], hint: 'Guess left grouping' },
        { id: 'right', tokens: [P.id, 'impl', 'lparen', Q.id, 'iff', R.id, 'rparen'], hint: 'Guess right grouping' },
      ],
      'ask',
      a,
      'THEN and IFF are the same rank. Without parentheses the notice is ambiguous. He must ask for ( ).'
    );
  }

  const KINDS = {
    first_not: genFirstNot,
    first_and: genFirstAnd,
    first_or: genFirstOr,
    second_not: genSecondAfterNot,
    group_not_or: genGroupNotOr,
    group_not_and: genGroupNotAnd,
    over_not_or: genOverrideNotOr,
    def_and_impl: genDefaultAndImpl,
    over_and_impl: genOverrideAndImpl,
    def_or_impl: genDefaultOrImpl,
    same_left: genSameRankLeft,
    same_right: genSameRankRight,
    same_ask: genSameRankMustParen,
  };

  const CLASSIC_PLAN = [
    'first_not', 'group_not_or', 'first_and', 'def_and_impl', 'same_ask',
    'first_or', 'group_not_and', 'over_not_or', 'second_not', 'over_and_impl',
    'def_or_impl', 'same_left', 'first_not', 'group_not_or', 'same_right',
    'over_and_impl', 'first_and', 'same_ask', 'over_not_or', 'def_and_impl',
  ];

  const KIND_KEYS = Object.keys(KINDS);

  function shuffleChoices(rng, pz) {
    if (!pz.choices) return pz;
    const c = pz.choices.slice();
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = c[i]; c[i] = c[j]; c[j] = t;
    }
    pz.choices = c;
    return pz;
  }

  function makeDeck(count, seed, plan) {
    const rng = rngFrom(seed || Date.now());
    const deck = [];
    while (deck.length < count) {
      const kind = plan ? plan[deck.length % plan.length] : pick(rng, KIND_KEYS);
      deck.push(shuffleChoices(rng, KINDS[kind](rng)));
    }
    return { deck: deck, seed: seed };
  }

  function makeClassicDeck(seed) {
    return makeDeck(CLASSIC_PLAN.length, seed, CLASSIC_PLAN);
  }

  return {
    OPS: OPS,
    OP_BY: OP_BY,
    makeDeck: makeDeck,
    makeClassicDeck: makeClassicDeck,
    CLASSIC_PLAN: CLASSIC_PLAN,
  };
});
