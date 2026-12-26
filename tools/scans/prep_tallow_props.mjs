/**
 * scans/prep_tallow_props.mjs — cut Tallow's scanned props (CC0, Poly Haven) down and pack them into one file.
 *
 *   node tools/scans/prep_tallow_props.mjs <download dir> public/textures/tallow/real src/three/world-data/tallow-props.json
 *
 * Every piece shares one picture (`prep_tallow.py` part `props` lays the sixteen of them in a 4 x 4 sheet in this order), so its uvs are moved
 * into its own square here, and the whole yard's clutter is one material. Positions are 16-bit inside the piece's own box, normals 8-bit, uvs
 * 16-bit over the sheet. A piece stands with its middle over the origin and its foot at y 0; the JSON gives its size (the walk's colliders, the
 * overlap checks and Node's stand-ins read it) and where its numbers lie in props.bin.
 *
 * Another world's props are packed the same way from a list (Lanternfall's: prep_lanternfall_props.txt, on a sheet of 8 x 4):
 *   node tools/scans/prep_tallow_props.mjs <download dir> <out dir> <manifest.json> <list.txt> 8 4
 */
import fs from 'node:fs';
import { simplify } from './simplify.mjs';
const [dl, out, json, list, COLS = 4, ROWS = 4] = process.argv.slice(2);
/** name: [asset, nodes (null: all), triangles], in the order of the sheet's squares, left to right from the top. */
export const PIECES = {
  drum: ['barrel_03', null, 1473], crate: ['wooden_crate_02', null, 2400], tyre: ['old_tyre', null, 1500], rim: ['rusted_wheel_rim_01', null, 2200],
  truck: ['hand_truck', null, 3200], lamp: ['hanging_industrial_lamp', ['hanging_industrial_lamp'], 2600], can: ['metal_jerrycan', null, 1800], stool: ['metal_stool_01', null, 1800],
  chest: ['metal_tool_chest', null, 3000], bin: ['metal_trash_can', ['metal_trash_can_rust', 'metal_trash_can_rust_handle_left', 'metal_trash_can_rust_handle_right', 'metal_trash_can_rust_lid'], 2600], compressor: ['old_military_compressor', null, 6000], spade: ['rusted_spade_01', null, 900],
  cabinet: ['utility_box_02', null, 2400], cart: ['tool_cart', null, 3600], rack: ['worn_metal_rack', null, 2600], barrier: ['concrete_road_barrier', null, 2200]
};
/** Only their shape is used: they wear Tallow's own skins (sacking; rock). */
const BARE = { sack: ['cement_bag', null, 844], stonea: ['namaqualand_boulder_04', null, 1400], stoneb: ['namaqualand_boulder_05', null, 1200], stonec: ['namaqualand_boulder_02', null, 1400] };

const listed = list && fs.readFileSync(list, 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.trim().split(/\s+/)).map(([n, a, t, bare]) => ({ n, bare, piece: [a.split('/')[0], null, +t, a.split('/')[1]] }));
const wears = listed ? Object.fromEntries(listed.filter(l => !l.bare).map(l => [l.n, l.piece])) : PIECES, shapes = listed ? Object.fromEntries(listed.filter(l => l.bare).map(l => [l.n, l.piece])) : BARE;

