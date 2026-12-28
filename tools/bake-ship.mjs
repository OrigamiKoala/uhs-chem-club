/**
 * bake-ship.mjs — works out the light aboard the Avalon and writes it to `public/textures/ship/light/`.
 *
 *   node tools/bake-ship.mjs [--quick]        needs g++ and python3 with Pillow and numpy; about five minutes on four cores, one with --quick
 *
 * RUN IT AFTER ANY CHANGE TO THE SHIP'S SHAPE, PAINT OR LAMPS. It builds the real `ShipInterior` in Node, hands every triangle with its colour
 * and its light to a path tracer (`tools/ship-bake/trace.cpp`), and packs what comes back for `src/three/ship/light.js`:
 *   light.bin     the light volume, where each charted face lies on the sheet, which triangles can be seen at all, the probes' places
 *   sheet.webp    the light on the faces      open.webp  how shut in each point is      probes.webp  the rooms as polished things reflect them
 * The build's fingerprint (`charts.js`) is in the file: the game uses the sheet only on the ship it was made for, and `verify:ship` fails when
 * they have parted.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { installDomShim } from './lib/dom-shim.mjs';

installDomShim({ tier: 'T4' });
const THREE = await import('three');
const { ShipInterior } = await import('../src/three/ship.js');
const { ROOMS, BRIDGE_OUTLINE } = await import('../src/three/ship-rooms.js');
const { bakedMeshes, chartsOf } = await import('../src/three/ship/charts.js');
const { STAR, SKY, SCREEN_GAIN } = await import('../src/three/ship/light-plan.js');

await (await import('../src/three/ship/props.js')).piecesFromDisk();   // the bake must see what the browser draws

const quick = process.argv.includes('--quick'), CELL = 0.14;
const here = fileURLToPath(new URL('.', import.meta.url)), out = path.join(here, '../public/textures/ship/light');
const tmp = process.env.BAKE_TMP || fs.mkdtempSync(path.join(os.tmpdir(), 'ship-bake-'));
fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true });
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });

const ship = new ShipInterior(new THREE.Scene());
ship.group.updateMatrixWorld(true);
const lit = bakedMeshes(ship.group), { charts, hash } = chartsOf(lit);

/* The scene: what each surface is to the light. */
const mats = [], matOf = new Map(), pos = [], ids = [];
const lin = hex => new THREE.Color(hex);
function material(m) {
  if (matOf.has(m)) return matOf.get(m);
  const u = m.userData, two = m.side === THREE.DoubleSide ? 1 : 0;
  let r;
  if (m === ship.glassMat) r = [0, 0, 0, 0, 0, 0, -1, 0];
  else if (u.lamp) r = [0.5, 0.5, 0.5, ...(u.lamp.lights ? m.color.toArray() : [0, 0, 0]), u.lamp.lights ? 1 : 0, two];
  else if (m.isMeshBasicMaterial) { const g = u.glow || [0.14, 0.1, 0.05]; r = m.map ? [0.05, 0.05, 0.05, ...g.map(v => v * SCREEN_GAIN), 1, two] : [0.2, 0.2, 0.2, 0, 0, 0, 0, two]; }
  else {
    const c = u.bakeAlbedo ? lin(u.bakeAlbedo) : m.color.clone();
    if (!u.bakeAlbedo) { if (u.skinMean !== undefined) c.multiply(lin(u.skinMean)); else if (m.map) c.multiplyScalar(0.16); }
    // Grime: a used surface gives back a little less than its paint does, and a little warmer.
    r = [c.r * 0.86, c.g * 0.84, c.b * 0.81, 0, 0, 0, 0, two];
  }
  mats.push(r); matOf.set(m, mats.length - 1);
  return mats.length - 1;
}
const v = new THREE.Vector3(), first = new Map();
const add = mesh => {
  const g = mesh.geometry, p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count;
  first.set(mesh, ids.length);
  const groups = Array.isArray(mesh.material) ? g.groups : [{ start: 0, count: n, materialIndex: 0 }], list = [].concat(mesh.material);
  for (const { start, count, materialIndex } of groups) {
    const id = material(list[materialIndex]);
    for (let i = start; i < Math.min(n, start + count); i++) { v.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(mesh.matrixWorld); pos.push(v.x, v.y, v.z); }
    for (let i = 0; i < Math.floor(Math.min(count, n - start) / 3); i++) ids.push(id);
  }
};
lit.forEach(add);
const skip = new Set([ship.starmapHoloGroup, ship.clubHoloGroup, ship.commsHoloGroup, ship.clubHoloBeam, ship.commsHoloBeam].filter(Boolean)), have = new Set(lit);
(function walk(o) {
  if (skip.has(o) || o.name === 'vista') return;
  if (o.isMesh && !have.has(o) && o.geometry?.attributes?.position) {
    const list = [].concat(o.material);
    if (o.isInstancedMesh) console.log('left out: an instanced mesh', o.name);
    else if (list.every(m => m === ship.glassMat || !m.transparent)) add(o);
  }
  o.children.forEach(walk);
})(ship.group);

