'use strict';
/**
 * ColorMath player avatar
 * -----------------------
 * Standalone pixel-art character used as the player's representation
 * in every game. Three equipment slots for now:
 *
 *   head    — hair / helm / hood
 *   torso   — clothing / armor
 *   weapon  — held item
 *
 * Future games can drop the same loadout onto a canvas with:
 *   Avatar.draw(ctx, player.avatar, { x, y, scale, facing })
 *
 * Works in the browser (window.Avatar) and in Node (module.exports).
 */
(function (root, factory) {
  const Avatar = factory();
  if (typeof module === 'object' && module.exports) module.exports = Avatar;
  else root.Avatar = Avatar;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const W = 20;
  const H = 24;

  // Shared palette. '.' is transparent. Slot options may recolor keys.
  const PALETTE = {
    K: '#1b1228', // outline
    S: '#f0c4a0', // skin
    s: '#c4896a', // skin shade
    E: '#2a1810', // eyes / dark
    W: '#fff6e8', // highlight
    H: '#3d2416', // hair
    h: '#2a170e', // hair shade
    C: '#3d7ea6', // cloth
    c: '#2a5c7a', // cloth shade
    A: '#e3b341', // accent / belt / buckle
    M: '#c5d0dc', // metal
    m: '#7d8b9a', // metal shade
    G: '#8bd17c', // gem / magic
    B: '#8a5a32', // wood / leather
    b: '#5c3a1e', // wood shade
    R: '#d94f4f', // red cloth
    r: '#9a2f32',
    P: '#9b7ed9', // purple cloth
    p: '#6b4ea3',
  };

  const DEFAULT = { head: 'short', torso: 'tunic', weapon: 'sword' };

  function row(s) {
    if (s.length !== W) throw new Error('Avatar row must be ' + W + ' chars, got ' + s.length + ': ' + s);
    return s;
  }
  const empty = () => Array.from({ length: H }, () => '.'.repeat(W));

  // Each option is a 20×24 string grid. Layers composite in order:
  // torso → head → weapon  (weapon in front, head covers neck).
  const SLOTS = {
    head: [
      {
        id: 'short', name: 'Short Hair',
        pixels: [
          row('....................'),
          row('.......KKKKKK.......'),
          row('......KHHHHHHK......'),
          row('.....KHHHHHHHHK.....'),
          row('.....KHHHHHHHHK.....'),
          row('.....KHSSSSSSHK.....'),
          row('.....KSESSESK.......'),
          row('.....KSSSSSSK.......'),
          row('......KSSSSK........'),
          row('.......KSSK.........'),
          row('.......KSSK.........'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'long', name: 'Long Hair',
        recolor: { H: '#6b3fa0', h: '#3d2460' },
        pixels: [
          row('....................'),
          row('......KKHHHHKK......'),
          row('.....KHHHHHHHHK.....'),
          row('....KHHHHHHHHHHK....'),
          row('....KHHHHHHHHHHK....'),
          row('....KHSSSSSSSSHK....'),
          row('....KhSESSEShK......'),
          row('....KHHSSSSHHK......'),
          row('....KhHSSSSHKhK.....'),
          row('....KhhKSSKhhK......'),
          row('....KhK.KSSK.KhK....'),
          row('....KhK......KhK....'),
          row('....KhK......KhK....'),
          row('.....KK......KK.....'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'hood', name: 'Hood',
        recolor: { H: '#3d7ea6', h: '#24506a' },
        pixels: [
          row('....................'),
          row('......KKKKKKKK......'),
          row('.....KHHHHHHHHK.....'),
          row('....KHHHHHHHHHHK....'),
          row('....KHHHSSSSHHHK....'),
          row('....KHSESSESHHK.....'),
          row('....KHHSSSSSHHHK....'),
          row('....KHHHSSSSHHHK....'),
          row('....KhHHKSSKHHhK....'),
          row('.....KhHKSSKHhK.....'),
          row('......KKKSSKKK......'),
          row('.......K.SS.K.......'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'helm', name: 'Helm',
        pixels: [
          row('....................'),
          row('......KKKKKKKK......'),
          row('.....KMMMMMMMMK.....'),
          row('....KMMMMMMMMMMK....'),
          row('....KMMMWMMWMMMK....'),
          row('....KMSESSSSEMK.....'),
          row('....KMMSSSSSSMMK....'),
          row('....KMmmKSSKmmMK....'),
          row('.....KMMKSSKMMK.....'),
          row('......KKKSSKKK......'),
          row('.......K.SS.K.......'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
    ],
    torso: [
      {
        id: 'tunic', name: 'Tunic',
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KCCCCCCK......'),
          row('.....KCCCCCCCCK.....'),
          row('....KCCCCCCCCCCK....'),
          row('....KCCCCCCCCCCK....'),
          row('...KKCCCCCCCCCCKK...'),
          row('...KCCCCCCCCCCCCK...'),
          row('....KCCCCKKCCCCK....'),
          row('....KCCCKccKCCCK....'),
          row('.....KCCCCCCCCK.....'),
          row('.....KCCK..KCCK.....'),
          row('.....KccK..KccK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KBKK..KKBK.....'),
          row('.....KBBK..KBBK.....'),
        ],
      },
      {
        id: 'armor', name: 'Armor',
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KMMMMMMK......'),
          row('.....KMWMMMMWMK.....'),
          row('....KMMMMMMMMMMK....'),
          row('....KMMMKMMKMMMK....'),
          row('...KKMMMMMMMMMMKK...'),
          row('...KmMMMMMMMMMMmK...'),
          row('....KMMMMKKMMMMK....'),
          row('....KMMMKAAKMMMK....'),
          row('.....KMMMMMMMMK.....'),
          row('.....KMMK..KMMK.....'),
          row('.....KmmK..KmmK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KMKK..KKMK.....'),
          row('.....KMMK..KMMK.....'),
        ],
      },
      {
        id: 'robe', name: 'Robe',
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KPPPPPPK......'),
          row('.....KPPPPPPPPK.....'),
          row('....KPPPPPPPPPPK....'),
          row('....KPPPWGGWPPPK....'),
          row('...KKPPPPPPPPPPKK...'),
          row('...KPPPPPPPPPPPPK...'),
          row('....KPPPPKKPPPPK....'),
          row('....KPPPKppKPPPK....'),
          row('.....KPPPPPPPPK.....'),
          row('.....KPPK..KPPK.....'),
          row('....KPPPK..KPPPK....'),
          row('....KpPPK..KPPpK....'),
          row('....KPPPK..KPPPK....'),
          row('....KPPKK..KKPPK....'),
          row('....KBBK....KBBK....'),
        ],
      },
      {
        id: 'vest', name: 'Vest',
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KRRRRRRK......'),
          row('.....KRWRRRRWRK.....'),
          row('....KRRRRRRRRRRK....'),
          row('....KRRRKssKRRRK....'),
          row('...KKRRRRRRRRRRKK...'),
          row('...KrRRRRRRRRRRrK...'),
          row('....KRRRRKKRRRRK....'),
          row('....KRRRKAAKRRRK....'),
          row('.....KRRRRRRRRK.....'),
          row('.....KRRK..KRRK.....'),
          row('.....KBBK..KBBK.....'),
          row('.....KBBK..KBBK.....'),
          row('.....KbBK..KBbK.....'),
          row('.....KBKK..KKBK.....'),
          row('.....KBBK..KBBK.....'),
        ],
      },
      {
        id: 'shadow-tunic', name: 'Shadow Tunic', unlock: 'dark-hoard',
        recolor: { C: '#3a2c52', c: '#1c1428', B: '#16101c', b: '#0c0810' },
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KCCCCCCK......'),
          row('.....KCCCCCCCCK.....'),
          row('....KCCCCCCCCCCK....'),
          row('....KCCCCCCCCCCK....'),
          row('...KKCCCCCCCCCCKK...'),
          row('...KCCCCCCCCCCCCK...'),
          row('....KCCCCKKCCCCK....'),
          row('....KCCCKccKCCCK....'),
          row('.....KCCCCCCCCK.....'),
          row('.....KCCK..KCCK.....'),
          row('.....KccK..KccK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KBKK..KKBK.....'),
          row('.....KBBK..KBBK.....'),
        ],
      },
      {
        id: 'shadow-mail', name: 'Shadow Mail', unlock: 'dark-hoard',
        recolor: { M: '#2e2a42', m: '#181420', W: '#5c5280', A: '#3a3260' },
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KMMMMMMK......'),
          row('.....KMWMMMMWMK.....'),
          row('....KMMMMMMMMMMK....'),
          row('....KMMMKMMKMMMK....'),
          row('...KKMMMMMMMMMMKK...'),
          row('...KmMMMMMMMMMMmK...'),
          row('....KMMMMKKMMMMK....'),
          row('....KMMMKAAKMMMK....'),
          row('.....KMMMMMMMMK.....'),
          row('.....KMMK..KMMK.....'),
          row('.....KmmK..KmmK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KSSK..KSSK.....'),
          row('.....KMKK..KKMK.....'),
          row('.....KMMK..KMMK.....'),
        ],
      },
      {
        id: 'shadow-robe', name: 'Shadow Robe', unlock: 'dark-hoard',
        recolor: { P: '#241430', p: '#120a1c', W: '#4a3a68', G: '#322448', B: '#14101a' },
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KPPPPPPK......'),
          row('.....KPPPPPPPPK.....'),
          row('....KPPPPPPPPPPK....'),
          row('....KPPPWGGWPPPK....'),
          row('...KKPPPPPPPPPPKK...'),
          row('...KPPPPPPPPPPPPK...'),
          row('....KPPPPKKPPPPK....'),
          row('....KPPPKppKPPPK....'),
          row('.....KPPPPPPPPK.....'),
          row('.....KPPK..KPPK.....'),
          row('....KPPPK..KPPPK....'),
          row('....KpPPK..KPPpK....'),
          row('....KPPPK..KPPPK....'),
          row('....KPPKK..KKPPK....'),
          row('....KBBK....KBBK....'),
        ],
      },
      {
        id: 'shadow-vest', name: 'Shadow Vest', unlock: 'dark-hoard',
        recolor: { R: '#2a2238', r: '#141018', W: '#4e4468', A: '#3a3050', B: '#16121c', b: '#0c0a10' },
        pixels: [
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('.......KSSSSK.......'),
          row('......KRRRRRRK......'),
          row('.....KRWRRRRWRK.....'),
          row('....KRRRRRRRRRRK....'),
          row('....KRRRKssKRRRK....'),
          row('...KKRRRRRRRRRRKK...'),
          row('...KrRRRRRRRRRRrK...'),
          row('....KRRRRKKRRRRK....'),
          row('....KRRRKAAKRRRK....'),
          row('.....KRRRRRRRRK.....'),
          row('.....KRRK..KRRK.....'),
          row('.....KBBK..KBBK.....'),
          row('.....KBBK..KBBK.....'),
          row('.....KbBK..KBbK.....'),
          row('.....KBKK..KKBK.....'),
          row('.....KBBK..KBBK.....'),
        ],
      },
    ],
    weapon: [
      {
        id: 'none', name: 'Unarmed',
        pixels: empty(),
      },
      {
        id: 'sword', name: 'Sword',
        pixels: [
          row('....................'),
          row('....................'),
          row('..............KK....'),
          row('.............KWWK...'),
          row('.............KWMK...'),
          row('.............KMMK...'),
          row('.............KmMK...'),
          row('..............KK....'),
          row('.............KAAK...'),
          row('.............KBBK...'),
          row('.............KbBK...'),
          row('..............KK....'),
          row('..............KK....'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'staff', name: 'Staff',
        pixels: [
          row('....................'),
          row('.............KK.....'),
          row('............KGGK....'),
          row('...........KGWWGK...'),
          row('............KGGK....'),
          row('.............KK.....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KKK....'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'bow', name: 'Bow',
        pixels: [
          row('....................'),
          row('............KK......'),
          row('...........KBK......'),
          row('..........KbK.......'),
          row('..........KBK.......'),
          row('..........KbK.KK....'),
          row('..........KBK.WWK...'),
          row('..........KMK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('...........KBK......'),
          row('............KK......'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'mist-sword', name: 'Misty Sword', unlock: 'mist-hoard',
        recolor: { W: '#f4fbff', M: '#c8e6f8', m: '#7aa8c0', G: '#dff4ff', A: '#b9d7ea', B: '#6d8496', b: '#4a5c6c' },
        pixels: [
          row('....................'),
          row('..............G.....'),
          row('..............KK....'),
          row('.............KWWK...'),
          row('.............KWMKG..'),
          row('.............KMMK...'),
          row('.............KmMK...'),
          row('..............KK....'),
          row('.............KAAK...'),
          row('.............KBBK...'),
          row('.............KbBK...'),
          row('..............KK....'),
          row('..............KK....'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'mist-staff', name: 'Misty Staff', unlock: 'mist-hoard',
        recolor: { W: '#f4fbff', M: '#c8e6f8', m: '#7aa8c0', G: '#dff4ff', A: '#b9d7ea', B: '#6d8496', b: '#4a5c6c' },
        pixels: [
          row('....................'),
          row('.............KK.....'),
          row('............KGGK....'),
          row('...........KGWWGK...'),
          row('............KGGK....'),
          row('.............KK.....'),
          row('.............KBK....'),
          row('.............KbK.G..'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KbK....'),
          row('.............KBK....'),
          row('.............KKK....'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'mist-bow', name: 'Misty Bow', unlock: 'mist-hoard',
        recolor: { W: '#f4fbff', M: '#c8e6f8', m: '#7aa8c0', G: '#dff4ff', A: '#b9d7ea', B: '#6d8496', b: '#4a5c6c' },
        pixels: [
          row('....................'),
          row('............KK......'),
          row('...........KBK.G....'),
          row('..........KbK.......'),
          row('..........KBK.......'),
          row('..........KbK.KK....'),
          row('..........KBK.WWK...'),
          row('..........KMK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('...........KBK......'),
          row('............KK......'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
      {
        id: 'mist-axe', name: 'Misty Axe', unlock: 'mist-hoard',
        recolor: { W: '#f4fbff', M: '#c8e6f8', m: '#7aa8c0', G: '#dff4ff', A: '#b9d7ea', B: '#6d8496', b: '#4a5c6c' },
        pixels: [
          row('....................'),
          row('....................'),
          row('.........G.KKKK.....'),
          row('........KKWWWWK.....'),
          row('.......KWWWMMMK.....'),
          row('........KWWWMK......'),
          row('.........KWKK.......'),
          row('..........KAK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('..........KBK.......'),
          row('..........KbK.......'),
          row('..........KKK.......'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
          row('....................'),
        ],
      },
    ],
  };

  function optionIds(slot) {
    return SLOTS[slot].map(o => o.id);
  }

  function getOption(slot, id) {
    const list = SLOTS[slot];
    if (!list) return null;
    return list.find(o => o.id === id) || list[0];
  }

  function normalize(config) {
    const src = config && typeof config === 'object' ? config : {};
    return {
      head:   optionIds('head').includes(src.head)     ? src.head     : DEFAULT.head,
      torso:  optionIds('torso').includes(src.torso)   ? src.torso    : DEFAULT.torso,
      weapon: optionIds('weapon').includes(src.weapon) ? src.weapon   : DEFAULT.weapon,
    };
  }

  function random() {
    const pick = slot => {
      const pool = SLOTS[slot].filter(o => !o.unlock);
      return pool[Math.floor(Math.random() * pool.length)].id;
    };
    return { head: pick('head'), torso: pick('torso'), weapon: pick('weapon') };
  }

  function canEquip(slot, id, unlocks) {
    const opt = getOption(slot, id);
    if (!opt || !opt.unlock) return true;
    return (unlocks || []).indexOf(opt.unlock) >= 0;
  }

  function colorOf(ch, recolor) {
    if (!ch || ch === '.') return null;
    if (recolor && recolor[ch]) return recolor[ch];
    return PALETTE[ch] || null;
  }

  function blit(pixels, recolor, dest) {
    for (let y = 0; y < H; y++) {
      const line = pixels[y] || '';
      for (let x = 0; x < W; x++) {
        const hex = colorOf(line[x], recolor);
        if (hex) dest[y][x] = hex;
      }
    }
  }

  function compose(config) {
    const loadout = normalize(config);
    const dest = Array.from({ length: H }, () => Array(W).fill(null));
    ['torso', 'head', 'weapon'].forEach(slot => {
      const opt = getOption(slot, loadout[slot]);
      blit(opt.pixels, opt.recolor, dest);
    });
    return dest;
  }

  /**
   * Draw onto a CanvasRenderingContext2D.
   * Games should call this to stamp the player into a scene.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {{head:string,torso:string,weapon:string}} config
   * @param {{x?:number,y?:number,scale?:number,facing?:1|-1}} opts
   */
  function draw(ctx, config, opts) {
    opts = opts || {};
    const scale  = Math.max(1, opts.scale || 1);
    const x0     = opts.x || 0;
    const y0     = opts.y || 0;
    const facing = opts.facing === -1 ? -1 : 1;
    const grid   = compose(config);

    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const hex = grid[y][x];
        if (!hex) continue;
        const dx = facing === 1 ? x : (W - 1 - x);
        ctx.fillStyle = hex;
        ctx.fillRect(x0 + dx * scale, y0 + y * scale, scale, scale);
      }
    }
  }

  function paint(canvas, config) {
    if (!canvas) return;
    const scale = Math.max(1, Math.round(canvas.width / W) || 1);
    canvas.width  = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx, config, { scale: scale });
  }

  function canvasHtml(config, opts) {
    opts = opts || {};
    const className = opts.className || '';
    const scale = opts.scale || 3;
    const loadout = normalize(config);
    return '<canvas class="px-avatar ' + className + '" width="' + (W * scale) + '" height="' + (H * scale) + '"'
      + ' data-head="' + loadout.head + '" data-torso="' + loadout.torso + '" data-weapon="' + loadout.weapon + '"'
      + ' aria-hidden="true"></canvas>';
  }

  function hydrate(root) {
    if (root == null && typeof document !== 'undefined') root = document;
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('canvas.px-avatar').forEach(function (cv) {
      paint(cv, {
        head:   cv.dataset.head,
        torso:  cv.dataset.torso,
        weapon: cv.dataset.weapon,
      });
    });
  }

  function fromUser(user) {
    if (!user) return normalize(DEFAULT);
    if (user.avatar) return normalize(user.avatar);
    return normalize({
      head:   user.avatar_head,
      torso:  user.avatar_torso,
      weapon: user.avatar_weapon,
    });
  }

  return {
    W: W, H: H, PALETTE: PALETTE, SLOTS: SLOTS, DEFAULT: DEFAULT,
    HOARD_WEAPONS: ['mist-sword', 'mist-staff', 'mist-bow', 'mist-axe'],
    HOARD_CLOTHES: ['shadow-tunic', 'shadow-mail', 'shadow-robe', 'shadow-vest'],
    optionIds: optionIds, getOption: getOption, normalize: normalize, random: random,
    canEquip: canEquip,
    compose: compose, draw: draw, paint: paint, canvasHtml: canvasHtml,
    hydrate: hydrate, fromUser: fromUser,
  };
});
