#!/usr/bin/env node
/**
 * blender-stills.mjs — look at Tallow without opening the game: the world is built in Node, as the checks build it, and Blender renders it with
 * the same scans on it. No browser, no dev server.
 *
 *   node tools/blender-stills.mjs <outdir> [view ...] [--size=960x540] [--samples=40] [--only=name,name] [--clay]
 *   a view is a name in VIEWS or name:x,z,h,tx,tz,ty   (`h` the eye's height over the ground, `@y` absolute; `ty` absolute)
 *   --only   draw only the scene's objects whose names start with these (and the ground): one prop on its own, quickly
 *
 * WHAT IT IS NOT. Blender's light is path traced and the game's is not, and the ground's own shader (ridges, ruts, mirror flats) and the salt's are
 * only sketched here. Shapes, sizes, joints, what stands where and how the scans lie are the game's; the light's exact balance is not.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDomShim } from './lib/dom-shim.mjs';
installDomShim({ tier: 'T4' });
const THREE = await import('three');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const VIEWS = {
  spawn: [0, 44, 1.7, 0, 0, 5], hall: [8, 24, 1.7, 30, -10, 3], evap: [-10, -14, 1.7, -16, -40, 4], row: [-28, -20, 1.7, 32, -36, 3],
  tower: [-10, -52, 1.7, -28, -66, 8], pad: [30, 58, 1.7, 42, 50, 1], belt: [2, 22, 1.7, 6, 4, 4], horizon: [-30, 46, 1.7, -160, 160, 8],
  hauler: [-36, 14, 1.7, -46, 4, 2], west: [-20, 26, 1.7, -60, 0, 6], north: [0, -20, 1.7, 0, -80, 8], over: [70, 85, '@48', 0, -10, 0], overw: [-85, 60, '@46', -10, -20, 0]
};
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const [out, ...names] = args.filter(a => !a.startsWith('--'));
if (!out) { console.error('usage: node tools/blender-stills.mjs <outdir> [view ...]'); process.exit(1); }
const blender = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
fs.mkdirSync(out, { recursive: true });
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'avalon-stills-'));

// The scanned props' shapes come by `fetch` in the game; here they are read off the disk.
const real = path.join(root, 'public/textures/tallow/real');
const { preparePieces } = await import('../src/three/tallow/props.js');
const netFetch = globalThis.fetch;
globalThis.fetch = async () => { const b = fs.readFileSync(path.join(real, 'props.bin')); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
await preparePieces('props.bin');
globalThis.fetch = netFetch;

const { TallowWorld } = await import('../src/three/tallow.js');
const world = new TallowWorld(null);
world.scene.updateMatrixWorld(true);

const only = flag('only') ? String(flag('only')).split(',') : null;
const topName = o => { let n = o; while (n.parent && n.parent !== world.scene) n = n.parent; return n.name || ''; };
const buckets = new Map();
const v = new THREE.Vector3(), nm = new THREE.Matrix3(), im = new THREE.Matrix4(), full = new THREE.Matrix4();
let tris = 0;
const take = (o, matrix, mat) => {
  const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
  if (!buckets.has(mat)) buckets.set(mat, { pos: [], nor: [], uv: [], col: [], count: 0 });
  const b = buckets.get(mat), N = p.count, idx = g.index;
  const P = new Float32Array(N * 3), R = new Float32Array(N * 3);
  nm.getNormalMatrix(matrix);
  for (let i = 0; i < N; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(matrix); P[i * 3] = v.x; P[i * 3 + 1] = -v.z; P[i * 3 + 2] = v.y;
    if (n) { v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); R[i * 3] = v.x; R[i * 3 + 1] = -v.z; R[i * 3 + 2] = v.y; }
  }
  const M = idx ? idx.count : N;
  const flip = matrix.determinant() < 0;
  const op = new Float32Array(M * 3), on = new Float32Array(M * 3), ou = new Float32Array(M * 2), oc = c ? new Float32Array(M * 3) : null;
  for (let k = 0; k < M; k++) {
    const kk = flip ? k - (k % 3) + [0, 2, 1][k % 3] : k, i = idx ? idx.getX(kk) : kk;
    op.set(P.subarray(i * 3, i * 3 + 3), k * 3); on.set(R.subarray(i * 3, i * 3 + 3), k * 3);
    if (u) { ou[k * 2] = u.getX(i); ou[k * 2 + 1] = u.getY(i); }
    if (oc) { oc[k * 3] = c.getX(i); oc[k * 3 + 1] = c.getY(i); oc[k * 3 + 2] = c.getZ(i); }
  }
  b.pos.push(op); b.nor.push(on); b.uv.push(ou); b.col.push(oc); b.count += M; tris += M / 3;
};
world.scene.traverse(o => {
  if (!o.isMesh || !o.geometry?.attributes?.position) return;
  for (let q = o; q; q = q.parent) if (!q.visible) return;
  if (o === world.sky || topName(o) === '' && o.parent === world.scene && o.material?.isShaderMaterial) return;
  if (o.material?.isNodeMaterial && o !== world.terrainMesh) return;
  if (o === world.sky || (world.celestials && (() => { let q = o; while (q) { if (q === world.celestials || q === world.effects?.group) return true; q = q.parent; } return false; })())) return;
  if ((world.hallAir || []).includes(o)) return;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  if (only && o !== world.terrainMesh && !only.some(s => topName(o).startsWith(s))) return;
  if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); take(o, full.multiplyMatrices(o.matrixWorld, im), mats[0]); } } else take(o, o.matrixWorld, mats[0]);
});

const fd = fs.openSync(path.join(work, 'geo.bin'), 'w');
let at = 0;
const put = list => { const from = at; for (const a of list) { fs.writeSync(fd, a, 0, a.byteLength); at += a.byteLength; } return from; };
const mats = [];
for (const [m, b] of buckets) {
  const col = m.color ? m.color.toArray() : [0.5, 0.5, 0.5];
  const ground = m === world.terrainMesh.material;
  const skin = m.userData.skin || null;
  const lay = m.userData.skinLay;
  const colored = b.col.every(Boolean);
  mats.push({
    count: b.count, pos: put(b.pos), nor: put(b.nor), uv: put(b.uv), col: colored ? put(b.col) : -1, color: col,
    rough: m.roughness ?? 1, metal: m.metalness ?? 0, skin, per: lay ? lay.per : 0, laid: Boolean(lay && !lay.box),
    ground, salt: !(m.userData.noSalt || ground), opacity: m.transparent ? (m.map ? 0 : m.opacity) : 1, glow: m.emissive && m.emissiveIntensity > 0 ? m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray() : null
  });
}
fs.closeSync(fd);
const views = (names.length ? names : ['spawn', 'west', 'north', 'over']).map(s => {
  if (!s.includes(':')) return [s, VIEWS[s]];
  const [n, r] = s.split(':'); return [n, r.split(',').map(q => (q.startsWith('@') ? q : Number(q)))];
}).filter(([n, a]) => a || console.log('no such view', n)).map(([name, [x, z, h, tx, tz, ty]]) => {
  const y = String(h).startsWith('@') ? Number(String(h).slice(1)) : world.getTerrainHeight(x, z) + h;
  return { name, eye: [x, -z, y], at: [tx, -tz, Number(ty)] };
});
const sun = world.sunLight.position.clone().normalize();
fs.writeFileSync(path.join(work, 'job.json'), JSON.stringify({
  mats, views, real, out: path.resolve(out), size: String(flag('size', '960x540')).split('x').map(Number), samples: Number(flag('samples', 40)), clay: Boolean(flag('clay')),
  sun: [sun.x, -sun.z, sun.y], lamps: world.lampPool ? world.lamps.map(l => { const p = l.getWorldPosition(new THREE.Vector3()); return [p.x, -p.z, p.y]; }) : []
}));
console.log(`${Math.round(tris / 1000)}k triangles, ${mats.length} materials`);
const run = spawnSync(blender, ['-b', '--factory-startup', '-P', path.join(root, 'tools/lib/blender-stills.py'), '--', work], { encoding: 'utf8', maxBuffer: 1 << 28 });
const said = `${run.stdout}\n${run.stderr}`.split('\n').filter(l => /^(STILL|Error|Traceback|  File|\w*Error)/.test(l));
console.log(said.join('\n'));
fs.rmSync(work, { recursive: true, force: true });
process.exit(run.status || 0);
