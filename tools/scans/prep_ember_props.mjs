/**
 * scans/prep_ember_props.mjs — cut Ember Reach's scanned props, boulders and cliff faces (CC0, Poly Haven) down and pack them into two files.
 *
 *   node tools/scans/prep_ember_props.mjs <download dir> public/textures/ember/real src/three/world-data/ember-props.json
 *
 * The same packing as Tallow's (`prep_tallow_props.mjs`): positions 16-bit inside the piece's own box, normals 8-bit, uvs 16-bit. The props share
 * one picture (`prep_ember.py` part `props`, 4 x 4 in this order) and go in props.bin; the rock pieces wear their own pictures or the flows'
 * own skin, and go in rocks.bin, which the world waits for because they stand along every road.
 */
import fs from 'node:fs';
import { simplify } from './simplify.mjs';
const [dl, out, json] = process.argv.slice(2);
/** name: [asset, nodes (null: all; a function tells), triangles, material name part, scale], in the order of the sheet's squares. */
const PROPS = {
  drum: ['Barrel_01', null, 1400], drumb: ['Barrel_02', null, 1400], gas: ['small_lpg_tank', null, 2200], welder: ['portable_welding_cart', null, 5200],
  powerbox: ['power_box_01', null, 1500], cabinet: ['utility_box_01', null, 1600], generator: ['portable_generator', null, 5200], vice: ['bench_vice_01', null, 1500],
  toolbox: ['metal_toolbox', null, 2400], wrench: ['pipe_wrench', null, 900], shelves: ['steel_frame_shelves_01', null, 2400], ladder: ['ladder_sectioned_01', null, 3200],
  desk: ['metal_office_desk', null, 3200], aircon: ['exterior_aircon_unit', ['exterior_aircon_unit'], 3000], barrier: ['concrete_road_barrier_02', null, 1800], valve: ['modular_industrial_pipes_01', ['modular_industrial_pipes_01_pipe08'], 3600]
};
/** (`crag` is cliffb again, for the pinnacles two hundred metres off.) */
const ROCKS = {
  cliffa: ['namaqualand_cliff_02', null, 11000], cliffb: ['mountainside', null, 8000], boulder: ['boulder_01', null, 1400], crag: ['mountainside', null, 2600],
  blocka: ['moon_rock_01', ['moon_rock_01_LOD0'], 340], blockb: ['moon_rock_03', null, 320], blockc: ['rock_07', null, 280], blockd: ['moon_rock_05', null, 300], blocke: ['rock_09', null, 220]
};
/** A model's longest side in metres, where the file has it in other units or a pebble stands for a boulder (its scale is given where it stands). */
const SIZE = { steel_frame_shelves_01: 2.14, moon_rock_01: 1, moon_rock_03: 1, moon_rock_05: 1, rock_07: 1, rock_09: 1 };

const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function read(asset, names) {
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
    if (n.mesh === undefined || (Array.isArray(names) && !names.includes(n.name))) return;
    for (const prim of g.meshes[n.mesh].primitives) {
      const mat = g.materials[prim.material];
      if (mat?.alphaMode === 'BLEND' || (typeof names === 'string' && !mat.name.includes(names))) continue;
      const base = m.pos.length / 3, P = acc(prim.attributes.POSITION), Q = acc(prim.attributes.NORMAL);
      for (let k = 0; k < P.length; k += 3) {
        let p = P.slice(k, k + 3), q = Q.slice(k, k + 3);
        for (let j = i; j !== undefined; j = up.get(j)) {
          const nd = g.nodes[j]; if (nd.scale) p = p.map((v, c) => v * nd.scale[c]);
          if (nd.rotation) { p = turn(nd.rotation, p); q = turn(nd.rotation, q); }
          if (nd.translation) p = p.map((v, c) => v + nd.translation[c]);
        }
        for (const v of p) m.pos.push(v); for (const v of q) m.nor.push(v);
      }
      for (const v of acc(prim.attributes.TEXCOORD_0)) m.uv.push(v);
      for (const v of acc(prim.indices)) m.idx.push(v + base);
    }
  });
  if (!m.idx.length) throw new Error(`${asset}: nothing read (${g.materials.map(k => k.name)})`);
  return m;
}
const man = {};
function pack(list, file, sheet) {
  const chunks = []; let size = 0;
  const put = t => { const b = Buffer.from(t.buffer, t.byteOffset, t.byteLength), o = size, pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return o; };
  Object.entries(list).forEach(([name, [asset, nodes, budget]], k) => {
    let m = read(asset, nodes); const was = m.idx.length / 3;
    if (budget < was) m = simplify(m, budget);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.pos[i]); hi[i % 3] = Math.max(hi[i % 3], m.pos[i]); }
    const mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], raw = Math.max(...hi.map((v, i) => v - lo[i])), unit = SIZE[asset] ? SIZE[asset] / raw : 1, span = raw * unit;
    const nv = m.pos.length / 3, q = new Int16Array(nv * 4), n8 = new Int8Array(nv * 4), u = new Uint16Array(nv * 2); let off = 0;
    if (nv > 65535) throw new Error(`${name}: ${nv} vertices`);
    for (let i = 0; i < nv; i++) {
      for (let c = 0; c < 3; c++) { q[i * 4 + c] = Math.round((m.pos[i * 3 + c] - mid[c]) / raw * 32767); n8[i * 4 + c] = Math.round(m.nor[i * 3 + c] * 127); }
      let a = m.uv[i * 2], b = m.uv[i * 2 + 1]; if (a < -0.001 || a > 1.001 || b < -0.001 || b > 1.001) off++;
      a -= Math.floor(a - 1e-9); b -= Math.floor(b - 1e-9);
      u[i * 2] = Math.round((sheet ? (k % 4 + a) / 4 : a) * 65535); u[i * 2 + 1] = Math.round((1 - (sheet ? (Math.floor(k / 4) + b) / 4 : b)) * 65535);
    }
    man[name] = { size: hi.map((v, i) => +((v - lo[i]) * unit).toFixed(3)), span: +span.toFixed(5), v: nv, t: m.idx.length / 3, p: put(q), n: put(n8), u: put(u), i: put(new Uint16Array(m.idx)), ...(sheet ? {} : { rock: 1 }) };
    console.log(name.padEnd(11), was, '->', man[name].t, nv, 'v', man[name].size.join(' x '), off ? `(${off} uvs wrapped)` : '');
  });
  fs.writeFileSync(`${out}/${file}`, Buffer.concat(chunks)); console.log(file, Math.round(size / 1024), 'KB');
}
pack(PROPS, 'props.bin', true); pack(ROCKS, 'rocks.bin', false);
fs.writeFileSync(json, JSON.stringify(man));