const box = new THREE.Box3(new THREE.Vector3(1e9, 1e9, 1e9), new THREE.Vector3(-1e9, -1e9, -1e9));
for (let i = 0; i < pos.length; i += 3) box.expandByPoint(v.set(pos[i], pos[i + 1], pos[i + 2]));
box.min.max(new THREE.Vector3(-6.2, -3.2, -11.6)); box.max.min(new THREE.Vector3(6.2, 4.3, 7.4));
const seeds = Object.values(ROOMS).map(r => [r.centre[0], 1.4, r.centre[1]]);
// The ship from above, a hand's breadth outside the lining.
const PLAN = [[-5.7, -11.1], [5.7, -11.1], ...BRIDGE_OUTLINE.slice(2).map(([x, z]) => [x * 1.02, z + 0.1])];
console.log(`${ids.length} triangles, ${mats.length} materials, ${charts.length} charts, build ${hash}`);

function scene(file, places, sheet, probes) {
  const star = lin(STAR.color).multiplyScalar(STAR.irradiance).toArray(), sky = lin(SKY.color).multiplyScalar(SKY.radiance).toArray(), sm = v => Buffer.from(new Float32Array(v).buffer);
  const c = Buffer.alloc(charts.length * 72);
  if (places) charts.forEach((k, i) => {
    [...k.o, ...k.u, ...k.v, ...k.n, k.du, k.dv].forEach((x, j) => c.writeFloatLE(x, i * 72 + j * 4));
    [places[i][0], places[i][1], k.w, k.h].forEach((x, j) => c.writeInt32LE(x, i * 72 + 56 + j * 4));
  });
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from(new Int32Array([mats.length, ids.length, places ? charts.length : 0, probes.length, ...sheet, seeds.length, PLAN.length]).buffer),
    sm([...STAR.from, ...star, ...sky, ...box.min.toArray(), ...box.max.toArray(), CELL]), sm(mats.flat()), sm(pos), Buffer.from(new Int32Array(ids).buffer),
    ...(places ? [c] : []), sm(probes.flat()), sm(seeds.flat()), sm(PLAN.flat())
  ]));
}

const exe = path.join(tmp, 'trace');
run('g++', ['-O3', '-march=native', '-ffast-math', '-std=c++17', '-pthread', path.join(here, 'ship-bake/trace.cpp'), '-o', exe]);
const sceneFile = path.join(tmp, 'scene.bin'), more = quick ? ['--quick'] : [];
scene(sceneFile, null, [0, 0], []);
run(exe, [sceneFile, tmp, 'rooms', ...more]);

/* Room for each chart anything of which can be seen, tallest first along shelves. */
const seen = fs.readFileSync(path.join(tmp, 'seen.bin')), W = 2048, places = charts.map(() => [-1, -1]);
const order = charts.map((_, i) => i).filter(i => { const c = charts[i], f = first.get(lit[c.mesh]); for (let t = c.from; t < c.to; t++) if (seen[f + t]) return true; return false; }).sort((a, b) => charts[b].h - charts[a].h || charts[b].w - charts[a].w);
const shelves = []; let high = 1;
for (const i of order) {
  const c = charts[i];
  // The last shelf that still has room and is not much too tall for it.
  let s = shelves.find(q => q.x + c.w + 1 <= W && q.h >= c.h && q.h <= c.h * 1.25 + 2);
  if (!s) { s = { x: 1, y: high, h: c.h }; high += c.h + 1; shelves.push(s); }
  places[i] = [s.x, s.y]; s.x += c.w + 1;
}
const H = Math.ceil(high / 4) * 4;
console.log(`sheet ${W} x ${H}: ${order.length} charts`);

