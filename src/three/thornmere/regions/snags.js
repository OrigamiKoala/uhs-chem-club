/**
 * thornmere/regions/snags.js — The High Snags, built. A bare hill above the mist, its trees killed by lightning, and the works of the people
 * who strung wire from trunk to trunk to listen to the swamp. The plan (ground, tracks, rooms, trunks, wires) is `snags-plan.js`; this file is
 * what stands on it.
 *
 *   1 blasted bole    the hollow foot of the thickest trunk of all, one side blown out and closed again with riveted plate
 *   2 dug house       burned logs in a ring, banked up with pitch to the eaves and roofed with slabs of it; a hearth under a hood
 *   3 pole lodge      charred poles leaned together to one point, hung with bark in courses, the wires coming down through the top
 *   4 horn house      a riveted iron drum under an iron dome; the dome turns, and a copper horn as long as a boat looks out of it
 *   5 harp house      two rounds of slender poles, twisted against each other like basketwork, and inside them the strings
 *   6 wire loft       on the summit: an eight-sided cabin, shutters up on every side, the wires gathered over its roof and led down to a rack
 *   and the iron vault, which came later (`later-rooms.js`)
 *
 * `buildSnags` is a generator: it yields after every few parts, so the world can lay the region while the player drives up to it. The trunks
 * belong to the forest (`country.js` stands them from the plan); here are the bands and wires on them, and what stops a body at their feet.
 */

import * as THREE from 'three';
import { ROOM, TAR_LEVEL, hostToWorld } from '../site-plan.js';
import { landHeight, trackAt, regionOf, REGION_HOSTS, TRACK_CLEAR } from '../map-plan.js';
import { STATIONS, TREES, WIRES, rimAt } from './snags-plan.js';
import { kitFor, finish, ring, jag } from '../stations.js';
import { shapes, buildLampPost } from '../plant.js';
import { barrel } from '../trackside.js';
import { stumpWall, trunkGeometry } from '../trunk.js';
import { SNAGS, stemOf } from '../burnt.js';
import { rng, noise3 } from '../../ember/kit.js';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { mesh, log, wall, fanRoof, segD, ropeGeometry, bentBeam, board, boards, begin, sheet, rivets, turned, coil } from './parts.js';
import { LATER_ROOMS } from './later-rooms.js';

const { limb } = shapes;
const R0 = regionOf('s6-spectra');
const CZ = ROOM.cz;
const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;
/** A point round a room's middle: angle `a` from the door toward the player's right, `r` out, `y` up. */
const round = (a, r, y) => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];

/* ------------------------------------------------------------------ parts of the place */

/**
 * The kit with light rods. The region is strung with hundreds of thin round things (stays, rails, strings, wires): below a hand's breadth across, a
 * bevel at each end is never seen, so a rod here is a plain tube, closed only where its end could show.
 */
const light = k => ({
  ...k,
  box: (g, d, mat, p, rot = null, shadow = true) => (Math.min(...d) < 0.095 ? slat(k, g, d, mat, p, rot, shadow) : k.box(g, d, mat, p, rot, shadow)),
  cyl(g, [a, b, h, seg = 12], mat, p, rot = null, shadow = true) {
    if (Math.max(a, b) > 0.15) return k.cyl(g, [a, b, h, seg], mat, p, rot, shadow);
    const geo = new THREE.CylinderGeometry(a, b, h, Math.min(seg, 10), 1), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * b, uv.getY(i) * h);
    return k.add(g, geo, mat, p, rot, shadow);
  },
  strut(g, a, b, r, mat, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), n = Math.min(seg, r < 0.03 ? 4 : r < 0.06 ? 6 : 9), geo = new THREE.CylinderGeometry(r, r, L, n, 1, r < 0.03), uv = geo.attributes.uv, off = jag(Math.round(a[0] * 91 + b[2] * 37 + L * 13), 4) * 5, round = Math.max(0.2, TAU * r);
    if (r < 0.03) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * round + off, uv.getY(i) * L + off); else for (let i = 0; i < uv.count; i++) { const side = i < (n + 1) * 2; uv.setXY(i, uv.getX(i) * (side ? round : r * 2) + off, uv.getY(i) * (side ? L : r * 2) + off); }
    const m = k.add(g, geo, mat, A.clone().add(B).multiplyScalar(0.5).toArray(), null, r >= 0.03);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    return m;
  },
  pipe(g, pts, r, mat) {
    const q = light(k);
    for (let i = 0; i < pts.length - 1; i++) q.strut(g, pts[i], pts[i + 1], r, mat, 9);
    for (let i = 1; i < pts.length - 1; i++) k.add(g, new THREE.SphereGeometry(r * 1.02, 9, 6), mat, pts[i], null, false);
  }
});
/** A small squared piece, without the chamfer the kit gives a beam. */
const slat = (k, g, [x, y, z], mat, p, rot = null, shadow = false) => {
  const geo = new THREE.BoxGeometry(x, y, z), uv = geo.attributes.uv, size = [[z, y], [z, y], [x, z], [x, z], [x, y], [x, y]], off = jag(Math.round(p[0] * 57 + p[1] * 131 + p[2] * 17), 6) * 5;
  for (let i = 0; i < uv.count; i++) { const [w, h] = size[i >> 2]; uv.setXY(i, uv.getX(i) * w + off, uv.getY(i) * h + off); }
  return k.add(g, geo, mat, p, rot, shadow);
};
/** A room begun with that kit. */
const open = (w, site) => { const h = begin(w, site); return { ...h, k: light(h.k) }; };

/** The rivets of a round wall, an eighth of it at a time, so that no one shape is as wide as the room. */
function studWall(k, g, M, list, r, mat = M.darkSteel) {
  const by = Array.from({ length: 8 }, () => []);
  for (const p of list) by[Math.floor((Math.atan2(p[3], p[5]) / TAU + 1) * 8) % 8].push(p);
  for (const part of by) if (part.length) k.add(g, rivets(part, r), mat, [0, 0, 0], null, false);
}
/** A hoop round the room's middle, square to the world however the room is turned (its box is then no wider than it is). */
const hoop = (k, g, site, r, t, mat, y, tubes = 6, seg = 40) => k.add(g, new THREE.TorusGeometry(r, t, tubes, seg), mat, [0, y, CZ], [Math.PI / 2, 0, Math.atan2(site.face[0], site.face[1])]);

/** A long splinter blown from a trunk: `L` by `w`, tapering, curved as the trunk was, charred along one edge. Its foot at the origin, up +y. */
function shard(L, w, seed, na = 3, nb = 6) {
  const edge = b => w * (0.3 + 0.7 * smooth(0, 0.12, b)) * Math.pow(1 - b, 0.7) * (0.82 + 0.5 * noise3(b * 4, 1, 2, seed)) + 0.02;
  return sheet((a, b) => { const s = (a - 0.5) * edge(b); return [s + (noise3(b * 2.5, 5, 1, seed) - 0.5) * 0.5 * b * w, b * L, 0.16 * w * Math.cos(s / w * 3) + 0.05 * Math.sin(b * 3 + seed) * L * b]; }, na, nb, 0.09 + w * 0.06, { U: w, W: L, off: [seed % 5, seed % 3], shade: (a, b) => 0.72 + 0.28 * noise3(a * 5, b * 9, 3, seed) });
}

/** The sawn face of a log `r` across its half: the rings run round it. */
function sawn(r, seed = 1) {
  const n = 28, m = 4, pos = [], uv = [], idx = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = r * j / m * (1 + 0.03 * Math.sin(a * 5 + seed)); pos.push(Math.cos(a) * q, 0, Math.sin(a) * q); uv.push(0.125 + 0.2 * j / m, a * 0.4 + seed); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return mesh(pos, uv, idx);
}

/** A listening horn along +z: `L` long, `r0` at its neck, `r1` at its mouth, the rim rolled; bands round it where its lengths are joined. */
function horn(k, g, M, L, r0, r1, { seg = 16, bands = 3 } = {}) {
  const q = new THREE.Group(); g.add(q);
  const at = t => r0 + (r1 - r0) * (Math.exp(3.4 * t) - 1) / (Math.exp(3.4) - 1), n = 11, out = Array.from({ length: n + 1 }, (_, i) => [at(i / n), i / n * L]);
  const lip = Math.max(0.02, r1 * 0.035);
  k.add(q, turned([...out, [r1 + lip, L + lip * 0.4], [r1 + lip * 0.7, L + lip * 1.5], [r1 - lip * 0.6, L + lip], ...out.slice().reverse().map(([r, y]) => [Math.max(0.01, r - 0.02), y])], seg), M.copper, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 1; i <= bands; i++) { const t = i / (bands + 1); k.add(q, turned([[at(t), t * L - 0.05], [at(t) + 0.03, t * L - 0.04], [at(t) + 0.03, t * L + 0.04], [at(t), t * L + 0.05]], seg), M.brass, [0, 0, 0], [Math.PI / 2, 0, 0], false); }
  return q;
}

/** A sack, filled and slumped. Its origin under its middle. */
const sack = (k, g, M, [x, y, z], seed, s = 1, lie = false) => {
  const geo = turned([[0.02, 0], [0.24, 0.02], [0.33, 0.22], [0.3, 0.46], [0.2, 0.6], [0.07, 0.66], [0.1, 0.74], [0.02, 0.75]], 12), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), q = 1 + 0.16 * (noise3(Math.cos(a) * 1.7, Y * 4, Math.sin(a) * 1.7, seed) - 0.5) + 0.05 * Math.sin(a * 9 + seed) * smooth(0.4, 0.66, Y); p.setXYZ(i, X * q * s, Y * s * (1 + 0.1 * Math.cos(a + seed)), Z * q * s * 0.86); }
  geo.computeVertexNormals();
  return k.add(g, geo, M.sack, [x, y, z], lie ? [Math.PI / 2 - 0.06, seed * 1.3, 0, 'YXZ'] : [0, seed * 1.3, 0]);
};

/** A drum of wire: two boarded cheeks and the wire wound between them. Its axle along x, resting on the ground. */
function spool(k, g, M, r, w, seed) {
  const q = new THREE.Group(); q.position.y = r; g.add(q);
  for (const s of [-1, 1]) {
    // Each cheek is boards cut to a round, two battens across them.
    const n = 5; for (let i = 0; i < n; i++) { const x0 = -r + 2 * r * i / n, x1 = -r + 2 * r * (i + 1) / n, h = 2 * Math.sqrt(Math.max(0.02, r * r - Math.min(Math.abs(x0), Math.abs(x1)) ** 2 * 0.96)); board(k, q, [0.07, h, 2 * r / n - 0.012], (i + seed) % 3 ? M.timber : M.timberDark, [s * w / 2, 0, (x0 + x1) / 2], seed + i, null, 0.2); }
    for (const z of [-0.42, 0.42]) k.box(q, [0.05, 0.12, 1.5 * r], M.timberDark, [s * (w / 2 + 0.06), z * r, 0]);
    k.cyl(q, [0.14 * r, 0.14 * r, 0.1, 14], M.rusted, [s * (w / 2 + 0.09), 0, 0], [0, 0, Math.PI / 2], false);
  }
  const turns = 6, wound = r * (0.62 + 0.16 * jag(seed, 3)), prof = [[0.05, -w / 2 + 0.04]]; for (let i = 0; i <= turns * 2; i++) prof.push([wound + (i % 2 ? 0.022 : -0.012), lerp(-w / 2 + 0.05, w / 2 - 0.05, i / (turns * 2))]); prof.push([0.05, w / 2 - 0.04]);
  k.add(q, turned(prof, 16), seed % 2 ? M.darkSteel : M.copper, [0, 0, 0], [0, 0, Math.PI / 2]);
  return q;
}

