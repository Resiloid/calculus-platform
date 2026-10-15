'use strict';
/**
 * Twin Seals — two-variable linear systems with integer solutions.
 */
(function (root, factory) {
  const SysGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = SysGen;
  else root.SysGen = SysGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const FLAVOR = [
    'Two doors. One pair opens both.',
    'Each tablet is a seal. Seat the pair that satisfies both writings.',
    'A key is a pair (x, y). Both crypt-doors must take it.',
    'One equation is not enough — the pair must hold on both faces.',
    'Twin seals. The same (x, y) for both tablets.',
  ];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function iri(rng, a, b) {
    return a + Math.floor(rng() * (b - a + 1));
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function uminus(n) {
    return String(n).replace('-', '−');
  }

  function addVar(parts, coeff, name) {
    if (!coeff) return;
    const abs = Math.abs(coeff);
    const body = abs === 1 ? name : abs + name;
    if (!parts.length) parts.push(coeff < 0 ? '−' + body : body);
    else parts.push((coeff < 0 ? ' − ' : ' + ') + body);
  }

  function fmtEq(a, b, c) {
    const parts = [];
    addVar(parts, a, 'x');
    addVar(parts, b, 'y');
    if (!parts.length) parts.push('0');
    return parts.join('') + ' = ' + uminus(c);
  }

  function fmtPair(p) {
    return '(' + uminus(p.x) + ', ' + uminus(p.y) + ')';
  }

  function det(a, b, d, e) {
    return a * e - b * d;
  }

  function holds(a, b, c, x, y) {
    return a * x + b * y === c;
  }

  function makeSystem(rng, hard) {
    const xs = hard ? [-7, 7] : [-4, 5];
    const cs = hard ? [-6, 6] : [-3, 4];
    let x, y, a, b, d, e, tries = 0;
    do {
      x = iri(rng, xs[0], xs[1]);
      y = iri(rng, xs[0], xs[1]);
      a = iri(rng, cs[0], cs[1]);
      b = iri(rng, cs[0], cs[1]);
      d = iri(rng, cs[0], cs[1]);
      e = iri(rng, cs[0], cs[1]);
      if (!a && !b) a = hard ? 2 : 1;
      if (!d && !e) e = hard ? 2 : 1;
      tries += 1;
    } while (tries < 80 && det(a, b, d, e) === 0);
    if (det(a, b, d, e) === 0) {
      a = 1; b = 0; d = 0; e = 1;
      x = iri(rng, xs[0], xs[1]);
      y = iri(rng, xs[0], xs[1]);
    }
    return { a: a, b: b, c: a * x + b * y, d: d, e: e, f: d * x + e * y, x: x, y: y };
  }

  function addPair(seen, out, x, y, sys) {
    const k = x + ',' + y;
    if (seen[k]) return false;
    if (x === sys.x && y === sys.y) return false;
    seen[k] = 1;
    out.push({ x: x, y: y });
    return true;
  }

  function decoys(rng, sys, n) {
    const seen = {};
    seen[sys.x + ',' + sys.y] = 1;
    const out = [];
    let t;
    for (t = 0; t < 40 && out.length < n; t++) {
      const px = sys.x + iri(rng, -4, 4);
      if (sys.b) {
        const num = sys.c - sys.a * px;
        if (num % sys.b === 0) {
          const py = num / sys.b;
          if (!holds(sys.d, sys.e, sys.f, px, py)) addPair(seen, out, px, py, sys);
        }
      }
    }
    for (t = 0; t < 40 && out.length < n; t++) {
      const py = sys.y + iri(rng, -4, 4);
      if (sys.e) {
        const num = sys.f - sys.d * py;
        if (num % sys.e === 0) {
          const px = num / sys.e;
          if (!holds(sys.a, sys.b, sys.c, px, py)) addPair(seen, out, px, py, sys);
        }
      }
    }
    const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [2, 0], [0, 2], [-2, 1], [1, -2]];
    nbs.forEach(function (d) { addPair(seen, out, sys.x + d[0], sys.y + d[1], sys); });
    while (out.length < n) {
      addPair(seen, out, iri(rng, -8, 8), iri(rng, -8, 8), sys);
    }
    return out.slice(0, n);
  }

  function puzzleFrom(sys, rng) {
    const choices = shuffle(rng, [{ x: sys.x, y: sys.y }].concat(decoys(rng, sys, 5)));
    return {
      a: sys.a, b: sys.b, c: sys.c, d: sys.d, e: sys.e, f: sys.f,
      x: sys.x, y: sys.y,
      eq1: fmtEq(sys.a, sys.b, sys.c),
      eq2: fmtEq(sys.d, sys.e, sys.f),
      choices: choices,
      flavor: pick(rng, FLAVOR),
    };
  }

  function makeDeck(kind, seed) {
    const rng = rngFrom(seed);
    const hard = kind === 'hard';
    const deck = [];
    const used = {};
    let guard = 0;
    while (deck.length < 6 && guard < 80) {
      guard += 1;
      const sys = makeSystem(rng, hard);
      const k = sys.x + ',' + sys.y;
      if (used[k]) continue;
      used[k] = 1;
      deck.push(puzzleFrom(sys, rng));
    }
    return deck;
  }

  function nextEndless(rng, _score, usedKeys) {
    let sys;
    let guard = 0;
    do {
      sys = makeSystem(rng, rng() < 0.35);
      guard += 1;
    } while (guard < 40 && usedKeys.indexOf(sys.x + ',' + sys.y) >= 0);
    usedKeys.push(sys.x + ',' + sys.y);
    return puzzleFrom(sys, rng);
  }

  const GRID_LO = -4;
  const GRID_HI = 4;

  function visFor(index, kind) {
    if (kind === 'hard') return { lines: 0, mark: false, which: 0 };
    const i = index % 6;
    if (i === 0) return { lines: 2, mark: false, which: 0 };
    if (i === 1 || i === 2) return { lines: 2, mark: true, which: 0 };
    if (i === 3 || i === 4) return { lines: 1, mark: false, which: i === 4 ? 1 : 0 };
    return { lines: 0, mark: false, which: 0 };
  }

  function makeSimple(rng) {
    let sys;
    let guard = 0;
    do {
      const mode = iri(rng, 0, 2);
      let x = iri(rng, GRID_LO, GRID_HI);
      let y = iri(rng, GRID_LO, GRID_HI);
      let a, b, d, e;
      if (mode === 0) {
        a = 1; b = 1;
        d = 1; e = -1;
      } else if (mode === 1) {
        a = 1; b = iri(rng, 0, 1) ? 1 : -1;
        d = iri(rng, -2, 2) || 2;
        e = iri(rng, -1, 1) || 1;
      } else {
        a = iri(rng, -2, 2) || 1;
        b = iri(rng, -2, 2) || 1;
        d = iri(rng, -2, 2) || 1;
        e = iri(rng, -2, 2) || 1;
      }
      if (det(a, b, d, e) === 0) {
        a = 1; b = 1; d = 1; e = -1;
      }
      sys = { a: a, b: b, c: a * x + b * y, d: d, e: e, f: d * x + e * y, x: x, y: y };
      guard += 1;
    } while (guard < 40 && (sys.x === GRID_LO && sys.y === GRID_LO));
    return sys;
  }

  function startAway(sys, rng) {
    const corners = [
      { x: GRID_LO, y: GRID_LO }, { x: GRID_HI, y: GRID_LO },
      { x: GRID_LO, y: GRID_HI }, { x: GRID_HI, y: GRID_HI },
    ];
    let best = corners[0];
    let bestD = -1;
    corners.forEach(function (p) {
      const d = Math.abs(p.x - sys.x) + Math.abs(p.y - sys.y);
      if (d > bestD) { bestD = d; best = p; }
    });
    if (bestD < 3) {
      best = { x: sys.x > 0 ? GRID_LO : GRID_HI, y: sys.y > 0 ? GRID_LO : GRID_HI };
    }
    if (rng && rng() < 0.0001) return best;
    return best;
  }

  function cavePuzzle(sys, vis, rng) {
    const start = startAway(sys, rng);
    return {
      a: sys.a, b: sys.b, c: sys.c, d: sys.d, e: sys.e, f: sys.f,
      x: sys.x, y: sys.y,
      eq1: fmtEq(sys.a, sys.b, sys.c),
      eq2: fmtEq(sys.d, sys.e, sys.f),
      vis: vis,
      startX: start.x,
      startY: start.y,
    };
  }

  function makeCaveDeck(kind, seed) {
    const rng = rngFrom(seed);
    const deck = [];
    const used = {};
    let guard = 0;
    while (deck.length < 6 && guard < 80) {
      guard += 1;
      const sys = makeSimple(rng);
      const k = sys.x + ',' + sys.y;
      if (used[k]) continue;
      used[k] = 1;
      deck.push(cavePuzzle(sys, visFor(deck.length, kind), rng));
    }
    return deck;
  }

  function nextCave(rng, n, usedKeys, kind) {
    let sys;
    let guard = 0;
    do {
      sys = makeSimple(rng);
      guard += 1;
    } while (guard < 40 && usedKeys.indexOf(sys.x + ',' + sys.y) >= 0);
    usedKeys.push(sys.x + ',' + sys.y);
    return cavePuzzle(sys, visFor(n, kind || 'endless'), rng);
  }

  function linePts(a, b, c, lo, hi) {
    if (b !== 0) {
      return [
        { x: lo, y: (c - a * lo) / b },
        { x: hi, y: (c - a * hi) / b },
      ];
    }
    if (a !== 0) {
      const x = c / a;
      return [{ x: x, y: lo }, { x: x, y: hi }];
    }
    return [];
  }

  function fmtTerm(coeff, name, first) {
    if (!coeff) return '';
    const abs = Math.abs(coeff);
    const body = !name ? uminus(abs) : (abs === 1 ? name : abs + name);
    if (first) return coeff < 0 ? '−' + body : body;
    return (coeff < 0 ? ' − ' : ' + ') + body;
  }

  function rearrange(a, b, c, v) {
    const lead = v === 'x' ? a : b;
    const other = v === 'x' ? b : a;
    const otherName = v === 'x' ? 'y' : 'x';
    if (!lead) return null;
    const num = (fmtTerm(-other, otherName, true) + fmtTerm(c, '', !other)) || '0';
    if (lead === 1) return v + ' = ' + num;
    if (lead === -1) return v + ' = −(' + num + ')';
    return v + ' = (' + num + ') / ' + uminus(lead);
  }

  function onGrid(x, y) {
    return x >= GRID_LO && x <= GRID_HI && y >= GRID_LO && y <= GRID_HI;
  }

  function substHint(a, b, c, d, e, f, v, which) {
    const src = which === 2 ? { a: d, b: e, c: f } : { a: a, b: b, c: c };
    const dst = which === 2 ? { a: a, b: b, c: c } : { a: d, b: e, c: f };
    const rear = rearrange(src.a, src.b, src.c, v);
    if (!rear) return null;
    const other = fmtEq(dst.a, dst.b, dst.c);
    return 'You have ' + rear + '. Seat that into ' + other + ' in place of ' + v + '. Then one unknown is left.';
  }

  function plugEq(sa, sb, sc, da, db, dc, v) {
    const lead = v === 'x' ? sa : sb;
    const other = v === 'x' ? sb : sa;
    if (!lead) return null;
    const dstLead = v === 'x' ? da : db;
    const dstOther = v === 'x' ? db : da;
    const coeffW = dstOther * lead - dstLead * other;
    const rhs = dc * lead - dstLead * sc;
    if (!coeffW && !rhs) return '0 = 0';
    if (!coeffW) return '0 = ' + uminus(rhs);
    if (v === 'x') return fmtEq(0, coeffW, rhs);
    return fmtEq(coeffW, 0, rhs);
  }

  function signed(rng, lo, hi) {
    const n = iri(rng, lo, hi);
    return rng() < 0.5 ? -n : n;
  }

  function makeSub(rng, hard) {
    let sys, guard = 0;
    do {
      const x = iri(rng, GRID_LO, GRID_HI);
      const y = iri(rng, GRID_LO, GRID_HI);
      const forX = rng() < 0.5;
      const leadLo = hard ? 2 : 1;
      const leadHi = hard ? 3 : 1;
      const oLo = hard ? 2 : 2;
      const oHi = hard ? 4 : 3;
      const o2Lo = hard ? 2 : 2;
      const o2Hi = hard ? 4 : 3;
      let a, b, d, e;
      if (forX) {
        a = signed(rng, leadLo, leadHi);
        b = signed(rng, oLo, oHi);
        d = signed(rng, o2Lo, o2Hi);
        e = signed(rng, o2Lo, o2Hi);
      } else {
        b = signed(rng, leadLo, leadHi);
        a = signed(rng, oLo, oHi);
        d = signed(rng, o2Lo, o2Hi);
        e = signed(rng, o2Lo, o2Hi);
      }
      if (!a) a = hard ? 2 : 1;
      if (!b) b = 2;
      if (!d) d = 2;
      if (!e) e = hard ? 3 : 2;
      if (det(a, b, d, e) === 0) { e = e + (e > 0 ? 1 : -1); }
      sys = { a: a, b: b, c: a * x + b * y, d: d, e: e, f: d * x + e * y, x: x, y: y };
      const ok = a && b && d && e && det(a, b, d, e) !== 0;
      if (!ok) sys = null;
      guard += 1;
    } while (guard < 50 && (!sys || (sys.x === GRID_LO && sys.y === GRID_LO)));
    if (!sys) sys = { a: 2, b: 3, c: 7, d: 1, e: 2, f: 4, x: 2, y: 1 };
    return sys;
  }

  function makeSubDeck(kind, seed) {
    const rng = rngFrom(seed);
    const hard = kind === 'hard';
    const none = { lines: 0, mark: false, which: 0 };
    const deck = [];
    const used = {};
    let guard = 0;
    while (deck.length < 6 && guard < 80) {
      guard += 1;
      const sys = makeSub(rng, hard);
      const k = sys.x + ',' + sys.y;
      if (used[k]) continue;
      used[k] = 1;
      deck.push(cavePuzzle(sys, none, rng));
    }
    return deck;
  }

  function nextSub(rng, n, usedKeys, kind) {
    let sys;
    let guard = 0;
    do {
      sys = makeSub(rng, kind === 'hard' || rng() < 0.35);
      guard += 1;
    } while (guard < 40 && usedKeys.indexOf(sys.x + ',' + sys.y) >= 0);
    usedKeys.push(sys.x + ',' + sys.y);
    return cavePuzzle(sys, { lines: 0, mark: false, which: 0 }, rng);
  }

  function combine(e1, e2, sign) {
    return {
      a: e1.a + sign * e2.a,
      b: e1.b + sign * e2.b,
      c: e1.c + sign * e2.c,
    };
  }

  function cancelled(eq) {
    if (!eq.a && !eq.b) return null;
    if (!eq.a) return 'x';
    if (!eq.b) return 'y';
    return null;
  }

  function readSolved(eq) {
    if (eq.a === 1 && !eq.b) return { v: 'x', n: eq.c };
    if (eq.a === -1 && !eq.b) return { v: 'x', n: -eq.c };
    if (!eq.a && eq.b === 1) return { v: 'y', n: eq.c };
    if (!eq.a && eq.b === -1) return { v: 'y', n: -eq.c };
    return null;
  }

  function applyIso(eq, op, n) {
    if (n == null || n === 0 && (op === 'mul' || op === 'div')) return null;
    if (op === 'add') return { a: eq.a, b: eq.b, c: eq.c + n };
    if (op === 'sub') return { a: eq.a, b: eq.b, c: eq.c - n };
    if (op === 'mul') return { a: eq.a * n, b: eq.b * n, c: eq.c * n };
    if (op === 'div') {
      if (!n) return null;
      if (eq.a % n || eq.b % n || eq.c % n) return null;
      return { a: eq.a / n, b: eq.b / n, c: eq.c / n };
    }
    return null;
  }

  function substKnown(eq, known) {
    let a = eq.a, b = eq.b, c = eq.c;
    if (known.x != null) { c = c - a * known.x; a = 0; }
    if (known.y != null) { c = c - b * known.y; b = 0; }
    return { a: a, b: b, c: c };
  }

  function makeElim(rng, hard) {
    let sys, guard = 0;
    do {
      const x = iri(rng, GRID_LO, GRID_HI);
      const y = iri(rng, GRID_LO, GRID_HI);
      const mode = iri(rng, 0, hard ? 3 : 2);
      let a, b, d, e;
      const k = hard ? iri(rng, 1, 2) : 1;
      if (mode === 0) { a = k; b = 1; d = k; e = -1; }
      else if (mode === 1) { a = k; b = iri(rng, 1, 2); d = k; e = iri(rng, 1, 2); if (e === b) e = b + 1; }
      else if (mode === 2) { a = iri(rng, 1, 2); b = k; d = iri(rng, 1, 2); e = k; if (d === a) d = a + 1; }
      else { a = k; b = 1; d = -k; e = 1; }
      if (rng() < 0.5) { a = -a; d = -d; }
      if (det(a, b, d, e) === 0) { a = 1; b = 1; d = 1; e = -1; }
      sys = { a: a, b: b, c: a * x + b * y, d: d, e: e, f: d * x + e * y, x: x, y: y };
      const e1 = { a: sys.a, b: sys.b, c: sys.c };
      const e2 = { a: sys.d, b: sys.e, c: sys.f };
      const can = cancelled(combine(e1, e2, 1)) || cancelled(combine(e1, e2, -1));
      if (!can) { sys = null; }
      guard += 1;
    } while (guard < 50 && (!sys || (sys.x === GRID_LO && sys.y === GRID_LO)));
    if (!sys) sys = { a: 1, b: 1, c: 5, d: 1, e: -1, f: 1, x: 3, y: 2 };
    return sys;
  }

  function makeElimDeck(kind, seed) {
    const rng = rngFrom(seed);
    const hard = kind === 'hard';
    const none = { lines: 0, mark: false, which: 0 };
    const deck = [];
    const used = {};
    let guard = 0;
    while (deck.length < 6 && guard < 80) {
      guard += 1;
      const sys = makeElim(rng, hard);
      const k = sys.x + ',' + sys.y;
      if (used[k]) continue;
      used[k] = 1;
      deck.push(cavePuzzle(sys, none, rng));
    }
    return deck;
  }

  function nextElim(rng, n, usedKeys, kind) {
    let sys;
    let guard = 0;
    do {
      sys = makeElim(rng, kind === 'hard' || rng() < 0.3);
      guard += 1;
    } while (guard < 40 && usedKeys.indexOf(sys.x + ',' + sys.y) >= 0);
    usedKeys.push(sys.x + ',' + sys.y);
    return cavePuzzle(sys, { lines: 0, mark: false, which: 0 }, rng);
  }

  function stampMethod(pz, method) {
    pz.method = method;
    return pz;
  }

  function makeDeepDeck(kind, seed) {
    const rng = rngFrom(seed);
    const none = { lines: 0, mark: false, which: 0 };
    const elims = [];
    const subs = [];
    const used = {};
    let guard = 0;
    while (elims.length < 3 && guard < 80) {
      guard += 1;
      const sys = makeElim(rng, true);
      const k = 'e' + sys.x + ',' + sys.y;
      if (used[k]) continue;
      used[k] = 1;
      elims.push(stampMethod(cavePuzzle(sys, none, rng), 'elim'));
    }
    guard = 0;
    while (subs.length < 3 && guard < 80) {
      guard += 1;
      const sys = makeSub(rng, true);
      const k = 's' + sys.x + ',' + sys.y;
      if (used[k]) continue;
      used[k] = 1;
      subs.push(stampMethod(cavePuzzle(sys, none, rng), 'sub'));
    }
    return shuffle(rng, elims.concat(subs));
  }

  function nextDeep(rng, n, usedKeys, kind) {
    const method = rng() < 0.5 ? 'elim' : 'sub';
    let sys;
    let guard = 0;
    do {
      sys = method === 'elim' ? makeElim(rng, true) : makeSub(rng, true);
      guard += 1;
    } while (guard < 40 && usedKeys.indexOf(method + sys.x + ',' + sys.y) >= 0);
    usedKeys.push(method + sys.x + ',' + sys.y);
    return stampMethod(cavePuzzle(sys, { lines: 0, mark: false, which: 0 }, rng), method);
  }

  function stepNeed(pz) {
    return Math.abs(pz.x - pz.startX) + Math.abs(pz.y - pz.startY);
  }

  return {
    rngFrom: rngFrom,
    fmtEq: fmtEq,
    fmtPair: fmtPair,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
    GRID_LO: GRID_LO,
    GRID_HI: GRID_HI,
    visFor: visFor,
    makeSimple: makeSimple,
    makeCaveDeck: makeCaveDeck,
    nextCave: nextCave,
    linePts: linePts,
    rearrange: rearrange,
    substHint: substHint,
    plugEq: plugEq,
    onGrid: onGrid,
    uminus: uminus,
    combine: combine,
    cancelled: cancelled,
    readSolved: readSolved,
    applyIso: applyIso,
    substKnown: substKnown,
    makeElim: makeElim,
    makeElimDeck: makeElimDeck,
    nextElim: nextElim,
    makeSub: makeSub,
    makeSubDeck: makeSubDeck,
    nextSub: nextSub,
    makeDeepDeck: makeDeepDeck,
    nextDeep: nextDeep,
    stepNeed: stepNeed,
  };
});
