/**
 * engine/lab-glass.js — heavy laboratory glass for the 3D reaction kit (`vessel3d.js`, `real: true`): what the optional olympiad benches stand
 * their reactions in.
 *
 * Real borosilicate reads as glass because of three things, and each is here:
 *   - it is nearly clear seen face on and turns bright and faintly green toward its edges, where the eye looks along the wall. The share of
 *     light a surface sends back rises steeply toward grazing (Fresnel), so the wall's cover is worked out per pixel from the view;
 *   - it has a wall: every vessel is built as an outer and an inner face joined by a rounded, fire-polished rim over a thick base;
 *   - it carries the room: two soft lamp panels, high and to one side, are laid on it as reflections (the bench's own lamps are points, which
 *     would only leave pinpricks).
 * The liquid takes the same reflections and climbs the wall in a meniscus. Volume marks are fired white enamel, with no lettering.
 */

import { float, vec3, vec4, positionViewDirection, normalViewGeometry, dot, clamp, mix, reflect, smoothstep, cameraViewMatrix, normalize, faceDirection } from 'three/tsl';
import { addPatch } from '../../three/gpu/patch.js';

/** What the glass mirrors: a tall lamp panel high on the left, a wide dim one behind the player, and a dark room. World-space direction in. */
function panels(r) {
  const tall = smoothstep(0.10, 0.05, r.x.add(0.55).abs()).mul(smoothstep(0.15, 0.35, r.y)).mul(smoothstep(0.98, 0.8, r.y));
  const bar = smoothstep(0.03, 0.01, r.x.add(0.55).abs());
  const wide = smoothstep(0.5, 0.2, r.x.sub(0.35).abs()).mul(smoothstep(0.35, 0.6, r.y)).mul(smoothstep(0.1, 0.5, r.z));
  return vec3(1.0, 0.86, 0.68).mul(tall.mul(bar.mul(0.55).oneMinus()).mul(1.5)).add(vec3(0.62, 0.70, 0.78).mul(wide.mul(0.5))).add(vec3(0.045, 0.042, 0.038));
}

const lookOf = () => {
  const V = positionViewDirection; const n = normalViewGeometry.mul(faceDirection).toVar('lgN');
  const facing = clamp(dot(V, n).abs(), 0, 1).toVar('lgF');
  const F = float(0.04).add(float(0.96).mul(facing.oneMinus().pow(5))).toVar('lgR');
  const toWorld = d => normalize(vec3(dot(cameraViewMatrix[0].xyz, d), dot(cameraViewMatrix[1].xyz, d), dot(cameraViewMatrix[2].xyz, d)));
  return { facing, F, r: toWorld(reflect(V.negate(), n)).toVar('lgW') };
};

/** The wall of a vessel. */
export function glassMaterial(THREE, own = m => m) {
  const m = own(new THREE.MeshStandardMaterial({ color: 0xeaf1ee, roughness: 0.04, metalness: 0, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }));
  m.userData.noBake = true; m.userData.noWorldCover = true;
  let k = null;
  addPatch(m, {
    key: 'lab-glass', share: 'lab-glass', setup() { k = null; },
    color: () => { k = k || lookOf(); const edge = k.facing.oneMinus().pow(2.8); return vec4(mix(vec3(0.80, 0.88, 0.86), vec3(0.42, 0.55, 0.50), edge), mix(float(0.010), float(0.50), edge).add(k.F.mul(0.35)).min(0.85)); },
    emissive: e => { k = k || lookOf(); return e.add(panels(k.r).mul(k.F.mul(2.6).add(0.05))); }
  });
  return m;
}

/** A liquid's body or surface: the tint and cover the vessel sets on the material, plus the room it mirrors. */
export function liquidMaterial(THREE, own = m => m, { tint, opacity }) {
  const m = own(new THREE.MeshStandardMaterial({ color: tint, roughness: 0.05, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
  m.userData.noBake = true; m.userData.noWorldCover = true;
  let k = null;
  addPatch(m, {
    key: 'lab-liquid', share: 'lab-liquid', setup() { k = null; },
    emissive: e => { k = k || lookOf(); return e.add(panels(k.r).mul(k.F.mul(1.8).add(0.02))); }
  });
  return m;
}

/** A colored gas filling the room over a liquid: thickest where the eye looks through the middle of the glass, gone at its edges. `tint` and `opacity` are set by the vessel. */
export function gasMaterial(THREE, own = m => m, { tint, opacity }) {
  const m = own(new THREE.MeshStandardMaterial({ color: tint, roughness: 1, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.FrontSide }));
  m.userData.noBake = true; m.userData.noWorldCover = true;
  addPatch(m, {
    key: 'lab-gas', share: 'lab-gas',
    color: c => { const through = clamp(dot(positionViewDirection, normalViewGeometry).abs(), 0, 1); return vec4(c.rgb, c.a.mul(through.pow(0.75))); }
  });
  return m;
}

/** A closed wall profile `[r, y]` (outer face up, over a round rim, inner face down to the floor) from the outer profile a vessel already has. */
export function wallProfile(outer, wall, floor) {
  const top = outer[outer.length - 1]; const pts = outer.map(([r, y]) => [Math.max(0.0001, r), y]);
  const lip = wall * 0.75;
  for (let i = 1; i <= 7; i++) { const a = (i / 8) * Math.PI; pts.push([top[0] - wall / 2 + Math.cos(a) * (wall / 2 + lip * 0.35), top[1] + Math.sin(a) * lip]); }
  for (let i = outer.length - 1; i >= 0; i--) { const [r, y] = outer[i]; const ir = Math.max(0.0001, r - wall); pts.push([ir, Math.max(floor, y)]); if (y <= floor) break; }
  if (pts[pts.length - 1][0] > 0.001) pts.push([0.0001, floor]);
  return pts;
}

/** A tank's four walls as one body: rounded outside edges, square inside, polished tops; and its floor slab. */
export function tankGeometry(THREE, w, d, h, wall) {
  const r = Math.min(w, d) * 0.045 + wall; const x = w / 2; const z = d / 2;
  const s = new THREE.Shape();
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -Math.PI / 2, 0); s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
  const hole = new THREE.Path(); const ix = x - wall * 1.6; const iz = z - wall * 1.6;
  hole.moveTo(-ix, -iz); hole.lineTo(-ix, iz); hole.lineTo(ix, iz); hole.lineTo(ix, -iz); hole.closePath();
  const bevel = wall * 0.35;
  const slab = new THREE.ExtrudeGeometry(new THREE.Shape(s.getPoints(5)), { depth: wall * 1.2, bevelEnabled: false });
  s.holes.push(hole);
  const walls = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5 });
  for (const g of [walls, slab]) g.rotateX(-Math.PI / 2);
  walls.translate(0, bevel, 0);
  return [walls, slab];
}

/** Fired enamel volume marks up one side of a straight-walled vessel: short and long, no lettering. */
export function volumeMarks(THREE, own, radiusAt, h, wall) {
  const mat = own(new THREE.MeshStandardMaterial({ color: 0xe9e7df, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }));
  const out = [];
  for (let i = 1; i <= 8; i++) {
    const y = h * (0.1 + i * 0.085); const r = radiusAt(y) + wall * 0.12; const long = i % 2 === 0;
    const m = new THREE.Mesh(own(new THREE.CylinderGeometry(r, r, h * 0.006, 10, 1, true, 0.5, long ? 0.42 : 0.24)), mat);
    m.position.y = y; m.renderOrder = 4; out.push(m);
  }
  return out;
}
