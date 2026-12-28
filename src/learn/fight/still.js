/** Whether the player has asked for less motion, in the game or in their system. */
export function reducedMotion() {
  try { if (localStorage.getItem('avalon_motion_pref') === 'true') return true; } catch { /* storage can be blocked */ }
  try { return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}
