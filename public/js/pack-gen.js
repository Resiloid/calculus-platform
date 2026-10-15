'use strict';
/**
 * Arcane Packaging — roots as packing a power back into one crate.
 * Syllabus: 3.roots
 *
 * An order of a^k loot sits at the top. Pack into crates of a:
 * a^k → a^{k-1} → … → a^1 → 1 crate.
 * The lid is the k-th root. Layers are the partial powers.
 */
(function (root, factory) {
  const PackGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = PackGen;
  else root.PackGen = PackGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const LOOT = {
    2:  { key: 'coin',  name: 'coins',    singular: 'coin' },
    3:  { key: 'gem',   name: 'gems',     singular: 'gem' },
    4:  { key: 'star',  name: 'stars',    singular: 'star' },
    5:  { key: 'ring',  name: 'rings',    singular: 'ring' },
    6:  { key: 'shell', name: 'shells',   singular: 'shell' },
    7:  { key: 'gem',   name: 'crystals', singular: 'crystal' },
    8:  { key: 'coin',  name: 'coins',    singular: 'coin' },
    9:  { key: 'star',  name: 'beads',    singular: 'bead' },
    10: { key: 'ring',  name: 'keys',     singular: 'key' },
  };

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function powInt(n, e) {
    let v = 1;
    for (let i = 0; i < e; i++) v *= n;
    return v;
  }

  function lootFor(n) {
    return LOOT[n] || LOOT[5];
  }

  function choosePair(hard, rng) {
    const max = hard ? 2401 : 729;
    const bases = hard ? [2, 3, 4, 5, 6, 7, 8] : [2, 3, 4, 5, 6, 8, 9];
    const n = pick(rng, bases);
    const lo = hard ? (n <= 3 ? 3 : 3) : 2;
    const hi = hard ? (n <= 3 ? 5 : 4) : 3;
    const candidates = [];
    for (let e = lo; e <= hi; e++) {
      const t = powInt(n, e);
      if (t <= max && t >= 4) candidates.push(e);
    }
    const exp = candidates.length ? pick(rng, candidates) : 2;
    return { n: n, exp: exp, target: powInt(n, exp) };
  }

  function makePuzzle(hard, rng) {
    const pair = choosePair(hard, rng);
    const loot = lootFor(pair.n);
    return {
      n: pair.n,
      exp: pair.exp,
      target: pair.target,
      lootKey: loot.key,
      lootName: loot.name,
      lootSingular: loot.singular,
    };
  }

  function makeDeck(hard, seed) {
    const rng = rngFrom(seed);
    const deck = [];
    const seen = {};
    let guard = 0;
    while (deck.length < 6 && guard < 40) {
      guard += 1;
      const pz = makePuzzle(hard, rng);
      const key = pz.target + ':' + pz.n;
      if (seen[key]) continue;
      seen[key] = true;
      deck.push(pz);
    }
    while (deck.length < 6) deck.push(makePuzzle(hard, rng));
    return deck;
  }

  function rootMark(exp) {
    if (exp === 2) return '√';
    if (exp === 3) return '∛';
    if (exp === 4) return '∜';
    return '<sup>' + exp + '</sup>√';
  }

  return {
    LOOT: LOOT,
    rngFrom: rngFrom,
    pick: pick,
    powInt: powInt,
    lootFor: lootFor,
    makePuzzle: makePuzzle,
    makeDeck: makeDeck,
    rootMark: rootMark,
  };
});
