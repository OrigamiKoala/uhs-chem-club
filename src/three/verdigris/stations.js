/**
 * verdigris/stations.js — The eleven hosts: what the fort keeps in each of its rooms, and the bench built into it.
 *
 * A bench on Verdigris stands in a ROOM of the drowned fort (`fort-plan.js`): the gatehouse's winch chamber, a tower's
 * chamber up a ramp from the boardwalk, the keep's hall, or a cistern down a stair below the water. The room's shell
 * (floor, walls, roof) is the fort's (`terrain.js`). The HOST is what stands in it and its bench, as ONE object: so the
 * overlap rule (which exempts a body's own parts) lets the bench be bolted to the thing it belongs to, and the bay contract
 * (`bench-bay.js`) keeps the volume the plate, the instrument, the screens and the camera need empty of it.
 *
 *   1 winch chamber   the gate sluice's winding gear: drum, spur wheel and crank, the counterweight in its guide, sheaves
 *   2 tide tower      the stilling well from the moat with its float and staff, the scale board, the recording drum
 *   3 twin cistern    the drained cell (its twin, still full, through the arcade); the drain and the Fifth's pump hose
 *   4 acid store      racks of acid carboys in wicker, a bottle shelf, a siphon stand
 *   5 salt cistern    squat pillars crusted with salt to the old water line, settling troughs, the neutraliser's sacks
 *   6 dosing hall     the dosing tank high on a steel frame, its metering run down to a receiving vat, a ladder
 *   7 water gate      the culvert trough with its two sluices (one held, one rusted through), the buffer vats
 *   8 great cistern   reserve vats of rising size with level staffs, the breach's spill of rubble in the corner
 *   9 titration cistern   great burettes on the wall over their flasks, reagents on a timber stand
 *  10 three-tank cistern  lead-lined tanks each lower than the last, a table of burettes (`lab-tables.js`)
 *  11 solids cistern      a main furred with scale, cast columns under iron girders, a table of precipitates
 *
 * THE HOST FRAME. Origin on the room's floor under the middle of the plate; +z toward the door (and the player), +x to the
 * player's right. Every builder is given its room in that frame (`h.room`: `x0, x1, z0, z1` with the walls' colliders
 * taken off, `top` the clear height at the plate, `topAt(x, z)` the underside of the roof over a point). Machinery stands to
 * the sides (|x| > 2.85), behind the plate (z < -2.05), or above 2.4 m; `verify:bench` measures all of it and
 * `verify:verdigris` measures that no host leaves its room or reaches through its roof.
 *
 * ONLY LAMPS ARE LIT. A host hangs its room's lamps (`lampMark`s the world pools); nothing here owns a PointLight.
 * NO SIGN STANDS IN THE FORT. Nothing here carries lettering.
 *
 * @returns {{ group, bench, benchLocal, colliders, movers }} `colliders` are host-local discs `{ lx, lz, r }` and boxes
 *   `{ lx, lz, hw, hd }`; the world turns them to its own frame. `movers` have `update(t)`.
 */

import * as THREE from 'three';
import { buildBayBench } from '../bench-bay.js';
import { HOST_PLAN, hostExtent, toWorld } from './host-plan.js';
import { ROOMS, CLOISTER_SPRING, JACK } from './fort-plan.js';
import { pointedArc, cloisterArc } from './terrain.js';
import { titrationTable, precipitateTable } from './lab-tables.js';
import { chamferBoxGeometry } from '../kettle/kit.js';
import { piece, vdKit } from './props.js';

/* ----------------------------------------------------------------- the bench */

/** The bench: the shared bay bench in the host's skin, dressed in the fort's patina and dark timber, its cased instrument for `kind`. */
export function buildVdBench(ctx, { kind = 'flask', plate = 'VDG-01', skin = 'deck' } = {}) {
  const M = ctx.M;
  const mesh = (geo, mat, x, y, z, rot = null) => {
    const m = new THREE.Mesh(ctx.own(geo), mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    return m;
  };
  return buildBayBench(ctx, {
    skin, plate,
    // The fort's own dress: patinated plate, dark-painted rims, dark timber trays.
    mats: { top: M.benchTop, dark: M.darkSteel, tray: M.timberDark },
    tagStyle: { fg: '#1c211c', bg: '#c6cdbf' },
    dormant(dormant, { height }) {
      const y0 = height + 0.045;
      const add = (...a) => dormant.add(mesh(...a));
      const housing = mesh(chamferBoxGeometry(1.2, 0.6, 0.46, 0.014), M.case, -0.35, height + 0.365, -0.2);
      housing.castShadow = housing.receiveShadow = ctx.t4;
      dormant.add(housing);
      // The eyepiece: a turned bezel, its dark glass set back in it, four screws.
      add(new THREE.LatheGeometry([[0.125, 0], [0.128, 0.03], [0.142, 0.038], [0.158, 0.034], [0.166, 0.02], [0.17, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 40), M.brass, -0.62, height + 0.42, 0.03, [Math.PI / 2, 0, 0]);
      add(new THREE.CircleGeometry(0.128, 32), M.glassDark, -0.62, height + 0.42, 0.04);
      const screw = (x, y) => add(new THREE.CylinderGeometry(0.008, 0.009, 0.006, 10), M.steelBright, x, y, 0.033, [Math.PI / 2, 0, 0]);
      for (let k = 0; k < 4; k++) { const a = 0.785 + k * 1.5708; screw(-0.62 + Math.cos(a) * 0.205, height + 0.42 + Math.sin(a) * 0.205); }
      // The front plate's seam, its screws, a louvred vent, a carrying handle on the lid and rubber feet.
      for (const [w2, h2, x, y] of [[1.12, 0.004, -0.35, 0.095], [1.12, 0.004, -0.35, 0.635], [0.004, 0.54, -0.91, 0.365], [0.004, 0.54, 0.21, 0.365]]) add(new THREE.BoxGeometry(w2, h2, 0.004), M.caseDark, x, height + y, 0.0305);
      for (const x of [-0.885, 0.185]) for (const y of [0.12, 0.61]) screw(x, height + y);
      for (let k = 0; k < 7; k++) add(new THREE.BoxGeometry(0.26, 0.008, 0.012), M.caseDark, -0.03, height + 0.2 + k * 0.026, 0.032, [0.5, 0, 0]);
      for (const x of [-0.5, -0.2]) add(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), M.steelBright, x, height + 0.69, -0.2);
      add(new THREE.CapsuleGeometry(0.014, 0.3, 4, 10), M.caseDark, -0.35, height + 0.715, -0.2, [0, 0, Math.PI / 2]);
      for (const x of [-0.88, 0.18]) for (const z of [-0.36, -0.04]) add(new THREE.CylinderGeometry(0.025, 0.03, 0.022, 12), M.rubber, x, height + 0.055, z);
      if (kind === 'flask') {                 // a flask of marsh water with a probe lying beside it
        add(new THREE.CylinderGeometry(0.1, 0.17, 0.22, 20), M.glass, 0.6, y0 + 0.11, 0.1);
        add(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 14), M.glass, 0.6, y0 + 0.28, 0.1);
        add(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20), M.water, 0.6, y0 + 0.07, 0.1);
        add(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), M.caseDark, 0.95, y0 + 0.012, 0.28, [0, 0, Math.PI / 2]);
      } else if (kind === 'meter') {          // a meter case with a dial and a tall graduated cylinder
        add(new THREE.BoxGeometry(0.4, 0.16, 0.28), M.caseDark, 0.5, y0 + 0.08, 0.1);
        add(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 18), M.paint2, 0.5, y0 + 0.17, 0.12, [Math.PI / 2 - 0.5, 0, 0]);
        add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 14), M.glass, 0.9, y0 + 0.18, 0.1);
      } else if (kind === 'race') {           // two wells joined by a short bar
        add(new THREE.CylinderGeometry(0.11, 0.09, 0.1, 18), M.paint2, 0.38, y0 + 0.05, 0.1);
        add(new THREE.CylinderGeometry(0.11, 0.09, 0.1, 18), M.paintBlue, 0.84, y0 + 0.05, 0.1);
        add(new THREE.BoxGeometry(0.42, 0.02, 0.05), M.brass, 0.61, y0 + 0.1, 0.1);
      } else if (kind === 'dish') {           // an evaporating dish with a crust
        add(new THREE.CylinderGeometry(0.2, 0.15, 0.08, 20), M.paint2, 0.6, y0 + 0.04, 0.1);
        add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), M.bloom, 0.6, y0 + 0.085, 0.1);
      } else if (kind === 'burette') {        // a burette on a stand over a flask
        add(new THREE.CylinderGeometry(0.02, 0.03, 0.46, 8), M.caseDark, 0.46, y0 + 0.23, 0.0);
        add(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 10), M.glass, 0.62, y0 + 0.3, 0.1);
        add(new THREE.BoxGeometry(0.2, 0.012, 0.012), M.caseDark, 0.54, y0 + 0.4, 0.08);
        add(new THREE.CylinderGeometry(0.1, 0.15, 0.2, 18), M.glass, 0.62, y0 + 0.1, 0.1);
      } else {                                // a plot board on a stand
        add(new THREE.BoxGeometry(0.7, 0.4, 0.03), M.caseDark, 0.6, y0 + 0.24, 0.04, [-0.3, 0, 0]);
        for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.16, 0.03, 0.02), M.paint2, 0.4 + k * 0.2, y0 + 0.2 + k * 0.05, 0.07, [-0.3, 0, 0]);
      }
    }
  });
}

