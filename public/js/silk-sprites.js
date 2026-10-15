'use strict';
/**
 * Glyphs and tinted silk-folk for the Spider Kingdom.
 */
(function (root, factory) {
  const Base = (typeof module === 'object' && module.exports)
    ? require('./kerfuffle-sprites')
    : root.KerfuffleSprites;
  const SilkSprites = factory(Base);
  if (typeof module === 'object' && module.exports) module.exports = SilkSprites;
  else root.SilkSprites = SilkSprites;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Base) {

  const PALETTE = Base ? Object.assign({}, Base.PALETTE) : {};
  PALETTE.K = PALETTE.K || '#1b1228';
  PALETTE.Y = PALETTE.Y || '#f0d060';
  PALETTE.A = PALETTE.A || '#e3b341';
  PALETTE.W = PALETTE.W || '#fff6e8';
  PALETTE.C = PALETTE.C || '#3d7ea6';
  PALETTE.P = PALETTE.P || '#9b7ed9';
  PALETTE.G = PALETTE.G || '#8bd17c';
  PALETTE.R = PALETTE.R || '#d94f4f';
  PALETTE.N = PALETTE.N || '#9aa3ad';
  PALETTE.M = PALETTE.M || '#c5d0dc';

  function rows(w, lines) {
    return lines.map(function (s) {
      if (s.length !== w) throw new Error('glyph row len ' + s.length + ' want ' + w);
      return s;
    });
  }
  const TILE = 16;
  const GLYPHS = {
    star: rows(TILE, [
      '................',
      '.......KK.......',
      '......KYYK......',
      '......KYYK......',
      '....KKYYYYKK....',
      '...KYYYYYYYYK...',
      '..KYYYYYYYYYYK..',
      '.KYYKKYYYYKKYYK.',
      '..KK..KYYK..KK..',
      '......KYYK......',
      '.....KYYYYK.....',
      '....KYYKKYYK....',
      '...KYYK..KYYK...',
      '...KK......KK...',
      '................',
      '................',
    ]),
    moon: rows(TILE, [
      '................',
      '.....KKKKK......',
      '....KWWWWWKK....',
      '...KWWWCCCCK....',
      '...KWWCCCCCK....',
      '..KWWCCCCCCK....',
      '..KWCCCCCCCK....',
      '..KWCCCCCCCK....',
      '..KWWCCCCCK.....',
      '...KWWCCCK......',
      '...KWWWKK.......',
      '....KKKK........',
      '................',
      '................',
      '................',
      '................',
    ]),
    web: rows(TILE, [
      '................',
      'K..............K',
      '.K.....KK.....K.',
      '..K...KWWK...K..',
      '...K.KWWWWK.K...',
      '....KWWKKWWK....',
      '...KWWK..KWWK...',
      '..KWWK.KK.KWWK..',
      '...KWWK..KWWK...',
      '....KWWKKWWK....',
      '...K.KWWWWK.K...',
      '..K...KWWK...K..',
      '.K.....KK.....K.',
      'K..............K',
      '................',
      '................',
    ]),
    fang: rows(TILE, [
      '................',
      '....KK....KK....',
      '...KWWK..KWWK...',
      '...KWWK..KWWK...',
      '...KWYK..KWYK...',
      '....KYK..KYK....',
      '....KYK..KYK....',
      '.....KK..KK.....',
      '.....KK..KK.....',
      '......K..K......',
      '......K..K......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]),
    gem: rows(TILE, [
      '................',
      '......KKKK......',
      '.....KPPPPK.....',
      '....KPWWPPPK....',
      '...KPPPPPPPPK...',
      '...KPPPPPPPPK...',
      '....KPPPPPPK....',
      '.....KPPPPK.....',
      '......KPPK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]),
    drop: rows(TILE, [
      '................',
      '.......KK.......',
      '......KGGK......',
      '.....KGWGGK.....',
      '....KGGGGGGK....',
      '...KGGGGGGGGK...',
      '...KGGGGGGGGK...',
      '...KGGGGGGGGK...',
      '....KGGGGGGK....',
      '.....KGGGGK.....',
      '......KGGK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
    ]),
  };

  const TINTS = {
    purple: { P: '#9b7ed9', p: '#6b4ea3', G: '#8bd17c' },
    teal:   { P: '#3aa8a8', p: '#246868', G: '#7ed0c8' },
    amber:  { P: '#e3b341', p: '#9a6b12', G: '#f0d060' },
    rose:   { P: '#d94f7a', p: '#9a2f50', G: '#f0a0b8' },
  };
  const TINT_IDS = ['purple', 'teal', 'amber', 'rose'];

  function palFor(tint) {
    const base = Object.assign({}, PALETTE);
    const t = TINTS[tint] || TINTS.purple;
    base.P = t.P; base.p = t.p; base.G = t.G;
    return base;
  }

  function glyphHtml(id, scale) {
    scale = scale || 3;
    return '<canvas class="px-glyph" data-glyph="' + id + '" width="' + (TILE * scale) + '" height="' + (TILE * scale) + '" aria-hidden="true"></canvas>';
  }

  function spiderHtml(tint, scale) {
    scale = scale || 3;
    const w = (Base && Base.NPC_W) || 20;
    const h = (Base && Base.NPC_H) || 24;
    return '<canvas class="px-silk" data-tint="' + tint + '" width="' + (w * scale) + '" height="' + (h * scale) + '" aria-hidden="true"></canvas>';
  }

  function hydrate(root) {
    if (!Base) return;
    if (root == null && typeof document !== 'undefined') root = document;
    if (!root || !root.querySelectorAll) return;
    Base.hydrate(root);
    root.querySelectorAll('canvas.px-glyph').forEach(function (cv) {
      const grid = GLYPHS[cv.dataset.glyph];
      if (grid) Base.paintGrid(cv, grid, PALETTE);
    });
    root.querySelectorAll('canvas.px-silk').forEach(function (cv) {
      Base.paintGrid(cv, Base.ARACHNEED, palFor(cv.dataset.tint));
    });
  }

  return {
    GLYPHS: GLYPHS,
    TINT_IDS: TINT_IDS,
    glyphHtml: glyphHtml,
    spiderHtml: spiderHtml,
    hydrate: hydrate,
  };
});