const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function read(asset, names, wearing) {
  const g = JSON.parse(fs.readFileSync(`${dl}/${asset}/${asset}.gltf`)), bins = g.buffers.map(b => fs.readFileSync(`${dl}/${asset}/${b.uri}`));
  const acc = i => {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView], c = N[a.type], b = bins[v.buffer], bytes = { 5126: 4, 5123: 2, 5125: 4 }[a.componentType];
    const o = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || c * bytes, dv = new DataView(b.buffer, b.byteOffset), rd = { 5126: 'getFloat32', 5123: 'getUint16', 5125: 'getUint32' }[a.componentType], r = [];
    for (let k = 0; k < a.count; k++) for (let j = 0; j < c; j++) r.push(dv[rd](o + k * st + j * bytes, true));
    return r;
  };
  const up = new Map(); g.nodes.forEach((n, i) => (n.children || []).forEach(c => up.set(c, i)));
  const turn = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
  const m = { pos: [], nor: [], uv: [], idx: [] };
  g.nodes.forEach((n, i) => {
    if (n.mesh === undefined || (names && !names.includes(n.name))) return;
    for (const prim of g.meshes[n.mesh].primitives) {
      if (g.materials[prim.material]?.alphaMode === 'BLEND' || (wearing && g.materials[prim.material]?.name !== wearing)) continue;
      const base = m.pos.length / 3, P = acc(prim.attributes.POSITION), Q = acc(prim.attributes.NORMAL);
      for (let k = 0; k < P.length; k += 3) {
        let p = P.slice(k, k + 3), q = Q.slice(k, k + 3);
        for (let j = i; j !== undefined; j = up.get(j)) {
          const nd = g.nodes[j]; if (nd.scale) p = p.map((v, c) => v * nd.scale[c]);
          if (nd.rotation) { p = turn(nd.rotation, p); q = turn(nd.rotation, q); }
          if (nd.translation) p = p.map((v, c) => v + nd.translation[c]);
        }
        m.pos.push(...p); m.nor.push(...q);
      }
      for (const v of acc(prim.attributes.TEXCOORD_0)) m.uv.push(v);
      for (const v of acc(prim.indices)) m.idx.push(v + base);
    }
  });
  if (!m.idx.length) throw new Error(`${asset}: nothing read`);
  return m;
}
const chunks = []; let size = 0;
const put = t => { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength), o = size, pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return o; };
const man = {};
Object.entries({ ...wears, ...shapes }).forEach(([name, [asset, nodes, budget, wearing]], k) => {
  const bare = name in shapes; let m = read(asset, nodes, wearing); const was = m.idx.length / 3;
  if (budget < was) m = simplify(m, budget);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); hi[i % 3] = Math.max(hi[i % 3], m.pos[i]); }
  const mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], span = Math.max(...hi.map((v, i) => v - lo[i]));
  const nv = m.pos.length / 3, q = new Int16Array(nv * 4), n8 = new Int8Array(nv * 4), u = new Uint16Array(nv * 2); let off = 0;
  for (let i = 0; i < nv; i++) {
    for (let c = 0; c < 3; c++) { q[i * 4 + c] = Math.round((m.pos[i * 3 + c] - mid[c]) / span * 32767); n8[i * 4 + c] = Math.round(m.nor[i * 3 + c] * 127); }
    let a = m.uv[i * 2], b = m.uv[i * 2 + 1]; if (a < -0.001 || a > 1.001 || b < -0.001 || b > 1.001) off++;
    a -= Math.floor(a - 1e-9); b -= Math.floor(b - 1e-9);
    // A glTF's v runs down the picture; the world's pictures are read the right way up, v from the foot.
    u[i * 2] = Math.round((bare ? a : (k % COLS + a) / COLS) * 65535); u[i * 2 + 1] = Math.round((1 - (bare ? b : (Math.floor(k / COLS) + b) / ROWS)) * 65535);
  }
  man[name] = { size: hi.map((v, i) => +(v - lo[i]).toFixed(3)), span: +span.toFixed(5), v: nv, t: m.idx.length / 3, p: put(q), n: put(n8), u: put(u), i: put(new Uint16Array(m.idx)) };
  console.log(name.padEnd(11), was, '->', man[name].t, man[name].size.join(' x '), off ? `(${off} uvs wrapped)` : '');
});
fs.writeFileSync(`${out}/props.bin`, Buffer.concat(chunks)); fs.writeFileSync(json, JSON.stringify(man)); console.log('props.bin', Math.round(size / 1024), 'KB');
