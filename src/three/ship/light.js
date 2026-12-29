/**
 * ship/light.js — the light aboard, read from the bake.
 *
 * Every lamp on the Avalon is fixed, so its light is worked out once, in full, by a path tracer (`tools/bake-ship.mjs`): lamps as the shapes
 * they are, soft shadows under everything, colour carried from one surface to the next. Nothing is lit at run time but by three readings:
 *
 *   THE SHEET     the light on each flat face, a texel every 28 mm, laid by `charts.js` into the mesh's `lm` attribute
 *   THE VOLUME    the light at every point of a grid through the ship, with the way it comes from: for round, small and moving things, and
 *                 for the lean of a scanned normal on the faces the sheet lights
 *   THE PROBES    what each room looks like from its middle: what metal, glass and enamel reflect, drawn into the room's own box
 *
 * The bake is stamped with the build it was made from. On a ship that has changed since, the sheet and the list of unseen triangles are left
 * alone and the volume lights everything: softer, and right to within the change.
 */

import * as THREE from 'three';
import {
  Fn, vec2, vec3, float, uniform, uniformArray, renderGroup, texture, texture3D, attribute, varying, mix, select, abs, max, min, clamp, dot, normalize, reflect,
  smoothstep, exp2, step, positionWorld, normalWorld, cameraPosition, screenCoordinate, fract, int, roughness
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { bakedMeshes, chartsOf } from './charts.js';

const HOME = '/textures/ship/light/';
const inBrowser = () => typeof document !== 'undefined' && typeof fetch === 'function' && typeof DecompressionStream === 'function';

/** What the bake holds, or a plain warm dusk to stand in for it (the Node checks; a file that did not come). */
function standIn() {
  const px = c => new Uint8Array([...c, 255]);
  return { hash: 0, dim: [1, 1, 1], lo: [-6, -3, -12], cell: 20, sheet: [1, 1], where: null, bits: null, A: px([120, 108, 92]), B: px([128, 150, 128]), probes: [{ at: [0, 1.5, 0], box: [-6, 6, -12, 8], top: 4, mean: 0.3 }] };
}

async function read() {
  const res = await fetch(`${HOME}light.bin`);
  if (!res.ok) throw new Error(`light.bin ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let at = 4 + n;
  const take = bytes => { const b = new Uint8Array(buf.slice(at, at + bytes)); at += bytes; return b; };
  const cells = head.dim[0] * head.dim[1] * head.dim[2] * 4;
  return { ...head, where: new Uint16Array(take(head.charts * 4).buffer), bits: take(Math.ceil(head.tris / 8)), A: take(cells), B: take(cells) };
}

let data = null, loading = null, nodes = null;
/** Bring the bake in; the ship waits for it before it is built. Never rejects. */
export function loadShipLight() {
  if (!loading) loading = inBrowser() ? read().then(d => { data = d; }).catch(() => {}) : Promise.resolve();
  return loading;
}

const blank = v => { const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/** A picture that lands in a texture the shaders already hold; `on` goes to 1 when it has. */
function late(name, value) {
  const hold = { tex: null, on: uniform(0), ready: Promise.resolve() };
  if (!inBrowser()) { hold.tex = blank(value); return hold; }
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d'); x.fillStyle = `rgb(${value},${value},${value})`; x.fillRect(0, 0, 1, 1);
  const t = hold.tex = new THREE.Texture(c);
  t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false; t.needsUpdate = true;
  hold.ready = new Promise(done => loadImageTexture(`${HOME}${name}.webp`, got => {
    t.dispose(); t.image = got.image; t.needsUpdate = true; hold.on.value = 1; done(true);
  }, () => done(false), { flipY: false }));
  return hold;
}

const volume = (bytes, dim) => {
  const t = new THREE.Data3DTexture(bytes, ...dim);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
};

/** The log scale the light is written on (tools/bake-ship.mjs, pack.py). */
const undo = (v, top) => exp2(v.mul(Math.log2(1 + 40 * top))).sub(1.0).div(40.0);

function build() {
  if (nodes) return nodes;
  const d = data || standIn(), n = d.probes.length;
  const vA = volume(d.A, d.dim), vB = volume(d.B, d.dim), size = vec3(...d.dim.map(q => q * d.cell)), lo = vec3(...d.lo);
  const sheet = late('sheet', 110), open = late('open', 255), probes = late('probes', 110);
  const at = uniformArray(d.probes.map(p => new THREE.Vector4(...p.at, p.mean))).setGroup(renderGroup);
  const boxLo = uniformArray(d.probes.map(p => new THREE.Vector3(p.box[0], -0.02, p.box[2]))).setGroup(renderGroup), boxHi = uniformArray(d.probes.map(p => new THREE.Vector3(p.box[1], p.top, p.box[3]))).setGroup(renderGroup);
  const cols = 2, rows = Math.ceil(n / cols), TW = 388, TH = 258;

  /** Mean radiance and the way the light comes from, at a point. */
  const sample = p => {
    const u = p.sub(lo).div(size).toVar();
    return { mean: undo(texture3D(vA, u).rgb, 8), from: texture3D(vB, u).rgb.mul(2.0).sub(1.0) };
  };
  /** Irradiance on a face looking along `nor`, over the mean. */
  const lean = (from, nor) => max(dot(from, nor).mul(2.0).add(1.0), 0.12);

  /** A direction to a point of probe `i`'s square at blur level `lv` (0 sharp … 4). */
  const LV = [[0, 0, 256], [258, 0, 128], [258, 130, 64], [258, 196, 32], [258, 230, 16]];
  const level = (i, uv01, lv) => {
    const [x, y, s] = LV[lv];
    const cx = float(i.mod(int(cols))).mul(TW), cy = float(i.div(int(cols))).mul(TH);
    return undo(texture(probes.tex, vec2(cx.add(x + 1), cy.add(y + 1)).add(uv01.mul(s)).div(vec2(TW * cols, TH * rows)), float(0)).rgb, 32);
  };
  const reflection = Fn(([dir, i, rough]) => {
    const q = dir.div(abs(dir.x).add(abs(dir.y)).add(abs(dir.z))).toVar();
    const fold = vec2(1.0).sub(abs(q.zx)).mul(select(q.xz.greaterThanEqual(vec2(0.0)), vec2(1.0), vec2(-1.0)));
    const uv01 = select(q.y.lessThan(0.0), fold, q.xz).mul(0.5).add(0.5).toVar();
    // Which two blurs the roughness falls between.
    const out = mix(level(i, uv01, 0), level(i, uv01, 1), clamp(rough.div(0.14), 0.0, 1.0)).toVar();
    out.assign(mix(out, level(i, uv01, 2), clamp(rough.sub(0.14).div(0.14), 0.0, 1.0)));
    out.assign(mix(out, level(i, uv01, 3), clamp(rough.sub(0.28).div(0.22), 0.0, 1.0)));
    out.assign(mix(out, level(i, uv01, 4), clamp(rough.sub(0.5).div(0.35), 0.0, 1.0)));
    return out;
  });

  /** Everything a surface is lit by: { irradiance, radiance }. */
  const lit = (geoN, shadeN, rough) => {
    const P = positionWorld, N = shadeN.toVar('slN'), G = geoN.toVar('slG');
    const v = sample(P.add(G.mul(0.075)));
    const mean = v.mean.toVar('slMean'), from = v.from.toVar('slFrom');
    const soft = lean(from, N).toVar('slSoft');
    const E = mean.mul(Math.PI).mul(soft).toVar('slE');
    // `lm` runs 0..1 on a charted face and is -1 elsewhere; a triangle is wholly one or the other.
    const lm = varying(attribute('lm', 'vec2')).toVar('slLm');
    const on = step(0.0, lm.x).mul(sheet.on).toVar('slOn');
    const uvS = max(lm, 0.0);
    const E2 = undo(texture(sheet.tex, uvS, float(0)).rgb, 32).mul(clamp(soft.div(lean(from, G)), 0.45, 2.2));
    E.assign(mix(E, E2, on));
    const shut = mix(float(1.0), texture(open.tex, uvS, float(0)).r, on.mul(open.on)).toVar('slOpen');

    // Reflection: the box the point stands in, its edge a little uncertain so that one room's picture gives way to the next's in a grain.
    const eye = normalize(P.sub(cameraPosition));
    const R = normalize(mix(reflect(eye, N), N, rough.mul(rough))).toVar('slR');
    const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
    const Q = P.add(G.mul(0.05)).add(vec3(grain, 0.0, grain).mul(0.3)).toVar('slQ');
    const i = int(0).toVar('slI'), best = float(1e6).toVar('slBest');
    for (let k = 0; k < n; k++) {
      const a = d.probes[k].box, out = max(max(float(a[0]).sub(Q.x), Q.x.sub(a[1])), max(float(a[2]).sub(Q.z), Q.z.sub(a[3]))).add(step(3.05, Q.y).mul(d.probes[k].top > 3.05 ? 0 : 0.4)).toVar();
      i.assign(select(out.lessThan(best), int(k), i)); best.assign(min(best, out));
    }
    const pr = at.element(i).toVar('slP');
    const far = max(boxHi.element(i).sub(P).div(R), boxLo.element(i).sub(P).div(R));
    const t = max(min(far.x, min(far.y, far.z)), 0.02);
    const dir = normalize(P.add(R.mul(t)).sub(pr.xyz));
    const local = dot(mean, vec3(0.3, 0.59, 0.11)).div(pr.w);
    // A sharp reflection is the room itself; a broad one is mostly the light just here.
    const ratio = mix(float(1.0), clamp(local, 0.1, 3.0), smoothstep(0.1, 0.55, rough));
    const L = reflection(dir, i, rough).mul(ratio).mul(mix(float(1.0), shut, 0.85)).mul(smoothstep(-0.25, 0.1, dot(R, G)));
    return { irradiance: E, radiance: L };
  };
  nodes = { lit, sheet, open, probes, ready: Promise.all([sheet.ready, open.ready, probes.ready]), data: d };
  return nodes;
}

const patch = () => ({
  key: 'shiplight',
  share: 'ship',
  environment(builder) {
    const { irradiance, radiance } = build().lit(surfaceNormalWorld(), normalWorld, roughness);
    builder.context.iblIrradiance.addAssign(irradiance);
    builder.context.radiance.addAssign(radiance);
  }
});

/** Lay the sheet onto the built ship, drop the triangles nobody can see, and light every shaded surface from the bake. */
export function applyShipLight(root) {
  const { data: d } = build();
  const meshes = bakedMeshes(root), found = d.where ? chartsOf(meshes) : null, fits = Boolean(found && found.hash === d.hash);
  if (found && !fits) console.warn('The ship has changed since its light was baked: node tools/bake-ship.mjs');
  const perMesh = meshes.map(() => []);
  if (fits) found.charts.forEach((c, i) => { if (d.where[i * 2] !== 65535) perMesh[c.mesh].push([c, d.where[i * 2], d.where[i * 2 + 1]]); });
  let first = 0;
  const held = new Set();
  meshes.forEach((mesh, mi) => {
    const tris = (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3;
    if (fits) { charted(mesh, perMesh[mi], d, first); held.add(mesh); }
    first += tris;
  });
  const done = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = [].concat(o.material).filter(m => m?.isMeshStandardMaterial);
    if (!mats.length) return;
    if (o.geometry.attributes.uv1 && !mats.some(m => m.aoMap || m.lightMap)) o.geometry.deleteAttribute('uv1');
    if (!o.geometry.attributes.lm) {
      if (!o.userData.ownGeometry) { o.geometry = o.geometry.clone(); o.userData.ownGeometry = o.geometry; }
      o.geometry.setAttribute('lm', new THREE.BufferAttribute(new Int16Array(o.geometry.attributes.position.count * 2).fill(-32767), 2, true));
    }
    for (const m of mats) if (!done.has(m)) { done.add(m); addPatch(m, patch()); }
  });
  return { fits, ready: build().ready };
}

const _p = new THREE.Vector3();
/** Rebuild a mesh's triangles: those that can be seen, with every charted face's place on the sheet in `lm`. */
function charted(mesh, charts, d, first) {
  const g = mesh.geometry, pos = g.attributes.position, idx = g.index, count = idx ? idx.count : pos.count;
  const at = i => (idx ? idx.getX(i) : i), seen = t => d.bits[(first + t) >> 3] & (1 << ((first + t) & 7));
  // Which chart each vertex has gone to; a vertex wanted by two is written again.
  const owner = new Int32Array(pos.count).fill(-1), lm = [], from = [], out = [];
  const again = new Map(), slot = new Int32Array(pos.count).fill(-1);
  const put = (v, chart, uv) => {
    if (slot[v] >= 0 && owner[v] === chart) return slot[v];
    const key = v * 65536 + chart + 1;
    if (slot[v] >= 0 && again.has(key)) return again.get(key);
    const at2 = from.length;
    from.push(v); lm.push(uv ? uv[0] : -1, uv ? uv[1] : -1);
    if (slot[v] < 0) { slot[v] = at2; owner[v] = chart; } else again.set(key, at2);
    return at2;
  };
  let k = 0;
  const [W, H] = d.sheet;
  const place = (v, [c, x, y]) => {
    _p.fromBufferAttribute(pos, v).applyMatrix4(mesh.matrixWorld);
    const a = _p.x - c.o[0], b = _p.y - c.o[1], e = _p.z - c.o[2];
    const u = (a * c.u[0] + b * c.u[1] + e * c.u[2]) / c.du, w = (a * c.v[0] + b * c.v[1] + e * c.v[2]) / c.dv;
    return [(x + 0.5 + u * (c.w - 1)) / W, (y + 0.5 + w * (c.h - 1)) / H];
  };
  for (let t = 0; t < count / 3; t++) {
    while (k < charts.length && t >= charts[k][0].to) k++;
    if (!seen(t)) continue;
    const c = k < charts.length && t >= charts[k][0].from ? charts[k] : null;
    for (let j = 0; j < 3; j++) { const v = at(t * 3 + j); out.push(put(v, c ? k : -1, c ? place(v, c) : null)); }
  }
  const n = from.length, G = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name], s = a.itemSize, arr = new Float32Array(n * s);
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) arr[i * s + j] = a.array[from[i] * s + j];
    G.setAttribute(name, new THREE.BufferAttribute(arr, s));
  }
  const q = new Int16Array(n * 2);
  for (let i = 0; i < n * 2; i++) q[i] = Math.round(Math.max(-1, Math.min(1, lm[i])) * 32767);
  G.setAttribute('lm', new THREE.BufferAttribute(q, 2, true));
  G.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(out), 1) : new THREE.BufferAttribute(new Uint16Array(out), 1));
  g.dispose();
  mesh.geometry = G; mesh.userData.ownGeometry = G;
}
