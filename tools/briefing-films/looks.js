/**
 * looks.js — how the game paints a world, in a form Blender can use. Runs in the page, called by export-worlds.mjs.
 *
 * A .glb holds plain materials, and most of a photographed world is painted by shaders: without this file it comes out white. Two kinds of paint are
 * carried over, written beside the .glb as `<world>.looks.json` and pictures, and put on by `Kit._paint` in kit.py:
 *
 *   A SKIN is two photographs laid at a known size (`scan/skin.js`, `materials/skin.js`, `materials/scan-skin.js`, `verdigris/skin.js`). Its numbers are
 *   all in the name three keys its shader by, so nothing in the game has to be told about the films: `skinOf` reads them back.
 *
 *   ANYTHING ELSE painted by a shader (ground, rock, ice) is PAINTED BY THAT SHADER: `paint` gives every triangle its own patch of a picture and draws the
 *   surface into it on the graphics card, colour, roughness and relief. A patch is as fine as the film's nearest camera needs (`spots`), so what stands
 *   close is sharp and the far hills cost next to nothing.
 */

import * as THREE from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { attribute, vec4, vec3, float, mix, pow, step, diffuseColor, roughness, metalness, normalWorld } from 'three/tsl';
import { patchHooks } from '/src/three/gpu/patch.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The folder a skin's pictures lie in when two files share a name. */
const HOME = { 'tallow-skin': 'tallow', 'lf-skin': 'lanternfall', 'kettle-skin': 'kettle', 'bellows-skin': 'bellows', 'ember-skin': 'ember', 'lg-skin': 'ligar', 'mw-skin': 'mirrowen',
  'tt-skin': 'teeter', 'vd-skin': 'verdigris', 'bw-skin': 'brinewire', 'ql-skin': 'quicklight', 'ls-skin': 'lodestone', 'ch-skin': 'cinderhalo', 'ts-skin': 'touchstone' };
/** Patches that lay weather, light or air over a surface, or clear glass's brighter edge: not a surface themselves. The films light and weather for themselves. */
const OVER = /^(bake|lab-glass|world-cover|.*-cover$|.*-air|.*-air:|.*-door$|.*weather|.*-wear|.*-snow|.*-snowed$|.*-ash$|.*-salt$|ktcontact|qlfoot|kt-wall-grime|kt-floor|ls-pad|bellows-deck|.*-column-shade|cover\d|onBefore)/;
/** Painted steel that carries its colour and its shine on its vertices. */
const CARRIED = /-(shine|plain|coat(:\d)?)$/;
/** Worlds whose films dress the ground and rock themselves (`films/erebus.py`, `films/unit13.py`), from maps the .glb does hold. */
const AS_THEY_ARE = new Set(['erebus', 'thornmere', 'craft']);

const parts = m => {
  const k = m.customProgramCacheKey?.();
  if (!k?.startsWith('gpu-patch:')) return [];
  return k.slice(10).split('|').map(p => { const at = p.indexOf('@'); return at < 0 ? { key: p } : { key: p.slice(0, at), share: p.slice(at + 1) }; });
};

/** Every picture the page has fetched, as a path under `public/`. */
const fetched = () => performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(p => p.startsWith('/textures/') && !p.startsWith('/textures/ship/'));
function fileOf(name, home, all) {
  const [from, file] = name.includes(':') ? name.split(':') : [home, name];
  const hits = [...new Set(all.filter(p => new RegExp(`/${file}\\.(jpg|webp|png)$`).test(p)))];
  return hits.find(p => p.startsWith(`/textures/${from}/`)) || hits[0] || null;
}

