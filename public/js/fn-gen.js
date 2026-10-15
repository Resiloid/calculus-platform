'use strict';
/**
 * Mapwright’s Tower — functions (notation through inverse).
 */
(function (root, factory) {
  const FnGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = FnGen;
  else root.FnGen = FnGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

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

  function fmtLin(m, b) {
    let s = '';
    if (m === 0) s = uminus(b);
    else if (m === 1) s = 'x';
    else if (m === -1) s = '−x';
    else s = uminus(m) + 'x';
    if (m !== 0 && b) s += (b < 0 ? ' − ' + uminus(-b) : ' + ' + uminus(b));
    if (m === 0 && !b && b !== 0) s = '0';
    return s;
  }

  function fmtQuad(a, b, c) {
    const parts = [];
    if (a === 1) parts.push('x²');
    else if (a === -1) parts.push('−x²');
    else parts.push(uminus(a) + 'x²');
    if (b) {
      if (b === 1) parts.push(' + x');
      else if (b === -1) parts.push(' − x');
      else parts.push((b < 0 ? ' − ' : ' + ') + uminus(Math.abs(b)) + 'x');
    }
    if (c) parts.push((c < 0 ? ' − ' : ' + ') + uminus(Math.abs(c)));
    return parts.join('');
  }

  function fmtSet(arr) {
    return '{' + arr.map(uminus).join(', ') + '}';
  }

  function uniq(arr) {
    const seen = {};
    const out = [];
    arr.forEach(function (n) {
      const k = String(n);
      if (seen[k]) return;
      seen[k] = 1;
      out.push(n);
    });
    return out;
  }

  function six(rng, correct, fakes) {
    const pool = [correct].concat(fakes);
    const seen = {};
    const out = [];
    pool.forEach(function (c) {
      if (!c || seen[c.id] || seen['L' + c.label]) return;
      seen[c.id] = 1;
      seen['L' + c.label] = 1;
      out.push(c);
    });
    while (out.length < 6) {
      const n = iri(rng, -9, 9);
      const id = 'z' + n + out.length;
      const label = uminus(n);
      if (seen['L' + label]) continue;
      seen['L' + label] = 1;
      out.push({ id: id, label: label });
    }
    return shuffle(rng, out.slice(0, 6));
  }

  function pack(kind, prompt, writing, socketLab, choices, answer, extra) {
    extra = extra || {};
    return {
      kind: kind,
      key: extra.key || (kind + ':' + answer + ':' + writing),
      prompt: prompt,
      writing: writing || '',
      graph: extra.graph || null,
      socketLab: socketLab,
      choices: choices,
      answer: answer,
      flavor: extra.flavor || prompt,
      okMsg: extra.okMsg || 'That writing holds.',
      badMsg: extra.badMsg || 'That is not this mapping.',
    };
  }

  function makeNotation(rng, hard) {
    const m = iri(rng, hard ? 2 : 1, hard ? 6 : 4);
    const b = iri(rng, hard ? -5 : 1, hard ? 5 : 5);
    const rule = fmtLin(m, b);
    const correct = 'f(x) = ' + rule;
    const choices = six(rng, { id: 'ok', label: correct }, [
      { id: 'eq', label: rule + ' = y' },
      { id: 'bare', label: rule },
      { id: 'f', label: 'f = ' + rule },
      { id: 'fx', label: 'fx = ' + rule },
      { id: 'g', label: 'x ↦ ' + fmtLin(m + 1, b) },
      { id: 'w', label: 'f(x) = ' + fmtLin(m, b + (b > 0 ? 1 : -1) || 1) },
    ]);
    const add = b < 0 ? 'subtract ' + uminus(-b) : 'add ' + uminus(b);
    return pack('fn-notation',
      'The Mapwright’s rule: multiply the in-arrow by ' + uminus(m) + ', then ' + add + '. Seat the writing that names this as a function of x.',
      'Name the arrow.',
      'the writing',
      choices, 'ok',
      { key: 'n' + m + ',' + b, flavor: 'Function notation writes the rule as f(x) = …, not as a bare equation.', okMsg: 'f(x) names the rule. A bare pile or “f = …” is not that writing.', badMsg: 'That is not function notation for this rule.' });
  }

  function makeEval(rng, hard) {
    const m = iri(rng, hard ? -5 : -3, hard ? 5 : 4) || 2;
    const b = iri(rng, hard ? -6 : -3, hard ? 6 : 5);
    const x = iri(rng, hard ? -6 : -3, hard ? 6 : 5);
    const y = m * x + b;
    const writing = 'f(x) = ' + fmtLin(m, b);
    const fakes = [
      { id: 'x', label: uminus(x) },
      { id: 'm', label: uminus(m) },
      { id: 'mx', label: uminus(m * x) },
      { id: 'yp', label: uminus(y + (m > 0 ? m : -m) || y + 1) },
      { id: 'ym', label: uminus(y - m || y + 2) },
      { id: 'xb', label: uminus(x + b) },
    ];
    const choices = six(rng, { id: 'ok', label: uminus(y) }, fakes);
    return pack('fn-eval',
      'Seat f(' + uminus(x) + '). Plug the in-arrow into the rule.',
      writing,
      'f(' + uminus(x) + ')',
      choices, 'ok',
      { key: 'e' + m + ',' + b + ',' + x, graph: { type: 'line', m: m, b: b, markX: x, markY: y }, okMsg: 'f(' + uminus(x) + ') = ' + uminus(y) + '.', badMsg: 'That is not the out-arrow.' });
  }

  function makeDomain(rng, hard) {
    const mode = iri(rng, 0, hard ? 3 : 2);
    let writing, answer, label, fakes, prompt;
    if (mode === 0) {
      const c = iri(rng, hard ? -4 : -2, hard ? 4 : 3) || 2;
      writing = 'f(x) = 1 / (x − ' + uminus(c) + ')';
      label = 'x ≠ ' + uminus(c);
      answer = 'ok';
      fakes = [
        { id: 'ge', label: 'x ≥ ' + uminus(c) },
        { id: 'eq', label: 'x = ' + uminus(c) },
        { id: 'r', label: 'ℝ' },
        { id: 'n', label: 'ℕ' },
        { id: 'o', label: 'x ≠ ' + uminus(c + 1) },
      ];
      prompt = 'The in-arrow cannot make the pile under the bar vanish. Seat the domain.';
    } else if (mode === 1) {
      const c = iri(rng, hard ? -3 : 0, hard ? 3 : 4);
      writing = 'f(x) = √(x − ' + uminus(c) + ')';
      label = 'x ≥ ' + uminus(c);
      answer = 'ok';
      fakes = [
        { id: 'gt', label: 'x > ' + uminus(c) },
        { id: 'ne', label: 'x ≠ ' + uminus(c) },
        { id: 'r', label: 'ℝ' },
        { id: 'le', label: 'x ≤ ' + uminus(c) },
        { id: 'nn', label: 'x ≥ 0' },
      ];
      prompt = 'A principal root needs a non-negative nest. Seat the domain.';
    } else if (mode === 2) {
      writing = 'f(x) = ' + fmtLin(iri(rng, 1, 3), iri(rng, -2, 3));
      label = 'ℝ';
      answer = 'ok';
      fakes = [
        { id: 'n', label: 'ℕ' },
        { id: 'z', label: 'ℤ' },
        { id: 'nn', label: 'x ≥ 0' },
        { id: 'ne', label: 'x ≠ 0' },
        { id: 'p', label: '{1, 2, 3}' },
      ];
      prompt = 'A linear rule takes every real in-arrow. Seat the domain.';
    } else {
      const a = iri(rng, 1, 3);
      writing = 'f(x) = 1 / (x² − ' + uminus(a * a) + ')';
      label = 'x ≠ ±' + uminus(a);
      answer = 'ok';
      fakes = [
        { id: 'one', label: 'x ≠ ' + uminus(a) },
        { id: 'z', label: 'x ≠ 0' },
        { id: 'r', label: 'ℝ' },
        { id: 'ge', label: 'x ≥ ' + uminus(a) },
        { id: 'pm', label: 'x ≠ ±' + uminus(a + 1) },
      ];
      prompt = 'The nest under the bar is a difference of squares. Seat the domain.';
    }
    const choices = six(rng, { id: 'ok', label: label }, fakes);
    return pack('fn-domain', prompt, writing, 'domain', choices, answer, {
      key: 'd' + writing,
      okMsg: 'Those are the allowed in-arrows.',
      badMsg: 'That set is not the domain.',
    });
  }

  function makeCodomain(rng, hard) {
    const a = hard ? [0, 1, 2, 3, 4] : [1, 2, 3];
    const m = iri(rng, 1, hard ? 3 : 2);
    const b = iri(rng, 0, hard ? 3 : 2);
    const img = uniq(a.map(function (x) { return m * x + b; })).sort(function (p, q) { return p - q; });
    const B = uniq(img.concat([img[0] - 1, img[img.length - 1] + 2])).sort(function (p, q) { return p - q; });
    const writing = 'f: ' + fmtSet(a) + ' → ' + fmtSet(B);
    const rule = 'f(x) = ' + fmtLin(m, b);
    const choices = six(rng, { id: 'ok', label: fmtSet(B) }, [
      { id: 'rng', label: fmtSet(img) },
      { id: 'dom', label: fmtSet(a) },
      { id: 'r', label: 'ℝ' },
      { id: 'z', label: 'ℤ' },
      { id: 'fat', label: fmtSet(B.concat([9]).sort(function (p, q) { return p - q; })) },
    ]);
    return pack('fn-codomain',
      rule + '. The second set in f: A → B is declared, even if some of B never lands. Seat the codomain.',
      writing,
      'codomain B',
      choices, 'ok',
      { key: 'c' + m + ',' + b + a.join(''), okMsg: 'B is named in the arrow, whether or not every member is hit.', badMsg: 'That is not the declared landing set.' });
  }

  function makeRange(rng, hard) {
    const a = hard ? [-2, -1, 0, 1, 2] : [0, 1, 2, 3];
    const mode = rng() < 0.5 ? 'lin' : 'sq';
    let rule, img, writing, B;
    if (mode === 'lin') {
      const m = iri(rng, 1, hard ? 3 : 2);
      const b = iri(rng, 0, 3);
      rule = 'f(x) = ' + fmtLin(m, b);
      img = uniq(a.map(function (x) { return m * x + b; })).sort(function (p, q) { return p - q; });
      B = uniq(img.concat([img[img.length - 1] + 2])).sort(function (p, q) { return p - q; });
      writing = 'f: ' + fmtSet(a) + ' → ' + fmtSet(B);
    } else {
      rule = 'f(x) = x²';
      img = uniq(a.map(function (x) { return x * x; })).sort(function (p, q) { return p - q; });
      B = uniq(img.concat([9])).sort(function (p, q) { return p - q; });
      writing = 'f: ' + fmtSet(a) + ' → ' + fmtSet(B);
    }
    const choices = six(rng, { id: 'ok', label: fmtSet(img) }, [
      { id: 'B', label: fmtSet(B) },
      { id: 'A', label: fmtSet(a) },
      { id: 'r', label: 'ℝ' },
      { id: 'pos', label: fmtSet(img.filter(function (n) { return n > 0; })) },
      { id: 'fat', label: fmtSet(uniq(img.concat([0, 1])).sort(function (p, q) { return p - q; })) },
    ]);
    return pack('fn-range',
      rule + '. Seat the image — the out-arrows that actually land, not the declared B.',
      writing,
      'range / image',
      choices, 'ok',
      { key: 'r' + mode + a.join(',') + img.join(','), okMsg: 'The image is what actually lands.', badMsg: 'That is not the range of this mapping.' });
  }

  function makeLinear(rng, hard) {
    const m = iri(rng, hard ? -5 : -3, hard ? 5 : 4);
    const b = iri(rng, hard ? -6 : -3, hard ? 6 : 4);
    const writing = 'f(x) = ' + fmtLin(m, b);
    const ask = rng() < 0.5 ? 'slope' : 'intercept';
    if (ask === 'slope') {
      const choices = six(rng, { id: 'ok', label: uminus(m) }, [
        { id: 'b', label: uminus(b) },
        { id: 'mb', label: uminus(m + b) },
        { id: 'nm', label: uminus(-m) },
        { id: '1', label: '1' },
        { id: '0', label: '0' },
      ]);
      return pack('fn-linear',
        'A linear mapping is f(x) = mx + k. Seat the slope m.',
        writing, 'm', choices, 'ok',
        { key: 'ls' + m + ',' + b, graph: { type: 'line', m: m, b: b }, okMsg: 'The slope is ' + uminus(m) + '.', badMsg: 'That is not the slope.' });
    }
    const choices = six(rng, { id: 'ok', label: uminus(b) }, [
      { id: 'm', label: uminus(m) },
      { id: 'nm', label: uminus(-b || 1) },
      { id: '0', label: '0' },
      { id: 'y1', label: uminus(m + b) },
      { id: 'x0', label: uminus(-b) },
    ]);
    return pack('fn-linear',
      'A linear mapping is f(x) = mx + k. Seat the y-intercept (the out-arrow when x = 0).',
      writing, 'f(0)', choices, 'ok',
      { key: 'li' + m + ',' + b, graph: { type: 'line', m: m, b: b }, okMsg: 'f(0) = ' + uminus(b) + '.', badMsg: 'That is not the intercept.' });
  }

  function makeQuad(rng, hard) {
    const a = (rng() < 0.5 ? 1 : -1) * iri(rng, 1, hard ? 2 : 1);
    const b = iri(rng, hard ? -4 : -2, hard ? 4 : 2);
    const c = iri(rng, hard ? -4 : -2, hard ? 4 : 3);
    const writing = 'f(x) = ' + fmtQuad(a, b, c);
    const mode = iri(rng, 0, 1);
    if (mode === 0) {
      const opens = a > 0 ? 'opens up' : 'opens down';
      const choices = six(rng, { id: 'ok', label: opens }, [
        { id: 'o', label: a > 0 ? 'opens down' : 'opens up' },
        { id: 'line', label: 'a straight line' },
        { id: 'flat', label: 'constant' },
        { id: 'left', label: 'opens left' },
        { id: 'right', label: 'opens right' },
      ]);
      return pack('fn-quad',
        'A quadratic mapping is f(x) = ax² + bx + c. The sign of a decides the bowl. Seat how this graph opens.',
        writing, 'the bowl', choices, 'ok',
        { key: 'qo' + a + ',' + b + ',' + c, graph: { type: 'quad', a: a, b: b, c: c }, okMsg: 'a is ' + uminus(a) + ', so the bowl ' + opens + '.', badMsg: 'That is not this parabola.' });
    }
    const vx = a ? -b / (2 * a) : 0;
    const vxLab = (vx === Math.round(vx)) ? uminus(vx) : uminus(-b) + ' / ' + uminus(2 * a);
    const fakes = [
      { id: 'b', label: uminus(b) },
      { id: 'nb', label: uminus(-b) },
      { id: 'c', label: uminus(c) },
      { id: '2a', label: uminus(2 * a) },
      { id: 'h', label: uminus(b / 2 || 1) },
    ];
    const choices = six(rng, { id: 'ok', label: vxLab }, fakes);
    return pack('fn-quad',
      'The vertex sits at x = −b / (2a). Seat that in-arrow.',
      writing, 'vertex x', choices, 'ok',
      { key: 'qv' + a + ',' + b + ',' + c, graph: { type: 'quad', a: a, b: b, c: c }, okMsg: 'The axis is x = ' + vxLab + '.', badMsg: 'That is not the vertex in-arrow.' });
  }

  function makeGraph(rng, hard) {
    const m = iri(rng, hard ? -3 : -2, hard ? 3 : 2) || 1;
    const b = iri(rng, hard ? -3 : -2, hard ? 3 : 2);
    const xs = [];
    for (let t = 0; t < 8; t++) {
      const x = iri(rng, -4, 4);
      if (xs.indexOf(x) < 0) xs.push(x);
    }
    const on = [];
    xs.forEach(function (x) {
      const y = m * x + b;
      if (y >= -4 && y <= 4) on.push({ x: x, y: y });
    });
    if (!on.length) on.push({ x: 0, y: b });
    const hit = pick(rng, on);
    const fakes = [];
    const used = {};
    used[hit.x + ',' + hit.y] = 1;
    let guard = 0;
    while (fakes.length < 5 && guard < 40) {
      guard += 1;
      const x = iri(rng, -4, 4);
      const y = iri(rng, -4, 4);
      const k = x + ',' + y;
      if (used[k]) continue;
      if (m * x + b === y) continue;
      used[k] = 1;
      fakes.push({ id: 'p' + k, label: '(' + uminus(x) + ', ' + uminus(y) + ')' });
    }
    const choices = six(rng, { id: 'ok', label: '(' + uminus(hit.x) + ', ' + uminus(hit.y) + ')' }, fakes);
    const writing = 'f(x) = ' + fmtLin(m, b);
    return pack('fn-graph',
      'The parchment draws y = f(x). Seat a lattice point that lies on the graph.',
      writing, 'a point on the graph', choices, 'ok',
      { key: 'g' + m + ',' + b + ',' + hit.x, graph: { type: 'line', m: m, b: b, markX: hit.x, markY: hit.y }, okMsg: 'That pair is (x, f(x)).', badMsg: 'That point is off the graph.' });
  }

  function makeTransform(rng, hard) {
    const h = iri(rng, hard ? -4 : -3, hard ? 4 : 3) || 2;
    const k = iri(rng, hard ? -4 : -3, hard ? 4 : 3) || 1;
    const base = rng() < 0.5 ? 'x²' : '|x|';
    const writing = 'g(x) = ' + (base === 'x²' ? '(x − (' + uminus(h) + '))²' : '|' + 'x − (' + uminus(h) + ')|') + (k ? (k < 0 ? ' − ' + uminus(-k) : ' + ' + uminus(k)) : '');
    const nice = 'g(x) = ' + (base === 'x²' ? (h === 0 ? 'x²' : '(x ' + (h < 0 ? '+ ' + uminus(-h) : '− ' + uminus(h)) + ')²') : (h === 0 ? '|x|' : '|x ' + (h < 0 ? '+ ' + uminus(-h) : '− ' + uminus(h)) + '|')) + (k === 0 ? '' : (k < 0 ? ' − ' + uminus(-k) : ' + ' + uminus(k)));
    const right = h > 0 ? 'right ' + uminus(h) : (h < 0 ? 'left ' + uminus(-h) : 'no side shift');
    const up = k > 0 ? 'up ' + uminus(k) : (k < 0 ? 'down ' + uminus(-k) : 'no up/down');
    const label = right + ', ' + up;
    const choices = six(rng, { id: 'ok', label: label }, [
      { id: 'swap', label: (k > 0 ? 'right ' + uminus(k) : 'left ' + uminus(Math.abs(k) || 1)) + ', ' + (h > 0 ? 'up ' + uminus(h) : 'down ' + uminus(Math.abs(h) || 1)) },
      { id: 'flip', label: (h < 0 ? 'right ' + uminus(-h) : 'left ' + uminus(h || 1)) + ', ' + up },
      { id: 'konly', label: 'no side shift, ' + up },
      { id: 'honly', label: right + ', no up/down' },
      { id: 'opp', label: (h > 0 ? 'left ' + uminus(h) : 'right ' + uminus(-h || 1)) + ', ' + (k > 0 ? 'down ' + uminus(k) : 'up ' + uminus(-k || 1)) },
    ]);
    return pack('fn-transform',
      'Start from f(x) = ' + base + '. (x − h) slides the graph horizontally; + k slides it vertically. Seat the shift.',
      nice,
      'the shift',
      choices, 'ok',
      { key: 't' + base + h + ',' + k, okMsg: 'f(x − h) + k is ' + label + '.', badMsg: 'That is not this shift. Remember: (x − h) moves with the sign of h, to the right when h is positive.' });
  }

  function makeIntersect(rng, hard) {
    const m1 = iri(rng, hard ? -4 : -2, hard ? 4 : 3) || 1;
    let m2 = iri(rng, hard ? -4 : -2, hard ? 4 : 3) || -1;
    if (m2 === m1) m2 = m1 + (m1 > 0 ? -1 : 1);
    const b1 = iri(rng, hard ? -5 : -3, hard ? 5 : 4);
    const x = iri(rng, hard ? -4 : -3, hard ? 4 : 3);
    const y = m1 * x + b1;
    const b2 = y - m2 * x;
    const f1 = 'f(x) = ' + fmtLin(m1, b1);
    const f2 = 'g(x) = ' + fmtLin(m2, b2);
    const choices = six(rng, { id: 'ok', label: uminus(x) }, [
      { id: 'y', label: uminus(y) },
      { id: 'xp', label: uminus(x + 1) },
      { id: 'xm', label: uminus(x - 1) },
      { id: 'b', label: uminus(b1) },
      { id: '0', label: '0' },
    ]);
    return pack('fn-intersect',
      'Where the two mappings share an out-arrow, f(x) = g(x). Seat that in-arrow x.',
      f1 + '  ·  ' + f2,
      'x',
      choices, 'ok',
      { key: 'i' + m1 + ',' + b1 + ',' + m2 + ',' + x, graph: { type: 'two', m1: m1, b1: b1, m2: m2, b2: b2, markX: x, markY: y }, okMsg: 'They meet at x = ' + uminus(x) + ', y = ' + uminus(y) + '.', badMsg: 'That in-arrow is not the crossing.' });
  }

  function makeInverse(rng, hard) {
    const m = iri(rng, hard ? -4 : 1, hard ? 4 : 3) || 2;
    const b = iri(rng, hard ? -6 : -4, hard ? 6 : 5);
    const writing = 'f(x) = ' + fmtLin(m, b);
    let inv;
    if (m === 1) inv = b ? 'x − (' + uminus(b) + ')' : 'x';
    else if (m === -1) inv = '−(x − (' + uminus(b) + '))';
    else inv = '(x − (' + uminus(b) + ')) / ' + uminus(m);
    const nice = (function () {
      if (m === 1) return b === 0 ? 'x' : (b > 0 ? 'x − ' + uminus(b) : 'x + ' + uminus(-b));
      if (m === -1) return b === 0 ? '−x' : '−x ' + (b > 0 ? '+ ' + uminus(b) : '− ' + uminus(-b));
      const num = b === 0 ? 'x' : (b > 0 ? 'x − ' + uminus(b) : 'x + ' + uminus(-b));
      return '(' + num + ') / ' + uminus(m);
    })();
    const choices = six(rng, { id: 'ok', label: 'f⁻¹(x) = ' + nice }, [
      { id: 'same', label: 'f⁻¹(x) = ' + fmtLin(m, b) },
      { id: 'flip', label: 'f⁻¹(x) = ' + fmtLin(m, -b) },
      { id: 'recip', label: 'f⁻¹(x) = ' + fmtLin(1, 0) + (m !== 1 ? ' / ' + uminus(m) : '') },
      { id: 'swap', label: 'f⁻¹(x) = ' + fmtLin(b || 1, m) },
      { id: 'neg', label: 'f⁻¹(x) = ' + fmtLin(-m, -b) },
    ]);
    return pack('fn-inverse',
      'The return arrow undoes f. Swap the names, then isolate the new x. Seat f⁻¹(x).',
      writing, 'f⁻¹(x)', choices, 'ok',
      { key: 'v' + m + ',' + b, okMsg: 'The inverse is ' + nice + '.', badMsg: 'That does not undo f.' });
  }

  const MAKERS = {
    'fn-notation': makeNotation,
    'fn-eval': makeEval,
    'fn-domain': makeDomain,
    'fn-codomain': makeCodomain,
    'fn-range': makeRange,
    'fn-linear': makeLinear,
    'fn-quad': makeQuad,
    'fn-graph': makeGraph,
    'fn-transform': makeTransform,
    'fn-intersect': makeIntersect,
    'fn-inverse': makeInverse,
  };

  function makePuzzle(levelId, rng, hard) {
    const fn = MAKERS[levelId] || makeNotation;
    return fn(rng, hard);
  }

  function makeDeck(levelId, kind, seed) {
    const rng = rngFrom(seed);
    const hard = kind === 'hard';
    const deck = [];
    const used = {};
    let guard = 0;
    while (deck.length < 6 && guard < 80) {
      guard += 1;
      const pz = makePuzzle(levelId, rng, hard);
      if (used[pz.key]) continue;
      used[pz.key] = 1;
      deck.push(pz);
    }
    return deck;
  }

  function nextEndless(levelId, rng, usedKeys) {
    let pz;
    let guard = 0;
    do {
      pz = makePuzzle(levelId, rng, rng() < 0.35);
      guard += 1;
    } while (guard < 40 && usedKeys.indexOf(pz.key) >= 0);
    usedKeys.push(pz.key);
    return pz;
  }

  return {
    rngFrom: rngFrom,
    uminus: uminus,
    makeDeck: makeDeck,
    nextEndless: nextEndless,
    makePuzzle: makePuzzle,
  };
});
