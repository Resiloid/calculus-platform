'use strict';
/**
 * Alchemical Wing — a^{-n} = 1/a^n as a shrinking spell on poured potion.
 * Syllabus: 3.neg-exp
 *
 * Start volume n^X. Each shrink divides by the spell number.
 * Box wants n^{-Y} = 1/n^Y. Shrink X+Y times with the matching spell, then seat.
 */
(function (root, factory) {
  const AlchemyGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = AlchemyGen;
  else root.AlchemyGen = AlchemyGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const POTION = {
    2:  { color: '#d94f4f', name: 'ember tonic' },
    3:  { color: '#e08a3a', name: 'saffron brew' },
    4:  { color: '#e3b341', name: 'sun draught' },
    5:  { color: '#3dba6a', name: 'viridian' },
    6:  { color: '#3db8c8', name: 'tide essence' },
    7:  { color: '#5b8def', name: 'cobalt philtre' },
    8:  { color: '#9b7ed9', name: 'violet fume' },
    9:  { color: '#d96aad', name: 'rose tincture' },
    10: { color: '#c45c8a', name: 'dusk cordial' },
  };

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function powInt(n, e) {
    let v = 1;
    for (let i = 0; i < e; i++) v *= n;
    return v;
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }

  function makePuzzle(hard, rng) {
    const bases = hard ? [2, 3, 4, 5, 6, 7, 8] : [2, 3, 4, 5, 6];
    const n = pick(rng, bases);
    let X = hard ? 1 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 2);
    let Y = hard ? 2 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 2);
    const cap = hard ? 7 : 5;
    while (X + Y > cap) {
      if (Y > 1 && rng() < 0.5) Y -= 1;
      else if (X > 1) X -= 1;
      else Y = Math.max(1, Y - 1);
    }
    if (Y < 1) Y = 1;
    const pot = POTION[n];
    return {
      n: n,
      startExp: X,
      negExp: Y,
      start: powInt(n, X),
      targetDen: powInt(n, Y),
      color: pot.color,
      potion: pot.name,
    };
  }

  function makeDeck(hard, seed) {
    const rng = rngFrom(seed);
    const deck = [];
    const seen = {};
    let guard = 0;
    while (deck.length < 6 && guard < 50) {
      guard += 1;
      const pz = makePuzzle(hard, rng);
      const key = pz.n + ':' + pz.startExp + ':' + pz.negExp;
      if (seen[key]) continue;
      seen[key] = true;
      deck.push(pz);
    }
    while (deck.length < 6) deck.push(makePuzzle(hard, rng));
    return deck;
  }

  function fmtAmt(num, den) {
    const g = gcd(num, den);
    num /= g; den /= g;
    if (den === 1) return String(num);
    return num + '/' + den;
  }

  return {
    POTION: POTION,
    rngFrom: rngFrom,
    pick: pick,
    powInt: powInt,
    gcd: gcd,
    makePuzzle: makePuzzle,
    makeDeck: makeDeck,
    fmtAmt: fmtAmt,
  };
});