/** A hand winch on a timber frame: drum, ratchet, two cranks. */
function winch(k, g, M, seed) {
  for (const s of [-1, 1]) { k.box(g, [0.14, 0.16, 1.9], M.timberDark, [s * 0.62, 0.08, 0]); k.strut(g, [s * 0.62, 0.12, 0.8], [s * 0.62, 1.18, 0.05], 0.075, M.timberDark, 8); k.strut(g, [s * 0.62, 0.12, -0.8], [s * 0.62, 1.18, -0.05], 0.075, M.timberDark, 8); k.box(g, [0.18, 0.26, 0.3], M.rusted, [s * 0.62, 1.1, 0]); }
  k.box(g, [1.4, 0.12, 0.14], M.timber, [0, 0.16, 0.86]); k.box(g, [1.4, 0.12, 0.14], M.timber, [0, 0.16, -0.86]);
  const prof = [[0.17, -0.5]]; for (let i = 0; i <= 16; i++) prof.push([0.23 + (i % 2 ? 0.018 : 0), -0.46 + i * 0.0575]); prof.push([0.17, 0.5]);
  k.add(g, turned(prof, 14), M.darkSteel, [0, 1.1, 0], [0, 0, Math.PI / 2]); k.cyl(g, [0.05, 0.05, 1.9, 12], M.darkSteel, [0, 1.1, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.box(g, [0.034, 0.09, 0.09], M.rusted, [0.5, 1.1 + Math.cos(a) * 0.36, Math.sin(a) * 0.36], [a + 0.4, 0, 0], false); } k.cyl(g, [0.34, 0.34, 0.05, 20], M.rusted, [0.5, 1.1, 0], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { const a = seed + s; k.box(g, [0.05, 0.5, 0.07], M.darkSteel, [s * 0.93, 1.1 + Math.cos(a) * 0.22, Math.sin(a) * 0.22], [a, 0, 0]); k.cyl(g, [0.035, 0.035, 0.3, 10], M.timber, [s * 1.08, 1.1 + Math.cos(a) * 0.43, Math.sin(a) * 0.43], [0, 0, Math.PI / 2]); }
}

/* ------------------------------------------------------------------ the rooms */

/** Where the wires reach a room, in its own frame: the thing they are made fast to is built there. */
const TIES = {
  's6-1': [[3.6, 10.6, CZ - 6.6]], 's6-2': [[0, 8.55, CZ]], 's6-3': [[0, 13.4, CZ]], 's6-4': [[8.95, 7.3, CZ - 2.2]], 's6-5': [[0, 11.35, CZ]],
  's6-7': [-2, -1.2, -0.4, 0.4, 1.2, 2].map((x, i) => [x, 11.25, CZ + (i % 2 ? 0.5 : -0.5)])
};

const ROOMS = {
  *'blasted-bole'(w, site) {
    const h = open(w, site); const { k, M, g } = h;
    const R = ROOM.r + 0.8, n = 24, gap = 0.235, span = TAU - 2 * gap, A = 4.35, B = 5.35;
    // Tallest behind and to the right, where the trunk held; on the left it was blown out to the height of a man's chest.
    const hole = a => smooth(A - 0.22, A + 0.1, a) * (1 - smooth(B - 0.1, B + 0.22, a));
    const top = a => { const c = Math.cos(a), s = Math.sin(a), rag = 1.5 * Math.pow(noise3(c * 3 + 9, 1.7, s * 3, 0x6c), 1.5) + 1.9 * Math.pow(noise3(c * 11, 4.2, s * 11, 0x6d), 3) + 0.8 * Math.pow(noise3(c * 30, 2, s * 30, 0x6e), 2); return lerp(5.5 + 5.2 * Math.exp(-(((a - 2.62) / 0.72) ** 2)) + 1.2 * Math.exp(-(((a - 0.9) / 0.4) ** 2)) + rag, 1.25 + rag * 0.35, hole(a)); };
    for (let i = 0; i < n; i++) {
      const a0 = gap + span * i / n, a1 = gap + span * (i + 1) / n;
      k.add(g, stumpWall({ r: R, thick: 1.1, a0, a1, top, seed: 0x61, fine: 0.33, capStart: i === 0, capEnd: i === n - 1, flare: a => 0.1 + 0.75 * smooth(gap + 0.35, gap + 0.85, Math.min(a, TAU - a)) }), M.burntV, [0, 0, CZ]).name = 'bole-wall';
      if (i % 2) yield;
    }
    h.colliders.push(...ring(28, R + 0.1, 2, () => {}));
    // The hole is closed with plate: a frame of posts, and sheets lapped and riveted over it from the outside.
    for (let i = 0; i <= 4; i++) { const a = lerp(A - 0.12, B + 0.12, i / 4); k.box(g, [0.26, 5.6, 0.24], M.timberDark, round(a, R - 0.62, 2.6), [0, a, 0]); }
    const studs = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const s = (i - 0.5 + (row % 2) * 0.5) / 4.4, a0 = lerp(A - 0.1, B + 0.02, s), a1 = a0 + 0.252, y0 = 1.0 + row * 1.52, y1 = y0 + 1.68, out = R + 0.1 + (row === 1 ? 0.03 : 0) + (i % 2) * 0.035, tw = (jag(row * 5 + i, 3) - 0.5) * 0.07;
      const P = (a, b) => { const q = lerp(a0, a1, a), y = lerp(y0, y1, b) + tw * (a - 0.5) * 3; return round(q, out + 0.05 * noise3(q * 5, y * 1.3, 2, 0x66), y); };
      k.add(g, sheet(P, 5, 2, 0.035, { U: 2.1, W: 1.68, off: [i * 0.7, row * 1.1] }), [M.rusted, M.armourDark, M.rusted, M.darkSteel][(row * 3 + i) % 4], [0, 0, 0]);
      for (const b of [0.05, 0.95]) for (let q = 0; q < 5; q++) { const p = P(0.05 + q * 0.225, b); studs.push([...p, p[0], 0, p[2] - CZ]); } for (const a of [0.05, 0.95]) for (let q = 1; q < 5; q++) { const p = P(a, q / 5); studs.push([...p, p[0], 0, p[2] - CZ]); }
    }
    studWall(k, g, M, studs, 0.04);
    yield;
    // The door: a lintel let into both jambs, an iron strap round each.
    log(k, g, [-2.7, 4.15, CZ + R], [2.7, 4.05, CZ + R + 0.05], 0.42, M.burntV, 0x6f, 16, 8); log(k, g, [-2.5, 4.9, CZ + R - 0.05], [2.45, 4.95, CZ + R], 0.36, M.burntV, 0x70, 14, 8);
    for (const s of [-1, 1]) k.box(g, [0.3, 4.0, 0.44], M.timberDark, [s * 1.92, 1.9, CZ + R - 0.35]);
    // The roof lies inside the ragged wall: three tie logs, boards fanned over them.
    for (const z of [-4.6, 0.6, 5.2]) { const half = Math.sqrt((R - 0.5) ** 2 - z * z); log(k, g, [-half, 5.15, CZ + z], [half, 5.25, CZ + z], 0.24, M.burntV, 0x72 + z, 12, 8); }
    fanRoof(k, g, { n: 30, r0: 0.4, r1: 8.1, y0: 7.0, y1: 5.55, mats: [M.timberDark, M.timber, M.timberDark], t: 0.1 }); k.cyl(g, [0.6, 0.66, 0.16, 18], M.rusted, [0, 7.05, CZ]);
    yield;
    // What the bolt threw out, sorted by weight along the back wall: a pan for each size, from the lightest to the whole.
    const rb = R - 1.35; for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i - 4) * 0.2, s = 0.62 + i * 0.075, [x, , z] = round(a, rb, 0);
      if (i < 8) k.box(g, [1.52, 0.09, 0.8], M.timber, round(a + 0.1, rb, 0.86), [0, a + 0.1, 0]); if (i % 2 === 0) k.box(g, [0.12, 0.84, 0.66], M.timberDark, [x, 0.42, z], [0, a, 0]);
      k.add(g, turned([[0.02, 0], [0.3 * s, 0.01], [0.4 * s, 0.1], [0.42 * s, 0.1], [0.32 * s, -0.02], [0.02, -0.03]], 13), i % 3 ? M.darkSteel : M.copper, [x, 0.95, z]);
      for (let q = 0; q < 4; q++) k.add(g, shard((0.16 + 0.1 * i) * (0.7 + 0.5 * jag(i * 5 + q)), 0.05 + 0.018 * i, 300 + i * 7 + q, 2, 3), M.burntV, [x + (jag(q + i, 5) - 0.5) * 0.3 * s, 0.98 + q * 0.018, z + (jag(q + i, 7) - 0.5) * 0.3 * s], [Math.PI / 2 - 0.12 - jag(q + i, 2) * 0.2, 0, jag(i * 3 + q, 9) * 6.28], false);
      h.colliders.push({ lx: x, lz: z, r: 0.6 });
    }
    yield;
    // A beam balance hung from the middle tie, one pan heavier.
    k.strut(g, [5.0, 5.2, CZ + 0.6], [5.0, 3.5, CZ + 0.6], 0.03, M.darkSteel, 8); { const q = new THREE.Group(); q.position.set(5.0, 3.42, CZ + 0.6); q.rotation.set(0, 0.6, 0.1); g.add(q); k.add(q, sheet((a, b) => [(a - 0.5) * 2.3, 0.02 + (b - 0.5) * (0.16 - 0.2 * Math.abs(a - 0.5)), 0.03], 10, 1, 0.06, { U: 2.3, W: 0.16 }), M.brass, [0, 0, 0]); for (const s of [-1, 1]) { for (const e of [-1, 0, 1]) k.strut(q, [s * 1.1, 0, 0], [s * 1.1 + e * 0.27, -1.2, e ? -0.14 : 0.3], 0.009, M.darkSteel, 5); k.add(q, turned([[0.02, 0], [0.24, 0.015], [0.33, 0.09], [0.31, 0.09], [0.02, 0.03]], 20), M.brass, [s * 1.1, -1.27, 0]); } k.cyl(q, [0.12, 0.13, 0.2, 14], M.darkSteel, [-1.1, -1.12, 0]); }
    // Splinters as long as a man stand where they fell.
    for (const [a, r, L, tilt, s] of [[1.35, 10.4, 3.4, 0.5, 1], [1.75, 11.0, 2.4, -0.7, 2], [2.35, 10.6, 4.2, 0.36, 3], [3.0, 10.9, 2.9, -0.45, 4], [3.55, 10.5, 3.8, 0.55, 5], [4.1, 11.0, 2.2, 0.8, 6]]) { const [x, , z] = round(a, r, 0); k.add(g, shard(L + 0.5, 0.55 + 0.1 * s, 340 + s), M.burntV, [x, -0.45, z], [tilt * 0.7, a + s, tilt * 0.5]); h.colliders.push({ lx: x, lz: z, r: 0.55 }); }
    k.box(g, [0.5, 0.4, 0.4], M.rusted, [3.6, 10.45, CZ - 6.6 - 0.3]);
    k.lamp(g, -2.6, 4.4, 1.8); k.lamp(g, 2.6, 4.3, 5.4, { intensity: 6, distance: 12 });
    yield;
    return finish(h);
  },

  *'dug-house'(w, site) {
    const h = open(w, site); const { k, M, g } = h;
    const S = 8, ap = 8.45, C = ap / Math.cos(Math.PI / S);
    const corner = i => { const a = (i + 0.5) / S * TAU; return [Math.sin(a) * C, CZ + Math.cos(a) * C]; };
    // Seven sides of burned logs, notched over one another at the corners; the eighth is the door.
    for (let i = 0; i < S - 1; i++) {
      const [x0, z0] = corner(i), [x1, z1] = corner(i + 1), ex = (x1 - x0) / Math.hypot(x1 - x0, z1 - z0) * 0.4, ez = (z1 - z0) / Math.hypot(x1 - x0, z1 - z0) * 0.4;
      for (let j = -(i % 2); j < 7; j++) { const y = 0.22 + j * 0.5 + (i % 2) * 0.24, r = 0.265 + jag(i * 9 + j) * 0.03; if (y > 3.5) continue; log(k, g, [x0 - ex, y, z0 - ez], [x1 + ex, y + 0.02, z1 + ez], r, j % 3 === 1 ? M.barkDarkV : M.burntV, 0x500 + i * 9 + j, 8, 4); }
      yield;
    }
    h.colliders.push(...ring(28, 8.6, 2, () => {}));
    // The front: jambs, a double lintel, and boards either side of the way in.
    { const [x0, z0] = corner(S - 1), [x1, z1] = corner(0); for (const s of [-1, 1]) { log(k, g, [s * 1.95, -0.3, CZ + ap + 0.05], [s * 1.95, 3.6, CZ + ap + 0.05], 0.3, M.burntV, 0x560 + s, 12, 8); yield* boards(k, g, [s * 2.2, z0], [s < 0 ? x0 : x1, z1], () => 3.55, { wide: 0.36, seed: 40 + s }); } log(k, g, [x0 + 0.1, 3.72, z0 + 0.05], [x1 - 0.1, 3.78, z1 + 0.05], 0.3, M.burntV, 0x565, 12, 8); }
    // Pitch heaped against the walls to the eaves, slumped as it lies, and logs laid up to hold it back from the door.
    const a0 = 0.34, a1 = TAU - 0.34;
    for (let i = 0; i < 8; i++) {
      const q0 = lerp(a0, a1, i / 8), q1 = lerp(a0, a1, (i + 1) / 8);
      const P = (a, b) => { const q = lerp(q0, q1, a), near = Math.min(q - a0, a1 - q), k1 = smooth(0, 0.35, near), n = noise3(Math.cos(q) * 4, b * 3, Math.sin(q) * 4, 0x9d), r = lerp(8.72, 11.5 + (n - 0.5) * 1.3 * k1 - 0.7 * (1 - k1), Math.pow(b, 0.85)), y = lerp(3.02, -1.0, Math.pow(b, 1.25 + 0.5 * n)) + 0.3 * (n - 0.5) * Math.sin(b * Math.PI); return round(q, r, y); };
      k.add(g, sheet((a, b) => P(a, 1 - b), 10, 7, 0.12, { U: 6.5, W: 4.6, off: [i * 6.5, 0] }), M.pitchRock, [0, 0, 0]).userData.phys = 'ground';
      yield;
    }
    h.colliders.push(...ring(30, 10.0, 3, () => {}), ...ring(32, 11.8, 5, () => {}));
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const y = 0.12 + j * 0.44, L = lerp(3.3, 0.7, j / 5), x = s * 3.18, z0 = CZ + ap - 0.15; log(k, g, [x, y, z0], [x + s * 0.16 * L, y - 0.03, z0 + L], 0.225, j % 2 ? M.burntV : M.barkDarkV, 0x580 + j + s, 8, 4); }
    for (const s of [-1, 1]) wall(h, [s * 3.25, CZ + ap], [s * 3.7, CZ + ap + 3], 0.4);
    yield;
    // The roof: split poles from the wall to an iron ring, and slabs of pitch on them, cracked and mossed.
    fanRoof(k, g, { n: 34, r0: 1.7, r1: 9.7, y0: 5.95, y1: 3.72, mats: [M.timberDark, M.burnt, M.timberDark], t: 0.13 });
    for (let i = 0; i < 18; i++) {
      const q0 = i / 18 * TAU, w0 = TAU / 18, lift = (i % 2) * 0.05;
      const P = (a, b) => { const q = q0 + (a - 0.02) * w0 * 1.03, r = lerp(10.15 + 0.35 * (noise3(Math.cos(q) * 6, 2, Math.sin(q) * 6, 0x21) - 0.5), 1.65, b); return round(q, r, lerp(3.86, 6.16, b) + lift + 0.16 * noise3(q * 3, b * 6, i, 0x22) + 0.1 * Math.sin(a * Math.PI)); };
      k.add(g, sheet(P, 3, 6, 0.16, { U: 3.2, W: 8.8, off: [i * 1.3, i * 0.7] }), M.pitchRock, [0, 0, 0]);
      if (i % 5 === 4) yield;
    }
    // A lantern over the ring: small panes of cast resin, an iron cap, the hearth's flue beside it.
    k.add(g, turned([[1.62, 5.72], [1.82, 5.72], [1.82, 6.25], [1.62, 6.25], [1.62, 5.72]], 28), M.rusted, [0, 0, CZ]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box(g, [0.12, 1.3, 0.12], M.timberDark, round(a, 1.66, 6.85), [0, a, 0]); k.box(g, [1.14, 1.06, 0.03], M.pane, round(a + TAU / 16, 1.54, 6.85), [0, a + TAU / 16, 0], false); k.box(g, [1.2, 0.07, 0.07], M.timberDark, round(a + TAU / 16, 1.57, 6.85), [0, a + TAU / 16, 0], false); }
    fanRoof(k, g, { n: 16, r0: 0.12, r1: 2.25, y0: 8.35, y1: 7.42, mats: [M.rusted, M.darkSteel], t: 0.05 }); k.cyl(g, [0.1, 0.16, 0.5, 14], M.darkSteel, [0, 8.5, CZ]);
    yield;
    // The hearth: a round of brick, coals, and a hood of iron that carries the heat up and out.
    const hz = CZ - 5.6, hx = 0;
    k.add(g, turned([[1.35, 0], [1.5, 0], [1.46, 0.62], [1.4, 0.66], [1.1, 0.66], [1.06, 0.4], [0.02, 0.36]], 30), M.brickwork, [hx, 0, hz]);
    k.add(g, sheet((a, b) => { const q = -a * TAU, r = b * 1.08; return [hx + Math.cos(q) * r, 0.5 + 0.12 * (1 - b * b) + 0.09 * noise3(Math.cos(q) * r * 5, 1, Math.sin(q) * r * 5, 4), hz + Math.sin(q) * r]; }, 26, 6, 0.02, { U: 4, W: 1.1 }), M.ember, [0, 0, 0], null, false);
    k.add(g, turned([[1.62, 2.05], [1.66, 2.0], [1.66, 2.18], [1.1, 2.9], [0.42, 3.5], [0.34, 3.7], [0.34, 7.3], [0.3, 7.3], [0.3, 3.6], [1.02, 2.84], [1.58, 2.12]], 30), M.rusted, [hx, 0, hz]);
    for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) k.strut(g, [hx + x, 0.3, hz + z * 0.55], [hx + x * 0.95, 2.1, hz + z * 0.9], 0.04, M.darkSteel, 8);
    k.add(g, turned([[0.62, 7.25], [0.1, 7.7], [0.08, 7.7], [0.6, 7.2]], 18), M.darkSteel, [hx, 0, hz]);
    h.colliders.push({ lx: hx, lz: hz, r: 1.6 });
    // Weights on springs, along a beam: a stiff one, a slack one, a light one, a heavy one, each with its own time.
    for (const s of [-1, 1]) {
      k.box(g, [0.2, 0.22, 5.6], M.timberDark, [s * 6.1, 3.42, CZ + 0.3]);
      for (const z of [-2.6, 3.1]) k.box(g, [0.18, 3.4, 0.18], M.timberDark, [s * 6.15, 1.7, CZ + z]);
      for (let i = 0; i < 5; i++) { const z = CZ - 1.9 + i * 1.08, r = 0.07 + jag(i + s * 3, 2) * 0.06, L = 0.7 + jag(i + s, 5) * 0.75, m = 0.12 + jag(i + s, 8) * 0.12; if (i === 2) yield; k.add(g, coil(r, L, 5 + (i * 3) % 5, 0.011 + 0.006 * (i % 3)), i % 2 ? M.brass : M.darkSteel, [s * 6.1, 3.32, z], null, false); k.cyl(g, [m, m * 1.04, m * 1.9, 18], i % 3 ? M.rusted : M.brass, [s * 6.1, 3.32 - L - m, z]); }
      wall(h, [s * 6.15, CZ - 2.7], [s * 6.15, CZ + 3.2], 0.35);
      yield;
    }
    k.lamp(g, -2.7, 4.35, 1.8, { intensity: 10 }); k.lamp(g, 2.6, 4.2, 5.2, { intensity: 7, distance: 12 });
    yield;
    return finish(h);
  },

  *'pole-lodge'(w, site) {
    const h = open(w, site); const { k, M, g } = h;
    const n = 30, rb = 8.95, H = 12.3, radius = y => rb * (1 - y / H) + 0.1;
    // The poles: burned trunks of young trees, each leaned past the middle, so that they cross and lock.
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * TAU, L = 1.12 + jag(i, 3) * 0.13, off = 0.16, ax = Math.sin(a + off), az = Math.cos(a + off), low = Math.cos(a) > 0.968;
      const foot = [Math.sin(a) * rb, -0.35, CZ + Math.cos(a) * rb], cross = [-ax * 0.32, H, CZ - az * 0.32], end = foot.map((v, j) => v + (cross[j] - v) * L), from = low ? foot.map((v, j) => v + (cross[j] - v) * 0.31) : foot;
      const m = limb({ M, own: k.own, t4: true }, from, end, 0.21, 0.075, i % 3 ? M.burntV : M.barkDarkV, { seed: 0x800 + i, cols: 7, rows: 6, depth: 0.03 }); m.castShadow = m.receiveShadow = w.t4; g.add(m);
      if (i % 5 === 4) yield;
    }
    h.colliders.push(...ring(28, rb - 0.25, 2, () => {}));
    // Bark in courses, each sheet lapped over the one below; high on one side a few have blown away.
    for (const [j, [y0, y1, m]] of [[-0.15, 2.5, 17], [2.2, 4.9, 15], [4.55, 7.0, 12], [6.65, 8.8, 9], [8.45, 10.2, 7]].entries()) {
      for (let i = 0; i < m; i++) {
        const a = (i + (j % 2) * 0.5) / m * TAU, da = TAU / m, mid = a + da / 2, door = Math.cos(mid) > (j === 0 ? 0.9 : j === 1 ? 0.93 : 2); if (door || (j === 3 && i === 2) || (j === 4 && (i === 1 || i === 2))) continue;
        const lift = 0.27 + j * 0.03 + (i % 2) * 0.07, curl = 0.1 + 0.14 * jag(i + j * 7, 4), lo = y0 - 0.22 * jag(i, 6 + j), up = y1 + 0.12 * jag(i, 3 + j);
        const P = (u, v) => { const q = a + (u * 1.12 - 0.06) * da, y = lerp(lo + 0.16 * noise3(q * 7, j, 1, 0x83), up, v), e = Math.abs(u - 0.5) * 2; return round(q, radius(y) + lift + curl * e ** 4 * (1 - v * 0.6) + 0.09 * noise3(q * 6, y * 1.2, j, 0x84), y); };
        k.add(g, sheet(P, 5, 3, 0.05, { U: da * radius((y0 + y1) / 2) * 1.1, W: (y1 - y0) * 1.25, off: [i * 1.3 + j, j * 0.9], shade: (u, v) => (0.6 + 0.4 * smooth(0, 0.3, v)) * (0.8 + 0.2 * noise3(u * 4, v * 3, i, 0x85)) }), (i * 7 + j) % 5 === 0 ? M.barkV : (i * 3 + j) % 4 === 0 ? M.barkDarkV : M.burntV, [0, 0, 0]).name = 'bark';
        if (i % 8 === 7) yield;
      }
      yield;
    }
    yield;
    // Hoops inside, bound to the poles; the binding at the crossing; the cover that shuts the smoke hole.
    for (const y of [3.0, 6.0, 8.6]) hoop(k, g, site, radius(y) - 0.12, 0.07, M.timberDark, y, 4, 36);
    for (let i = 0; i < 6; i++) k.add(g, new THREE.TorusGeometry(0.62 - i * 0.03, 0.045, 4, 14), M.sack, [0, 11.75 + i * 0.08, CZ], [Math.PI / 2 + (jag(i) - 0.5) * 0.12, 0, 0]);
    k.add(g, sheet((a, b) => { const q = -a * TAU; return [Math.cos(q) * b * 1.35, 10.75 + 0.18 * (1 - b) + 0.05 * Math.sin(q * 3), CZ + Math.sin(q) * b * 1.35]; }, 18, 3, 0.05, { U: 5, W: 1.4 }), M.barkDark, [0, 0, 0]);
    // The way in: two posts and a lintel under a hood of bark.
    for (const s of [-1, 1]) log(k, g, [s * 1.95, -0.3, CZ + 8.55], [s * 1.88, 3.75, CZ + 7.3], 0.2, M.burntV, 0x860 + s, 12, 8);
    log(k, g, [-2.5, 3.72, CZ + 7.35], [2.5, 3.78, CZ + 7.35], 0.23, M.burntV, 0x862, 12, 8);
    k.add(g, sheet((a, b) => { const x = (a - 0.5) * 4.7; return [x, 4.3 - 0.26 * Math.abs(x) ** 1.25 * 0.6 - 0.62 * b, CZ + 6.9 + b * 2.1]; }, 12, 5, 0.06, { U: 4.7, W: 2.2 }), M.barkDark, [0, 0, 0]);
    for (const s of [-1, 1]) k.strut(g, [s * 1.95, 2.7, CZ + 7.75], [s * 1.95, 3.1, CZ + 8.9], 0.05, M.timberDark, 8);
    yield;
    // Charcoal, in sacks and loose; and thirteen rods of it set up in a rack, no two burned alike.
    for (const [x, z, lvl, s] of [[-5.9, -1.2, 0, 1], [-5.4, -0.55, 0, 2], [-6.1, -0.2, 0, 3], [-5.5, 0.3, 0, 4], [-6.2, 0.8, 0, 5], [-5.7, 1.3, 0, 6], [-5.75, -0.75, 1, 7], [-5.85, 0.35, 1, 8], [-5.1, 1.05, 0, 9]]) sack(k, g, M, [x, lvl * 0.56, CZ + z], s, 1.12);
    h.colliders.push({ lx: -5.7, lz: CZ, r: 1.35 }, { lx: -5.8, lz: CZ + 1.2, r: 0.9 });
    for (const s of [-1, 1]) k.box(g, [0.14, 2.7, 0.5], M.timberDark, round(Math.PI + s * 0.42, 6.55, 1.35), [0, Math.PI + s * 0.42, 0]);
    for (const y of [0.35, 1.45, 2.55]) k.add(g, bentBeam(Array.from({ length: 9 }, (_, i) => round(Math.PI + lerp(-0.46, 0.46, i / 8), 6.55, y)), 0.14, 0.34, [0, 1, 0], y * 9), M.timber, [0, 0, 0]);
    for (let i = 0; i < 13; i++) { const a = Math.PI + (i - 6) * 0.062, q = 0.09 + 0.012 * (i % 3); k.add(g, trunkGeometry(q, q * 1.1, 2.1 + jag(i, 4) * 0.6, { seed: 0x870 + i, flare: 0, cols: 10, rows: 8, depth: 0.03, bottom: true, broken: 0.12 }), i === 6 ? M.brass : M.burntV, round(a, 6.3, 1.4 + jag(i, 4) * 0.28)); }
    for (let a = -0.45; a <= 0.46; a += 0.15) { const [x, , z] = round(Math.PI + a, 6.5, 0); h.colliders.push({ lx: x, lz: z, r: 0.5 }); }
    // The wires come down inside from the crossing to a drum by the wall.
    for (let i = 0; i < 6; i++) k.add(g, ropeGeometry([(i - 2.5) * 0.14, 10.6, CZ], [5.3 + (i - 2.5) * 0.07, 1.35, CZ - 2.1 + (i - 2.5) * 0.12], 0.012, 0.25, { steps: 8, seg: 4 }), M.copper, [0, 0, 0], null, false);
    { const q = new THREE.Group(); q.position.set(5.5, 0, CZ - 2.2); q.rotation.y = 0.5; g.add(q); winch(k, q, M, 0.7); h.colliders.push({ lx: 5.5, lz: CZ - 2.2, r: 1.15 }); }
    k.lamp(g, -2.5, 4.4, 1.8, { intensity: 10 }); k.lamp(g, 2.4, 4.3, 4.6, { intensity: 7, distance: 12 });
    yield;
    return finish(h);
  },

  *'horn-house'(w, site) {
    const h = open(w, site); const { k, M, g } = h;
    const R = ROOM.r + 0.75, n = 16, da = TAU / n, studs = [], skins = [M.rusted, M.armourDark, M.darkSteel, M.rusted, M.armourDark];
    for (let i = 0; i < 8; i++) k.add(g, turned([[R + 0.32, -0.4], [R + 0.32, 0.42], [R + 0.2, 0.5], [R - 0.3, 0.5], [R - 0.34, -0.4]], 8, (TAU - 0.5) / 8).rotateY(0.25 + (TAU - 0.5) * i / 8), M.brickwork, [0, 0, CZ]);
    // Three courses of plate, breaking joint; two plates are left out for the door.
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < n; i++) {
        const a0 = (i + (row % 2) * 0.5) * da - da / 2, mid = a0 + da / 2, y0 = 0.45 + row * 1.56, y1 = y0 + 1.66, out = R + (row % 2) * 0.04; if (row < 2 && Math.cos(mid) > 0.972) continue;
        // Cut back to the door's frame where a plate would reach into it.
        let q0 = a0 - 0.01, q1 = a0 + da + 0.01; const cut = 0.232; if (row < 2) { const s = Math.atan2(Math.sin(mid), Math.cos(mid)); if (s > 0 && s < 0.7) q0 = Math.max(q0, cut); if (s < 0 && s > -0.7) { const e = Math.atan2(Math.sin(q1), Math.cos(q1)); if (e > -cut) q1 -= e + cut; } }
        const P = (a, b) => { const q = lerp(q0, q1, a), y = lerp(y0, y1, b); return round(q, out + 0.045 * (noise3(q * 5, y * 1.1, row, 0x91) - 0.5) + (a > 0.96 ? 0.03 : 0), y); };
        k.add(g, sheet(P, 5, 2, 0.045, { U: (q1 - q0) * R, W: 1.66, off: [i * 0.9 + row, row * 0.77] }), skins[(i * 2 + row * 3) % 5], [0, 0, 0]);
        for (const b of row === 2 ? [0.035, 0.965] : [0.035]) for (let q = 0; q < 7; q++) { const p = P(0.03 + q * 0.154, b); studs.push([...p, p[0], 0, p[2] - CZ]); } for (let q = 1; q < 7; q++) { const p = P(0.03, q / 7); studs.push([...p, p[0], 0, p[2] - CZ]); }
      }
      yield;
    }
    studWall(k, g, M, studs, 0.042);
    h.colliders.push(...ring(28, R, 2, () => {}));
    // Ribs inside, a ring beam on them, the rail the dome runs on.
    for (let i = 0; i < n; i++) { const a = i * da + da / 2; if (Math.cos(a) > 0.97) continue; k.box(g, [0.14, 4.8, 0.2], M.timberDark, round(a, R - 0.22, 2.6), [0, a, 0]); }
    for (const [y, r, t, m] of [[5.05, R - 0.2, 0.17, M.timberDark], [5.3, R - 0.12, 0.09, M.steel]]) hoop(k, g, site, r, t, m, y);
    // The door: an iron frame, proud of the plates, and a canopy.
    for (const s of [-1, 1]) { k.box(g, [0.26, 3.75, 0.5], M.darkSteel, [s * 2.02, 1.87, CZ + R - 0.12]); h.colliders.push({ lx: s * 2.05, lz: CZ + R - 0.1, r: 0.35 }); }
    k.box(g, [4.4, 0.32, 0.56], M.darkSteel, [0, 3.76, CZ + R - 0.1]); k.add(g, sheet((a, b) => { const x = (a - 0.5) * 4.9; return [x, 4.24 - 0.3 * b - 0.05 * Math.cos(x * 7) * 0.4, CZ + R + 0.05 + b * 1.3]; }, 24, 2, 0.02, { U: 4.9, W: 1.3 }), M.sheet, [0, 0, 0]); for (const s of [-1, 1]) k.strut(g, [s * 2.1, 3.1, CZ + R + 0.15], [s * 2.2, 3.86, CZ + R + 1.2], 0.035, M.darkSteel, 8);
    yield;
    // Below the dome: the sound comes down one pipe from the pivot to two ear cups on the right, where a listener sits.
    k.pipe(g, [[0, 7.5, CZ], [0, 6.1, CZ], [3.9, 5.0, CZ - 1.6], [5.4, 3.3, CZ - 1.9], [5.4, 1.75, CZ - 1.9]], 0.1, M.copper); for (const [p, d] of [[[1.9, 5.55, CZ - 0.78], [3.9, -1.1, -1.6]], [[5.4, 2.6, CZ - 1.9], [0, 1, 0]]]) k.flange(g, p, d, 0.1, M.brass);
    for (const s of [-1, 1]) { k.pipe(g, [[5.4, 1.75, CZ - 1.9], [5.2, 1.66, CZ - 1.9 + s * 0.3], [4.95, 1.7, CZ - 1.9 + s * 0.42]], 0.045, M.copper); horn(k, g, M, 0.24, 0.045, 0.13, { seg: 16, bands: 0 }).position.set(4.95, 1.7, CZ - 1.9 + s * 0.42); }
    k.box(g, [0.5, 0.08, 1.5], M.timber, [4.5, 0.62, CZ - 1.9]); for (const s of [-1, 1]) k.box(g, [0.4, 0.6, 0.09], M.timberDark, [4.5, 0.3, CZ - 1.9 + s * 0.6]); k.box(g, [0.22, 1.7, 0.22], M.timberDark, [5.55, 0.85, CZ - 1.9]);
    h.colliders.push({ lx: 5.1, lz: CZ - 2.5, r: 0.75 }, { lx: 5.1, lz: CZ - 1.4, r: 0.75 });
    // On the left the gear that turns the dome: a wheel, its pinion shaft up the wall, a crank.
    { const z = CZ - 0.8, x = -6.4; k.cyl(g, [0.05, 0.05, 4.6, 12], M.darkSteel, [x, 3.0, z]); k.cyl(g, [0.7, 0.7, 0.12, 30], M.rusted, [x, 1.15, z]); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; k.box(g, [0.075, 0.12, 0.1], M.rusted, [x + Math.sin(a) * 0.74, 1.15, z + Math.cos(a) * 0.74], [0, a, 0], false); } k.cyl(g, [0.2, 0.2, 0.3, 14], M.darkSteel, [x + 0.95, 1.15, z]); k.cyl(g, [0.04, 0.04, 0.9, 10], M.darkSteel, [x + 0.95, 1.5, z]); k.box(g, [0.62, 0.05, 0.08], M.darkSteel, [x + 1.2, 1.94, z]); k.cyl(g, [0.045, 0.045, 0.26, 12], M.timber, [x + 1.47, 2.08, z]); k.box(g, [2.4, 0.2, 0.5], M.timberDark, [x + 0.4, 0.86, z]); for (const q of [-0.6, 1.4]) k.box(g, [0.2, 0.8, 0.44], M.timberDark, [x + q, 0.4, z]); k.cyl(g, [0.3, 0.3, 0.24, 18], M.rusted, [x, 5.0, z]); h.colliders.push({ lx: x, lz: z, r: 0.85 }, { lx: x + 1.1, lz: z, r: 0.75 }); }
    // The bracket the wire is tied to, on the drum's flank.
    k.box(g, [0.16, 3.0, 0.2], M.timberDark, [R + 0.2, 5.9, CZ - 2.2 + 0.0]); k.box(g, [0.3, 0.12, 0.3], M.rusted, [R + 0.2, 7.3, CZ - 2.2]); k.box(g, [0.5, 0.14, 0.26], M.rusted, [R - 0.0, 4.7, CZ - 2.2]);
    k.lamp(g, -2.6, 4.5, 1.8, { intensity: 10 }); k.lamp(g, 2.7, 4.4, 5.3, { intensity: 7, distance: 12 });
    yield;
    const dome = yield* buildDome(k, M, R);
    dome.position.set(0, 0, CZ); g.add(dome);
    const out = finish(h); out.dome = dome.userData.spin;
    return out;
  },

  *'harp-house'(w, site) {
    const h = open(w, site); const { k, M, g } = h;
    const H = 7.2, r1 = 8.95, turn = 0.92, n = 30, waist = y => { const t = y / H, c = Math.cos(turn), x = 1 - t + t * c, z = t * Math.sin(turn); return r1 * Math.hypot(x, z); };
    // Two rounds of straight poles, one twisted each way. Together they draw in at the waist and cannot fall in either direction.
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = (i + (s > 0 ? 0 : 0.5)) / n * TAU, R = r1 + s * 0.11, foot = round(a, R, -0.3), top = round(a + s * turn, R, H + 0.15), at = t => foot.map((v, j) => v + (top[j] - v) * t);
      let t0 = 0; for (let t = 0; t < 0.52; t += 0.02) { const p = at(t); if (Math.abs(p[0]) < 2.15 && p[2] > CZ && p[1] < 3.62) t0 = Math.max(t0, t + 0.02); } if (t0 && t0 < 0.5) { const y = at(t0)[1]; if (y < 3.6) t0 += (3.62 - y) / (H + 0.45); }
      const m = limb({ M, own: k.own, t4: true }, at(t0), top, 0.1, 0.075, (i + (s > 0)) % 4 === 0 ? M.burntV : M.barkDarkV, { seed: 0xa00 + i * 2 + s, cols: 6, rows: 5, depth: 0.02 }); m.castShadow = m.receiveShadow = w.t4; g.add(m);
      if (i % 12 === 11) yield;
    }
    h.colliders.push(...ring(28, r1 - 0.1, 2, () => {}));
    for (let i = 0; i < n; i++) for (const [q, y] of [[0, 3.6], [0.5, 1.62], [0.5, 5.6]]) { const a = (i + q + 0.25) / n * TAU + (q ? 0 : turn * 0) , p = round(a + (y > 3 && y < 4 ? 0 : 0), waist(y), y); if (y < 3.7 && Math.abs(p[0]) < 2.3 && p[2] > CZ) continue; if (i % 2 && q) continue; k.add(g, new THREE.TorusGeometry(0.15, 0.034, 3, 7), M.sack, p, [0.2, a, 0.4], false); }
    // The sill, the wheel at the top, and the door's own frame.
    for (let i = 0; i < 8; i++) k.add(g, new THREE.TorusGeometry(r1, 0.16, 6, 6, (TAU - 0.46) / 8).rotateZ(Math.PI / 2 + 0.23 + (TAU - 0.46) * i / 8), M.timberDark, [0, 0.12, CZ], [Math.PI / 2, 0, 0]);
    for (const r of [r1 - 0.24, r1 + 0.26]) k.add(g, turned([[r - 0.07, H - 0.02], [r + 0.07, H - 0.02], [r + 0.07, H + 0.2], [r - 0.07, H + 0.2], [r - 0.07, H - 0.02]], 60), M.timber, [0, 0, CZ], [0, -Math.atan2(site.face[0], site.face[1]), 0]);
    for (const s of [-1, 1]) { k.box(g, [0.3, 3.7, 0.34], M.timberDark, [s * 2.05, 1.75, CZ + 8.42]); h.colliders.push({ lx: s * 2.1, lz: CZ + 8.4, r: 0.36 }); } k.box(g, [5.0, 0.34, 0.38], M.timberDark, [0, 3.72, CZ + 8.3]);
    yield;
    // Split boards woven behind the poles, waist high at the sides and higher at the back.
    for (let i = 0; i < 40; i++) { const a = 0.36 + (TAU - 0.72) * (i + 0.5) / 40, da = (TAU - 0.72) / 40, tall = 1.5 + 1.5 * smooth(1.2, 2.6, Math.min(a, TAU - a)) + 0.12 * jag(i, 5), P = (u, v) => { const y = lerp(0.12, tall, v), q = a + (u - 0.5) * da * 1.05; return round(q, waist(y) - 0.26 - (i % 2) * 0.05, y); }; k.add(g, sheet(P, 1, 3, 0.035, { U: 0.2, W: tall, off: [0.124 + 0.2227 * (i % 9), jag(i) * 5] }), i % 3 ? M.timber : M.timberDark, [0, 0, 0]); if (i % 14 === 13) yield; }
    // The roof: spokes from the wheel up to a hub, shingles in three courses, wide eaves.
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.strut(g, round(a, r1 + 0.7, H - 0.02), round(a, 0.4, 10.2), 0.085, M.timberDark, 9); }
    k.cyl(g, [0.42, 0.42, 1.3, 18], M.timberDark, [0, 10.1, CZ]); hoop(k, g, site, 4.6, 0.1, M.timber, 8.62, 7, 40);
    for (const [q, a0, a1, y0, y1] of [[44, 6.6, 10.4, 8.42, 7.12], [32, 3.2, 6.95, 9.55, 8.27], [20, 0.35, 3.5, 10.55, 9.42]]) { fanRoof(k, g, { n: q, r0: a0, r1: a1, y0, y1, mats: [M.burnt, M.timberDark, M.burnt, M.barkDark, M.burnt], t: 0.09, turn: q }); yield; }
    k.add(g, turned([[0.5, 10.45], [0.2, 10.9], [0.09, 11.1], [0.07, 11.6], [0.13, 11.7], [0.02, 11.85]], 16), M.rusted, [0, 0, CZ]);
    // The strings, in banks against the back wall: one alone, a pair, three, four, five, evenly set within each.
    const strings = [], r2 = 6.85;
    for (const y of [0.95, 6.3]) k.add(g, bentBeam(Array.from({ length: 17 }, (_, i) => round(Math.PI + lerp(-1.02, 1.02, i / 16), r2, y)), 0.3, 0.26, [0, 1, 0], y * 7), y < 2 ? M.timberDark : M.timber, [0, 0, 0]);
    for (const s of [-1, 0, 1]) { const a = Math.PI + s * 0.98; if (s) k.box(g, [0.26, 6.2, 0.3], M.timberDark, round(a, r2, 3.2), [0, a, 0]); }
    [1, 2, 3, 4, 5].forEach((m, b) => { const mid = Math.PI + (b - 2) * 0.36; for (let i = 0; i < m; i++) strings.push(mid + (i - (m - 1) / 2) * 0.044); });
    strings.forEach((a, i) => { k.strut(g, round(a, r2 - 0.02, 1.05), round(a, r2 - 0.02, 6.2), 0.017, i % 2 ? M.brass : M.copper, 5); k.cyl(g, [0.022, 0.03, 0.2, 10], M.darkSteel, round(a, r2 - 0.2, 6.3), [Math.PI / 2, a, 0, 'YXZ'], false); k.cyl(g, [0.03, 0.03, 0.09, 10], M.brass, round(a, r2 - 0.02, 1.12), null, false); });
    for (let q = -1; q <= 1.01; q += 0.13) { const [x, , z] = round(Math.PI + q, r2, 0); h.colliders.push({ lx: x, lz: z, r: 0.42 }); }
    // A mallet and spare strings by the door; a stool.
    { const q = spool(k, g, M, 0.42, 0.5, 5); q.position.set(5.9, 0.42, CZ + 3.2); q.rotation.y = 0.7; const p = spool(k, g, M, 0.36, 0.44, 8); p.position.set(5.5, 0.36, CZ + 4.2); p.rotation.y = 1.6; h.colliders.push({ lx: 5.7, lz: CZ + 3.6, r: 0.95 }); }
    k.lamp(g, -2.6, 4.6, 1.8, { intensity: 10 }); k.lamp(g, 2.6, 4.5, 5.2, { intensity: 7, distance: 12 });
    yield;
    return finish(h);
  },

  *'wire-loft'(w, site) {
    const h = open(w, site); const { k, M, g } = h;
    const S = 8, ap = 8.45, C = ap / Math.cos(Math.PI / S), half = C * Math.sin(Math.PI / S), studs = [];
    for (let i = 0; i < S; i++) {
      const a = i / S * TAU, side = new THREE.Group(); side.position.set(Math.sin(a) * ap, 0, CZ + Math.cos(a) * ap); side.rotation.y = a; g.add(side);
      // A post at the corner, squared from a burned trunk, a brace each way under the plate.
      const ca = (i + 0.5) / S * TAU; k.box(g, [0.38, 5.5, 0.38], M.timberDark, round(ca, C - 0.06, 2.4), [0, ca, 0]); k.box(g, [0.5, 0.14, 0.5], M.rusted, round(ca, C - 0.06, 0.55), [0, ca, 0], false);
      k.box(side, [2 * half + 0.1, 0.32, 0.3], M.timberDark, [0, 5.0, 0]);
      for (const s of [-1, 1]) k.strut(side, [s * (half - 0.15), 4.0, 0], [s * (half - 1.05), 4.9, 0], 0.08, M.timberDark, 8);
      if (i === 0) { for (const s of [-1, 1]) { k.box(side, [0.28, 4.9, 0.3], M.timberDark, [s * 2.0, 2.4, 0]); yield* boards(k, side, [s * 2.16, 0], [s * (half - 0.1), 0], () => 4.88, { wide: 0.3, seed: 60 + s, M }); } continue; }
      // Plate to the height of a table, a sill, and above it openings all the way along, shutters propped up outside.
      for (let q = 0; q < 3; q++) { const x0 = -half + 0.14 + q * (2 * half - 0.28) / 3, x1 = x0 + (2 * half - 0.28) / 3 + 0.05, P = (u, v) => [lerp(x0, x1, u), lerp(-0.05, 1.18, v), 0.1 + (q % 2) * 0.03 + 0.03 * noise3(u * 2 + q, v * 2, i, 0xb1)]; k.add(side, sheet(P, 5, 3, 0.03, { U: 2.3, W: 1.23, off: [i + q * 0.8, i * 0.4] }), [M.rusted, M.armourDark, M.darkSteel][(i + q) % 3], [0, 0, 0]); for (const v of [0.94]) for (let e = 0; e < 9; e++) { const [x, y, z] = P(0.05 + e * 0.11, v); studs.push([Math.sin(a) * (ap + z) + Math.cos(a) * x, y, CZ + Math.cos(a) * (ap + z) - Math.sin(a) * x, Math.sin(a), 0, Math.cos(a)]); } }
      k.box(side, [2 * half - 0.2, 0.12, 0.46], M.timber, [0, 1.24, 0.02]);
      for (let q = 0; q <= 4; q++) slat(k, side, [0.14, 3.6, 0.16], M.timberDark, [lerp(-half + 0.28, half - 0.28, q / 4), 3.08, 0], null, true);
      k.box(side, [2 * half - 0.3, 0.1, 0.12], M.timber, [0, 3.72, 0]);
      for (let q = 0; q < 4; q++) { const x = lerp(-half + 0.28, half - 0.28, (q + 0.5) / 4), open = jag(i * 5 + q, 3) < 0.84, s = new THREE.Group(); s.position.set(x, 3.7, 0.12); s.rotation.x = open ? -1.1 - jag(i + q, 6) * 0.2 : -0.03; side.add(s); const W = (2 * half - 0.56) / 4 - 0.17; for (let e = 0; e < 2; e++) board(k, s, [W / 2 - 0.012, 2.3, 0.045], (e + q + i) % 2 ? M.timber : M.timberDark, [(e - 0.5) * W / 2, -1.16, 0], i * 40 + q * 5 + e, null, 0.3); for (const y of [-0.35, -1.95]) slat(k, s, [W - 0.06, 0.11, 0.04], M.timberDark, [0, y, 0.045]); if (open) k.strut(side, [x, 1.35, 0.2], [x, 2.62, 1.9], 0.025, M.darkSteel, 6); }
      yield* boards(k, side, [-half + 0.2, 0.02], [half - 0.2, 0.02], () => 4.9, { foot: () => 3.78, wide: 0.55, seed: 80 + i, M });
      yield;
    }
    studWall(k, g, M, studs, 0.034);
    h.colliders.push(...ring(28, 8.75, 2, () => {}));
    // The roof: ribbed iron on rafters, open at the middle under a cabin for the pulleys.
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; k.strut(g, round(a, 9.5, 4.85), round(a, 2.3, 7.75), 0.1, M.timberDark, 8); }
    for (const [q, a0, a1, y0, y1] of [[30, 5.6, 10.3, 6.72, 4.98], [20, 2.35, 5.9, 8.0, 6.68]]) fanRoof(k, g, { n: q, r0: a0, r1: a1, y0, y1, mats: [M.sheet, M.rusted, M.sheet, M.sheet], t: 0.035, turn: 0.1 });
    yield;
    k.add(g, turned([[2.2, 7.6], [2.5, 7.6], [2.5, 8.2], [2.2, 8.2], [2.2, 7.6]], 8), M.timberDark, [0, 0, CZ], [0, Math.PI / 8, 0]);
    for (const [x, z] of [[-2.1, -1.2], [2.1, -1.2], [-2.1, 1.2], [2.1, 1.2]]) { k.box(g, [0.3, 3.8, 0.3], M.timberDark, [x, 9.5, CZ + z]); }
    for (const z of [-1.2, 1.2]) { k.box(g, [5.0, 0.3, 0.26], M.timberDark, [0, 11.3, CZ + z]); k.box(g, [5.0, 0.2, 0.2], M.timber, [0, 9.2, CZ + z]); for (const s of [-1, 1]) k.strut(g, [s * 2.1, 9.2, CZ + z], [0, 11.2, CZ + z], 0.07, M.timberDark, 8); }
    for (const s of [-1, 1]) k.box(g, [0.24, 0.26, 2.9], M.timberDark, [s * 2.1, 11.05, CZ]);
    k.add(g, sheet((a, b) => [(a - 0.5) * 6.2, 13.2 - 0.02 * Math.cos(a * 60) - Math.abs(b - 0.5) * 2.3, CZ - (b - 0.5) * 4.6], 40, 2, 0.03, { U: 6.2, W: 5.2 }), M.sheet, [0, 0, 0]);
    for (const s of [-1, 1]) { k.box(g, [0.24, 2.0, 0.24], M.timberDark, [s * 2.1, 12.1, CZ]); for (const e of [-1, 1]) k.strut(g, [s * 2.1, 13.0, CZ], [s * 2.1, 12.05, CZ + e * 1.95], 0.07, M.timberDark, 8); }
    // Six pulleys on one shaft; each wire comes in over its own, down through the roof, and hangs in the rack with a weight on its end.
    k.cyl(g, [0.055, 0.055, 4.4, 12], M.darkSteel, [0, 10.7, CZ], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) k.box(g, [0.14, 0.7, 0.2], M.rusted, [s * 2.1, 10.85, CZ]);
    const zr = CZ - 5.7;
    TIES['s6-7'].forEach(([x], i) => {
      k.add(g, turned([[0.06, -0.06], [0.5, -0.07], [0.56, -0.08], [0.5, 0], [0.56, 0.08], [0.5, 0.07], [0.06, 0.06]], 26), M.rusted, [x, 10.7, CZ], [0, 0, Math.PI / 2]);
      const X = x * 1.25, low = 1.7 + 1.9 * jag(i, 7), m = 0.13 + 0.02 * (i % 3);
      k.strut(g, [x, 11.2, CZ], TIES['s6-7'][i], 0.014, M.copper, 5); k.strut(g, [x, 10.7, CZ - 0.51], [X, 5.0, zr], 0.014, M.copper, 5); k.strut(g, [X, 5.0, zr], [X, low, zr], 0.014, M.copper, 5);
      k.cyl(g, [0.12, 0.12, 0.08, 18], M.brass, [X, 4.98, zr + 0.05], [Math.PI / 2, 0, 0], false); k.cyl(g, [m, m * 1.05, 0.44 + 0.1 * (i % 3), 18], i % 2 ? M.rusted : M.darkSteel, [X, low - 0.2, zr]); k.box(g, [0.16, 0.1, 0.012], M.brass, [X, low + 0.42, zr + 0.02], null, false);
    });
    yield;
    for (const s of [-1, 1]) { k.box(g, [0.24, 5.3, 0.3], M.timberDark, [s * 3.1, 2.6, zr]); k.strut(g, [s * 3.1, 0.2, zr + 0.95], [s * 3.1, 2.4, zr + 0.1], 0.08, M.timberDark, 8); }
    for (const [y, t] of [[5.14, 0.28], [0.9, 0.22]]) k.box(g, [6.6, t, 0.3], M.timber, [0, y, zr]); k.box(g, [6.4, 0.07, 0.5], M.timber, [0, 1.05, zr]);
    h.colliders.push({ lx: 0, lz: zr, hw: 3.4, hd: 0.5 });
    // Horns on the sills, one to a side, each looking its own way; a chart table and its stool.
    for (const i of [2, 6]) { const a = i / S * TAU, q = horn(k, g, M, 1.25, 0.05, 0.34, { seg: 20, bands: 2 }); q.position.set(...round(a, ap - 0.55, 1.75)); q.rotation.y = a; k.cyl(g, [0.04, 0.07, 0.42, 12], M.darkSteel, round(a, ap - 0.2, 1.5)); }
    k.box(g, [1.0, 0.08, 2.2], M.timber, [-6.0, 0.92, CZ + 2.6]); for (const z of [-0.9, 0.9]) k.box(g, [0.8, 0.9, 0.1], M.timberDark, [-6.0, 0.45, CZ + 2.6 + z]); k.box(g, [0.7, 0.012, 1.0], M.sack, [-6.0, 0.972, CZ + 2.5], [0, 0.1, 0], false); k.cyl(g, [0.05, 0.05, 0.9, 12], M.sack, [-5.8, 1.01, CZ + 3.3], [Math.PI / 2, 0, 0.1]);
    h.colliders.push({ lx: -6.0, lz: CZ + 2.1, r: 0.75 }, { lx: -6.0, lz: CZ + 3.1, r: 0.75 });
    k.lamp(g, -2.6, 4.5, 1.8, { intensity: 10 }); k.lamp(g, 2.6, 4.4, 5.2, { intensity: 7, distance: 12 });
    yield;
    return finish(h);
  }
};

