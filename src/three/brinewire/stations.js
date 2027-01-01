/**
 * brinewire/stations.js — The ten hosts: what the barrage keeps in each of its rooms, and the bench built into it.
 *
 * A bench on Brinewire stands in a ROOM of the barrage (`barrage-plan.js`): a gate house on the crest, a cell chamber off the
 * gallery inside the wall, or the switchyard's cage at the foot. The room's shell (floor, walls, roof) is the barrage's
 * (`terrain.js`). The HOST is what stands in it and its bench, as ONE object: so the overlap rule (which exempts a body's own
 * parts) lets the bench be bolted to the thing it belongs to, and the bay contract (`bench-bay.js`) keeps the volume the plate,
 * the instrument, the screens and the camera need empty of it.
 *
 *   1 hoist house     the sluice gate's steel leaf raised in its slot behind the plate, rusted at its waterline; the crab
 *                     on its runway over it; the hand-hoist gearbox; replaced rollers and seals
 *   2 anode store     racks of zinc and aluminium anodes on the walls; bins of spent anodes eaten to their cores; a copper
 *                     bus with iron clamps bolted to the wall, the iron rusted where it touches the copper
 *   3 bridge chamber  two half-cell tanks either side of the plate, a zinc plate in one and a copper plate in the other,
 *                     brine fed in from the lagoon; the salt-bridge trough between them across the back; the leads
 *   4 meter room      a panel of voltmeters across the back wall, one for every cell in the gallery; a chart recorder;
 *                     a rack of reference electrodes
 *   5 battery hall    two tiers of glass-sided cells along both side walls, the busbars over them; the load resistor
 *                     grid against the back wall
 *   6 rectifier cage  the rectifier cabinet against the wall; the plating tank with its anode bars; the busbars coming in
 *                     from the transformers outside
 *   7 test house      a titration bench and the assay shelves (`olympiad-rooms.js`)
 *   8 battery house   dry, alkaline and lead cells charged and cut open (`olympiad-rooms.js`)
 *   9 states house    voltaic piles under the window; one metal's salts on a flight of steps; a table (`lab-rooms.js`)
 *  10 standards house the slide wire and its galvanometer; a row of tall cells, each weaker than the last; a table of half cells
 *
 * THE HOST FRAME. Origin on the room's floor under the middle of the plate; +z toward the door (and the player), +x to the
 * player's right. Every builder is given its room in that frame (`h.room`: `x0, x1, z0, z1` with the walls' colliders taken
 * off, `hang` the height a lamp's rod is fixed at). Machinery stands to the sides (|x| > 2.85), behind the plate
 * (z < -2.0), or above 2.4 m; `verify:bench` measures all of it and `verify:brinewire` measures that no host leaves its room.
 *
 * ONLY LAMPS ARE LIT. A host hangs its room's lamps (`lampMark`s the world pools); nothing here owns a PointLight.
 * NO SIGN STANDS ON THE BARRAGE. Nothing here carries lettering.
 *
 * @returns {{ group, bench, benchLocal, colliders, movers }} `colliders` are host-local discs `{ lx, lz, r }` and boxes
 *   `{ lx, lz, hw, hd }`; the world turns them to its own frame. `movers` have `update(t)`.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, hostExtent } from './host-plan.js';
import { ROOMS, WALL_T, LANTERN } from './barrage-plan.js';
import { statesHouse, standardsHouse } from './lab-rooms.js';
import { kitFor } from '../kettle/kit.js';
import { chamferBox } from '../bellows/parts.js';
import { furnish } from '../olympiad-rooms.js';
import { bucketer, flush, dial, insulator, wire } from './build.js';

/* ----------------------------------------------------------------- the bench */

/** The bench: the shared bay bench in the host's skin, dressed in the works' steel and dark timber, its cased instrument for `kind`. */
export function buildBwBench(ctx, { kind = 'beaker', plate = 'BRW-01', skin = 'deck' } = {}) {
  const M = ctx.M;
  const mesh = (geo, mat, x, y, z, rot = null) => {
    const m = new THREE.Mesh(ctx.own(geo), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    return m;
  };
  return buildBayBench(ctx, {
    skin, plate,
    mats: { top: M.benchTop, dark: M.benchDark, tray: M.timberDark },
    tagStyle: { fg: '#1c211c', bg: '#cfc9b8' },
    dormant(dormant, { height }) {
      const y0 = height + 0.045;
      const add = (...a) => dormant.add(mesh(...a));
      // The instrument in its case: enamelled steel on rubber feet, brass corners, a lid with a handle, a round window, two terminals.
      const C = bucketer(), cx = -0.35, cy = height + 0.355, cz = -0.2, f = cz + 0.23;
      C.box('case', 1.2, 0.56, 0.46, cx, cy + 0.03, cz); C.box('caseDark', 1.16, 0.03, 0.42, cx, cy - 0.255, cz); C.box('caseDark', 1.206, 0.012, 0.466, cx, cy + 0.2, cz);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { C.cyl('rubber', 0.035, 0.03, 0.045, 14, cx + a * 0.5, cy - 0.29, cz + b * 0.16); for (const q of [-1, 1]) C.box('brass', 0.05, 0.05, 0.05, cx + a * 0.581, cy + 0.03 + q * 0.261, cz + b * 0.211); }
      C.pipe('caseDark', [[cx - 0.17, cy + 0.31, cz], [cx - 0.17, cy + 0.38, cz], [cx + 0.17, cy + 0.38, cz], [cx + 0.17, cy + 0.31, cz]], 0.014, { bend: 1.4 });
      C.turn('brass', [[0.135, 0], [0.165, 0], [0.17, 0.02], [0.16, 0.035], [0.135, 0.035]], -0.62, height + 0.42, f, { axis: 'z', seg: 36 }); C.cyl('glassDark', 0.137, 0.137, 0.012, 30, -0.62, height + 0.42, f + 0.012, Math.PI / 2, 0, 0);
      C.box('enamelGrey', 0.52, 0.3, 0.01, cx + 0.27, cy + 0.03, f + 0.004); for (const x of [0.1, 0.27, 0.44]) { C.cyl('caseDark', 0.034, 0.04, 0.03, 20, cx + x, cy + 0.1, f + 0.022, Math.PI / 2, 0, 0); C.box('case', 0.006, 0.03, 0.006, cx + x, cy + 0.112, f + 0.038); } for (const x of [0.14, 0.4]) { C.cyl('brass', 0.018, 0.024, 0.045, 14, cx + x, cy - 0.05, f + 0.03, Math.PI / 2, 0, 0); C.cyl('caseDark', 0.03, 0.03, 0.012, 16, cx + x, cy - 0.05, f + 0.012, Math.PI / 2, 0, 0); }
      flush(ctx, C.buckets, dormant, 'case', { phys: null, cell: 20 });
      if (kind === 'beaker') {                // a beaker of brine with a rod standing in it and a lead lying beside it
        add(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 20), M.glass, 0.6, y0 + 0.12, 0.1);
        add(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 20), M.water, 0.6, y0 + 0.08, 0.1);
        add(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), M.copper, 0.64, y0 + 0.18, 0.1);
        add(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), M.caseDark, 0.98, y0 + 0.012, 0.28, [0, 0, Math.PI / 2]);
      } else if (kind === 'rack') {           // a rack of three metal strips on a stand
        add(new THREE.BoxGeometry(0.5, 0.03, 0.16), M.caseDark, 0.7, y0 + 0.015, 0.1);
        [M.copper, M.steel, M.brass].forEach((mat, i) => add(new THREE.BoxGeometry(0.08, 0.32, 0.015), mat, 0.55 + i * 0.15, y0 + 0.19, 0.1));
      } else if (kind === 'rig') {            // two small beakers joined by an arched bridge
        add(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 18), M.glass, 0.42, y0 + 0.08, 0.1);
        add(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 18), M.glass, 0.82, y0 + 0.08, 0.1);
        add(new THREE.TorusGeometry(0.2, 0.015, 8, 18, Math.PI), M.glass, 0.62, y0 + 0.12, 0.1);
      } else if (kind === 'meter') {          // a meter case with a dial and a short electrode strip
        add(new THREE.BoxGeometry(0.4, 0.16, 0.28), M.caseDark, 0.5, y0 + 0.08, 0.1);
        add(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 18), M.paint2, 0.5, y0 + 0.17, 0.12, [Math.PI / 2 - 0.5, 0, 0]);
        add(new THREE.BoxGeometry(0.06, 0.3, 0.012), M.copper, 0.95, y0 + 0.15, 0.1);
      } else if (kind === 'load') {           // a lamp on a base and a coil of lead
        add(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 18), M.caseDark, 0.5, y0 + 0.025, 0.1);
        add(new THREE.SphereGeometry(0.1, 14, 10), M.glass, 0.5, y0 + 0.15, 0.1);
        add(new THREE.TorusGeometry(0.07, 0.012, 6, 16), M.copper, 0.88, y0 + 0.02, 0.1, [Math.PI / 2, 0, 0]);
      } else {                                // a supply box with two knobs and a balance pan
        add(new THREE.BoxGeometry(0.4, 0.2, 0.26), M.caseDark, 0.46, y0 + 0.1, 0.1);
        for (const dx of [-0.08, 0.08]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 14), M.brass, 0.46 + dx, y0 + 0.22, 0.12);
        add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20), M.steel, 0.9, y0 + 0.05, 0.1);
        add(new THREE.CylinderGeometry(0.03, 0.05, 0.05, 12), M.caseDark, 0.9, y0 + 0.025, 0.1);
      }
    }
  });
}

/* --------------------------------------------------------------- start and finish */

/** A room's lamp: hung from the roof on a rod. */
const ROOM_LAMP = { intensity: 9, distance: 12 };

