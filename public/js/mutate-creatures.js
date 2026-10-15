'use strict';
/**
 * Mutation Lab creature roster — up to 10 vat-born beasts.
 * Shared by the browser (window.MutateCreatures) and Node seed (module.exports).
 */
(function (root, factory) {
  const MutateCreatures = factory();
  if (typeof module === 'object' && module.exports) module.exports = MutateCreatures;
  else root.MutateCreatures = MutateCreatures;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const ROSTER = [
    { slug: 'ember-drake', name: 'Ember Drake', hue: '#d94f4f', shape: 'drake' },
    { slug: 'moss-hound',  name: 'Moss Hound',  hue: '#3dba6a', shape: 'hound' },
    { slug: 'tide-serpent',name: 'Tide Serpent',hue: '#3db8c8', shape: 'serpent' },
    { slug: 'storm-lynx',  name: 'Storm Lynx',  hue: '#5b8def', shape: 'lynx' },
    { slug: 'glass-owl',   name: 'Glass Owl',   hue: '#c5d0dc', shape: 'owl' },
    { slug: 'cinder-boar', name: 'Cinder Boar', hue: '#e08a3a', shape: 'boar' },
    { slug: 'thorn-stag',  name: 'Thorn Stag',  hue: '#8a5a32', shape: 'stag' },
    { slug: 'dust-moth',   name: 'Dust Moth',   hue: '#9b7ed9', shape: 'moth' },
    { slug: 'iron-toad',   name: 'Iron Toad',   hue: '#6a8a6a', shape: 'toad' },
    { slug: 'dawn-fox',    name: 'Dawn Fox',    hue: '#e3b341', shape: 'fox' },
  ];

  function pick(roster, mixKey, seed) {
    const list = (roster && roster.length) ? roster : ROSTER;
    let h = (seed >>> 0) || 1;
    const s = String(mixKey || '');
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
    return list[h % list.length];
  }

  function html(creature, traitA, traitB, square) {
    const c = creature || ROSTER[0];
    const a = traitA || {};
    const b = (square ? traitA : traitB) || a;
    const title = c.name + (a.name ? ' · ' + a.name + (square || !b.name || b.id === a.id ? '' : '/' + b.name) : '');
    return '<div class="mutant mut-' + c.shape + (square ? ' big' : '') + '" style="--hue:' + c.hue +
      ';--ta:' + (a.color || c.hue) + ';--tb:' + (b.color || c.hue) + '" title="' + title + '">' +
      '<div class="mut-body"></div>' +
      '<div class="mut-head"></div>' +
      '<div class="mut-ear l"></div><div class="mut-ear r"></div>' +
      '<div class="mut-eye l"></div><div class="mut-eye r"></div>' +
      '<div class="mut-limb f"></div><div class="mut-limb b"></div>' +
      '<div class="mut-tr a mut-' + (a.id || 'fur') + '">' + (a.emoji || '') + '</div>' +
      '<div class="mut-tr b mut-' + (b.id || 'fur') + '">' + (b.emoji || '') + '</div>' +
    '</div>';
  }

  return { ROSTER: ROSTER, pick: pick, html: html };
});
