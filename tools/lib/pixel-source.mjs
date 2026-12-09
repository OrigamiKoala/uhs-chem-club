/**
 * pixel-source.mjs — Which files a baked pixel map depends on, and their hash.
 *
 * A map is baked from its place's `sources` (src/pixel/places.js) and everything under src/three/ they import:
 * a world's prop folder, shared materials, the walk grid. Any edit there changes the hash, so `verify:pixel`
 * flags the map as stale until it is re-baked. Used by both tools/gen-pixel-maps.mjs and tools/verify-pixel.mjs.
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const TOOLS = new URL('../', import.meta.url);
const THREE_DIR = new URL('../src/three/', TOOLS).href;
const IMPORT = /(?:^|[^.\w])(?:import|export)\s*(?:[^'";()]*?\s+from\s*)?\(?\s*['"](\.{1,2}\/[^'"]+)['"]/gm;

/** Every file under src/three/ the place is baked from, sorted (absolute URLs). */
export function placeSourceFiles(place) {
  const seen = new Set();
  const visit = url => {
    if (seen.has(url.href) || !url.href.startsWith(THREE_DIR)) return;
    seen.add(url.href);
    if (!url.pathname.endsWith('.js')) return;
    let text;
    try { text = readFileSync(url, 'utf8'); } catch { return; }
    for (const m of text.matchAll(IMPORT)) visit(new URL(m[1], url));
  };
  for (const f of place.sources) visit(new URL(f, TOOLS));
  return [...seen].sort();
}

/** The hash stored in a baked map as `source`. */
export function placeSourceHash(place) {
  const h = createHash('sha1');
  for (const href of placeSourceFiles(place)) {
    h.update(href.slice(THREE_DIR.length));
    try { h.update(readFileSync(new URL(href))); } catch { h.update('missing'); }
  }
  return h.digest('hex').slice(0, 12);
}