/**
 * The height a lamp's rod is fixed at over a host-frame point: the underside of the roof, or of the member it hangs from.
 * Every room faces east, so host (lx, lz) is world (px + lz, pz - lx).
 */
function roofUnder(room, plan, lx, lz) {
  const r = room.rect;
  const x = plan.pos[0] + lz, z = plan.pos[1] - lx;
  const T = WALL_T;
  if (room.shell === 'gable') return room.top - 0.18;
  if (room.shell === 'mono') {
    const X0 = r.minX - T - 0.35, X1 = r.maxX + T + 0.35;
    return room.top + (room.ridge - room.top) * ((X1 - x) / (X1 - X0)) + 0.07;
  }
  if (room.shell === 'bow') {
    // To the under side of the ribs.
    const half = (r.maxZ - r.minZ) / 2 + T + 0.4, rise = room.ridge - room.top, R = (half * half + rise * rise) / (2 * rise), off = z - (r.minZ + r.maxZ) / 2;
    return room.ridge - R + Math.sqrt(R * R - off * off) - 0.02;
  }
  if (room.shell === 'lantern') {
    const dx = Math.abs(x - (r.minX + r.maxX) / 2) - LANTERN.hx, dz = Math.abs(z - (r.minZ + r.maxZ) / 2) - LANTERN.hz, X = (r.maxX - r.minX) / 2 + T + 0.35 - LANTERN.hx, Z = (r.maxZ - r.minZ) / 2 + T + 0.4 - LANTERN.hz;
    const t = Math.max(0, dx / X, dz / Z), curb = room.ridge - LANTERN.tall;
    return t > 0 ? curb + (room.top - curb) * t - 0.03 : room.ridge;
  }
  if (room.shell === 'vault') {
    const half = (r.maxZ - r.minZ) / 2, rise = room.top - 3.8, R = (half * half + rise * rise) / (2 * rise);
    const off = z - (r.minZ + r.maxZ) / 2;
    return room.top - (R - Math.sqrt(Math.max(0, R * R - off * off)));
  }
  if (room.shell === 'cage') {
    const run = r.maxX + T - (r.minX - T);
    return room.top + (room.ridge - room.top) * ((r.maxX + T - x) / run) + 0.04;
  }
  if (room.shell === 'hall') {
    const w = r.maxX - r.minX;
    return Math.abs(x - (r.minX + w / 3)) < 0.25 || Math.abs(x - (r.minX + 2 * w / 3)) < 0.25 ? room.top - 0.5 : room.top + 0.02;
  }
  if (room.shell === 'barrel') {
    const half = (r.maxZ - r.minZ) / 2 + T + 0.4, rise = room.ridge - room.top, R = (half * half + rise * rise) / (2 * rise), off = z - (r.minZ + r.maxZ) / 2;
    return room.top + Math.sqrt(R * R - off * off) - (R - rise) + 0.02;
  }
  if (room.shell === 'slab') return room.top + 0.03;
  return room.top;
}

function start(w, siteId, name) {
  const k = kitFor(w);
  const plan = HOST_PLAN[siteId];
  const room = ROOMS.find(r => r.id === plan.room);
  const g = new THREE.Group();
  g.name = name;
  const bench = buildBwBench(w.ctx, { kind: plan.kind, plate: plan.plate, skin: plan.skin });
  g.add(bench.group);
  const [x0, x1, z0, z1] = hostExtent(plan);
  const topAt = (lx, lz) => roofUnder(room, plan, lx, lz);
  const box = { x0, x1, z0, z1, top: room.top, topAt, room };
  const colliders = [{ lx: 0, lz: 0, hw: 2.4, hd: 0.65 }];
  const movers = [];
  /** Hang a lamp from the roof at (x, z), `y` over the floor. */
  const hang = (x, z, y = 3.5, opts = ROOM_LAMP) => k.pendant(g, x, y, z, topAt(x, z) - 0.02, opts);
  const solid = (lx, lz, hw, hd) => colliders.push({ lx, lz, hw, hd });
  const round = (lx, lz, r) => colliders.push({ lx, lz, r });
  /** Glass is drawn sorted, one draw per mesh: a host's glass is gathered and drawn as ONE mesh (`finish`). */
  const glass = [];
  const pane = (geo, x, y, z) => { geo.translate(x, y, z); glass.push(geo); };
  return { k, B: bucketer(), M: w.M, g, bench, colliders, movers, room: box, hang, solid, round, w, plan, glass, pane };
}

/** The lamp over the plate, one by the door, and the host handed back. */
const finish = (h, { plateZ = -0.3, doorZ = null, y = 3.5 } = {}) => {
  flush(h.w.ctx, h.B.buckets, h.g, h.g.name, { phys: null, cell: 200 });
  if (h.glass.length) {
    const geo = mergeGeometries(h.glass.map(gg => (gg.index ? gg.toNonIndexed() : gg)));
    for (const gg of h.glass) gg.dispose();
    const m = new THREE.Mesh(h.w.own(geo), h.M.glass);
    m.name = `${h.g.name}:glass`;
    h.g.add(m);
  }
  h.hang(0, plateZ, y);
  const dz = doorZ ?? h.room.z1 - 2.2;
  h.hang(0, dz, Math.min(3.3, h.room.topAt(0, dz) - 0.6));
  return { group: h.g, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders, movers: h.movers };
};

/* ------------------------------------------------------------------------ shared pieces */

const TAU = Math.PI * 2;

/** A drum standing on its end, with its rolling hoops, its rim and its bung. */
function drum(B, x, z, key) {
  B.turn(key, [[0.001, 0.02], [0.27, 0.02], [0.275, 0], [0.295, 0], [0.295, 0.29], [0.308, 0.3], [0.308, 0.32], [0.295, 0.33], [0.295, 0.59], [0.308, 0.6], [0.308, 0.62], [0.295, 0.63], [0.295, 0.89], [0.275, 0.89], [0.27, 0.865], [0.001, 0.865]], x, 0, z, { seg: 28 });
  B.cyl('machined', 0.035, 0.035, 0.03, 10, x + 0.17, 0.88, z); B.cyl('machined', 0.018, 0.018, 0.025, 8, x - 0.19, 0.876, z);
}

/** A handwheel, its face toward +z: a rim, a hub, five spokes. */
function handwheel(B, x, y, z, r = 0.28, key = 'castIron') {
  B.ring(key, r, Math.max(0.012, r * 0.075), x, y, z, { axis: 'z', seg: 32, tubeSeg: 8 });
  B.cyl(key, r * 0.17, r * 0.2, r * 0.34, 14, x, y, z, Math.PI / 2, 0, 0);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.rod(key, [x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], r * 0.05, 7); }
}

/** A steel rack along z against a side wall at x: angle uprights, braced, shelves with a lip, and `load(x, y, z)` on each bay of each shelf. */
function rackAlongZ(h, x, z0, z1, { depth = 0.7, top = 2.6, shelves = [0.45, 1.15, 1.85, 2.55], bay = 1.6, load = null, shelf = 'machined' } = {}) {
  const { B } = h, n = Math.max(1, Math.round((z1 - z0) / bay)), step = (z1 - z0) / n, d = depth / 2 - 0.03, wall = Math.sign(x) * d;
  for (let i = 0; i <= n; i++) {
    const z = Math.min(z1 - 0.03, Math.max(z0 + 0.03, z0 + i * step));
    for (const s of [-1, 1]) { B.box('darkSteel', 0.05, top, 0.012, x + s * d, top / 2, z); B.box('darkSteel', 0.012, top, 0.05, x + s * (d + 0.02), top / 2, z); B.box('darkSteel', 0.1, 0.012, 0.1, x + s * d, 0.006, z); }
  }
  for (let i = 0; i < n; i++) { const a = z0 + i * step + 0.03, b = a + step - 0.06; if (i % 2 === 0) { B.beam('darkSteel', [x + wall, 0.1, a], [x + wall, top - 0.05, b], 0.03, 0.006); B.beam('darkSteel', [x + wall, top - 0.05, a], [x + wall, 0.1, b], 0.03, 0.006); } }
  for (const y of shelves) {
    B.box(shelf, depth, 0.03, z1 - z0, x, y, (z0 + z1) / 2);
    for (const s of [-1, 1]) B.box('darkSteel', 0.012, 0.06, z1 - z0, x + s * depth / 2, y - 0.01, (z0 + z1) / 2);
    if (load) for (let i = 0; i < n; i++) load(x, y + 0.015, z0 + (i + 0.5) * step, step);
  }
  h.solid(x, (z0 + z1) / 2, depth / 2, (z1 - z0) / 2);
}

/** A cable tray along z at height y on brackets off the side wall at `wall` (the wall's x), `out` its reach: a ladder of rungs, seven cables. */
function trayAlongZ(h, wall, y, z0, z1, out = 0.5) {
  const { B } = h, s = Math.sign(wall), x = wall - s * out / 2;
  for (const q of [-1, 1]) B.box('machined', 0.015, 0.1, z1 - z0, x + q * out / 2, y + 0.05, (z0 + z1) / 2);
  for (let z = z0 + 0.2; z < z1; z += 0.4) B.box('machined', out, 0.012, 0.035, x, y + 0.006, z);
  for (let z = z0 + 0.4; z < z1; z += 1.6) { B.box('darkSteel', out + 0.04, 0.05, 0.05, x, y - 0.03, z); B.beam('darkSteel', [wall - s * 0.02, y - 0.42, z], [x - s * out * 0.36, y - 0.05, z], 0.035, 0.008); B.box('darkSteel', 0.02, 0.5, 0.09, wall - s * 0.01, y - 0.22, z); }
  for (let k = 0; k < 7; k++) { const p = []; for (let i = 0; i <= 18; i++) p.push(new THREE.Vector3(x + (k - 3) * out * 0.12 + Math.sin(i * 1.3 + k * 2.1) * 0.012, y + 0.035 + (k % 2) * 0.012, z0 + 0.05 + (z1 - z0 - 0.1) * i / 18)); B.geo(k === 2 ? 'paintRed' : 'rubber', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 28, 0.019, 6, false)); }
}

