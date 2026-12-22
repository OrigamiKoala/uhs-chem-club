/**
 * scans/prep_models.mjs — cut Thornmere's scanned models (CC0, Poly Haven) down and pack them into one file.
 *
 *   node tools/scans/prep_models.mjs <download dir> public/textures/thornmere/real
 *
 * models.json names each piece: its skin (the photographs `prep_images.py` packed), and for each level of detail where its numbers lie in models.bin.
 * Positions are 16-bit inside the piece's own box, normals 8-bit, uvs 16-bit (0..1). A piece stands with its middle over the origin and its foot at y 0.
 */
import fs from 'node:fs';
import { simplify } from './simplify.mjs';
const [dl, out] = process.argv.slice(2);
/** piece name: [asset, node, skin, [triangles for each level], { foot: how much of its height is under the ground, uprights }] */
const P = [];
for (const [n, k] of [['01', 1], ['02', 2], ['03', 3], ['04', 4], ['05', 5], ['06', 6]]) P.push([`rocka${k}`, 'rock_moss_set_01', `rock_moss_set_01_rock${n}`, 'rocka', [2600, 420]]);
for (const n of ['07', '08', '09', '10', '11', '12', '13']) P.push([`rockb${+n - 6}`, 'rock_moss_set_02', `rock_moss_set_02_rock${n}`, 'rockb', [2200, 320]]);
P.push(['stumpa', 'tree_stump_01', 'tree_stump_01', 'stumpa', [9000, 1200]], ['stumpb', 'tree_stump_02', 'tree_stump_02', 'stumpb', [9000, 1200]]);
P.push(['loga', 'dead_tree_trunk', 'dead_tree_trunk', 'loga', [4200, 500]], ['logb', 'dead_tree_trunk_02', 'dead_tree_trunk_02', 'logb', [9000, 1200]]);
for (const k of ['a', 'b', 'c']) P.push([`stick${k}`, 'dry_branches_medium_01', `dry_branches_medium_01_${k}`, 'stick', [1100, 160]]);
for (const k of ['a', 'b', 'c', 'd']) P.push([`chip${k}`, 'bark_debris_01', `bark_debris_01_${k}`, 'chip', [500, 90]]);
P.push(['rootsa', 'pine_roots', 'pine_roots_a', 'rootsa', [6500, 900]], ['rootsb', 'pine_roots', 'pine_roots_b', 'rootsb', [6500, 900]], ['rootsc', 'root_cluster_02', 'root_cluster_02_a', 'rootsc', [7000, 900]]);
for (const k of ['a', 'b', 'c', 'd']) P.push([`fern${k}`, 'fern_02', `fern_02_${k}`, 'fern', [9999]]);
const grass = JSON.parse(fs.readFileSync(`${dl}/grass_medium_01/grass_medium_01.gltf`)).nodes.map(n => n.name).filter(n => /LOD0$/.test(n));
grass.forEach((n, i) => P.push([`grass${i}`, 'grass_medium_01', n, 'grass', [9999, 260]]));
/** Only what thornmere/undergrowth.js sets out is packed. */
const USED = new Set(['rocka1', 'rocka4', 'rockb2', 'rockb5', 'stumpa', 'stumpb', 'loga', 'logb', 'sticka', 'stickc', 'chipa', 'chipc', 'rootsa', 'rootsc', 'ferna', 'fernc', 'fernd',
  'grass0', 'grass2', 'grass3', 'grass4', 'grass5', 'grass7', 'grass12']);

