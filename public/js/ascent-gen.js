'use strict';
/**
 * Ascent through the Fog — equations with powers and roots.
 * Syllabus: 4.eq-powers, 4.eq-roots
 *
 * Apply + − × ÷ ^ √ to both faces. Expand a power, or pack a polynomial
 * back into (ax+b)^n / a root. Principal (non-negative) roots.
 */
(function (root, factory) {
  const AscentGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = AscentGen;
  else root.AscentGen = AscentGen;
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
  function addF(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function subF(a, b) { return addF(a, negF(b)); }
  function mulF(a, b) { return F(a.n * b.n, a.d * b.d); }

  function powInt(n, k) {
    let a = 1;
    for (let i = 0; i < k; i++) a *= n;
    return a;
  }

  function powF(f, k) {
    return F(powInt(f.n, k), powInt(f.d, k));
  }

  function iroot(n, k) {
    const sign = n < 0 ? -1 : 1;
    if (n < 0 && k % 2 === 0) return null;
    const a = Math.abs(n);
    if (a === 0) return 0;
    let r = 0;
    while (powInt(r + 1, k) <= a) r++;
    if (powInt(r, k) === a) return sign * r;
    return null;
  }

  function nthRootF(f, k) {
    const rn = iroot(f.n, k);
    const rd = iroot(f.d, k);
    if (rn == null || rd == null || !rd) return null;
    return F(rn, rd);
  }

  function minus(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }

  function htmlFrac(f) {
    if (f.d === 1) return minus(f.n);
    const sign = f.n < 0 ? '−' : '';
    return sign + '<span class="frac"><span class="fn">' + Math.abs(f.n) + '</span><span class="fd">' + f.d + '</span></span>';
  }

  function fmtPlain(f) {
    if (f.d === 1) return minus(f.n);
    return minus(f.n) + '/' + f.d;
  }

  function emptyP() { return {}; }

  function copyP(p) {
    const o = {};
    Object.keys(p).forEach(function (k) {
      if (!isZero(p[k])) o[k] = F(p[k].n, p[k].d);
    });
    return o;
  }

  function coeff(p, d) {
    return p[String(d)] || F(0, 1);
  }

  function setC(p, d, f) {
    if (isZero(f)) delete p[String(d)];
    else p[String(d)] = F(f.n, f.d);
  }

  function constP(f) {
    const p = {};
    if (!isZero(f)) p['0'] = F(f.n, f.d);
    return p;
  }

  function linearP(a, b) {
    const p = {};
    if (!isZero(a)) p['1'] = F(a.n, a.d);
    if (!isZero(b)) p['0'] = F(b.n, b.d);
    return p;
  }

  function degP(p) {
    let d = -1;
    Object.keys(p).forEach(function (k) {
      if (!isZero(p[k]) && +k > d) d = +k;
    });
    return d;
  }

  function addP(a, b) {
    const o = copyP(a);
    Object.keys(b).forEach(function (k) {
      setC(o, +k, addF(coeff(o, +k), b[k]));
    });
    return o;
  }

  function scaleP(p, f) {
    if (isZero(f)) return {};
    const o = {};
    Object.keys(p).forEach(function (k) { o[k] = mulF(p[k], f); });
    return o;
  }

  function mulP(a, b) {
    const o = {};
    Object.keys(a).forEach(function (i) {
      Object.keys(b).forEach(function (j) {
        setC(o, +i + +j, addF(coeff(o, +i + +j), mulF(a[i], b[j])));
      });
    });
    return o;
  }

  function powP(p, n) {
    let acc = constP(F(1, 1));
    for (let i = 0; i < n; i++) acc = mulP(acc, p);
    return acc;
  }

  function eqP(a, b) {
    const keys = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) { keys[k] = 1; });
    return Object.keys(keys).every(function (k) {
      return eqF(coeff(a, +k), coeff(b, +k));
    });
  }

  function evalP(p, x) {
    let s = F(0, 1);
    Object.keys(p).forEach(function (k) {
      let term = p[k];
      const d = +k;
      for (let i = 0; i < d; i++) term = mulF(term, x);
      s = addF(s, term);
    });
    return s;
  }

  function poly(p) { return { k: 'p', p: copyP(p) }; }
  function powE(e, n) { return { k: 'pow', e: copyE(e), n: n }; }
  function rootE(e, n) { return { k: 'root', e: copyE(e), n: n }; }

  function copyE(e) {
    if (e.k === 'p') return poly(e.p);
    if (e.k === 'pow') return powE(e.e, e.n);
    if (e.k === 'root') return rootE(e.e, e.n);
    throw new Error('bad expr');
  }

  function copyEq(eq) {
    return { L: copyE(eq.L), R: copyE(eq.R) };
  }

  function evalE(e, x) {
    if (e.k === 'p') return evalP(e.p, x);
    if (e.k === 'pow') {
      const v = evalE(e.e, x);
      if (!v) return null;
      return powF(v, e.n);
    }
    if (e.k === 'root') {
      const v = evalE(e.e, x);
      if (!v) return null;
      return nthRootF(v, e.n);
    }
    return null;
  }

  function hasX(e) {
    if (e.k === 'p') return degP(e.p) >= 1;
    return hasX(e.e);
  }

  function isConstPoly(e) {
    return e.k === 'p' && degP(e.p) <= 0;
  }

  function isXAlone(e) {
    return e.k === 'p' && degP(e.p) === 1 && isOne(coeff(e.p, 1)) && isZero(coeff(e.p, 0));
  }

  function constOf(e) {
    if (!isConstPoly(e)) return null;
    return coeff(e.p, 0);
  }

  function isSolved(eq) {
    if (isXAlone(eq.L) && isConstPoly(eq.R)) return true;
    if (isXAlone(eq.R) && isConstPoly(eq.L)) return true;
    return false;
  }

  function solvedX(eq) {
    if (isXAlone(eq.L) && isConstPoly(eq.R)) return coeff(eq.R.p, 0);
    if (isXAlone(eq.R) && isConstPoly(eq.L)) return coeff(eq.L.p, 0);
    return null;
  }

  function wrapDepth(e) {
    if (e.k === 'p') return 0;
    return 1 + wrapDepth(e.e);
  }

  function hasPowOrRoot(eq) {
    function walk(e) {
      if (e.k === 'pow' || e.k === 'root') return true;
      if (e.k === 'p') return degP(e.p) >= 2;
      return walk(e.e);
    }
    return walk(eq.L) || walk(eq.R);
  }

  function htmlP(p) {
    const degs = Object.keys(p).map(Number).filter(function (d) {
      return !isZero(coeff(p, d));
    }).sort(function (a, b) { return b - a; });
    if (!degs.length) return '0';
    let out = '';
    degs.forEach(function (d, i) {
      const f = coeff(p, d);
      const neg = f.n < 0;
      const mag = absF(f);
      if (i === 0) out += neg ? '−' : '';
      else out += neg ? ' − ' : ' + ';
      if (d === 0) {
        out += htmlFrac(mag);
        return;
      }
      const xpart = d === 1 ? 'x' : 'x<sup>' + d + '</sup>';
      if (isOne(mag)) out += xpart;
      else out += htmlFrac(mag) + xpart;
    });
    return out;
  }

  function needsParens(e) {
    if (e.k !== 'p') return true;
    const terms = Object.keys(e.p).filter(function (k) { return !isZero(e.p[k]); });
    if (terms.length !== 1) return true;
    const d = degP(e.p);
    if (d <= 0) return false;
    return !isOne(absF(coeff(e.p, d)));
  }

  function htmlE(e) {
    if (e.k === 'p') return htmlP(e.p);
    if (e.k === 'pow') {
      const inner = needsParens(e.e) ? '(' + htmlE(e.e) + ')' : htmlE(e.e);
      return inner + '<sup>' + e.n + '</sup>';
    }
    const rad = htmlE(e.e);
    if (e.n === 2) return '<span class="root">√<span class="rad">(' + rad + ')</span></span>';
    return '<span class="root"><sup>' + e.n + '</sup>√<span class="rad">(' + rad + ')</span></span>';
  }

  function fmtEq(eq) {
    return htmlE(eq.L) + ' = ' + htmlE(eq.R);
  }

  function linStr(a, b) {
    let s = '';
    if (isOne(a)) s = 'x';
    else if (isNegOne(a)) s = '-x';
    else if (a.d === 1) s = minus(a.n) + 'x';
    else s = fmtPlain(a) + 'x';
    if (isZero(b)) return s;
    const mag = fmtPlain(absF(b));
    return s + (b.n < 0 ? '-' : '+') + mag;
  }

  function packPoly(p) {
    const d = degP(p);
    if (d === 2) {
      const A = coeff(p, 2);
      const B = coeff(p, 1);
      const C = coeff(p, 0);
      const aPos = nthRootF(A, 2);
      if (!aPos) return null;
      const tries = [aPos, negF(aPos)];
      const bCands = [];
      if (isZero(C)) bCands.push(F(0, 1));
      else {
        const bAbs = nthRootF(absF(C), 2);
        if (!bAbs) return null;
        bCands.push(bAbs, negF(bAbs));
      }
      for (let i = 0; i < tries.length; i++) {
        for (let j = 0; j < bCands.length; j++) {
          const a = tries[i];
          const b = bCands[j];
          const twoab = mulF(F(2, 1), mulF(a, b));
          if (eqF(twoab, B) && eqF(powF(a, 2), A) && eqF(powF(b, 2), C)) {
            return powE(poly(linearP(a, b)), 2);
          }
        }
      }
      return null;
    }
    if (d === 3) {
      const A3 = coeff(p, 3);
      const A2 = coeff(p, 2);
      const A1 = coeff(p, 1);
      const A0 = coeff(p, 0);
      const a = nthRootF(A3, 3);
      if (!a) return null;
      const b = isZero(A0) ? F(0, 1) : nthRootF(A0, 3);
      if (b == null) return null;
      const as = [a, negF(a)];
      const bs = [b, negF(b)];
      for (let i = 0; i < as.length; i++) {
        for (let j = 0; j < bs.length; j++) {
          const aa = as[i];
          const bb = bs[j];
          if (!eqF(powF(aa, 3), A3) || !eqF(powF(bb, 3), A0)) continue;
          const want2 = mulF(F(3, 1), mulF(mulF(aa, aa), bb));
          const want1 = mulF(F(3, 1), mulF(aa, mulF(bb, bb)));
          if (eqF(want2, A2) && eqF(want1, A1)) return powE(poly(linearP(aa, bb)), 3);
        }
      }
      return null;
    }
    return null;
  }

  function packE(e) {
    if (e.k === 'root') {
      const inner = packE(e.e);
      if (inner.k === 'pow' && inner.n === e.n) return copyE(inner.e);
      if (inner.k === 'pow' && inner.n % e.n === 0) {
        const q = inner.n / e.n;
        return q === 1 ? copyE(inner.e) : powE(inner.e, q);
      }
      return rootE(inner, e.n);
    }
    if (e.k === 'pow') return powE(packE(e.e), e.n);
    const packed = packPoly(e.p);
    return packed || poly(e.p);
  }

  function expandE(e) {
    if (e.k === 'pow' && e.e.k === 'p') return poly(powP(e.e.p, e.n));
    if (e.k === 'pow') return powE(expandE(e.e), e.n);
    if (e.k === 'root') return rootE(expandE(e.e), e.n);
    return poly(e.p);
  }

  function raiseE(e, n) {
    if (e.k === 'root' && e.n === n) return copyE(e.e);
    if (e.k === 'p' && degP(e.p) <= 0) return poly(constP(powF(coeff(e.p, 0), n)));
    if (e.k === 'p') return powE(copyE(e), n);
    if (e.k === 'pow') return powE(copyE(e.e), e.n * n);
    return powE(copyE(e), n);
  }

  function rootSide(e, n) {
    if (e.k === 'pow' && e.n === n) return copyE(e.e);
    if (e.k === 'p' && degP(e.p) <= 0) {
      const r = nthRootF(coeff(e.p, 0), n);
      if (r) return poly(constP(r));
      return rootE(copyE(e), n);
    }
    if (e.k === 'p') return rootE(copyE(e), n);
    if (e.k === 'root') return rootE(copyE(e.e), e.n * n);
    return rootE(copyE(e), n);
  }

  function bothPoly(eq) {
    return eq.L.k === 'p' && eq.R.k === 'p';
  }

  function parseVal(s) {
    if (s == null) return null;
    const t = String(s).replace(/−/g, '-').replace(/\s+/g, '');
    if (!t) return null;
    const lin = t.match(/^([+-]?)(?:(\d+))?x(?:([+-])(\d+)(?:\/(\d+))?)?$/);
    if (lin) {
      const sa = lin[1] === '-' ? -1 : 1;
      const a = F(sa * (lin[2] ? Number(lin[2]) : 1), 1);
      let b = F(0, 1);
      if (lin[3]) {
        const sb = lin[3] === '-' ? -1 : 1;
        b = F(sb * Number(lin[4]), lin[5] ? Number(lin[5]) : 1);
      }
      return { form: 'lin', a: a, b: b };
    }
    const m = t.match(/^([+-]?)(\d+)(?:\/(\d+))?$/);
    if (!m) return null;
    const sign = m[1] === '-' ? -1 : 1;
    const n = sign * Number(m[2]);
    const d = m[3] ? Number(m[3]) : 1;
    if (!d) return null;
    return { form: 'n', f: F(n, d) };
  }

  function asIndex(move) {
    if (!move) return 2;
    if (move.form === 'n' && move.f.d === 1) return Math.abs(move.f.n);
    return 0;
  }

  function applyOp(eq, kind, val) {
    const next = copyEq(eq);
    if (kind === 'expand') {
      next.L = expandE(next.L);
      next.R = expandE(next.R);
      return next;
    }
    if (kind === 'pack') {
      next.L = packE(next.L);
      next.R = packE(next.R);
      return next;
    }
    if (kind === 'pow' || kind === 'root') {
      const n = asIndex(val);
      if (n < 2 || n > 3) return null;
      next.L = kind === 'pow' ? raiseE(next.L, n) : rootSide(next.L, n);
      next.R = kind === 'pow' ? raiseE(next.R, n) : rootSide(next.R, n);
      return next;
    }
    if (!bothPoly(eq)) return null;
    if (kind === 'add' || kind === 'sub') {
      let delta;
      if (val && val.form === 'lin') {
        delta = linearP(val.a, val.b);
      } else if (val && val.form === 'n') {
        delta = constP(val.f);
      } else return null;
      if (kind === 'sub') delta = scaleP(delta, F(-1, 1));
      next.L = poly(addP(next.L.p, delta));
      next.R = poly(addP(next.R.p, delta));
      return next;
    }
    if (!val || val.form !== 'n' || isZero(val.f)) return null;
    const v = kind === 'div' ? (isZero(val.f) ? null : F(val.f.d, val.f.n)) : val.f;
    if (!v || isZero(v)) return null;
    next.L = poly(scaleP(next.L.p, v));
    next.R = poly(scaleP(next.R.p, v));
    return next;
  }

  function opLabel(kind, val) {
    if (kind === 'expand') return 'expand';
    if (kind === 'pack') return 'as a power';
    if (kind === 'pow') return '^' + (asIndex(val) || 2);
    if (kind === 'root') return '√' + ((asIndex(val) || 2) === 2 ? '' : asIndex(val));
    const mark = { add: '+ ', sub: '− ', mul: '× ', div: '÷ ' }[kind] || '';
    if (val && val.form === 'lin') return mark + linStr(val.a, val.b);
    if (val && val.form === 'n') return mark + fmtPlain(val.f);
    return mark;
  }

  function sideScore(e) {
    if (e.k === 'root') return 5 + sideScore(e.e);
    if (e.k === 'pow') return 3 + (e.e.k === 'p' && degP(e.e.p) >= 1 ? 1 : 0);
    const d = degP(e.p);
    if (d >= 2) return 6;
    if (d === 1) {
      let s = 0;
      if (!isOne(absF(coeff(e.p, 1)))) s += 2;
      if (!isZero(coeff(e.p, 0))) s += 2;
      if (coeff(e.p, 1).n < 0) s += 1;
      return s;
    }
    return 0;
  }

  function dist(eq) {
    if (isSolved(eq)) return 0;
    let d = 1 + sideScore(eq.L) + sideScore(eq.R);
    if (hasX(eq.L) && hasX(eq.R)) d += 4;
    d += wrapDepth(eq.L) + wrapDepth(eq.R);
    return d;
  }

  function hintValues(eq) {
    const seen = {};
    const out = [];
    function add(str) {
      if (!str || seen[str]) return;
      seen[str] = true;
      out.push(str);
    }
    function fromE(e) {
      if (e.k === 'pow' || e.k === 'root') {
        add(String(e.n));
        fromE(e.e);
        return;
      }
      const d = degP(e.p);
      if (d >= 2) {
        const packed = packPoly(e.p);
        if (packed && packed.k === 'pow' && packed.e.k === 'p' && degP(packed.e.p) === 1) {
          add(linStr(coeff(packed.e.p, 1), coeff(packed.e.p, 0)));
        }
      }
      if (d === 1) {
        const a = coeff(e.p, 1);
        const b = coeff(e.p, 0);
        add(linStr(a, b));
        if (!isOne(absF(a)) && a.d === 1) add(fmtPlain(absF(a)));
        if (a.n < 0) add('-1');
      }
      if (!isZero(coeff(e.p, 0))) add(fmtPlain(absF(coeff(e.p, 0))));
    }
    add('2');
    add('3');
    fromE(eq.L);
    fromE(eq.R);
    if (eq.L.k === 'p' && eq.R.k === 'p') {
      const a = subF(coeff(eq.L.p, 1), coeff(eq.R.p, 1));
      if (!isZero(a) && !isOne(absF(a))) add(fmtPlain(absF(a)));
      const b = subF(coeff(eq.L.p, 0), coeff(eq.R.p, 0));
      if (!isZero(b)) add(fmtPlain(absF(b)));
    }
    return out.slice(0, 10);
  }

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

  function eqFromSides(L, R) {
    return { L: copyE(L), R: copyE(R) };
  }

  const STORY_PLAN = [
    { form: 'x-pow', n: 2, flavor: 'The fog climbs. x itself is raised. Take the matching root on both faces.' },
    { form: 'x-root', n: 2, flavor: 'A root sits on x. Raise both faces to peel it.' },
    { form: 'bin-pow', n: 2, flavor: 'The power covers a whole pack — (ax + b). Root both faces, then peel the leftover.' },
    { form: 'bin-root', n: 2, flavor: 'A root covers more than x. Square both faces to lift the nest.' },
    { form: 'bin-pow-exp', n: 2, wide: true, flavor: 'The square has already spilled: 4x² + 4x + 1 is (2x + 1)². Pack it back, then root.' },
    { form: 'bin-pow', n: 2, wide: true, flavor: 'The high lip. A binomial power. Root, or expand and pack — both faces stay equal until x stands alone.' },
  ];

  const HARD_PLAN = [
    { form: 'x-pow', n: 3, flavor: 'A cube on x. The matching root peels it.' },
    { form: 'root-exp', n: 2, flavor: 'A root over a spilled square. Pack the inside, and the root lifts.' },
    { form: 'bin-pow', n: 2, wide: true, negB: true, flavor: 'A binomial square with a shadow leftover. Principal root, then peel.' },
    { form: 'bin-pow-exp', n: 2, wide: true, flavor: 'Spill first: recognise the square, pack, then root.' },
    { form: 'bin-root', n: 2, wide: true, flavor: 'A root over a thicker pack. Square both faces.' },
    { form: 'bin-pow', n: 3, flavor: 'A cube over a binomial. Take the cube root on both faces.' },
  ];

  function pickInner(rng, spec, n, used) {
    const wide = !!spec.wide;
    const a = F(wide ? pick(rng, [2, 3]) : 1, 1);
    const k = F(pick(rng, n === 3 ? [2, 3, 4] : [2, 3, 4, 5]), 1);
    if (spec.form === 'x-pow') {
      const x = unusedX(rng, used, n === 3 ? [F(2, 1), F(3, 1), F(4, 1)] : [F(2, 1), F(3, 1), F(4, 1), F(5, 1), F(6, 1)]);
      return { a: F(1, 1), b: F(0, 1), x: x };
    }
    if (spec.form === 'x-root') {
      const x = powF(k, n);
      return { a: F(1, 1), b: F(0, 1), x: x };
    }
    if (spec.form === 'bin-root') {
      const kn = powF(k, n);
      let x = unusedX(rng, used, [F(1, 1), F(2, 1), F(3, 1), F(4, 1)]);
      let b = subF(kn, mulF(a, x));
      if (evalP(linearP(a, b), x).n <= 0) {
        x = F(1, 1);
        b = subF(kn, a);
      }
      return { a: a, b: b, x: x };
    }
    let x = unusedX(rng, used, [F(1, 1), F(2, 1), F(3, 1), F(4, 1), F(5, 1)]);
    let b = subF(k, mulF(a, x));
    if (spec.negB) {
      x = F(pick(rng, [3, 4, 5]), 1);
      b = F(-pick(rng, [1, 2]), 1);
    }
    if (isZero(b) || evalP(linearP(a, b), x).n <= 0) {
      x = F(1, 1);
      b = F(spec.negB ? -1 : (wide ? 1 : 2), 1);
    }
    return { a: a, b: b, x: x };
  }

  function fromPlan(rng, spec, used) {
    const n = spec.n || 2;
    const parts = pickInner(rng, spec, n, used);
    const inner = linearP(parts.a, parts.b);
    const x = parts.x;
    const innerAt = evalP(inner, x);
    let L;
    let R;
    if (spec.form === 'x-pow' || spec.form === 'bin-pow') {
      L = powE(poly(inner), n);
      R = poly(constP(powF(innerAt, n)));
    } else if (spec.form === 'x-root' || spec.form === 'bin-root') {
      L = rootE(poly(inner), n);
      R = poly(constP(nthRootF(innerAt, n) || innerAt));
    } else if (spec.form === 'bin-pow-exp') {
      L = poly(powP(inner, n));
      R = poly(constP(powF(innerAt, n)));
    } else if (spec.form === 'root-exp') {
      L = rootE(poly(powP(inner, n)), n);
      R = poly(constP(innerAt));
    } else {
      L = powE(poly(inner), n);
      R = poly(constP(powF(innerAt, n)));
    }
    const start = eqFromSides(L, R);
    const leftV = evalE(start.L, x);
    const rightV = evalE(start.R, x);
    if (!leftV || !rightV || !eqF(leftV, rightV) || !hasPowOrRoot(start) || innerAt.n <= 0) {
      used.push('2/1');
      return {
        start: eqFromSides(powE(poly(linearP(F(2, 1), F(2, 1))), 2), poly(constP(F(36, 1)))),
        x: F(2, 1),
        flavor: spec.flavor,
      };
    }
    used.push(x.n + '/' + x.d);
    return { start: start, x: F(x.n, x.d), flavor: spec.flavor };
  }

  function makeDeck(mode, seed) {
    const rng = rngFrom(seed || 1);
    const plan = mode === 'hard' ? HARD_PLAN : STORY_PLAN;
    const used = [];
    return plan.map(function (step) {
      return fromPlan(rng, step, used);
    });
  }

  function nextEndless(rng, nSolved, used) {
    const pool = nSolved < 5 ? STORY_PLAN : HARD_PLAN;
    const spec = Object.assign({}, pool[nSolved % pool.length], {
      flavor: 'The ridge does not wait. Raise, root, pack, or peel. Three false steps and the fog closes.',
    });
    return fromPlan(rng, spec, used);
  }

  return {
    rngFrom: rngFrom,
    F: F,
    fmtEq: fmtEq,
    fmtPlain: fmtPlain,
    copyEq: copyEq,
    isSolved: isSolved,
    solvedX: solvedX,
    dist: dist,
    hasPowOrRoot: hasPowOrRoot,
    applyOp: applyOp,
    parseVal: parseVal,
    opLabel: opLabel,
    hintValues: hintValues,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
    evalE: evalE,
  };
});
