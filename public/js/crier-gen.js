'use strict';
/**
 * Market Crier — statement generator
 *
 * Truth is computed from a small generated market world (prices, closures).
 * A short authored bank covers questions/commands (not statements).
 * No LLM: every item has a checkable key (true | false | not).
 */
(function (root, factory) {
  const CrierGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = CrierGen;
  else root.CrierGen = CrierGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const GOODS = [
    { id: 'cow',    name: 'a cow',     plural: 'cows',     board: 'Cow' },
    { id: 'sheep',  name: 'a sheep',   plural: 'sheep',    board: 'Sheep' },
    { id: 'hen',    name: 'a hen',     plural: 'hens',     board: 'Hen' },
    { id: 'apple',  name: 'an apple',  plural: 'apples',   board: 'Apple' },
    { id: 'loaf',   name: 'a loaf',    plural: 'loaves',   board: 'Loaf' },
    { id: 'candle', name: 'a candle',  plural: 'candles',  board: 'Candle' },
    { id: 'rope',   name: 'a rope',    plural: 'ropes',    board: 'Rope' },
    { id: 'fish',   name: 'a fish',    plural: 'fish',     board: 'Fish' },
  ];

  const NON_STATEMENTS = [
    { text: 'How much for a goose?', explain: 'A question is not a statement — it has no truth value.' },
    { text: 'Is the bread still warm?', explain: 'Questions are not true or false.' },
    { text: 'Buy three apples!', explain: 'A command tells you to act; it does not claim that something is the case.' },
    { text: 'Sold!', explain: 'An exclamation, not a claim about the world.' },
    { text: 'Step right up!', explain: 'An invitation, not a statement.' },
    { text: 'If only cows were cheaper.', explain: 'A wish is not true or false in this stall.' },
    { text: 'Please mind the hens.', explain: 'A request, not a statement.' },
    { text: 'What a bargain!', explain: 'Praise, not a declarative sentence with a truth value.' },
    { text: 'Count the sheep for me.', explain: 'An order, not a statement.' },
    { text: 'Who closed the fish stall?', explain: 'A question, not a statement.' },
  ];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function randInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }

  function twoGoods(rng) {
    const a = pick(rng, GOODS);
    let b = pick(rng, GOODS);
    let guard = 0;
    while (b.id === a.id && guard++ < 8) b = pick(rng, GOODS);
    return [a, b];
  }

  function makeWorld(rng) {
    const prices = {};
    GOODS.forEach(g => { prices[g.id] = randInt(rng, 2, 18); });
    // Nice even trade: cow = n sheep
    const n = randInt(rng, 2, 4);
    prices.sheep = randInt(rng, 3, 6);
    prices.cow = n * prices.sheep;
    const closed = pick(rng, ['fish', 'hen', 'candle']);
    return { prices: prices, closed: closed, sheepPerCow: n };
  }

  function boardLines(world) {
    return GOODS.map(g => ({
      name: g.board,
      price: world.prices[g.id],
      closed: world.closed === g.id,
    }));
  }

  function item(text, key, explain) {
    return { text: text, key: key, explain: explain };
  }

  function genPrice(world, rng) {
    const g = pick(rng, GOODS);
    const p = world.prices[g.id];
    if (rng() < 0.55) {
      return item(
        g.board + ' costs ' + p + ' gold.',
        'true',
        'The board lists ' + g.board.toLowerCase() + ' at ' + p + ' gold.'
      );
    }
    let wrong = p + pick(rng, [1, 2, 3, -1, -2, 4]);
    if (wrong < 1) wrong = p + 3;
    if (wrong === p) wrong = p + 2;
    return item(
      g.board + ' costs ' + wrong + ' gold.',
      'false',
      'The board says ' + p + ' gold, not ' + wrong + '.'
    );
  }

  function genCheaper(world, rng) {
    const pair = twoGoods(rng);
    const a = pair[0], b = pair[1];
    const pa = world.prices[a.id], pb = world.prices[b.id];
    const claimACheaper = rng() < 0.5;
    const text = claimACheaper
      ? a.board + ' is cheaper than ' + b.board.toLowerCase() + '.'
      : a.board + ' is more expensive than ' + b.board.toLowerCase() + '.';
    const actual = claimACheaper ? pa < pb : pa > pb;
    return item(
      text,
      actual ? 'true' : 'false',
      a.board + ' is ' + pa + ' gold; ' + b.board.toLowerCase() + ' is ' + pb + ' gold.'
    );
  }

  function genTrade(world, rng) {
    const n = world.sheepPerCow;
    const fair = n * world.prices.sheep === world.prices.cow;
    if (rng() < 0.6 && fair) {
      return item(
        'You can trade ' + n + ' sheep for a cow.',
        'true',
        n + ' × ' + world.prices.sheep + ' gold = ' + world.prices.cow + ' gold, the cow’s price.'
      );
    }
    const wrongN = n === 3 ? 2 : n + 1;
    return item(
      'You can trade ' + wrongN + ' sheep for a cow.',
      'false',
      'A cow is ' + world.prices.cow + ' gold and a sheep is ' + world.prices.sheep +
        ' gold, so you need ' + n + ' sheep, not ' + wrongN + '.'
    );
  }

  function genAfford(world, rng) {
    const g = pick(rng, GOODS);
    const k = randInt(rng, 2, 5);
    const need = k * world.prices[g.id];
    const purse = rng() < 0.5 ? need + randInt(rng, 0, 4) : Math.max(1, need - randInt(rng, 1, world.prices[g.id]));
    const ok = purse >= need;
    return item(
      'With ' + purse + ' gold you can buy ' + k + ' ' + g.plural + '.',
      ok ? 'true' : 'false',
      k + ' × ' + world.prices[g.id] + ' = ' + need + ' gold. You have ' + purse + '.'
    );
  }

  function genTogether(world, rng) {
    const pair = twoGoods(rng);
    const a = pair[0], b = pair[1];
    const sum = world.prices[a.id] + world.prices[b.id];
    const claimed = rng() < 0.5 ? sum : sum + pick(rng, [1, 2, 3, -2]);
    const ok = claimed === sum;
    return item(
      a.board + ' and ' + b.board.toLowerCase() + ' together cost ' + claimed + ' gold.',
      ok ? 'true' : 'false',
      world.prices[a.id] + ' + ' + world.prices[b.id] + ' = ' + sum + '.'
    );
  }

  function genCountCost(world, rng) {
    const g = pick(rng, GOODS);
    const k = randInt(rng, 2, 4);
    const real = k * world.prices[g.id];
    const claimed = rng() < 0.5 ? real : real + pick(rng, [2, 3, 4, -3]);
    const ok = claimed === real;
    return item(
      k + ' ' + g.plural + ' cost ' + claimed + ' gold.',
      ok ? 'true' : 'false',
      k + ' × ' + world.prices[g.id] + ' = ' + real + '.'
    );
  }

  function genChange(world, rng) {
    const g = pick(rng, GOODS);
    const p = world.prices[g.id];
    const pay = p + randInt(rng, 1, 8);
    const real = pay - p;
    const claimed = rng() < 0.5 ? real : real + pick(rng, [1, 2, -1]);
    if (claimed < 0) {
      return genPrice(world, rng);
    }
    const ok = claimed === real;
    return item(
      'Pay ' + pay + ' gold for ' + g.name + ' and you should get ' + claimed + ' gold back.',
      ok ? 'true' : 'false',
      pay + ' − ' + p + ' = ' + real + ' gold in change.'
    );
  }

  function genClosed(world, rng) {
    const g = GOODS.find(x => x.id === world.closed) || GOODS[0];
    const other = pick(rng, GOODS.filter(x => x.id !== world.closed));
    if (rng() < 0.5) {
      return item(
        'The ' + g.board.toLowerCase() + ' stall is closed today.',
        'true',
        'The board marks ' + g.board.toLowerCase() + ' as closed.'
      );
    }
    return item(
      'The ' + other.board.toLowerCase() + ' stall is closed today.',
      'false',
      'Closed today: ' + g.board.toLowerCase() + '. ' + other.board + ' is open.'
    );
  }

  function genNonStatement(rng) {
    const n = pick(rng, NON_STATEMENTS);
    return item(n.text, 'not', n.explain);
  }

  const MARKET_GENS = [genPrice, genCheaper, genTrade, genAfford, genTogether, genCountCost, genChange, genClosed];

  function nextCry(world, rng, avoid) {
    const avoidSet = avoid || {};
    for (let i = 0; i < 12; i++) {
      const cry = rng() < 0.28 ? genNonStatement(rng) : pick(rng, MARKET_GENS)(world, rng);
      if (!avoidSet[cry.text]) return cry;
    }
    return genNonStatement(rng);
  }

  function makeDeck(count, seed) {
    const rng = rngFrom(seed || Date.now());
    const world = makeWorld(rng);
    const deck = [];
    const seen = {};
    while (deck.length < count) {
      const cry = nextCry(world, rng, seen);
      seen[cry.text] = true;
      deck.push(cry);
    }
    return { world: world, board: boardLines(world), deck: deck, seed: seed };
  }

  return {
    GOODS: GOODS,
    makeWorld: makeWorld,
    makeDeck: makeDeck,
    nextCry: nextCry,
    boardLines: boardLines,
    rngFrom: rngFrom,
  };
});