/** A ragged-edged patch on a face toward +z: where the paint has gone, from x0 to x1 and y0 to y1. */
function eaten(B, key, x0, x1, y0, y1, z, seed = 1, rag = 0.16) {
  const n = 44, up = [], lo = [], q = (i, k) => Math.sin(i * 1.7 + seed) * 0.4 + Math.sin(i * 0.63 + seed * k) * 0.5 + Math.sin(i * 3.9 + seed * 2.3) * 0.25;
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, k = x1 - x0 < 1 ? Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) : 1, m = (y0 + y1) / 2; up.push(new THREE.Vector2(x, m + (y1 - m + q(i, 3) * rag) * k)); lo.push(new THREE.Vector2(x, m + (y0 - m + q(i, 5) * rag * 0.7) * k - 0.001)); }
  B.geo(key, new THREE.ShapeGeometry(new THREE.Shape([...lo, ...up.reverse()])).translate(0, 0, z));
}

/** A block of cast anode metal lying along `axis`, its sides drawn in to the top, a steel strap cast through it. */
function anode(B, x, y, z, key, { len = 0.5, w = 0.15, t = 0.11, axis = 'z', turn = 0 } = {}) {
  const g = new THREE.CylinderGeometry(0.5, 0.62, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals();
  g.scale(w / 0.877, t, len / 0.877); if (axis === 'x') g.rotateY(Math.PI / 2); if (turn) g.rotateY(turn); B.geo(key, g.translate(x, y + t / 2, z));
  const s = new THREE.BoxGeometry(0.04, 0.012, len + 0.28); if (axis === 'x') s.rotateY(Math.PI / 2); if (turn) s.rotateY(turn); B.geo('darkSteel', s.translate(x, y + t * 0.5, z));
}

/* ------------------------------------------------------------------------ the hosts */

/**
 * 1 THE HOIST HOUSE over gate 1. The sluice gate's steel leaf stands raised in its slot across the back of the room: a riveted plate on four
 * girders, its paint gone and its steel rusted through a band where it stood at the waterline. The crab that lifts it stands on two beams over
 * it, its ropes down to the leaf's lugs. On the left, the hand hoist and its wheel; on the right, the replaced rollers.
 */
function hoistHouse(w) {
  const h = start(w, 'site-1', 'host-hoist-house');
  const { B, room } = h;
  const zs = -2.35, H = room.top - 0.2;
  // The slot in the floor, plated either side of the leaf; the guide channels up the room to the truss, bolted to their sole plates.
  B.box('tread', 6.4, 0.03, 0.7, 0, 0.015, zs);
  for (const s of [-1, 1]) {
    const x = s * 2.95;
    for (const d of [-0.2, 0.2]) B.box('darkSteel', 0.3, H, 0.05, x, H / 2, zs + d);
    B.box('darkSteel', 0.05, H, 0.44, x + s * 0.125, H / 2, zs); B.box('darkSteel', 0.5, 0.04, 0.68, x, 0.04, zs);
    const p = []; for (let y = 0.3; y < H; y += 0.45) p.push([x - 0.09, y, zs + 0.225], [x + 0.09, y, zs + 0.225]); B.bolts(p, [0, 0, 1], 0.02, 0.022);
    for (let y = 1.2; y < H; y += 1.5) B.box('darkSteel', 0.4, 0.12, 0.03, x, y, zs + 0.24);
  }
  // The leaf, raised: the skin in four strakes, girders with stiffeners between, end posts.
  const top = 4.3, face = zs - 0.04;
  B.box('gateLeaf', 5.6, top, 0.05, 0, top / 2, face - 0.025);
  for (const y of [0.95, 1.95, 3.05]) { B.box('gateLeaf', 5.6, 0.14, 0.012, 0, y, face + 0.006); const p = []; for (let x = -2.7; x <= 2.71; x += 0.18) p.push([x, y - 0.045, face + 0.016], [x, y + 0.045, face + 0.016]); B.bolts(p, [0, 0, 1], 0.014, 0.012); }
  for (const y of [0.35, 1.4, 2.5, 3.6]) {
    B.box('gateLeaf', 5.3, 0.02, 0.2, 0, y, zs + 0.06); B.box('gateLeaf', 5.3, 0.2, 0.022, 0, y, zs + 0.165);
    const p = []; for (let x = -2.5; x <= 2.51; x += 0.25) p.push([x, y - 0.06, zs + 0.18], [x, y + 0.06, zs + 0.18]); B.bolts(p, [0, 0, 1], 0.015, 0.014);
  }
  for (const s of [-1, 1]) { B.box('gateLeaf', 0.05, top, 0.24, s * 2.68, top / 2, zs + 0.06); B.box('gateLeaf', 0.16, top, 0.022, s * 2.6, top / 2, zs + 0.165); }
  for (let x = -2; x <= 2.01; x += 0.8) for (const [a, b] of [[0.36, 1.39], [1.41, 2.49], [2.51, 3.59], [3.61, 4.28]]) B.box('gateLeaf', 0.018, b - a, 0.16, x, (a + b) / 2, zs + 0.04);
  eaten(B, 'rust', -2.6, 2.6, 0.62, 1.86, face + 0.0145, 2.1, 0.2); for (const [x, y, a, b, q] of [[-1.9, 2.3, 0.5, 0.22, 4], [0.7, 2.24, 0.7, 0.2, 7], [2.0, 2.8, 0.35, 0.3, 9], [-0.6, 3.2, 0.25, 0.2, 12]]) eaten(B, 'rust', x - a / 2, x + a / 2, y - b / 2, y + b / 2, face + 0.015, q, 0.07);
  eaten(B, 'rust', -2.45, 2.45, 1.33, 1.47, zs + 0.1775, 5, 0.03);
  // Its rollers, out from the end posts in their brackets, and the two lifting lugs.
  for (const s of [-1, 1]) for (const y of [0.75, 2.0, 3.1]) { B.cyl('machined', 0.15, 0.15, 0.08, 22, s * 2.78, y, zs + 0.02, 0, 0, Math.PI / 2); B.cyl('castIron', 0.06, 0.06, 0.16, 14, s * 2.78, y, zs + 0.02, 0, 0, Math.PI / 2); }
  for (const s of [-1, 1]) { for (const d of [-0.07, 0.07]) B.box('darkSteel', 0.26, 0.42, 0.03, s * 1.6, top + 0.08, zs + d); B.cyl('machined', 0.045, 0.045, 0.24, 14, s * 1.6, top + 0.2, zs, Math.PI / 2, 0, 0); }
  // The crab on its two beams: rails, four wheels, a frame, the grooved drum with the spur wheel on its end, the motor and its brake.
  for (const d of [-0.32, 0.34]) { B.ibeam('darkSteel', [room.x0, 5.4, zs + d], [room.x1, 5.4, zs + d], 0.34, 0.2); B.box('rail', room.x1 - room.x0 - 0.1, 0.05, 0.045, 0, 5.595, zs + d); }
  for (const x of [-0.75, 0.75]) for (const d of [-0.32, 0.34]) { B.cyl('castIron', 0.12, 0.12, 0.07, 20, x, 5.73, zs + d, Math.PI / 2, 0, 0); B.cyl('castIron', 0.145, 0.145, 0.015, 20, x, 5.73, zs + d + 0.04, Math.PI / 2, 0, 0); }
  for (const d of [-0.42, 0.45]) B.box('paintYellow', 2.0, 0.17, 0.05, 0, 5.8, zs + d); for (const x of [-0.98, -0.35, 0.35, 0.98]) B.box('paintYellow', 0.05, 0.15, 0.86, x, 5.8, zs);
  B.turn('machined', [[0.001, -0.62], [0.2, -0.62], [0.2, -0.58], ...Array.from({ length: 34 }, (_, i) => [i % 2 ? 0.15 : 0.165, -0.56 + i * 1.12 / 33]), [0.2, 0.58], [0.2, 0.62], [0.001, 0.62]], 0, 6.02, zs - 0.05, { axis: 'x', seg: 26 });
  B.cyl('castIron', 0.31, 0.31, 0.07, 36, 0.7, 6.02, zs - 0.05, 0, 0, Math.PI / 2); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; B.geo('castIron', new THREE.BoxGeometry(0.07, 0.035, 0.028).rotateX(a).translate(0.7, 6.02 + Math.cos(a) * 0.32, zs - 0.05 + Math.sin(a) * 0.32)); }
  B.cyl('enamel', 0.14, 0.14, 0.4, 24, 0.36, 6.05, zs + 0.34, 0, 0, Math.PI / 2); B.cyl('castIron', 0.075, 0.075, 0.09, 18, 0.7, 6.02, zs + 0.34, 0, 0, Math.PI / 2); B.cyl('paintRed', 0.12, 0.12, 0.08, 22, 0.02, 6.05, zs + 0.34, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) for (const d of [-0.035, 0.035]) B.rod('machined', [s * 0.5, 5.86, zs - 0.05 + d], [s * 1.6, top + 0.27, zs + d], 0.012, 6);
  h.solid(0, zs, 3.1, 0.35);
  // Left: the hand hoist on its plinth, its worm case, bevel case, the wheel, and the shaft up to the crab's beam in bearings off the wall.
  const L = -4.4;
  B.box('concrete', 1.4, 0.3, 1.2, L, 0.15, -1.4); B.box('castIron', 0.95, 0.06, 0.8, L, 0.33, -1.4); B.bolts([[-0.42, -0.34], [0.42, -0.34], [-0.42, 0.34], [0.42, 0.34]].map(([x, z]) => [L + x, 0.375, -1.4 + z]), [0, 1, 0], 0.03, 0.03);
  B.hexa('castIron', [[L - 0.4, 0.36, -1.08], [L + 0.4, 0.36, -1.08], [L + 0.4, 0.36, -1.72], [L - 0.4, 0.36, -1.72]], [[L - 0.24, 0.9, -1.16], [L + 0.24, 0.9, -1.16], [L + 0.24, 0.9, -1.64], [L - 0.24, 0.9, -1.64]]);
  B.turn('enamel', [[0.001, -0.17], [0.38, -0.17], [0.42, -0.13], [0.42, -0.02], [0.45, -0.02], [0.45, 0.02], [0.42, 0.02], [0.42, 0.13], [0.38, 0.17], [0.16, 0.17], [0.14, 0.24], [0.001, 0.24]], L, 1.2, -1.4, { axis: 'z', seg: 36 });
  B.bolts(Array.from({ length: 12 }, (_, i) => [L + Math.cos(i / 12 * TAU) * 0.435, 1.2 + Math.sin(i / 12 * TAU) * 0.435, -1.375]), [0, 0, 1], 0.014, 0.018);
  B.rod('machined', [L, 1.2, -1.2], [L, 1.2, -0.86], 0.03, 12); handwheel(B, L, 1.2, -0.88, 0.42, 'paintRed'); B.rod('machined', [L + 0.37, 1.2, -0.9], [L + 0.37, 1.2, -0.76], 0.022, 10);
  B.turn('castIron', [[0.16, 1.55], [0.16, 1.62], [0.11, 1.66], [0.1, 1.86], [0.06, 1.9]], L, 0, -1.4, { seg: 20 }); B.rod('machined', [L, 1.6, -1.4], [L, 5.9, -1.4], 0.038, 14); for (const y of [2.9, 4.5]) { B.cyl('castIron', 0.09, 0.09, 0.16, 16, L, y, -1.4); B.beam('castIron', [L, y, -1.48], [L, y, room.z0 + 0.02], 0.09, 0.07); B.box('castIron', 0.24, 0.3, 0.05, L, y, room.z0 + 0.025); }
  h.solid(L, -1.4, 0.7, 0.6);
  // Left, toward the door: two paint drums; a coil of seal rubber on a pallet.
  drum(B, -5.4, 2.4, 'drumB'); drum(B, -5.4, 3.2, 'paintBlue'); h.round(-5.4, 2.8, 0.75);
  for (const d of [-0.42, 0, 0.42]) B.box('timberDark', 1.2, 0.09, 0.1, -5.2, 0.045, 5.2 + d); for (let i = 0; i < 7; i++) B.box('timber', 0.14, 0.025, 1.0, -5.72 + i * 0.173, 0.103, 5.2);
  { const p = []; for (let i = 0; i <= 110; i++) { const a = i / 110 * TAU * 4.6, q = 0.4 - 0.02 * Math.sin(a * 0.31); p.push(new THREE.Vector3(-5.2 + Math.cos(a) * q, 0.16 + i / 110 * 0.42, 5.2 + Math.sin(a) * q)); } B.geo('rubber', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 180, 0.045, 8, false)); }
  h.solid(-5.2, 5.2, 0.6, 0.5);
  // Right: the replaced rollers, rusted to their axles, on a rack; a bench with a new one on it.
  const roller = (key, x, y, z) => B.turn(key, [[0.03, -0.09], [0.06, -0.09], [0.06, -0.05], [0.15, -0.05], [0.16, -0.035], [0.16, 0.035], [0.15, 0.05], [0.06, 0.05], [0.06, 0.09], [0.03, 0.09]], x, y + 0.16, z, { axis: 'x', seg: 26 });
  rackAlongZ(h, 5.4, -1.6, 2.2, { depth: 0.6, top: 1.7, shelves: [0.4, 1.0, 1.55], bay: 1.9, load: (x, y, z) => { for (const d of [-0.62, -0.25, 0.12, 0.5]) roller('rust', x + Math.sin(d * 9 + y) * 0.07, y, z + d); } });
  B.box('timberDark', 0.8, 0.07, 2.0, 5.3, 0.915, 4.4); for (const dz of [-0.85, 0.85]) for (const dx of [-0.32, 0.32]) B.box('timberDark', 0.09, 0.88, 0.09, 5.3 + dx, 0.44, 4.4 + dz); for (const dx of [-0.32, 0.32]) B.box('timberDark', 0.05, 0.12, 1.7, 5.3 + dx, 0.8, 4.4); B.box('timber', 0.66, 0.03, 1.8, 5.3, 0.28, 4.4);
  roller('machined', 5.3, 0.95, 4.0); roller('machined', 5.36, 0.295, 4.9); roller('machined', 5.28, 0.295, 4.5); B.box('castIron', 0.16, 0.12, 0.3, 5.12, 1.01, 5.0); B.box('castIron', 0.05, 0.14, 0.3, 5.0, 1.03, 5.0); B.rod('machined', [4.88, 0.99, 5.0], [5.2, 0.99, 5.0], 0.018); B.rod('machined', [4.9, 0.99, 4.87], [4.9, 0.99, 5.13], 0.009);
  h.solid(5.3, 4.4, 0.42, 1.02);
  return finish(h, { plateZ: 0.25, doorZ: 6.75 });
}