/* --------------------------------------------------------------- start and finish */

/** A room's lamp: hung from the roof on a rod. */
const ROOM_LAMP = { intensity: 17, distance: 14 };

/** A segmental arc's height over its springing at `off` from its middle (`half` the half span). */
const seg = (rise, off, half) => {
  const R = (half * half + rise * rise) / (2 * rise);
  return rise - (R - Math.sqrt(Math.max(0, R * R - off * off)));
};

/** The underside of a room's roof over a world point, as a height over the room's floor (see `terrain.js` `roomRoof`). */
export function roofUnder(r, x, z) {
  const [minX, maxX, minZ, maxZ] = r.rect, mx = (minX + maxX) / 2, mz = (minZ + maxZ) / 2;
  const depthX = r.face.endsWith('x');
  const across = depthX ? z - mz : x - mx, half = depthX ? (maxZ - minZ) / 2 : (maxX - minX) / 2;
  switch (r.shell) {
    case 'groin': return Math.max(3.6 + seg(r.top - 3.6, z - mz, (maxZ - minZ) / 2), 3.6 + seg(r.top - 3.6, x - mx, (maxX - minX) / 2));
    case 'joists': return Math.abs(Math.abs(across) - 3.4) < 0.3 ? r.top - 0.45 : r.top;
    case 'vault': return 3.0 + seg(r.top - 3.0, across, half);
    case 'corbel': {
      const dw = Math.min(x - minX, maxX - x, z - minZ, maxZ - z), i = Math.floor(dw / 0.45);
      return i >= 6 ? r.top : 3.6 + (r.top - 3.6) / 6 * i;
    }
    case 'pillars': return Math.abs(Math.abs(x - mx) - 4.4) < 0.35 ? r.top - 0.3 : r.top;
    case 'hall': return r.top + 0.25;
    case 'pointed': return 3.0 + pointedArc(across, half, r.top - 3.0);
    case 'arches': return 3.0 + seg(r.top - 3.0, across, half);
    case 'cloister': return CLOISTER_SPRING + cloisterArc(Math.max(Math.abs(x - mx) / ((maxX - minX) / 2), Math.abs(z - mz) / ((maxZ - minZ) / 2)), r.top - CLOISTER_SPRING);
    case 'jack': return Math.abs(Math.abs(across) - JACK.girder) < 0.2 ? r.top - JACK.rise - JACK.deep : r.top - JACK.rise;
    default: return r.top;
  }
}

function start(w, siteId, name) {
  const k = vdKit(w);
  const plan = HOST_PLAN[siteId];
  const room = ROOMS.find(r => r.id === plan.room);
  const g = new THREE.Group();
  g.name = name;
  const bench = buildVdBench(w.ctx, { kind: plan.kind, plate: plan.plate, skin: plan.skin });
  g.add(bench.group);
  const [x0, x1, z0, z1] = hostExtent(plan);
  const topAt = (lx, lz) => roofUnder(room, ...toWorld(plan, lx, lz));
  const box = { x0, x1, z0, z1, top: room.top, topAt, room };
  const colliders = [{ lx: 0, lz: 0, hw: 2.4, hd: 0.65 }];
  const movers = [];
  /** Hang a lamp from the roof at (x, z), `y` over the floor. */
  const hang = (x, z, y = 3.5, opts = ROOM_LAMP) => k.pendant(g, x, y, z, Math.min(topAt(x, z), 9) - 0.05, opts);
  const solid = (lx, lz, hw, hd) => colliders.push({ lx, lz, hw, hd });
  const round = (lx, lz, r) => colliders.push({ lx, lz, r });
  return { k, M: w.M, g, bench, colliders, movers, room: box, hang, solid, round, w, plan };
}

/** The lamp over the plate, one by the door, and the host handed back. */
const finish = (h, y = 3.5) => {
  h.hang(0, -0.3, y);
  const zd = h.room.z1 - 2.2;
  h.hang(0, zd, Math.min(3.4, h.room.topAt(0, zd) - 0.6));
  return { group: h.g, bench: h.bench, benchLocal: [0, 0, 0], colliders: h.colliders, movers: h.movers, room: h.room };
};

/* ------------------------------------------------------------------------ shared pieces */

/** A handwheel on a spindle, facing along `axis` ('x' or 'z'). */
function handwheel(h, x, y, z, axis = 'z', r = 0.28) {
  const { k, g, M } = h;
  const ring = new THREE.Mesh(h.w.own(new THREE.TorusGeometry(r, 0.025, 8, 24)), M.darkSteel);
  ring.position.set(x, y, z);
  if (axis !== 'z') ring.rotation.y = Math.PI / 2;
  g.add(ring);
  for (let i = 0; i < 3; i++) {
    const sp = k.box(g, [2 * r, 0.025, 0.025], M.darkSteel, [x, y, z], null, false);
    if (axis === 'z') sp.rotation.z = i * Math.PI / 3; else { sp.rotation.y = Math.PI / 2; sp.rotation.x = i * Math.PI / 3; }
  }
}

/** A turned thing from its profile (`[radius, height]` pairs, bottom to top), `s` times its size. */
function turned(h, prof, mat, [x, y, z], { s = 1, seg = 20, parent = null } = {}) {
  const geo = h.w.own(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * s, b * s)), seg));
  // Its uvs in metres: round it by its widest, up it by its profile.
  const uv = geo.attributes.uv, wide = Math.max(...prof.map(q => q[0])) * s * 2 * Math.PI, tall = prof.reduce((l, q, i) => l + (i ? Math.hypot(q[0] - prof[i - 1][0], q[1] - prof[i - 1][1]) : 0), 0) * s;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wide, uv.getY(i) * tall);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = h.w.t4;
  (parent || h.g).add(m);
  return m;
}
/** A scanned prop on the host's floor. */
const put = (h, name, x, y, z, ry = 0, s = 1, o = {}) => piece(h.w, h.g, name, x, y, z, ry, s, o);

