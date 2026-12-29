/**
 * thornmere/burnt.js — Trees that lightning has killed: the bare trunks of the High Snags, and the look of burned wood.
 *
 * WHAT A STRUCK TREE LOOKS LIKE. The bolt runs down under the bark and turns the sap to steam, so a strip of bark and wood is blown off from
 * the top to the ground, winding with the grain. The wood under it is pale, and in a few years silver. What burned after stands in black
 * plates, cracked across and along. The top is torn off, often with half of the trunk's upper length, which leaves one flat torn face. Of the
 * boughs there are stubs, and a few whole ones with no twig on them.
 *
 * `growSnag` returns the same thing `growTree` (trees.js) does, in wood only, so that `Forest` draws both. Each vertex carries `burn`, 0 where the
 * wood is bare to 1 where it is char; the material (`burntLook`) breaks the edge between them up at the size of the bark's own plates.
 */

import * as THREE from 'three';
import { float, vec2, vec3, vec4, texture, uv, positionWorld, normalViewGeometry, mix, smoothstep, clamp, normalize, dot } from 'three/tsl';
import { rng, noise3 } from '../ember/kit.js';
import { addPatch, ownNumbers } from '../gpu/patch.js';
import { noise127, optionalAttribute } from '../gpu/tsl-lib.js';
import { loadImageTexture } from '../materials/image-texture.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** The kinds: `h` the height of the highest splinter, `rb` the radius above the flare, `cleft` how far down (0 to 1 of the height) half the trunk is gone. */
export const SNAGS = Object.freeze({
  snagA: { seed: 211, h: 38, rb: 1.35, cleft: 0.7, boughs: 17 },
  snagB: { seed: 337, h: 31, rb: 1.12, cleft: 0, boughs: 19 }
});

/** The line of a snag's stem and how thick it is there, `t` 0 (foot) to 1 (top): what is fixed to the trunk hangs from this. */
export function stemOf({ seed, h, rb }) {
  const a = seed * 1.7, bend = h * 0.035;
  return {
    at: t => V(Math.cos(a) * bend * Math.sin(t * 2.6) + (noise3(t * 4, 1, 2, seed) - 0.5) * h * 0.03, t * h, Math.sin(a) * bend * Math.sin(t * 2.6) + (noise3(3, t * 4, 2, seed) - 0.5) * h * 0.03),
    thick: t => rb * (0.24 + 0.76 * Math.pow(1 - t, 0.95))
  };
}

