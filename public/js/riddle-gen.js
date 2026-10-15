'use strict';
/**
 * Riddler Beyond the Mists — word problems → linear or quadratic equations.
 * Syllabus: 4.word-problems (eq-words)
 */
(function (root, factory) {
  const RiddleGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = RiddleGen;
  else root.RiddleGen = RiddleGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const NOUNS = ['apples', 'coins', 'lanterns', 'stones', 'crates', 'sheep', 'vials', 'reeds', 'beads', 'pears'];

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

  function poly(c, x, x2) {
    return { c: c || 0, x: x || 0, x2: x2 || 0 };
  }
  function addP(a, b) { return poly(a.c + b.c, a.x + b.x, a.x2 + b.x2); }
  function subP(a, b) { return poly(a.c - b.c, a.x - b.x, a.x2 - b.x2); }
  function scaleP(a, n) { return poly(a.c * n, a.x * n, a.x2 * n); }
  function eqP(a, b) { return a.c === b.c && a.x === b.x && a.x2 === b.x2; }
  function isZeroP(p) { return !p.c && !p.x && !p.x2; }
  function isConst(p) { return p.x === 0 && p.x2 === 0; }
  function isX2(p) { return p.x2 === 1 && p.x === 0 && p.c === 0; }

  function mulP(a, b) {
    if (a.x2 && (b.x || b.x2)) return null;
    if (b.x2 && (a.x || a.x2)) return null;
    return poly(
      a.c * b.c,
      a.c * b.x + a.x * b.c,
      a.c * b.x2 + a.x * b.x + a.x2 * b.c
    );
  }

  function divP(a, n) {
    if (!n) return null;
    if (a.c % n || a.x % n || a.x2 % n) return null;
    return poly(a.c / n, a.x / n, a.x2 / n);
  }

  function asSquareBinom(p) {
    if (p.x2 !== 1) return null;
    if (p.x % 2 !== 0) return null;
    const a = p.x / 2;
    if (p.c !== a * a) return null;
    return a;
  }

  function isPerfSq(n) {
    if (n < 0) return false;
    const r = Math.round(Math.sqrt(n));
    return r * r === n;
  }

  function minus(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }

  function fmtPoly(p) {
    const parts = [];
    if (p.x2) {
      if (p.x2 === 1) parts.push('x²');
      else if (p.x2 === -1) parts.push('−x²');
      else parts.push(minus(p.x2) + 'x²');
    }
    if (p.x) {
      const term = p.x === 1 ? 'x' : p.x === -1 ? '−x' : minus(p.x) + 'x';
      if (!parts.length) parts.push(term);
      else parts.push(p.x < 0 ? ' − ' + (p.x === -1 ? 'x' : Math.abs(p.x) + 'x') : ' + ' + (p.x === 1 ? 'x' : p.x + 'x'));
    }
    if (p.c || !parts.length) {
      if (!parts.length) parts.push(minus(p.c));
      else parts.push(p.c < 0 ? ' − ' + Math.abs(p.c) : ' + ' + p.c);
    }
    return parts.join('');
  }

  function fmtEq(eq) {
    return fmtPoly(eq.L) + ' = ' + fmtPoly(eq.R);
  }

  function copyEq(eq) {
    return { L: poly(eq.L.c, eq.L.x, eq.L.x2), R: poly(eq.R.c, eq.R.x, eq.R.x2) };
  }

  function parseTokens(tokens) {
    let i = 0;
    function peek() { return tokens[i] || null; }
    function eat() { return tokens[i++]; }
    function fail() { return null; }

    function parsePrimary() {
      const t = peek();
      if (!t) return fail();
      if (t.type === 'num') { eat(); return poly(t.n, 0, 0); }
      if (t.type === 'x') { eat(); return poly(0, 1, 0); }
      if (t.type === 'lp') {
        eat();
        const inner = parseExpr();
        if (!inner || !peek() || peek().type !== 'rp') return fail();
        eat();
        return inner;
      }
      return fail();
    }

    function parseUnary() {
      const t = peek();
      if (t && t.type === 'op' && t.op === '-') {
        eat();
        const v = parseUnary();
        return v ? scaleP(v, -1) : fail();
      }
      return parsePrimary();
    }

    function parsePower() {
      const v = parseUnary();
      if (!v) return fail();
      if (peek() && peek().type === 'pow2') {
        eat();
        return mulP(v, v);
      }
      return v;
    }

    function parseTerm() {
      let v = parsePower();
      if (!v) return fail();
      while (peek()) {
        const t = peek();
        if (t.type === 'op' && (t.op === '*' || t.op === '/')) {
          const op = eat().op;
          const r = parsePower();
          if (!r) return fail();
          if (op === '*') {
            v = mulP(v, r);
            if (!v) return fail();
          } else {
            if (!isConst(r) || !r.c) return fail();
            v = divP(v, r.c);
            if (!v) return fail();
          }
        } else if (t.type === 'num' || t.type === 'x' || t.type === 'lp') {
          const r = parsePower();
          if (!r) return fail();
          v = mulP(v, r);
          if (!v) return fail();
        } else break;
      }
      return v;
    }

    function parseExpr() {
      let v = parseTerm();
      if (!v) return fail();
      while (peek() && peek().type === 'op' && (peek().op === '+' || peek().op === '-')) {
        const op = eat().op;
        const r = parseTerm();
        if (!r) return fail();
        v = op === '+' ? addP(v, r) : subP(v, r);
      }
      return v;
    }

    const left = parseExpr();
    if (!left) return null;
    if (!peek() || peek().type !== 'op' || peek().op !== '=') return null;
    eat();
    const right = parseExpr();
    if (!right || peek()) return null;
    return { L: left, R: right };
  }

  function diffOf(eq) {
    return subP(eq.L, eq.R);
  }

  function matchesTarget(eq, target) {
    const d = diffOf(eq);
    return eqP(d, target) || eqP(d, scaleP(target, -1));
  }

  function applyOp(eq, kind, n) {
    const next = copyEq(eq);
    if (kind === 'add') {
      next.L.c += n; next.R.c += n;
      return next;
    }
    if (kind === 'sub') {
      next.L.c -= n; next.R.c -= n;
      return next;
    }
    if (kind === 'mul') {
      if (!n) return null;
      next.L = scaleP(next.L, n);
      next.R = scaleP(next.R, n);
      return next;
    }
    if (kind === 'div') {
      if (!n) return null;
      const L = divP(next.L, n);
      const R = divP(next.R, n);
      if (!L || !R) return null;
      next.L = L; next.R = R;
      return next;
    }
    if (kind === 'sqrt') {
      if (isX2(next.L) && isConst(next.R) && isPerfSq(next.R.c)) {
        return { L: poly(0, 1, 0), R: poly(Math.round(Math.sqrt(next.R.c)), 0, 0) };
      }
      if (isX2(next.R) && isConst(next.L) && isPerfSq(next.L.c)) {
        return { L: poly(Math.round(Math.sqrt(next.L.c)), 0, 0), R: poly(0, 1, 0) };
      }
      const aL = asSquareBinom(next.L);
      if (aL != null && isConst(next.R) && isPerfSq(next.R.c)) {
        return { L: poly(aL, 1, 0), R: poly(Math.round(Math.sqrt(next.R.c)), 0, 0) };
      }
      const aR = asSquareBinom(next.R);
      if (aR != null && isConst(next.L) && isPerfSq(next.L.c)) {
        return { L: poly(Math.round(Math.sqrt(next.L.c)), 0, 0), R: poly(aR, 1, 0) };
      }
      return null;
    }
    return null;
  }

  function solvedX(eq) {
    if (eq.L.x2 || eq.R.x2) return null;
    if (eq.L.x === 1 && eq.L.c === 0 && eq.R.x === 0) return eq.R.c;
    if (eq.R.x === 1 && eq.R.c === 0 && eq.L.x === 0) return eq.L.c;
    return null;
  }

  function isSolved(eq, answer) {
    const x = solvedX(eq);
    return x != null && x === answer;
  }

  function dist(eq, answer) {
    const x = solvedX(eq);
    if (x === answer) return 0;
    const d = diffOf(eq);
    return Math.abs(d.c) + Math.abs(d.x) + Math.abs(d.x2) * 2;
  }

  function T(text) { return { t: text }; }
  function B(text, value) { return { bit: true, text: text, value: value }; }

  function finish(kind, noun, answer, parts, target, hint, values) {
    const seen = {};
    values.forEach(function (n) { seen[n] = 1; });
    const decoys = [];
    [answer + 1, answer - 1, 1, 10, 12].forEach(function (n) {
      if (n > 0 && !seen[n] && decoys.length < 2) {
        decoys.push(n);
        seen[n] = 1;
      }
    });
    return {
      kind: kind,
      noun: noun,
      unknown: 'x of ' + noun,
      answer: answer,
      parts: parts,
      target: target,
      hint: hint,
      values: values,
      decoys: decoys,
    };
  }

  function leftover(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
    const a = pick(rng, [2, 3, 4, 5, 6, 7, 8]);
    const b = x + a;
    return finish('linear', noun, x, [
      T('A crate holds '), B(String(b), b), T(' '), B(noun, b),
      T('. '), B(String(a), a), T(' are taken. The rest is the wanderer’s share. How many '),
      T(noun), T(' does the wanderer hold?'),
    ], poly(a - b, 1, 0), 'x + ' + a + ' = ' + b, [a, b]);
  }

  function twiceLeft(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [2, 3, 4, 5, 6, 7, 8]);
    const a = pick(rng, [2, 3, 4, 5, 6, 8]);
    const b = 2 * x + a;
    return finish('linear', noun, x, [
      T('A stall has '), B(String(b), b), T(' '), B(noun, b),
      T('. After selling '), B(String(a), a),
      T(', twice the wanderer’s pack remains. How many '), T(noun), T(' in that pack?'),
    ], poly(a - b, 2, 0), '2x + ' + a + ' = ' + b, [2, a, b]);
  }

  function timesPack(rng) {
    const noun = pick(rng, NOUNS);
    const a = pick(rng, [2, 3, 4, 5, 6]);
    const x = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    const b = a * x;
    return finish('linear', noun, x, [
      T(''), B(String(a), a), T(' equal packs hold '), B(String(b), b), T(' '), B(noun, b),
      T(' in all. How many in one pack?'),
    ], poly(-b, a, 0), a + 'x = ' + b, [a, b]);
  }

  function twoShares(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    const a = pick(rng, [2, 3, 4, 5, 6]);
    const b = 2 * x + a;
    return finish('linear', noun, x, [
      T('The wanderer holds some '), T(noun), T('. A merchant holds '),
      B(String(a), a), T(' more. Together they hold '),
      B(String(b), b), T(' '), B(noun, b), T('. How many does the wanderer hold?'),
    ], poly(a - b, 2, 0), 'x + (x + ' + a + ') = ' + b, [a, b, 2]);
  }

  function years(rng) {
    const noun = pick(rng, ['winters', 'summers', 'seasons']);
    const x = pick(rng, [8, 9, 10, 11, 12, 14, 16]);
    const a = pick(rng, [2, 3, 4, 5, 6, 7]);
    const b = x + a;
    return finish('linear', noun, x, [
      T('In '), B(String(a), a), T(' '), B(noun, a),
      T(' the wanderer will have seen '), B(String(b), b),
      T('. How many '), T(noun), T(' has the wanderer seen now?'),
    ], poly(a - b, 1, 0), 'x + ' + a + ' = ' + b, [a, b]);
  }

  function merchantMore(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [4, 5, 6, 7, 8, 9, 10]);
    const a = pick(rng, [3, 4, 5, 6, 7, 8]);
    const b = x + a;
    return finish('linear', noun, x, [
      T('A merchant has '), B(String(a), a), T(' more '), B(noun, a),
      T(' than the wanderer, and holds '), B(String(b), b),
      T(' in all. How many '), T(noun), T(' does the wanderer hold?'),
    ], poly(a - b, 1, 0), 'x + ' + a + ' = ' + b, [a, b]);
  }

  function twiceIs(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    const b = 2 * x;
    return finish('linear', noun, x, [
      T(''), B('Twice', 2), T(' the wanderer’s '), T(noun), T(' is '),
      B(String(b), b), T('. How many '), T(noun), T(' does the wanderer hold?'),
    ], poly(-b, 2, 0), '2x = ' + b, [2, b]);
  }

  function squareArea(rng) {
    const noun = pick(rng, ['paces', 'tiles', 'flags']);
    const x = pick(rng, [3, 4, 5, 6, 7, 8, 9]);
    const n = x * x;
    return finish('quad', noun, x, [
      T('A square fog-garden covers '), B(String(n), n), T(' '), B(noun, n),
      T('. What is one side?'),
    ], poly(-n, 0, 1), 'x² = ' + n, [n]);
  }

  function squareTimes(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [3, 4, 5, 6, 7, 8]);
    const n = x * x;
    return finish('quad', noun, x, [
      T('A banner is tiled in a square of '), B(noun, n), T(', '),
      B(String(n), n), T(' tiles in all. How many along one edge?'),
    ], poly(-n, 0, 1), 'x · x = ' + n, [n]);
  }

  function borderedSquare(rng) {
    const noun = pick(rng, ['paces', 'tiles']);
    const a = pick(rng, [1, 2, 3, 4]);
    const x = pick(rng, [2, 3, 4, 5, 6]);
    const side = x + a;
    const n = side * side;
    return finish('quad', noun, x, [
      T('A square plot of side x, then a rim of '), B(String(a), a),
      T(' on the far edge, covers '), B(String(n), n), T(' '), B(noun, n),
      T('. What is x?'),
    ], poly(a * a - n, 2 * a, 1), '(x + ' + a + ')² = ' + n, [a, n]);
  }

  function twoSquares(rng) {
    const noun = pick(rng, NOUNS);
    const x = pick(rng, [2, 3, 4, 5, 6]);
    const n = 2 * x * x;
    return finish('quad', noun, x, [
      T('Two identical square crates hold '), B(String(n), n), T(' '), B(noun, n),
      T(' together. How many '), T(noun), T(' along one edge of one crate?'),
    ], poly(-n, 0, 2), '2x² = ' + n, [2, n]);
  }

  const LINEAR = [leftover, twiceLeft, timesPack, twoShares, years, merchantMore, twiceIs];
  const QUAD = [squareArea, squareTimes, borderedSquare, twoSquares];

  function usedKey(p) {
    return p.kind + ':' + p.unknown + ':' + p.answer + ':' + p.hint;
  }

  function makeOne(rng, used, forceKind) {
    const kind = forceKind || pick(rng, ['linear', 'linear', 'linear', 'quad']);
    const pool = kind === 'quad' ? QUAD : LINEAR;
    let guard = 0;
    while (guard++ < 18) {
      const p = pick(rng, pool)(rng);
      const k = usedKey(p);
      if (used.indexOf(k) >= 0) continue;
      used.push(k);
      return p;
    }
    return pick(rng, pool)(rng);
  }

  function makeDeck(seed) {
    const rng = rngFrom(seed || 1);
    const used = [];
    return ['linear', 'linear', 'quad', 'linear', 'linear', 'quad'].map(function (k) {
      return makeOne(rng, used, k);
    });
  }

  function nextEndless(rng, nSolved, used) {
    const kind = nSolved % 5 === 4 ? 'quad' : 'linear';
    return makeOne(rng, used, kind);
  }

  function tokenLabel(tok) {
    if (tok.type === 'x') return 'x';
    if (tok.type === 'num') return minus(tok.n);
    if (tok.type === 'op') {
      if (tok.op === '*') return '×';
      if (tok.op === '/') return '÷';
      if (tok.op === '-') return '−';
      return tok.op;
    }
    if (tok.type === 'lp') return '(';
    if (tok.type === 'rp') return ')';
    if (tok.type === 'pow2') return '²';
    return '?';
  }

  return {
    rngFrom: rngFrom,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
    parseTokens: parseTokens,
    matchesTarget: matchesTarget,
    applyOp: applyOp,
    fmtEq: fmtEq,
    fmtPoly: fmtPoly,
    copyEq: copyEq,
    isSolved: isSolved,
    solvedX: solvedX,
    dist: dist,
    tokenLabel: tokenLabel,
    poly: poly,
    diffOf: diffOf,
  };
});
