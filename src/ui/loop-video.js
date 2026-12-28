/**
 * loop-video.js — the short silent videos the pages use at 3D On: the top of Learn and Practice, and Vess's portrait.
 *
 * `loops.json` lists them, `tools/briefing-films/make-loops.mjs` renders them from code into `public/loops/`. The pixel scenes in
 * `src/pixel/` stand in the same places at 3D Off. A video plays only while it is on screen, so a hidden one (the page tops are left
 * out on a phone) is never fetched. With reduced motion the poster is shown instead.
 */

import spec from './loops.json' with { type: 'json' };
import { session } from '../session.js';

const BASE = `${import.meta.env?.BASE_URL || '/'}loops/`;

export const hasLoop = id => Boolean(spec.loops[id]);

function still() {
  return Boolean(session.reduceMotion || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
}

/** The markup of one loop. It starts by itself once it is in the document and in view. */
export function loopHtml(id, cls = '') {
  if (!hasLoop(id)) return '';
  const [w, h] = spec.loops[id].size;
  if (still()) return `<img class="${cls}" src="${BASE}${id}.jpg" width="${w}" height="${h}" alt="" />`;
  return `<video class="${cls}" data-loop="${id}" width="${w}" height="${h}" muted loop playsinline disablepictureinpicture preload="none" poster="${BASE}${id}.jpg" src="${BASE}${id}.mp4" aria-hidden="true" tabindex="-1"></video>`;
}

const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!target.isConnected) { seen.unobserve(target); continue; }
    // Refused (a phone saving power): the poster stays up.
    if (isIntersecting) target.play()?.catch?.(() => {});
    else target.pause();
  }
});

/** Watch the loops inside `root`. The attribute alone does not mute a video made from markup in every browser. */
export function watchLoops(root) {
  const list = root.matches?.('video[data-loop]') ? [root] : root.querySelectorAll?.('video[data-loop]') || [];
  for (const v of list) {
    if (v.dataset.watched) continue;
    v.dataset.watched = '1';
    v.muted = true;
    seen?.observe(v);
  }
}

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const start = () => {
    watchLoops(document);
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n instanceof Element) watchLoops(n); })
      .observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