export function growSnag({ seed, h, rb, cleft = 0, boughs = 16, seg = 26, steps = 34, sides = 5, spans = 5, subs = 2 }) {
  const r = rng(seed), stem = stemOf({ seed, h, rb }), pos = [], uvs = [], col = [], burn = [], idx = [];
  const push = (p, u, v, c, b) => { pos.push(p.x, p.y, p.z); uvs.push(u, v); col.push(c, c, c); burn.push(b); };
  const quads = (base, W, rows, cols) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } };

  /* the trunk */
  const scar0 = r() * 6.28, twist = (0.35 + r() * 0.3) / rb / 10 * (r() < 0.5 ? -1 : 1), faceA = r() * 6.28, topRag = h * (cleft ? 0.07 : 0.12);
  const flute = a => { const n = noise3(Math.cos(a) * 2.3 + 4, 0.5, Math.sin(a) * 2.3, seed ^ 0x31); return Math.pow(1 - Math.abs(2 * n - 1), 1.4); };
  const ragged = a => topRag * (0.15 + 1.1 * Math.pow(noise3(Math.cos(a) * 1.9, 7, Math.sin(a) * 1.9, seed ^ 0x2b), 1.5) + 0.35 * noise3(Math.cos(a) * 9, 3, Math.sin(a) * 9, seed));
  const round = Math.max(1, Math.round(Math.PI * 2 * rb)) / (Math.PI * 2), base = pos.length / 3, rows = steps;
  const ringTop = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const a = (i % seg) / seg * Math.PI * 2, end = 1 - ragged(a) / h, t = Math.pow(j / rows, 1.25) * end, y = t * h, c = stem.at(t), T = stem.thick(t), f = flute(a), foot = Math.exp(-y / (rb * 2.1));
    let k = T * (1 + (f - 0.5) * (0.12 + 0.45 * Math.exp(-y / (rb * 5)))) + rb * foot * (0.45 + f * 1.05);
    k *= 1 + 0.07 * (noise3(Math.cos(a) * 3 + 2, y * 0.35, Math.sin(a) * 3, seed) - 0.5) + 0.05 * (noise3(Math.cos(a) * 9, y * 0.12, Math.sin(a) * 9, seed ^ 5) - 0.5);
    // Where the bolt ran: a groove down the grain, its lips black.
    const run = wrap(a - scar0 - twist * y), wide = (0.3 + 0.26 * noise3(y * 0.16, 2, 5, seed)) * (0.55 + 0.45 * smooth(0, 4, y)) / Math.sqrt(T / rb), q = Math.abs(run) / wide;
    if (q < 1) k *= 1 - 0.17 * (1 - q * q) * smooth(0.2, 1.4, y);
    // How far each side was burned: whole sheets of bark are gone, more of them where the wind scours.
    let b = 0.46 + 0.95 * (noise3(Math.cos(a) * 1.3 + 3, y * 0.09, Math.sin(a) * 1.3, seed ^ 0x51) - 0.42) + 0.55 * (noise3(Math.cos(a) * 3.4, y * 0.22, Math.sin(a) * 3.4, seed ^ 0x77) - 0.5) + 0.5 * Math.exp(-y / 3.2) + 0.45 * smooth(0.86, 1, t / end);
    if (q < 1) b = lerp(-0.2, b, smooth(0.72, 1, q)); else if (q < 1.7) b += 0.55 * (1 - (q - 1) / 0.7);
    // The torn half: above the cleft the trunk is cut to a plane through its heart.
    if (cleft) {
      const open = smooth(cleft - 0.012, cleft + 0.035, t), lie = Math.cos(a - faceA);
      if (open > 0 && lie > 0) { const flat = T * (0.16 + 0.18 * (noise3(Math.sin(a - faceA) * T * 2.2, y * 0.5, 4, seed) - 0.5)) / Math.max(0.12, lie); if (flat < k) { k = lerp(k, flat, open); b = lerp(b, -0.25 + 0.9 * smooth(0.55, 1, Math.abs(Math.sin(a - faceA))), open); } }
    }
    const p = V(c.x + Math.cos(a) * k, y, c.z + Math.sin(a) * k);
    push(p, i / seg * Math.PI * 2 * round, y, Math.min(1, (0.62 + 0.38 * f) * (0.7 + 0.3 * smooth(0, 1.5, y))), Math.max(-0.3, Math.min(1.3, b)));
    if (j === rows) ringTop.push(p);
  }
  quads(base, seg + 1, rows, seg);
  // The break is closed a little below its splinters, black and hollow.
  { const c = stem.at(1 - topRag * 1.2 / h), m = pos.length / 3; push(c, 0, 0, 0.35, 1.2); for (const p of ringTop) push(p, p.x, p.z, 0.45, 1.1); for (let i = 0; i < seg; i++) idx.push(m, m + 2 + i, m + 1 + i); }

  /** A limb through `pts`, `rad(j)` thick, ending in a point, or broken off short. */
  const limb = (pts, n, rad, burnAt, shade = 0.85) => {
    const T = V(), N = V(1, 0.1, 0.2), B = V(), b0 = pos.length / 3; let along = 0;
    pts.forEach((p, j) => {
      T.subVectors(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)]).normalize(); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
      if (j) along += p.distanceTo(pts[j - 1]);
      for (let i = 0; i <= n; i++) { const a = (i % n) / n * Math.PI * 2, k = rad(j) * (1 + 0.16 * (noise3(i % n * 1.3, along * 0.8, 2, seed) - 0.5)); push(V(p.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * k, p.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * k, p.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * k), i / n * Math.max(0.3, Math.PI * 2 * rad(0)), along, shade, burnAt(j / (pts.length - 1))); }
    });
    const W = n + 1; for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < n; i++) { const a = b0 + j * W + i; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  };
  const faceOpen = (t, a) => cleft && t > cleft && Math.cos(a - faceA) > -0.15;
  for (let i = 0; i < boughs; i++) {
    const u = (i + r() * 0.8) / boughs, t = 0.24 + 0.7 * Math.pow(u, 0.85); let a = i * 2.39996 + r() * 0.8; if (faceOpen(t, a)) a += Math.PI;
    const T = stem.thick(t), whole = r() < 0.56, L = whole ? h * (0.1 + 0.13 * r()) * (1.15 - t * 0.55) : T * (0.9 + 1.7 * r()), from = stem.at(t), br = T * (whole ? 0.26 + 0.1 * r() : 0.2 + 0.14 * r());
    const rise = whole ? 0.25 + r() * 0.55 : 0.05 + r() * 0.5, N = whole ? spans : 3, pts = [], bn = r();
    // Dead boughs keep the elbows they grew: they run straight, then turn.
    let dir = V(Math.cos(a), rise, Math.sin(a)).normalize(), p = from.clone().addScaledVector(V(Math.cos(a), 0, Math.sin(a)), T * 0.5);
    for (let j = 0; j <= N; j++) { pts.push(p.clone()); if (!whole && j === N - 1) { pts.push(p.clone().addScaledVector(dir, 0.04).add(V(0, -br * 0.2, 0))); break; } p.addScaledVector(dir, L / N); if (whole) { dir.add(V((r() - 0.5) * 0.7, (r() - 0.46) * 0.55, (r() - 0.5) * 0.7)).normalize(); } }
    limb(pts, sides, j => br * (whole ? 1 - 0.86 * Math.pow(j / N, 0.8) : j === N ? 0.06 : 1 - 0.3 * j / N) * (j ? 1 : 1.35), s => 0.25 + bn * 0.8 + s * 0.35);
    if (!whole) continue;
    for (let q = 0; q < subs; q++) {
      const j = 2 + Math.floor(r() * (N - 2)), o = pts[j], turn = a + (q % 2 ? 1 : -1) * (0.5 + r() * 0.7), LL = L * (0.22 + 0.3 * r()), d = V(Math.cos(turn), 0.1 + r() * 0.7, Math.sin(turn)).normalize();
      const m = o.clone().addScaledVector(d, LL * 0.55), e = m.clone().addScaledVector(d.add(V((r() - 0.5) * 0.7, (r() - 0.4) * 0.6, (r() - 0.5) * 0.7)).normalize(), LL * 0.5);
      limb([o, m, e], Math.max(3, sides - 3), k => br * [0.4, 0.24, 0.05][k], () => 0.35 + bn * 0.7);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, n, v] of [['position', 3, pos], ['uv', 2, uvs], ['color', 3, col], ['burn', 1, burn]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  g.setIndex(idx); g.computeVertexNormals();
  // The seam up the trunk's back: one normal for both of its edges.
  const n = g.attributes.normal; for (let j = 0; j <= rows; j++) { const a = base + j * (seg + 1), b = a + seg, s = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z); }
  return { wood: g, leaf: null, beard: null, alive: false };
}