/** A coopered shell: staves side by side round (x, z) from `y` up, iron hoops driven over them. */
function staves(h, x, y, z, r, ht, { hoops = 3, mat = h.M.staves, seed = 1 } = {}) {
  const { k, g, M } = h, n = Math.max(14, Math.round(2 * Math.PI * r / 0.125)), wd = 2 * Math.PI * r / n;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2, proud = (((i * 7 + seed * 3) % 5) - 2) * 0.0016;
    k.box(g, [wd * 0.985, ht - ((i * 5 + seed) % 4) * 0.004, 0.05], mat, [x + Math.sin(a) * (r - 0.025 + proud), y + ht / 2, z + Math.cos(a) * (r - 0.025 + proud)], [0, a, 0]);
  }
  for (let i = 0; i < hoops; i++) {
    const hy = y + ht * (0.1 + 0.82 * i / Math.max(1, hoops - 1));
    k.tube(g, [r + 0.016, 0.055, 48], M.darkSteel, [x, hy, z]);
    // Where the hoop is riveted to itself.
    const a = 0.5 + i * 0.2 + seed;
    k.box(g, [0.13, 0.05, 0.008], M.darkSteel, [x + Math.sin(a) * (r + 0.02), hy, z + Math.cos(a) * (r + 0.02)], [0, a, 0], false);
  }
}

/** What has been scraped or tipped into a heap: `r` across its foot, `ht` high, its slopes broken and its foot scattered. */
function heap(h, x, z, r, ht, mat, seed = 1) {
  const rings = 14, seg = 34, pos = [0, ht, 0], uv = [0, 0], idx = [];
  const nz = (a, b) => { const q = Math.sin(a * 12.99 + b * 78.2 + seed * 3.7) * 43758.5; return q - Math.floor(q) - 0.5; };
  for (let i = 1; i <= rings; i++) for (let j = 0; j < seg; j++) {
    const a = j / seg * Math.PI * 2, f = i / rings, edge = r * (1 + 0.13 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 7 + seed * 2)), rr = edge * f;
    const y = i === rings ? 0 : Math.max(0.004, ht * (1 - f) ** 1.12 * (1 + 0.10 * Math.sin(a * 4 + f * 9)) + nz(i, j) * 0.035 * (1 - f * 0.4));
    pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); uv.push(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const at = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * seg + (j % seg));
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { if (i) idx.push(at(i, j), at(i, j + 1), at(i + 1, j)); idx.push(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(h.w.own(geo), mat);
  m.position.set(x, 0, z); m.castShadow = m.receiveShadow = h.w.t4;
  h.g.add(m);
  return m;
}

/** A blown demijohn's body and neck, and the wicker basket it sits in. */
const DEMIJOHN = [[0, 0.03], [0.19, 0.035], [0.235, 0.10], [0.245, 0.24], [0.235, 0.36], [0.20, 0.45], [0.13, 0.52], [0.062, 0.56], [0.048, 0.60], [0.046, 0.69], [0.058, 0.70], [0.058, 0.725], [0.04, 0.73]];
const BASKET = [[0, 0], [0.24, 0], [0.262, 0.03], [0.272, 0.16], [0.272, 0.30], [0.266, 0.36], [0.282, 0.375], [0.284, 0.40], [0.262, 0.405], [0.25, 0.36]];
const BOTTLES = [
  [[0, 0], [0.06, 0.002], [0.066, 0.012], [0.066, 0.15], [0.056, 0.18], [0.024, 0.20], [0.021, 0.235], [0.03, 0.24], [0.03, 0.25], [0.018, 0.252], [0.02, 0.27], [0.026, 0.285], [0.014, 0.298], [0, 0.30]],
  [[0, 0], [0.05, 0.002], [0.054, 0.01], [0.054, 0.10], [0.044, 0.125], [0.026, 0.135], [0.026, 0.16], [0.034, 0.163], [0.034, 0.18], [0, 0.183]],
  [[0, 0], [0.068, 0.002], [0.074, 0.014], [0.07, 0.07], [0.05, 0.13], [0.026, 0.18], [0.022, 0.24], [0.03, 0.245], [0.03, 0.255], [0.016, 0.257], [0.018, 0.275], [0, 0.28]]
];

/** A drum standing on its end, with its two rolling hoops. */
const drum = (h, x, z, mat, y = 0) => {
  h.k.cyl(h.g, [0.29, 0.29, 0.88, 16], mat, [x, y + 0.44, z]);
  for (const dy of [0.28, 0.6]) h.k.cyl(h.g, [0.3, 0.3, 0.03, 16], h.M.darkSteel, [x, y + dy, z], null, false);
};

/** A timber rack along z against a side wall at `x`: uprights, shelves, and `load(x, y, z, bay)` on each bay of each shelf. */
function rackAlongZ(h, x, z0, z1, { depth = 0.7, top = 2.4, shelves = [0.3, 1.25, 2.2], bay = 1.6, load = null } = {}) {
  const { k, g, M } = h;
  const n = Math.max(1, Math.round((z1 - z0) / bay));
  const step = (z1 - z0) / n;
  for (let i = 0; i <= n; i++) for (const dx of [-depth / 2 + 0.04, depth / 2 - 0.04]) k.box(g, [0.07, top, 0.07], M.timberDark, [x + dx, top / 2, z0 + i * step]);
  for (const y of shelves) {
    k.box(g, [depth, 0.05, z1 - z0], M.timber, [x, y, (z0 + z1) / 2]);
    if (load) for (let i = 0; i < n; i++) load(x, y + 0.025, z0 + (i + 0.5) * step, step);
  }
  h.solid(x, (z0 + z1) / 2, depth / 2, (z1 - z0) / 2);
}

/** A vat on a low plinth, `r` its radius and `ht` its height, water to `fill` of it, a level staff up its side. */
function vat(h, x, z, r, ht, fill = 0.7, staff = true) {
  const { k, g, M } = h;
  k.cyl(g, [r + 0.12, r + 0.12, 0.2, 20], M.stone, [x, 0.1, z]);
  staves(h, x, 0.2, z, r, ht, { hoops: ht > 1.2 ? 4 : 3, seed: Math.round(r * 40) });
  k.cyl(g, [r - 0.045, r - 0.045, 0.02, 30], M.water, [x, 0.2 + ht * fill, z], null, false);
  if (staff) {
    k.box(g, [0.1, ht + 0.5, 0.03], M.paint2, [x, 0.2 + (ht + 0.5) / 2, z + r + 0.08]);
    for (let i = 1; i < 10; i++) k.box(g, [0.06, 0.012, 0.012], M.caseDark, [x - 0.02, 0.2 + (ht + 0.4) * i / 10, z + r + 0.1], null, false);
  }
  h.round(x, z, r + 0.15);
}

/* ------------------------------------------------------------------------ the hosts */

/**
 * 1 THE WINCH CHAMBER of the flooded gatehouse. The gate's sluice hands water from the moat to the ward: its winding gear
 * stands here. A drum on a cast-iron frame with a spur wheel and a crank to the right; the counterweight in its timber
 * guide to the left; the chain running from the drum up over two sheaves on a beam high across the back and down through a
 * slot in the floor by the left wall to the gate.
 */
function winchChamber(w) {
  const h = start(w, 'site-1', 'host-winch-chamber');
  const { k, g, M, room } = h;
  // The crab winch on the right: two cheeks, the drum across them, the spur wheel and its pinion, a crank each side.
  const wx = 4.4, wz = 2.0;
  for (const dz of [-0.75, 0.75]) {
    k.box(g, [1.6, 0.16, 0.16], M.castIron, [wx, 0.08, wz + dz]);
    k.strut(g, [wx - 0.75, 0.1, wz + dz], [wx, 1.55, wz + dz], 0.07, M.castIron, 6);
    k.strut(g, [wx + 0.75, 0.1, wz + dz], [wx, 1.55, wz + dz], 0.07, M.castIron, 6);
  }
  k.cyl(g, [0.32, 0.32, 1.3, 18], M.darkSteel, [wx, 1.2, wz], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 7; i++) k.cyl(g, [0.335, 0.335, 0.07, 18], M.steel, [wx, 1.2, wz - 0.48 + i * 0.16], [Math.PI / 2, 0, 0], false);
  k.cyl(g, [0.72, 0.72, 0.08, 28], M.castIron, [wx, 1.2, wz + 0.9], [Math.PI / 2, 0, 0]);
  k.cyl(g, [0.2, 0.2, 0.1, 12], M.castIron, [wx + 0.5, 0.7, wz + 0.9], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    k.box(g, [0.06, 0.5, 0.06], M.darkSteel, [wx + 0.5, 0.55, wz + s * 1.0]);
    k.box(g, [0.06, 0.06, 0.3], M.timber, [wx + 0.5, 0.32, wz + s * 1.15]);
  }
  // The pawl and its ratchet on the drum's far end.
  k.cyl(g, [0.42, 0.42, 0.06, 20], M.darkSteel, [wx, 1.2, wz - 0.9], [Math.PI / 2, 0, 0]);
  k.box(g, [0.08, 0.5, 0.06], M.steel, [wx - 0.3, 1.55, wz - 0.92], [0, 0, -0.5]);
  h.solid(wx, wz, 0.9, 1.25);
  // The beam high across the back on its two corbels, the two sheaves on it; the chain from the drum to the floor slot.
  const by = 3.3;
  k.box(g, [room.x1 - room.x0, 0.36, 0.3], M.timberDark, [(room.x0 + room.x1) / 2, by, -2.35]);
  for (const x of [room.x0 + 0.25, room.x1 - 0.25]) k.box(g, [0.5, 0.4, 0.4], M.coping, [x, by - 0.38, -2.4]);
  for (const x of [-4.4, 4.4]) {
    k.cyl(g, [0.3, 0.3, 0.1, 18], M.castIron, [x, by - 0.5, -2.35], [Math.PI / 2, 0, 0]);
    k.box(g, [0.08, 0.42, 0.26], M.darkSteel, [x, by - 0.3, -2.35]);
  }
  const chain = [[wx, 1.52, wz], [4.4, by - 0.2, -2.15], [-4.4, by - 0.2, -2.15], [-4.4, 0.05, -2.15]];
  k.pipe(g, chain, 0.035, M.darkSteel);
  // The slot the chain drops through, framed in iron, at the foot of the back wall on the left.
  k.box(g, [0.7, 0.04, 0.44], M.castIron, [-4.4, 0.02, -2.3], null, false);
  // The counterweight on the left, in a timber guide against the side wall: four cast weights on a rod, half way up.
  const cx = -5.0, cz = 2.6;
  for (const dz of [-0.45, 0.45]) k.box(g, [0.16, 3.4, 0.16], M.timberDark, [cx, 1.7, cz + dz]);
  k.box(g, [0.5, 0.14, 1.1], M.timberDark, [cx, 3.35, cz]);
  for (let i = 0; i < 4; i++) k.box(g, [0.42, 0.18, 0.72], M.castIron, [cx, 1.3 + i * 0.2, cz]);
  k.cyl(g, [0.03, 0.03, 2.2, 8], M.steel, [cx, 2.3, cz]);
  h.solid(cx, cz, 0.3, 0.6);
  // A coil of spare chain and a grease drum by the door on the left.
  put(h, 'barrel', -4.9, 0, 7.0, 0.6, 0.9);
  put(h, 'bucket', -4.25, 0, 7.25, 2.0);
  h.round(-4.9, 7.0, 0.35);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(w.own(new THREE.TorusGeometry(0.33 - i * 0.03, 0.034, 8, 30)), M.rope); t.rotation.set(Math.PI / 2 + 0.05 * (i % 2 ? 1 : -1), 0, i); t.position.set(-4.6 + (i % 2) * 0.03, 0.036 + i * 0.062, 5.6); t.castShadow = t.receiveShadow = w.t4; g.add(t); }
  put(h, 'crate', room.x1 - 0.62, 0, 6.6, Math.PI / 2 + 0.06);
  put(h, 'crate', room.x1 - 0.60, 0.348, 6.5, Math.PI / 2 - 0.1);
  h.solid(room.x1 - 0.6, 6.6, 0.3, 0.5);
  return finish(h, 3.6);
}

