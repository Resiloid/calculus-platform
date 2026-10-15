'use strict';
/**
 * Pixel goods, pair-slips, and packing crates for Property Dispute.
 * Same outline/skin palette as Avatar / Kerfuffle so the square matches the rest of the market.
 */
(function (root, factory) {
  const Sprites = factory();
  if (typeof module === 'object' && module.exports) module.exports = Sprites;
  else root.DisputeSprites = Sprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const PAL = {
    K: '#1b1228',
    W: '#fff6e8',
    S: '#f0c4a0',
    Y: '#e3b341',
    y: '#b8860b',
    B: '#8a5a32',
    b: '#5c3a1e',
    M: '#c5d0dc',
    m: '#7d8b9a',
    R: '#d94f4f',
    G: '#6aaa4a',
    g: '#3d7a28',
    C: '#3d7ea6',
    F: '#58a6ff',
    O: '#d4894a',
    o: '#a65c28',
    N: '#e8e0d0',
    n: '#b8a890',
    H: '#7a4a2a',
    P: '#c4b4a0',
  };

  const T = 12;

  function row(s) {
    if (s.length !== T) throw new Error('good sprite row ' + s.length + ': ' + s);
    return s;
  }

  const GOODS = {
    ore: [
      row('............'),
      row('....KKKK....'),
      row('...KYYYYK...'),
      row('...KYWYYK...'),
      row('...KYYYYK...'),
      row('....KyYK....'),
      row('.....KKKK...'),
      row('....KBBKbK..'),
      row('....KbBKK...'),
      row('.....KK.....'),
      row('............'),
      row('............'),
    ],
    cow: [
      row('............'),
      row('...KKK......'),
      row('..KBWBK.KK..'),
      row('..KBKBKKBK..'),
      row('..KBBBBBBK..'),
      row('...KBBBBK...'),
      row('...KBbBbK...'),
      row('...KK.KK....'),
      row('...K...K....'),
      row('..KK...KK...'),
      row('............'),
      row('............'),
    ],
    lumber: [
      row('............'),
      row('............'),
      row('..KKKKKKKK..'),
      row('.KBBWWBBBBK.'),
      row('.KBBBBBBBbK.'),
      row('.KbBBBBBBbK.'),
      row('..KKKKKKKK..'),
      row('............'),
      row('............'),
      row('............'),
      row('............'),
      row('............'),
    ],
    grain: [
      row('............'),
      row('.....KY.....'),
      row('....KYKY....'),
      row('...KYK.YK...'),
      row('....KYKY....'),
      row('.....KB.....'),
      row('.....Kb.....'),
      row('.....KB.....'),
      row('.....Kb.....'),
      row('.....KK.....'),
      row('............'),
      row('............'),
    ],
    wool: [
      row('............'),
      row('....KKKK....'),
      row('...KOoOoK...'),
      row('..KOoWWOoK..'),
      row('..KOoOoOoK..'),
      row('...KOoOoK...'),
      row('....KKKK....'),
      row('.....K......'),
      row('.....K......'),
      row('....KK......'),
      row('............'),
      row('............'),
    ],
    salt: [
      row('............'),
      row('.....KK.....'),
      row('....KWWK....'),
      row('....KNNK....'),
      row('...KNNNNK...'),
      row('...KNNWNK...'),
      row('...KNNNNK...'),
      row('....KNNK....'),
      row('.....KK.....'),
      row('............'),
      row('............'),
      row('............'),
    ],
    hide: [
      row('............'),
      row('...KK..KK...'),
      row('..KHHKKHHK..'),
      row('.KHWHHHHWHK.'),
      row('.KHHHHHHHHK.'),
      row('.KHHHHHHHHK.'),
      row('..KHHHHHHK..'),
      row('...KHHHHK...'),
      row('....KHHK....'),
      row('.....KK.....'),
      row('............'),
      row('............'),
    ],
    fish: [
      row('............'),
      row('......KK....'),
      row('..KKKFWFKK..'),
      row('.KFFFFFFFKK.'),
      row('.KFFCFFFCFK.'),
      row('..KKKFfFKK..'),
      row('.....KKK....'),
      row('............'),
      row('............'),
      row('............'),
      row('............'),
      row('............'),
    ],
  };

  function blit(ctx, grid, x0, y0, scale) {
    scale = scale || 1;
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

  function drawGood(ctx, key, x, y, scale) {
    const grid = GOODS[key];
    if (!grid) return;
    blit(ctx, grid, x, y, scale || 1);
  }

  function roundToken(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill || '#efe4c8';
    ctx.fill();
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function roundRect(ctx, x, y, w, h, fill) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, 4) : ctx.rect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawPairSlip(ctx, left, right, cx, cy) {
    roundRect(ctx, cx - 32, cy - 20, 64, 40, '#efe4c8');
    ctx.fillStyle = '#d8c8a8';
    ctx.fillRect(cx - 30, cy - 16, 24, 24);
    ctx.fillRect(cx + 6, cy - 16, 24, 24);
    ctx.strokeStyle = '#6a4a28';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 30, cy - 16, 24, 24);
    ctx.strokeRect(cx + 6, cy - 16, 24, 24);
    drawGood(ctx, left, cx - 30, cy - 16, 2);
    drawGood(ctx, right, cx + 6, cy - 16, 2);
    ctx.fillStyle = '#1b1228';
    ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×', cx, cy - 4);
  }

  function drawCrate(ctx, members, cx, cy) {
    roundRect(ctx, cx - 28, cy - 22, 56, 44, '#8a5a32');
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(cx - 22, cy - 10, 44, 26);
    ctx.fillStyle = '#c4a574';
    ctx.fillRect(cx - 22, cy - 18, 44, 8);
    ctx.strokeStyle = '#1b1228';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 22, cy - 10, 44, 26);
    if (!members || !members.length) {
      ctx.fillStyle = '#efe4c8';
      ctx.font = '700 16px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('∅', cx, cy + 4);
      return;
    }
    const shown = members.slice(0, 2);
    const ox = shown.length === 1 ? cx - 12 : cx - 24;
    shown.forEach(function (key, i) {
      drawGood(ctx, key, ox + i * 26, cy - 8, 2);
    });
  }

  function caption(ctx, text, x, y) {
    ctx.fillStyle = '#1a1410';
    ctx.font = '700 8px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, x, y);
  }

  function drawToken(ctx, item, x, y) {
    ctx.imageSmoothingEnabled = false;
    if (item.kind === 'pair') {
      drawPairSlip(ctx, item.left, item.right, x, y);
      caption(ctx, item.name, x, y + 18);
      return;
    }
    if (item.kind === 'pack') {
      drawCrate(ctx, item.members, x, y);
      caption(ctx, item.name, x, y + 20);
      return;
    }
    const key = item.good || item.id;
    drawGood(ctx, key, x - 18, y - 20, 3);
    caption(ctx, item.name || key, x, y + 18);
  }

  function atom(key, x, y) {
    return { id: key, kind: 'atom', good: key, name: key, x: x, y: y };
  }
  function pair(a, b, x, y) {
    return {
      id: a + '×' + b, kind: 'pair', left: a, right: b,
      name: '(' + a + ', ' + b + ')', x: x, y: y,
    };
  }
  function pack(members, x, y) {
    const keys = members.slice().sort();
    return {
      id: 'P:' + keys.join(','),
      kind: 'pack',
      members: keys,
      name: keys.length ? '{' + keys.join(', ') + '}' : '∅',
      x: x, y: y,
    };
  }

  function paintScene(ctx, w, h, spec) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#d2c0a0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6a4a28';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#8a6a40';
    ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(spec.tag || 'the day’s universe', 8, 16);

    if (spec.circle) {
      ctx.beginPath();
      ctx.arc(spec.circle.x, spec.circle.y, spec.circle.r, 0, Math.PI * 2);
      ctx.fillStyle = (spec.circle.color || '#e3b341') + '40';
      ctx.fill();
      ctx.strokeStyle = spec.circle.color || '#e3b341';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    (spec.items || []).forEach(function (it) {
      drawToken(ctx, it, it.x, it.y);
    });
  }

  const DEMOS = {
    union: {
      tag: 'A ∪ B',
      circle: { x: 120, y: 118, r: 78, color: '#e3b341' },
      items: [atom('ore', 58, 118), atom('lumber', 120, 118), atom('cow', 182, 118), atom('fish', 120, 48)],
    },
    inter: {
      tag: 'A ∩ B',
      circle: { x: 120, y: 118, r: 28, color: '#58a6ff' },
      items: [atom('ore', 58, 118), atom('lumber', 120, 118), atom('cow', 182, 118), atom('fish', 120, 48)],
    },
    diff: {
      tag: 'A ∖ B',
      circle: { x: 58, y: 118, r: 28, color: '#3fb950' },
      items: [atom('ore', 58, 118), atom('lumber', 120, 118), atom('cow', 182, 118), atom('fish', 120, 48)],
    },
    compl: {
      tag: 'Aᶜ',
      circle: { x: 182, y: 100, r: 58, color: '#bf91f3' },
      items: [atom('ore', 58, 70), atom('lumber', 58, 140), atom('cow', 182, 70), atom('fish', 182, 140)],
    },
    cart: {
      tag: 'A × B',
      circle: { x: 88, y: 108, r: 78, color: '#e3b341' },
      items: [
        pair('ore', 'cow', 52, 72), pair('ore', 'fish', 120, 72),
        pair('lumber', 'cow', 52, 142), pair('lumber', 'fish', 120, 142),
        pair('ore', 'lumber', 200, 72), pair('cow', 'fish', 200, 142),
      ],
    },
    power: {
      tag: '𝒫(A)',
      circle: { x: 88, y: 108, r: 78, color: '#58a6ff' },
      items: [
        pack([], 52, 72), pack(['ore'], 120, 72),
        pack(['lumber'], 52, 142), pack(['ore', 'lumber'], 120, 142),
        pack(['cow'], 200, 72), pack(['cow', 'fish'], 200, 142),
      ],
    },
    venn: {
      tag: 'A ∩ B  (lens)',
      circle: { x: 120, y: 118, r: 28, color: '#f85149' },
      items: [atom('ore', 58, 118), atom('lumber', 120, 118), atom('cow', 182, 118), atom('fish', 120, 48)],
    },
    ident: {
      tag: 'A ∪ B = B ∪ A',
      circle: { x: 120, y: 118, r: 78, color: '#d4894a' },
      items: [atom('ore', 58, 118), atom('lumber', 120, 118), atom('cow', 182, 118), atom('fish', 120, 48)],
    },
  };

  function paintDemo(canvas, id) {
    if (!canvas) return;
    const spec = DEMOS[id];
    if (!spec) return;
    const ctx = canvas.getContext('2d');
    paintScene(ctx, canvas.width, canvas.height, spec);
  }

  function hydrate(root) {
    if (root == null && typeof document !== 'undefined') root = document;
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('canvas[data-demo]').forEach(function (cv) {
      paintDemo(cv, cv.dataset.demo);
    });
  }

  return {
    PAL: PAL,
    GOODS: GOODS,
    drawGood: drawGood,
    drawToken: drawToken,
    paintDemo: paintDemo,
    hydrate: hydrate,
    DEMOS: DEMOS,
  };
});