/* ------------------------------------------------------------------ the look */

const plain = new THREE.DataTexture(new Uint8Array([132, 118, 102, 255]), 1, 1);
plain.colorSpace = THREE.SRGBColorSpace; plain.magFilter = plain.minFilter = THREE.LinearFilter; plain.needsUpdate = true;
const bare = texture(plain);
let asked = false;
/** The photograph of bare wood that shows where the bark is gone. */
export function loadBare(onTexture = null, aniso = 8) {
  if (asked || typeof document === 'undefined') return;
  asked = true;
  loadImageTexture('/textures/thornmere/root_diff.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; onTexture?.(t); bare.value = t; }, () => {});
}

/**
 * Burned wood over a material that wears bark: black plates where `burn` is high, silver grain where it is low. `burn`: what a shape without
 * the attribute is taken to be (a charred post 0.9, a barked and weathered one 0.1); `drift` how far that wanders from place to place.
 */
export function burntLook(material, { burn = 0.6, drift = 0.5 } = {}) {
  if (material.userData.burntLook) return material;
  material.userData.burntLook = true;
  const own = ownNumbers(material, 'burntlook', { burn, drift });
  let made = null;
  const look = () => made || (made = (() => {
    const m = uv().toVar(), w = positionWorld, flat = w.xz.add(w.y.mul(vec2(0.37, -0.29)));
    // Plates longer than they are wide, as char cracks: along the grain, then across it.
    const n1 = noise127(m.mul(vec2(2.4, 0.55)).add(7)).toVar(), n2 = noise127(m.mul(vec2(7.5, 2.6)).add(19)).toVar(), n3 = noise127(m.mul(vec2(26, 5))).toVar(), far = noise127(flat.mul(0.31).add(23)).toVar();
    const b = optionalAttribute('burn', 'float', own.burn).add(far.sub(0.5).mul(own.drift)).add(n1.sub(0.5).mul(0.62)).add(n2.sub(0.5).mul(0.34)).add(n3.sub(0.5).mul(0.12)).toVar();
    return { m, char: smoothstep(0.47, 0.56, b).toVar(), scorch: smoothstep(0.12, 0.52, b).toVar(), n1, n2, n3 };
  })());
  addPatch(material, {
    key: 'burntlook', share: '',
    setup() { made = null; },
    color: c => {
      const k = look(), grey = dot(c.rgb, vec3(0.3, 0.6, 0.1));
      const wood = bare.sample(k.m.mul(vec2(0.62, 0.5)).add(0.13)).rgb, lum = dot(wood, vec3(0.3, 0.6, 0.1));
      // Weather takes the brown out of bare wood and leaves it silver; scorch darkens it toward the char's edge.
      const silver = mix(wood, vec3(lum).mul(vec3(1.02, 1.0, 0.95)), 0.62).mul(k.n1.mul(0.5).add(1.05)).mul(mix(float(1), float(0.34), k.scorch.mul(k.scorch))).mul(mix(vec3(1), vec3(1.05, 0.88, 0.7), k.scorch));
      const black = vec3(grey).mul(grey.mul(0.75).add(0.1)).mul(vec3(0.96, 0.98, 1.04)).mul(k.n2.mul(0.6).add(0.62)).add(vec3(0.0035));
      return vec4(mix(silver, black, k.char), c.a);
    },
    roughness: r => { const k = look(); return clamp(mix(float(0.86).sub(k.n3.mul(0.1)), mix(r, float(0.52), 0.6).add(k.n2.mul(0.16)), k.char), 0, 1); },
    normal: n => { const k = look(); return normalize(mix(normalize(mix(normalViewGeometry, n, 0.42)), n, k.char)); }
  });
  material.needsUpdate = true;
  return material;
}