/**
 * 2 THE TIDE CHAMBER of the corner tower. The scale is read here: a stilling well rising from the moat through the floor in
 * the back left corner, its float and graduated staff; the scale board of marks closing up toward the top on the back
 * wall; a recording drum on its cabinet to the right; a shelf of logbooks.
 */
function tideTower(w) {
  const h = start(w, 'site-2', 'host-tide-tower');
  const { k, g, M, room } = h;
  // The stilling well: a cast-iron pipe 1.1 m across from the floor to the ceiling's girder, a float wire over a pulley.
  const sx = room.x0 + 1.0, sz = -1.3;
  k.cyl(g, [0.55, 0.6, 3.9, 20], M.castIron, [sx, 1.95, sz]);
  for (const y of [0.4, 1.6, 2.8, 3.8]) k.cyl(g, [0.63, 0.63, 0.08, 20], M.darkSteel, [sx, y, sz], null, false);
  k.cyl(g, [0.6, 0.6, 0.05, 20], M.darkSteel, [sx, 3.93, sz], null, false);
  k.cyl(g, [0.18, 0.18, 0.06, 14], M.brass, [sx + 0.4, 4.05, sz], [Math.PI / 2, 0, 0]);
  k.box(g, [0.012, 2.2, 0.012], M.steel, [sx + 0.58, 2.95, sz], null, false);
  k.box(g, [0.3, 0.22, 0.12], M.brass, [sx + 0.58, 1.8, sz], null, false);
  h.round(sx, sz, 0.7);
  // The graduated staff beside it: a white board 4 m high with a mark every 0.1 m, longer every metre.
  k.box(g, [0.18, 3.9, 0.04], M.paint2, [sx + 1.05, 2.15, room.z0 + 0.04]);
  for (let i = 1; i < 38; i++) k.box(g, [i % 10 ? 0.07 : 0.16, 0.014, 0.012], M.caseDark, [sx + 1.0 - (i % 10 ? 0.03 : 0), 0.25 + i * 0.1, room.z0 + 0.07], null, false);
  // THE SCALE BOARD across the back wall behind the plate: a dark board, its marks closing up as they rise (a scale of tens).
  const bx0 = -2.6, bx1 = 3.4, by0 = 1.25, by1 = 3.65;
  k.box(g, [bx1 - bx0, by1 - by0, 0.05], M.board, [(bx0 + bx1) / 2, (by0 + by1) / 2, room.z0 + 0.03]);
  for (let d = 0; d < 3; d++) for (let m = 1; m < 10; m++) {
    const y = by0 + 0.12 + (d + Math.log10(m)) * (by1 - by0 - 0.24) / 3;
    k.box(g, [m === 1 ? 1.6 : 0.6, 0.016, 0.01], M.paint2, [(bx0 + bx1) / 2 - (m === 1 ? 0 : 0.5), y, room.z0 + 0.06], null, false);
  }
  // The recording drum on its cabinet to the right: a clock drum under a glass hood, its pen arm.
  const rx = room.x1 - 0.9, rz = 1.2;
  k.box(g, [1.0, 1.0, 1.4], M.timberDark, [rx, 0.5, rz]);
  k.cyl(g, [0.22, 0.22, 0.8, 18], M.paint2, [rx, 1.25, rz], [Math.PI / 2, 0, 0]);
  k.box(g, [0.7, 0.55, 1.1], M.glass, [rx, 1.28, rz]);
  k.box(g, [0.5, 0.02, 0.02], M.brass, [rx - 0.1, 1.42, rz], null, false);
  h.solid(rx, rz, 0.5, 0.7);
  // Logbooks on a shelf against the right wall nearer the door, and a stool.
  rackAlongZ(h, room.x1 - 0.4, 4.4, 7.6, { depth: 0.5, top: 2.2, shelves: [0.5, 1.2, 1.9], load: (x, y, z, b) => {
    for (let i = 0; i < 6; i++) k.box(g, [0.3, 0.32, 0.07], i % 2 ? M.paintRed : M.board, [x, y + 0.16, z - b / 2 + 0.25 + i * 0.12], null, false);
  } });
  put(h, 'stool', rx - 1.1, 0, rz + 1.2, 0.4);
  put(h, 'lantern', rx + 0.2, 1.0, rz - 0.5, 0.7);
  h.round(rx - 1.1, rz + 1.2, 0.28);
  // A tide table's hooks along the left wall: a row of brass tallies hung on pegs (bare brass, no lettering).
  for (let i = 0; i < 8; i++) {
    k.box(g, [0.04, 0.04, 0.12], M.timberDark, [room.x0 + 0.06, 1.85, 2.0 + i * 0.5], null, false);
    k.box(g, [0.02, 0.16, 0.1], M.brass, [room.x0 + 0.1, 1.7, 2.0 + i * 0.5], null, false);
  }
  return finish(h, 3.5);
}

