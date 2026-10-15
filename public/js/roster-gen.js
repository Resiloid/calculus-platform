'use strict';
/**
 * The Roster — set notation.
 * Syllabus: 2.set-notation
 * Keys: true | false | not  (not = not valid set notation, so the claim cannot be judged)
 */
(function (root, factory) {
  const RosterGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = RosterGen;
  else root.RosterGen = RosterGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function randInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function uniq(arr) {
    const seen = {};
    const out = [];
    arr.forEach(function (x) {
      const k = String(x);
      if (seen[k]) return;
      seen[k] = true;
      out.push(x);
    });
    return out;
  }
  function roster(items) { return '{' + items.join(', ') + '}'; }
  function pair(items) { return '(' + items.join(', ') + ')'; }
  function item(chalk, claim, key, explain) {
    return { chalk: chalk, claim: claim, key: key, explain: explain };
  }
  function nums(rng, n) {
    const pool = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    return pool.slice(0, n);
  }
  function letters(rng, n) {
    return shuffle(rng, ['a', 'b', 'c', 'd', 'e']).slice(0, n);
  }

  function makeIsSet(rng) {
    const kind = pick(rng, [
      'ok-num', 'ok-let', 'ok-dup', 'ok-empty', 'ok-empty2',
      'tuple2', 'tuple3', 'list', 'bare', 'broken-open', 'broken-close', 'semi',
    ]);
    const a = nums(rng, randInt(rng, 2, 4));
    if (kind === 'ok-num') return item(roster(a), 'This chalk names a set.', 'true',
      roster(a) + ' is roster notation: braces, elements separated by commas.');
    if (kind === 'ok-let') {
      const L = letters(rng, randInt(rng, 2, 3));
      return item(roster(L), 'This chalk names a set.', 'true',
        'Letters are fine as elements. ' + roster(L) + ' is a set.');
    }
    if (kind === 'ok-dup') {
      const x = a[0];
      const d = [x, a[1], x];
      return item(roster(d), 'This chalk names a set.', 'true',
        'Repeats do not break roster notation. ' + roster(d) + ' is still a set — it just has duplicates written.');
    }
    if (kind === 'ok-empty') return item('∅', 'This chalk names a set.', 'true',
      '∅ is the empty set — a set with no elements.');
    if (kind === 'ok-empty2') return item('{}', 'This chalk names a set.', 'true',
      '{} is another way to write the empty set.');
    if (kind === 'tuple2') {
      const t = a.slice(0, 2);
      return item(pair(t), 'This chalk names a set.', 'false',
        pair(t) + ' uses round brackets. That is an ordered pair, not a set. Sets use { }.');
    }
    if (kind === 'tuple3') return item(pair(a), 'This chalk names a set.', 'false',
      pair(a) + ' is an ordered triple. Order matters there; a set would use braces.');
    if (kind === 'list') return item('[' + a.join(', ') + ']', 'This chalk names a set.', 'false',
      'Square brackets are a list or an interval, not roster notation for a set.');
    if (kind === 'bare') return item(a.join(', '), 'This chalk names a set.', 'not',
      'Loose numbers with no braces are not set notation.');
    if (kind === 'broken-open') return item(a.join(', ') + '}', 'This chalk names a set.', 'not',
      'The opening brace is missing. This is not valid roster notation.');
    if (kind === 'broken-close') return item('{' + a.join(', '), 'This chalk names a set.', 'not',
      'The brace never closed. This is not valid roster notation.');
    return item('{' + a.join('; ') + '}', 'This chalk names a set.', 'not',
      'Roster notation separates elements with commas, not semicolons.');
  }

  function makeElement(rng) {
    const a = nums(rng, randInt(rng, 2, 4));
    const kind = pick(rng, ['in', 'out', 'nested-in', 'nested-out', 'empty', 'rhs-tuple', 'rhs-num']);
    if (kind === 'in') {
      const x = pick(rng, a);
      return item(roster(a), x + ' ∈ this crate.', 'true',
        x + ' is written inside ' + roster(a) + ', so it is an element.');
    }
    if (kind === 'out') {
      const x = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (n) { return a.indexOf(n) < 0; }));
      return item(roster(a), x + ' ∈ this crate.', 'false',
        x + ' does not appear in ' + roster(a) + '.');
    }
    if (kind === 'nested-in') {
      const x = a[0];
      const chalk = '{' + roster([x]) + ', ' + a[1] + '}';
      return item(chalk, roster([x]) + ' ∈ this crate.', 'true',
        chalk + ' contains the set ' + roster([x]) + ' as an element, and also the number ' + a[1] + '.');
    }
    if (kind === 'nested-out') {
      const x = a[0];
      return item(roster(a), roster([x]) + ' ∈ this crate.', 'false',
        roster(a) + ' contains the number ' + x + ', not the set ' + roster([x]) + '. Those are different objects.');
    }
    if (kind === 'empty') return item('∅', '0 ∈ this crate.', 'false',
      'The empty set has no elements. 0 is a number, not a member of ∅.');
    if (kind === 'rhs-tuple') {
      const t = a.slice(0, 2);
      return item(pair(t), t[0] + ' ∈ this chalk.', 'not',
        pair(t) + ' is not a set. Membership ∈ is only used with a set on the right.');
    }
    const n = randInt(rng, 2, 9);
    return item(String(n), '2 ∈ this chalk.', 'not',
      n + ' is a number, not a set. You cannot ask what is an element of a number.');
  }

  function makeEqual(rng) {
    const a = nums(rng, randInt(rng, 2, 3));
    const kind = pick(rng, ['order', 'dup', 'empty', 'diff', 'self']);
    if (kind === 'order') {
      const b = shuffle(rng, a.slice());
      return item(roster(a) + '  and  ' + roster(b), 'These two writings name the same set.', 'true',
        'Order does not matter in a set. ' + roster(a) + ' = ' + roster(b) + '.');
    }
    if (kind === 'dup') {
      const d = a.concat([a[0]]);
      return item(roster(d) + '  and  ' + roster(uniq(a)), 'These two writings name the same set.', 'true',
        'Duplicates do not add elements. ' + roster(d) + ' = ' + roster(uniq(a)) + '.');
    }
    if (kind === 'empty') return item('∅  and  {}', 'These two writings name the same set.', 'true',
      '∅ and {} both name the empty set.');
    if (kind === 'diff') {
      const extra = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (n) { return a.indexOf(n) < 0; }));
      const b = a.concat([extra]);
      return item(roster(a) + '  and  ' + roster(b), 'These two writings name the same set.', 'false',
        roster(b) + ' has ' + extra + ', which ' + roster(a) + ' does not.');
    }
    return item(roster(a) + '  and  ' + roster(a), 'These two writings name the same set.', 'true',
      'A set is equal to itself.');
  }

  function makeCard(rng) {
    const base = nums(rng, randInt(rng, 2, 3));
    const kind = pick(rng, ['dup-true', 'dup-false', 'plain', 'empty']);
    if (kind === 'dup-true') {
      const d = [base[0], base[1], base[0]];
      const n = uniq(d).length;
      return item(roster(d), 'This crate has ' + n + ' element' + (n === 1 ? '' : 's') + '.', 'true',
        roster(d) + ' repeats ' + base[0] + '. Distinct elements: ' + roster(uniq(d)) + ' — that is ' + n + '.');
    }
    if (kind === 'dup-false') {
      const d = [base[0], base[1], base[0]];
      const wrong = d.length;
      return item(roster(d), 'This crate has ' + wrong + ' elements.', 'false',
        'Count distinct members, not how many times the chalk repeated them. ' + roster(d) + ' has ' + uniq(d).length + ', not ' + wrong + '.');
    }
    if (kind === 'empty') return item('∅', 'This crate has 0 elements.', 'true',
      'The empty set has zero elements.');
    const n = base.length;
    const wrong = n + 1;
    return item(roster(base), 'This crate has ' + wrong + ' elements.', 'false',
      roster(base) + ' lists ' + n + ' distinct numbers, not ' + wrong + '.');
  }

  const MAKERS = [makeIsSet, makeIsSet, makeElement, makeElement, makeEqual, makeCard];

  function makeDeck(count, seed) {
    const rng = rngFrom(seed || Date.now());
    const deck = [];
    let guard = 0;
    while (deck.length < count && guard++ < count * 8) {
      const q = pick(rng, MAKERS)(rng);
      const seen = q.chalk + '|' + q.claim + '|' + q.key;
      if (deck.some(function (d) { return d.chalk + '|' + d.claim + '|' + d.key === seen; })) continue;
      deck.push(q);
    }
    while (deck.length < count) deck.push(makeIsSet(rng));
    return { deck: deck, seed: seed };
  }

  return { makeDeck: makeDeck };
});
