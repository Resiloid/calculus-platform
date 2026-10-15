'use strict';
/**
 * Ration Distribution — equal shares of fruit.
 * Syllabus: 3.fractions (primary), 3.decimals (same share, other writing)
 *
 * Each puzzle: P travellers, F identical fruits. Each person must hold F/P.
 * Some rounds F < P (unit fractions), some F > P (improper / mixed).
 */
(function (root, factory) {
  const RationGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = RationGen;
  else root.RationGen = RationGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const FRUITS = [
    { key: 'apple',  name: 'apple',  fill: '#d94f4f', dark: '#9a2f32' },
    { key: 'orange', name: 'orange', fill: '#d4894a', dark: '#a65c28' },
    { key: 'pear',   name: 'pear',   fill: '#8bd17c', dark: '#3d7a28' },
    { key: 'plum',   name: 'plum',   fill: '#9b7ed9', dark: '#6b4ea3' },
  ];
  const NICE = [1, 2, 3, 4, 5, 6, 8];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }
  function reduce(n, d) {
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function lcm(a, b) { return (a / gcd(a, b)) * b; }
  function add(a, b) {
    const D = lcm(a.d, b.d);
    return reduce(a.n * (D / a.d) + b.n * (D / b.d), D);
  }
  function eq(a, b) {
    const A = reduce(a.n, a.d);
    const B = reduce(b.n, b.d);
    return A.n === B.n && A.d === B.d;
  }
  function mul(a, k) { return reduce(a.n * k, a.d); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function niceDenom(d) { return NICE.indexOf(d) !== -1; }

  function formatFrac(n, d) {
    const r = reduce(n, d);
    if (r.n === 0) return '0';
    if (r.d === 1) return String(r.n);
    if (r.n > r.d) {
      const q = Math.floor(r.n / r.d);
      const rem = r.n % r.d;
      if (!rem) return String(q);
      return q + ' ' + rem + '/' + r.d;
    }
    return r.n + '/' + r.d;
  }

  function formatDec(n, d) {
    if (!n) return '0';
    const x = n / d;
    if (Number.isInteger(x)) return String(x);
    let s = x.toFixed(3);
    s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }

  function formatShare(n, d, decimals) {
    return decimals ? formatDec(n, d) : formatFrac(n, d);
  }

  function snapRatio(t) {
    let bestN = 1, bestD = 2, dist = 1;
    NICE.forEach(function (den) {
      for (let k = 1; k < den; k++) {
        const c = k / den;
        const dd = Math.abs(c - t);
        if (dd < dist) { dist = dd; bestN = k; bestD = den; }
      }
    });
    return reduce(bestN, bestD);
  }

  function makePuzzle(rng, hard, bias) {
    const pMin = hard ? 3 : 2;
    const pMax = hard ? 10 : 6;
    const fMax = hard ? 10 : 8;
    let people = pMin + Math.floor(rng() * (pMax - pMin + 1));
    let fruit = 1 + Math.floor(rng() * fMax);
    const want = bias || 'any';
    let guard = 0;
    while (guard < 60) {
      guard += 1;
      people = pMin + Math.floor(rng() * (pMax - pMin + 1));
      fruit = 1 + Math.floor(rng() * fMax);
      if (want === 'lessFruit' && !(fruit < people)) continue;
      if (want === 'lessPeople' && !(fruit > people)) continue;
      if (want === 'equal' && fruit !== people) continue;
      const sh = reduce(fruit, people);
      if (!niceDenom(sh.d)) continue;
      if (sh.d === 1 && fruit !== people && rng() < 0.3) continue;
      const kind = pick(rng, FRUITS);
      return {
        people: people,
        fruit: fruit,
        share: sh,
        kind: kind,
        name: kind.name + (fruit === 1 ? '' : 's'),
      };
    }
    return {
      people: 4, fruit: 2, share: { n: 1, d: 2 },
      kind: FRUITS[0], name: 'apples',
    };
  }

  function makeDeck(hard, seed) {
    const rng = rngFrom(seed || Date.now());
    const biases = hard
      ? ['lessFruit', 'lessPeople', 'lessFruit', 'lessPeople', 'any', 'any']
      : ['lessFruit', 'lessPeople', 'equal', 'lessFruit', 'lessPeople', 'any'];
    const deck = biases.map(function (b) { return makePuzzle(rng, hard, b); });
    return { deck: deck, seed: seed };
  }

  return {
    FRUITS: FRUITS,
    gcd: gcd,
    reduce: reduce,
    add: add,
    eq: eq,
    mul: mul,
    formatShare: formatShare,
    formatFrac: formatFrac,
    formatDec: formatDec,
    snapRatio: snapRatio,
    makePuzzle: makePuzzle,
    makeDeck: makeDeck,
    rngFrom: rngFrom,
  };
});
