/**
 * gen-avalon-sprites.mjs — Draw the Avalon for the 3D Off game, and write down where it stands on every world.
 *
 * The pictures are the 3D ship itself seen from above and from the side (`tools/lib/avalon-pixels.mjs`); the landing spots are the ones
 * the 3D voyage picks (`solveLanding`). Run it after a change to the ship's shape, or when `verify:avalon` or `verify:voyage` asks.
 *
 *   node tools/gen-avalon-sprites.mjs [--ship]     --ship draws the pictures only and keeps the landing spots (a second, not a minute)
 *
 * Writes `src/pixel/avalon.json`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const { avalonPixels } = await import('./lib/avalon-pixels.mjs');
const { landingOf } = await import('./lib/avalon-landing.mjs');
const { PLACES } = await import('../src/pixel/places.js');

const OUT = new URL('../src/pixel/avalon.json', import.meta.url);
const only = process.argv.includes('--ship');
if (only && !existsSync(OUT)) { console.error('There are no landing spots to keep yet: run it without --ship.'); process.exit(2); }
const landings = only ? JSON.parse(readFileSync(OUT, 'utf8')).landings : {};
if (!only) for (const [key, p] of Object.entries(PLACES)) {
  if (p.kind !== 'world') continue;
  const { [p.className]: World } = await import(`../src/three/${p.module}.js`);
  const world = new World(null);
  if (key !== 'erebus') {
    const { MysterySite } = await import('../src/three/mystery/site.js');
    for (const c of new MysterySite(world, key).colliders) world.colliders.push(c);
  }
  landings[key] = landingOf(world);
  console.log(`${key}: stands at ${landings[key].at.join(', ')}, a turn of ${landings[key].turn * 90} degrees`);
}
writeFileSync(OUT, JSON.stringify({ made: 'node tools/gen-avalon-sprites.mjs', ...avalonPixels(), landings }, null, 1) + '\n');
console.log('src/pixel/avalon.json written');
process.exit(0);
