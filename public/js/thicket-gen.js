'use strict';
/**
 * Misty Thicket — isolate x by applying the same ± × ÷ to both faces.
 * Syllabus: 4.linear (equivalent equations / inverse operations)
 *
 * Four forks. Each writes one change on both sides. Some thin the fog; some grow brambles.
 */
(function (root, factory) {
  const ThicketGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = ThicketGen;
  else root.ThicketGen = ThicketGen;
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

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function copyEq(eq) {
    return { lx: eq.lx, ln: eq.ln, rx: eq.rx, rn: eq.rn };
  }

  function minus(n) {
    return n < 0 ? '−' + Math.abs(n) : String(n);
  }

  function termX(c) {
    if (c === 1) return 'x';
    if (c === -1) return '−x';
    return minus(c) + 'x';
  }

  function fmtSide(x, n) {
    if (x === 0 && n === 0) return '0';
    if (x === 0) return minus(n);
    if (n === 0) return termX(x);
    if (n > 0) return termX(x) + ' + ' + n;
    return termX(x) + ' − ' + Math.abs(n);
  }

  function fmtEq(eq) {
    return fmtSide(eq.lx, eq.ln) + ' = ' + fmtSide(eq.rx, eq.rn);
  }

  function evalX(eq) {
    const a = eq.lx - eq.rx;
    const k = eq.rn - eq.ln;
    if (a === 0) return null;
    if (k % a !== 0) return null;
    return k / a;
  }

  function isSolved(eq) {
    if (eq.lx === 1 && eq.ln === 0 && eq.rx === 0) return true;
    if (eq.rx === 1 && eq.rn === 0 && eq.lx === 0) return true;
    return false;
  }

  function solvedX(eq) {
    if (eq.lx === 1 && eq.ln === 0 && eq.rx === 0) return eq.rn;
    if (eq.rx === 1 && eq.rn === 0 && eq.lx === 0) return eq.ln;
    return evalX(eq);
  }

  function eqKey(eq) {
    return eq.lx + ',' + eq.ln + ',' + eq.rx + ',' + eq.rn;
  }

  function mag(eq) {
    return Math.abs(eq.lx) + Math.abs(eq.ln) + Math.abs(eq.rx) + Math.abs(eq.rn);
  }

  function tooBig(eq) {
    return Math.max(Math.abs(eq.lx), Math.abs(eq.ln), Math.abs(eq.rx), Math.abs(eq.rn)) > 48
      || mag(eq) > 72;
  }

  function gcd2(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    if (a === 0) return b;
    if (b === 0) return a;
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }

  function gcdEq(eq) {
    return [eq.lx, eq.ln, eq.rx, eq.rn].reduce(function (g, v) { return gcd2(g, v); }, 0);
  }

  function canDiv(eq, k) {
    if (!k || k === 1) return false;
    return eq.lx % k === 0 && eq.ln % k === 0 && eq.rx % k === 0 && eq.rn % k === 0;
  }

  function applyOp(eq, op) {
    const n = copyEq(eq);
    if (op.kind === 'add') {
      n.lx += op.x;
      n.ln += op.n;
      n.rx += op.x;
      n.rn += op.n;
    } else if (op.kind === 'mul') {
      n.lx *= op.k;
      n.ln *= op.k;
      n.rx *= op.k;
      n.rn *= op.k;
    } else if (op.kind === 'div') {
      n.lx /= op.k;
      n.ln /= op.k;
      n.rx /= op.k;
      n.rn /= op.k;
    }
    return n;
  }

  function opKey(op) {
    if (op.kind === 'add') return 'a:' + op.x + ':' + op.n;
    if (op.kind === 'mul') return 'm:' + op.k;
    return 'd:' + op.k;
  }

  function fmtOp(op) {
    if (op.kind === 'add') {
      if (op.x === 0) return (op.n >= 0 ? '+ ' : '− ') + Math.abs(op.n);
      if (op.n === 0) {
        if (op.x === 1) return '+ x';
        if (op.x === -1) return '− x';
        return (op.x > 0 ? '+ ' : '− ') + Math.abs(op.x) + 'x';
      }
    }
    if (op.kind === 'mul') {
      if (op.k === -1) return '× (−1)';
      return '× ' + minus(op.k);
    }
    if (op.kind === 'div') {
      if (op.k < 0) return '÷ (' + minus(op.k) + ')';
      return '÷ ' + op.k;
    }
    return '?';
  }

  function dist(eq) {
    if (isSolved(eq)) return 0;
    let d = 1;
    if (eq.lx !== 0 && eq.rx !== 0) d += 4;
    if (eq.lx !== 0 && eq.ln !== 0) d += 2;
    if (eq.rx !== 0 && eq.rn !== 0) d += 2;
    if (Math.abs(eq.lx - eq.rx) !== 1) d += 2;
    if (eq.lx !== 0 && eq.rx === 0 && eq.ln === 0 && eq.lx < 0) d += 1;
    if (eq.rx !== 0 && eq.lx === 0 && eq.rn === 0 && eq.rx < 0) d += 1;
    return d;
  }

  function simplifies(from, to) {
    if (eqKey(from) === eqKey(to)) return false;
    if (isSolved(to)) return true;
    return dist(to) < dist(from);
  }

  function candidateUseful(eq) {
    const raw = [];
    function push(op) { if (op) raw.push(op); }
    if (eq.lx && eq.rx) {
      push({ kind: 'add', x: -eq.lx, n: 0 });
      push({ kind: 'add', x: -eq.rx, n: 0 });
    }
    if (eq.ln) push({ kind: 'add', x: 0, n: -eq.ln });
    if (eq.rn) push({ kind: 'add', x: 0, n: -eq.rn });
    const g = gcdEq(eq);
    if (g > 1) push({ kind: 'div', k: g });
    if (eq.rx === 0 && Math.abs(eq.lx) > 1 && canDiv(eq, eq.lx)) push({ kind: 'div', k: eq.lx });
    if (eq.lx === 0 && Math.abs(eq.rx) > 1 && canDiv(eq, eq.rx)) push({ kind: 'div', k: eq.rx });
    if (eq.rx === 0 && eq.ln === 0 && eq.lx === -1) push({ kind: 'mul', k: -1 });
    if (eq.lx === 0 && eq.rn === 0 && eq.rx === -1) push({ kind: 'mul', k: -1 });
    if (eq.rx === 0 && eq.ln === 0 && eq.lx < -1 && canDiv(eq, eq.lx)) push({ kind: 'div', k: eq.lx });
    return raw;
  }

  function usefulOps(eq) {
    const seen = {};
    const out = [];
    candidateUseful(eq).forEach(function (op) {
      const key = opKey(op);
      if (seen[key]) return;
      const next = applyOp(eq, op);
      if (!simplifies(eq, next) || tooBig(next) || evalX(next) === null) return;
      seen[key] = true;
      out.push(op);
    });
    return out;
  }

  function greedyOp(eq) {
    const u = usefulOps(eq);
    if (u.length) return u[0];
    if (eq.lx && eq.rx) return { kind: 'add', x: -eq.rx, n: 0 };
    if (eq.lx && eq.ln) return { kind: 'add', x: 0, n: -eq.ln };
    if (eq.rx && eq.rn) return { kind: 'add', x: 0, n: -eq.rn };
    if (eq.lx === -1 && eq.rx === 0) return { kind: 'mul', k: -1 };
    if (Math.abs(eq.lx) > 1 && canDiv(eq, eq.lx)) return { kind: 'div', k: eq.lx };
    return { kind: 'add', x: 0, n: 1 };
  }

  function distractorPool(eq) {
    const pool = [
      { kind: 'add', x: 0, n: 1 },
      { kind: 'add', x: 0, n: -1 },
      { kind: 'add', x: 0, n: 2 },
      { kind: 'add', x: 0, n: -2 },
      { kind: 'add', x: 0, n: 3 },
      { kind: 'add', x: 0, n: 4 },
      { kind: 'add', x: 0, n: 5 },
      { kind: 'add', x: 1, n: 0 },
      { kind: 'add', x: -1, n: 0 },
      { kind: 'add', x: 2, n: 0 },
      { kind: 'add', x: -2, n: 0 },
      { kind: 'mul', k: 2 },
      { kind: 'mul', k: -1 },
      { kind: 'mul', k: 3 },
    ];
    if (eq.ln) pool.push({ kind: 'add', x: 0, n: eq.ln });
    if (eq.lx) pool.push({ kind: 'add', x: eq.lx, n: 0 });
    return pool;
  }

  function makePaths(rng, eq) {
    if (isSolved(eq)) return [];
    const seen = {};
    const paths = [];

    function tryAdd(op, force) {
      if (!op || paths.length >= 4) return false;
      const key = opKey(op);
      if (seen[key]) return false;
      if (op.kind === 'add' && op.x !== 0 && op.n !== 0) return false;
      const next = applyOp(eq, op);
      if (eqKey(next) === eqKey(eq)) return false;
      if (tooBig(next) && !force) return false;
      if (evalX(next) === null) return false;
      seen[key] = true;
      paths.push({
        op: op,
        label: fmtOp(op),
        next: next,
        simplify: simplifies(eq, next),
      });
      return true;
    }

    const useful = usefulOps(eq);
    tryAdd(useful[0] || greedyOp(eq), true);
    if (useful[1]) tryAdd(useful[1], true);

    shuffle(rng, distractorPool(eq)).forEach(function (op) {
      if (paths.length >= 4) return;
      const next = applyOp(eq, op);
      if (simplifies(eq, next)) return;
      tryAdd(op, false);
    });

    let n = 6;
    while (paths.length < 4 && n < 14) {
      tryAdd({ kind: 'add', x: 0, n: n }, false);
      tryAdd({ kind: 'add', x: 0, n: -n }, false);
      n++;
    }
    if (paths.length < 4) tryAdd({ kind: 'mul', k: 2 }, true);
    if (paths.length < 4) tryAdd(greedyOp(eq), true);

    return shuffle(rng, paths).slice(0, 4);
  }

  function unusedX(rng, used, pool) {
    const shuffled = shuffle(rng, pool);
    for (let i = 0; i < shuffled.length; i++) {
      if (used.indexOf(shuffled[i]) < 0) return shuffled[i];
    }
    return pick(rng, pool);
  }

  const STORY_PLAN = [
    { a: [1], c: [0], bSign: 1, flavor: 'Four forks from this clearing. Each writes the same change on both faces of the sign.' },
    { a: [2, 3], c: [0], bZero: true, flavor: 'A pack of x. Divide both faces so one x remains.' },
    { a: [1], c: [0], bSign: -1, flavor: 'This sign already subtracts. Undo the leftover, on both faces.' },
    { a: [2, 3], c: [0], bSign: 1, flavor: 'Peel the leftover, then open the pack. Some forks grow brambles instead.' },
    { a: [2, 3], c: [1], bSign: 1, flavor: 'x sits on both faces. Subtract x from both so it lives on one side.' },
    { a: [2, 3], c: [1], bSign: -1, flavor: 'The thicket’s last sign. Walk until the board reads x = a number.' },
  ];

  const HARD_PLAN = [
    { a: [3, 4, 5], c: [1, 2], bSign: 1 },
    { a: [2, 3, 4], c: [1], bSign: -1 },
    { a: [-3, -2, 3], c: [0], bSign: 1 },
    { a: [3, 4], c: [1, 2], bSign: -1, negX: true },
    { a: [2, 4, 5], c: [1], bSign: 0, negX: true },
    { a: [3, 4, 5], c: [2], bSign: 1 },
  ];

  function rollB(rng, spec, hard) {
    if (spec.bZero) return 0;
    const magB = hard
      ? pick(rng, [2, 3, 4, 5, 6, 7, 8])
      : pick(rng, [1, 2, 3, 4, 5, 6, 7]);
    if (spec.bSign === -1) return -magB;
    if (spec.bSign === 1) return magB;
    return pick(rng, [0, magB, -magB]);
  }

  function rollX(rng, used, spec, hard) {
    if (spec.negX) return unusedX(rng, used, hard ? [-8, -7, -6, -5, -4, -3, -2] : [-6, -5, -4, -3, -2]);
    if (hard) return unusedX(rng, used, [-7, -5, -4, -3, 2, 3, 4, 5, 6, 7, 8]);
    return unusedX(rng, used, [2, 3, 4, 5, 6, 7, 8, 9]);
  }

  function fromPlan(rng, spec, used, hard) {
    let a = pick(rng, spec.a);
    let c = pick(rng, spec.c);
    if (a === c) a += a > 0 ? 1 : -1;
    let x = rollX(rng, used, spec, hard);
    let b = rollB(rng, spec, hard);
    let start = { lx: a, ln: b, rx: c, rn: a * x + b - c * x };
    let guard = 0;
    while ((isSolved(start) || evalX(start) !== x || tooBig(start) || Math.abs(start.rn) > 40) && guard < 12) {
      x = rollX(rng, used, spec, hard);
      b = rollB(rng, spec, hard);
      start = { lx: a, ln: b, rx: c, rn: a * x + b - c * x };
      guard++;
    }
    used.push(x);
    return {
      start: start,
      x: x,
      flavor: spec.flavor || 'Four forks. The same change lands on both faces. Walk until the sign is x = a number.',
    };
  }

  function makeDeck(mode, seed) {
    const hard = mode === 'hard';
    const rng = rngFrom(seed || 1);
    const plan = hard ? HARD_PLAN : STORY_PLAN;
    const used = [];
    return plan.map(function (step) {
      return fromPlan(rng, step, used, hard);
    });
  }

  function nextEndless(rng, nSolved, used) {
    const hard = nSolved >= 8;
    const pool = nSolved < 5 ? STORY_PLAN : HARD_PLAN;
    const spec = Object.assign({}, pool[nSolved % pool.length], {
      flavor: 'The thicket does not wait. Four forks. Three bramble walks and the path is lost.',
    });
    return fromPlan(rng, spec, used, hard);
  }

  return {
    rngFrom: rngFrom,
    copyEq: copyEq,
    fmtEq: fmtEq,
    fmtOp: fmtOp,
    evalX: evalX,
    isSolved: isSolved,
    solvedX: solvedX,
    dist: dist,
    applyOp: applyOp,
    makePaths: makePaths,
    usefulOps: usefulOps,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
  };
});
