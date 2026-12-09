/**
 * map-load.js — Fetch one baked place. Each map is its own chunk, so only the place being entered is
 * downloaded. Kept apart from `map-data.js` because `import.meta.glob` exists only under Vite.
 */
import { decodePlace } from './map-data.js';

const LOADERS = import.meta.glob('./maps/*.json', { import: 'default' });

export async function loadPlace(key) {
  const load = LOADERS[`./maps/${key}.json`];
  if (!load) throw new Error(`No pixel map baked for ${key}`);
  return decodePlace(await load());
}
