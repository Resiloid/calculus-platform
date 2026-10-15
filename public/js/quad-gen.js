'use strict';
/**
 * Shared quadratics for Vieta's Pitfalls and Discrimmed Root Valley.
 */
(function (root, factory) {
  const QuadGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = QuadGen;
  else root.QuadGen = QuadGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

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

  function gcd2(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    if (!a) return b || 1;
    if (!b) return a;
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }

  function F(n, d) {
    if (d == null) d = 1;
    if (!d) throw new Error('zero den');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd2(n, d);
    return { n: n / g, d: d / g };
  }

  function isZero(f) { return f.n === 0; }
  function eqF(a, b) { return a.n === b.n && a.d === b.d; }
  function absF(f) { return F(Math.abs(f.n), f.d); }
  function negF(f) { return F(-f.n, f.d); }
  function addF(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function subF(a, b) { return addF(a, negF(b)); }
  function mulF(a, b) { return F(a.n * b.n, a.d * b.d); }
  function divF(a, b) { return F(a.n * b.d, a.d * b.n); }
  function vietaSum(q) { return divF(negF(q.b), q.a); }
  function vietaProd(q) { return divF(q.c, q.a); }

  function minus(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }

  function fmtF(f) {
    if (!f) return '?';
    if (f.d === 1) return minus(f.n);
    return minus(f.n) + '/' + f.d;
  }

  function keyF(f) { return f.n + '/' + f.d; }

  function fromRoots(a, r1, r2) {
    const af = typeof a === 'number' ? F(a, 1) : a;
    const sum = addF(r1, r2);
    const prod = mulF(r1, r2);
    const b = negF(mulF(af, sum));
    const c = mulF(af, prod);
    const D = subF(mulF(b, b), mulF(F(4, 1), mulF(af, c)));
    return { a: af, b: b, c: c, r1: r1, r2: r2, D: D, kind: eqF(r1, r2) ? 'double' : 'two' };
  }

  function noReal(a, b, c) {
    const af = F(a, 1), bf = F(b, 1), cf = F(c, 1);
    const D = subF(mulF(bf, bf), mulF(F(4, 1), mulF(af, cf)));
    return { a: af, b: bf, c: cf, r1: null, r2: null, D: D, kind: 'none' };
  }

  function termHtml(f, sym, first) {
    if (isZero(f)) return '';
    const neg = f.n < 0;
    const mag = absF(f);
    let core;
    if (!sym) core = fmtF(mag);
    else if (mag.n === 1 && mag.d === 1) core = sym;
    else core = fmtF(mag) + sym;
    if (first) return (neg ? '−' : '') + core;
    return (neg ? ' − ' : ' + ') + core;
  }

  function fmtEq(q) {
    const x2 = termHtml(q.a, 'x²', true);
    const x1 = termHtml(q.b, 'x', !x2);
    const x0 = termHtml(q.c, '', !(x2 || x1));
    const body = x2 + x1 + x0;
    return (body || '0') + ' = 0';
  }

  function uniqPush(arr, f) {
    if (!f) return;
    const k = keyF(f);
    if (arr.some(function (x) { return keyF(x) === k; })) return;
    arr.push(f);
  }

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function decoyFs(q, rng) {
    const out = [];
    uniqPush(out, negF(q.a));
    uniqPush(out, negF(q.b));
    uniqPush(out, negF(q.c));
    uniqPush(out, addF(q.a, q.b));
    uniqPush(out, F(1, 1));
    uniqPush(out, F(4, 1));
    uniqPush(out, F(0, 1));
    if (q.r1) uniqPush(out, addF(q.r1, q.r2));
    if (q.r1) uniqPush(out, mulF(q.r1, q.r2));
    return shuffle(rng, out);
  }

  function chip(role, f, id) {
    return { id: id, role: role, label: fmtF(f), key: keyF(f) };
  }

  function noneChip(id) {
    return { id: id, role: 'none', label: '∅', key: 'none' };
  }

  function formulaChips(q, copies, rng) {
    const chips = [];
    let n = 0;
    copies.forEach(function (c) {
      for (let i = 0; i < c.n; i++) chips.push(chip(c.role, q[c.role], c.role + (n++)));
    });
    const decoys = decoyFs(q, rng);
    for (let i = 0; i < 3 && i < decoys.length; i++) {
      const f = decoys[i];
      const clash = chips.some(function (ch) { return ch.key === keyF(f); });
      if (clash) continue;
      chips.push({ id: 'fake' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
    }
    return shuffle(rng, chips);
  }

  function vieta1Puzzle(rng, used) {
    const q = randTwo(rng, used, false);
    return {
      q: q,
      flavor: 'Seat a, b, and c from the sign into Vieta’s two writings.',
      chips: formulaChips(q, [{ role: 'a', n: 2 }, { role: 'b', n: 1 }, { role: 'c', n: 1 }], rng),
      slots: [
        { id: 'sum-b', need: 'b', key: keyF(q.b), lab: 'b' },
        { id: 'sum-a', need: 'a', key: keyF(q.a), lab: 'a' },
        { id: 'prod-c', need: 'c', key: keyF(q.c), lab: 'c' },
        { id: 'prod-a', need: 'a', key: keyF(q.a), lab: 'a' },
      ],
      mustDiscard: false,
      layout: 'vieta-1',
    };
  }

  function disc1Puzzle(rng, used) {
    const q = randTwo(rng, used, false);
    return {
      q: q,
      flavor: 'Seat a, b, and c into the discriminant and the root writing.',
      chips: formulaChips(q, [{ role: 'a', n: 2 }, { role: 'b', n: 2 }, { role: 'c', n: 1 }], rng),
      slots: [
        { id: 'd-b', need: 'b', key: keyF(q.b), lab: 'b' },
        { id: 'd-a', need: 'a', key: keyF(q.a), lab: 'a' },
        { id: 'd-c', need: 'c', key: keyF(q.c), lab: 'c' },
        { id: 'x-b', need: 'b', key: keyF(q.b), lab: 'b' },
        { id: 'x-a', need: 'a', key: keyF(q.a), lab: 'a' },
      ],
      mustDiscard: false,
      layout: 'disc-1',
    };
  }

  function usedKey(q) {
    return [q.a, q.b, q.c].map(keyF).join(';');
  }

  function remember(used, q) {
    used.push(usedKey(q));
    return q;
  }

  function randTwo(rng, used, allowFrac) {
    let guard = 0;
    while (guard++ < 24) {
      const a = F(pick(rng, [1, 1, 2, 3]), 1);
      const pool = allowFrac
        ? [F(-3, 1), F(-2, 1), F(-1, 1), F(1, 2), F(2, 3), F(1, 1), F(2, 1), F(3, 1), F(4, 1), F(5, 1)]
        : [F(-3, 1), F(-2, 1), F(-1, 1), F(1, 1), F(2, 1), F(3, 1), F(4, 1), F(5, 1)];
      const r1 = pick(rng, pool);
      const r2 = pick(rng, pool);
      const q = fromRoots(a, r1, r2);
      if (q.b.d !== 1 || q.c.d !== 1) continue;
      if (used.indexOf(usedKey(q)) >= 0) continue;
      return remember(used, q);
    }
    return remember(used, fromRoots(F(1, 1), F(2, 1), F(3, 1)));
  }

  function randDouble(rng, used) {
    const r = F(pick(rng, [-2, -1, 1, 2, 3, 4]), 1);
    const a = F(pick(rng, [1, 2]), 1);
    const q = fromRoots(a, r, r);
    if (used.indexOf(usedKey(q)) < 0) return remember(used, q);
    return remember(used, fromRoots(F(1, 1), F(2, 1), F(2, 1)));
  }

  function randNone(rng, used) {
    const samples = [
      noReal(1, 1, 1),
      noReal(1, 2, 3),
      noReal(2, 1, 2),
      noReal(1, 0, 1),
      noReal(3, 2, 2),
      noReal(1, -1, 2),
    ];
    const q = pick(rng, samples);
    if (q.D.n >= 0) return randNone(rng, used);
    if (used.indexOf(usedKey(q)) < 0) return remember(used, q);
    return remember(used, noReal(1, 1, 2));
  }

  function rootChips(q, rng) {
    const chips = [];
    if (q.kind === 'none') {
      chips.push(noneChip('none0'));
      decoyFs(q, rng).slice(0, 5).forEach(function (f, i) {
        chips.push({ id: 'fake' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
      });
      return shuffle(rng, chips);
    }
    chips.push(chip('root', q.r1, 'r1'));
    chips.push(chip('root', q.r2, 'r2'));
    const extras = [];
    uniqPush(extras, negF(q.r1));
    uniqPush(extras, negF(q.r2));
    uniqPush(extras, addF(q.r1, q.r2));
    uniqPush(extras, mulF(q.r1, q.r2));
    uniqPush(extras, F(0, 1));
    uniqPush(extras, q.a);
    uniqPush(extras, q.b);
    extras.forEach(function (f, i) {
      if (eqF(f, q.r1) || eqF(f, q.r2)) return;
      if (chips.length >= 6) return;
      chips.push({ id: 'fake' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
    });
    return shuffle(rng, chips);
  }

  function disc2Chips(q, rng) {
    const chips = [];
    chips.push(chip('D', q.D, 'D0'));
    if (q.kind === 'none') {
      chips.push(noneChip('none0'));
    } else {
      chips.push(chip('root', q.r1, 'r1'));
      chips.push(chip('root', q.r2, 'r2'));
    }
    const wrongD = [
      addF(mulF(q.b, q.b), mulF(F(4, 1), mulF(q.a, q.c))),
      subF(mulF(q.b, q.b), mulF(F(4, 1), addF(q.a, q.c))),
      negF(q.D),
      addF(q.a, addF(q.b, q.c)),
    ];
    wrongD.forEach(function (f, i) {
      if (eqF(f, q.D)) return;
      chips.push({ id: 'dwr' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
    });
    if (q.r1) {
      [negF(q.r1), addF(q.r1, q.r2), F(0, 1)].forEach(function (f, i) {
        if (eqF(f, q.r1) || eqF(f, q.r2) || eqF(f, q.D)) return;
        chips.push({ id: 'rf' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
      });
    } else {
      [F(1, 1), F(2, 1), F(-1, 1)].forEach(function (f, i) {
        chips.push({ id: 'rf' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
      });
    }
    const seen = {};
    const out = [];
    chips.forEach(function (ch) {
      if (seen[ch.key] && ch.role === 'fake') return;
      if (ch.role === 'fake') seen[ch.key] = 1;
      out.push(ch);
    });
    const trues = out.filter(function (c) { return c.role !== 'fake'; });
    const fakes = out.filter(function (c) { return c.role === 'fake'; });
    return shuffle(rng, trues.concat(fakes.slice(0, 5)));
  }

  function vieta2Puzzle(rng, used, forceKind) {
    const kind = forceKind || pick(rng, ['two', 'two', 'two', 'double', 'none']);
    const q = kind === 'none' ? randNone(rng, used) : kind === 'double' ? randDouble(rng, used) : randTwo(rng, used, true);
    return {
      q: q,
      flavor: q.kind === 'none'
        ? 'No real pair lives here. Discard every number. Seat ∅.'
        : 'Compute the two roots. Seat the true pair. Discard the rest.',
      chips: rootChips(q, rng),
      needNone: q.kind === 'none',
      roots: q.kind === 'none' ? [] : [keyF(q.r1), keyF(q.r2)],
      slots: q.kind === 'none'
        ? [{ id: 'pair', need: 'none', key: 'none', lab: '∅' }]
        : [
            { id: 'x1', need: 'root', key: keyF(q.r1), lab: 'x₁' },
            { id: 'x2', need: 'root', key: keyF(q.r2), lab: 'x₂' },
          ],
      mustDiscard: true,
      layout: 'vieta-2',
    };
  }

  function disc2Puzzle(rng, used, forceKind) {
    const kind = forceKind || pick(rng, ['two', 'two', 'double', 'none']);
    const q = kind === 'none' ? randNone(rng, used) : kind === 'double' ? randDouble(rng, used) : randTwo(rng, used, true);
    return {
      q: q,
      flavor: q.kind === 'none'
        ? 'Compute D. It is negative — no real x. Seat D and ∅. Discard the rest.'
        : 'Compute D, then x₁ and x₂. Discard values that cannot be roots.',
      chips: disc2Chips(q, rng),
      needNone: q.kind === 'none',
      D: keyF(q.D),
      roots: q.kind === 'none' ? [] : [keyF(q.r1), keyF(q.r2)],
      slots: q.kind === 'none'
        ? [
            { id: 'D', need: 'D', key: keyF(q.D), lab: 'D' },
            { id: 'pair', need: 'none', key: 'none', lab: '∅' },
          ]
        : [
            { id: 'D', need: 'D', key: keyF(q.D), lab: 'D' },
            { id: 'x1', need: 'root', key: keyF(q.r1), lab: 'x₁' },
            { id: 'x2', need: 'root', key: keyF(q.r2), lab: 'x₂' },
          ],
      mustDiscard: true,
      layout: 'disc-2',
    };
  }

  function summitBothFormulas(rng, used) {
    const q = randTwo(rng, used, false);
    return {
      q: q,
      flavor: 'Vieta and D share a, b, and c. Fill both writings from the same sign.',
      chips: formulaChips(q, [{ role: 'a', n: 3 }, { role: 'b', n: 2 }, { role: 'c', n: 2 }], rng),
      slots: [
        { id: 'sum-b', need: 'b', key: keyF(q.b), lab: 'b' },
        { id: 'sum-a', need: 'a', key: keyF(q.a), lab: 'a' },
        { id: 'prod-c', need: 'c', key: keyF(q.c), lab: 'c' },
        { id: 'prod-a', need: 'a', key: keyF(q.a), lab: 'a' },
        { id: 'd-b', need: 'b', key: keyF(q.b), lab: 'b' },
        { id: 'd-a', need: 'a', key: keyF(q.a), lab: 'a' },
        { id: 'd-c', need: 'c', key: keyF(q.c), lab: 'c' },
      ],
      mustDiscard: false,
      layout: 'both-formulas',
    };
  }

  function summitValueChips(q, extra, rng) {
    const chips = extra.slice();
    const decoys = decoyFs(q, rng);
    decoys.forEach(function (f, i) {
      if (chips.some(function (ch) { return ch.key === keyF(f); })) return;
      if (chips.length >= 8) return;
      chips.push({ id: 'fake' + i, role: 'fake', label: fmtF(f), key: keyF(f) });
    });
    return shuffle(rng, chips);
  }

  function summitVietaD(rng, used) {
    const q = randTwo(rng, used, false);
    const sum = vietaSum(q);
    const prod = vietaProd(q);
    const chips = summitValueChips(q, [
      chip('sum', sum, 'sum0'),
      chip('prod', prod, 'prod0'),
      chip('D', q.D, 'D0'),
    ], rng);
    return {
      q: q,
      flavor: 'Compute Vieta’s sum and product, and D. Seat the three true values. Discard the rest.',
      chips: chips,
      slots: [
        { id: 'sum', need: 'sum', key: keyF(sum), lab: 'sum' },
        { id: 'prod', need: 'prod', key: keyF(prod), lab: 'prod' },
        { id: 'D', need: 'D', key: keyF(q.D), lab: 'D' },
      ],
      mustDiscard: true,
      layout: 'vieta-d',
    };
  }

  function summitRootsD(rng, used) {
    const p = disc2Puzzle(rng, used, 'two');
    p.flavor = 'Discriminant first, then the roots. Vieta’s pair should match x₁ and x₂.';
    p.layout = 'roots-d';
    return p;
  }

  function summitNoneVieta(rng, used) {
    const q = randNone(rng, used);
    const sum = vietaSum(q);
    const prod = vietaProd(q);
    const chips = summitValueChips(q, [
      chip('D', q.D, 'D0'),
      noneChip('none0'),
      chip('sum', sum, 'sum0'),
      chip('prod', prod, 'prod0'),
    ], rng);
    return {
      q: q,
      flavor: 'D is negative — no real pair. Vieta’s sum and product still sit. Seat D, ∅, sum, and product. Discard the rest.',
      chips: chips,
      needNone: true,
      slots: [
        { id: 'D', need: 'D', key: keyF(q.D), lab: 'D' },
        { id: 'pair', need: 'none', key: 'none', lab: '∅' },
        { id: 'sum', need: 'sum', key: keyF(sum), lab: 'sum' },
        { id: 'prod', need: 'prod', key: keyF(prod), lab: 'prod' },
      ],
      mustDiscard: true,
      layout: 'none-vieta',
    };
  }

  function summitPuzzle(rng, used, layout) {
    if (layout === 'both-formulas') return summitBothFormulas(rng, used);
    if (layout === 'vieta-d') return summitVietaD(rng, used);
    if (layout === 'none-vieta') return summitNoneVieta(rng, used);
    return summitRootsD(rng, used);
  }

  const V1_FLAVOR = [
    'a, b, and c from the sign drop into Vieta’s sum.',
    'The product wants c over a. The sum wants −b over a.',
    'Same a in both writings. Do not seat a decoy.',
    'Read the sign as ax² + bx + c = 0, then fill the pits.',
    'If b is already negative, the writing still wants that b.',
    'Both pits must be true before the fog thins.',
  ];

  function makeDeck(kind, seed) {
    const rng = rngFrom(seed || 1);
    const used = [];
    if (kind === 'vieta-1') {
      return V1_FLAVOR.map(function (flavor) {
        const p = vieta1Puzzle(rng, used);
        p.flavor = flavor;
        return p;
      });
    }
    if (kind === 'disc-1') {
      const flavors = [
        'a, b, and c from the sign drop into D and the root writing.',
        'D wants b² − 4ac. The root writing wants the same a and b again.',
        'Read ax² + bx + c = 0. Seat those three into both lines.',
        'The minus in −b is already written. Seat b itself.',
        'Two copies of a, two of b, one of c. Decoys stay in the tray.',
        'When every pit is true, the fog thins.',
      ];
      return flavors.map(function (flavor) {
        const p = disc1Puzzle(rng, used);
        p.flavor = flavor;
        return p;
      });
    }
    if (kind === 'vieta-2') {
      return ['two', 'two', 'two', 'double', 'none', 'two'].map(function (k) {
        return vieta2Puzzle(rng, used, k);
      });
    }
    if (kind === 'disc-2') {
      return ['two', 'two', 'double', 'none', 'two', 'two'].map(function (k) {
        return disc2Puzzle(rng, used, k);
      });
    }
    if (kind === 'summit') {
      return ['both-formulas', 'vieta-d', 'roots-d', 'none-vieta'].map(function (layout) {
        return summitPuzzle(rng, used, layout);
      });
    }
    return [];
  }

  const SUMMIT_LAYOUTS = ['both-formulas', 'vieta-d', 'roots-d', 'none-vieta'];

  function nextEndless(kind, rng, nSolved, used) {
    if (kind === 'vieta-1') return vieta1Puzzle(rng, used);
    if (kind === 'disc-1') return disc1Puzzle(rng, used);
    if (kind === 'summit') return summitPuzzle(rng, used, SUMMIT_LAYOUTS[nSolved % SUMMIT_LAYOUTS.length]);
    const force = nSolved % 5 === 4 ? 'none' : (nSolved % 7 === 3 ? 'double' : 'two');
    if (kind === 'vieta-2') return vieta2Puzzle(rng, used, force);
    return disc2Puzzle(rng, used, force);
  }

  return {
    rngFrom: rngFrom,
    F: F,
    fmtF: fmtF,
    fmtEq: fmtEq,
    keyF: keyF,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
    fromRoots: fromRoots,
  };
});