/** The horn house's dome: gores of plate on a ring of wheels, one left out for the horn. It turns about its own middle. */
function* buildDome(k, M, R) {
  const dome = new THREE.Group(); dome.name = 'horn-dome'; dome.userData.mover = true;
  const g = new THREE.Group(); dome.add(g);
  const n = 18, da = TAU / n, rise = 3.7, y0 = 5.52, studs = [];
  const P = q0 => (a, b) => { const q = q0 + a * da * 1.05, t = b * Math.PI / 2 * 0.93, r = (R + 0.12) * Math.cos(t); return [Math.sin(q) * r, y0 + rise * Math.sin(t) + 0.03 * noise3(q * 6, b * 7, 1, 0xd1) + (a > 0.95 ? 0.03 : 0), Math.cos(q) * r]; };
  for (let i = 0; i < n; i++) {
    const q0 = i * da - da / 2; if (i === 0) continue; const S = P(q0);
    k.add(g, sheet(S, 3, 7, 0.03, { U: 3.0, W: 9.4, off: [i * 1.1, i * 0.6] }), [M.rusted, M.armourDark, M.rusted, M.armourDark, M.armourDark][i % 5], [0, 0, 0]);
    for (let e = 0; e < 18; e++) { const p = S(0.03, e / 18 + 0.02); studs.push([...p, p[0], (p[1] - y0) * 3.2, p[2]]); }
    if (i % 5 === 4) yield;
  }
  k.add(g, rivets(studs, 0.045), M.armourDark, [0, 0, 0], null, false);
  k.add(g, turned([[R - 0.06, 5.36], [R + 0.24, 5.36], [R + 0.24, 5.6], [R - 0.06, 5.6], [R - 0.06, 5.36]], 60), M.armourDark, [0, 0, 0]);
  k.add(g, turned([[0.02, 9.0], [1.35, 9.0], [1.05, 9.35], [0.3, 9.5], [0.24, 9.9], [0.02, 10.0]], 24), M.rusted, [0, 0, 0]);
  // The horn: its neck on the pivot, its mouth past the drum's edge, held by two hoops and stays.
  const el = 0.2, H = horn(k, g, M, 11.2, 0.13, 2.15, { seg: 34, bands: 5 }); H.position.set(0, 6.6, 0.1); H.rotation.x = -el;
  const along = z => [0, 6.6 + Math.sin(el) * z, 0.1 + Math.cos(el) * z];
  for (const s of [-1, 1]) { k.strut(g, [s * 1.5, 5.6, R - 0.1], [s * 0.72, along(8.6)[1] - 0.55, along(8.6)[2]], 0.07, M.armourDark, 10); k.strut(g, [s * 1.5, 5.6, R - 0.1], [s * 0.4, along(5)[1] + 0.1, along(5)[2]], 0.05, M.armourDark, 8); k.strut(g, [s * 0.5, 9.0, 0.9], [s * 1.35, along(10.2)[1] + 0.75, along(10.2)[2]], 0.02, M.armourDark, 6); }
  mergeStatic(g);
  dome.userData.spin = g;
  return dome;
}

