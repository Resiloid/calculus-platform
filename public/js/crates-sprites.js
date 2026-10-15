'use strict';
/**
 * Pixel loot for Mysterious Crates — rings, coins, gems, stars, shells.
 */
(function (root, factory) {
  const Sprites = factory();
  if (typeof module === 'object' && module.exports) module.exports = Sprites;
  else root.CratesSprites = Sprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const PAL = {
    K: '#1b1228',
    W: '#fff6e8',
    Y: '#e3b341',
    y: '#b8862a',
    R: '#d94f4f',
    P: '#9b7ed9',
    p: '#6b4ea3',
    C: '#5ec8e8',
    G: '#8bd17c',
    B: '#8a5a32',
    M: '#c5d0dc',
  };

  function row(s) {
    if (s.length !== 12) throw new Error('crate loot row ' + s.length);
    return s;
  }

  const GRID = {
    ring: [
      row('............'),
      row('....KKKK....'),
      row('...KYWWYK...'),
      row('..KYK..KYK..'),
      row('.KYK....KYK.'),
      row('.KYK....KyK.'),
      row('..KYK..KyK..'),
      row('...KYYYK....'),
      row('....KKKK....'),
      row('............'),
      row('............'),
      row('............'),
    ],
    coin: [
      row('............'),
      row('....KKKK....'),
      row('...KYYYYK...'),
      row('..KYYWWYYK..'),
      row('.KYYYYYYYYK.'),
      row('.KYYYYYYYYyK'),
      row('.KYYYYYYyyK.'),
      row('..KYYYYYyK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
    gem: [
      row('............'),
      row('.....KK.....'),
      row('....KPWK....'),
      row('...KPPWWK...'),
      row('..KPPPPPWK..'),
      row('.KPPPPPPPpK.'),
      row('.KPPPPPPPpK.'),
      row('..KPPPPPpK..'),
      row('...KPPPPk...'),
      row('....KKKK....'),
      row('............'),
      row('............'),
    ],
    star: [
      row('............'),
      row('.....KK.....'),
      row('....KYYK....'),
      row('KKKKYYYYKKKK'),
      row('.KYYYYYYYYK.'),
      row('..KYYYYYYk..'),
      row('..KYYKKYYk..'),
      row('.KYYK..KYyK.'),
      row('KYYK....KYyK'),
      row('............'),
      row('............'),
      row('............'),
    ],
    shell: [
      row('............'),
      row('....KKKK....'),
      row('...KCWWCK...'),
      row('..KCCCCCCK..'),
      row('.KCCWWCCCCK.'),
      row('.KCCCCCCCCK.'),
      row('.KCCCCCCCCk.'),
      row('..KCCCCCCk..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
  };

  const cache = {};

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

  function dataUrl(key, scale) {
    scale = scale || 2;
    const id = key + ':' + scale;
    if (cache[id]) return cache[id];
    const grid = GRID[key] || GRID.ring;
    const c = document.createElement('canvas');
    c.width = 12 * scale;
    c.height = 12 * scale;
    blit(c.getContext('2d'), grid, 0, 0, scale);
    cache[id] = c.toDataURL();
    return cache[id];
  }

  return { GRID: GRID, dataUrl: dataUrl };
});
