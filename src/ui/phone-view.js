/**
 * phone-view.js — Which way up a phone is being held, by the same queries the phone stylesheet uses (`styles/mobile-bench.css`).
 * Loadable in plain Node: no window means no phone.
 */
export const SIDEWAYS = '(pointer: coarse) and (max-height: 500px) and (orientation: landscape)';
export const UPRIGHT = '(max-width: 768px) and (orientation: portrait)';

/** 'sideways', 'upright', or null on anything larger than a phone. */
export function phoneView() {
  if (typeof window === 'undefined' || !window.matchMedia) return null;
  if (window.matchMedia(SIDEWAYS)?.matches) return 'sideways';
  return window.matchMedia(UPRIGHT)?.matches ? 'upright' : null;
}
