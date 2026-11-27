/**
 * NEON RIFT - Combat Guard & Posture Compatibility Shim (assets/guard.js)
 * 
 * Guard and parry mechanics have been cleanly removed from Neon Rift.
 * This lightweight zero-overhead pass-through shim preserves compatibility
 * for residual callers:
 * - No guard/block keybindings, gamepad buttons, or virtual shield touch pads are bound.
 * - No posture meters or HUD elements are rendered.
 * - applyHit returns 'hit' directly without block/parry interception.
 */

(function () {
  'use strict';

  if (typeof window === 'undefined') return;

  window.NR = window.NR || {};

  const guardShim = {
    applyHit: function (target, dmg, opts) {
      return 'hit';
    },
    updateCombatant: function () {},
    ensureShieldTouchPad: function () {},
    triggerHitstop: function () {},
    poses: {
      block: null,
      parry: null,
      stagger: null,
      guardBroken: null
    }
  };

  window.NR.guard = guardShim;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = guardShim;
  }
})();

export default (typeof window !== 'undefined' && window.NR ? window.NR.guard : {});
export const guard = (typeof window !== 'undefined' && window.NR ? window.NR.guard : {});