/**
 * 3 THE TWIN CISTERN. Two equal cells: this one drained, its twin through the arcade on the right still full. The drain's
 * grating and valve in the floor behind the plate; the Fifth's pump hose run from the drain along the left wall to the
 * stair; two dipping ladles on a beam and the sample jars on a rack against the left wall; the old water line stains the
 * walls.
 */
function twinCistern(w) {
  const h = start(w, 'site-3', 'host-twin-cistern');
  const { k, g, M, room } = h;
  // The drain behind the plate: a grating, a valve column with its wheel.
  k.box(g, [1.0, 0.03, 0.5], M.castIron, [-1.2, 0.015, -2.35], null, false);
  k.cyl(g, [0.1, 0.12, 0.9, 12], M.castIron, [1.4, 0.45, -2.4]);
  handwheel(h, 1.4, 0.95, -2.4, 'x', 0.22);
  // The Fifth's pump hose: from the drain round the left of the plate and along the left wall toward the stair.
  const hx = room.x0 + 0.35;
  k.pipe(g, [[-1.2, 0.09, -2.3], [hx, 0.09, -2.3], [hx, 0.09, room.z1 - 0.5]], 0.085, M.rubber);
  // Sample jars on a rack along the left wall, two dippers on pegs.
  rackAlongZ(h, room.x0 + 0.45, 0.4, 4.2, { depth: 0.55, top: 1.8, shelves: [0.35, 1.0, 1.65], bay: 1.3, load: (x, y, z, b) => {
    for (let i = 0; i < 3; i++) turned(h, BOTTLES[(i + Math.round(y * 3)) % 3], M.glassCarboy, [x, y, z - b / 3 + i * b / 3], { seg: 14, s: 1.05 });
  } });
  for (const dz of [5.2, 5.9]) {
    k.box(g, [0.08, 0.08, 0.2], M.timberDark, [room.x0 + 0.06, 2.0, dz], null, false);
    k.cyl(g, [0.02, 0.02, 1.4, 6], M.timber, [room.x0 + 0.13, 1.35, dz], null, false);
    k.cyl(g, [0.12, 0.08, 0.12, 12], M.copperClad, [room.x0 + 0.13, 0.62, dz], null, false);
  }
  h.solid(room.x0 + 0.2, 5.55, 0.2, 0.45);
  // By the arcade on the right: the measuring rod the twin's level is read with, on two hooks under the arches' sill.
  k.box(g, [0.06, 0.06, 3.4], M.timber, [room.x1 - 0.1, 1.0, 2.2]);
  for (const z of [0.8, 3.6]) k.box(g, [0.18, 0.06, 0.06], M.darkSteel, [room.x1 - 0.06, 0.94, z], null, false);
  // A tally board of the two cells' readings on the back wall, left of the plate (dark board, chalk strokes, no words).
  k.box(g, [1.8, 1.1, 0.04], M.board, [-4.6, 1.9, room.z0 + 0.02]);
  for (let i = 0; i < 5; i++) k.box(g, [0.02, 0.22, 0.01], M.paint2, [-5.2 + i * 0.12, 2.1, room.z0 + 0.05], null, false);
  for (let i = 0; i < 5; i++) k.box(g, [0.02, 0.22, 0.01], M.paint2, [-4.4 + i * 0.12, 1.7, room.z0 + 0.05], null, false);
  // What was carried down to bail it with.
  put(h, 'bucket', room.x0 + 0.5, 0, 6.6, 1.1);
  put(h, 'tub', room.x0 + 0.62, 0, 7.4, 0.3);
  h.round(room.x0 + 0.55, 7.1, 0.5);
  return finish(h, 3.5);
}

/**
 * 4 THE ACID STORE of the south-west tower: the Fifth's reagents, compared by what they are made of. Racks of glass carboys
 * in wicker along both walls, a long shelf of stoppered bottles behind the plate, a siphon stand and a carboy tilter.
 */
function acidStore(w) {
  const h = start(w, 'site-4', 'host-acid-store');
  const { k, g, M, room } = h;
  const carboy = (x, y, z, s = 1) => {
    turned(h, BASKET, M.wicker, [x, y, z], { s: s * 0.95 });
    turned(h, DEMIJOHN, M.glassCarboy, [x, y, z], { s: s * 0.95 });
    k.cyl(g, [0.036 * s, 0.03 * s, 0.05 * s, 10], M.cork, [x, y + 0.71 * s, z], null, false);
  };
  // Two racks of carboys, one each side, two tiers each; the carboys on each rack ordered by size.
  for (const sx of [-1, 1]) {
    const x = sx * (room.x1 - 0.5);
    rackAlongZ(h, x, -2.0, 6.0, { depth: 0.75, top: 1.9, shelves: [0.15, 1.05], bay: 2.0, load: (rx, y, z, b) => {
      for (let i = 0; i < 2; i++) carboy(rx, y, z - b / 4 + i * b / 2, 0.85 + (z + 2) * 0.03);
    } });
  }
  // The bottle shelf behind the plate, along the back wall, above and below the plate's reach.
  for (const y of [1.25, 1.85, 2.45]) k.box(g, [5.6, 0.04, 0.32], M.timber, [0, y, room.z0 + 0.2]);
  for (const x of [-2.75, 2.75]) k.box(g, [0.05, 1.6, 0.32], M.timberDark, [x, 1.9, room.z0 + 0.2]);
  h.solid(0, room.z0 + 0.2, 2.8, 0.2);
  for (const y of [1.25, 1.85, 2.45]) for (let i = 0; i < 16; i++) {
    const n = i * 7 + Math.round(y * 5), x = -2.5 + i * 0.33 + ((n % 5) - 2) * 0.012;
    if (n % 9 === 4) continue;
    turned(h, BOTTLES[n % 3], n % 4 === 1 ? M.glassAmber : n % 4 === 3 ? M.glass : M.glassCarboy, [x, y + 0.02, room.z0 + 0.2 + ((n % 3) - 1) * 0.02], { seg: 14, s: 0.9 + (n % 4) * 0.07 });
  }
  // The siphon stand and a carboy tilter near the door on the right.
  const tx = room.x1 - 1.9, tz = 7.0;
  k.box(g, [0.9, 0.08, 0.9], M.castIron, [tx, 0.04, tz]);
  for (const dx of [-0.4, 0.4]) k.box(g, [0.06, 1.0, 0.06], M.castIron, [tx + dx, 0.5, tz]);
  k.cyl(g, [0.04, 0.04, 0.86, 8], M.steel, [tx, 0.95, tz], [0, 0, Math.PI / 2]);
  const tilted = new THREE.Group();
  tilted.position.set(tx, 0.95, tz);
  tilted.rotation.z = -0.35;
  g.add(tilted);
  turned(h, BASKET, M.wicker, [0, -0.3, 0], { parent: tilted });
  turned(h, DEMIJOHN, M.glassCarboy, [0, -0.3, 0], { parent: tilted });
  h.solid(tx, tz, 0.5, 0.5);
  k.pipe(g, [[tx - 0.6, 1.3, tz], [tx - 1.0, 1.1, tz], [tx - 1.0, 0.3, tz]], 0.02, M.rubber);
  put(h, 'jug', tx - 1.0, 0, tz, 0.8, 1.1);
  put(h, 'crate', room.x0 + 0.7, 0, 7.6, 0.1);
  h.solid(room.x0 + 0.7, 7.6, 0.45, 0.24);
  h.round(tx - 1.0, tz, 0.22);
  return finish(h, 3.6);
}

/**
 * 5 THE SALT CISTERN. What was left after neutralising: squat pillars carrying the flat roof, white with salt to the old
 * water line; two settling troughs against the back wall with their crust; the neutraliser's sacks stacked by the door; a
 * salt rake and a heap scraped into the corner.
 */
