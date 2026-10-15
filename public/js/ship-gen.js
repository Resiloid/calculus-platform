'use strict';
/**
 * Port shipments — integer expressions with a checkable next operation.
 * Cargo piles carry a good. Scalars (× ÷ ^) are bare numbers — never item × item.
 * Tokens: { kind:'num', n, good|null } | { kind:'op', op } | { kind:'lparen'|'rparen' }
 */
(function (root, factory) {
  const Gen = factory();
  if (typeof module === 'object' && module.exports) module.exports = Gen;
  else root.ShipGen = Gen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const GOODS = [
    { key: 'banana', name: 'banana', names: 'bananas' },
    { key: 'fish',   name: 'fish',   names: 'fish' },
    { key: 'apple',  name: 'apple',  names: 'apples' },
    { key: 'lemon',  name: 'lemon',  names: 'lemons' },
    { key: 'bread',  name: 'loaf',   names: 'loaves' },
    { key: 'shell',  name: 'shell',  names: 'shells' },
    { key: 'pot',    name: 'pot',    names: 'pots' },
    { key: 'rope',   name: 'rope',   names: 'ropes' },
    { key: 'coin',   name: 'coin',   names: 'coins' },
    { key: 'box',    name: 'crate',  names: 'crates' },
  ];

  const OP_LABEL = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };
  const OP_WORD  = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '^': 'raise to a power' };
  const MAX_N = 999;

  // c = cargo pile, s = bare scalar (never another item on × ÷ ^)
  const ORDERS1 = [
    ['c', '*', 's'],
    ['c', '*', 's', '+', 'c'],
    ['c', '+', 'c', '*', 's'],
    ['(', 'c', '+', 'c', ')', '*', 's'],
    ['c', '+', 'c', '^', 's'],
    ['c', '*', 's', '-', 'c'],
    ['s', '*', '(', 'c', '+', 'c', ')'],
    ['c', '^', 's', '+', 'c'],
    ['(', 'c', '-', 'c', ')', '+', 'c'],
    ['c', '+', '(', 'c', '-', 'c', ')', '*', 's'],
    ['(', 'c', '+', 'c', ')', '^', 's'],
    ['c', '*', 's', '+', 'c', '-', 'c'],
    ['(', 'c', '+', 'c', '*', 's', ')', '-', 'c'],
    ['c', '-', 'c', '*', 's'],
  ];

  const ORDERS2 = [
    ['c', '*', 's', '+', 'c', '*', 's', '-', 'c'],
    ['(', 'c', '+', 'c', ')', '*', 's', '+', 'c', '^', 's'],
    ['c', '+', 'c', '*', 's', '-', 'c', '+', 'c'],
    ['s', '*', '(', 'c', '+', 'c', ')', '-', 'c', '+', 'c'],
    ['c', '*', 's', '+', 'c', '-', 'c', '+', 'c', '*', 's'],
    ['(', 'c', '+', 'c', ')', '*', 's', '+', 'c', '*', 's', '-', 'c'],
    ['c', '+', 'c', '*', 's', '+', 'c', '*', 's', '-', 'c'],
    ['c', '*', 's', '+', '(', 'c', '-', 'c', ')', '*', 's', '+', 'c'],
    ['(', 'c', '+', 'c', '*', 's', ')', '+', 'c', '*', 's', '-', 'c', '+', 'c'],
    ['c', '+', 'c', '*', 's', '-', 'c', '+', 'c', '*', 's', '-', 'c', '+', 'c'],
    ['s', '*', '(', 'c', '+', 'c', ')', '+', 'c', '*', 's', '-', 'c', '+', 'c'],
    ['c', '*', 's', '+', 'c', '^', 's', '-', 'c', '+', 'c', '*', 's'],
  ];

  const RUSH = ORDERS1.filter(function (t) {
    const n = t.filter(x => x === '+' || x === '-' || x === '*' || x === '/' || x === '^').length;
    return n >= 2 && n <= 4;
  });

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function goodByKey(key) {
    return GOODS.find(g => g.key === key) || GOODS[9];
  }

  function noun(key, n) {
    const g = goodByKey(key);
    return n === 1 ? g.name : g.names;
  }

  function copyTok(t) {
    if (t.kind === 'num') return { kind: 'num', n: t.n, good: t.good || null };
    if (t.kind === 'op') return { kind: 'op', op: t.op };
    return { kind: t.kind };
  }

  function copyAll(tokens) {
    return tokens.map(copyTok);
  }

  function prec(op) {
    if (op === '^') return 3;
    if (op === '*' || op === '/') return 2;
    return 1;
  }

  function innermostSpan(tokens) {
    let bestLo = 0, bestHi = tokens.length, bestDepth = 0;
    const stack = [];
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].kind === 'lparen') stack.push(i);
      else if (tokens[i].kind === 'rparen' && stack.length) {
        const lo = stack.pop();
        const depth = stack.length + 1;
        if (depth > bestDepth) {
          bestDepth = depth;
          bestLo = lo + 1;
          bestHi = i;
        }
      }
    }
    return { lo: bestLo, hi: bestHi };
  }

  function findNextOp(tokens) {
    const span = innermostSpan(tokens);
    let bestI = -1, bestP = -1;
    for (let i = span.lo; i < span.hi; i++) {
      if (tokens[i].kind !== 'op') continue;
      const p = prec(tokens[i].op);
      if (p > bestP) {
        bestP = p;
        bestI = i;
      } else if (p === bestP && tokens[i].op === '^') {
        bestI = i;
      }
    }
    return bestI;
  }

  function compute(op, a, b) {
    if (op === '+') {
      const n = a + b;
      return n >= 0 && n <= MAX_N ? { ok: true, n: n } : { ok: false };
    }
    if (op === '-') {
      const n = a - b;
      return n >= 0 && n <= MAX_N ? { ok: true, n: n } : { ok: false };
    }
    if (op === '*') {
      const n = a * b;
      return n >= 0 && n <= MAX_N ? { ok: true, n: n } : { ok: false };
    }
    if (op === '/') {
      if (!b || a % b !== 0) return { ok: false };
      const n = a / b;
      return n >= 0 && n <= MAX_N && n === (n | 0) ? { ok: true, n: n } : { ok: false };
    }
    if (op === '^') {
      if (b < 2 || b > 4 || a < 2 || a > 12) return { ok: false };
      const n = Math.pow(a, b);
      if (!isFinite(n) || n !== (n | 0) || n < 0 || n > MAX_N) return { ok: false };
      return { ok: true, n: n };
    }
    return { ok: false };
  }

  function resultGood(op, left, right) {
    if (op === '*' || op === '/' || op === '^') return left.good || right.good || null;
    if (left.good && right.good && left.good !== right.good) return 'box';
    return left.good || right.good || null;
  }

  function unwrapParens(tokens) {
    let t = tokens;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i + 2 < t.length; i++) {
        if (t[i].kind === 'lparen' && t[i + 1].kind === 'num' && t[i + 2].kind === 'rparen') {
          t = t.slice(0, i).concat([t[i + 1]]).concat(t.slice(i + 3));
          changed = true;
          break;
        }
      }
    }
    return t;
  }

  function applyAt(tokens, i) {
    const left = tokens[i - 1], op = tokens[i], right = tokens[i + 1];
    if (!left || left.kind !== 'num' || !op || op.kind !== 'op' || !right || right.kind !== 'num') {
      return { ok: false };
    }
    const r = compute(op.op, left.n, right.n);
    if (!r.ok) return { ok: false };
    const next = tokens.slice(0, i - 1)
      .concat([{ kind: 'num', n: r.n, good: resultGood(op.op, left, right) }])
      .concat(tokens.slice(i + 2));
    return { ok: true, tokens: unwrapParens(next) };
  }

  function tryEval(tokens) {
    let t = copyAll(tokens);
    let guard = 0;
    while (t.some(x => x.kind === 'op')) {
      if (++guard > 32) return { ok: false };
      const i = findNextOp(t);
      if (i < 0) return { ok: false };
      const r = applyAt(t, i);
      if (!r.ok) return { ok: false };
      t = r.tokens;
    }
    const nums = t.filter(x => x.kind === 'num');
    if (nums.length !== 1) return { ok: false };
    if (nums[0].n < 0 || nums[0].n > MAX_N) return { ok: false };
    return { ok: true, n: nums[0].n, good: nums[0].good || null };
  }

  function inParenSpan(tokens, index) {
    let depth = 0;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].kind === 'lparen') depth++;
      else if (tokens[i].kind === 'rparen') depth--;
      if (i === index) return depth > 0;
    }
    return false;
  }

  function whyNot(tokens, opI) {
    const next = findNextOp(tokens);
    if (next < 0) return 'Nothing left to pack.';
    if (opI === next) return '';
    const op = tokens[opI] && tokens[opI].op;
    const nextOp = tokens[next].op;
    const nextIn = inParenSpan(tokens, next);
    const thisIn = inParenSpan(tokens, opI);
    if (nextIn && !thisIn) return 'Brackets first — finish what is inside ( ) before the outside.';
    if (prec(nextOp) > prec(op)) {
      if (nextOp === '^') return 'Powers first — do the exponent before ' + OP_LABEL[op] + '.';
      if (nextOp === '*' || nextOp === '/') return '× and ÷ come before + and −.';
      return 'Do ' + OP_LABEL[nextOp] + ' before ' + OP_LABEL[op] + '.';
    }
    return 'Same rank goes left to right. Do the leftmost ' + OP_LABEL[nextOp] + ' first.';
  }

  function adjacent(tokens, numI, opI) {
    return numI === opI - 1 || numI === opI + 1;
  }

  function randSlot(rng, slot, leftOp, rightOp) {
    if (slot === 's') {
      if (leftOp === '^') return 2 + Math.floor(rng() * 2);
      if (leftOp === '/') return 2 + Math.floor(rng() * 4);
      return 2 + Math.floor(rng() * 6);
    }
    if (rightOp === '^') return 2 + Math.floor(rng() * 4);
    return 2 + Math.floor(rng() * 8);
  }

  function fillTemplate(rng, template) {
    for (let attempt = 0; attempt < 120; attempt++) {
      const tokens = [];
      for (let i = 0; i < template.length; i++) {
        const t = template[i];
        if (t === 'c' || t === 's') {
          const n = randSlot(rng, t, template[i - 1], template[i + 1]);
          tokens.push({ kind: 'num', n: n, good: t === 's' ? null : pick(rng, GOODS).key });
        } else if (t === '(') tokens.push({ kind: 'lparen' });
        else if (t === ')') tokens.push({ kind: 'rparen' });
        else tokens.push({ kind: 'op', op: t });
      }
      const ev = tryEval(tokens);
      if (ev.ok) return { tokens: tokens, value: ev.n, good: ev.good };
    }
    return null;
  }

  function opCount(template) {
    return template.filter(t => t === '+' || t === '-' || t === '*' || t === '/' || t === '^').length;
  }

  function makePuzzle(rng, kind, index) {
    let template;
    if (kind === 'hard') {
      const pool = index < 3
        ? ORDERS2.filter(t => opCount(t) <= 5)
        : ORDERS2.filter(t => opCount(t) >= 4);
      template = index < ORDERS2.length ? ORDERS2[index] : pick(rng, pool.length ? pool : ORDERS2);
    } else if (kind === 'rush') {
      template = pick(rng, RUSH);
    } else if (index < ORDERS1.length) {
      template = ORDERS1[index];
    } else {
      template = pick(rng, ORDERS1);
    }
    const filled = fillTemplate(rng, template);
    if (!filled) {
      const fallback = fillTemplate(rng, ['c', '*', 's', '+', 'c']);
      if (!fallback) return null;
      return fallback;
    }
    return filled;
  }

  function makeDeck(kind, count, seed) {
    const rng = rngFrom(seed);
    const deck = [];
    let guard = 0;
    while (deck.length < count && guard < count * 24) {
      guard++;
      const pz = makePuzzle(rng, kind, deck.length);
      if (!pz) continue;
      deck.push(pz);
    }
    return { deck: deck };
  }

  function formatTerm(tok) {
    if (!tok.good) return String(tok.n);
    return tok.n + ' ' + noun(tok.good, tok.n);
  }

  function formatExpr(tokens) {
    let s = '';
    tokens.forEach(function (t, i) {
      const piece = t.kind === 'num' ? formatTerm(t)
        : t.kind === 'op' ? (OP_LABEL[t.op] || t.op)
        : t.kind === 'lparen' ? '('
        : t.kind === 'rparen' ? ')'
        : '';
      if (!piece) return;
      if (s && t.kind !== 'rparen' && tokens[i - 1] && tokens[i - 1].kind !== 'lparen') s += ' ';
      s += piece;
    });
    return s;
  }

  function done(tokens) {
    const nums = tokens.filter(t => t.kind === 'num');
    return nums.length === 1 && !tokens.some(t => t.kind === 'op');
  }

  return {
    GOODS: GOODS,
    OP_LABEL: OP_LABEL,
    OP_WORD: OP_WORD,
    MAX_N: MAX_N,
    rngFrom: rngFrom,
    pick: pick,
    noun: noun,
    goodByKey: goodByKey,
    copyAll: copyAll,
    prec: prec,
    findNextOp: findNextOp,
    applyAt: applyAt,
    tryEval: tryEval,
    whyNot: whyNot,
    adjacent: adjacent,
    makePuzzle: makePuzzle,
    makeDeck: makeDeck,
    formatTerm: formatTerm,
    formatExpr: formatExpr,
    done: done,
    opCount: opCount,
  };
});
