'use strict';
/**
 * Pixel loot for Quest Spoils — coin bags, sacks, and whole items.
 */
(function (root, factory) {
  const Sprites = factory();
  if (typeof module === 'object' && module.exports) module.exports = Sprites;
  else root.LootSprites = Sprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const PAL = {
    K: '#1b1228',
    W: '#fff6e8',
    Y: '#e3b341',
    y: '#b8862a',
    R: '#d94f4f',
    r: '#9a2f32',
    G: '#8bd17c',
    g: '#3d7a28',
    B: '#8a5a32',
    b: '#5c3a1e',
    M: '#c5d0dc',
    m: '#7d8b9a',
    P: '#9b7ed9',
    p: '#6b4ea3',
    C: '#3d7ea6',
    c: '#2a5c7a',
    O: '#d4894a',
    o: '#a65c28',
  };

  function row(s) {
    if (s.length !== 12) throw new Error('loot row ' + s.length);
    return s;
  }

  const GRID = {
    gold: [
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
    potion: [
      row('....KKKK....'),
      row('....KWWK....'),
      row('....KKKK....'),
      row('...KPPPPK...'),
      row('..KPPWWPPK..'),
      row('.KPPPPPPPpK.'),
      row('.KPPPPPPPpK.'),
      row('.KPPPPPPppK.'),
      row('..KPPPPPpK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
    ],
    arrow: [
      row('............'),
      row('K...........'),
      row('.KK.........'),
      row('..KMK.......'),
      row('...KBK......'),
      row('....KBK.....'),
      row('.....KBK....'),
      row('......KBK...'),
      row('.......KRK..'),
      row('........KRK.'),
      row('.........KK.'),
      row('............'),
    ],
    grain: [
      row('............'),
      row('...KKKKKK...'),
      row('..KOOOOOOK..'),
      row('.KOWWOOOOoK.'),
      row('.KOOOOOOOoK.'),
      row('.KOOOOOOooK.'),
      row('.KOOOOOOooK.'),
      row('..KOOOOOoK..'),
      row('...KBBBBK...'),
      row('....KKKK....'),
      row('............'),
      row('............'),
    ],
    cloth: [
      row('............'),
      row('..KKKKKKKK..'),
      row('.KCCCCCCCCK.'),
      row('.KCWWCCCCCK.'),
      row('.KCCCCCCCCK.'),
      row('.KCCCCCCCcK.'),
      row('.KCCCCCCccK.'),
      row('..KCCCCCcK..'),
      row('...KKKKKK...'),
      row('............'),
      row('............'),
      row('............'),
    ],
    sword: [
      row('.........KK.'),
      row('........KMWK'),
      row('.......KMMK.'),
      row('......KMMK..'),
      row('.....KMMK...'),
      row('....KMMK....'),
      row('..KKBBKK....'),
      row('.KBBBBBK....'),
      row('..KKBBK.....'),
      row('....KK......'),
      row('............'),
      row('............'),
    ],
    helm: [
      row('............'),
      row('...KKKKKK...'),
      row('..KMMMMMMK..'),
      row('.KMMWWMMMmK.'),
      row('.KMMMMMMMmK.'),
      row('.KMMKKKMmmK.'),
      row('.KMKKKKKKmK.'),
      row('..KK...KK...'),
      row('............'),
      row('............'),
      row('............'),
      row('............'),
    ],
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
    lantern: [
      row('....KKKK....'),
      row('....KBBK....'),
      row('...KKKKKK...'),
      row('..KYYYYYYK..'),
      row('.KYWWYYYYYK.'),
      row('.KYYYYYYYyK.'),
      row('.KYYYYYYyyK.'),
      row('..KYYYYYyK..'),
      row('...KBBBBK...'),
      row('....KKKK....'),
      row('............'),
      row('............'),
    ],
    boots: [
      row('............'),
      row('..KKK..KKK..'),
      row('.KBBK.KBBK..'),
      row('.KBBK.KBBK..'),
      row('.KBBk.KBBk..'),
      row('.KBBK.KBBK..'),
      row('.KBBBKKBBBK.'),
      row('.KbbbbKbbbK.'),
      row('..KKKKKKKK..'),
      row('............'),
      row('............'),
      row('............'),
    ],
    amulet: [
      row('....KKKK....'),
      row('...KYYYYK...'),
      row('..KYK..KYK..'),
      row('..KYK..KyK..'),
      row('...KYYYYK...'),
      row('....KGGK....'),
      row('...KGWWGK...'),
      row('...KGGGK....'),
      row('....KKK.....'),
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

  function drawIcon(ctx, key, cx, cy, r, amount) {
    amount = amount == null ? 1 : Math.max(0, Math.min(1, amount));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * amount, false);
    ctx.closePath();
    ctx.clip();
    const scale = Math.max(2, Math.round((r * 2) / 12));
    const grid = GRID[key] || GRID.gold;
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

  return { drawIcon: drawIcon, GRID: GRID };
});
