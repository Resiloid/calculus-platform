'use strict';
/**
 * Walk the village/market pawn between map pins.
 */
(function (root) {
  const MapPawn = {
    duration: function (from, to) {
      const d = Math.hypot((to.x - from.x), (to.y - from.y));
      return Math.min(1200, Math.max(380, d * 14));
    },
    place: function (el, n) {
      if (!el || !n) return;
      el.style.left = n.x + '%';
      el.style.top = n.y + '%';
    },
    walk: function (el, from, to) {
      if (!el || !to) return;
      if (!from || (from.x === to.x && from.y === to.y)) {
        el.classList.remove('walking');
        MapPawn.place(el, to);
        return;
      }
      const ms = MapPawn.duration(from, to);
      el.style.transitionDuration = ms + 'ms';
      el.classList.add('walking');
      MapPawn.place(el, to);
      window.clearTimeout(el._walkTimer);
      el._walkTimer = window.setTimeout(function () {
        el.classList.remove('walking');
      }, ms + 50);
    },
  };
  root.MapPawn = MapPawn;
})(typeof globalThis !== 'undefined' ? globalThis : this);
