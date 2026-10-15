'use strict';
/**
 * Coi-nado — number sets ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ
 * Syllabus: 2.number-sets
 *
 * A value's smallest home is `kind`. It may land in that pocket or any
 * larger set that contains it. ℕ includes 0 on this stall.
 */
(function (root, factory) {
  const CoinadoGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = CoinadoGen;
  else root.CoinadoGen = CoinadoGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const ORDER = ['N', 'Z', 'Q', 'R'];
  const RANK = { N: 0, Z: 1, Q: 2, R: 3 };
  const SYM = { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ' };
  const NAME = { N: 'natural', Z: 'integer', Q: 'rational', R: 'real' };
  const COLORS = {
    N: { fill: '#e3b341', rim: '#8a6a18', ink: '#2a1c08' },
    Z: { fill: '#9aacbf', rim: '#4a5c70', ink: '#121820' },
    Q: { fill: '#d4894a', rim: '#7a3e18', ink: '#1c1008' },
    R: { fill: '#bf91f3', rim: '#5a3d7a', ink: '#1a1024' },
  };

  const POOL = {
    N: [
      { label: '0', speak: 'zero' },
      { label: '1', speak: 'one' },
      { label: '2', speak: 'two' },
      { label: '3', speak: 'three' },
      { label: '4', speak: 'four' },
      { label: '5', speak: 'five' },
      { label: '6', speak: 'six' },
      { label: '7', speak: 'seven' },
      { label: '8', speak: 'eight' },
      { label: '9', speak: 'nine' },
      { label: '10', speak: 'ten' },
      { label: '12', speak: 'twelve' },
      { label: '15', speak: 'fifteen' },
    ],
    Z: [
      { label: '−1', speak: 'negative one' },
      { label: '−2', speak: 'negative two' },
      { label: '−3', speak: 'negative three' },
      { label: '−4', speak: 'negative four' },
      { label: '−5', speak: 'negative five' },
      { label: '−7', speak: 'negative seven' },
      { label: '−8', speak: 'negative eight' },
      { label: '−11', speak: 'negative eleven' },
      { label: '−13', speak: 'negative thirteen' },
    ],
    Q: [
      { label: '½', speak: 'one half' },
      { label: '⅓', speak: 'one third' },
      { label: '⅔', speak: 'two thirds' },
      { label: '¾', speak: 'three quarters' },
      { label: '⅕', speak: 'one fifth' },
      { label: '⅖', speak: 'two fifths' },
      { label: '3/2', speak: 'three halves' },
      { label: '5/2', speak: 'five halves' },
      { label: '7/3', speak: 'seven thirds' },
      { label: '−½', speak: 'negative one half' },
      { label: '−¾', speak: 'negative three quarters' },
      { label: '−2/5', speak: 'negative two fifths' },
      { label: '1/10', speak: 'one tenth' },
      { label: '22/7', speak: 'twenty-two sevenths' },
    ],
    R: [
      { label: '√2', speak: 'square root of two' },
      { label: '√3', speak: 'square root of three' },
      { label: '√5', speak: 'square root of five' },
      { label: '√7', speak: 'square root of seven' },
      { label: 'π', speak: 'pi' },
      { label: 'e', speak: 'e' },
      { label: '√2/2', speak: 'root two over two' },
      { label: '2π', speak: 'two pi' },
      { label: '1+√2', speak: 'one plus root two' },
      { label: '∛2', speak: 'cube root of two' },
    ],
  };

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  function chainFrom(kind) {
    return ORDER.slice(RANK[kind]).map(function (k) { return SYM[k]; }).join(' ⊂ ');
  }

  function allowedPockets(kind) {
    return ORDER.filter(function (p) { return RANK[p] >= RANK[kind]; });
  }

  function pocketOk(kind, pocket) {
    if (!pocket || RANK[pocket] == null || RANK[kind] == null) return false;
    return RANK[pocket] >= RANK[kind];
  }

  function explain(coin, pocket, caught) {
    const home = SYM[coin.kind];
    const chain = chainFrom(coin.kind);
    if (!caught) {
      return coin.label + ' fell past the bucket. ' + coin.label + ' ∈ ' + chain + '.';
    }
    if (pocketOk(coin.kind, pocket)) {
      if (coin.kind === 'N') {
        return coin.label + ' ∈ ℕ, so it also sits in ℤ, ℚ, and ℝ. Any pocket is legal.';
      }
      if (pocket === coin.kind) {
        return coin.label + ' ∈ ' + home + '. Tightest legal pocket.';
      }
      return coin.label + ' ∈ ' + chain + '. ' + SYM[pocket] + ' contains ' + home + ', so this pocket is legal.';
    }
    if (coin.kind === 'R') {
      return coin.label + ' is irrational — it lives in ℝ only, not in ' + SYM[pocket] + '.';
    }
    if (coin.kind === 'Q' && (pocket === 'N' || pocket === 'Z')) {
      return coin.label + ' is rational but not an integer, so it cannot sit in ' + SYM[pocket] + '. Use ℚ or ℝ.';
    }
    if (coin.kind === 'Z' && pocket === 'N') {
      return coin.label + ' is a negative integer. ℕ starts at 0 here, so use ℤ, ℚ, or ℝ.';
    }
    return coin.label + ' ∈ ' + chain + ', not ' + SYM[pocket] + '.';
  }

  function pickKind(rng, weights) {
    const w = weights || { N: 30, Z: 25, Q: 25, R: 20 };
    const total = w.N + w.Z + w.Q + w.R;
    let x = rng() * total;
    if ((x -= w.N) < 0) return 'N';
    if ((x -= w.Z) < 0) return 'Z';
    if ((x -= w.Q) < 0) return 'Q';
    return 'R';
  }

  function makeCoin(rng, weights) {
    const kind = pickKind(rng, weights);
    const spec = pick(rng, POOL[kind]);
    return {
      kind: kind,
      label: spec.label,
      speak: spec.speak,
      allowed: allowedPockets(kind),
    };
  }

  return {
    ORDER: ORDER,
    RANK: RANK,
    SYM: SYM,
    NAME: NAME,
    COLORS: COLORS,
    POOL: POOL,
    rngFrom: rngFrom,
    pocketOk: pocketOk,
    allowedPockets: allowedPockets,
    chainFrom: chainFrom,
    explain: explain,
    makeCoin: makeCoin,
  };
});
