'use strict';
/**
 * Property Dispute — set operations on a market plot.
 * Syllabus: 2.union, 2.inter, 2.diff, 2.compl, 2.cart, 2.power, 2.venn, 2.ident
 *
 * Each puzzle is a square of goods plus a ledger of coloured claims.
 * Tokens are clustered so every claim can be drawn as one circle
 * without scooping extra goods.
 */
(function (root, factory) {
  const DisputeGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = DisputeGen;
  else root.DisputeGen = DisputeGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const MAP = 420;
  const MARGIN = 48;
  const PAD = 28;
  const SLOP = 10;
  const MIN_D = 72;
  const EMPTY_C = { x: 56, y: 56, r: 28 };
  const COLORS = ['#e3b341', '#58a6ff', '#3fb950', '#bf91f3', '#f85149', '#d4894a'];
  const GOODS = [
    { key: 'ore',    name: 'ore' },
    { key: 'cow',    name: 'cow' },
    { key: 'lumber', name: 'lumber' },
    { key: 'grain',  name: 'grain' },
    { key: 'wool',   name: 'wool' },
    { key: 'salt',   name: 'salt' },
    { key: 'hide',   name: 'hide' },
    { key: 'fish',   name: 'fish' },
  ];
  const OWNERS = ['the Guild', 'the Herd', 'the Mill', 'the Crown', 'the Dock', 'the Smith'];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function uniq(arr) {
    const seen = {};
    const out = [];
    arr.forEach(function (x) {
      if (seen[x]) return;
      seen[x] = true;
      out.push(x);
    });
    return out;
  }
  function has(arr, x) { return arr.indexOf(x) !== -1; }
  function inter(a, b) { return a.filter(function (x) { return has(b, x); }); }
  function union(a, b) { return uniq(a.concat(b)); }
  function diff(a, b) { return a.filter(function (x) { return !has(b, x); }); }
  function subsetEq(a, b) { return a.every(function (x) { return has(b, x); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function enclosingCircle(pts, pad) {
    if (!pts.length) return { x: EMPTY_C.x, y: EMPTY_C.y, r: EMPTY_C.r };
    let sx = 0, sy = 0;
    pts.forEach(function (p) { sx += p.x; sy += p.y; });
    const cx = sx / pts.length;
    const cy = sy / pts.length;
    let r = 0;
    pts.forEach(function (p) { r = Math.max(r, Math.hypot(p.x - cx, p.y - cy)); });
    return { x: cx, y: cy, r: Math.max(r + (pad == null ? PAD : pad), 36) };
  }

  function claimFits(items, targetIds) {
    const hits = items.filter(function (it) { return has(targetIds, it.id); });
    const miss = items.filter(function (it) { return !has(targetIds, it.id); });
    const circ = enclosingCircle(hits, PAD);
    return miss.every(function (it) {
      return Math.hypot(it.x - circ.x, it.y - circ.y) > circ.r + SLOP;
    });
  }

  function clusterPts(n, cx, cy, minD) {
    const pts = [];
    if (n <= 0) return pts;
    minD = minD == null ? MIN_D : minD;
    const maxX = MAP - 70;
    const maxY = MAP - 90;
    if (n === 1) {
      return [{ x: clamp(cx, MARGIN, maxX), y: clamp(cy, MARGIN, maxY) }];
    }
    const rad = n === 2 ? minD / 2 : minD / (2 * Math.sin(Math.PI / n));
    const start = -Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = start + (i * 2 * Math.PI) / n;
      pts.push({
        x: clamp(cx + Math.cos(a) * rad, MARGIN, maxX),
        y: clamp(cy + Math.sin(a) * rad, MARGIN, maxY),
      });
    }
    return pts;
  }

  function placeGroups(groups) {
    const items = [];
    groups.forEach(function (g) {
      const pts = clusterPts(g.gs.length, g.cx, g.cy);
      g.gs.forEach(function (good, k) {
        items.push(g.make(good, pts[k]));
      });
    });
    return items;
  }

  function atomItem(g, pos) {
    return {
      id: g.key,
      kind: 'atom',
      good: g.key,
      name: g.name,
      x: pos.x,
      y: pos.y,
    };
  }

  function pairItem(a, b, pos) {
    return {
      id: a.key + '×' + b.key,
      kind: 'pair',
      name: '(' + a.name + ', ' + b.name + ')',
      left: a.key,
      right: b.key,
      x: pos.x,
      y: pos.y,
    };
  }

  function packItem(members, goodsByKey, pos) {
    const keys = members.slice().sort();
    const names = keys.map(function (k) { return goodsByKey[k].name; });
    return {
      id: 'P:' + keys.join(','),
      kind: 'pack',
      name: keys.length ? '{' + names.join(', ') + '}' : '∅',
      members: keys,
      x: pos.x,
      y: pos.y,
    };
  }

  function subsetsOf(arr) {
    const out = [[]];
    arr.forEach(function (el) {
      const more = out.map(function (s) { return s.concat([el]); });
      out.push.apply(out, more);
    });
    return out;
  }

  function makeVennWorld(rng) {
    const goods = shuffle(rng, GOODS).slice(0, 6);
    const nA = 1 + (rng() < 0.55 ? 1 : 0);
    const nB = 1 + (rng() < 0.55 ? 1 : 0);
    let i = 0;
    const interG = goods.slice(i, i += 1);
    const aOnlyG = goods.slice(i, i += nA);
    const bOnlyG = goods.slice(i, i += nB);
    const neitherG = goods.slice(i);
    const owners = shuffle(rng, OWNERS);
    const items = placeGroups([
      { gs: aOnlyG,   cx: 100, cy: 280, make: atomItem },
      { gs: interG,   cx: 210, cy: 280, make: atomItem },
      { gs: bOnlyG,   cx: 320, cy: 280, make: atomItem },
      { gs: neitherG, cx: 210, cy: 78,  make: atomItem },
    ]);
    const A = {
      letter: 'A',
      owner: owners[0],
      ids: interG.concat(aOnlyG).map(function (g) { return g.key; }),
    };
    const B = {
      letter: 'B',
      owner: owners[1],
      ids: interG.concat(bOnlyG).map(function (g) { return g.key; }),
    };
    return {
      kind: 'venn',
      items: items,
      named: [A, B],
      U: items.map(function (it) { return it.id; }),
    };
  }

  function makeComplWorld(rng) {
    const goods = shuffle(rng, GOODS).slice(0, 6);
    const nA = 2 + (rng() < 0.5 ? 1 : 0);
    const aG = goods.slice(0, nA);
    const notG = goods.slice(nA);
    const owners = shuffle(rng, OWNERS);
    const items = placeGroups([
      { gs: aG,   cx: 120, cy: 220, make: atomItem },
      { gs: notG, cx: 310, cy: 220, make: atomItem },
    ]);
    const A = { letter: 'A', owner: owners[0], ids: aG.map(function (g) { return g.key; }) };
    return {
      kind: 'compl',
      items: items,
      named: [A],
      U: items.map(function (it) { return it.id; }),
    };
  }

  function makePairWorld(rng) {
    const goods = shuffle(rng, GOODS).slice(0, 4);
    const A = goods.slice(0, 2);
    const B = goods.slice(2, 4);
    const truePairs = [];
    A.forEach(function (a) {
      B.forEach(function (b) { truePairs.push([a, b]); });
    });
    const extra = [[goods[0], goods[1]], [goods[2], goods[3]]];
    const owners = shuffle(rng, OWNERS);
    const trueItems = [];
    clusterPts(truePairs.length, 140, 215, 118).forEach(function (pos, i) {
      trueItems.push(pairItem(truePairs[i][0], truePairs[i][1], pos));
    });
    const extraItems = [];
    clusterPts(extra.length, 335, 215, 118).forEach(function (pos, i) {
      extraItems.push(pairItem(extra[i][0], extra[i][1], pos));
    });
    const items = trueItems.concat(extraItems);
    return {
      kind: 'pairs',
      items: items,
      named: [
        { letter: 'A', owner: owners[0], ids: A.map(function (g) { return g.key; }), atom: true },
        { letter: 'B', owner: owners[1], ids: B.map(function (g) { return g.key; }), atom: true },
      ],
      truePairIds: truePairs.map(function (pr) { return pr[0].key + '×' + pr[1].key; }),
      extraIds: extraItems.map(function (it) { return it.id; }),
      U: items.map(function (it) { return it.id; }),
    };
  }

  function makePackWorld(rng) {
    const goods = shuffle(rng, GOODS).slice(0, 4);
    const goodsByKey = {};
    GOODS.forEach(function (g) { goodsByKey[g.key] = g; });
    const A = goods.slice(0, 2);
    const aKeys = A.map(function (g) { return g.key; });
    const power = subsetsOf(aKeys);
    const extra = [[goods[2].key], [goods[2].key, goods[3].key]];
    const owners = shuffle(rng, OWNERS);
    const powerItems = [];
    clusterPts(power.length, 140, 215, 118).forEach(function (pos, i) {
      powerItems.push(packItem(power[i], goodsByKey, pos));
    });
    const extraItems = [];
    clusterPts(extra.length, 335, 215, 118).forEach(function (pos, i) {
      extraItems.push(packItem(extra[i], goodsByKey, pos));
    });
    const items = powerItems.concat(extraItems);
    return {
      kind: 'packs',
      items: items,
      named: [{ letter: 'A', owner: owners[0], ids: aKeys, atom: true }],
      powerIds: powerItems.map(function (it) { return it.id; }),
      extraIds: extraItems.map(function (it) { return it.id; }),
      U: items.map(function (it) { return it.id; }),
    };
  }

  function claim(color, text, target, op, explain) {
    return { color: color, text: text, target: target.slice().sort(), op: op, explain: explain };
  }

  function takeClaims(rng, makers, n, items) {
    const shuffled = shuffle(rng, makers);
    const out = [];
    const seen = {};
    for (let i = 0; i < shuffled.length && out.length < n; i++) {
      const c = shuffled[i]();
      if (!c || !c.target) continue;
      const k = c.op + ':' + c.target.join(',');
      if (seen[k]) continue;
      if (!claimFits(items, c.target)) continue;
      seen[k] = true;
      out.push(c);
    }
    return out;
  }

  function vennClaims(rng, world, n) {
    const A = world.named[0];
    const B = world.named[1];
    const U = world.U;
    const makers = [
      function () {
        return claim(null, 'A ∪ B  — every good in ' + A.owner + ' or ' + B.owner,
          union(A.ids, B.ids), 'union', 'Union keeps anything that appears in either crate.');
      },
      function () {
        const t = inter(A.ids, B.ids);
        if (!t.length) return null;
        return claim(null, 'A ∩ B  — goods sitting in both ' + A.owner + ' and ' + B.owner,
          t, 'inter', 'Intersection keeps only what sits in both crates.');
      },
      function () {
        const t = diff(A.ids, B.ids);
        if (!t.length) return null;
        return claim(null, 'A ∖ B  — ' + A.owner + ' after ' + B.owner + ' takes its share',
          t, 'diff', 'Difference A ∖ B is what remains in A once B has taken its share.');
      },
      function () {
        const t = inter(A.ids, B.ids);
        if (!t.length) return null;
        return claim(null, 'Venn overlap  — A ∩ B',
          t, 'venn', 'The overlapping region of two awnings is the intersection.');
      },
      function () {
        const t = diff(A.ids, B.ids);
        if (!t.length) return null;
        return claim(null, 'Venn only-A  — A ∖ B',
          t, 'venn', 'The part of A’s awning that does not overlap B is A ∖ B.');
      },
      function () {
        return claim(null, 'A ∪ B  and  B ∪ A  name the same holding',
          union(A.ids, B.ids), 'ident', 'Union is commutative: A ∪ B = B ∪ A.');
      },
      function () {
        const t = inter(A.ids, B.ids);
        if (!t.length) return null;
        return claim(null, 'A ∩ B  and  B ∩ A  name the same holding',
          t, 'ident', 'Intersection is commutative: A ∩ B = B ∩ A.');
      },
      function () {
        const t = diff(A.ids, B.ids);
        if (!t.length) return null;
        return claim(null, 'A ∖ B  and  A ∩ Bᶜ  name the same holding',
          t, 'ident', 'A ∖ B is the same packing as A ∩ Bᶜ.');
      },
      function () {
        const t = U.filter(function (x) { return !has(A.ids, x) && !has(B.ids, x); });
        if (!t.length) return null;
        return claim(null, '(A ∪ B)ᶜ  and  Aᶜ ∩ Bᶜ  name the same holding',
          t, 'ident', 'De Morgan: the complement of a union is the intersection of complements.');
      },
      function () {
        return claim(null, 'A  — circle ' + A.owner + '’s goods',
          A.ids, 'union', 'A is the crate as written.');
      },
      function () {
        return claim(null, 'B  — circle ' + B.owner + '’s goods',
          B.ids, 'union', 'B is the crate as written.');
      },
    ];
    return takeClaims(rng, makers, n, world.items);
  }

  function complClaims(rng, world, n) {
    const A = world.named[0];
    const U = world.U;
    const makers = [
      function () {
        const t = diff(U, A.ids);
        if (!t.length) return null;
        return claim(null, 'Aᶜ  — the square minus ' + A.owner,
          t, 'compl', 'Complement is everything in the day’s universe (this square) that is not in A.');
      },
      function () {
        return claim(null, 'A  — circle ' + A.owner + '’s goods',
          A.ids, 'union', 'A is the crate as written.');
      },
    ];
    return takeClaims(rng, makers, n, world.items);
  }

  function pairClaims(rng, world, n) {
    const A = world.named[0];
    const B = world.named[1];
    const makers = [
      function () {
        return claim(null, 'A × B  — every ordered pair (good of ' + A.owner + ', good of ' + B.owner + ')',
          world.truePairIds, 'cart', 'Cartesian product A × B is every ordered pairing, left then right.');
      },
      function () {
        if (!world.extraIds || !world.extraIds.length) return null;
        return claim(null, 'Pairings that are not in A × B',
          world.extraIds, 'cart', 'Only (a, b) with a from A and b from B sit in the product.');
      },
    ];
    return takeClaims(rng, makers, n, world.items);
  }

  function packClaims(rng, world, n) {
    const A = world.named[0];
    const makers = [
      function () {
        return claim(null, '𝒫(A)  — every packing of ' + A.owner + '’s crate, including empty',
          world.powerIds, 'power', 'The power set is the set of all subsets, including ∅ and A itself.');
      },
      function () {
        const empty = world.items.filter(function (it) { return it.kind === 'pack' && it.members.length === 0; }).map(function (it) { return it.id; });
        if (!empty.length) return null;
        return claim(null, 'The empty packing ∅ is in 𝒫(A)',
          empty, 'power', '∅ is always a subset, so it always sits in the power set.');
      },
    ];
    return takeClaims(rng, makers, n, world.items);
  }

  function paintClaims(claims) {
    return claims.map(function (c, i) {
      return Object.assign({}, c, { color: COLORS[i % COLORS.length], id: 'c' + i });
    });
  }

  function buildKind(rng, kind, n) {
    if (kind === 'pairs') {
      const world = makePairWorld(rng);
      return { world: world, claims: pairClaims(rng, world, n) };
    }
    if (kind === 'packs') {
      const world = makePackWorld(rng);
      return { world: world, claims: packClaims(rng, world, n) };
    }
    if (kind === 'compl') {
      const world = makeComplWorld(rng);
      return { world: world, claims: complClaims(rng, world, n) };
    }
    const world = makeVennWorld(rng);
    return { world: world, claims: vennClaims(rng, world, n) };
  }

  function makePuzzle(rng, hard, forceKind) {
    const n = hard ? (3 + Math.floor(rng() * 4)) : (1 + Math.floor(rng() * 2));
    const kind = forceKind || (hard ? 'venn' : 'venn');
    let built = buildKind(rng, kind, n);
    let guard = 0;
    while (built.claims.length < (hard ? 3 : 1) && guard < 12) {
      guard += 1;
      built = buildKind(rng, kind, n);
    }
    if (!built.claims.length) {
      const A = built.world.named[0];
      built.claims = [claim(null, 'A  — circle ' + A.owner + '’s goods', A.ids, 'union', 'A is the crate as written.')];
    }
    if (hard && built.claims.length > 6) built.claims = built.claims.slice(0, 6);
    if (!hard && built.claims.length > 2) built.claims = built.claims.slice(0, n);
    return {
      kind: built.world.kind,
      items: built.world.items,
      named: built.world.named,
      claims: paintClaims(built.claims),
      map: MAP,
    };
  }

  function makeDeck(hard, seed) {
    const rng = rngFrom(seed || Date.now());
    const deck = [];
    if (hard) {
      for (let i = 0; i < 6; i++) deck.push(makePuzzle(rng, true, 'venn'));
    } else {
      const kinds = shuffle(rng, ['pairs', 'packs', 'compl', 'venn', 'venn', 'venn']);
      kinds.forEach(function (k) { deck.push(makePuzzle(rng, false, k)); });
    }
    return { deck: deck, seed: seed };
  }

  return {
    MAP: MAP,
    GOODS: GOODS,
    makePuzzle: makePuzzle,
    makeDeck: makeDeck,
    rngFrom: rngFrom,
    claimFits: claimFits,
    enclosingCircle: enclosingCircle,
  };
});