function skinOf(m, all) {
  const p = parts(m).find(q => /-skin:/.test(q.key) && q.share);
  if (!p) return null;
  const flags = p.key.split(':'), id = flags[0], home = HOME[id], s = p.share.split(':');
  const first = s.findIndex(x => UUID.test(x)), last = s.length - 1 - [...s].reverse().findIndex(x => UUID.test(x));
  const n = s.slice(last + 1), num = i => Number(n[i]);
  const out = {};
  if (id === 'vd-skin') {
    const [name] = s, box = s[1] === 'true', mend = n[6] === 'null' || !n[6] ? null : n[6];
    Object.assign(out, { name, box, metres: num(0), bump: num(1), rk: num(2), rp: num(3), mixing: num(4), drift: num(5), streaks: 0, uvMetres: num(11) });
    if (mend) out.mend = { c: fileOf(`${mend}_c`, home, all), n: fileOf(`${mend}_n`, home, all) };
  } else {
    const shift = flags.find(f => /^s-?[\d.]+,/.test(f));
    Object.assign(out, { name: s.slice(0, first).join(':'), box: flags[1] === '1', metres: num(0), bump: num(1), rk: num(2), rp: num(3), mixing: num(4), drift: num(5), streaks: num(6), uvMetres: num(7) });
    if (shift) out.shift = shift.slice(1).split(',').map(Number);
    if (flags.includes('up') && !shift && id === 'bellows-skin') out.shift = [0.5, 0.31];
    if (flags.includes('soft')) out.soft = Number(n[n.length - 1]);
    if (flags.includes('glow')) out.glow = true;
  }
  if (![out.metres, out.bump, out.rk, out.rp, out.mixing, out.drift, out.uvMetres].every(Number.isFinite)) throw new Error(`cannot read the skin ${p.key}@${p.share}`);
  const [from, file] = out.name.includes(':') ? out.name.split(':') : [home, out.name];
  out.c = fileOf(`${from}:${file}_c`, home, all); out.n = fileOf(`${from}:${file}_n`, home, all);
  if (!out.c) throw new Error(`no picture for the skin ${out.name} (${p.key})`);
  out.mean = m.userData.skinMean ?? null;
  return out;
}

/** What to do with a material: { skin }, { carried } (colour and shine on its vertices), { paint } or null (what the .glb holds is all there is). */
export function lookOf(m, key, all) {
  if (!m || AS_THEY_ARE.has(key)) return null;
  const list = parts(m), carried = list.some(p => CARRIED.test(p.key));
  const skin = skinOf(m, all);
  if (skin) return { skin: { ...skin, carried } };
  if (carried) return { carried: true };
  const own = Object.entries(patchHooks(m)).filter(([k, hooks]) => !OVER.test(k) && hooks.some(h => h === 'color' || h === 'normal'));
  return own.length && (!m.map || own.some(([k]) => /terrain|ground/.test(k))) ? { paint: own.map(([k]) => k).join('|') } : null;
}

/* ---------------------------------------------------------------- painting */

const GUTTER = 2;
const srgb = c => mix(c.mul(12.92), pow(c.max(0.0001), vec3(1 / 2.4)).mul(1.055).sub(0.055), step(vec3(0.0031308), c));

/** Every triangle of a material's meshes in the world, corner by corner, with all it carries. `take` are { mesh, matrix }. */
function gather(take) {
  const names = new Map(); let n = 0;
  for (const { mesh } of take) {
    const g = mesh.geometry; n += (g.index ? g.index.count : g.attributes.position.count);
    for (const [k, a] of Object.entries(g.attributes)) if (!/^(uv[1-9]|iCol|instance|skin|tangent|wear$)/.test(k) && !a.isInstancedBufferAttribute && !a.data?.isInstancedInterleavedBuffer) names.set(k, Math.max(names.get(k) || 0, a.itemSize));
  }
  const out = Object.fromEntries([...names].map(([k, s]) => [k, { s, a: new Float32Array(n * s) }]));
  if (!out.normal) out.normal = { s: 3, a: new Float32Array(n * 3) };
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let at = 0;
  for (const { mesh, matrix } of take) {
    const g = mesh.geometry, N = g.index ? g.index.count : g.attributes.position.count, flip = matrix.determinant() < 0;
    nm.getNormalMatrix(matrix);
    for (let i = 0; i < N; i++) {
      const c = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i, j = g.index ? g.index.getX(c) : c;
      for (const [k, { s, a }] of Object.entries(out)) {
        const src = g.attributes[k]; if (!src) { if (k === 'color') a.fill(1, (at + i) * s, (at + i + 1) * s); continue; }
        if (k === 'position') v.fromBufferAttribute(src, j).applyMatrix4(matrix).toArray(a, (at + i) * 3);
        else if (k === 'normal') v.fromBufferAttribute(src, j).applyMatrix3(nm).normalize().toArray(a, (at + i) * 3);
        else for (let q = 0; q < s; q++) a[(at + i) * s + q] = q < src.itemSize ? src.getComponent(j, q) : 1;
      }
    }
    at += N;
  }
  return { n, out };
}