/* ------------------------------------------------------------------ the wires */

/** Where `name`'s trunk is at `t` of its height, in the region's frame, and how thick: the same line `Forest.stand` puts it on. */
const byName = Object.fromEntries(TREES.filter(t => t.name).map(t => [t.name, t]));
const footOf = t => Math.max(land(t.u, t.v), TAR_LEVEL) - 0.7;
function onTrunk(name, t) {
  const p = byName[name], stem = stemOf(SNAGS[p.kind]), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(p.tilt[0], 1, p.tilt[1]).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, p.turn));
  return { p: stem.at(t).multiplyScalar(p.s).applyQuaternion(q).add(new THREE.Vector3(p.u, footOf(p), p.v)), r: stem.thick(t) * p.s, up: up.applyQuaternion(q) };
}

/** Bands on the trunks, an insulator on an arm for each wire, and the wires, slack, from one to the next. They stop nobody: all hang high. */
function* buildWires(k, M) {
  const g = new THREE.Group(); g.name = 'wires-from-pole-to-pole'; g.userData.phys = 'ambient';
  const bands = new Set(), Y = new THREE.Vector3(0, 1, 0);
  const tie = (name, t, to) => {
    const { p, r, up } = onTrunk(name, t), d = to.clone().sub(p).setY(0).normalize(), key = `${name}:${t.toFixed(2)}`;
    if (!bands.has(key)) { bands.add(key); const m = k.add(g, turned([[r * 0.94, -0.13], [r * 1.13 + 0.03, -0.13], [r * 1.13 + 0.03, 0.13], [r * 0.94, 0.13]], 11), M.rusted, [p.x, p.y, p.z]); m.quaternion.setFromUnitVectors(Y, up); }
    const a = p.clone().addScaledVector(d, r * 0.95), b = p.clone().addScaledVector(d, r * 1.13 + 0.55), c = b.clone().setY(b.y + 0.02);
    k.strut(g, a.toArray(), b.toArray(), 0.045, M.darkSteel, 8); k.strut(g, p.clone().addScaledVector(d, r).setY(p.y - 0.62).toArray(), b.toArray(), 0.03, M.darkSteel, 6);
    // A bell of glazed clay, dark as treacle, the wire bound round its neck.
    k.add(g, turned([[0.02, 0.24], [0.08, 0.2], [0.055, 0.12], [0.15, 0.03], [0.16, -0.02], [0.02, 0]], 7), M.glassDark, [c.x, c.y, c.z], null, false);
    return c.setY(c.y + 0.12);
  };
  let i = 0;
  const count = {};
  for (const [from, t, to, t2] of WIRES) {
    let a, b;
    if (byName[to]) { const A = onTrunk(from, t).p, B = onTrunk(to, t2).p; a = tie(from, t, B); b = tie(to, t2, A); }
    else {
      const plan = REGION_HOSTS[to], n = count[to] = (count[to] ?? -1) + 1, [lx, ly, lz] = TIES[to][n], [x, z] = hostToWorld(plan, lx, lz);
      b = new THREE.Vector3(x - R0.x, plan.top + ly, z - R0.z); a = tie(from, t, b);
    }
    const L = a.distanceTo(b);
    k.add(g, ropeGeometry(a.toArray(), b.toArray(), 0.021, L * (0.022 + 0.012 * jag(i, 3)), { steps: Math.max(8, Math.round(L / 4)), seg: 3 }), i % 3 ? M.copper : M.darkSteel, [0, 0, 0], null, false);
    i++; if (i % 5 === 4) yield;
  }
  return g;
}