/**
 * 2 THE ANODE STORE over gate 2. The gates are kept from rotting by blocks of a more active metal bolted to them, which rot in
 * the steel's place: here they are kept new on racks (zinc, aluminium), and the spent ones come back eaten to their steel
 * cores. On the right wall a copper bus is held by iron clamps, and the iron is rusted where it touches the copper.
 */
function anodeStore(w) {
  const h = start(w, 'site-2', 'host-anode-store');
  const { B, room } = h;
  // Behind the plate: a low rack of new zinc and aluminium blocks the length of the back wall.
  {
    const xa = room.x0 + 0.4, xb = room.x1 - 0.4, z = -2.35;
    for (let i = 0; i <= 5; i++) for (const dz of [-0.27, 0.27]) { const x = Math.min(xb - 0.03, xa + 0.03 + (xb - xa) * i / 5); B.box('darkSteel', 0.05, 1.45, 0.012, x, 0.725, z + dz); B.box('darkSteel', 0.012, 1.45, 0.05, x, 0.725, z + dz); B.box('darkSteel', 0.1, 0.012, 0.1, x, 0.006, z + dz); }
    for (const y of [0.35, 0.85, 1.35]) {
      for (let k = 0; k < 4; k++) B.box('timber', xb - xa, 0.035, 0.135, (xa + xb) / 2, y, z - 0.215 + k * 0.143);
      for (const d of [-0.3, 0.3]) B.box('darkSteel', xb - xa, 0.07, 0.014, (xa + xb) / 2, y - 0.02, z + d);
      for (let i = 0; i < 12; i++) { const x = xa + 0.5 + i * (xb - xa - 1.0) / 11; for (const d of [-0.14, 0.12]) anode(B, x, y + 0.02, z + d, y > 1 ? 'zinc' : 'machined', { axis: 'x', len: 0.52, w: 0.2 }); if (y > 1 && i % 3 !== 1) anode(B, x + 0.05, y + 0.13, z - 0.02, 'zinc', { axis: 'x', len: 0.52, w: 0.2, turn: 0.06 * ((i % 5) - 2) }); }
    }
    h.solid((xa + xb) / 2, z, (xb - xa) / 2, 0.32);
  }
  // Left wall: new anodes, zinc above and aluminium below, stacked on a deep rack.
  rackAlongZ(h, room.x0 + 0.45, -1.8, 4.4, { depth: 0.7, top: 2.45, shelves: [0.4, 1.0, 1.6, 2.2], bay: 1.55, shelf: 'timber', load: (x, y, z) => {
    for (const dz of [-0.38, 0.38]) for (let k = 0; k < 3; k++) for (let j = 0; j < 2 + (Math.round(y * 7 + z * 3) & 1); j++) anode(B, x - 0.2 + k * 0.2, y + j * 0.115, z + dz + (j % 2) * 0.03, y > 1.2 ? 'zinc' : 'machined', { len: 0.46, w: 0.17 });
  } });
  // Right wall: the spent anodes in riveted bins, eaten to their cores.
  for (const [i, z] of [-1.4, -0.2, 1.0].entries()) {
    const x = room.x1 - 0.55, a = 0.45, b = 0.53, H = 0.68;
    for (const s of [-1, 1]) { B.box('darkSteel', 0.025, H, 2 * b, x + s * a, H / 2 + 0.06, z); B.box('darkSteel', 2 * a, H, 0.025, x, H / 2 + 0.06, z + s * b); B.box('rusted', 0.05, 0.05, 2 * b + 0.05, x + s * a, H + 0.06, z); B.box('rusted', 2 * a, 0.05, 0.05, x, H + 0.06, z + s * b); for (const q of [-1, 1]) B.box('timberDark', 0.12, 0.08, 0.3, x + s * 0.3, 0.04, z + q * 0.3); }
    B.box('darkSteel', 2 * a, 0.03, 2 * b, x, 0.5, z); B.bolts([-0.4, -0.2, 0, 0.2, 0.4].flatMap(d => [[x - a - 0.018, 0.14, z + d], [x - a - 0.018, 0.62, z + d]]), [-1, 0, 0], 0.012, 0.012);
    for (let j = 0; j < 13; j++) { const t = j * 2.4 + i, g = new THREE.CylinderGeometry(0.035 + (j % 3) * 0.012, 0.055, 0.26 + (j % 4) * 0.05, 7, 3), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const k = 1 + 0.35 * Math.sin(p.getY(q) * 31 + j) * Math.cos(Math.atan2(p.getZ(q), p.getX(q)) * 3 + j); p.setX(q, p.getX(q) * k); p.setZ(q, p.getZ(q) * k); } g.computeVertexNormals(); const e = new THREE.Euler(Math.PI / 2 + Math.sin(t) * 0.35, 0, t), at = [x + Math.sin(t * 1.3) * 0.24, 0.6 + (j / 13) * 0.24, z + Math.cos(t * 1.9) * 0.3]; B.geo('zincSpent', g.rotateX(e.x).rotateY(e.z).translate(...at)); B.geo('rust', new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6).rotateX(e.x).rotateY(e.z).translate(...at)); }
  }
  h.solid(room.x1 - 0.55, -0.2, 0.45, 1.7);
  // The copper bus on the wall, held off it by iron clamps in two halves, rusted where they touch it.
  const bz0 = 2.4, bz1 = room.z1 - 1.2, bx = room.x1 - 0.16;
  for (const y of [1.78, 2.02]) B.box('copper', 0.035, 0.13, bz1 - bz0, bx, y, (bz0 + bz1) / 2);
  for (let z = bz0 + 0.4; z < bz1; z += 1.1) {
    B.box('rusted', 0.03, 0.6, 0.16, room.x1 - 0.015, 1.9, z); B.box('rusted', 0.13, 0.05, 0.09, room.x1 - 0.08, 1.9, z);
    for (const y of [1.78, 2.02]) B.box('rust', 0.075, 0.17, 0.08, bx, y, z); B.box('rust', 0.02, 0.5, 0.07, bx - 0.045, 1.9, z); B.bolts([1.67, 1.9, 2.13].map(y => [bx - 0.062, y, z]), [-1, 0, 0], 0.02, 0.025, 'rusted');
  }
  return finish(h, { plateZ: 0.2 });
}

