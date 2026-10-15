'use strict';
/**
 * Pixel fruit for Ration Distribution.
 */
(function (root, factory) {
  const Sprites = factory();
  if (typeof module === 'object' && module.exports) module.exports = Sprites;
  else root.RationSprites = Sprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const PAL = {
    K: '#1b1228',
    W: '#fff6e8',
    R: '#d94f4f',
    r: '#9a2f32',
    O: '#d4894a',
    o: '#a65c28',
    G: '#8bd17c',
    g: '#3d7a28',
    P: '#9b7ed9',
    p: '#6b4ea3',
    L: '#6aaa4a',
    Y: '#e3b341',
  };

  function row(s) {
    if (s.length !== 12) throw new Error('fruit row ' + s.length);
    return s;
  }

  const FRUIT = {
    apple: [
      row('......LKK...'),
      row('.....LLK....'),
      row('...KKKKKK...'),
      row('..KRRRRRRK..'),
      row('.KRRWWRRRK..'),
      row('.KRRRRRRRrK.'),
      row('.KRRRRRRRrK.'),
      row('.KRRRRRRrrK.'),
      row('..KRRRRRrK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
    ],
    orange: [
      row('............'),
      row('....KKKK....'),
      row('...KOOOOK...'),
      row('..KOWWOOOK..'),
      row('.KOOOOOOOOK.'),
      row('.KOOOOOOOOK.'),
      row('.KOOOOOOOoK.'),
      row('.KOOOOOOooK.'),
      row('..KOOOOOoK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
    ],
    pear: [
      row('.....LKK....'),
      row('......LK....'),
      row('....KKKK....'),
      row('...KGGGGK...'),
      row('...KGWGGK...'),
      row('..KGGGGGgK..'),
      row('.KGGGGGGGgK.'),
      row('.KGGGGGGggK.'),
      row('..KGGGGGgK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
    ],
    plum: [
      row('............'),
      row('....KKKK....'),
      row('...KPPPPK...'),
      row('..KPWWPPPK..'),
      row('.KPPPPPPPpK.'),
      row('.KPPPPPPPpK.'),
      row('.KPPPPPPppK.'),
      row('..KPPPPPpK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
  };

  function blit(ctx, grid, x0, y0, scale) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const ch = grid[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = PAL[ch] || '#fff';
        ctx.fillRect(x0 + x * scale, y0 + y * scale, scale, scale);
      }
    }
  }

  function drawFruit(ctx, kind, cx, cy, r, amount) {
    amount = Math.max(0, Math.min(1, amount));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * amount, false);
    ctx.closePath();
    ctx.clip();
    const scale = Math.max(2, Math.round((r * 2) / 12));
    const grid = FRUIT[kind] || FRUIT.apple;
    blit(ctx, grid, cx - 6 * scale, cy - 6 * scale, scale);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#1b1228';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (amount < 0.999) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * amount, false);
      ctx.closePath();
      ctx.stroke();
    }
  }

  return { drawFruit: drawFruit, FRUIT: FRUIT };
});
