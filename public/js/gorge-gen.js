'use strict';
/**
 * Split Gorge — linear equations with fractions.
 * Syllabus: 4.eq-fractions
 *
 * Every sign holds a fraction. Type the same + − × ÷ onto both faces until x stands alone.
 */
(function (root, factory) {
  const GorgeGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = GorgeGen;
  else root.GorgeGen = GorgeGen;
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
    if (a === 0) return b || 1;
    if (b === 0) return a;
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }

  function lcm2(a, b) {
    return Math.abs(a / gcd2(a, b) * b);
  }

  function F(n, d) {
    if (d == null) d = 1;
    if (!d) throw new Error('zero den');
    if (d < 0) { n = -n; d = -d; }
    const g = gcd2(n, d);
    return { n: n / g, d: d / g };
  }

  function isZero(f) { return f.n === 0; }
  function isOne(f) { return f.n === 1 && f.d === 1; }
  function isNegOne(f) { return f.n === -1 && f.d === 1; }
  function eqF(a, b) { return a.n === b.n && a.d === b.d; }
  function absF(f) { return F(Math.abs(f.n), f.d); }
  function negF(f) { return F(-f.n, f.d); }
  function recF(f) { return F(f.d, f.n); }

  function addF(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function subF(a, b) { return addF(a, negF(b)); }
  function mulF(a, b) { return F(a.n * b.n, a.d * b.d); }

  function minus(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }

  function htmlFrac(f) {
    if (f.d === 1) return minus(f.n);
    const sign = f.n < 0 ? '−' : '';
    return sign + '<span class="frac"><span class="fn">' + Math.abs(f.n) + '</span><span class="fd">' + f.d + '</span></span>';
  }

  function htmlX(f) {
    if (isZero(f)) return '';
    if (isOne(f)) return 'x';
    if (isNegOne(f)) return '−x';
    if (f.n === 1 && f.d !== 1) {
      return '<span class="frac"><span class="fn">x</span><span class="fd">' + f.d + '</span></span>';
    }
    if (f.n === -1 && f.d !== 1) {
      return '−<span class="frac"><span class="fn">x</span><span class="fd">' + f.d + '</span></span>';
    }
    if (f.d === 1) return minus(f.n) + 'x';
    const sign = f.n < 0 ? '−' : '';
    return sign + '<span class="frac"><span class="fn">' + Math.abs(f.n) + 'x</span><span class="fd">' + f.d + '</span></span>';
  }

  function htmlSide(x, n) {
    const parts = [];
    if (!isZero(x)) parts.push({ html: htmlX(absF(x)), neg: x.n < 0 });
    if (!isZero(n)) parts.push({ html: htmlFrac(absF(n)), neg: n.n < 0 });
    if (!parts.length) return '0';
    let out = (parts[0].neg ? '−' : '') + parts[0].html;
    for (let i = 1; i < parts.length; i++) {
      out += parts[i].neg ? ' − ' : ' + ';
      out += parts[i].html;
    }
    return out;
  }

  function fmtEq(eq) {
    return htmlSide(eq.lx, eq.ln) + ' = ' + htmlSide(eq.rx, eq.rn);
  }

  function fmtPlain(f) {
    if (f.d === 1) return minus(f.n);
    return minus(f.n) + '/' + f.d;
  }

  function copyEq(eq) {
    return {
      lx: F(eq.lx.n, eq.lx.d),
      ln: F(eq.ln.n, eq.ln.d),
      rx: F(eq.rx.n, eq.rx.d),
      rn: F(eq.rn.n, eq.rn.d),
    };
  }

  function eqKey(eq) {
    return [eq.lx, eq.ln, eq.rx, eq.rn].map(function (f) { return f.n + '/' + f.d; }).join(';');
  }

  function hasFrac(eq) {
    return eq.lx.d > 1 || eq.ln.d > 1 || eq.rx.d > 1 || eq.rn.d > 1;
  }

  function evalX(eq) {
    const a = subF(eq.lx, eq.rx);
    if (isZero(a)) return null;
    return mulF(subF(eq.rn, eq.ln), recF(a));
  }

  function isSolved(eq) {
    if (isOne(eq.lx) && isZero(eq.ln) && isZero(eq.rx)) return true;
    if (isOne(eq.rx) && isZero(eq.rn) && isZero(eq.lx)) return true;
    return false;
  }

  function solvedX(eq) {
    if (isOne(eq.lx) && isZero(eq.ln) && isZero(eq.rx)) return eq.rn;
    if (isOne(eq.rx) && isZero(eq.rn) && isZero(eq.lx)) return eq.ln;
    return evalX(eq);
  }

  function densLcm(eq) {
    return [eq.lx.d, eq.ln.d, eq.rx.d, eq.rn.d].reduce(lcm2, 1);
  }

  function dist(eq) {
    if (isSolved(eq)) return 0;
    let d = 1;
    if (!isZero(eq.lx) && !isZero(eq.rx)) d += 4;
    if (!isZero(eq.lx) && !isZero(eq.ln)) d += 2;
    if (!isZero(eq.rx) && !isZero(eq.rn)) d += 2;
    const net = absF(subF(eq.lx, eq.rx));
    if (!isZero(net) && !isOne(net)) d += 2;
    if (hasFrac(eq)) d += 3;
    if (eq.lx.d > 1 || eq.rx.d > 1) d += 1;
    if (!isZero(eq.lx) && isZero(eq.rx) && isZero(eq.ln) && eq.lx.n < 0) d += 1;
    if (!isZero(eq.rx) && isZero(eq.lx) && isZero(eq.rn) && eq.rx.n < 0) d += 1;
    return d;
  }

  function parseVal(s) {
    if (s == null) return null;
    const t = String(s).replace(/−/g, '-').replace(/\s+/g, '');
    if (!t) return null;
    const xm = t.match(/^([+-]?)(?:(\d+))?x(?:\/(\d+))?$/);
    if (xm) {
      const sign = xm[1] === '-' ? -1 : 1;
      const n = sign * (xm[2] ? Number(xm[2]) : 1);
      const d = xm[3] ? Number(xm[3]) : 1;
      if (!d) return null;
      return { form: 'x', f: F(n, d) };
    }
    const m = t.match(/^([+-]?)(\d+)(?:\/(\d+))?$/);
    if (!m) return null;
    const sign = m[1] === '-' ? -1 : 1;
    const n = sign * Number(m[2]);
    const d = m[3] ? Number(m[3]) : 1;
    if (!d) return null;
    return { form: 'n', f: F(n, d) };
  }

  function asMove(val) {
    if (!val) return null;
    if (val.form === 'x' || val.form === 'n') return val;
    if (typeof val.n === 'number' && typeof val.d === 'number') return { form: 'n', f: val };
    return null;
  }

  function applyOp(eq, kind, val) {
    const move = asMove(val);
    if (!move) return null;
    const next = copyEq(eq);
    if (kind === 'add' || kind === 'sub') {
      const v = kind === 'sub' ? negF(move.f) : move.f;
      if (move.form === 'x') {
        next.lx = addF(next.lx, v);
        next.rx = addF(next.rx, v);
      } else {
        next.ln = addF(next.ln, v);
        next.rn = addF(next.rn, v);
      }
      return next;
    }
    if (move.form === 'x') return null;
    if (isZero(move.f)) return null;
    const v = kind === 'div' ? recF(move.f) : move.f;
    if (isZero(v)) return null;
    next.lx = mulF(next.lx, v);
    next.ln = mulF(next.ln, v);
    next.rx = mulF(next.rx, v);
    next.rn = mulF(next.rn, v);
    return next;
  }

  function opLabel(kind, val) {
    const move = asMove(val);
    if (!move) return '?';
    const mark = { add: '+ ', sub: '− ', mul: '× ', div: '÷ ' }[kind] || '';
    if (move.form === 'x') {
      if (isOne(move.f)) return mark + 'x';
      if (isNegOne(move.f)) return mark + '(−x)';
      if (move.f.n === 1 && move.f.d !== 1) return mark + 'x/' + move.f.d;
      if (move.f.d === 1) return mark + minus(move.f.n) + 'x';
      return mark + minus(move.f.n) + 'x/' + move.f.d;
    }
    return mark + fmtPlain(move.f);
  }

  function hintValues(eq) {
    const seen = {};
    const out = [];
    function add(str) {
      if (!str || seen[str]) return;
      seen[str] = true;
      out.push(str);
    }
    function addFstr(f) {
      if (!f || isZero(f)) return;
      add(fmtPlain(absF(f)));
      if (f.n < 0) add(fmtPlain(f));
    }
    function addX(f) {
      if (!f || isZero(f)) return;
      const a = absF(f);
      if (isOne(a)) add('x');
      else if (a.n === 1) add('x/' + a.d);
      else if (a.d === 1) add(a.n + 'x');
      else add(a.n + 'x/' + a.d);
    }
    addFstr(eq.ln);
    addFstr(eq.rn);
    [eq.lx.d, eq.ln.d, eq.rx.d, eq.rn.d].forEach(function (d) {
      if (d > 1) add(String(d));
    });
    const lcd = densLcm(eq);
    if (lcd > 1) add(String(lcd));
    addFstr(eq.lx);
    addFstr(eq.rx);
    addFstr(absF(subF(eq.lx, eq.rx)));
    addFstr(subF(eq.lx, eq.rx));
    if ([eq.lx, eq.ln, eq.rx, eq.rn].some(function (f) { return f.n < 0; })) add('-1');
    addX(eq.lx);
    addX(eq.rx);
    return out.slice(0, 10);
  }

  function copyX(x) { return F(x.n, x.d); }

  function unusedX(rng, used, pool) {
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
    }
    for (let i = 0; i < shuffled.length; i++) {
      const x = shuffled[i];
      const key = x.n + '/' + x.d;
      if (used.indexOf(key) < 0) return x;
    }
    return pick(rng, pool);
  }

  function xPool(hard, neg) {
    const pos = [F(2, 1), F(3, 1), F(4, 1), F(5, 1), F(1, 2), F(2, 3), F(5, 2), F(4, 3), F(7, 3)];
    if (hard) pos.push(F(5, 3), F(8, 3), F(7, 2), F(5, 4));
    if (!neg) return pos;
    return pos.concat(pos.map(negF));
  }

  function makeEq(lx, ln, rx, x) {
    const rn = addF(mulF(lx, x), subF(ln, mulF(rx, x)));
    return { lx: lx, ln: ln, rx: rx, rn: rn };
  }

  const STORY_PLAN = [
    { form: 'x-over', dens: [2, 3, 4], flavor: 'The gorge splits the sign. A fraction sits on x. Multiply both faces to lift it.' },
    { form: 'plus-frac', dens: [2, 3, 4, 5], flavor: 'A leftover fraction clings to x. Subtract it from both faces.' },
    { form: 'x-over', dens: [2, 3, 5], flavor: 'x over a pack. The other face is a fraction too. Scale both sides.' },
    { form: 'pack-over', nums: [2, 3], dens: [3, 4, 5], flavor: 'A pack of x over a number. × the den, or × the reciprocal of the pack.' },
    { form: 'split', dens: [3, 4], leftover: [3, 6, 9], flavor: 'x over one den, a leftover over another. Peel, then lift — or clear both dens at once.' },
    { form: 'split', dens: [3, 5], leftover: [4, 6, 9], flavor: 'The far lip of the gorge. Walk until the slab reads x = a number (maybe a fraction).' },
  ];

  const HARD_PLAN = [
    { form: 'split', dens: [4, 5, 6], leftover: [6, 8, 10], both: false },
    { form: 'both', dens: [2, 3, 4], leftover: [3, 6] },
    { form: 'pack-over', nums: [2, 3, 4], dens: [5, 6, 7], negX: true },
    { form: 'split', dens: [3, 5, 7], leftover: [9, 14], negX: true },
    { form: 'both', dens: [3, 4, 6], leftover: [4, 8] },
    { form: 'split', dens: [4, 6], leftover: [8, 9, 12] },
  ];

  function fromPlan(rng, spec, used, hard) {
    const pool = xPool(hard, !!spec.negX);
    let x = unusedX(rng, used, pool);
    let lx = F(1, 1);
    let ln = F(0, 1);
    let rx = F(0, 1);
    const form = spec.form;
    if (form === 'x-over') {
      lx = F(1, pick(rng, spec.dens));
    } else if (form === 'plus-frac') {
      ln = F(pick(rng, [1, 2, 4, 5]), pick(rng, spec.dens));
      if (ln.d === 1) ln = F(ln.n, 3);
    } else if (form === 'pack-over') {
      lx = F(pick(rng, spec.nums), pick(rng, spec.dens));
      if (lx.d === 1) lx = F(lx.n, pick(rng, spec.dens));
    } else if (form === 'split') {
      const xd = pick(rng, spec.dens);
      const leftoverDens = spec.leftover.filter(function (d) { return d !== xd; });
      let ld = leftoverDens.length ? pick(rng, leftoverDens) : xd + 3;
      lx = F(1, xd);
      ln = F(pick(rng, [1, 2, 4, 5]), ld);
      let g = 0;
      while ((ln.d === 1 || ln.d === xd) && g < 10) {
        ld += 1;
        if (ld === xd) ld += 1;
        ln = F(pick(rng, [1, 2, 4, 5]), ld);
        g++;
      }
      if (ln.d === 1 || ln.d === xd) ln = F(1, xd + 2);
      if (spec.negLeft) ln = negF(ln);
    } else if (form === 'both') {
      const d1 = pick(rng, spec.dens);
      let d2 = pick(rng, spec.dens);
      if (d2 === d1) d2 = d1 + 2;
      lx = F(1, d1);
      rx = F(1, d2);
      ln = F(pick(rng, [1, 2]), pick(rng, spec.leftover));
    }
    if (hard && rng() < 0.35 && !isZero(ln)) ln = negF(ln);
    let start = makeEq(lx, ln, rx, x);
    let guard = 0;
    while ((!hasFrac(start) || isSolved(start) || !evalX(start) || !eqF(evalX(start), x)) && guard < 12) {
      x = unusedX(rng, used, pool);
      start = makeEq(lx, ln, rx, x);
      guard++;
    }
    used.push(x.n + '/' + x.d);
    return {
      start: start,
      x: copyX(x),
      flavor: spec.flavor || 'A fraction sits on this slab. Type the same change onto both faces until x stands alone.',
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
      flavor: 'The gorge does not wait. Type a change for both faces. Three false steps and the lip crumbles.',
    });
    return fromPlan(rng, spec, used, hard);
  }

  return {
    rngFrom: rngFrom,
    F: F,
    fmtEq: fmtEq,
    fmtPlain: fmtPlain,
    copyEq: copyEq,
    evalX: evalX,
    isSolved: isSolved,
    solvedX: solvedX,
    dist: dist,
    hasFrac: hasFrac,
    applyOp: applyOp,
    parseVal: parseVal,
    opLabel: opLabel,
    hintValues: hintValues,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
  };
});
