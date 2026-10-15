'use strict';
/**
 * Pixel tiles for Quest Board Kerfuffle (atoms + Arachneed).
 */
(function (root, factory) {
  const Sprites = factory();
  if (typeof module === 'object' && module.exports) module.exports = Sprites;
  else root.KerfuffleSprites = Sprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const PALETTE = {
    K: '#1b1228',
    S: '#f0c4a0',
    E: '#2a1810',
    W: '#fff6e8',
    B: '#8a5a32',
    b: '#5c3a1e',
    A: '#e3b341',
    a: '#b8860b',
    M: '#c5d0dc',
    m: '#7d8b9a',
    G: '#8bd17c',
    R: '#d94f4f',
    r: '#9a2f32',
    P: '#9b7ed9',
    p: '#6b4ea3',
    N: '#9aa3ad',
    n: '#5c6670',
    Y: '#f0d060',
    C: '#3d7ea6',
    c: '#2a5c7a',
  };

  function rows(w, lines) {
    return lines.map(function (s) {
      if (s.length !== w) throw new Error('sprite row len ' + s.length + ' want ' + w + ': ' + s);
      return s;
    });
  }

  const TILE = 16;
  const ATOMS = {
    boar: rows(TILE, [
      '................',
      '......KKKKK.....',
      '.....KBBBBBK....',
      '....KBBBBBBBK...',
      '...KBBWWBBBBK...',
      '...KBBE.EBBBKK..',
      '...KBBSSSSBBWK..',
      '....KBBBBBBK.K..',
      '....KKbBBBKKKK..',
      '...KK.KBBK......',
      '...K..KBBK......',
      '...K..KbBK......',
      '..KK...KK.......',
      '................',
      '................',
      '................',
    ]),
    gold: rows(TILE, [
      '................',
      '......KKKK......',
      '.....KAAAAK.....',
      '....KAWWWAAK....',
      '....KAAAAAAK....',
      '.....KAAaAK.....',
      '....KKKKKKKK....',
      '...KAAAAAAAAK...',
      '...KAWWWWWWAK...',
      '...KAAAAAAAAK...',
      '....KAAAAAAK....',
      '.....KAAAAK.....',
      '......KKKK......',
      '................',
      '................',
      '................',
    ]),
    wolf: rows(TILE, [
      '................',
      '....KK....KK....',
      '...KNKK..KKNK...',
      '...KNNK..KNNK...',
      '....KNNNNNNK....',
      '....KNWE.EWK....',
      '....KNNNNNNK....',
      '.....KNNnNK.....',
      '....KKNNNNKK....',
      '...K.KNNNNK.K...',
      '...K.KNNnNK.K...',
      '..KK..KNNK..KK..',
      '......K..K......',
      '......K..K......',
      '................',
      '................',
    ]),
    apple: rows(TILE, [
      '................',
      '........KK......',
      '.......KGK......',
      '......KGGK......',
      '.....KKKKKK.....',
      '....KRRRRRRK....',
      '...KRRWWRRRRK...',
      '...KRRRRRRRRK...',
      '...KRRRRRRrRK...',
      '....KRRRRRrK....',
      '.....KRRRRK.....',
      '......KKKK......',
      '................',
      '................',
      '................',
      '................',
    ]),
    fish: rows(TILE, [
      '................',
      '................',
      '..........KK....',
      '....KKKK.KCCK...',
      '...KCCCCKKCcK...',
      '..KCCWCCCCCKK...',
      '.KCCECCCCCCCK...',
      '..KCCCCCCCCCK...',
      '...KCCCCCCKK....',
      '....KKKK.KCK....',
      '..........KK....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]),
    lantern: rows(TILE, [
      '................',
      '......KKKK......',
      '.....KMMMMK.....',
      '.....KMWWMK.....',
      '....KKYYYYKK....',
      '...KYWWYYYYYK...',
      '...KYWYYYYYYK...',
      '...KYYYYYYYAK...',
      '....KYYYYYYK....',
      '.....KYYYYK.....',
      '......KmmK......',
      '......KmmK......',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
    ]),
    crate: rows(TILE, [
      '................',
      '...KKKKKKKKKK...',
      '...KBBBBBBBBK...',
      '...KBWWWWWWBK...',
      '...KBBBBBBBBK...',
      '...KBWWWWWWBK...',
      '...KBBBBBBBBK...',
      '...KBBBBBBBBK...',
      '...KBbbbbbbBK...',
      '...KKKKKKKKKK...',
      '....K......K....',
      '....K......K....',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
    ]),
  };

  const NPC_W = 20;
  const NPC_H = 24;
  const ARACHNEED = rows(NPC_W, [
    '....................',
    '.......KKKKKK.......',
    '......KPPPPPPK......',
    '.....KPPEEEPPEK.....',
    '.....KPE.EE.EPK.....',
    '.....KPSSSSSSPK.....',
    '......KPSSSSPK......',
    '.......KPPPPK.......',
    '....K.KKGGGGKK.K....',
    '...K.KGGGGGGGGK.K...',
    '..K..KGppppppGK..K..',
    '.K...KKGGGGGGKK...K.',
    'K.....KGGGGGGK.....K',
    '......KKGGGGKK......',
    '.....K..KGGK..K.....',
    '....K....KK....K....',
    '...K.....KK.....K...',
    '..K......KK......K..',
    '.K...............K..',
    'K.................K.',
    '....................',
    '....................',
    '....................',
    '....................',
  ]);

  function paintGrid(canvas, grid, pal, scale) {
    if (!canvas) return;
    const h = grid.length;
    const w = grid[0].length;
    scale = scale || Math.max(1, Math.round(canvas.width / w) || 3);
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = grid[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch] || '#fff';
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }

  function atomCanvasHtml(id, scale) {
    scale = scale || 3;
    return '<canvas class="px-atom" data-atom="' + id + '" width="' + (TILE * scale) + '" height="' + (TILE * scale) + '" aria-hidden="true"></canvas>';
  }

  function npcCanvasHtml(scale) {
    scale = scale || 3;
    return '<canvas class="px-npc" data-npc="arachneed" width="' + (NPC_W * scale) + '" height="' + (NPC_H * scale) + '" aria-hidden="true"></canvas>';
  }

  function hydrate(root) {
    if (root == null && typeof document !== 'undefined') root = document;
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('canvas.px-atom').forEach(function (cv) {
      const grid = ATOMS[cv.dataset.atom];
      if (grid) paintGrid(cv, grid, PALETTE);
    });
    root.querySelectorAll('canvas.px-npc').forEach(function (cv) {
      paintGrid(cv, ARACHNEED, PALETTE);
    });
  }

  return {
    TILE: TILE,
    ATOMS: ATOMS,
    PALETTE: PALETTE,
    ARACHNEED: ARACHNEED,
    NPC_W: NPC_W,
    NPC_H: NPC_H,
    atomCanvasHtml: atomCanvasHtml,
    npcCanvasHtml: npcCanvasHtml,
    hydrate: hydrate,
    paintGrid: paintGrid,
  };
});