/** Grass seen from some way off: fewer of its blades (each an unjoined strip), every one that is kept made wider about its own middle. */
function thin(m, target) {
  const nv = m.pos.length / 3, up = Int32Array.from({ length: nv }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const at = new Map(); for (let i = 0; i < nv; i++) { const k = [0, 1, 2].map(c => Math.round(m.pos[i * 3 + c] * 1e5)).join(); if (at.has(k)) up[top(i)] = top(at.get(k)); else at.set(k, i); }
  for (let t = 0; t < m.idx.length; t += 3) { up[top(m.idx[t + 1])] = top(m.idx[t]); up[top(m.idx[t + 2])] = top(m.idx[t]); }
  const blades = new Map(); for (let t = 0; t < m.idx.length; t += 3) { const b = top(m.idx[t]); if (!blades.has(b)) blades.set(b, []); blades.get(b).push(m.idx[t], m.idx[t + 1], m.idx[t + 2]); }
  const all = [...blades.values()], keep = target / (m.idx.length / 3), wide = Math.min(2.2, 1 / Math.sqrt(keep)), pos = [], nor = [], uv = [], idx = [];
  let due = 0;
  for (const tris of all) {
    due += keep; if (due < 1) continue; due -= 1;
    const vs = [...new Set(tris)], c = [0, 2].map(k => vs.reduce((a, v) => a + m.pos[v * 3 + k], 0) / vs.length), now = new Map();
    for (const v of vs) { now.set(v, pos.length / 3); pos.push(c[0] + (m.pos[v * 3] - c[0]) * wide, m.pos[v * 3 + 1], c[1] + (m.pos[v * 3 + 2] - c[1]) * wide); nor.push(...m.nor.slice(v * 3, v * 3 + 3)); uv.push(m.uv[v * 2], m.uv[v * 2 + 1]); }
    for (const v of tris) idx.push(now.get(v));
  }
  console.log('  blades', all.length, 'widened', wide.toFixed(2));
  return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) };
}

const files = new Map();
function read(asset, node) {
  if (!files.has(asset)) { const g = JSON.parse(fs.readFileSync(`${dl}/${asset}/${asset}.gltf`)); files.set(asset, { g, bins: g.buffers.map(b => fs.readFileSync(`${dl}/${asset}/${b.uri}`)) }); }
  const { g, bins } = files.get(asset), nd = g.nodes.find(n => n.name === node);
  if (!nd) throw new Error(`${asset}: no node ${node}`);
  const prim = g.meshes[nd.mesh].primitives[0], N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType], c = N[a.type], b = bins[v.buffer], o = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || c * T.BYTES_PER_ELEMENT, r = new Array(a.count * c), dv = new DataView(b.buffer, b.byteOffset); const rd = T === Float32Array ? 'getFloat32' : T === Uint16Array ? 'getUint16' : 'getUint32'; for (let k = 0; k < a.count; k++) for (let j = 0; j < c; j++) r[k * c + j] = dv[rd](o + k * st + j * T.BYTES_PER_ELEMENT, true); return r; };
  return { pos: acc(prim.attributes.POSITION), nor: acc(prim.attributes.NORMAL), uv: acc(prim.attributes.TEXCOORD_0), idx: acc(prim.indices) };
}
const chunks = []; let size = 0; const put = t => { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength), o = size; chunks.push(b); size += b.length; const pad = (4 - (size % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); size += pad; } return o; };
const man = {};
for (const [name, asset, node, skin, budgets] of P) {
  if (!USED.has(name)) continue;
  let m = read(asset, node); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; m.pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  const mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], span = Math.max(...hi.map((v, i) => v - lo[i])); const lods = []; const was = m.idx.length / 3;
  for (const b of budgets) {
    if (b < m.idx.length / 3) m = skin === 'grass' ? thin(m, b) : simplify(m, b);
    const nv = m.pos.length / 3, q = new Int16Array(nv * 4), n8 = new Int8Array(nv * 4), u16 = new Uint16Array(nv * 2);
    for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { q[i * 4 + k] = Math.round(((m.pos[i * 3 + k] - mid[k]) / span) * 32767); n8[i * 4 + k] = Math.round(m.nor[i * 3 + k] * 127); } for (let k = 0; k < 2; k++) u16[i * 2 + k] = Math.round((m.uv[i * 2 + k] - Math.floor(m.uv[i * 2 + k] - 1e-9)) * 65535); }
    lods.push({ v: nv, t: m.idx.length / 3, p: put(q), n: put(n8), u: put(u16), i: put(nv < 65536 ? new Uint16Array(m.idx) : new Uint32Array(m.idx)) });
  }
  man[name] = { skin, span: +span.toFixed(5), size: hi.map((v, i) => +(v - lo[i]).toFixed(3)), lods };
  console.log(name.padEnd(9), was, '->', lods.map(l => l.t).join(', '), man[name].size.join(' x '));
}
fs.writeFileSync(`${out}/models.bin`, Buffer.concat(chunks)); fs.writeFileSync(`${out}/models.json`, JSON.stringify(man)); console.log('models.bin', Math.round(size / 1024), 'KB');
