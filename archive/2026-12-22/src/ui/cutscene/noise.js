/**
 * cutscene/noise.js — seeded value noise for the painted cutscenes: ridge lines, rock texture, cloud edges, weathering.
 * Pure functions of their inputs, so a frame painted twice is the same frame.
 */

/** A hash of an integer lattice point and a seed, as 0..1. */
export function hash1(i, seed = 0) {
  let h = (i | 0) * 374761393 + (seed | 0) * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/** The same for a 2D lattice point. */
export function hash2(i, j, seed = 0) {
  return hash1((i | 0) * 73856093 ^ (j | 0) * 19349663, seed);
}

const fade = t => t * t * (3 - 2 * t);

/** Smooth 1D value noise, 0..1. */
export function vnoise(x, seed = 0) {
  const i = Math.floor(x);
  const f = fade(x - i);
  const a = hash1(i, seed);
  const b = hash1(i + 1, seed);
  return a + (b - a) * f;
}

/** Smooth 2D value noise, 0..1. */
export function vnoise2(x, y, seed = 0) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = fade(x - i);
  const v = fade(y - j);
  const a = hash2(i, j, seed);
  const b = hash2(i + 1, j, seed);
  const c = hash2(i, j + 1, seed);
  const d = hash2(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal 1D noise, -1..1 (roughly): `oct` octaves, each `lac` times finer and `gain` times weaker. */
export function fbm(x, seed = 0, oct = 5, lac = 2.03, gain = 0.5) {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let f = 1;
  for (let o = 0; o < oct; o++) {
    sum += (vnoise(x * f, seed + o * 31) * 2 - 1) * amp;
    norm += amp;
    amp *= gain;
    f *= lac;
  }
  return sum / norm;
}

/** Ridged 1D noise, 0..1: sharp crests and soft valleys, the shape of eroded rock and ice. */
export function ridged(x, seed = 0, oct = 5) {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let f = 1;
  let w = 1;
  for (let o = 0; o < oct; o++) {
    let n = 1 - Math.abs(vnoise(x * f, seed + o * 17) * 2 - 1);
    n *= n * w;
    w = Math.min(1, n * 1.6);
    sum += n * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2.1;
  }
  return sum / norm;
}

/** Fractal 2D noise, 0..1. */
export function fbm2(x, y, seed = 0, oct = 4) {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let f = 1;
  for (let o = 0; o < oct; o++) {
    sum += vnoise2(x * f, y * f, seed + o * 13) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}