/**
 * 3 THE BRIDGE CHAMBER. A cell is two halves: here each half is a concrete tank of brine fed from the lagoon through the wall,
 * a zinc plate hung in the left and a copper plate in the right; the glazed salt-bridge trough runs between them across the
 * back of the room, and the two leads go up to the porcelain insulators on the back wall.
 */
function bridgeChamber(w) {
  const h = start(w, 'site-3', 'host-bridge-chamber');
  const { B, room } = h;
  const tank = (s, plate) => {
    const xc = s * 4.7, hw = 1.35, z0 = -2.4, z1 = 3.0, H = 1.1, zm = (z0 + z1) / 2;
    // Glazed outside and in, on a slate kerb, a cast coping round the rim with a steel edge to it.
    for (const x of [xc - hw, xc + hw]) { B.box('glazed', 0.2, H - 0.1, z1 - z0 + 0.2, x, H / 2 - 0.05, zm); B.box('coping', 0.34, 0.1, z1 - z0 + 0.34, x, H - 0.03, zm); }
    for (const z of [z0, z1]) { B.box('glazed', 2 * hw - 0.2, H - 0.1, 0.2, xc, H / 2 - 0.05, z); B.box('coping', 2 * hw - 0.34, 0.1, 0.34, xc, H - 0.03, z); }
    B.box('slate', 2 * hw + 0.28, 0.12, 0.05, xc, 0.06, z1 + 0.115); B.box('slate', 0.05, 0.12, z1 - z0 + 0.28, xc - s * (hw + 0.115), 0.06, zm);
    B.box('enamel', 2 * hw + 0.22, 0.07, 0.02, xc, 0.82, z1 + 0.105); B.box('enamel', 0.02, 0.07, z1 - z0 + 0.22, xc - s * (hw + 0.105), 0.82, zm);
    B.box('water', 2 * hw - 0.2, 0.05, z1 - z0 - 0.2, xc, H - 0.24, zm);
    // The plate hangs by two straps from a bar that lies on porcelain on the tank's two ends.
    const by = H + 0.62; for (const z of [z0, z1]) { insulator(B, xc, H + 0.02, z, 0.42, 0.1, { cap: 'brass', seg: 18 }); B.box('brass', 0.16, 0.05, 0.16, xc, by - 0.07, z); }
    B.box('machined', 0.06, 0.1, z1 - z0 + 0.3, xc, by, zm);
    B.box(plate, 0.05, 1.05, 2.6, xc, H - 0.02, zm); for (const z of [zm - 0.85, zm + 0.85]) { for (const q of [-1, 1]) B.box(plate, 0.014, 0.42, 0.16, xc + q * 0.035, H + 0.52, z); B.bolts([[xc - 0.045, H + 0.4, z], [xc - 0.045, by, z]], [-1, 0, 0], 0.03, 0.03, 'brass'); B.bolts([[xc + 0.045, H + 0.4, z], [xc + 0.045, by, z]], [1, 0, 0], 0.03, 0.03, 'brass'); }
    // Its lead, off a clamp on the bar, up to the insulator on the wall.
    B.box('brass', 0.12, 0.16, 0.12, xc, by, 0.3 - 1.6); wire(B, 'rubber', [xc, by + 0.08, -1.3], [s * 3.0, 3.52, -2.55], 0.22, 0.026, 8, 18);
    // The feed from the lagoon: a pipe out of the back wall, a gate valve, down into the tank.
    const fx = xc + s * 0.6; B.pipe('steel', [[fx, 2.6, room.z0 + 0.02], [fx, 2.6, -2.15], [fx, 1.0, -2.15]], 0.085, { bend: 1.6 }); B.flange('steel', [fx, 2.6, room.z0 + 0.03], [0, 0, 1], 0.09, { t: 0.03 }); for (const y of [2.2, 1.78]) B.flange('castIron', [fx, y, -2.15], [0, 1, 0], 0.09, { t: 0.03 });
    B.cyl('castIron', 0.13, 0.13, 0.36, 20, fx, 2.0, -2.15); B.cyl('castIron', 0.09, 0.12, 0.18, 18, fx, 2.0, -1.96, Math.PI / 2, 0, 0); B.rod('machined', [fx, 2.0, -1.9], [fx, 2.0, -1.74], 0.018); handwheel(B, fx, 2.0, -1.75, 0.18, 'paintRed');
    // A gauge glass on the near end.
    B.rod('brass', [xc - s * 0.8, 0.3, z1 + 0.16], [xc - s * 0.8, 0.36, z1 + 0.16], 0.03); B.rod('brass', [xc - s * 0.8, 0.94, z1 + 0.16], [xc - s * 0.8, 1.0, z1 + 0.16], 0.03); h.pane(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 10), xc - s * 0.8, 0.65, z1 + 0.16); for (const y of [0.33, 0.97]) B.rod('brass', [xc - s * 0.8, y, z1 + 0.1], [xc - s * 0.8, y, z1 + 0.16], 0.016);
    h.solid(xc, zm, hw + 0.1, (z1 - z0) / 2 + 0.1);
  };
  tank(-1, 'zinc');
  tank(1, 'copper');
  // The salt bridge: a glazed trough on cast stands, from the top of one tank to the other across the back.
  { const y = 1.1, z = -2.35, X = 3.42, P = [[-0.25, 0.2], [-0.27, 0.16], [-0.25, 0.02], [-0.17, -0.07], [0.17, -0.07], [0.25, 0.02], [0.27, 0.16], [0.25, 0.2], [0.2, 0.2], [0.17, 0.05], [0.1, 0], [-0.1, 0], [-0.17, 0.05], [-0.2, 0.2]].map(p => new THREE.Vector2(...p));
    B.geo('porcelainW', new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: 2 * X, bevelEnabled: false }).translate(0, 0, -X).rotateY(Math.PI / 2).translate(0, y, z)); B.box('water', 2 * X - 0.05, 0.02, 0.36, 0, y + 0.13, z);
    for (const x of [-2.5, -0.85, 0.85, 2.5]) { B.turn('castIron', [[0.18, 0], [0.18, 0.04], [0.06, 0.1], [0.05, 0.85], [0.09, 0.93]], x, 0, z, { seg: 20 }); B.box('castIron', 0.09, 0.09, 0.5, x, 0.975, z); for (const d of [-0.28, 0.28]) B.box('castIron', 0.09, 0.22, 0.02, x, 1.08, z + d); } for (const x of [-1.7, 0, 1.7]) B.box('porcelainW', 0.05, 0.29, 0.57, x, y + 0.065, z); }
  h.solid(0, -2.35, 3.4, 0.3);
  // The insulators on the back wall the leads run to, and the lead across between them above the plate's head.
  for (const x of [-3.0, 3.0]) { B.box('castIron', 0.34, 0.5, 0.03, x, 3.05, room.z0 + 0.015); B.box('castIron', 0.16, 0.05, 0.36, x, 3.12, -2.52); B.beam('castIron', [x, 2.88, room.z0 + 0.03], [x, 3.1, -2.42], 0.05, 0.03); insulator(B, x, 3.14, -2.55, 0.34, 0.1, { cap: 'brass', seg: 18 }); }
  wire(B, 'rubber', [-3.0, 3.54, -2.55], [3.0, 3.54, -2.55], 0.14, 0.024, 8, 24);
  // By the door: carboys of fresh brine in their crates on the left, the coiled leads on the right.
  for (const z of [5.0, 5.8, 6.6]) { h.pane(new THREE.LatheGeometry([[0.001, 0.02], [0.24, 0.03], [0.26, 0.12], [0.26, 0.4], [0.18, 0.54], [0.06, 0.6], [0.055, 0.74]].map(p => new THREE.Vector2(...p)), 24), -5.6, 0.04, z); B.cyl('rubber', 0.05, 0.045, 0.07, 12, -5.6, 0.79, z); for (const a of [-1, 1]) { for (const y of [0.1, 0.32]) { B.box('timber', 0.022, 0.11, 0.62, -5.6 + a * 0.3, y, z); B.box('timber', 0.62, 0.11, 0.022, -5.6, y, z + a * 0.3); } for (const b of [-1, 1]) B.box('timberDark', 0.05, 0.42, 0.05, -5.6 + a * 0.27, 0.21, z + b * 0.27); } }
  h.solid(-5.6, 5.8, 0.4, 1.2);
  { const p = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU * 6, q = 0.33 + 0.02 * Math.sin(a * 0.37); p.push(new THREE.Vector3(5.6 + Math.cos(a) * q, 0.04 + i / 120 * 0.3, 5.6 + Math.sin(a) * q)); } B.geo('rubber', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 200, 0.028, 7, false)); }
  h.round(5.6, 5.6, 0.45);
  return finish(h, { plateZ: -0.2 });
}

