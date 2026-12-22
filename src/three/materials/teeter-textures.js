/**
 * teeter-textures.js — Procedural PBR sets for Teeter, the salt pans.
 *
 * The pans are shallow brine over a floor of white salt crust, and between them the dikes are packed grey
 * clay, trodden flat and dusted white where the spray has dried (the terrain's vertex colours carry that). The crust is Tallow's own `saltHardpan`
 * (a dry lakebed's polygons) in a whiter palette; this file holds what Teeter needs besides it: the
 * causeway's grit, the poured slabs and the ripple of the brine. Maps come off ONE height field per surface, as in the other worlds'
 * sets. Nothing here is emissive: only the work lamps are lit in this world.
 */

import {
  texSize, heightField, readHeight, writeField, canvas2d, heightToAO, fbm, worley, hashStr, saltHardpan
} from './pbr-kit.js';

const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = v => Math.max(0, Math.min(1, v));

function paint(S, fn) {
  const c = canvas2d(S, S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const rgb = fn(i, i % S, (i / S) | 0);
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = Math.max(0, Math.min(255, rgb[k]));
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function surface(S, height, colour, { aoRadius = 6, aoStrength = 1.2, normalStrength = 2.4 } = {}) {
  const hf = readHeight(height);
  const rough = new Float32Array(S * S);
  const albedo = paint(S, (i, x, y) => colour(hf.data[i], x / S, y / S, (r) => { rough[i] = clamp01(r); }));
  return {
    albedo, height,
    roughness: writeField({ data: rough, w: S, h: S }),
    ao: heightToAO(height, { radius: Math.max(3, aoRadius), strength: aoStrength }),
    normalStrength
  };
}

/** The floor of a pan: Tallow's salt hardpan in a whiter palette, plates split by drying cracks. */
export function panCrust(opts = {}) {
  const { size = texSize(512), seed = 31 } = opts;
  return saltHardpan({ size, seed, pale: '#ddd9cb', deep: '#aaa391', bloom: '#faf8ef' });
}

/** The causeway's surface: crushed shell and grit laid on the clay, worn to a pale track down the middle. */
export function causeway(opts = {}) {
  const { size = texSize(512), seed = 3 } = opts;
  const S = size;
  const sd = hashStr(`cause${seed}`);
  const height = heightField(S, (u, v) => {
    const a = worley(u * 26, v * 26, 26, sd);
    let h = 0.38 + Math.max(0, 0.5 - a.f1) * 0.8;
    h -= Math.max(0, 0.15 - worley(u * 64, v * 64, 64, sd ^ 0x2b).f1) * 1.0;
    return h + (fbm(u * 70, v * 70, { octaves: 2, period: 70, seed: sd ^ 5 }) - 0.5) * 0.08;
  });
  const [dark, mid, shell] = [hex('#6d675d'), hex('#9b9484'), hex('#e0dccd')];
  return surface(S, height, (h, u, v, rough) => {
    const cell = worley(u * 26, v * 26, 26, sd);
    let c = mix(dark, mid, clamp01(cell.id * 2 - 0.5));
    c = mix(c, shell, clamp01((h - 0.42) * 3.2) * 0.8);
    rough(0.9 - (h - 0.4) * 0.15);
    return c;
  }, { aoRadius: S >> 7, aoStrength: 1.3, normalStrength: 2.6 });
}

/** Brine ripple: a slow low swell with a finer skin, tiled; the world slides it across the pan. */
export function brineRipple(opts = {}) {
  const { size = texSize(256), seed = 9 } = opts;
  const S = size;
  const sd = hashStr(`brine${seed}`);
  const height = heightField(S, (u, v) => {
    const swell = fbm(u * 5, v * 5, { octaves: 3, period: 5, seed: sd });
    const skin = fbm(u * 18, v * 18, { octaves: 2, period: 18, seed: sd ^ 0x33 });
    return 0.5 + (swell - 0.5) * 0.5 + (skin - 0.5) * 0.25;
  });
  const [deep, shallow] = [hex('#6f8d8c'), hex('#9bb2ac')];
  return surface(S, height, (h, u, v, rough) => {
    rough(0.1 + (1 - h) * 0.06);
    return mix(deep, shallow, clamp01((h - 0.3) * 1.8));
  }, { aoRadius: 3, aoStrength: 0.2, normalStrength: 1.6 });
}

/** Poured slab: cast concrete with an expansion joint each way, salt-bloomed at the edges. */
export function saltSlab(opts = {}) {
  const { size = texSize(512), seed = 7 } = opts;
  const S = size;
  const sd = hashStr(`tslab${seed}`);
  const height = heightField(S, (u, v) => {
    const joint = Math.max(0, 1 - Math.min(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 90);
    const crack = Math.max(0, 1 - worley(u * 3, v * 3, 3, sd).border * 40) * 0.5;
    return 0.58 - joint * 0.4 - crack * 0.3 + (fbm(u * 22, v * 22, { octaves: 4, period: 22, seed: sd }) - 0.5) * 0.14;
  });
  const [lo, hi, salt] = [hex('#86847b'), hex('#b3b0a3'), hex('#e6e3d6')];
  return surface(S, height, (h, u, v, rough) => {
    let c = mix(lo, hi, clamp01((h - 0.35) * 2.2));
    c = mix(c, salt, clamp01(fbm(u * 3, v * 5, { octaves: 3, period: 5, seed: sd ^ 0x71 }) - 0.58) * 1.4);
    rough(0.88 - h * 0.1);
    return c;
  }, { aoRadius: S >> 6, normalStrength: 2.0 });
}

/**
 * Weathered boards (the realism pass): grey-brown planks of uneven width standing along v, open grain, a dark gap
 * between each. The timber's lower-tier surface and the fallback until the photographed planks land; one tile is
 * 2 m of boarding.
 */
export function weatheredBoards(opts = {}) {
  const { size = texSize(512), seed = 5 } = opts;
  const S = size;
  const sd = hashStr(`boards${seed}`);
  // Board edges across u: eleven boards of 0.7x to 1.3x the mean width.
  const edges = [0];
  for (let i = 0; i < 11; i++) edges.push(edges[i] + 0.7 + (((Math.imul(i + 3, 2654435761) ^ sd) >>> 0) / 4294967296) * 0.6);
  const total = edges[edges.length - 1];
  const boardAt = u => { const t = u * total; let i = 0; while (i < edges.length - 2 && edges[i + 1] <= t) i++; return { i, f: (t - edges[i]) / (edges[i + 1] - edges[i]) }; };
  const height = heightField(S, (u, v) => {
    const { i, f } = boardAt(u);
    const gap = Math.min(f, 1 - f) < 0.035 ? -0.35 : 0;
    const grain = fbm(u * 40 + i * 3.1, v * 3, { octaves: 3, period: 40, seed: sd ^ i }) - 0.5;
    return 0.6 + gap + grain * 0.18;
  });
  const [lo, hi, grey] = [hex('#4b4136'), hex('#7d705f'), hex('#8e8a80')];
  return surface(S, height, (h, u, v, rough) => {
    const { i } = boardAt(u);
    const tone = (((Math.imul(i + 11, 40503) ^ sd) >>> 0) / 4294967296);
    let c = mix(lo, hi, clamp01((h - 0.3) * 1.6));
    c = mix(c, grey, 0.25 + tone * 0.35);
    rough(0.92 - h * 0.08);
    return c;
  }, { aoRadius: S >> 7, aoStrength: 1.1, normalStrength: 2.2 });
}

/** Raked salt: coarse white grain in soft clots, grey in the hollows, a few damp patches. One tile is 1.5 m. */
export function saltGrain(opts = {}) {
  const { size = texSize(512), seed = 61 } = opts;
  const S = size, sd = hashStr(`grain${seed}`);
  const height = heightField(S, (u, v) => {
    const clot = worley(u * 14, v * 14, 14, sd), grain = worley(u * 60, v * 60, 60, sd ^ 0x31);
    return 0.4 + (0.6 - clot.f1) * 0.05 + (0.5 - grain.f1) * 0.13 + (fbm(u * 5, v * 5, { octaves: 3, period: 5, seed: sd }) - 0.5) * 0.3;
  });
  const [lo, hi, damp] = [hex('#c9c6bd'), hex('#fbfaf5'), hex('#d9cdb8')];
  return surface(S, height, (h, u, v, rough) => {
    let c = mix(lo, hi, clamp01((h - 0.25) * 2.4));
    const d = clamp01((fbm(u * 4, v * 4, { octaves: 3, period: 4, seed: sd ^ 0x77 }) - 0.56) * 4);
    c = mix(c, damp, d * 0.55);
    rough(0.95 - d * 0.35);
    return c;
  }, { aoRadius: S >> 6, aoStrength: 0.55, normalStrength: 1.0 });
}

/** Fired clay, for roof tiles: fine pitting, lichen in pale rings, streaks of soot and salt. One tile is 1.2 m. */
export function firedClay(opts = {}) {
  const { size = texSize(256), seed = 67 } = opts;
  const S = size, sd = hashStr(`clay${seed}`);
  const height = heightField(S, (u, v) => 0.6 - Math.max(0, 0.22 - worley(u * 30, v * 30, 30, sd).f1) * 1.2 + (fbm(u * 12, v * 12, { octaves: 4, period: 12, seed: sd }) - 0.5) * 0.2);
  const [lo, hi, lichen] = [hex('#8d4c30'), hex('#c47a50'), hex('#cfc7a6')];
  return surface(S, height, (h, u, v, rough) => {
    let c = mix(lo, hi, clamp01(fbm(u * 6, v * 6, { octaves: 3, period: 6, seed: sd ^ 3 }) * 1.3 - 0.15));
    const w = worley(u * 7, v * 7, 7, sd ^ 0x55);
    c = mix(c, lichen, w.id > 0.62 ? clamp01((0.3 - w.f1) * 5) * 0.7 : 0);
    rough(0.9 - h * 0.08);
    return c;
  }, { aoRadius: S >> 7, normalStrength: 1.8 });
}

/** Limewash over rough plaster: many coats, trowel swells, hairline cracks, rusty weeps. One tile is 3 m. */
export function limewash(opts = {}) {
  const { size = texSize(512), seed = 71 } = opts;
  const S = size, sd = hashStr(`lime${seed}`);
  const height = heightField(S, (u, v) => 0.55 + (fbm(u * 6, v * 9, { octaves: 5, period: 3, seed: sd }) - 0.5) * 0.4 - Math.max(0, 1 - worley(u * 5, v * 5, 5, sd).border * 70) * 0.22);
  const [lo, hi, weep] = [hex('#cfc8b8'), hex('#f4f0e4'), hex('#b99a72')];
  return surface(S, height, (h, u, v, rough) => {
    let c = mix(lo, hi, clamp01((h - 0.2) * 2));
    c = mix(c, weep, clamp01((fbm(u * 22, v * 2, { octaves: 3, period: 2, seed: sd ^ 9 }) - 0.6) * 4) * 0.4);
    rough(0.92);
    return c;
  }, { aoRadius: S >> 6, normalStrength: 1.8 });
}

/** Flowstone: travertine laid down in fine wavy ribs one over the next, sugary and wet. One tile is 2 m. */
export function flowstone(opts = {}) {
  const { size = texSize(512), seed = 73 } = opts;
  const S = size, sd = hashStr(`flow${seed}`);
  const height = heightField(S, (u, v) => {
    const warp = (fbm(u * 4, v * 4, { octaves: 3, period: 4, seed: sd }) - 0.5) * 0.12;
    const rib = Math.abs(Math.sin((v + warp * 2.2) * Math.PI * 14)), run = fbm(u * 26, v * 3, { octaves: 4, period: 13, seed: sd ^ 4 });
    return 0.4 + rib * 0.09 + (run - 0.5) * 0.55 + (fbm(u * 40, v * 40, { octaves: 2, period: 40, seed: sd ^ 6 }) - 0.5) * 0.14;
  });
  const [lo, hi] = [hex('#d6cdb8'), hex('#ffffff')];
  return surface(S, height, (h, u, v, rough) => { rough(0.62 - (h - 0.4) * 0.3); return mix(lo, hi, clamp01((h - 0.2) * 2.4)); }, { aoRadius: S >> 6, normalStrength: 1.7 });
}

/** Packed blackthorn seen end on and side on: crossing twigs with black gaps. One tile is 1.6 m. */
export function thornPack(opts = {}) {
  const { size = texSize(512), seed = 79 } = opts;
  const S = size, sd = hashStr(`thorn${seed}`);
  const twig = (u, v, n, k, s) => { const w = fbm(u * 6, v * 6, { octaves: 2, period: 6, seed: sd ^ s }) * 0.25; const q = ((v + w) * n + Math.round(k) * u) % 1; return 1 - Math.min(1, Math.abs(((q + 1) % 1) - 0.5) * 5); };
  const height = heightField(S, (u, v) => Math.max(0.12, 0.92 * twig(u, v, 23, 5, 1), 0.75 * twig(u, v, 19, -6, 2), 0.6 * twig(u, v, 13, 13, 3), 0.5 * twig(v, u, 17, 4, 4)));
  const [gap, bark, tip] = [hex('#3a2e22'), hex('#8a7056'), hex('#c4ae90')];
  return surface(S, height, (h, u, v, rough) => { rough(0.97); return h < 0.4 ? mix(gap, bark, h / 0.4) : mix(bark, tip, clamp01((h - 0.4) * 1.7)); }, { aoRadius: S >> 6, aoStrength: 1.8, normalStrength: 3.0 });
}

/** Sailcloth and sacking: an over-and-under weave with slubs, stitched at every breadth. One tile is 0.7 m. */
export function sailcloth(opts = {}) {
  const { size = texSize(256), seed = 83 } = opts;
  const S = size, sd = hashStr(`cloth${seed}`);
  const height = heightField(S, (u, v) => {
    const a = Math.sin(u * Math.PI * 2 * 32), b = Math.sin(v * Math.PI * 2 * 32);
    return 0.5 + a * b * 0.16 + (fbm(u * 8, v * 40, { octaves: 2, period: 8, seed: sd }) - 0.5) * 0.2 - (Math.abs(u - 0.5) < 0.008 ? 0.2 : 0);
  });
  const [lo, hi] = [hex('#b9ab90'), hex('#f1e7d2')];
  return surface(S, height, (h, u, v, rough) => { rough(0.95); return mix(lo, hi, clamp01(h * 1.2 - 0.05 + (fbm(u * 3, v * 3, { octaves: 3, period: 3, seed: sd ^ 5 }) - 0.5) * 0.7)); }, { aoRadius: 3, normalStrength: 1.4 });
}