/** Lay the triangles out flat, two at a time where they share an edge, each at the fineness its distance from the nearest camera asks for. */
function layOut(P, n, spots, most) {
  const T = n / 3, cells = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3();
  const get = (i, v) => v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const same = (i, j) => Math.abs(P[i * 3] - P[j * 3]) + Math.abs(P[i * 3 + 1] - P[j * 3 + 1]) + Math.abs(P[i * 3 + 2] - P[j * 3 + 2]) < 1e-4;
  // Flat places of a triangle's corners, its edge `e` lying along x; counter-clockwise, as it is seen from outside.
  const flat = (t, e) => {
    const i = [0, 1, 2].map(q => t * 3 + (e + q) % 3); get(i[0], A); get(i[1], B); get(i[2], C);
    const w = A.distanceTo(B) || 1e-6, ux = (B.x - A.x) / w, uy = (B.y - A.y) / w, uz = (B.z - A.z) / w, x = (C.x - A.x) * ux + (C.y - A.y) * uy + (C.z - A.z) * uz;
    return { i, p: [[0, 0], [w, 0], [x, Math.sqrt(Math.max(0, A.distanceToSquared(C) - x * x))]] };
  };
  for (let t = 0; t < T; t++) {
    let best = 0, len = -1;
    for (let e = 0; e < 3; e++) { get(t * 3 + e, A); get(t * 3 + (e + 1) % 3, B); const d = A.distanceToSquared(B); if (d > len) { len = d; best = e; } }
    const f = flat(t, best), idx = [...f.i], pts = [...f.p];
    if (t + 1 < T) for (let e = 0; e < 3; e++) if (same(t * 3 + 3 + e, f.i[1]) && same(t * 3 + 3 + (e + 1) % 3, f.i[0])) {
      // The next one hangs below the same edge, turned half round.
      const g = flat(t + 1, e), w = f.p[1][0]; idx.push(...g.i); pts.push(...g.p.map(([x, y]) => [w - x, -y])); t++; break;
    }
    M.set(0, 0, 0); for (const i of idx) M.add(get(i, A)); M.divideScalar(idx.length);
    let near = Infinity, who = 0; const half = Math.sqrt(len) * 0.5;
    spots.forEach((s, q) => { const d = Math.hypot(M.x - s[0], M.y - s[1], M.z - s[2]) - half; if (d < near) { near = d; who = q; } });
    const x0 = Math.min(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1]));
    cells.push({ idx, pts: pts.map(p => [p[0] - x0, p[1] - y0]), w: Math.max(...pts.map(p => p[0])) - x0, h: Math.max(...pts.map(p => p[1])) - y0, near: Math.max(near, 0.6), who });
  }
  // Fineness: a picture 1280 wide through a 32 mm lens shows 1140 / d pixels a metre. Coarser by steps until it all fits.
  for (let size = 1024; ; size = Math.min(size * 2, most)) for (let fine = 1140; fine > (size < most ? 1000 : 2); fine *= 0.85) {
    let sum = 0;
    for (const c of cells) { const k = fine / c.near; c.pw = Math.min(Math.max(2, Math.ceil(c.w * k)), size - 8) + GUTTER * 2; c.ph = Math.min(Math.max(2, Math.ceil(c.h * k)), size - 8) + GUTTER * 2; sum += c.pw * c.ph; }
    if (sum > size * size * 0.97) continue;
    const order = [...cells].sort((a, b) => b.ph - a.ph || a.who - b.who);
    let x = 0, y = 0, row = 0, ok = true;
    for (const c of order) { if (x + c.pw > size) { y += row; x = 0; row = 0; } if (y + c.ph > size) { ok = false; break; } c.x = x; c.y = y; x += c.pw; row = Math.max(row, c.ph); }
    if (ok) return { cells, size, fine };
  }
}

/** Colour the gutters: a pixel no triangle covered takes after its neighbours, so a patch's edge does not show. */
function bleed(px, S, rounds = GUTTER + 1) {
  const u = new Uint32Array(px.buffer, px.byteOffset, S * S);
  for (let r = 0; r < rounds; r++) {
    const add = [];
    for (let y = 0; y < S; y++) for (let x = 0, i = y * S; x < S; x++, i++) if (!(u[i] >>> 24)) {
      const c = (x && u[i - 1] >>> 24 && u[i - 1]) || (x < S - 1 && u[i + 1] >>> 24 && u[i + 1]) || (y && u[i - S] >>> 24 && u[i - S]) || (y < S - 1 && u[i + S] >>> 24 && u[i + S]);
      if (c) add.push(i, c);
    }
    if (!add.length) break;
    for (let q = 0; q < add.length; q += 2) u[add[q]] = add[q + 1];
  }
}

async function picture(px, S, type = 'image/jpeg', q = 0.93) {
  for (let i = 3; i < px.length; i += 4) px[i] = 255;
  const c = new OffscreenCanvas(S, S); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer, px.byteOffset, S * S * 4), S, S), 0, 0);
  return c.convertToBlob({ type, quality: q });
}

/**
 * Have a material's own shader paint its meshes. Returns { geometry, size, fine, col, orm, nor }: one mesh in the world's place whose uvs read the three pictures
 * (colour; what it lets through in red, roughness in green and metal in blue; the surface's direction in Blender's axes).
 */
