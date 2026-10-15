'use strict';
/**
 * Mutation Lab — each member of one bracket times each member of the other.
 * Syllabus: 3.binomial-formulas
 *
 * Beasts: (a±b)² and (a+b)(a-b) as creature symbols.
 * Traits: na±nb templates; coefficients multiply, like terms combine.
 * Counts: same templates; the player multiplies the two counts and picks the mix.
 */
(function (root, factory) {
  const MutateGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = MutateGen;
  else root.MutateGen = MutateGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const BEASTS = [
    { id: 'horse', name: 'Horse', emoji: '🐴', color: '#c4a06a' },
    { id: 'pig',   name: 'Pig',   emoji: '🐷', color: '#e8a0b4' },
    { id: 'wolf',  name: 'Wolf',  emoji: '🐺', color: '#8a9bb5' },
    { id: 'duck',  name: 'Duck',  emoji: '🦆', color: '#e3b341' },
    { id: 'goat',  name: 'Goat',  emoji: '🐐', color: '#d4c4a8' },
    { id: 'cat',   name: 'Cat',   emoji: '🐱', color: '#e08a3a' },
  ];

  const TRAITS = [
    { id: 'claw',  name: 'Claw',  emoji: '🐾', color: '#c45c3a' },
    { id: 'fur',   name: 'Fur',   emoji: '🧶', color: '#d4b06a' },
    { id: 'scale', name: 'Scale', emoji: '🟢', color: '#3dba6a' },
    { id: 'fang',  name: 'Fang',  emoji: '🦷', color: '#efe6ff' },
    { id: 'horn',  name: 'Horn',  emoji: '📯', color: '#e3b341' },
    { id: 'wing',  name: 'Wing',  emoji: '🪶', color: '#9b7ed9' },
  ];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function termFrom(spec, sign, coef) {
    return {
      id: spec.id,
      name: spec.name,
      emoji: spec.emoji,
      color: spec.color,
      sign: sign < 0 ? -1 : 1,
      coef: coef || 1,
    };
  }

  function pairKey(i, j) { return i + ':' + j; }

  function mixKey(idA, idB) {
    return idA <= idB ? idA + '|' + idB : idB + '|' + idA;
  }

  function mixName(a, b) {
    if (a.id === b.id) return a.name + '²';
    return a.name + b.name;
  }

  function productOf(left, right) {
    return {
      idA: left.id,
      idB: right.id,
      nameA: left.name,
      nameB: right.name,
      emojiA: left.emoji,
      emojiB: right.emoji,
      colorA: left.color,
      colorB: right.color,
      square: left.id === right.id,
      sign: left.sign * right.sign,
      coef: left.coef * right.coef,
      label: mixName(left, right),
    };
  }

  function allProducts(left, right) {
    const out = [];
    for (let i = 0; i < left.length; i++) {
      for (let j = 0; j < right.length; j++) {
        const p = productOf(left[i], right[j]);
        p.i = i;
        p.j = j;
        p.key = pairKey(i, j);
        out.push(p);
      }
    }
    return out;
  }

  function combine(products) {
    const map = {};
    products.forEach(function (p) {
      const key = mixKey(p.idA, p.idB);
      if (!map[key]) {
        const idA = p.idA <= p.idB ? p.idA : p.idB;
        const idB = p.idA <= p.idB ? p.idB : p.idA;
        const first = p.idA <= p.idB ? p : { nameA: p.nameB, nameB: p.nameA, emojiA: p.emojiB, emojiB: p.emojiA, colorA: p.colorB, colorB: p.colorA };
        map[key] = {
          key: key,
          idA: idA,
          idB: idB,
          nameA: first.nameA,
          nameB: first.nameB,
          emojiA: first.emojiA,
          emojiB: first.emojiB,
          colorA: first.colorA,
          colorB: first.colorB,
          square: idA === idB,
          coef: 0,
          label: idA === idB ? first.nameA + '²' : first.nameA + first.nameB,
        };
      }
      map[key].coef += p.sign * p.coef;
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function orderedCombined(left, products) {
    const specs = {};
    left.forEach(function (t) { specs[t.id] = t; });
    products.forEach(function (p) {
      if (!specs[p.idA]) specs[p.idA] = { id: p.idA, name: p.nameA, emoji: p.emojiA, color: p.colorA };
      if (!specs[p.idB]) specs[p.idB] = { id: p.idB, name: p.nameB, emoji: p.emojiB, color: p.colorB };
    });
    const ids = [];
    left.forEach(function (t) { if (ids.indexOf(t.id) < 0) ids.push(t.id); });
    products.forEach(function (p) {
      if (ids.indexOf(p.idA) < 0) ids.push(p.idA);
      if (ids.indexOf(p.idB) < 0) ids.push(p.idB);
    });
    const keys = [];
    ids.forEach(function (id) { keys.push(mixKey(id, id)); });
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) keys.push(mixKey(ids[i], ids[j]));
    }
    const byKey = {};
    combine(products).forEach(function (t) { byKey[t.key] = t; });
    const out = [];
    keys.forEach(function (k) {
      const t = byKey[k];
      if (!t) return;
      const sa = specs[t.idA];
      const sb = specs[t.idB];
      if (t.square) {
        t.label = sa.name + '²';
        t.nameA = sa.name; t.nameB = sa.name;
        t.emojiA = sa.emoji; t.emojiB = sa.emoji;
        t.colorA = sa.color; t.colorB = sa.color;
      } else {
        t.label = sa.name + sb.name;
        t.nameA = sa.name; t.nameB = sb.name;
        t.emojiA = sa.emoji; t.emojiB = sb.emoji;
        t.colorA = sa.color; t.colorB = sb.color;
      }
      out.push(t);
    });
    return out;
  }

  function expectedTerms(left, right) {
    return orderedCombined(left, allProducts(left, right)).filter(function (t) {
      return t.coef !== 0;
    });
  }

  function bracketsMatch(left, right) {
    if (left.length !== right.length) return false;
    return left.every(function (t, i) {
      return t.id === right[i].id && t.sign === right[i].sign && t.coef === right[i].coef;
    });
  }

  function opJoin(i, sign) {
    if (i === 0) return sign < 0 ? '−' : '';
    return sign < 0 ? ' − ' : ' + ';
  }

  function termPlain(t, i) {
    const c = t.coef > 1 ? String(t.coef) + ' ' : '';
    return opJoin(i, t.sign) + c + t.name;
  }

  function termEmoji(t, i) {
    const c = t.coef > 1 ? String(t.coef) : '';
    return opJoin(i, t.sign) + c + t.emoji;
  }

  function bracketPlain(terms) {
    return '(' + terms.map(termPlain).join('') + ')';
  }

  function bracketEmoji(terms) {
    return '(' + terms.map(termEmoji).join('') + ')';
  }

  function promptPlain(left, right) {
    const L = bracketPlain(left);
    if (bracketsMatch(left, right)) return L + '²';
    return L + bracketPlain(right);
  }

  function promptEmoji(left, right) {
    const L = bracketEmoji(left);
    if (bracketsMatch(left, right)) return L + '²';
    return L + bracketEmoji(right);
  }

  function coefLabel(term) {
    const mag = Math.abs(term.coef);
    const sign = term.coef < 0 ? '−' : '+';
    const body = mag === 1 ? term.label : mag + term.label;
    return { sign: sign, body: body, mag: mag };
  }

  function pickTwo(rng, pool, used) {
    const avail = pool.filter(function (s) { return !used[s.id]; });
    const src = avail.length >= 2 ? avail : pool;
    let a = pick(rng, src);
    let b = pick(rng, src.filter(function (s) { return s.id !== a.id; }));
    used[a.id] = true;
    used[b.id] = true;
    return [a, b];
  }

  function makeBeastsPuzzle(rng, form, used) {
    const pair = pickTwo(rng, BEASTS, used);
    const a = pair[0];
    const b = pair[1];
    let left;
    let right;
    if (form === 'square-plus') {
      left = [termFrom(a, 1, 1), termFrom(b, 1, 1)];
      right = [termFrom(a, 1, 1), termFrom(b, 1, 1)];
    } else if (form === 'square-minus') {
      left = [termFrom(a, 1, 1), termFrom(b, -1, 1)];
      right = [termFrom(a, 1, 1), termFrom(b, -1, 1)];
    } else {
      left = [termFrom(a, 1, 1), termFrom(b, 1, 1)];
      right = [termFrom(a, 1, 1), termFrom(b, -1, 1)];
    }
    return wrapPuzzle('beasts', form, left, right, rng);
  }

  function numberOptions(left, right, rng) {
    const mag = left.coef * right.coef;
    const signed = mag * left.sign * right.sign;
    const sum = left.coef + right.coef;
    const pool = [signed];
    function add(n) {
      if (!n || pool.indexOf(n) >= 0) return;
      pool.push(n);
    }
    if (signed < 0) add(mag);
    else add(-mag);
    add(sum);
    add(-sum);
    add(mag + 1);
    add(mag - 1);
    add(left.coef);
    add(right.coef);
    add(2 * mag);
    let guard = 0;
    while (pool.length < 4 && guard < 12) {
      guard += 1;
      add(mag + 2 + guard);
    }
    const out = pool.slice(0, 5);
    if (out.indexOf(signed) < 0) out[0] = signed;
    return shuffle(rng, out);
  }

  function symbolFromPair(a, b) {
    const square = a.id === b.id;
    return {
      key: mixKey(a.id, b.id),
      square: square,
      emojiA: a.emoji, emojiB: b.emoji,
      colorA: a.color, colorB: b.color,
      label: square ? a.name + '²' : a.name + b.name,
      specA: a, specB: b,
    };
  }

  function allSymbolChoices(left, right) {
    const seen = {};
    const terms = [];
    left.concat(right).forEach(function (t) {
      if (seen[t.id]) return;
      seen[t.id] = true;
      terms.push(t);
    });
    const out = [];
    for (let i = 0; i < terms.length; i++) {
      for (let j = i; j < terms.length; j++) {
        out.push(symbolFromPair(terms[i], terms[j]));
      }
    }
    return out;
  }

  function symbolChoices(left) {
    const a = left[0];
    const b = left[1] || left[0];
    return [
      symbolFromPair(a, a),
      symbolFromPair(a, b),
      symbolFromPair(b, b),
    ];
  }

  function attachChoices(pz, rng) {
    const allSym = allSymbolChoices(pz.left, pz.right);
    pz.choices = {};
    pz.products.forEach(function (p) {
      const want = mixKey(p.idA, p.idB);
      const correct = allSym.find(function (s) { return s.key === want; }) || symbolFromPair(pz.left[p.i], pz.right[p.j]);
      const others = shuffle(rng, allSym.filter(function (s) { return s.key !== want; }));
      const take = Math.min(3, others.length);
      pz.choices[p.key] = {
        numbers: numberOptions(pz.left[p.i], pz.right[p.j], rng),
        symbols: shuffle(rng, [correct].concat(others.slice(0, take))),
      };
    });
    return pz;
  }

  function coefFrom(rng) { return 2 + Math.floor(rng() * 3); }

  function makeTraitsPuzzle(rng, form, used, countsMode) {
    const pair = pickTwo(rng, TRAITS, used);
    const a = pair[0];
    const b = pair[1];
    const n = coefFrom(rng);
    const m = coefFrom(rng);
    let left;
    let right;
    if (form === 'square-plus') {
      left = [termFrom(a, 1, n), termFrom(b, 1, m)];
      right = [termFrom(a, 1, n), termFrom(b, 1, m)];
    } else if (form === 'square-minus') {
      left = [termFrom(a, 1, n), termFrom(b, -1, m)];
      right = [termFrom(a, 1, n), termFrom(b, -1, m)];
    } else {
      left = [termFrom(a, 1, n), termFrom(b, 1, m)];
      right = [termFrom(a, 1, n), termFrom(b, -1, m)];
    }
    const pz = wrapPuzzle(countsMode ? 'counts' : 'traits', form, left, right, rng);
    if (countsMode) attachChoices(pz, rng);
    return pz;
  }

  function dressTerms(rng, specs) {
    return specs.map(function (spec, i) {
      const sign = i === 0 ? 1 : (rng() < 0.28 ? -1 : 1);
      const coef = 2 + Math.floor(rng() * 3);
      return termFrom(spec, sign, coef);
    });
  }

  function makeFinalPuzzle(rng, nL, nR) {
    const pool = shuffle(rng, TRAITS);
    const shareN = (rng() < 0.6) ? Math.min(2, nL, nR) : 0;
    const shared = pool.slice(0, shareN);
    const rest = pool.slice(shareN);
    let li = 0;
    const leftSpecs = shared.concat(rest.slice(li, li + Math.max(0, nL - shareN)));
    li += Math.max(0, nL - shareN);
    let rightSpecs = shared.concat(rest.slice(li, li + Math.max(0, nR - shareN)));
    while (rightSpecs.length < nR) {
      rightSpecs = rightSpecs.concat(pool.filter(function (s) {
        return !rightSpecs.some(function (t) { return t.id === s.id; });
      }).slice(0, nR - rightSpecs.length));
      if (rightSpecs.length < nR) rightSpecs.push(pool[rightSpecs.length % pool.length]);
    }
    const left = dressTerms(rng, leftSpecs.slice(0, nL));
    const right = dressTerms(rng, rightSpecs.slice(0, nR));
    const pz = wrapPuzzle('final', 'poly', left, right, rng);
    attachChoices(pz, rng);
    return pz;
  }

  function wrapPuzzle(kind, form, left, right, rng) {
    const products = allProducts(left, right);
    return {
      kind: kind,
      form: form,
      left: left,
      right: right,
      products: products,
      expected: expectedTerms(left, right),
      prompt: promptPlain(left, right),
      promptEmoji: promptEmoji(left, right),
      squared: bracketsMatch(left, right),
      seed: rng ? Math.floor(rng() * 1e9) : 1,
    };
  }

  function makeDeck(kind, seed) {
    if (kind === true) kind = 'hard';
    if (kind === false || !kind) kind = 'normal';
    const rng = rngFrom(seed);
    if (kind === 'final') {
      const sizes = [[2, 3], [3, 2], [3, 3], [3, 3], [2, 4], [3, 4]];
      return sizes.map(function (sz) { return makeFinalPuzzle(rng, sz[0], sz[1]); });
    }
    const forms = shuffle(rng, ['square-plus', 'square-plus', 'square-minus', 'square-minus', 'diff-sq', 'diff-sq']);
    const used = {};
    return forms.map(function (form) {
      if (kind === 'normal') return makeBeastsPuzzle(rng, form, used);
      return makeTraitsPuzzle(rng, form, used, kind === 'expert');
    });
  }

  return {
    BEASTS: BEASTS,
    TRAITS: TRAITS,
    rngFrom: rngFrom,
    pick: pick,
    termFrom: termFrom,
    pairKey: pairKey,
    mixKey: mixKey,
    mixName: mixName,
    productOf: productOf,
    allProducts: allProducts,
    combine: combine,
    orderedCombined: orderedCombined,
    expectedTerms: expectedTerms,
    bracketsMatch: bracketsMatch,
    promptPlain: promptPlain,
    promptEmoji: promptEmoji,
    coefLabel: coefLabel,
    numberOptions: numberOptions,
    symbolChoices: symbolChoices,
    makeDeck: makeDeck,
    makeBeastsPuzzle: makeBeastsPuzzle,
    makeTraitsPuzzle: makeTraitsPuzzle,
    makeFinalPuzzle: makeFinalPuzzle,
  };
});
