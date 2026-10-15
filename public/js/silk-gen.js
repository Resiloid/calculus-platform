'use strict';
/**
 * Spider Kingdom — truth-table generator
 * Two named symbols, one or two connectives. Disputes cover TT TF FT FF.
 */
(function (root, factory) {
  const SilkGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = SilkGen;
  else root.SilkGen = SilkGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const NAMES = ['Unla', 'Kramta', 'Hori', 'Vesk', 'Nima', 'Quor', 'Ith', 'Reln'];
  const GLYPHS = ['star', 'moon', 'web', 'fang', 'gem', 'drop'];
  const SPIDER_NAMES = ['Phex', 'Yala', 'Skith', 'Orun', 'Drith', 'Kess', 'Moln', 'Saffa'];
  const TINTS = ['purple', 'teal', 'amber', 'rose'];
  const OPS = [
    { id: 'not',  glyph: '¬', label: 'NOT' },
    { id: 'and',  glyph: '∧', label: 'AND' },
    { id: 'or',   glyph: '∨', label: 'OR' },
    { id: 'impl', glyph: '→', label: 'THEN' },
    { id: 'iff',  glyph: '↔', label: 'IFF' },
  ];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function ev(f, env) {
    if (f === true || f === 'T') return true;
    if (f === false || f === 'F') return false;
    if (typeof f === 'string') return !!env[f];
    const op = f[0];
    if (op === 'not') return !ev(f[1], env);
    const a = ev(f[1], env), b = ev(f[2], env);
    if (op === 'and') return a && b;
    if (op === 'or') return a || b;
    if (op === 'impl') return (!a) || b;
    if (op === 'iff') return a === b;
    return false;
  }

  function pairNames(rng) {
    const glyphs = shuffle(rng, GLYPHS);
    const names = shuffle(rng, NAMES);
    return {
      P: { id: 'P', name: names[0], glyph: glyphs[0] },
      Q: { id: 'Q', name: names[1], glyph: glyphs[1] },
    };
  }

  // Same rank as Kerfuffle 2: ¬ then ∧ then ∨ then → / ↔. Wrap only when rank requires it.
  const PREC = { not: 4, and: 3, or: 2, impl: 1, iff: 1 };

  function wrapBin(op, parentPrec, parentOp) {
    const p = PREC[op];
    if (p < parentPrec) return true;
    if (p === parentPrec && parentOp && parentOp !== 'not') return true;
    return false;
  }

  function fmt(f, pair, parentPrec, parentOp) {
    if (parentPrec == null) parentPrec = 0;
    if (f === 'P' || f === 'Q') return pair[f].name;
    if (typeof f === 'string') return f;
    const op = f[0];
    if (op === 'not') return '¬' + fmt(f[1], pair, PREC.not, 'not');
    const g = { and: '∧', or: '∨', impl: '→', iff: '↔' }[op];
    const core = fmt(f[1], pair, PREC[op], op) + ' ' + g + ' ' + fmt(f[2], pair, PREC[op], op);
    return wrapBin(op, parentPrec, parentOp) ? '(' + core + ')' : core;
  }

  function tokens(f, parentPrec, parentOp) {
    if (parentPrec == null) parentPrec = 0;
    if (f === 'P' || f === 'Q') return [f];
    if (f[0] === 'not') return ['not'].concat(tokens(f[1], PREC.not, 'not'));
    const op = f[0];
    const core = tokens(f[1], PREC[op], op).concat([op]).concat(tokens(f[2], PREC[op], op));
    return wrapBin(op, parentPrec, parentOp) ? ['lparen'].concat(core).concat(['rparen']) : core;
  }

  function bit(v) { return v ? 'T' : 'F'; }

  function speakEnv(pair, env, spider) {
    const a = pair.P.name + (env.P ? ' holds' : ' fails');
    const b = pair.Q.name + (env.Q ? ' holds' : ' fails');
    return spider + ' claims: ' + a + ', and ' + b + '.';
  }

  function oneConn(rng) {
    const kind = pick(rng, ['notP', 'notQ', 'and', 'or', 'impl', 'iff']);
    if (kind === 'notP') return ['not', 'P'];
    if (kind === 'notQ') return ['not', 'Q'];
    return [kind, 'P', 'Q'];
  }

  function twoConn(rng) {
    const kind = pick(rng, [
      'notP-and', 'notP-or', 'notP-impl', 'notP-iff',
      'P-and-notQ', 'P-or-notQ', 'P-impl-notQ',
      'not-and', 'not-or',
    ]);
    if (kind === 'notP-and') return ['and', ['not', 'P'], 'Q'];
    if (kind === 'notP-or') return ['or', ['not', 'P'], 'Q'];
    if (kind === 'notP-impl') return ['impl', ['not', 'P'], 'Q'];
    if (kind === 'notP-iff') return ['iff', ['not', 'P'], 'Q'];
    if (kind === 'P-and-notQ') return ['and', 'P', ['not', 'Q']];
    if (kind === 'P-or-notQ') return ['or', 'P', ['not', 'Q']];
    if (kind === 'P-impl-notQ') return ['impl', 'P', ['not', 'Q']];
    if (kind === 'not-and') return ['not', ['and', 'P', 'Q']];
    return ['not', ['or', 'P', 'Q']];
  }

  function evalPuzzle(rng, two) {
    const pair = pairNames(rng);
    const f = two ? twoConn(rng) : oneConn(rng);
    const env = { P: rng() < 0.5, Q: rng() < 0.5 };
    const val = ev(f, env);
    const spider = pick(rng, SPIDER_NAMES);
    const tint = pick(rng, TINTS);
    return {
      kind: 'eval',
      pair: pair,
      formula: f,
      env: env,
      answer: val,
      spider: spider,
      tint: tint,
      text: speakEnv(pair, env, spider),
      ask: 'In this voice, is ' + fmt(f, pair) + ' true silk or false silk?',
      explain: spider + ' has ' + pair.P.name + '=' + bit(env.P) + ', ' + pair.Q.name + '=' + bit(env.Q) +
        '. Rank the words, then the formula is ' + bit(val) + '.',
    };
  }

  function tablePuzzle(rng) {
    const pair = pairNames(rng);
    const f = rng() < 0.45 ? oneConn(rng) : twoConn(rng);
    const assigns = shuffle(rng, [
      { P: true, Q: true },
      { P: true, Q: false },
      { P: false, Q: true },
      { P: false, Q: false },
    ]);
    const names = shuffle(rng, SPIDER_NAMES).slice(0, 4);
    const tints = shuffle(rng, TINTS);
    const rows = assigns.map(function (env, i) {
      return {
        spider: names[i],
        tint: tints[i],
        P: env.P,
        Q: env.Q,
        val: ev(f, env),
      };
    });
    return {
      kind: 'table',
      pair: pair,
      formula: f,
      rows: rows,
      ask: 'Four silk-folk. Each pairing of ' + pair.P.name + ' and ' + pair.Q.name +
        ' appears once. Drag T or F into the ruling for ' + fmt(f, pair) + '.',
      explain: fmt(f, pair) + ' on each row follows the same rank: ¬, then ∧, then ∨, then → / ↔.',
    };
  }

  function makeEvalDeck(count, seed) {
    const rng = rngFrom(seed || Date.now());
    const deck = [];
    while (deck.length < count) deck.push(evalPuzzle(rng, deck.length >= 8));
    return { deck: deck, seed: seed };
  }

  function makeClassicDeck(seed) {
    const rng = rngFrom(seed || Date.now());
    const deck = [];
    for (let i = 0; i < 20; i++) deck.push(evalPuzzle(rng, i >= 8));
    return { deck: deck, seed: seed };
  }

  function makeDisputeDeck(seed) {
    const rng = rngFrom(seed || Date.now());
    const deck = [];
    for (let i = 0; i < 8; i++) deck.push(tablePuzzle(rng));
    return { deck: deck, seed: seed };
  }

  return {
    OPS: OPS,
    ev: ev,
    fmt: fmt,
    tokens: tokens,
    makeEvalDeck: makeEvalDeck,
    makeClassicDeck: makeClassicDeck,
    makeDisputeDeck: makeDisputeDeck,
  };
});