export async function paint(renderer, m, take, spots, most = 8192) {
  const { n, out } = gather(take), P = out.position.a, { cells, size: S, fine } = layOut(P, n, spots, most);
  const at = new Float32Array(n * 2), uv = new Float32Array(n * 2), order = [...cells].sort((a, b) => a.who - b.who), ix = new Uint32Array(n), runs = [];
  let w = 0;
  for (const c of order) {
    const kx = (c.pw - GUTTER * 2) / (c.w || 1), ky = (c.ph - GUTTER * 2) / (c.h || 1);
    if (runs.at(-1)?.who !== c.who) runs.push({ who: c.who, from: w, n: 0 });
    c.idx.forEach((i, q) => { const x = (c.x + GUTTER + c.pts[q][0] * kx) / S, y = (c.y + GUTTER + c.pts[q][1] * ky) / S; at[i * 2] = x * 2 - 1; at[i * 2 + 1] = y * 2 - 1; uv[i * 2] = x; uv[i * 2 + 1] = 1 - y; ix[w++] = i; });
    runs.at(-1).n += c.idx.length;
  }
  const g = new THREE.BufferGeometry();
  for (const [k, { s, a }] of Object.entries(out)) g.setAttribute(k, new THREE.BufferAttribute(a, s));
  g.setAttribute('paintAt', new THREE.BufferAttribute(at, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  // What must come out covered, at the least: a shader still being built draws nothing.
  let due = 0; for (const c of cells) due += (c.pw - GUTTER * 2) * (c.ph - GUTTER * 2) / 2; due = due / (S * S) * 0.2;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 5000), shots = {};
  for (const [pass, half] of [['col', false], ['orm', true], ['nor', true]]) {
    const b = new MeshStandardNodeMaterial(), size = half ? S / 2 : S;
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'roughness', 'metalness', 'vertexColors', 'colorNode', 'roughnessNode', 'metalnessNode', 'normalNode']) if (m[k] !== undefined && m[k] !== null) b[k] = m[k];
    b.color.copy(m.color); if (m.normalScale) b.normalScale.copy(m.normalScale);
    b.side = THREE.DoubleSide; b.lights = false; b.fog = false; b.depthTest = b.depthWrite = false; b.toneMapped = false; b.blending = THREE.NoBlending; b.transparent = false;
    b.vertexNode = vec4(attribute('paintAt', 'vec2'), 0.0, 1.0);
    // The material's own way in: it starts its patches afresh for every build.
    b.setup = function (builder) { return m.setup.call(this, builder); };
    b.outputNode = pass === 'col' ? vec4(srgb(diffuseColor.rgb), 1.0) : pass === 'orm' ? vec4(diffuseColor.a, roughness, metalness, 1.0) : vec4(vec3(normalWorld.x, normalWorld.z.negate(), normalWorld.y).mul(0.5).add(0.5), float(1.0));
    const mesh = new THREE.Mesh(g, b); mesh.frustumCulled = false; scene.clear(); scene.add(mesh);
    const rt = new THREE.RenderTarget(size, size, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false });
    const had = { rt: renderer.getRenderTarget(), auto: renderer.autoClear, col: renderer.getClearColor(new THREE.Color()).clone(), a: renderer.getClearAlpha(), mrt: renderer.getMRT?.() ?? null };
    let covered = 0, px = null;
    for (let go = 0; go < 60 && covered < due; go++) {
      renderer.setMRT?.(null); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = false; renderer.clear();
      for (const r of runs) { cam.position.set(...spots[r.who]); cam.updateMatrixWorld(true); g.setDrawRange(r.from, r.n); renderer.render(scene, cam); }
      renderer.setRenderTarget(had.rt); renderer.autoClear = had.auto; renderer.setClearColor(had.col, had.a); renderer.setMRT?.(had.mrt);
      const got = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, size, size);
      px = new Uint8Array(got.buffer.slice(got.byteOffset, got.byteOffset + size * size * 4));
      let k = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) k++;
      covered = k / (size * size);
      if (covered < due) await new Promise(r => setTimeout(r, 300));
    }
    if (covered < due) throw new Error(`the painted ${pass} of ${m.name || take[0].mesh.name || "a material"} (${n / 3} triangles at ${S}, ${(covered * 100).toFixed(1)}% covered) is empty`);
    bleed(px, size); shots[pass] = await picture(px, size);
    rt.dispose(); b.dispose();
  }
  g.deleteAttribute('paintAt'); g.setDrawRange(0, Infinity);
  const plain = new THREE.BufferGeometry(); plain.setAttribute('position', g.attributes.position); plain.setAttribute('normal', g.attributes.normal); plain.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return { geometry: plain, size: S, fine, tris: n / 3, ...shots };
}

export { fetched };