/**
 * 4 THE METER ROOM. Every cell in the gallery is read here: a switchboard of slate across the back wall with a voltmeter for each, their
 * leads coming down from the tray along the wall; a chart recorder on a desk on the left; the reference electrodes in tubes of
 * brine on a rack on the right.
 */
function meterRoom(w) {
  const h = start(w, 'site-4', 'host-meter-room');
  const { B, room } = h;
  // The board: three slabs of slate in a steel frame, twelve dials in two rows over the plate's head, knife switches and rheostats under them.
  const f = -2.49;
  for (const x of [-2.12, 0, 2.12]) { B.box('slate', 2.09, 2.75, 0.06, x, 2.0, f - 0.03); B.box('panel', 2.09, 0.55, 0.05, x, 0.32, f - 0.03); B.bolts([[-0.96, 0.72], [0.96, 0.72], [-0.96, 3.28], [0.96, 3.28]].map(([a, y]) => [x + a, y, f + 0.008]), [0, 0, 1], 0.026, 0.02, 'brass'); }
  for (const x of [-3.19, -1.06, 1.06, 3.19]) B.box('machined', 0.045, 3.42, 0.1, x, 1.71, f - 0.03); for (const y of [0.05, 0.61, 3.4]) B.box('machined', 6.42, 0.05, 0.1, 0, y, f - 0.03);
  B.box('brass', 6.42, 0.03, 0.12, 0, 3.44, f - 0.03);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) dial(B, -2.65 + i * 1.06, 2.42 + row * 0.6, f, 0.21, 'z', ((i * 7 + row * 3) % 9) / 9, { ticks: 11 });
  for (let i = 0; i < 12; i++) {
    const x = -2.92 + i * 0.53, open = i % 5 === 2;
    for (const y of [1.72, 1.98]) { B.box('porcelainW', 0.13, 0.05, 0.02, x, y, f + 0.01); for (const q of [-0.035, 0.035]) B.box('copper', 0.012, 0.05, 0.05, x + q, y, f + 0.04); }
    for (const q of [-0.035, 0.035]) B.beam('copper', [x + q, 1.72, f + 0.05], open ? [x + q, 1.88, f + 0.24] : [x + q, 2.0, f + 0.05], 0.008, 0.026); const e = open ? [x, 1.88, f + 0.24] : [x, 2.0, f + 0.05]; B.rod('rubber', e, open ? [x, 1.95, f + 0.32] : [x, 2.03, f + 0.15], 0.017, 10); B.box('rubber', 0.085, 0.02, 0.03, ...e);
  }
  for (const x of [-2.12, 0, 2.12]) for (const q of [-0.5, 0.5]) { B.cyl('castIron', 0.12, 0.13, 0.04, 26, x + q, 1.3, f + 0.02, Math.PI / 2, 0, 0); handwheel(B, x + q, 1.3, f + 0.11, 0.1, 'rubber'); B.rod('brass', [x + q, 1.3, f + 0.03], [x + q, 1.3, f + 0.12], 0.016); }
  trayAlongZ(h, room.x0, 3.8, -2.6, room.z1 - 0.5);
  for (let i = 0; i < 6; i++) wire(B, i === 3 ? 'paintRed' : 'rubber', [room.x0 + 0.5, 3.84, -2.35 + i * 0.05], [-2.65 + i * 1.06, 3.46, -2.52], 0.1 + i * 0.012, 0.013, 6, 20);
  h.solid(0, -2.55, 3.2, 0.15);
  // Left: the chart recorder on its desk: a glazed case, the drum with its paper, the pens on their arms; charts read and rolled.
  const X = -4.6;
  B.box('timberDark', 1.04, 0.05, 1.84, X, 0.8, 0.6); B.box('timberDark', 0.92, 0.14, 1.7, X, 0.7, 0.6); for (const dz of [-0.55, 0, 0.55]) { B.box('timber', 0.02, 0.1, 0.46, X + 0.47, 0.7, 0.6 + dz); B.cyl('brass', 0.016, 0.016, 0.03, 10, X + 0.49, 0.7, 0.6 + dz, 0, 0, Math.PI / 2); } for (const dx of [-0.42, 0.42]) for (const dz of [-0.8, 0.8]) B.box('timberDark', 0.075, 0.64, 0.075, X + dx, 0.32, 0.6 + dz);
  B.box('caseDark', 0.7, 0.09, 0.84, X, 0.87, 0.3); for (const dx of [-0.33, 0.33]) for (const dz of [-0.4, 0.4]) B.box('brass', 0.025, 0.42, 0.025, X + dx, 1.12, 0.3 + dz); B.box('caseDark', 0.7, 0.04, 0.84, X, 1.35, 0.3); h.pane(new THREE.BoxGeometry(0.66, 0.42, 0.8), X, 1.12, 0.3);
  B.cyl('paper', 0.13, 0.13, 0.5, 30, X, 1.08, 0.3, Math.PI / 2, 0, 0); for (const s of [-1, 1]) B.cyl('brass', 0.14, 0.14, 0.02, 30, X, 1.08, 0.3 + s * 0.26, Math.PI / 2, 0, 0); for (const dz of [-0.12, 0.1]) { B.rod('brass', [X + 0.26, 0.92, 0.3 + dz], [X + 0.26, 1.16, 0.3 + dz], 0.007, 6); B.rod('brass', [X + 0.26, 1.16, 0.3 + dz], [X + 0.12, 1.14, 0.3 + dz], 0.005, 6); }
  B.box('paper', 0.42, 0.008, 0.32, X + 0.18, 0.83, 1.1, 0, 0.12, 0); B.box('paper', 0.42, 0.008, 0.32, X + 0.14, 0.838, 1.13, 0, -0.18, 0); for (const [a, b] of [[-0.3, 0.3], [-0.24, -0.2], [-0.33, 0.1]]) B.cyl('paper', 0.032, 0.032, 0.5, 14, X + a, 0.857, 1.15 + b * 0.3, Math.PI / 2, 0, b);
  h.solid(X, 0.6, 0.55, 0.95);
  B.cyl('timber', 0.19, 0.19, 0.04, 28, -3.5, 0.65, 1.8); B.rod('machined', [-3.5, 0.2, 1.8], [-3.5, 0.63, 1.8], 0.03, 12); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; B.rod('castIron', [-3.5, 0.3, 1.8], [-3.5 + Math.cos(a) * 0.22, 0.015, 1.8 + Math.sin(a) * 0.22], 0.02, 8); } B.ring('castIron', 0.17, 0.012, -3.5, 0.13, 1.8, { seg: 28 });
  h.round(-3.5, 1.8, 0.3);
  // Right: the reference electrodes, each a glass tube of brine with its wire down it, in wooden racks on the shelves.
  rackAlongZ(h, room.x1 - 0.4, -1.8, 3.0, { depth: 0.5, top: 2.35, shelves: [0.5, 1.2, 1.85], bay: 1.6, shelf: 'timber', load: (x, y, z) => {
    for (const s of [-1, 1]) B.box('timberDark', 0.2, 0.3, 0.025, x - 0.05, y + 0.15, z + s * 0.62); for (const q of [0.03, 0.26]) B.box('timberDark', 0.2, 0.02, 1.22, x - 0.05, y + q, z);
    for (let i = 0; i < 8; i++) { const zz = z - 0.52 + i * 0.149; h.pane(new THREE.CylinderGeometry(0.028, 0.028, 0.4, 12), x - 0.05, y + 0.24, zz); B.cyl('rubber', 0.031, 0.029, 0.045, 12, x - 0.05, y + 0.455, zz); B.rod(i % 3 ? 'machined' : 'copper', [x - 0.05, y + 0.1, zz], [x - 0.05, y + 0.53, zz], 0.006, 6); }
  } });
  trayAlongZ(h, room.x1, 3.8, -2.6, room.z1 - 0.5);
  return finish(h, { plateZ: -0.3, y: 3.3 });
}

/**
 * 5 THE BATTERY HALL. The gallery's cells, in glass jars with their plates showing through, stand in two tiers on timber
 * stands along both side walls, each strapped to the next; a copper busbar runs along the top of each stand; the load, a bank of
 * cast resistor grids in a steel frame, stands against the back wall.
 */
