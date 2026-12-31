/**
 * coats.js — the materials an opening scene's things are made of, lent by the world they stand in, so a crate or a beam in a
 * scene is the same timber and steel as the works round it. A world may say so itself (`world.propCoats()`); else its own
 * materials are found by the names the photographed worlds share. What none of them has falls to the kit's plain ones.
 */
import * as THREE from 'three';

const NAMES = {
  steel: ['steel'], darkSteel: ['darkSteel'], rust: ['rusted', 'rust', 'oxide'], copper: ['copper'], zinc: ['zinc', 'galv', 'duralumin'],
  verdigris: ['patina', 'verdigris'], wood: ['timber', 'boards'], canvas: ['canvas', 'tarp'], rubber: ['rubber'], concrete: ['concrete', 'slab'],
  rock: ['boulder', 'rock', 'stone', 'block'], brick: ['brick', 'ashlar', 'cladding']
};

export function coatsOf(world) {
  const own = world.propCoats?.() || {}, M = world.M || {}, out = {};
  for (const [key, names] of Object.entries(NAMES)) {
    const m = names.map(n => M[n]).find(x => x?.isMeshStandardMaterial && !x.transparent);
    if (m) out[key] = m;
  }
  if (!world.M && typeof world.skinned === 'function') Object.assign(out, tallow(world));
  return { ...out, ...own };
}

/** Tallow dresses its materials as it needs them and keeps no list. These names are its own skins': no other world has them all. */
const tallow = w => ({
  steel: w.skinned('steel', { metalness: 0.15, color: 0xb9bcbc }), darkSteel: w.skinned('steel', { metalness: 0.1 }), wood: w.skinned('timber', { drift: 0.2, streaks: 0.2 }),
  concrete: w.skinned('concrete', { drift: 0.24, streaks: 0.2 }), rust: w.skinned('wall', { color: 0x9a7f6a, drift: 0.3, streaks: 0.3 }), rubber: w.skinned('rubber')
});

/** Handling marks for painted and plain surfaces: soft blotches, scuffs and a few runs, a tint over any colour. Laid by the thing's own uv. */
export function grime() {
  const N = 128, d = new Uint8Array(N * N * 4), h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, k) => {
    const X = x * k / N, Y = y * k / N, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => h(((p % k) + k) % k, ((r % k) + k) % k);
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = 0.45 * noise(x, y, 4) + 0.3 * noise(x, y, 13) + 0.25 * noise(x, y, 41), run = Math.max(0, noise(x, 7, 32) - 0.66) * noise(x, y, 5), edge = Math.min(x, y, N - 1 - x, N - 1 - y) / N;
    const v = Math.max(0, Math.min(1, 0.68 + 0.5 * (n - 0.3) - 0.8 * run - 0.16 * Math.max(0, 1 - edge * 14)));
    d.set([v * 255, v * 251, v * 243, 255], (y * N + x) * 4);
  }
  const t = new THREE.DataTexture(d, N, N);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
