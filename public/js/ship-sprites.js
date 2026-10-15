'use strict';
/**
 * Pixel cargo for Port shipments.
 */
(function (root, factory) {
  const Sprites = factory();
  if (typeof module === 'object' && module.exports) module.exports = Sprites;
  else root.ShipSprites = Sprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const PAL = {
    K: '#1b1228',
    W: '#fff6e8',
    Y: '#e3b341',
    y: '#c48a28',
    G: '#8bd17c',
    g: '#3d7a28',
    R: '#d94f4f',
    r: '#9a2f32',
    O: '#d4894a',
    o: '#a65c28',
    B: '#5aa8c8',
    b: '#2a6a88',
    N: '#c4a06a',
    n: '#8a6840',
    C: '#e8d070',
    P: '#d8c0a0',
    p: '#9a7a58',
    S: '#e8d8c0',
    M: '#c5d0dc',
    m: '#7d8b9a',
    L: '#6aaa4a',
  };

  function row(s) {
    if (s.length !== 12) throw new Error('cargo row ' + s.length);
    return s;
  }

  const GOODS = {
    banana: [
      row('............'),
      row('........KK..'),
      row('......KKYK..'),
      row('....KKYYYK..'),
      row('...KYYYYYK..'),
      row('..KYYYYYyK..'),
      row('..KYYYYyyK..'),
      row('...KYYyyK...'),
      row('....KyyK....'),
      row('.....KK.....'),
      row('............'),
      row('............'),
    ],
    fish: [
      row('............'),
      row('............'),
      row('...KKK......'),
      row('..KBBBK.KK..'),
      row('.KBWBBBKBK..'),
      row('.KBBBBBBBK..'),
      row('.KBBBbbBbK..'),
      row('..KBBbbBK...'),
      row('...KKKK.....'),
      row('............'),
      row('............'),
      row('............'),
    ],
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
    lemon: [
      row('............'),
      row('....KKKK....'),
      row('...KCCCCK...'),
      row('..KCWWCCCK..'),
      row('.KCCCCCCCCK.'),
      row('.KCCCCCCCyK.'),
      row('.KCCCCCCyyK.'),
      row('..KCCCCyyK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
    bread: [
      row('............'),
      row('...KKKKKK...'),
      row('..KNNNNNNK..'),
      row('.KNWWPNNNnK.'),
      row('.KNNNNNNNnK.'),
      row('.KNNNNNNnnK.'),
      row('.KPnnnnnnnK.'),
      row('..KnnnnnnK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
    shell: [
      row('............'),
      row('............'),
      row('....KKKK....'),
      row('...KSSSSK...'),
      row('..KSWWSSSK..'),
      row('.KSSSSSSSpK.'),
      row('.KSSSSSSppK.'),
      row('..KSppppK...'),
      row('...KKKK.....'),
      row('............'),
      row('............'),
      row('............'),
    ],
    pot: [
      row('............'),
      row('....KKKK....'),
      row('...KMMMMK...'),
      row('..KM....MK..'),
      row('.KKOooooOKK.'),
      row('.KOoooooOoK.'),
      row('.KOoooooOoK.'),
      row('.KOooooOooK.'),
      row('..KOooooK...'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
    ],
    rope: [
      row('............'),
      row('..KK........'),
      row('.KNNK.......'),
      row('.KNNnKK.....'),
      row('..KKnnNK....'),
      row('....KNNnK...'),
      row('.....KNnK...'),
      row('....KNnK....'),
      row('...KNnK.....'),
      row('...KNK......'),
      row('....K.......'),
      row('............'),
    ],
    coin: [
      row('............'),
      row('....KKKK....'),
      row('...KYYYYK...'),
      row('..KYWWYYYK..'),
      row('.KYYYYYYYYK.'),
      row('.KYYYKKYYYK.'),
      row('.KYYYYYYYyK.'),
      row('..KYYYYyyK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
    box: [
      row('............'),
      row('...KKKKKK...'),
      row('..KoNNNNNK..'),
      row('.KoNWWNnNnK.'),
      row('.KNNNNNNnnK.'),
      row('.KNKnKnKnNK.'),
      row('.KNNNNNNnnK.'),
      row('.KNnnnnnnnK.'),
      row('..KKKKKKK...'),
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

  function drawGood(ctx, kind, scale) {
    blit(ctx, GOODS[kind] || GOODS.box, 0, 0, scale);
  }

  function iconCanvas(kind, scale) {
    scale = scale || 2;
    const c = document.createElement('canvas');
    c.width = 12 * scale;
    c.height = 12 * scale;
    c.className = 'good-icon';
    c.setAttribute('aria-hidden', 'true');
    drawGood(c.getContext('2d'), kind, scale);
    return c;
  }

  function hydrate(root) {
    if (!root) return;
    root.querySelectorAll('[data-good]').forEach(function (el) {
      if (el.querySelector('canvas.good-icon')) return;
      el.insertBefore(iconCanvas(el.dataset.good, Number(el.dataset.scale) || 2), el.firstChild);
    });
  }

  return { GOODS: GOODS, drawGood: drawGood, iconCanvas: iconCanvas, hydrate: hydrate };
});