function batteryHall(w) {
  const h = start(w, 'site-5', 'host-battery-hall');
  const { B, room } = h;
  const plate = (key, sx, sy, sz, x, y, z) => B.geo(key, new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z));
  const stand = s => {
    const x = s * (room.x1 - 0.65), z0 = -2.4, z1 = room.z1 - 1.0, n = Math.round((z1 - z0) / 0.7);
    for (const y of [0.5, 1.45]) {
      for (const dx of [-0.3, 0.3]) B.box('timberDark', 0.12, 0.1, z1 - z0, x + dx, y - 0.04, (z0 + z1) / 2);
      for (let i = 0; i < n; i++) {
        const z = z0 + 0.35 + i * (z1 - z0 - 0.7) / (n - 1), up = i % 2 ? 1 : -1;
        h.pane(chamferBox(0.6, 0.6, 0.52, 0.03), x, y + 0.36, z); for (const q of [-1, 1]) { plate('porcelainW', 0.64, 0.035, 0.03, x, y + 0.665, z + q * 0.262); plate('porcelainW', 0.03, 0.035, 0.52, x + q * 0.305, y + 0.665, z); }
        for (let k = 0; k < 9; k++) plate(k % 2 ? 'copperClad' : 'lead', 0.5, 0.42, 0.018, x, y + 0.31, z - 0.2 + k * 0.05); plate('timberDark', 0.52, 0.03, 0.46, x, y + 0.08, z);
        for (const q of [-1, 1]) { B.box('lead', 0.07, 0.05, 0.44, x + q * 0.17, y + 0.55, z); B.cyl('lead', 0.028, 0.034, 0.16, 12, x + q * 0.17, y + 0.65, z); B.cyl('brass', 0.022, 0.022, 0.03, 6, x + q * 0.17, y + 0.74, z); }
        if (i < n - 1) { const zz = z + (z1 - z0 - 0.7) / (n - 1); B.box('lead', 0.06, 0.022, zz - z + 0.06, x + up * 0.17, y + 0.735, (z + zz) / 2); }
      }
    }
    for (let i = 0; i <= 4; i++) { const z = z0 + 0.05 + (z1 - z0 - 0.1) * i / 4; for (const dx of [-0.42, 0.42]) { B.box('timberDark', 0.1, 2.36, 0.1, x + dx, 1.26, z); B.turn('porcelainW', [[0.09, 0], [0.09, 0.03], [0.06, 0.05], [0.07, 0.08], [0.001, 0.08]], x + dx, 0, z, { seg: 18 }); } for (const y of [0.38, 1.33, 2.4]) B.box('timberDark', 0.94, 0.12, 0.08, x, y, z); insulator(B, x - 0.1 * s, 2.46, z, 0.16, 0.07, { cap: 'brass', seg: 16, pitch: 0.06 }); }
    for (const d of [-0.035, 0.035]) B.box('copper', 0.018, 0.12, z1 - z0, x - 0.1 * s + d, 2.7, (z0 + z1) / 2); for (let i = 0; i < 5; i++) B.box('brass', 0.12, 0.14, 0.05, x - 0.1 * s, 2.7, z0 + 0.05 + (z1 - z0 - 0.1) * i / 4);
    B.rod('rubber', [x - 0.17 * s, 2.24, z0 + 0.35], [x - 0.1 * s, 2.66, z0 + 0.35], 0.022);
    h.solid(x, (z0 + z1) / 2, 0.48, (z1 - z0) / 2);
  };
  stand(-1); stand(1);
  // The load: a frame of angle steel, three bays of cast grids on porcelain, the bus over to it.
  for (const x of [-2.6, -0.87, 0.87, 2.6]) for (const z of [-2.62, -2.2]) B.box('darkSteel', 0.06, 2.95, 0.06, x, 1.475, z); for (const y of [0.16, 2.92]) for (const z of [-2.62, -2.2]) B.box('darkSteel', 5.26, 0.07, 0.06, 0, y, z); for (const x of [-2.6, -0.87, 0.87, 2.6]) for (const y of [0.16, 2.92]) B.box('darkSteel', 0.06, 0.07, 0.42, x, y, -2.41);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const x = -1.735 + i * 1.735, y = 0.52 + j * 0.66; for (const q of [-0.2, 0.2]) { B.rod('machined', [x - 0.84, y + q, -2.41], [x + 0.84, y + q, -2.41], 0.012, 8); for (const e of [-1, 1]) B.cyl('porcelainW', 0.045, 0.045, 0.07, 14, x + e * 0.79, y + q, -2.41, 0, 0, Math.PI / 2); }
    for (let k = 0; k < 17; k++) { const xx = x - 0.72 + k * 0.09; plate('rusted', 0.022, 0.5, 0.05, xx, y, -2.46); plate('rusted', 0.022, 0.5, 0.05, xx, y, -2.36); if (k < 16) plate('rusted', 0.112, 0.03, 0.05, xx + 0.045, y + (k % 2 ? 0.25 : -0.25), k % 2 ? -2.46 : -2.36); plate('rusted', 0.022, 0.03, 0.15, xx, y + (k % 2 ? 0.25 : -0.25), -2.41); }
    if (j < 3) B.box('copper', 0.03, 0.34, 0.05, x + (j % 2 ? 0.76 : -0.76), y + 0.33, -2.3);
  }
  for (const s of [-1, 1]) { const a = 2.45, b = room.x1 - 0.55; for (const d of [-0.035, 0.035]) B.box('copper', b - a, 0.12, 0.018, s * (a + b) / 2, 3.3, -2.4 + d); B.box('copper', 0.12, 0.42, 0.05, s * 2.5, 3.1, -2.4); for (const x of [2.7, 4.0, b - 0.15]) { B.box('castIron', 0.08, 0.06, 0.34, s * x, 3.08, room.z0 + 0.17); insulator(B, s * x, 3.1, -2.4, 0.14, 0.06, { cap: 'brass', seg: 14, pitch: 0.06 }); } B.box('copper', 0.12, 0.55, 0.05, s * b, 3.02, -2.4); }
  h.solid(0, -2.45, 2.7, 0.3);
  h.hang(0, 4.0, 3.6);
  return finish(h, { plateZ: -0.3, y: 3.6 });
}

/**
 * 6 THE RECTIFIER CAGE at the foot. The grid's current comes in from the transformers outside on busbars through the cage's
 * north side; the rectifier against the wall turns it one way, in three glass bulbs of mercury; from it, the bars run to the plating tank on
 * the left, filled from the tailrace, its anode bars across it and its cathode plates hung between them.
 */