/** On the great snag: rungs up one side, and a stage of planks a third of the way up for whoever minds the wires. */
function* buildPerch(k, M) {
  const g = new THREE.Group(); g.name = 'perch-on-pole'; const T = byName.great, a0 = 0.95;
  const R = t => { const o = onTrunk('great', t); return { p: o.p, r: o.r * 1.12 }; }, H = SNAGS[T.kind].h * T.s, stage = 0.215;
  // Down where the roots spread the trunk is thicker than its line says.
  const wide = y => R(Math.max(0.02, y / H)).r + 1.55 * T.s * Math.exp(-y / (2.4 * T.s)) * 0.9;
  for (let y = 1.4; y < stage * H + 1.2; y += 0.42) { const { p } = R(y / H), r = wide(y), d = [Math.sin(a0), Math.cos(a0)], x = p.x + d[0] * (r + 0.13), z = p.z + d[1] * (r + 0.13); slat(k, g, [0.5, 0.05, 0.05], M.rusted, [x, p.y, z], [0, a0, 0]); for (const s of [-1, 1]) slat(k, g, [0.045, 0.045, 0.34], M.rusted, [x + Math.cos(a0) * 0.23 * s - d[0] * 0.15, p.y, z - Math.sin(a0) * 0.23 * s - d[1] * 0.15], [0, a0, 0]); }
  yield;
  const { p, r } = R(stage), out = r + 1.75, n = 20;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, q = a + Math.PI / n; const hatch = Math.abs(Math.atan2(Math.sin(q - a0), Math.cos(q - a0))) < 0.22; const P = (u, v) => { const e = a + u * TAU / n * 0.965, rr = lerp(hatch ? r + 1.05 : r * 0.96, out + 0.1 * jag(i, 4), v); return [p.x + Math.sin(e) * rr, p.y + 0.02 * jag(i, 2), p.z + Math.cos(e) * rr]; }; k.add(g, sheet((u, v) => P(u, 1 - v), 2, 2, 0.07, { U: 0.21, W: 1.8, off: [0.124 + 0.2227 * (i % 9), jag(i) * 4] }), i % 3 ? M.timber : M.timberDark, [0, 0, 0]); }
  yield;
  const post = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.31, c = [p.x + Math.sin(a) * (out - 0.16), p.z + Math.cos(a) * (out - 0.16)]; k.strut(g, [c[0], p.y - 0.12, c[1]], [c[0], p.y + 1.08, c[1]], 0.045, M.timberDark, 8); k.strut(g, [p.x + Math.sin(a) * r, p.y - 1.7, p.z + Math.cos(a) * r], [p.x + Math.sin(a) * (out - 0.3), p.y - 0.1, p.z + Math.cos(a) * (out - 0.3)], 0.075, M.timberDark, 8); post.push([c[0], p.y + 1.0, c[1]]); }
  for (let i = 0; i < 10; i++) { const A = post[i], B = post[(i + 1) % 10]; for (const dy of [0, -0.45]) k.add(g, ropeGeometry([A[0], A[1] + dy, A[2]], [B[0], B[1] + dy, B[2]], 0.02, 0.06, { steps: 5, seg: 4 }), M.sack, [0, 0, 0]); }
  for (const y of [-1.72, -0.16]) k.add(g, turned([[r * 0.95, -0.1], [r * 1.08, -0.1], [r * 1.08, 0.1], [r * 0.95, 0.1]], 26), M.rusted, [p.x, p.y + y, p.z]);
  // One horn on the rail, looking out over the lake.
  const q = horn(k, g, M, 2.3, 0.06, 0.62, { bands: 2 }), a = -2.35; q.position.set(p.x + Math.sin(a) * (r + 0.7), p.y + 1.15, p.z + Math.cos(a) * (r + 0.7)); q.rotation.set(0.1, a, 0, 'YXZ'); k.strut(g, [p.x + Math.sin(a) * (out - 0.2), p.y, p.z + Math.cos(a) * (out - 0.2)], [p.x + Math.sin(a) * (out - 0.2), p.y + 1.02, p.z + Math.cos(a) * (out - 0.2)], 0.05, M.darkSteel, 8);
  return g;
}

