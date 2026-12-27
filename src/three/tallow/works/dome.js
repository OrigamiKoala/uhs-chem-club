/**
 * works/dome.js — THE SALT DOME: where the works keeps its dry salt. A ring wall of cast concrete between buttresses, twenty-four curved ribs to a
 * crown ring, purlins and wind bracing, sheet over all of it, and the sheets the wind has had since. A great door stands open to the yard, the pile stands
 * inside in the light that falls through the holes, and the belt's gallery comes in at the crown. It is walked into.
 */
import * as THREE from 'three';
import { Works, V, UP, X, TAU, polar, patch } from './kit.js';
import { mulberry32 } from '../plant.js';

const R = 14, H = 15.2, WALL = 2.7, RIBS = 24, ROWS = 7, CROWN = 1.7;
/** The shell's line in section: `t` 0 at the wall's top, 1 at the crown ring. */
const shell = (t, off = 0) => {
  const a = t * 1.449, r = R * Math.cos(a), y = WALL + (H - WALL) * Math.sin(a) / Math.sin(1.449);
  return [r + off * Math.cos(a), y + off * Math.sin(a)];
};
const DOOR = Math.PI / 2, DOOR_HALF = 3.1, DOOR_TOP = 5.6;   // the door looks along +x, toward the yard

export function buildDome(ctx) {
  const rig = new Works(ctx, 'salt-dome', 33), { g, M, K, P } = rig, rand = mulberry32(0xd03e);
  const da = TAU / RIBS, bay = k => (k + 0.5) * da + DOOR - da / 2;      // bay k's middle; bay 0 faces the door
  const inDoor = k => { const d = Math.abs(((k + RIBS / 2) % RIBS) - RIBS / 2); return d <= 1.5; };
  const near = k => (k + RIBS / 2) % RIBS - RIBS / 2;                 // bay number either side of the door: -12..11

  /* ---- the ring wall, cast in bays between buttresses ---- */
  for (let k = 0; k < RIBS; k++) {
    const mid = DOOR + k * da, edge = mid + da / 2;
    if (!inDoor(k)) {
      const s = rig.site(g, R, mid, 0), w = 2 * R * Math.sin(da / 2) + 0.12;
      rig.block(s, w, WALL + 0.4, 0.34, P.concrete, [0, WALL / 2 - 0.2, 0.05], null, 0.025);
      rig.box(s, w - 0.7, 0.06, 0.05, P.concrete, [0, WALL * 0.62, 0.24]);
      // The shutter's tie holes, four to a bay, and what has wept out of them.
      for (const x of [-0.95, 0.95]) for (const y of [0.75, 1.95]) rig.cyl(s, 0.03, 0.03, 0.02, 8, K.hole, [x, y, 0.222], [Math.PI / 2, 0, 0]);
    }
    else if (near(k)) {
      // The bays either side of the portal: what wall is left beside it, and the sheet over that.
      const s = rig.site(g, R, mid, 0), e = Math.sign(near(k));
      rig.block(s, 2.35, WALL + 0.4, 0.34, P.concrete, [e * 0.66, WALL / 2 - 0.2, 0.05], null, 0.025);
      const f = rig.site(g, 0, mid, 0);
      for (const m of [P.sheet]) rig.mesh(f, rig.own(patch((u, v) => { const [r, y] = shell((1 / ROWS + 0.012) * v, 0.12), a = e * (-0.03 + u * (da / 2 + 0.03)); const q = polar(r, a, y); return [q.x, q.y, q.z]; }, 4, 3, 2, 2)), m);
    }
    if (!inDoor(k) || !inDoor((k + 1) % RIBS)) {
      const b = rig.site(g, R, edge, 0);
      rig.plate(b, [[-0.35, -0.4], [1.05, -0.4], [1.0, 0.35], [0.42, WALL + 0.05], [-0.35, WALL + 0.05]], 0.44, P.concrete, [0, 0, 0.2], [0, -Math.PI / 2, 0], 0.025);
      rig.box(b, 0.42, 0.03, 0.62, M.dark, [0, WALL + 0.065, 0.12]);
      for (const x of [-0.14, 0.14]) for (const z of [-0.08, 0.34]) { rig.cyl(b, 0.016, 0.016, 0.12, 6, M.pipe, [x, WALL + 0.12, z]); rig.cyl(b, 0.03, 0.03, 0.03, 6, M.dark, [x, WALL + 0.1, z]); }
    }
  }
  rig.hoop(g, R + 0.05, WALL + 0.02, 0.05, P.concrete, 96, 4);

  /* ---- ribs: a curved H section, web and two flanges ---- */
  const N = 16, rib = (off, w) => patch((u, v) => { const [r, y] = shell(v, off); return [(u - 0.5) * w, y, r]; }, 1, N, w, 20);
  const web = patch((u, v) => { const [r, y] = shell(v, -0.3 + u * 0.3); return [0, y, r]; }, 1, N, 0.3, 20);
  const outF = rib(0, 0.16), inF = rib(-0.3, 0.16);
  // Over the doorway two ribs stop at the portal's head and stand on it.
  const S0 = 0.185, short = (off, w) => patch((u, v) => { const [r, y] = shell(S0 + (1 - S0) * v, off); return [(u - 0.5) * w, y, r]; }, 1, N, w, 17);
  const cut = [patch((u, v) => { const [r, y] = shell(S0 + (1 - S0) * v, -0.3 + u * 0.3); return [0, y, r]; }, 1, N, 0.3, 17), short(0, 0.16), short(-0.3, 0.16)];
  for (const q of [web, outF, inF, ...cut]) rig.own(q);
  const two = m => { m.side = THREE.DoubleSide; return m; };
  P.rib = P.rib || two(ctx.skinned('steel', { metalness: 0.1, side: THREE.DoubleSide }));
  for (let k = 0; k < RIBS; k++) {
    const s = rig.site(g, 0, DOOR + (k + 0.5) * da, 0);
    const over = k === 0 || k === RIBS - 1;
    for (const q of over ? cut : [web, outF, inF]) rig.mesh(s, q, P.rib);
    // Splice plates where the rib came in two lengths, and a cleat at every purlin.
    const [rs, ys] = shell(0.45, -0.15);
    for (const e of [-1, 1]) rig.box(s, 0.012, 0.42, 0.24, M.dark, [e * 0.014, ys, rs], [-0.65, 0, 0]);
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) rig.cyl(s, 0.018, 0.018, 0.02, 6, M.dark, [e * 0.028, ys - 0.15 + (i % 3) * 0.15 + 0, rs + (i < 3 ? -0.06 : 0.06)], [0, 0, Math.PI / 2]);
  }
  const at = (t, a, off = 0) => { const [r, y] = shell(t, off); return polar(r, a, y); };
  /* ---- purlins and the wind bracing ---- */
  for (let j = 0; j <= ROWS; j++) for (let k = 0; k < RIBS; k++) {
    if (j === 0 && inDoor(k)) continue;
    const a0 = DOOR + (k - 0.5) * da, a1 = a0 + da, t = Math.min(0.985, j / ROWS + 0.004);
    rig.angle(g, at(t, a0, 0.05), at(t, a1, 0.05), 0.1, M.dark, UP);
    if (k % 6 === 2 && j < ROWS) { const t1 = (j + 1) / ROWS * 0.985; rig.strut(g, at(t, a0, -0.02), at(t1, a1, -0.02), 0.022, M.dark, 5); rig.strut(g, at(t, a1, -0.02), at(t1, a0, -0.02), 0.022, M.dark, 5); }
  }

  /* ---- the sheet: seven courses, lapped, and the ones that have gone ---- */
  const torn = new Set(['2|3', '2|4', '3|3', '3|4', '3|5', '4|4', '4|5', '5|4', '1|19', '2|19', '2|20', '3|20', '4|14', '5|15', '1|9', '4|22', '3|11', '5|10', '6|6', '6|18', '2|16', '2|17', '3|15', '3|16', '3|17', '4|16', '4|17', '4|18', '5|17', '5|18']);
  const loose = new Set(['1|4', '3|2', '4|3', '3|19', '2|11', '5|22']);
  for (let j = 0; j < ROWS; j++) {
    const t0 = j / ROWS, t1 = (j + 1) / ROWS + 0.012;
    const quad = (lift = 0) => patch((u, v) => {
      const a = (u - 0.5) * da * 1.012, t = t0 + (t1 - t0) * v, [r, y] = shell(Math.min(1, t), 0.115 + 0.02 * (1 - v) + lift * u * u * (1 - v) * 1.1);
      const q = polar(r, a, y); return [q.x, q.y, q.z];
    }, 5, 4, R * da * Math.cos((t0 + t1) * 0.72), 2.9);
    for (let k = 0; k < RIBS; k++) {
      const id = `${j}|${k}`;
      if (torn.has(id) || (inDoor(k) && j < 1)) continue;
      const s = rig.site(g, 0, DOOR + k * da, 0);
      const pick = rand();
      rig.sheet(s, quad(loose.has(id) ? 1 : 0), pick < 0.14 ? P.rustSheet : pick < 0.2 ? P.blue : P.sheet);
    }
    // The standing seams that cap each rib line.
    for (let k = 0; k < RIBS; k++) {
      if (torn.has(`${j}|${k}`) && torn.has(`${j}|${(k + 1) % RIBS}`)) continue;
      if (j < 1 && inDoor(k) && inDoor((k + 1) % RIBS)) continue;
      const a = DOOR + (k + 0.5) * da;
      for (let i = 0; i < 2; i++) rig.bar(g, at(t0 + (t1 - t0) * i / 2, a, 0.15), at(t0 + (t1 - t0) * (i + 1) / 2, a, 0.15), 0.05, 0.12, P.roof, polar(1, a));
    }
  }
  // Two of the lost sheets, down on the crust outside.
  for (const [a, r, s] of [[0.35, 15.6, 0.2], [2.95, 15.9, -0.3]]) { const f = rig.site(g, r, a, 0.06); rig.mesh(f, rig.own(patch((u, v) => [(u - 0.5) * 3.2, 0.06 + Math.sin(u * 3.1) * 0.18 + v * 0.05, (v - 0.5) * 1.5], 8, 2, 3.2, 1.5)), P.rustSheet, [0, 0, 0], [0, s * 4, 0]); }

  /* ---- the crown: a louvred lantern the belt feeds, with its cap and a walkway round ---- */
  {
    const [, yc] = shell(1);
    rig.cyl(g, CROWN + 0.12, CROWN + 0.12, 0.34, 32, M.dark, [0, yc, 0], null, { open: true, inner: true });
    rig.cyl(g, CROWN - 0.1, CROWN - 0.1, 0.34, 32, M.dark, [0, yc, 0], null, { open: true, inner: true });
    for (let k = 0; k < 12; k++) { const p = polar(CROWN, k / 12 * TAU, yc); rig.ibeam(g, [p.x, yc, p.z], [p.x, yc + 2.0, p.z], 0.12, 0.1, M.dark, p.clone().setY(0).normalize()); }
    for (let k = 0; k < 12; k++) if (k !== 3 && k !== 2) { const s = rig.site(g, CROWN + 0.02, (k + 0.5) / 12 * TAU, yc); for (let i = 0; i < 7; i++) rig.box(s, 0.8, 0.012, 0.24, P.sheet, [0, 0.35 + i * 0.22, 0], [0.75, 0, 0]); }
    rig.lathe(g, [[CROWN + 0.55, 0], [CROWN + 0.5, 0.1], [0.4, 0.85], [0.3, 0.9], [0.3, 1.3], [0.001, 1.45]].map(a => new THREE.Vector2(...a)), 24, P.roof, [0, yc + 2.0, 0], null, 'domecap');
    rig.ringPlatform(g, { R: CROWN + 0.55, y: yc - 0.05, a0: 0, a1: TAU * 0.999, width: 0.95, openStart: true, openEnd: true, brackets: false });
    rig.strut(g, [0, yc + 3.4, 0], [0, yc + 5.0, 0], 0.02, M.pipe, 6);
    // The throw-off chute inside, over the pile's peak.
    rig.cyl(g, 0.55, 0.42, 1.6, 16, M.plate, [0, yc - 0.9, 0], null, { open: true, inner: true });
  }
  /* ---- a ladder that lies on the shell, hooped, from the wall to the crown ---- */
  {
    const a = DOOR + 5.5 * da, pt = (t, x, o) => { const q = at(t, a, o); return q.addScaledVector(V(Math.cos(a), 0, -Math.sin(a)), x); };
    for (const e of [-0.24, 0.24]) for (let i = 0; i < 16; i++) rig.strut(g, pt(i / 16 * 0.97, e, 0.42), pt((i + 1) / 16 * 0.97, e, 0.42), 0.022, K.rail, 6);
    for (let i = 1; i < 72; i++) rig.strut(g, pt(i / 72 * 0.97, -0.24, 0.42), pt(i / 72 * 0.97, 0.24, 0.42), 0.013, K.rail, 5);
    for (let i = 0; i < 9; i++) for (const e of [-0.24, 0.24]) rig.strut(g, pt(i / 9 * 0.97 + 0.01, e, 0.14), pt(i / 9 * 0.97 + 0.01, e, 0.42), 0.014, M.dark, 5);
    rig.ladder(rig.site(g, R + 0.72, a, 0), { base: [0, 0, 0], a: 0, height: WALL + 0.3, ext: 0.7, standoff: 0.3, cage: false });
  }

  /* ---- the great door: a portal, two leaves run back on their rail, bollards, a lamp ---- */
  {
    const s = rig.site(g, R, DOOR, 0), zf = 0.75;
    for (const e of [-1, 1]) {
      rig.ibeam(s, [e * DOOR_HALF, -0.1, zf], [e * DOOR_HALF, DOOR_TOP, zf], 0.36, 0.3, M.plate, X);
      rig.ibeam(s, [e * DOOR_HALF, -0.1, -0.9], [e * DOOR_HALF, DOOR_TOP, -0.9], 0.3, 0.26, M.plate, X);
      // The cheek between the portal and the shell.
      rig.plate(s, [[-1.1, 0], [zf, 0], [zf, DOOR_TOP], [-3.0, DOOR_TOP], [-1.1, 2.7]], 0.05, P.sheet, [e * (DOOR_HALF + 0.16), 0, 0], [0, -Math.PI / 2, 0]);
      const leaf = rig.site(s, 0, 0, 0); leaf.position.set(e * (DOOR_HALF + (e > 0 ? 1.75 : 1.2)), 0, zf + 0.36);
      rig.box(leaf, 3.1, DOOR_TOP - 0.25, 0.05, P.sheet, [0, DOOR_TOP / 2 + 0.05, 0]);
      for (const y of [0.3, 1.9, 3.6, 5.2]) rig.channel(leaf, [-1.52, y, -0.05], [1.52, y, -0.05], 0.1, 0.05, M.dark, UP);
      for (const x of [-1.5, 1.5]) rig.channel(leaf, [x, 0.2, -0.05], [x, DOOR_TOP - 0.1, -0.05], 0.1, 0.05, M.dark, X);
      rig.angle(leaf, [-1.45, 0.35, -0.06], [1.45, 5.15, -0.06], 0.06, M.dark, Z0);
      for (const x of [-1.1, 1.1]) { rig.box(leaf, 0.1, 0.3, 0.02, M.dark, [x, DOOR_TOP + 0.06, 0.03]); rig.cyl(leaf, 0.09, 0.09, 0.05, 14, M.dark, [x, DOOR_TOP + 0.2, 0], [Math.PI / 2, 0, 0]); }
      rig.cyl(s, 0.13, 0.13, 1.25, 14, P.yellow, [e * (DOOR_HALF - 0.42), 0.5, zf + 1.3]); rig.cyl(s, 0.135, 0.135, 0.06, 14, P.concrete, [e * (DOOR_HALF - 0.42), 1.13, zf + 1.3]);
    }
    rig.ibeam(s, [-DOOR_HALF - 0.2, DOOR_TOP, zf], [DOOR_HALF + 0.2, DOOR_TOP, zf], 0.4, 0.3, M.plate, UP);
    rig.channel(s, [-DOOR_HALF - 3.4, DOOR_TOP + 0.33, zf + 0.33], [DOOR_HALF + 3.4, DOOR_TOP + 0.33, zf + 0.33], 0.14, 0.08, M.dark, UP);
    rig.mesh(s, rig.own(patch((u, v) => [(u - 0.5) * (2 * DOOR_HALF + 0.5), DOOR_TOP + 0.24 + v * 0.55, zf + 0.45 - v * 3.5], 6, 2, 6.7, 3.4)), P.roof);
    rig.sign(s, 'SALT STORE 1', [0, DOOR_TOP - 0.02, zf + 0.17], { w: 2.3, h: 0.34 });
    // The threshold: worn concrete with two steel strips the loader has polished.
    rig.block(s, 2 * DOOR_HALF - 0.4, 0.36, 2.5, P.concrete, [0, -0.13, -0.1], null, 0.03);
    for (const x of [-1.3, 1.3]) rig.box(s, 0.5, 0.012, 2.4, P.bright, [x, 0.052, -0.1]);
  }

  /* ---- the salt: a pile at its own slope, bitten where the loader has been ---- */
  {
    const bite = (x, z) => Math.max(0, 1 - Math.hypot((x - 7.2) / 4.6, (z - 0.8) / 3.8));
    const geo = patch((u, v) => {
      const a = u * TAU, r = 11.4 * v, x = Math.sin(a) * r - 1.2, z = Math.cos(a) * r;
      const n = Math.sin(a * 5 + r) * 0.10 + Math.sin(a * 11 - r * 1.7) * 0.05 + Math.sin(a * 23 + r * 3) * 0.025;
      const h = Math.max(0, 7.4 * (1 - v) ** 0.94 * (1 + n * 0.35 * v) - 0.5 * Math.exp(-r * r * 0.9)), b = bite(x, z);
      return [x, Math.max(-0.05, h * (1 - Math.min(1, b * 2.6)) - (v > 0.99 ? 0.06 : 0)), z];
    }, 96, 34, 40, 11, true);
    rig.mesh(g, rig.own(geo), P.salt).userData.noSolid = true;
    // What fell down the cut face.
    rig.lumps(g, 30, () => [5.6 + rand() * 3, (rand() - 0.4) * 5], 0.05, 0.34);
  }
  // Lamps under the ribs, dark in the day.
  for (let k = 0; k < 6; k++) { const p = at(0.52, DOOR + (k + 0.25) * TAU / 6, -0.9); rig.strut(g, at(0.52, DOOR + (k + 0.25) * TAU / 6, -0.05), p, 0.012, M.dark, 4); rig.cyl(g, 0.1, 0.26, 0.24, 16, P.green, p, null, { open: true, inner: true }); }
  g.userData.heap = { r: 10.2, dx: -1.2 };
  return rig;
}
const Z0 = V(0, 0, 1);