function saltCistern(w) {
  const h = start(w, 'site-5', 'host-salt-cistern');
  const { k, g, M, room } = h;
  // The pillars, in two rows either side of the lane: stone shafts, a salt sleeve to the water line, a capital.
  for (const x of [-4.4, 4.4]) for (const z of [-1.4, 1.9, 5.2, 8.0]) {
    if (z > room.z1 - 0.5) continue;
    k.slab(g, [0.68, room.top - 0.3, 0.68], M.stoneSalt, [x, (room.top - 0.3) / 2, z], { tile: 1.2 });
    k.box(g, [0.86, 0.16, 0.86], M.stoneSalt, [x, 0.08, z]);
    k.box(g, [0.9, 0.25, 0.9], M.coping, [x, room.top - 0.42, z]);
    h.solid(x, z, 0.4, 0.4);
  }
  // Two settling troughs across the back wall, crusted white inside.
  for (const sx of [-1, 1]) {
    const cx = sx * 1.5;
    k.slab(g, [2.6, 0.75, 0.6], M.stone, [cx, 0.375, room.z0 + 0.3], { tile: 1.2 });
    k.box(g, [2.4, 0.04, 0.42], M.salt, [cx, 0.72, room.z0 + 0.3]);
  }
  // The neutraliser's sacks on a pallet by the door on the left, a lime bin and its scoop.
  const px = room.x0 + 1.0, pz = room.z1 - 1.6;
  k.box(g, [1.4, 0.12, 1.2], M.timber, [px, 0.06, pz]);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) put(h, 'sack', px + (r % 2 ? 0 : -0.27 + i * 0.52), 0.12 + r * 0.155, pz + (r % 2 ? -0.24 + i * 0.46 : 0), (r % 2 ? Math.PI / 2 : 0) + (i ? 0.08 : -0.05) + (r === 2 ? Math.PI : 0), 1);
  put(h, 'bucket', px + 0.05, 0, pz - 0.95, 1.4);
  h.round(px + 0.05, pz - 0.95, 0.2);
  h.solid(px, pz, 0.7, 0.6);
  // The salt heap scraped into the right back corner, and the rake leaning against the wall over it.
  const hx = room.x1 - 0.9, hz = room.z0 + 1.0;
  heap(h, hx, hz, 0.8, 0.62, M.salt, 2);
  heap(h, hx - 0.55, hz + 0.75, 0.3, 0.16, M.salt, 5);
  h.round(hx, hz, 0.9);
  k.strut(g, [hx + 0.3, 0.02, hz + 1.1], [room.x1 - 0.05, 2.0, hz + 0.6], 0.025, M.timber, 6);
  k.box(g, [0.06, 0.08, 0.6], M.darkSteel, [hx + 0.3, 0.06, hz + 1.1]);
  return finish(h, 3.4);
}

/**
 * 6 THE KEEP'S HALL, where the dosing is done. The dosing tank stands high over the back on a steel frame; its metering run
 * comes down the right in a glass sight tube with a valve at each end into the receiving vat beside the plate; a ladder
 * goes up the frame on the left to the tank's walkway; indicator bottles on a side table.
 */
function dosingHall(w) {
  const h = start(w, 'site-6', 'host-dosing-hall');
  const { k, g, M, room } = h;
  // The frame: four stanchions, two at the back wall and two forward at the sides, carrying a deck at 3.6 m that reaches
  // forward over the back of the plate (above 2.4 m, clear of the bay).
  const fy = 3.6, fz0 = room.z0 + 0.3, fz1 = -2.15, dz0 = room.z0 + 0.1, dz1 = -0.5, tz = -1.5;
  for (const x of [-4.6, 4.6]) for (const z of [fz0, fz1]) k.stanchion(g, x, z, 0, fy, { d: 0.25, b: 0.22 });
  for (const z of [fz0, fz1]) k.beam(g, [-4.6, fy - 0.2, z], [4.6, fy - 0.2, z], { d: 0.36, f: 0.22 });
  for (const x of [-4.6, -1.6, 1.6, 4.6]) k.beam(g, [x, fy - 0.2, dz0], [x, fy - 0.2, dz1], { d: 0.36, f: 0.22 });
  k.box(g, [9.6, 0.06, dz1 - dz0], M.steel, [0, fy + 0.03, (dz0 + dz1) / 2]);
  for (const x of [-4.6, 4.6]) { h.solid(x, (fz0 + fz1) / 2, 0.2, (fz1 - fz0) / 2 + 0.15); }
  // The dosing tank on the deck: a horizontal cylinder with dished ends on two saddles, a filler, its sight glass.
  k.cyl(g, [0.85, 0.85, 5.6, 22], M.copperClad, [0, fy + 0.95, tz], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) {
    const end = new THREE.Mesh(w.own(new THREE.SphereGeometry(0.85, 18, 10, 0, Math.PI)), M.copperClad);
    end.position.set(s * 2.8, fy + 0.95, tz);
    end.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(end);
  }
  for (const x of [-1.6, 1.6]) k.box(g, [0.25, 0.4, 1.2], M.darkSteel, [x, fy + 0.26, tz]);
  k.cyl(g, [0.12, 0.12, 0.5, 12], M.castIron, [-1.0, fy + 1.95, tz]);
  // The tank's straps, riveted, and its seams.
  for (const x of [-2.6, -1.6, 0, 1.6, 2.6]) {
    const strap = new THREE.Mesh(w.own(new THREE.CylinderGeometry(0.862, 0.862, 0.09, 40, 1, true)), M.darkSteel);
    strap.position.set(x, fy + 0.95, tz); strap.rotation.z = Math.PI / 2; strap.castShadow = strap.receiveShadow = w.t4; g.add(strap);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; k.cyl(g, [0.012, 0.014, 0.014, 6], M.steel, [x, fy + 0.95 + Math.cos(a) * 0.868, tz + Math.sin(a) * 0.868], [a, 0, 0], false); }
  }
  // A guard rail along the deck's front edge.
  k.box(g, [9.4, 0.05, 0.05], M.darkSteel, [0, fy + 1.0, dz1 - 0.05]);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) k.box(g, [0.05, 1.0, 0.05], M.darkSteel, [x, fy + 0.5, dz1 - 0.05], null, false);
  // The metering run: from the tank's end down the right in a glass sight tube with a valve top and bottom, to the vat.
  const mx = 3.9;
  k.pipe(g, [[2.8, fy + 0.5, tz], [mx, fy + 0.5, fz1 + 0.6], [mx, 2.5, fz1 + 0.6]], 0.05, M.copper);
  k.cyl(g, [0.05, 0.05, 1.2, 12], M.glass, [mx, 1.85, fz1 + 0.6]);
  for (const y of [2.5, 1.2]) { k.cyl(g, [0.08, 0.08, 0.14, 10], M.brass, [mx, y, fz1 + 0.6]); handwheel(h, mx + 0.16, y, fz1 + 0.6, 'x', 0.12); }
  k.pipe(g, [[mx, 1.2, fz1 + 0.6], [mx, 0.95, fz1 + 1.4]], 0.04, M.copper);
  vat(h, mx + 0.4, fz1 + 2.1, 0.6, 0.85, 0.6, false);
  // The ladder up the left stanchion to the deck.
  const lx = -4.6 + 0.45, lz = fz1 + 0.25;
  for (const dx of [-0.22, 0.22]) k.box(g, [0.05, fy, 0.05], M.darkSteel, [lx + dx, fy / 2, lz]);
  for (let i = 1; i < 12; i++) k.box(g, [0.44, 0.03, 0.03], M.darkSteel, [lx, i * 0.3, lz], null, false);
  // Indicator bottles on a side table along the left wall nearer the door.
  const tx = room.x0 + 0.5;
  k.box(g, [0.8, 0.06, 2.4], M.timber, [tx, 0.9, 4.0]);
  for (const z of [3.0, 5.0]) for (const dx of [-0.3, 0.3]) k.box(g, [0.06, 0.9, 0.06], M.timberDark, [tx + dx, 0.45, z]);
  const dyes = [M.paintRed, M.paintYellow, M.paintBlue, M.paint2];
  for (let i = 0; i < 8; i++) turned(h, BOTTLES[(i * 2) % 3], i % 3 === 2 ? M.glassAmber : dyes[i % 4] === M.paint2 ? M.glass : dyes[i % 4], [tx, 0.93, 3.1 + i * 0.26], { seg: 14, s: 0.95 });
  put(h, 'pot', tx + 0.02, 0, 4.0, 0.5);
  h.solid(tx, 4.0, 0.4, 1.2);
  put(h, 'cask', room.x0 + 0.55, 0, 7.6, 0.4);
  h.round(room.x0 + 0.55, 7.6, 0.4);
  // The hall is tall: three lamps, one over the plate, one by the door, one hung from the tank deck over the vat.
  k.pendant(g, mx + 0.4, 2.7, fz1 + 2.1, fy - 0.05, ROOM_LAMP);
  return finish(h, 3.6);
}