/* ------------------------------------------------------------------ what lies about */

const slopeAt = (u, v, e = 0.8) => Math.hypot(land(u + e, v) - land(u - e, v), land(u, v + e) - land(u, v - e)) / (2 * e);
/** How much clear ground lies round (u, v): the least distance to a track, a walk, a room, the outer shore, a tree, or anything placed. */
function roomAt(u, v, taken) {
  let c = rimAt(u, v) - Math.hypot(u, v) - 5.5;
  const t = trackAt(R0.x + u, R0.z + v); if (t) c = Math.min(c, t.d - TRACK_CLEAR - 0.6);
  for (const s of STATIONS) { c = Math.min(c, Math.hypot(u - s.at[0], v - s.at[1]) - 12.8); const q = [...s.walk, [s.at[0] + s.face[0] * 11, s.at[1] + s.face[1] * 11]]; for (let i = 0; i < q.length - 1; i++) c = Math.min(c, segD(u, v, q[i], q[i + 1]) - 1.9); }
  for (const p of TREES) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 0.8);
  for (const p of FALLEN) c = Math.min(c, segD(u, v, p.a, p.b) - p.r - 2.4);
  c = Math.min(c, Math.hypot(u - EARS[0], v - EARS[1]) - 2.2);
  for (const p of taken) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 0.8);
  return c;
}
/** A burned giant came down across the way out to the south; the track was sawn through it. Its two halves: [from the cut, to its end]. */
const FALLEN = [
  { a: [16.6, 34.4], b: [6.6, 38.6], r: 1.25, r2: 1.45, seed: 0xc1 },
  { a: [25.4, 37.6], b: [30.6, 43.2], r: 1.12, r2: 0.8, seed: 0xc2 }
];
/** The three horns on a post at the top, looking south-west: [u, v]. */
const EARS = [-1.4, 11.6];
function* layProps() {
  const r = rng(0x5716), out = [];
  for (const [kind, size, n, apart] of [['stub', 1.9, 6, 13], ['spool', 1.3, 5, 14], ['shards', 1.6, 7, 10], ['winch', 1.5, 2, 24], ['sacks', 1.6, 3, 20], ['barrels', 1.4, 3, 20], ['log', 2.6, 3, 18]]) {
    let got = 0;
    for (let tries = 0; tries < 700 && got < n; tries++) {
      if (tries % 25 === 24) yield;
      const a = r() * TAU, d = Math.sqrt(r()) * 56, u = Math.cos(a) * d, v = Math.sin(a) * d;
      if (roomAt(u, v, out) < size || slopeAt(u, v) > (kind === 'stub' || kind === 'shards' ? 0.42 : 0.2) || out.some(p => p.kind === kind && Math.hypot(p.u - u, p.v - v) < apart)) continue;
      out.push({ kind, u, v, r: size, turn: r() * TAU, seed: Math.floor(r() * 9999), n: got++ });
    }
  }
  return out;
}
/** Lamp posts: one by each door, and along the tracks. [u, v, yaw] */
export function lampSpots() {
  const out = [];
  for (const s of STATIONS) { const [x, z] = hostToWorld(REGION_HOSTS[s.id], s.structure === 'dug-house' ? -4.9 : -3.4, s.structure === 'dug-house' ? 13.0 : 12.7); out.push([x - R0.x, z - R0.z, Math.atan2(s.face[0], s.face[1])]); }
  for (const [u, v, side] of [[-30, 41, 1], [-17, 20, -1], [-46, -19, 1], [-20, -9, -1], [21, 27, 1], [23.4, 47, -1], [7, -31.4, 1], [26.6, -16, -1]]) {
    const t = trackAt(R0.x + u, R0.z + v), off = 4.6 * side, p = t.track.line.reduce((b, q) => (Math.abs(q.s - t.s) < Math.abs(b.s - t.s) ? q : b));
    const x = p.x - p.tz * off, z = p.z + p.tx * off; out.push([x - R0.x, z - R0.z, Math.atan2(-(p.z - z), p.x - x)]);
  }
  return out;
}