function rectifierCage(w) {
  const h = start(w, 'site-6', 'host-rectifier-cage');
  const { B, room } = h;
  // The rectifier: louvred doors below, three glazed bays above, a bulb hanging in each with its graphite arms and its pool of mercury.
  const zb = -2.67, zf = -2.05, zm = (zb + zf) / 2;
  B.box('enamelDark', 5.0, 2.6, 0.04, 0, 1.3, zb + 0.02); for (const y of [0.05, 1.2, 2.57]) B.box('enamelGrey', 5.0, y === 1.2 ? 0.07 : 0.1, zf - zb, 0, y, zm);
  for (const x of [-2.47, -0.83, 0.83, 2.47]) B.box('enamelGrey', 0.07, 2.5, zf - zb, x, 1.3, zm);
  for (let i = 0; i < 6; i++) { const x = -2.06 + i * 0.825; B.box('enamelGrey', 0.76, 1.04, 0.03, x, 0.63, zf - 0.02); for (let k = 0; k < 9; k++) B.box('enamelGrey', 0.56, 0.035, 0.012, x, 0.28 + k * 0.055, zf + 0.004, 0.6, 0, 0); B.box('machined', 0.03, 0.14, 0.03, x + (i % 2 ? -0.32 : 0.32), 0.92, zf + 0.01); for (const y of [0.25, 1.0]) B.cyl('machined', 0.012, 0.012, 0.09, 8, x + (i % 2 ? 0.375 : -0.375), y, zf + 0.004); }
  for (const x of [-1.65, 0, 1.65]) {
    for (const s of [-1, 1]) { B.box('brass', 1.57, 0.035, 0.03, x, 1.88 + s * 0.625, zf - 0.02); B.box('brass', 0.035, 1.28, 0.03, x + s * 0.77, 1.88, zf - 0.02); }
    h.pane(new THREE.LatheGeometry([[0.001, -0.42], [0.07, -0.41], [0.1, -0.34], [0.13, -0.3], [0.2, -0.2], [0.23, -0.05], [0.22, 0.12], [0.17, 0.3], [0.11, 0.42], [0.04, 0.5], [0.001, 0.51]].map(p => new THREE.Vector2(...p)), 28), x, 1.86, zm); B.turn('machined', [[0.001, -0.4], [0.065, -0.4], [0.095, -0.33], [0.001, -0.33]], x, 1.86, zm, { seg: 20 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3, c = Math.cos(a), q = Math.sin(a), at = (r, y) => new THREE.Vector3(x + c * r, 1.86 + y, zm + q * r * 0.6); h.pane(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(0.15, -0.16), at(0.32, -0.16), at(0.4, -0.06), at(0.41, 0.16)]), 12, 0.045, 10, false), 0, 0, 0); B.cyl('caseDark', 0.032, 0.032, 0.14, 12, x + c * 0.41, 2.0, zm + q * 0.246); B.cyl('brass', 0.04, 0.04, 0.04, 12, x + c * 0.41, 2.1, zm + q * 0.246); B.rod('rubber', [x + c * 0.41, 2.11, zm + q * 0.246], [x + c * 0.36, 2.52, zm + q * 0.2], 0.012, 6); }
    B.box('timberDark', 0.36, 0.05, 0.3, x, 1.27, zm); for (const s of [-1, 1]) B.rod('machined', [x + s * 0.15, 1.28, zm], [x + s * 0.09, 1.5, zm], 0.012);
  }
  h.solid(0, -2.36, 2.5, 0.31);
  // The bus in from the right (north), over the rectifier, and out to the tank on the left, on porcelain.
  for (const d of [-0.04, 0.04]) for (const s of [-1, 1]) B.box('copper', room.x1 - 2.4, 0.12, 0.018, s * (room.x1 + 2.4) / 2, 3.6, -2.4 + d);
  for (const s of [-1, 1]) { B.box('copper', 0.1, 1.05, 0.03, s * 2.4, 3.13, -2.4); insulator(B, s * 2.4, 2.6, -2.4, 0.2, 0.08, { cap: null, seg: 16, pitch: 0.07 }); for (const x of [2.75, 4.2, room.x1 - 0.3]) { B.box('castIron', 0.08, 0.06, 0.36, s * x, 3.32, room.z0 + 0.18); insulator(B, s * x, 3.35, -2.4, 0.18, 0.07, { cap: 'brass', seg: 14, pitch: 0.06 }); } }
  // The plating tank on the left: a ribbed steel tank on sleepers, lined with lead, the anode bars across it, the plates hung between.
  const tx = -4.55, tz0 = -1.8, tz1 = 5.4, tw = 1.45, tm = (tz0 + tz1) / 2;
  for (let z = tz0 + 0.3; z < tz1; z += 1.1) B.box('timberDark', 2 * tw + 0.1, 0.2, 0.24, tx, 0.1, z);
  B.box('darkSteel', 2 * tw, 0.03, tz1 - tz0, tx, 0.215, tm);
  for (const z of [tz0, tz1]) { B.box('darkSteel', 2 * tw, 1.0, 0.03, tx, 0.7, z); for (let k = 0; k <= 4; k++) B.box('darkSteel', 0.05, 0.94, 0.09, tx - tw + 0.05 + k * (2 * tw - 0.1) / 4, 0.7, z + Math.sign(z - tm) * 0.05); }
  for (const s of [-1, 1]) { const x = tx + s * tw; B.box('darkSteel', 0.03, 1.0, tz1 - tz0, x, 0.7, tm); for (let k = 0; k <= 9; k++) B.box('darkSteel', 0.09, 0.94, 0.05, x + s * 0.05, 0.7, tz0 + 0.04 + k * (tz1 - tz0 - 0.08) / 9); B.box('darkSteel', 0.09, 0.05, tz1 - tz0, x + s * 0.05, 0.55, tm); B.box('lead', 0.24, 0.035, tz1 - tz0 + 0.2, x, 1.215, tm); const p = []; for (let z = tz0 + 0.2; z < tz1; z += 0.2) p.push([x + s * 0.024, 1.13, z]); B.bolts(p, [s, 0, 0], 0.016, 0.016); }
  for (const z of [tz0, tz1]) B.box('lead', 2 * tw - 0.24, 0.035, 0.2, tx, 1.215, z);
  B.box('water', 2 * tw - 0.04, 0.05, tz1 - tz0 - 0.04, tx, 1.03, tm);
  for (const s of [-1, 1]) for (const d of [-0.03, 0.03]) B.box('copper', 0.016, 0.09, tz1 - tz0 - 0.2, tx + s * (tw - 0.03) + d, 1.36, tm); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) B.cyl('porcelainW', 0.055, 0.065, 0.09, 14, tx + s * (tw - 0.03), 1.277, tz0 + 0.35 + k * (tz1 - tz0 - 0.7) / 5);
  for (let i = 0; i < 11; i++) {
    const z = tz0 + 0.5 + i * (tz1 - tz0 - 1.0) / 10, an = i % 2 === 0; B.box(an ? 'machined' : 'copper', 2 * tw + 0.1, 0.045, 0.05, tx, 1.43, z); for (const x of [-0.7, 0.7]) { B.box(an ? 'copperClad' : 'cathode', 1.2, 0.78, an ? 0.05 : 0.012, tx + x, 0.86, z); for (const q of [-0.4, 0.4]) B.box(an ? 'copperClad' : 'copper', 0.07, 0.26, 0.014, tx + x + q, 1.33, z + 0.033); }
  }
  wire(B, 'rubber', [room.x0 + 0.35, 3.56, -2.4], [tx - tw + 0.05, 1.42, tz0 + 0.25], -0.16, 0.035, 8, 18); wire(B, 'rubber', [-3.4, 3.52, -2.4], [tx + tw - 0.25, 1.42, tz0 + 0.12], 0.1, 0.035, 8, 18);
  h.solid(tx, tm, tw + 0.05, (tz1 - tz0) / 2 + 0.05);
  // The feed from the tailrace: a pipe up through the floor at the tank's door end, its valve.
  { const px = tx + tw + 0.05, pz = tz1 + 0.45; B.pipe('steel', [[px, 0, pz], [px, 1.5, pz], [px - 0.35, 1.5, tz1 - 0.12], [px - 0.35, 1.15, tz1 - 0.12]], 0.075, { bend: 1.6 }); B.flange('castIron', [px, 0.02, pz], [0, 1, 0], 0.08, { t: 0.03 }); for (const y of [0.6, 1.0]) B.flange('castIron', [px, y, pz], [0, 1, 0], 0.08, { t: 0.028 }); B.cyl('castIron', 0.12, 0.12, 0.34, 20, px, 0.8, pz); B.cyl('castIron', 0.08, 0.11, 0.16, 18, px, 0.8, pz + 0.17, Math.PI / 2, 0, 0); B.rod('machined', [px, 0.8, pz + 0.22], [px, 0.8, pz + 0.37], 0.018); handwheel(B, px, 0.8, pz + 0.36, 0.19, 'paintRed'); }
  h.round(tx + tw + 0.3, tz1 + 0.6, 0.25);
  // Right: an isolator cabinet with its throw-over handle; a rack of finished plates.
  { const x = room.x1 - 0.5, z = -0.8; B.box('enamelGrey', 0.76, 1.84, 1.2, x, 0.98, z); B.box('slate', 0.72, 0.07, 1.16, x, 0.035, z); B.box('enamelGrey', 0.8, 0.05, 1.26, x, 1.92, z); for (const q of [-0.29, 0.29]) { B.box('enamelGrey', 0.025, 1.6, 0.55, x - 0.39, 1.0, z + q); for (let k = 0; k < 6; k++) B.box('enamelDark', 0.012, 0.02, 0.36, x - 0.405, 0.4 + k * 0.05, z + q); } dial(B, x - 0.4, 1.6, z - 0.29, 0.1, '-x', 0.4); B.box('castIron', 0.09, 0.2, 0.12, x - 0.44, 1.35, z + 0.29); B.beam('paintRed', [x - 0.48, 1.35, z + 0.29], [x - 0.52, 1.72, z + 0.29], 0.03, 0.045); B.rod('rubber', [x - 0.52, 1.7, z + 0.29], [x - 0.53, 1.84, z + 0.29], 0.022, 10); for (const q of [-0.35, 0, 0.35]) insulator(B, x, 1.945, z + q, 0.24, 0.07, { cap: 'copper', seg: 14, pitch: 0.06 }); }
  h.solid(room.x1 - 0.5, -0.8, 0.42, 0.62);
  rackAlongZ(h, room.x1 - 0.45, 1.6, 5.0, { depth: 0.6, top: 1.75, shelves: [0.5, 1.1], bay: 1.7, shelf: 'timber', load: (x, y, z) => {
    for (let i = 0; i < 11; i++) B.box((i * 3 + Math.round(y)) % 5 === 1 ? 'copperClad' : 'cathode', 0.42, 0.5, 0.014, x, y + 0.25, z - 0.66 + i * 0.13, (i % 3 - 1) * 0.03, 0, 0); for (const q of [-0.16, 0.16]) B.box('timberDark', 0.03, 0.04, 1.6, x + q, y + 0.02, z);
  } });
  return finish(h, { plateZ: -0.3, y: 3.4 });
}

/**
 * 7 THE TEST HOUSE and 8 THE BATTERY HOUSE, past AP: a glassware bench where the works' ore and liquor are titrated, and the store its cells are
 * charged and opened in. `olympiad-rooms.js` says what stands in them.
 */
function olympiadRoom(w, siteId, name, kind) {
  const h = start(w, siteId, name), M = w.M;
  furnish(kind, {
    g: h.g, own: o => w.own(o), lab: w.lab, extra: w.labMore, shadows: w.t4, solid: h.solid, round: h.round,
    room: { x0: h.room.x0, x1: h.room.x1, z0: h.room.z0, z1: h.room.z1, top: h.room.top },
    S: { wood: M.timber, stone: M.slate, steel: M.steel, dark: M.darkSteel, bright: M.machined, white: M.paint2, red: M.paintRed, yellow: M.paintYellow, green: M.enamel, blue: M.paintBlue, insul: M.canvas, sack: M.canvas, rubber: M.rubber, case: M.case, caseDark: M.caseDark, copper: M.copper, masonry: M.brick }
  });
  for (const s of [-1, 1]) h.hang(s * 3.6, 0.6, 3.6);
  return finish(h, { plateZ: -0.3, y: 3.5 });
}

export const HOST_BUILDERS = {
  'site-1': hoistHouse,
  'site-2': anodeStore,
  'site-3': bridgeChamber,
  'site-4': meterRoom,
  'site-5': batteryHall,
  'site-6': rectifierCage,
  'site-7': w => olympiadRoom(w, 'site-7', 'host-test-house', 'titrate'),
  'site-8': w => olympiadRoom(w, 'site-8', 'host-battery-house', 'battery'),
  'site-9': w => { const h = start(w, 'site-9', 'host-states-house'); statesHouse(h); return finish(h, { plateZ: -0.3, y: 3.5 }); },
  'site-10': w => { const h = start(w, 'site-10', 'host-standards-house'); standardsHouse(h); return finish(h, { plateZ: -0.3, y: 3.5 }); }
};
