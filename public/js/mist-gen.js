'use strict';
/**
 * Misty Approach — linear equations ax + b = y.
 * Syllabus: 4.linear
 *
 * The sign is complete except x. Seat x from six number-stones.
 */
(function (root, factory) {
  const MistGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = MistGen;
  else root.MistGen = MistGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const WANDERER = [
    'The valley of mist leads to untold treasure — but only if you do not get lost.',
    'Each true sign thins the fog. The waystones and the hoard wait farther in.',
    'Every sign is ax + b = y. Six stones lie at your feet. Seat the one that is x.',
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

  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function copy(s) {
    return { x: s.x, n: s.n };
  }

  function minus(n) {
    return n < 0 ? '−' + Math.abs(n) : String(n);
  }

  function termX(c) {
    if (c === 1) return 'x';
    if (c === -1) return '−x';
    return minus(c) + 'x';
  }

  function fmtSide(s) {
    if (s.x === 0 && s.n === 0) return '0';
    if (s.x === 0) return minus(s.n);
    if (s.n === 0) return termX(s.x);
    if (s.n > 0) return termX(s.x) + ' + ' + s.n;
    return termX(s.x) + ' − ' + Math.abs(s.n);
  }

  function fmtEq(left, right) {
    return fmtSide(left) + ' = ' + fmtSide(right);
  }

  function evalX(left, right) {
    const a = left.x - right.x;
    const k = right.n - left.n;
    if (a === 0) return null;
    if (k % a !== 0) return null;
    return k / a;
  }

  function uniqueNums(arr) {
    const seen = {};
    const out = [];
    arr.forEach(function (n) {
      if (typeof n !== 'number' || !isFinite(n)) return;
      if (n !== Math.floor(n)) return;
      if (seen[n]) return;
      seen[n] = true;
      out.push(n);
    });
    return out;
  }

  function placeChoices(rng, x, a, b, y) {
    const traps = uniqueNums([
      a, b, y,
      y - b,
      y - a,
      y + b,
      y + a,
      x + a,
      x - a,
      x + b,
      x - b,
      -x,
      a + b,
      a * b,
      b - y,
      x + 1,
      x - 1,
      x + 2,
      0,
      a === 1 ? y - 1 : Math.trunc(y / a),
    ]).filter(function (n) { return n !== x; });
    const picks = shuffle(rng, traps).slice(0, 5);
    const extras = [-12, -10, -8, -7, -6, -4, -3, 2, 3, 4, 6, 8, 10, 12, 14, 15, 16, 18, 21, 24];
    let i = 0;
    while (picks.length < 5 && i < extras.length) {
      const n = extras[i++];
      if (n !== x && picks.indexOf(n) < 0) picks.push(n);
    }
    while (picks.length < 5) {
      const n = pick(rng, extras);
      if (n !== x && picks.indexOf(n) < 0) picks.push(n);
    }
    return shuffle(rng, [x].concat(picks.slice(0, 5)));
  }

  function unusedX(rng, used, pool) {
    const shuffled = shuffle(rng, pool);
    for (let i = 0; i < shuffled.length; i++) {
      if (used.indexOf(shuffled[i]) < 0) return shuffled[i];
    }
    return pick(rng, pool);
  }

  function makeAxb(rng, spec) {
    const a = spec.a;
    const b = spec.b;
    const x = spec.x;
    const y = a * x + b;
    const left = { x: a, n: b };
    const right = { x: 0, n: y };
    return {
      kind: 'place',
      a: a,
      b: b,
      y: y,
      x: x,
      left: copy(left),
      right: copy(right),
      eq: fmtEq(left, right),
      choices: placeChoices(rng, x, a, b, y),
      flavor: spec.flavor || 'Six stones. Seat the one that is x so both faces of ax + b = y match.',
    };
  }

  const STORY_PLAN = [
    { a: [1], bSign: 1, flavor: 'The first sign is missing x. Seat it from the six stones.' },
    { a: [1], bSign: 1, flavor: 'Fog ate a shard. Which of the six numbers is x?' },
    { a: [1], bSign: -1, flavor: 'This sign subtracts. Seat x so ax + b still equals y.' },
    { a: [2, 3], bZero: true, flavor: 'A pack of x. Seat how many one x is.' },
    { a: [2, 3], bSign: 1, flavor: 'Two faces: ax + b on the left, y on the right. Seat x.' },
    { a: [1, 2], bSign: 0, flavor: 'The approach ends here. One more true x thins the fog toward the waystones.' },
  ];

  const HARD_PLAN = [
    { a: [2, 3, 4], bSign: 1 },
    { a: [2, 3], bSign: -1 },
    { a: [3, 4, 5], bZero: true },
    { a: [2, 3, 4], bSign: 1, negX: true },
    { a: [1, 2], bSign: -1, negX: true },
    { a: [3, 4, 5], bSign: 0 },
  ];

  function rollB(rng, spec, hard) {
    if (spec.bZero) return 0;
    const mag = hard
      ? pick(rng, [2, 3, 4, 5, 6, 7, 8, 9])
      : pick(rng, [1, 2, 3, 4, 5, 6, 7, 8]);
    if (spec.bSign === -1) return -mag;
    if (spec.bSign === 1) return mag;
    return pick(rng, [0, mag, -mag, mag]);
  }

  function rollX(rng, used, spec, hard) {
    if (spec.negX) return unusedX(rng, used, hard ? [-8, -7, -6, -5, -4, -3, -2] : [-6, -5, -4, -3, -2]);
    if (hard) return unusedX(rng, used, [-8, -6, -5, -3, 2, 3, 4, 5, 6, 7, 8]);
    return unusedX(rng, used, [2, 3, 4, 5, 6, 7, 8, 9]);
  }

  function fromPlan(rng, spec, used, hard) {
    const a = pick(rng, spec.a);
    let x = rollX(rng, used, spec, hard);
    let b = rollB(rng, spec, hard);
    let y = a * x + b;
    let guard = 0;
    while ((y === x || Math.abs(y) > 48) && guard < 10) {
      x = rollX(rng, used, spec, hard);
      b = rollB(rng, spec, hard);
      y = a * x + b;
      guard++;
    }
    used.push(x);
    return makeAxb(rng, {
      a: a,
      b: b,
      x: x,
      flavor: spec.flavor,
    });
  }

  function makeDeck(mode, seed) {
    const hard = mode === 'hard';
    const rng = rngFrom(seed || 1);
    const plan = hard ? HARD_PLAN : STORY_PLAN;
    const used = [];
    return plan.map(function (step) {
      const pz = fromPlan(rng, step, used, hard);
      if (evalX(pz.left, pz.right) !== pz.x) pz.x = evalX(pz.left, pz.right);
      return pz;
    });
  }

  function nextEndless(rng, nSolved, used) {
    const hard = nSolved >= 8;
    const pool = nSolved < 5 ? STORY_PLAN : HARD_PLAN;
    const spec = Object.assign({}, pool[nSolved % pool.length], {
      flavor: 'The fog does not wait. Seat x from the six stones. Three false readings and the path is lost.',
    });
    const pz = fromPlan(rng, spec, used, hard);
    if (evalX(pz.left, pz.right) !== pz.x) pz.x = evalX(pz.left, pz.right);
    return pz;
  }

  return {
    rngFrom: rngFrom,
    WANDERER: WANDERER,
    copy: copy,
    fmtSide: fmtSide,
    fmtEq: fmtEq,
    evalX: evalX,
    makeAxb: makeAxb,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
  };
});
