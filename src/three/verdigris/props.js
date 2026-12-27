/**
 * verdigris/props.js — The scanned things that stand about the fort, the lamps, and the grain of the timber the kit builds.
 *
 * The scans are Poly Haven's (CC0; tools/scans/prep_verdigris_props.mjs): one sheet of colour and one of surface for all of them, so everything
 * that stands still is merged and drawn together.
 */

import * as THREE from 'three';
import { kitFor } from '../kettle/kit.js';
import { PIECES } from './pictures.js';
import { grainAlong } from './terrain.js';

/** The light a lamp throws: an oil flame's, warm but not orange (what it falls on keeps its own colour). */
const FLAME = 0xffc08a;

/** What wears its own cloth and not the props' sheet. */
const BARE = { sack: 'sacks' };

/** One scanned piece standing on (x, y, z) in `g`, turned by `ry`, `s` times its true size (one number, or three). `lie` tips it over about x. */
export function piece(w, g, name, x, y, z, ry = 0, s = 1, { lie = 0, roll = 0, tint = null } = {}) {
  const m = new THREE.Mesh(w.own(PIECES.geometry(name)), tint || w.M[BARE[name] || 'props']);
  m.position.set(x, y, z);
  m.rotation.set(lie, ry, roll, 'YXZ');
  if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s);
  m.castShadow = m.receiveShadow = w.t4;
  m.name = name;
  g.add(m);
  return m;
}

/**
 * Kettle's kit with the fort's own lamps: a caged ship's lantern, its filament behind real glass, hung on a chain under a dished iron shade or
 * from a forged bracket with a curl under it.
 */
export function vdKit(w) {
  const k = kitFor(w), M = w.M;
  const lamp = (g, x, y, z, opts = {}) => {
    const mark = k.lamp(g, x, y, z, { color: FLAME, ...opts, bulb: false });
    // The filament, the chimney, the cage.
    k.cyl(g, [0.016, 0.016, 0.11, 8], M.lantern, [x, y + 0.02, z], null, false);
    k.tube(g, [0.062, 0.21, 14], M.glass, [x, y + 0.01, z]);
    k.cyl(g, [0.075, 0.085, 0.045, 14], M.darkSteel, [x, y - 0.115, z], null, false);
    k.cyl(g, [0.055, 0.082, 0.05, 14], M.darkSteel, [x, y + 0.135, z], null, false);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; k.box(g, [0.007, 0.24, 0.007], M.darkSteel, [x + Math.cos(a) * 0.076, y + 0.01, z + Math.sin(a) * 0.076], null, false); }
    const ring = new THREE.Mesh(w.own(new THREE.TorusGeometry(0.077, 0.005, 5, 18)), M.darkSteel);
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.01, z); g.add(ring);
    return mark;
  };
  const shade = (g, x, y, z, r) => {
    // Dished sheet iron, open underneath.
    const pts = [[0.03, 0.13], [0.06, 0.125], [0.10, 0.10], [r * 0.7, 0.045], [r, 0.0], [r * 1.02, -0.012]].map(([a, b]) => new THREE.Vector2(a, b));
    const m = new THREE.Mesh(w.own(new THREE.LatheGeometry(pts, 22)), M.shade);
    m.position.set(x, y, z);
    g.add(m);
  };
  const pendant = (g, x, y, z, from, opts = {}) => {
    const top = y + 0.32;
    // A chain: links alternating.
    const n = Math.max(1, Math.round((from - top) / 0.09));
    for (let i = 0; i < n; i++) k.box(g, i % 2 ? [0.026, 0.075, 0.008] : [0.008, 0.075, 0.026], M.darkSteel, [x, top + (from - top) * (i + 0.5) / n, z], null, false);
    k.cyl(g, [0.07, 0.07, 0.03, 12], M.darkSteel, [x, from - 0.015, z], null, false);
    shade(g, x, y + 0.19, z, 0.33);
    const mark = lamp(g, x, y, z, opts);
    mark.userData.lampMount = { kind: 'pendant', anchor: [x, from, z] };
    return mark;
  };
  const bracketLamp = (g, x, y, z, arm, opts = {}) => {
    const ex = x + arm[0], ez = z + arm[1], ty = y + 0.34, L = Math.hypot(...arm), ux = arm[0] / L, uz = arm[1] / L;
    k.strut(g, [x, ty, z], [ex, ty, ez], 0.017, M.darkSteel, 6);
    // The stay under it, bent.
    let was = [x, ty - 0.42, z];
    for (let i = 1; i <= 6; i++) { const t = i / 6, p = [x + ux * L * 0.72 * Math.sin(t * 1.5708), ty - 0.42 * Math.cos(t * 1.5708), z + uz * L * 0.72 * Math.sin(t * 1.5708)]; k.strut(g, was, p, 0.011, M.darkSteel, 5); was = p; }
    k.box(g, [Math.abs(ux) > 0.5 ? 0.02 : 0.07, 0.56, Math.abs(ux) > 0.5 ? 0.07 : 0.02], M.darkSteel, [x + ux * 0.01, ty - 0.2, z + uz * 0.01], null, false);
    k.strut(g, [ex, ty, ez], [ex, y + 0.16, ez], 0.008, M.darkSteel, 5);
    shade(g, ex, y + 0.19, ez, 0.22);
    const mark = lamp(g, ex, y, ez, opts);
    mark.userData.lampMount = { kind: 'bracket', anchor: [x, y + 0.18, z], arm };
    return mark;
  };
  return { ...k, lamp, pendant, bracketLamp };
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
/** Lay the grain of every timber under `root` along its own length: the kit lays a box's uvs by its faces and knows no grain. */
export function grainTimber(root, mats) {
  const done = new Set(), s = new THREE.Vector3();
  let n = 0;
  root.traverse(o => {
    if (!o.isMesh || !mats.has(o.material) || done.has(o.geometry) || o.userData.grained) return;
    done.add(o.geometry);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    o.geometry.boundingBox.getSize(s);
    n++;
    grainAlong(o.geometry, s.x >= s.y && s.x >= s.z ? X : s.z >= s.y ? Z : Y, (n * 0.618) % 5, 0.82 + ((n * 0.37) % 1) * 0.36);
  });
}
