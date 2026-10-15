'use strict';
/**
 * Mysterious Crates — a^n as nested emptying of a crate of a.
 * Syllabus: 3.powers
 *
 * Start with 1 crate of n (n^0 crates).
 * Empty: each crate becomes n crates → after k empties, n^k crates.
 * Check loot: each crate yields n items → n^(k+1) pieces.
 */
(function (root, factory) {
  const CratesGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = CratesGen;
  else root.CratesGen = CratesGen;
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

  const WIZARD_LINES = [
    'Only one nest hides the treasure. Empty a crate and it becomes more of itself.',
    'I will not say how many times to empty it. The count I want is the nest.',
    'Look too soon and you get crumbs. Look too late and the crates spend themselves.',
    'One crate sitting still is a nest of zero. Each emptying multiplies by the number on the lid.',
  ];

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

  function chooseExp(n, hard, rng) {
    const max = hard ? 2401 : 729;
    const lo = hard ? (n <= 3 ? 3 : 3) : 2;
    const hi = hard ? (n <= 3 ? 5 : 4) : 3;
    const candidates = [];
    for (let e = lo; e <= hi; e++) {
      const t = powInt(n, e);
      if (t <= max && t >= 4) candidates.push(e);
    }
    if (!candidates.length) return n === 2 ? 3 : 2;
    return pick(rng, candidates);
  }

  function lootFor(n) {
    return LOOT[n] || LOOT[5];
  }

  function makePuzzle(n, hard, rng) {
    const exp = chooseExp(n, hard, rng);
    const loot = lootFor(n);
    return {
      n: n,
      exp: exp,
      target: powInt(n, exp),
      emptiesNeeded: exp - 1,
      lootKey: loot.key,
      lootName: loot.name,
      lootSingular: loot.singular,
    };
  }

  function wizardLine(rng) {
    return pick(rng, WIZARD_LINES);
  }

  function fmtPow(n, e) {
    return n + '^' + e;
  }

  return {
    LOOT: LOOT,
    rngFrom: rngFrom,
    pick: pick,
    powInt: powInt,
    makePuzzle: makePuzzle,
    lootFor: lootFor,
    wizardLine: wizardLine,
    fmtPow: fmtPow,
  };
});
