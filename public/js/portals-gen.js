'use strict';
/**
 * Delivery Portals — scientific notation a × 10^n with 1 ≤ a < 10.
 * Syllabus: 3.sci-note
 *
 * A parcel shows an ordinary magnitude. Each shrink divides by a power of 10.
 * The matching portal is the same color and the coefficient size: a × 10^n.
 */
(function (root, factory) {
  const PortalsGen = factory();
  if (typeof module === 'object' && module.exports) module.exports = PortalsGen;
  else root.PortalsGen = PortalsGen;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const COLORS = [
    { id: 'ember',    color: '#d94f4f', name: 'ember' },
    { id: 'sun',      color: '#e3b341', name: 'sun' },
    { id: 'viridian', color: '#3dba6a', name: 'viridian' },
    { id: 'tide',     color: '#3db8c8', name: 'tide' },
    { id: 'cobalt',   color: '#5b8def', name: 'cobalt' },
    { id: 'violet',   color: '#9b7ed9', name: 'violet' },
  ];

  function rngFrom(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pow10(e) {
    let v = 1;
    for (let i = 0; i < e; i++) v *= 10;
    return v;
  }

  // coeffTenths = 45 means 4.5
  function fmtCoeff(coeffTenths) {
    if (coeffTenths % 10 === 0) return String(coeffTenths / 10);
    return (coeffTenths / 10).toFixed(1);
  }

  function fmtVal(coeffTenths, rem) {
    if (rem >= 1) return String(coeffTenths * pow10(rem - 1));
    if (rem === 0) return fmtCoeff(coeffTenths);
    const places = 1 - rem;
    return (coeffTenths / pow10(places)).toFixed(places);
  }

  function fmtSci(coeffTenths, exp) {
    return fmtCoeff(coeffTenths) + ' × 10<sup>' + exp + '</sup>';
  }

  function makeDispatch(hard, seed) {
    const rng = rngFrom(seed);
    const count = hard ? 6 : 4;
    const colors = shuffle(rng, COLORS).slice(0, count);
    const intCoeffs = [20, 30, 40, 50, 60, 70, 80, 90];
    const decCoeffs = [15, 25, 35, 45, 55, 65, 75, 85];
    const coeffPool = hard ? intCoeffs.concat(decCoeffs) : intCoeffs;
    const expMin = hard ? 2 : 1;
    const expMax = hard ? 5 : 3;
    const usedCoeff = {};
    const parcels = [];
    for (let i = 0; i < count; i++) {
      let tenths = pick(rng, coeffPool);
      let guard = 0;
      while (usedCoeff[tenths] && guard < 12) {
        tenths = pick(rng, coeffPool);
        guard += 1;
      }
      usedCoeff[tenths] = true;
      const exp = expMin + Math.floor(rng() * (expMax - expMin + 1));
      const col = colors[i];
      parcels.push({
        id: 'p' + i,
        colorId: col.id,
        color: col.color,
        name: col.name,
        coeffTenths: tenths,
        exp: exp,
        shrinkExp: 0,
        delivered: false,
      });
    }
    const portals = shuffle(rng, parcels.map(function (p) {
      return {
        id: p.id,
        colorId: p.colorId,
        color: p.color,
        name: p.name,
        coeffTenths: p.coeffTenths,
        exp: p.exp,
        filled: false,
      };
    }));
    return { parcels: parcels, portals: portals, hard: !!hard };
  }

  function timePoints(elapsedMs, count, misses) {
    const par = 16 * count;
    const sec = elapsedMs / 1000;
    const raw = Math.round(1000 * Math.max(0, 1 - sec / (par * 2.4)));
    return Math.max(80, raw - misses * 50);
  }

  return {
    COLORS: COLORS,
    rngFrom: rngFrom,
    pick: pick,
    shuffle: shuffle,
    pow10: pow10,
    fmtCoeff: fmtCoeff,
    fmtVal: fmtVal,
    fmtSci: fmtSci,
    makeDispatch: makeDispatch,
    timePoints: timePoints,
  };
});
