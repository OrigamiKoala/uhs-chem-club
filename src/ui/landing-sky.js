/**
 * landing-sky.js — the app's hold on the landing page's sky (src/landing/), which index.html starts before the app is here.
 *
 * The landing page flies through it; sign-in and create-account stand in front of it. Going between them keeps the one sky; leaving them
 * takes it down and frees the graphics card for the game.
 */

const JOURNEY = new Set(['/', '/landing']);
const SKY = new Set(['/login', '/register']);

export function syncLandingSky(route) {
  globalThis.window?.__sky?.show(JOURNEY.has(route) ? 'journey' : SKY.has(route) ? 'sky' : null);
}

/** Is the landing page that index.html carries already up and being used? Then the app draws nothing over it. */
export const landingIsUp = route => JOURNEY.has(route) && document.documentElement.classList.contains('sky-first') && !document.documentElement.classList.contains('app-in');

/** Settles once the sky is drawn (or cannot be), for downloads these pages can do without. */
export const skyDrawn = () => globalThis.window?.__sky?.drawn() ?? Promise.resolve();