/**
 * 7 THE WATER GATE's chamber. The fort's water gate lets the swamp in through the north wall: its culvert runs along the
 * left wall as a stone trough with two sluice gates in it, the near one holding the water back, the far one rusted
 * through and leaking; on the right, the two vats the Fifth never mixed, acid and its salt, piped to a mixing box.
 */
function waterGate(w) {
  const h = start(w, 'site-7', 'host-water-gate');
  const { k, g, M, room } = h;
  // The culvert trough along the left wall: stone sides, water in it, from the back wall to near the door.
  const cx0 = room.x0, cx1 = room.x0 + 1.5, cz0 = room.z0, cz1 = 6.4, ty = 0.9;
  k.slab(g, [cx1 - cx0, ty, 0.25], M.stone, [(cx0 + cx1) / 2, ty / 2, cz1 - 0.125], { tile: 1.2 });
  k.slab(g, [0.25, ty, cz1 - cz0], M.stone, [cx1 - 0.125, ty / 2, (cz0 + cz1) / 2], { tile: 1.2 });
  k.box(g, [cx1 - cx0 - 0.25, 0.1, cz1 - cz0 - 0.25], M.stone, [(cx0 + cx1 - 0.25) / 2, 0.05, (cz0 + cz1 - 0.25) / 2]);
  h.solid((cx0 + cx1) / 2, (cz0 + cz1) / 2, (cx1 - cx0) / 2, (cz1 - cz0) / 2);
  // The water stands high behind the sound gate (back) and low past the leaking one.
  const gz1 = 0.6, gz2 = 3.6;
  k.box(g, [cx1 - cx0 - 0.3, 0.02, gz1 - cz0], M.water, [(cx0 + cx1 - 0.25) / 2, 0.78, (cz0 + gz1) / 2], null, false);
  k.box(g, [cx1 - cx0 - 0.3, 0.02, gz2 - gz1 - 0.2], M.water, [(cx0 + cx1 - 0.25) / 2, 0.5, (gz1 + gz2) / 2], null, false);
  k.box(g, [cx1 - cx0 - 0.3, 0.02, cz1 - gz2 - 0.4], M.water, [(cx0 + cx1 - 0.25) / 2, 0.22, (gz2 + cz1) / 2 - 0.1], null, false);
  for (const [gz, sound] of [[gz1, true], [gz2, false]]) {
    const gx = (cx0 + cx1 - 0.25) / 2;
    for (const dx of [-0.6, 0.55]) k.box(g, [0.14, 2.6, 0.18], M.castIron, [gx + dx, 1.3, gz]);
    k.box(g, [1.4, 0.2, 0.26], M.castIron, [gx, 2.6, gz]);
    // The plate: whole on the sound gate; on the leaking gate eaten through low down (two plates either side of the hole).
    if (sound) k.box(g, [1.05, 0.9, 0.06], M.patinaDark, [gx, 0.55, gz]);
    else { k.box(g, [1.05, 0.45, 0.06], M.rusted, [gx, 0.8, gz]); k.box(g, [0.3, 0.3, 0.06], M.rusted, [gx - 0.38, 0.25, gz]); }
    k.box(g, [0.06, 1.5, 0.06], M.steel, [gx, 1.8, gz + 0.1]);
    handwheel(h, gx, 2.85, gz + 0.12, 'z', 0.26);
  }
  // The grille in the back wall where the culvert comes in from the swamp: iron bars over a dark opening.
  k.box(g, [cx1 - cx0 - 0.3, 1.2, 0.04], M.slit, [(cx0 + cx1 - 0.25) / 2, 1.1, room.z0 + 0.03], null, false);
  for (let i = 0; i < 6; i++) k.box(g, [0.04, 1.3, 0.04], M.castIron, [cx0 + 0.15 + i * 0.22, 1.1, room.z0 + 0.08], null, false);
  // The two vats on the right, side by side, a pipe from each to a mixing box between them that never ran.
  const vx = room.x1 - 1.1;
  vat(h, vx, -0.9, 0.75, 1.5, 0.75);
  vat(h, vx, 2.3, 0.75, 1.5, 0.4);
  k.box(g, [0.7, 0.6, 0.6], M.castIron, [vx - 0.3, 0.3, 0.7]);
  k.pipe(g, [[vx - 0.35, 1.4, -0.9], [vx - 0.3, 1.4, 0.4], [vx - 0.3, 0.6, 0.55]], 0.04, M.copper);
  k.pipe(g, [[vx - 0.35, 1.4, 2.3], [vx - 0.3, 1.4, 1.0], [vx - 0.3, 0.6, 0.85]], 0.04, M.copper);
  h.solid(vx - 0.3, 0.7, 0.35, 0.3);
  put(h, 'cask', room.x1 - 0.5, 0, 4.6, 1.0);
  h.round(room.x1 - 0.5, 4.6, 0.4);
  // A sack barrow by the door on the right.
  k.box(g, [0.5, 0.05, 0.7], M.darkSteel, [room.x1 - 0.8, 0.2, 6.6]);
  for (const dx of [-0.24, 0.24]) k.cyl(g, [0.16, 0.16, 0.05, 12], M.rubber, [room.x1 - 0.8 + dx, 0.16, 7.0], [0, 0, Math.PI / 2]);
  k.strut(g, [room.x1 - 0.8, 0.2, 6.3], [room.x1 - 0.8, 1.2, 6.15], 0.025, M.darkSteel, 5);
  h.solid(room.x1 - 0.8, 6.6, 0.3, 0.45);
  return finish(h, 3.5);
}

/**
 * 8 THE GREAT CISTERN, the lowest room: how much it could take. Four reserve vats of rising size along the left wall with a
 * level staff on each; a gauge board of their capacities behind the plate; in the right back corner the breach: masonry
 * fallen in from the wall in a spill of rubble, the wall wet and dark round it.
 */