function* buildProps(shop, k) {
  const ctx = shop.ctx, { M } = ctx, solids = [], nodes = [];
  // The sawn giant.
  for (const [i, f] of FALLEN.entries()) {
    const o = new THREE.Group(), g = new THREE.Group(), mid = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], up = land(...mid); o.name = `sawn-giant-${i}`; o.position.set(mid[0], up, mid[1]); g.position.set(-mid[0], -up, -mid[1]); o.add(g); const at = (p, r) => [p[0], land(...p) + r * 0.72, p[1]], A = at(f.a, f.r), B = at(f.b, f.r2);
    g.add(limb(ctx, B, A, f.r2, f.r, M.burntV, { seed: f.seed, cols: 26, rows: 14, depth: 0.12, bottom: true }));
    const d = new THREE.Vector3(...A).sub(new THREE.Vector3(...B)).normalize(), c = k.add(g, sawn(f.r * 0.95, i + 1), M.timber, A.map((v, j) => v + d.getComponent(j) * 0.02)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    for (let q = 0; q < 4; q++) { const t = 0.25 + q * 0.2, p = new THREE.Vector3(...A).lerp(new THREE.Vector3(...B), t), a = q * 2.1 + i, r = lerp(f.r, f.r2, t), L = 0.9 + jag(q + i * 4) * 1.5, side = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(Math.cos(a)).add(new THREE.Vector3(0, Math.abs(Math.sin(a)), 0)).normalize(); g.add(limb(ctx, p.clone().addScaledVector(side, r * 0.8).toArray(), p.clone().addScaledVector(side, r + L).addScaledVector(d, -L * 0.4).toArray(), 0.24, 0.13, M.burntV, { seed: f.seed + q, cols: 10, rows: 5, broken: 0.3 })); }
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), n = Math.ceil(L / 1.1); for (let q = 0; q <= n; q++) solids.push({ x: lerp(f.a[0], f.b[0], q / n), z: lerp(f.a[1], f.b[1], q / n), radius: lerp(f.r, f.r2, q / n) + 0.05 });
    nodes.push(o); yield;
  }
  // Three horns on one post, at the top of the road.
  {
    const g = new THREE.Group(); g.name = 'three-horns'; g.position.set(EARS[0], land(...EARS), EARS[1]);
    k.cyl(g, [0.13, 0.17, 3.3, 16], M.timberDark, [0, 1.35, 0]); k.cyl(g, [0.24, 0.24, 0.12, 18], M.rusted, [0, 2.62, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; k.strut(g, [Math.sin(a) * 0.85, -0.2, Math.cos(a) * 0.85], [0, 1.25, 0], 0.055, M.timberDark, 8); }
    for (const [L, r1, a, y, el] of [[2.2, 0.62, -2.3, 2.95, 0.02], [1.5, 0.4, -1.25, 2.5, 0.05], [1.2, 0.3, 2.95, 2.35, 0.05]]) { const q = horn(k, g, M, L, 0.045, r1, { bands: 2 }); q.position.set(-Math.sin(a) * L * 0.25, y, -Math.cos(a) * L * 0.25); q.rotation.set(el, a, 0, 'YXZ'); }
    k.pipe(g, [[0.12, 2.3, 0.1], [0.3, 1.9, 0.25], [0.3, 1.55, 0.3]], 0.03, M.copper);
    solids.push({ x: EARS[0], z: EARS[1], radius: 1.0 }); nodes.push(g);
  }
  yield;
  for (const p of yield* layProps()) {
    const g = new THREE.Group(); g.name = `slope-${p.kind}-${nodes.length}`;
    g.position.set(p.u, land(p.u, p.v), p.v); g.rotation.y = p.turn;
    const r = rng(p.seed), solid = (x, z, radius) => solids.push({ x: p.u + Math.cos(p.turn) * x + Math.sin(p.turn) * z, z: p.v - Math.sin(p.turn) * x + Math.cos(p.turn) * z, radius });
    if (p.kind === 'stub') {
      // A trunk burned down to a hollow tooth. In two of them the heart still glows.
      const R = 0.85 + r() * 0.35, tall = 1.5 + r() * 1.8, gap = 0.5 + r() * 0.5, side = r() * 6.28, top = a => tall * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.cos(a - side), 1.6)) + 0.5 * Math.pow(noise3(Math.cos(a) * 5, 1, Math.sin(a) * 5, p.seed), 2);
      for (let i = 0; i < 4; i++) k.add(g, stumpWall({ r: R, thick: 0.36, a0: gap / 2 + (TAU - gap) * i / 4, a1: gap / 2 + (TAU - gap) * (i + 1) / 4, y0: -0.5, top, seed: p.seed, fine: 0.36, flare: 0.55, flareH: 1.2, capStart: i === 0, capEnd: i === 3 }), M.burntV, [0, 0, 0]);
      if (p.n < 2) { k.add(g, sheet((a, b) => { const q = -a * TAU; return [Math.cos(q) * b * (R - 0.14), 0.24 + 0.2 * (1 - b) + 0.08 * noise3(Math.cos(q) * b * 5, 1, Math.sin(q) * b * 5, 7), Math.sin(q) * b * (R - 0.14)]; }, 18, 4, 0.02, { U: 3, W: 0.8 }), M.ember, [0, 0, 0], null, false); const m = new THREE.Object3D(); m.position.set(0, 0.95, 0.2); m.userData.lamp = { color: 0xff8a3c, intensity: 16, distance: 9, decay: 1.7 }; g.add(m); shop.lamps.push(m); }
      solid(0, 0, R + 0.5);
    } else if (p.kind === 'spool') {
      const s = 0.62 + r() * 0.3, flat = r() < 0.35, q = spool(k, g, M, s, 0.75, p.seed); if (flat) { q.rotation.z = Math.PI / 2; q.position.y = 0.44; } for (const e of flat ? [] : [-1, 1]) k.box(g, [0.7, 0.12, 0.14], M.timberDark, [0, 0.05, e * s * 0.5], [e * 0.3, 0, 0]); solid(0, 0, s + 0.1);
    } else if (p.kind === 'shards') {
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), d = 0.2 + r() * 0.8, L = 1.4 + r() * 2.4, lie = r() < 0.4; k.add(g, shard(L, 0.35 + r() * 0.35, p.seed + i), M.burntV, [Math.sin(a) * d, lie ? 0.05 + i * 0.05 : -0.4, Math.cos(a) * d], lie ? [Math.PI / 2 - 0.05, 0, a] : [0.25 + r() * 0.5, a, (r() - 0.5) * 0.5, 'YXZ']); } solid(0, 0, 1.0);
    } else if (p.kind === 'winch') { winch(k, g, M, p.seed); solid(-0.4, 0, 0.95); solid(0.4, 0, 0.95); }
    else if (p.kind === 'sacks') { for (const [x, z, y, i] of [[-0.45, -0.3, 0, 1], [0.25, -0.35, 0, 2], [-0.1, 0.35, 0, 3], [-0.1, -0.1, 0.54, 4], [0.75, 0.25, 0, 5]]) sack(k, g, M, [x, y - 0.03, z], i + p.seed, 1.05); solid(0.1, 0, 1.0); }
    else if (p.kind === 'barrels') { for (const [x, z] of [[0.1, 0.42], [-0.12, -0.42]]) barrel(ctx, g, x, 0.52, z); solid(0, 0, 0.9); }
    else {
      const L = 2.3, rr = 0.42 + r() * 0.12, y = z => land(p.u + Math.sin(p.turn) * z, p.v + Math.cos(p.turn) * z) - land(p.u, p.v) + rr * 0.75;
      g.add(limb(ctx, [0, y(-L), -L], [0, y(L), L], rr, rr * 0.82, M.burntV, { seed: p.seed, cols: 14, rows: 9, depth: 0.08, broken: 0.6, bottom: true })); for (const z of [-1.8, -0.7, 0.4, 1.5]) solid(0, z, rr + 0.25);
    }
    nodes.push(g); yield;
  }
  lampSpots().forEach(([u, v, yaw], i) => { const g = buildLampPost(shop.stock, 0); g.position.set(u, land(u, v) - 0.05, v); g.rotation.y = yaw; g.name = `region-lamp-${i}`; nodes.push(g); solids.push({ x: u, z: v, radius: 0.3 }); });
  yield;
  return { nodes, solids };
}

