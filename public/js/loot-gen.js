'use strict';
/**
 * Quest Spoils — n% of loot as a contract share.
 * Syllabus: 3.percentages
 *
 * Contracts: gold only. Vault: gold + divisible resources + whole items.
 * Each party member must hold value equal to (percent / 100) * total.
 */
(function (root, factory) {
  const LootGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = LootGen;
  else root.LootGen = LootGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const NAMES = ['Brak', 'Mira', 'Old Fen', 'Tam', 'Sister Rue', 'Goss', 'Pike', 'Nell', 'Wrenn', 'Jory'];
  const QUESTS = [
    'Mill rats', 'Escort the salt wagon', 'Lost sheep on the ridge', 'Goblin pickets',
    'The well is foul', 'Bandits on the ford', 'A chest in the peat', 'Wolves at the fold',
    'The miller’s lockbox', 'Clear the cellar',
  ];
  const PCTS = {
    2: [[50, 50], [60, 40], [75, 25], [70, 30]],
    3: [[50, 30, 20], [40, 40, 20], [50, 25, 25], [40, 35, 25]],
    4: [[40, 30, 20, 10], [25, 25, 25, 25], [40, 20, 20, 20], [50, 20, 20, 10]],
    5: [[20, 20, 20, 20, 20], [40, 20, 20, 10, 10], [30, 20, 20, 20, 10]],
  };
  const GOLD_POOL = [100, 200, 250, 400, 500, 800, 1000, 1200, 2000];
  const ITEMS = [
    { key: 'sword',   name: 'sword',   prices: [20, 25, 40, 50] },
    { key: 'helm',    name: 'helm',    prices: [15, 20, 30] },
    { key: 'ring',    name: 'ring',    prices: [10, 20, 25] },
    { key: 'lantern', name: 'lantern', prices: [10, 15] },
    { key: 'boots',   name: 'boots',   prices: [15, 20] },
    { key: 'amulet',  name: 'amulet',  prices: [25, 40, 50] },
  ];
  const RESOURCES = [
    { key: 'potion', name: 'potion', names: 'potions', units: [5, 10] },
    { key: 'arrow',  name: 'arrow bundle', names: 'arrow bundles', units: [5, 10] },
    { key: 'grain',  name: 'sack of grain', names: 'sacks of grain', units: [10, 20] },
    { key: 'cloth',  name: 'bolt of cloth', names: 'bolts of cloth', units: [5, 15] },
  ];
  const NICE = [1, 2, 3, 4, 5, 6, 8];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }
  function reduce(n, d) {
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function addFrac(a, b) {
    const D = (a.d / gcd(a.d, b.d)) * b.d;
    return reduce(a.n * (D / a.d) + b.n * (D / b.d), D);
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
  function fmtQty(n, d) {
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
  function tokenValue(t) {
    if (t.kind === 'gold') return t.amount;
    if (t.kind === 'item') return t.price;
    return (t.n / t.d) * t.unit;
  }
  function nearly(a, b) { return Math.abs(a - b) < 0.001; }

  function shuffleIn(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function makeParty(rng, size) {
    const pcts = pick(rng, PCTS[size]).slice();
    const names = shuffleIn(rng, NAMES);
    return pcts.map(function (pct, i) {
      return { name: i === 0 ? 'you' : names[i - 1], pct: pct, you: i === 0 };
    });
  }

  function goldFor(pcts, rng) {
    const ok = GOLD_POOL.filter(function (g) {
      return pcts.every(function (p) { return (g * p) % 100 === 0; });
    });
    return pick(rng, ok.length ? ok : [200]);
  }

  function makeContract(rng) {
    const size = 2 + Math.floor(rng() * 4);
    const party = makeParty(rng, size);
    const gold = goldFor(party.map(function (p) { return p.pct; }), rng);
    return {
      mode: 'gold',
      quest: pick(rng, QUESTS),
      party: party,
      gold: gold,
      total: gold,
      tokens: [{ kind: 'gold', amount: gold }],
    };
  }

  function packShare(share, rng, usedItems, usedRes, forceItem, forceRes) {
    const bits = [];
    let left = share;
    if ((forceItem || rng() < 0.8) && left >= 10) {
      const pool = ITEMS.filter(function (it) {
        return !usedItems.has(it.key) && it.prices.some(function (p) { return p <= left && p <= share; });
      });
      if (pool.length) {
        const it = pick(rng, pool);
        const prices = it.prices.filter(function (p) { return p <= left && p <= share; });
        const price = pick(rng, prices);
        bits.push({ kind: 'item', key: it.key, name: it.name, price: price });
        usedItems.add(it.key);
        left -= price;
      }
    }
    if ((forceRes || rng() < 0.75) && left >= 10) {
      const pool = RESOURCES.filter(function (r) { return !usedRes.has(r.key); });
      if (pool.length) {
        const r = pick(rng, pool);
        const unit = pick(rng, r.units);
        const maxN = Math.floor(left / unit);
        if (maxN >= 1) {
          const n = 1 + Math.floor(rng() * Math.min(6, maxN));
          bits.push({
            kind: 'res', key: r.key, name: r.name, names: r.names,
            n: n, d: 1, unit: unit,
          });
          usedRes.add(r.key);
          left -= n * unit;
        }
      }
    }
    if (left > 0) bits.push({ kind: 'gold', amount: left });
    return bits;
  }

  function mergeGold(tokens) {
    const gold = tokens.filter(function (t) { return t.kind === 'gold'; });
    const rest = tokens.filter(function (t) { return t.kind !== 'gold'; });
    if (!gold.length) return rest;
    const amount = gold.reduce(function (s, t) { return s + t.amount; }, 0);
    return [{ kind: 'gold', amount: amount }].concat(rest);
  }

  function makeVault(rng) {
    const size = 2 + Math.floor(rng() * 3);
    const party = makeParty(rng, size);
    const goldTotal = goldFor(party.map(function (p) { return p.pct; }), rng);
    const usedItems = new Set();
    const usedRes = new Set();
    let bits = [];
    party.forEach(function (p, i) {
      const share = (goldTotal * p.pct) / 100;
      bits = bits.concat(packShare(share, rng, usedItems, usedRes, i === 0, i === 1));
    });
    bits = mergeGold(bits);
    while (bits.length > 10) {
      const extra = bits.pop();
      const v = tokenValue(extra);
      const g = bits.find(function (t) { return t.kind === 'gold'; });
      if (g) g.amount += v;
      else bits.unshift({ kind: 'gold', amount: v });
      bits = mergeGold(bits);
    }
    const total = bits.reduce(function (s, t) { return s + tokenValue(t); }, 0);
    return {
      mode: 'vault',
      quest: pick(rng, QUESTS),
      party: party,
      gold: goldTotal,
      total: total,
      tokens: bits,
    };
  }

  function makeDeck(kind, seed) {
    const rng = rngFrom(seed || Date.now());
    const vault = kind === 'hard' || kind === true;
    const deck = [];
    for (let i = 0; i < 6; i++) deck.push(vault ? makeVault(rng) : makeContract(rng));
    return { deck: deck, seed: seed };
  }

  function crunchPoints(elapsedMs, ok) {
    if (!ok) return 0;
    const sec = elapsedMs / 1000;
    return 100 + Math.max(0, Math.round(400 * Math.max(0, 1 - sec / 25)));
  }

  function shareOf(pz, person) {
    return (pz.total * person.pct) / 100;
  }

  return {
    NAMES: NAMES,
    ITEMS: ITEMS,
    RESOURCES: RESOURCES,
    gcd: gcd,
    reduce: reduce,
    addFrac: addFrac,
    snapRatio: snapRatio,
    fmtQty: fmtQty,
    tokenValue: tokenValue,
    nearly: nearly,
    makeContract: makeContract,
    makeVault: makeVault,
    makeDeck: makeDeck,
    crunchPoints: crunchPoints,
    shareOf: shareOf,
    rngFrom: rngFrom,
  };
});