/* The probes: the clearest open point nearest where each is wanted. */
const vb = fs.readFileSync(path.join(tmp, 'volume.bin')), dim = [0, 1, 2].map(i => vb.readInt32LE(i * 4)), N = dim[0] * dim[1] * dim[2], open = vb.subarray(32 + N * 48);
const cellOf = p => p.map((q, k) => Math.floor((q - box.min.getComponent(k)) / CELL));
const isOpen = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < dim[0] && y < dim[1] && z < dim[2] && open[x + dim[0] * (y + dim[1] * z)];
const R = ROOMS, inner = r => [r.minX, r.maxX, r.minZ, r.maxZ];
const PROBES = [
  { at: [0, 1.6, 2.4], box: [-2.4, 2.4, 0.5, 4.0], top: 3.4 }, { at: [-3.7, 1.7, 2.2], box: [-5.6, -2.4, 0.5, 4.4], top: 3.4 }, { at: [3.9, 1.8, 2.6], box: [2.4, 5.6, 0.5, 4.4], top: 3.4 },
  { at: [0, 1.5, 5.1], box: [-2.6, 2.6, 4.0, 6.8], top: 3.0 },
  { at: [0, 1.5, -0.8], box: [-1.15, 1.15, -2.2, 0.5], top: 3 }, { at: [0, 1.5, -3.6], box: [-1.15, 1.15, -5.0, -2.2], top: 3 }, { at: [0, 1.5, -6.4], box: [-1.15, 1.15, -7.8, -5.0], top: 3 },
  ...['quarters', 'berth_b', 'comms', 'cargo', 'stairwell', 'airlock'].map(k => ({ at: [R[k].centre[0], 1.5, R[k].centre[1]], box: inner(R[k]), top: 3 })),
  { at: [-2.9, 1.7, -8.9], box: [-5.6, 0.2, -11, -7.8], top: 4 }, { at: [2.6, 1.7, -9.2], box: [0.2, 5.6, -11, -7.8], top: 4 }
];
for (const p of PROBES) {
  const c = cellOf(p.at); let best = null;
  for (let r = 0; r < 8 && !best; r++) for (let z = -r; z <= r; z++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r || best) continue;
    let ok = true; for (let k = 0; k < 27 && ok; k++) ok = isOpen(c[0] + x + (k % 3 - 1) * 2, c[1] + y + (Math.floor(k / 3) % 3 - 1) * 2, c[2] + z + (Math.floor(k / 9) - 1) * 2);
    if (ok) best = [c[0] + x, c[1] + y, c[2] + z];
  }
  if (!best) { console.log('no open place for a probe near', p.at); continue; }
  p.at = best.map((q, k) => box.min.getComponent(k) + (q + 0.5) * CELL);
}
scene(sceneFile, places, [W, H], PROBES.map(p => p.at));
run(exe, [sceneFile, tmp, 'faces', ...more]);

/* The volume in bytes: colour on a log scale, then which way the light comes from. */
const A = Buffer.alloc(N * 4), B = Buffer.alloc(N * 4), MAX = 8, enc = q => Math.round(255 * Math.min(1, Math.log2(1 + 40 * Math.max(0, q)) / Math.log2(1 + 40 * MAX)));
const lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11, sh = new Float32Array(vb.buffer.slice(vb.byteOffset + 32, vb.byteOffset + 32 + N * 48));
for (let i = 0; i < N; i++) {
  const o = i * 12, c = [sh[o], sh[o + 1], sh[o + 2]], l = lum(...c) + 1e-5;
  for (let k = 0; k < 3; k++) { A[i * 4 + k] = enc(c[k]); B[i * 4 + k] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, lum(sh[o + 3 + k * 3], sh[o + 4 + k * 3], sh[o + 5 + k * 3]) / l / 3))); }
  A[i * 4 + 3] = B[i * 4 + 3] = 255;
}
for (const p of PROBES) { const [x, y, z] = cellOf(p.at), o = (x + dim[0] * (y + dim[1] * z)) * 12; p.mean = lum(sh[o], sh[o + 1], sh[o + 2]); }
const baked = lit.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
const bits = Buffer.alloc(Math.ceil(baked / 8)); let kept = 0; for (let i = 0; i < baked; i++) if (seen[i]) { bits[i >> 3] |= 1 << (i & 7); kept++; }
const where = Buffer.alloc(charts.length * 4); places.forEach(([x, y], i) => { where.writeUInt16LE(x < 0 ? 65535 : x, i * 4); where.writeUInt16LE(y < 0 ? 65535 : y, i * 4 + 2); });
const r5 = q => Math.round(q * 1e5) / 1e5;
const head = Buffer.from(JSON.stringify({ hash, dim, lo: box.min.toArray().map(r5), cell: CELL, sheet: [W, H], charts: charts.length, tris: baked, probes: PROBES.map(p => ({ at: p.at.map(r5), box: p.box, top: p.top, mean: r5(p.mean) })) }));
const n = Buffer.alloc(4); n.writeUInt32LE(head.length);
fs.writeFileSync(path.join(out, 'light.bin'), zlib.deflateSync(Buffer.concat([n, head, where, bits, A, B]), { level: 9 }));
console.log(`${kept} of ${baked} triangles kept`);
run('python3', ['-I', path.join(here, 'ship-bake/pack.py'), tmp, out, String(W), String(H), String(PROBES.length)]);
for (const f of fs.readdirSync(out)) console.log(f, Math.round(fs.statSync(path.join(out, f)).size / 1024), 'KB');
if (!process.env.BAKE_TMP) fs.rmSync(tmp, { recursive: true });
process.exit(0);