/* ------------------------------------------------------------------ all of it */

/**
 * Build the region in its own frame (origin at its middle, y the world's). Yields `{ node }` for each finished thing, to be merged and stood
 * up by `country.js`, and bare yields in between. Returns { hosts, solids, animate }.
 */
export function* buildSnags(shop) {
  const M = shop.M, k = light(kitFor(shop)), solids = [], hosts = [];
  let dome = null;
  for (const site of STATIONS) {
    const host = yield* (ROOMS[site.structure] || LATER_ROOMS[site.structure])(shop, site);
    const plan = REGION_HOSTS[site.id], u = plan.pos[0] - R0.x, v = plan.pos[1] - R0.z, at = (lx, lz) => { const [x, z] = hostToWorld(plan, lx, lz); return [x - R0.x, z - R0.z]; };
    host.group.position.set(u, land(u, v), v);
    host.group.rotation.y = Math.atan2(plan.face[0], plan.face[1]);
    for (const c of host.colliders) {
      if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); solids.push({ x, z, radius: c.r }); continue; }
      const long = Math.max(c.hw, c.hd), short = Math.min(c.hw, c.hd), n = Math.max(1, Math.ceil(long * 2 / (short * 1.3))), step = n > 1 ? (long * 2 - short * 2) / (n - 1) : 0;
      for (let i = 0; i < n; i++) { const o = n > 1 ? -long + short + i * step : 0; const [x, z] = c.hw >= c.hd ? at(c.lx + o, c.lz) : at(c.lx, c.lz + o); solids.push({ x, z, radius: short }); }
    }
    hosts.push({ site: plan, host }); dome ||= host.dome;
    yield { node: host.group, host };
  }
  yield { node: yield* buildWires(k, M) };
  yield { node: yield* buildPerch(k, M) };
  const props = yield* buildProps(shop, k);
  solids.push(...props.solids);
  yield { nodes: props.nodes };
  for (const t of TREES) solids.push({ x: t.u, z: t.v, radius: t.r });
  let time = 0;
  // The dome looks slowly from side to side, and rests at each end.
  return { hosts, solids, animate(dt) { time += dt; dome.rotation.y = -0.5 + 1.15 * Math.sin(1.35 * Math.sin(time * 0.045)); } };
}