/** The gallery that feeds the dome: a covered belt from a hopper on the ground, over the pan on three trestles, in at the crown. `to` is in its own frame. */
export function buildDomeGallery(ctx, reach) {
  const rig = new Works(ctx, 'dome-gallery', 7), { g, M, K, P } = rig;
  const a = V(-1.4, 1.35, 0), b = V(-reach + 2.3, 16.15, 0);
  const slope = (b.y - a.y) / (b.x - a.x), yAt = x => a.y + (x - a.x) * slope;
  rig.gallery(g, a, b, { w: 2.0, h: 2.15, clad: P.sheet, skip: (i, e) => (e === 1 && (i === 5 || i === 6 || i === 11)) || (e === 0 && i === 9) });
  /* trestles: braced legs, wider at the foot */
  for (const [x, w] of [[-9.9, 1.5], [-18.8, 1.9]]) {
    const top = yAt(x) - 0.2;
    for (const e of [-1, 1]) { rig.footing(g, x, e * w, 0.18, 0.8); rig.ibeam(g, [x, 0.19, e * w], [x, top, e * 0.95], 0.26, 0.24, M.plate, X); }
    rig.ibeam(g, [x, top - 0.02, -1.25], [x, top - 0.02, 1.25], 0.26, 0.18, M.plate, UP);
    const n = Math.max(1, Math.round((top - 2.6) / 3)), wz = y => w + (0.95 - w) * (y - 0.19) / (top - 0.19);
    for (let i = 0; i < n; i++) {
      const y0 = 2.6 + (top - 2.9) * i / n, y1 = 2.6 + (top - 2.9) * (i + 1) / n;
      rig.angle(g, [x, y0, -wz(y0)], [x, y1, wz(y1)], 0.09, M.dark, X); rig.angle(g, [x, y0, wz(y0)], [x, y1, -wz(y1)], 0.09, M.dark, X);
      rig.channel(g, [x, y0, -wz(y0)], [x, y0, wz(y0)], 0.14, 0.06, M.dark, UP);
    }
  }
  /* the last bearer stands on the dome's own ribs */
  for (const e of [-1, 1]) {
    const x = -28.4, r = Math.hypot(reach + x, e * 1.6), a = Math.acos(r / R), y = WALL + (H - WALL) * Math.sin(a) / Math.sin(1.449);
    rig.ibeam(g, [x, y - 0.1, e * 1.6], [x, yAt(x) - 0.18, e * 0.98], 0.22, 0.2, M.plate, X); rig.box(g, 0.6, 0.05, 0.5, M.dark, [x, y + 0.12, e * 1.6], [0, 0, -1.1]);
    if (e > 0) { rig.angle(g, [x, y + 0.4, -1.55], [x, yAt(x) - 0.4, 1.0], 0.08, M.dark, X); rig.angle(g, [x, y + 0.4, 1.55], [x, yAt(x) - 0.4, -1.0], 0.08, M.dark, X); rig.ibeam(g, [x, yAt(x) - 0.2, -1.2], [x, yAt(x) - 0.2, 1.2], 0.2, 0.16, M.plate, UP); }
  }
  /* the loading boot: a hopper over the tail, ribbed, with its grizzly bars and a ramp of spilt salt */
  rig.hopper(g, [-1.2, 2.55, -0.32], [2.6, 2.6], [0.8, 0.8], 1.5, M.plate, 2);
  for (let i = 0; i < 9; i++) rig.strut(g, [-2.42 + i * 0.305, 4.06, -1.6], [-2.42 + i * 0.305, 4.06, 0.96], 0.02, M.dark, 6);
  for (const x of [-2.5, 0.1]) for (const z of [-1.62, 0.98]) { rig.footing(g, x, z, 0.16, 0.6); rig.ibeam(g, [x, 0.17, z], [x, 4.0, z], 0.18, 0.18, M.plate, X); }
  for (const z of [-1.62, 0.98]) rig.cross(g, [-2.4, 2.5, z], [0, 3.8, z], 0.07);
  rig.ibeam(g, [-2.5, 2.45, -1.62], [0.1, 2.45, -1.62], 0.18, 0.12, M.plate, UP); rig.ibeam(g, [-2.5, 2.45, 0.98], [0.1, 2.45, 0.98], 0.18, 0.12, M.plate, UP);
  rig.block(g, 1.3, 0.7, 2.3, P.concrete, [-0.55, 0.2, 0], null, 0.04);
  rig.cyl(g, 0.26, 0.26, 1.2, 20, M.dark, [-1.35, 1.62, 0.3], [Math.PI / 2, 0, 0]);
  rig.motor(g, [-1.5, 1.62, 1.2], { ry: -Math.PI / 2, L: 0.55, r: 0.15 });
  rig.box(g, 0.5, 0.05, 0.9, M.dark, [-1.5, 1.42, 1.5]); for (const z of [1.2, 1.85]) rig.angle(g, [-1.5, 0.1, z], [-1.5, 1.4, z], 0.07, M.dark, X);
  return rig;
}