function greatCistern(w) {
  const h = start(w, 'site-8', 'host-great-cistern');
  const { k, g, M, room } = h;
  // The vats, smallest nearest the back, each a size up.
  const sizes = [0.5, 0.65, 0.8, 0.95];
  let z = -1.4;
  for (let i = 0; i < 4; i++) {
    const r = sizes[i];
    z += r + (i ? sizes[i - 1] : 0) * 0 + 0.25;
    vat(h, room.x0 + r + 0.2, z, r, 1.0 + i * 0.3, 0.8 - i * 0.12);
    z += r;
  }
  // The gauge board behind the plate: four columns of marks, each column taller than the last.
  k.box(g, [3.6, 1.6, 0.05], M.board, [0, 2.0, room.z0 + 0.03]);
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4 + c * 2; i++) k.box(g, [0.5, 0.03, 0.012], M.paint2, [-1.3 + c * 0.86, 1.3 + i * 0.12, room.z0 + 0.07], null, false);
  // The breach in the right back corner: blocks fallen from the wall, smaller rubble, a wet dark stain over them.
  const bx = room.x1 - 1.2, bz = room.z0 + 1.3;
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  heap(h, bx + 0.25, bz - 0.25, 1.05, 0.55, M.silt, 4);
  for (let i = 0; i < 9; i++) {
    const sx = 0.32 + rnd() * 0.36, sy = 0.2 + rnd() * 0.16, sz = 0.24 + rnd() * 0.26, a = rnd() * 6.28, d = 0.25 + rnd() * 0.62;
    const blockM = k.slab(g, [sx, sy, sz], M.coping, [bx + 0.1 + Math.cos(a) * d, sy * 0.36 + Math.max(0, 0.42 * (0.85 - d)), bz - 0.1 + Math.sin(a) * d], { tile: 1.2 });
    blockM.rotation.set((rnd() - 0.5) * 0.7, rnd() * 3, (rnd() - 0.5) * 0.7);
  }
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, d = 0.3 + rnd() * 0.72, s = 0.05 + rnd() * 0.09; put(h, ['rocka', 'rockb', 'rockc'][i % 3], bx + 0.05 + Math.cos(a) * d, Math.max(0, 0.36 * (0.7 - d)), bz + Math.sin(a) * d, rnd() * 6, s); }
  h.solid(bx, bz, 1.0, 1.1);
  // A pump on a skid by the door on the right, its hose to the breach's pool.
  const px = room.x1 - 1.0, pz = 7.6;
  k.box(g, [1.0, 0.12, 1.4], M.darkSteel, [px, 0.06, pz]);
  k.cyl(g, [0.3, 0.3, 0.7, 16], M.paintRed, [px, 0.5, pz - 0.2], [Math.PI / 2, 0, 0]);
  k.box(g, [0.5, 0.5, 0.5], M.castIron, [px, 0.37, pz + 0.4]);
  h.solid(px, pz, 0.55, 0.75);
  k.pipe(g, [[px, 0.15, pz - 0.75], [px, 0.08, bz + 1.4], [bx + 0.2, 0.08, bz + 1.0]], 0.07, M.rubber);
  return finish(h, 3.6);
}

/**
 * 9 THE TITRATION CISTERN, where unknown marsh acid is measured with a burette and indicator.
 */
function titrationCistern(w) {
  const h = start(w, 'site-9', 'host-titration-cistern');
  const { k, g, M, room } = h;
  for (const x of [-4.2, 4.2]) for (const z of [-1.2, 2.2, 5.6]) {
    if (z > room.z1 - 0.5) continue;
    k.slab(g, [0.66, room.top - 0.3, 0.66], M.stoneSalt, [x, (room.top - 0.3) / 2, z], { tile: 1.2 });
    k.box(g, [0.84, 0.16, 0.84], M.stoneSalt, [x, 0.08, z]);
    k.box(g, [0.88, 0.24, 0.88], M.coping, [x, room.top - 0.42, z]);
    h.solid(x, z, 0.4, 0.4);
  }
  // Two reagent carboys on a timber stand at the back left, and indicator shelf at the back right.
  const sx = room.x0 + 1.2, sz = room.z0 + 0.8;
  k.box(g, [1.5, 0.6, 0.7], M.timber, [sx, 0.3, sz]);
  for (const dx of [-0.36, 0.36]) {
    turned(h, DEMIJOHN, dx < 0 ? M.glassCarboy : M.glass, [sx + dx, 0.6, sz], { seg: 28 });
    k.cyl(g, [0.038, 0.032, 0.05, 10], M.cork, [sx + dx, 1.335, sz], null, false);
  }
  h.solid(sx, sz, 0.78, 0.42);
  const rx = room.x1 - 1.1, rz = room.z0 + 0.75;
  k.box(g, [1.2, 0.85, 0.55], M.timber, [rx, 0.425, rz]);
  for (let i = 0; i < 4; i++) {
    turned(h, BOTTLES[i % 3], [M.glassAmber, M.glassCarboy, M.glass, M.glassAmber][i], [rx - 0.36 + i * 0.24, 0.85, rz], { seg: 16 });
  }
  h.solid(rx, rz, 0.65, 0.35);
  put(h, 'stool', rx - 0.1, 0, rz + 0.85, 1.0);
  h.round(rx - 0.1, rz + 0.85, 0.28);
  put(h, 'barrel', room.x0 + 0.5, 0, room.z1 - 0.7, 2.2, 0.95);
  h.round(room.x0 + 0.5, room.z1 - 0.7, 0.4);
  return finish(h, 3.4);
}

/**
 * 10 THE THREE-TANK CISTERN, where an acid with several protons is neutralised in steps: three lead-lined tanks stand each lower than the one
 * before (`works/fittings.js`), the row of standard colours on the wall behind the plate, the bench where each tank is titrated on the right.
 */
function threeTankCistern(w) {
  const h = start(w, 'site-10', 'host-three-tank-cistern');
  const { k, g, M, room } = h;
  titrationTable(h, w.lab);
  // Alkali in its wicker carboys, and the bucket and barrel the tanks are limed from.
  for (const [x, z, s] of [[room.x0 + 0.45, room.z1 - 0.6, 1], [room.x0 + 1.08, room.z1 - 0.5, 0.92], [room.x0 + 0.55, room.z1 - 1.25, 0.96]]) {
    turned(h, BASKET, M.wicker, [x, 0, z], { s, seg: 26 });
    turned(h, DEMIJOHN, M.glassCarboy, [x, 0.02, z], { s, seg: 28 });
    k.cyl(g, [0.038 * s, 0.032 * s, 0.05, 12], M.cork, [x, 0.755 * s, z], null, false);
    h.round(x, z, 0.3 * s);
  }
  put(h, 'stool', room.x1 - 1.35, 0, 0.7, 0.5);
  h.round(room.x1 - 1.35, 0.7, 0.26);
  return finish(h, 3.55);
}

/**
 * 11 THE SOLIDS CISTERN, where what will not dissolve is made to: a flanged main furred with scale and half cleaned, the acid that cleans it in a
 * dosing set, a row of its cut sections on the wall (`works/fittings.js`); the bench on the left with its precipitates standing in cylinders.
 */
function solidsCistern(w) {
  const h = start(w, 'site-11', 'host-solids-cistern');
  const { k, g, M, room } = h;
  precipitateTable(h, w.lab);
  // The cast columns under the two girders, clear of the lane and of the way in from the door.
  const under = 4.4 - JACK.rise - 0.03 - JACK.deep;
  for (const [x, z] of [[-JACK.girder, 3.55], [JACK.girder, 0.1], [JACK.girder, 6.3]]) {
    k.box(g, [0.5, 0.07, 0.5], M.castIron, [x, 0.035, z]);
    turned(h, [[0.2, 0.07], [0.2, 0.11], [0.15, 0.16], [0.125, 0.24], [0.115, 0.5], [0.095, under - 0.45], [0.1, under - 0.42], [0.125, under - 0.4], [0.125, under - 0.35], [0.1, under - 0.32], [0.12, under - 0.22], [0.19, under - 0.09], [0.21, under - 0.06], [0.21, under - 0.04]], M.castIron, [x, 0, z], { seg: 28 });
    k.box(g, [0.5, 0.04, 0.46], M.castIron, [x, under - 0.02, z]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(g, [0.022, 0.022, 0.03, 6], M.darkSteel, [x + a * 0.19, 0.085, z + b * 0.19], null, false);
    h.solid(x, z, 0.27, 0.27);
  }
  put(h, 'bucket', room.x1 - 2.0, 0, 7.5, 1.1);
  h.round(room.x1 - 2.0, 7.5, 0.22);
  heap(h, room.x1 - 2.05, 3.3, 0.36, 0.13, M.salt, 5);
  return finish(h, 3.35);
}

export const HOST_BUILDERS = {
  'site-1': winchChamber,
  'site-2': tideTower,
  'site-3': twinCistern,
  'site-4': acidStore,
  'site-5': saltCistern,
  'site-9': titrationCistern,
  'site-6': dosingHall,
  'site-7': waterGate,
  'site-8': greatCistern,
  'site-10': threeTankCistern,
  'site-11': solidsCistern
};
