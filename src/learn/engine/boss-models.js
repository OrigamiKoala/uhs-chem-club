/**
 * boss-models.js — The eight bosses of the walkable worlds, built to stand in an arena.
 *
 * `CombatMonster3D` owns what a body DOES in a fight (it arrives, closes in as it is hurt, winds up, lunges, rears, convulses and
 * comes apart; `boss-arena.js` decides when). This file owns what the bodies ARE: seven machines of the Fifth Guild, each built from
 * the working parts of the place it is fought in, ~3 m tall before the arena's 2.2x, with joints that actually hinge.
 *
 *   the hopper         Tallow          a salt-works ore hopper on a mantis's legs, with two sawtooth blades
 *   the lantern-eater  Lanternfall     a gaunt winged thing built round an iron lantern cage, with an iris for a mouth
 *   basalt warden      Ligar           a colossus of jointed basalt columns, magma in its seams
 *   the compressor     Bellows         a reciprocating compressor on stilts, a pressure gauge for a face
 *   the crucible       Ember Reach     a furnace pot in a gantry that tilts to pour slag
 *   the undertow       Mirrowen        a brine crawler: a riveted iron tank on six jointed legs, a salt crust, an intake maw and a siphon head
 *   the recipe golem   Kettle          a furnace vessel on four pipe legs with valve knees, a hopper head, pipe arms and valve-wheel fists
 *   the tipper         Teeter          a beam pump grown huge: a lattice beam on a pivot, a salt pan hung from each end, a dial over the pivot
 *   the leach          Verdigris       a sump pump: a volute casing on braced legs, five intake vats, two jointed intake hoses for arms
 *   the coil           Lodestone       a horseshoe electromagnet on a slewing mast and tracked sled, copper-wound legs, two lifting-magnet jibs
 *   the clamp          Brinewire       a drain clamp on a pylon: a lattice mast on a sled, five cells ringed round its back, two jointed arms ending in clamp jaws
 *   the carapace       Thornmere       a crawler under rows of linked polymer plates laid like scales, on six jointed legs, with two shears
 *   the core           Cinder Halo     a squat reactor vessel on four braced legs, a head of control-rod drives, two grapples of bent rods
 *
 * SCOURED PLATE. Weathered metal, bone-white salt and char; light is filament, not LED: the only lit parts are lenses, seams and a
 * maw, as small emissive surfaces, and `CombatMonster3D.applyTint` drives all of them (they pulse as it is hurt). No point lights.
 *
 * THE RIG CONTRACT. `buildBossRig(species, monster)` adds the body to `monster.group` (origin on the ground, +y up, +z toward the
 * player) and returns `{ update(s) }`, or null for a species it does not build. `s` is the fight's state this frame:
 *   t, dt, pace          clock (seconds, already scaled by how hurt it is) and step
 *   calm                 reduced motion: pose for events, but no idling
 *   wound                0..1 how hurt it is
 *   wind                 0..1 across a wind-up (0 when none)
 *   lunge                0..1 across a lunge (0 when none)
 *   hurt, roar, throes   0..1 impulses: a blow landed / rearing / mortal wound
 *   flash                0..1 the hit flash
 * It may set `monster.muzzle` (an Object3D a bolt leaves from) and register armour with `monster.armour(mesh, at)`: a plate that
 * is struck off once its wound level reaches `at`. The body is built once and only ever posed.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cachedMaterial, buildMaterial, platedMetal, canvas2d } from '../../three/materials/pbr-kit.js';

const AMBER = 0xe59b24;

const clamp01 = x => Math.max(0, Math.min(1, x));
const sstep = x => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

/**
 * Where a body is in an attack, as two blends that never exceed 1 together: `up` (gathered: arms raised, head back) and `down`
 * (the blow). A wind-up lifts to `up`; the lunge falls through `down` and recovers to rest. Continuous across the hand-over.
 */
export function attackPose(s) {
  const up = s.wind > 0 ? sstep(s.wind) : s.lunge > 0 ? 1 - sstep(s.lunge * 2.2) : 0;
  const down = s.lunge > 0 ? (s.lunge < 0.45 ? sstep(s.lunge / 0.45) : 1 - sstep((s.lunge - 0.45) / 0.55)) : 0;
  return { up, down };
}

/* ------------------------------------------------------------------ the kit */

let PLATE = null;
/** The weathered plate maps, drawn once for all six bodies (a texture is never owned by a monster). */
function plateMaps() {
  if (PLATE !== null) return PLATE;
  try {
    PLATE = cachedMaterial('boss:plate', () => buildMaterial(
      platedMetal({ size: 256, paint: '#cdc6b6', metal: '#8d8a82', rust: '#7a4526', panels: 3, seed: 21, weather: 0.8 }),
      { roughness: 1, metalness: 1 }
    ));
  } catch (e) {
    PLATE = false;   // no canvas (a verifier in Node): flat colour
  }
  return PLATE;
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

class Kit {
  constructor(monster) {
    this.m = monster;
  }

  geo(g) { return this.m.own(g); }

  /** A weathered metal in `color`: the plate maps under a tint. */
  plate(color, { rough = 1, metal = 1, flat = false, side = THREE.FrontSide } = {}) {
    const maps = plateMaps();
    const mat = new THREE.MeshStandardMaterial(maps
      ? { color, map: maps.map, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap, metalnessMap: maps.metalnessMap, roughness: rough, metalness: metal, flatShading: flat, side }
      : { color, roughness: 0.62, metalness: 0.55, flatShading: flat, side });
    return this.m.mat(mat);
  }

  /** A plain material (no maps). */
  std(color, { rough = 0.7, metal = 0.1, flat = false, side = THREE.FrontSide, opacity = 1 } = {}) {
    return this.m.mat(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: flat, side, transparent: opacity < 1, opacity }));
  }

  /** A lit surface: a lens, a seam, a filament. Driven by the monster's tint, so it pulses and flares. */
  glow(color, intensity = 1.6) {
    return this.m.mat(new THREE.MeshStandardMaterial({ color: 0x0d0b09, roughness: 0.4, metalness: 0.2, emissive: color, emissiveIntensity: intensity }));
  }

  at(mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    mesh.position.set(x, y, z);
    if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
    return mesh;
  }

  node(parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.Group();
    this.at(g, x, y, z, rx, ry, rz);
    parent.add(g);
    return g;
  }

  mesh(parent, geometry, material, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(this.geo(geometry), material);
    this.at(m, x, y, z, rx, ry, rz);
    parent.add(m);
    return m;
  }

  /** A box with its edges eased. */
  box(parent, w, h, d, material, x, y, z, rx, ry, rz, r) {
    const rad = r ?? Math.min(0.045, Math.min(w, h, d) * 0.28);
    return this.mesh(parent, new RoundedBoxGeometry(w, h, d, 2, rad), material, x, y, z, rx, ry, rz);
  }

  cyl(parent, rt, rb, h, seg, material, x, y, z, rx, ry, rz, open = false) {
    return this.mesh(parent, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), material, x, y, z, rx, ry, rz);
  }

  sph(parent, r, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const m = this.mesh(parent, new THREE.SphereGeometry(r, 14, 10), material, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  }

  cone(parent, r, h, seg, material, x, y, z, rx, ry, rz) {
    return this.mesh(parent, new THREE.ConeGeometry(r, h, seg), material, x, y, z, rx, ry, rz);
  }

  torus(parent, R, r, material, x, y, z, rx, ry, rz, radial = 8, tubular = 22) {
    return this.mesh(parent, new THREE.TorusGeometry(R, r, radial, tubular), material, x, y, z, rx, ry, rz);
  }

  /** A body of revolution about the vertical from [radius, height] points. */
  lathe(parent, points, material, x, y, z, seg = 28, rx, ry, rz) {
    return this.mesh(parent, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), seg), material, x, y, z, rx, ry, rz);
  }

  /** A round strut between two points, in `parent`'s frame. */
  strut(parent, a, b, r, material, seg = 8, rb = r) {
    _a.set(...a);
    _b.set(...b);
    const len = _a.distanceTo(_b);
    const m = this.mesh(parent, new THREE.CylinderGeometry(rb, r, len, seg), material);
    m.position.copy(_a).lerp(_b, 0.5);
    m.quaternion.copy(_q.setFromUnitVectors(UP, _b.sub(_a).normalize()));
    return m;
  }

  /** A square-section beam between two points. */
  beam(parent, a, b, w, d, material) {
    _a.set(...a);
    _b.set(...b);
    const len = _a.distanceTo(_b);
    const m = this.mesh(parent, new RoundedBoxGeometry(w, len, d, 2, Math.min(0.03, w * 0.3, d * 0.3)), material);
    m.position.copy(_a).lerp(_b, 0.5);
    m.quaternion.copy(_q.setFromUnitVectors(UP, _b.sub(_a).normalize()));
    return m;
  }

  /** Bolt heads in a ring or a line, small enough to read as detail. */
  bolts(parent, points, r, material, normal = [0, 0, 1]) {
    const geo = this.geo(new THREE.CylinderGeometry(r, r, r * 0.9, 6));
    const q = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...normal).normalize());
    for (const p of points) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(...p);
      m.quaternion.copy(q);
      parent.add(m);
    }
  }

  /** An extruded outline (a blade, a plate). `pts` are [x, y]; the depth runs along z, centred. */
  extrude(parent, pts, depth, material, bevel = 0.012) {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1 });
    g.translate(0, 0, -depth / 2);
    return this.mesh(parent, g, material);
  }
}

/* ======================================================================
   THE HOPPER
   A salt-works ore hopper that learned to hunt: a square funnel for a thorax, a salt tank for an abdomen, a wedge head with one
   lens, two sawtooth blades folded like a mantis's, two hind legs built to jump and two front ones to hold.
   ====================================================================== */

/** A scythe blade in the XY plane, length along +x, curving toward -y, the cutting edge serrated on the inside. */
function scytheOutline(len, width, curve) {
  const N = 14;
  const centre = t => [len * t, -curve * len * t * t];
  const normal = t => {
    // the derivative of the centre line, turned a quarter
    const dx = len;
    const dy = -2 * curve * len * t;
    const l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  };
  const spine = [];
  const edge = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const [cx, cy] = centre(t);
    const [nx, ny] = normal(t);
    const w = width * Math.pow(1 - t, 0.75) + 0.012;
    spine.push([cx + nx * w * 0.35, cy + ny * w * 0.35]);
    // The cutting edge is cut into teeth: every other sample is set back.
    const tooth = i > 1 && i < N - 1 ? (i % 2 === 0 ? 0.0 : 0.075 * Math.min(1, width * 4)) : 0;
    edge.push([cx - nx * (w * 0.65 - tooth), cy - ny * (w * 0.65 - tooth)]);
  }
  return [...spine, ...edge.reverse()];
}

function buildHopper(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x9a8c78);
  const ironDark = k.plate(0x5a5145);
  const rust = k.plate(0xb4642a);
  const charcoal = k.std(0x23201d, { rough: 0.85, metal: 0.4 });
  const steel = k.std(0xd2cec2, { rough: 0.24, metal: 0.92 });
  const salt = k.std(0xe4ddca, { rough: 0.95, metal: 0.0, flat: true });
  const lens = k.glow(AMBER, 2.4);
  const lensSmall = k.glow(AMBER, 1.6);
  const hose = k.std(0x1b1917, { rough: 0.9, metal: 0.1 });

  const TORSO_Y = 1.15;
  const torso = k.node(monster.group, 0, TORSO_Y, 0);

  /* --- the thorax: a square funnel, mouth up and forward so the load shows --- */
  const fun = k.node(torso, 0, 0.2, 0.02, 0.5);
  const cone = k.cyl(fun, 0.95, 0.45, 1.1, 4, iron, 0, 0, 0, 0, Math.PI / 4, 0, true);
  cone.material.side = THREE.DoubleSide;
  const rim = k.node(fun, 0, 0.55, 0);
  for (const [w, d, x, z] of [[1.5, 0.12, 0, 0.7], [1.5, 0.12, 0, -0.7], [0.12, 1.5, 0.7, 0], [0.12, 1.5, -0.7, 0]]) {
    k.box(rim, w, 0.12, d, rust, x, 0, z);
  }
  // The load: a heap of salt filling the funnel to just under its rim, and lumps spilled over the lip.
  const heap = k.mesh(fun, new THREE.IcosahedronGeometry(0.6, 1), salt, 0, 0.36, 0);
  heap.scale.set(1.05, 0.5, 1.05);
  for (const [x, y, z, r] of [[0.35, 0.5, 0.2, 0.2], [-0.3, 0.46, -0.15, 0.22], [0.1, 0.52, -0.4, 0.17], [-0.18, 0.5, 0.38, 0.15]]) {
    k.mesh(fun, new THREE.IcosahedronGeometry(r, 0), salt, x, y, z).scale.y = 0.7;
  }
  for (const [x, z, sx] of [[0.7, 0.2, 1], [-0.7, -0.3, 1], [0.15, 0.7, 0], [-0.4, -0.7, 0]]) {
    const crust = k.mesh(rim, new THREE.IcosahedronGeometry(0.11, 0), salt, x, 0.08, z);
    crust.scale.set(1.3 + sx * 0.4, 0.6, 1.1);
  }
  k.bolts(cone, [-0.35, -0.12, 0.11, 0.34].map(y => [0, y, 0.62 - (y + 0.55) * 0.28]), 0.026, charcoal, [0, 0, 1]);

  /* --- the chest: a boiler under the funnel, a hazard band across its front --- */
  k.box(torso, 1.1, 0.62, 1.0, ironDark, 0, -0.38, 0.02, 0, 0, 0, 0.07);
  k.box(torso, 1.0, 0.14, 0.05, rust, 0, -0.3, 0.53, 0, 0, 0, 0.012);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) k.box(torso, 0.04, 0.05, 0.4, charcoal, sx * 0.56, -0.5 + i * 0.12, 0.05, 0, 0, 0, 0.008);
  }
  const hopperPlate = k.box(torso, 0.8, 0.3, 0.05, iron, 0, -0.46, 0.55, 0, 0, 0, 0.012);
  monster.armour(hopperPlate, 0.62);

  /* --- the abdomen: a salt tank, tail up --- */
  const tank = k.node(torso, 0, -0.08, -0.98, -0.32);
  k.mesh(tank, new THREE.CapsuleGeometry(0.56, 0.95, 6, 16), iron, 0, 0, 0, Math.PI / 2);
  for (const [z, m] of [[-0.55, ironDark], [-0.15, rust], [0.25, ironDark], [0.65, ironDark]]) k.torus(tank, 0.565, 0.035, m, 0, 0, z, 0, 0, 0, 6, 28);
  k.bolts(tank, [-0.5, -0.25, 0, 0.25, 0.5].map(a => [Math.sin(a * 3.2) * 0.58, Math.cos(a * 3.2) * 0.58, 0.05]), 0.022, charcoal, [0, 1, 0]);
  for (const [x, y, z, r] of [[0.3, 0.52, -0.3, 0.14], [-0.34, 0.45, 0.2, 0.17], [0.4, 0.34, 0.6, 0.12], [-0.1, 0.57, 0.5, 0.11], [0.05, 0.57, -0.6, 0.12]]) {
    k.mesh(tank, new THREE.IcosahedronGeometry(r, 0), salt, x, y, z).scale.y = 0.65;
  }
  k.cyl(tank, 0.075, 0.105, 0.7, 8, ironDark, -0.22, 0.7, 0.1, 0.18);
  k.cyl(tank, 0.1, 0.1, 0.06, 8, charcoal, -0.23, 1.04, 0.05, 0.18);
  const tankPlate = k.box(tank, 0.55, 0.38, 0.05, rust, 0, 0.22, -0.9, -0.3, 0, 0, 0.012);
  monster.armour(tankPlate, 0.8);
  // Feed hoses from the funnel's throat to the tank.
  for (const sx of [-1, 1]) k.strut(torso, [sx * 0.2, -0.05, -0.3], [sx * 0.38, -0.2, -0.85], 0.05, hose);

  /* --- the head: a wedge with one great lens, on a neck under the funnel --- */
  const neck = k.node(torso, 0, -0.3, 0.52);
  k.box(neck, 0.44, 0.36, 0.34, ironDark, 0, 0, 0.05, 0, 0, 0, 0.05);
  const head = k.node(neck, 0, -0.04, 0.2);
  head.scale.setScalar(1.3);
  const skull = k.box(head, 0.74, 0.5, 0.86, iron, 0, 0, 0.3, 0, 0, 0, 0.07);
  k.box(head, 0.82, 0.09, 0.62, ironDark, 0, 0.29, 0.28, -0.14, 0, 0, 0.02);
  const snout = k.box(head, 0.5, 0.3, 0.4, ironDark, 0, -0.1, 0.74, 0, 0, 0, 0.05);
  const eyeZ = 0.745;
  k.cyl(head, 0.16, 0.16, 0.08, 18, lens, 0, 0.08, eyeZ, Math.PI / 2);
  k.torus(head, 0.175, 0.026, ironDark, 0, 0.08, eyeZ + 0.02, 0, 0, 0, 8, 22);
  for (const sx of [-1, 1]) {
    k.cyl(head, 0.065, 0.065, 0.06, 12, lensSmall, sx * 0.3, 0.02, 0.62, Math.PI / 2, 0, sx * 0.0).rotation.set(Math.PI / 2, 0, 0);
    for (let i = 0; i < 3; i++) k.box(head, 0.03, 0.05, 0.3, charcoal, sx * 0.375, -0.1 + i * 0.09, 0.3, 0, 0, 0, 0.008);
  }
  const antennae = [];
  for (const sx of [-1, 1]) {
    const root = k.node(head, sx * 0.2, 0.3, 0.1, -0.2, 0, sx * 0.3);
    k.strut(root, [0, 0, 0], [0, 0.7, 0.14], 0.015, steel, 5, 0.022);
    k.strut(root, [0, 0.7, 0.14], [0, 1.2, 0.5], 0.008, steel, 5, 0.015);
    antennae.push({ root, sx });
  }
  const jaws = [];
  for (const sx of [-1, 1]) {
    const hinge = k.node(head, sx * 0.22, -0.28, 0.5);
    k.box(hinge, 0.1, 0.09, 0.78, steel, 0, 0, 0.38, 0, 0, 0, 0.015);
    for (let i = 0; i < 4; i++) k.cone(hinge, 0.034, 0.17, 4, steel, -sx * 0.045, 0.1, 0.14 + i * 0.17, 0, 0, 0);
    jaws.push({ hinge, sx });
  }
  const muzzle = k.node(head, 0, -0.05, 0.9);
  monster.muzzle = muzzle;
  monster.armour(skull, 0.4);
  monster.armour(snout, 0.7);

  /* --- the blades: shoulder -> upper arm -> elbow -> forearm -> blade --- */
  const arms = [];
  const bladeGeo = new THREE.ExtrudeGeometry(
    new THREE.Shape(scytheOutline(1.8, 0.34, 0.24).map(([x, y]) => new THREE.Vector2(x, y))),
    { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }
  );
  bladeGeo.translate(0, 0, -0.03);
  bladeGeo.rotateY(-Math.PI / 2);          // length along +z, curving toward -y
  monster.own(bladeGeo);
  for (const sx of [-1, 1]) {
    const shoulder = k.node(torso, sx * 0.82, 0.3, 0.22, -0.9);
    k.cyl(shoulder, 0.22, 0.22, 0.4, 16, rust, 0, 0, 0, 0, 0, Math.PI / 2);
    k.box(shoulder, 0.28, 0.3, 1.05, iron, 0, 0, 0.55, 0, 0, 0, 0.05);
    k.strut(shoulder, [sx * 0.17, 0.2, 0.15], [sx * 0.14, 0.18, 0.85], 0.04, steel, 7);
    const elbow = k.node(shoulder, 0, 0, 1.05, 0.5);
    k.cyl(elbow, 0.18, 0.18, 0.36, 16, ironDark, 0, 0, 0, 0, 0, Math.PI / 2);
    k.box(elbow, 0.2, 0.22, 0.9, iron, 0, 0, 0.46, 0, 0, 0, 0.04);
    const blade = new THREE.Mesh(bladeGeo, steel);
    blade.position.set(0, 0, 0.82);
    blade.rotation.z = sx * 0.2;
    elbow.add(blade);
    arms.push({ sx, shoulder, elbow, blade });
    if (sx < 0) monster.armour(blade, 0.25);
  }

  /* --- legs: two to hold the front, two to jump --- */
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = k.node(torso, sx * 0.72, -0.3, -0.72);
    k.sph(hip, 0.25, ironDark, 0, 0, 0);
    k.strut(hip, [0, 0, 0], [sx * 0.42, 0.5, -0.5], 0.15, iron, 9, 0.18);
    const knee = k.node(hip, sx * 0.42, 0.5, -0.5);
    k.sph(knee, 0.21, rust, 0, 0, 0);
    k.strut(knee, [0, 0, 0], [sx * 0.08, -1.65, 0.5], 0.11, iron, 9, 0.15);
    k.strut(knee, [sx * 0.22, 0.0, 0.1], [sx * 0.2, -1.0, 0.36], 0.045, steel, 7);
    const foot = k.node(knee, sx * 0.08, -1.65, 0.5);
    k.box(foot, 0.44, 0.1, 0.7, ironDark, 0, 0.02, 0.1, 0, 0, 0, 0.035);
    k.box(foot, 0.26, 0.24, 0.26, iron, 0, 0.16, -0.08, 0, 0, 0, 0.05);
    legs.push({ sx, hip, knee, rear: true });

    const fh = k.node(torso, sx * 0.62, -0.38, 0.5);
    k.sph(fh, 0.17, ironDark, 0, 0, 0);
    k.strut(fh, [0, 0, 0], [sx * 0.4, 0.2, 0.42], 0.1, iron, 8, 0.13);
    const fk = k.node(fh, sx * 0.4, 0.2, 0.42);
    k.sph(fk, 0.15, rust, 0, 0, 0);
    k.strut(fk, [0, 0, 0], [sx * 0.1, -1.0, 0.18], 0.07, iron, 8, 0.1);
    const ff = k.node(fk, sx * 0.1, -1.0, 0.18);
    k.box(ff, 0.3, 0.09, 0.44, ironDark, 0, 0.01, 0.06, 0, 0, 0, 0.03);
    legs.push({ sx, hip: fh, knee: fk, rear: false });
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      const bob = idle * Math.sin(t * 1.9) * 0.022;
      const crouch = 0.09 * up + 0.05 * s.roar + 0.07 * s.hurt;
      torso.position.y = TORSO_Y + bob - crouch - s.throes * 0.3;
      // It leans back to gather, drives forward on the blow, throws its head up to roar and reels under a hit.
      torso.rotation.x = 0.04 - 0.16 * up + 0.24 * down - 0.22 * s.roar - 0.18 * s.hurt + s.throes * 0.2;
      torso.rotation.z = Math.sin(t * 43) * 0.03 * s.hurt + Math.sin(t * 31) * 0.05 * s.throes;
      for (const a of arms) {
        const flail = s.throes * Math.sin(t * 17 + a.sx * 2) * 0.5;
        const sway = idle * Math.sin(t * 1.3 + a.sx) * 0.05;
        a.shoulder.rotation.x = -0.9 + sway - up * 0.65 + down * 1.3 - s.roar * 0.35 + flail;
        a.shoulder.rotation.y = a.sx * (-0.1 + up * 0.4 + s.roar * 0.55 - down * 0.35);
        a.elbow.rotation.x = 0.5 - up * 0.3 + down * 0.4 - s.roar * 0.15 + idle * Math.sin(t * 2.1 + a.sx) * 0.06;
      }
      const open = Math.max(s.roar * 0.6, up * 0.55, down * 0.35);
      for (const j of jaws) j.hinge.rotation.y = -j.sx * (open * 0.55 + idle * Math.sin(t * 5) * 0.015);
      head.rotation.x = -0.32 * s.roar - 0.2 * up + 0.2 * down + 0.2 * s.throes;
      head.rotation.y = idle * Math.sin(t * 0.8) * 0.12;
      for (const a of antennae) {
        a.root.rotation.z = a.sx * 0.3 + idle * Math.sin(t * 2.6 + a.sx) * 0.1;
        a.root.rotation.x = -0.2 + idle * Math.sin(t * 2.1) * 0.08;
      }
      for (const l of legs) {
        l.knee.rotation.x = crouch * (l.rear ? 1.6 : 0.8) + idle * Math.sin(t * 0.9 + l.sx) * 0.015;
        l.hip.rotation.x = -crouch * 0.4;
      }
    }
  };
}

/* ======================================================================
   THE COMPRESSOR
   A reciprocating gas compressor that stands up on four hydraulic legs. A receiver drum is its body and a pressure gauge its face;
   its arms are two cylinder blocks whose piston rods punch; a flywheel turns on its back, faster the more it is hurt, and the
   needle follows the wheel into the red.
   ====================================================================== */

/** A pressure gauge's face: dark enamel, a ring of ticks, numbers, a red arc at the top of the range. */
function gaugeFace(size = 256) {
  try {
    const c = canvas2d(size, size);
    const g = c.getContext('2d');
    g.fillStyle = '#d8d2c0';
    g.fillRect(0, 0, size, size);
    const cx = size / 2;
    const a0 = -2.3 - Math.PI / 2;
    const span = 4.6;
    g.lineCap = 'butt';
    // The red end of the range.
    g.strokeStyle = '#a8321f';
    g.lineWidth = size * 0.07;
    g.beginPath();
    g.arc(cx, cx, size * 0.4, a0 + span * 0.78, a0 + span);
    g.stroke();
    g.strokeStyle = '#1c1a17';
    for (let i = 0; i <= 40; i++) {
      const a = a0 + (span * i) / 40;
      const major = i % 5 === 0;
      g.lineWidth = major ? size * 0.016 : size * 0.007;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * size * (major ? 0.31 : 0.34), cx + Math.sin(a) * size * (major ? 0.31 : 0.34));
      g.lineTo(cx + Math.cos(a) * size * 0.37, cx + Math.sin(a) * size * 0.37);
      g.stroke();
    }
    g.fillStyle = '#1c1a17';
    g.font = `bold ${size * 0.075}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i <= 8; i++) {
      const a = a0 + (span * i) / 8;
      g.fillText(String(i), cx + Math.cos(a) * size * 0.23, cx + Math.sin(a) * size * 0.23);
    }
    g.font = `${size * 0.05}px sans-serif`;
    g.fillText('BAR', cx, cx + size * 0.14);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  } catch (e) {
    return null;
  }
}

function buildCompressor(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x8d9488);
  const ironDark = k.plate(0x4d524d);
  const blue = k.plate(0x4f6b7a);
  const rust = k.plate(0xa9622c);
  const charcoal = k.std(0x1f1f1d, { rough: 0.85, metal: 0.4 });
  const steel = k.std(0xd6d6cf, { rough: 0.22, metal: 0.95 });
  const brass = k.std(0xb8913f, { rough: 0.4, metal: 0.85 });
  const lensA = k.glow(AMBER, 2.0);
  const steam = monster.mat(new THREE.MeshStandardMaterial({ color: 0xdfe6e6, roughness: 1, metalness: 0, transparent: true, opacity: 0.0, depthWrite: false }));
  const faceTex = gaugeFace();
  if (faceTex) monster.own(faceTex);
  const face = monster.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: faceTex, roughness: 0.55, metalness: 0.0 }));

  const TORSO_Y = 2.3;
  const body = k.node(monster.group, 0, 0, 0);
  const torso = k.node(body, 0, TORSO_Y, 0);

  /* --- the receiver: a vertical drum with domed ends, hooped --- */
  k.mesh(torso, new THREE.CapsuleGeometry(0.85, 1.0, 8, 24), blue, 0, 0, -0.05);
  for (const y of [-0.62, -0.2, 0.62]) k.torus(torso, 0.865, 0.04, ironDark, 0, y, -0.05, Math.PI / 2, 0, 0, 6, 32);
  k.torus(torso, 0.865, 0.045, rust, 0, 0.2, -0.05, Math.PI / 2, 0, 0, 6, 32);
  k.bolts(torso, Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 1.6 - Math.PI * 0.8; return [Math.sin(a) * 0.87, -0.2 + 0.0, Math.cos(a) * 0.87 - 0.05]; }), 0.026, charcoal, [0, 1, 0]);

  /* --- the face: a gauge in a brass bezel, two sight-glass eyes over it --- */
  const gauge = k.node(torso, 0, 0.02, 0.8);
  k.cyl(gauge, 0.5, 0.5, 0.12, 32, ironDark, 0, 0, 0, Math.PI / 2);
  k.torus(gauge, 0.5, 0.06, brass, 0, 0, 0.05, 0, 0, 0, 10, 36);
  k.mesh(gauge, new THREE.CircleGeometry(0.46, 40), face, 0, 0, 0.07);
  const needlePivot = k.node(gauge, 0, 0, 0.1);
  k.box(needlePivot, 0.035, 0.4, 0.015, charcoal, 0, 0.14, 0, 0, 0, 0, 0.004);
  k.box(needlePivot, 0.045, 0.16, 0.015, charcoal, 0, -0.1, 0, 0, 0, 0, 0.004);
  k.cyl(needlePivot, 0.045, 0.045, 0.03, 12, brass, 0, 0, 0.01, Math.PI / 2);
  for (const sx of [-1, 1]) {
    k.cyl(torso, 0.17, 0.17, 0.14, 16, ironDark, sx * 0.4, 0.78, 0.55, Math.PI / 2 - 0.35);
    k.cyl(torso, 0.12, 0.12, 0.05, 16, lensA, sx * 0.4, 0.8, 0.62, Math.PI / 2 - 0.35);
    k.torus(torso, 0.17, 0.025, brass, sx * 0.4, 0.8, 0.605, -0.35, 0, 0, 8, 20);
  }
  // the manifold: a pipe run across the chest under the gauge, with a relief valve at its middle that vents
  k.strut(torso, [-0.85, -0.62, 0.62], [0.85, -0.62, 0.62], 0.07, ironDark, 10);
  const valve = k.node(torso, 0, -0.62, 0.7);
  k.cyl(valve, 0.11, 0.14, 0.26, 12, rust, 0, 0, 0.0, Math.PI / 2);
  const muzzle = k.node(valve, 0, 0, 0.18);
  monster.muzzle = muzzle;
  const compPlate = k.box(torso, 0.8, 0.34, 0.06, rust, 0, -0.95, 0.5, -0.35, 0, 0, 0.012);
  monster.armour(compPlate, 0.4);

  /* --- the stacks: two chimneys on top that breathe steam --- */
  const puffs = [];
  for (const sx of [-1, 1]) {
    k.cyl(torso, 0.1, 0.13, 0.7, 10, ironDark, sx * 0.42, 1.2, -0.25);
    k.cyl(torso, 0.14, 0.11, 0.1, 10, charcoal, sx * 0.42, 1.58, -0.25);
    const puff = k.mesh(torso, new THREE.IcosahedronGeometry(0.25, 1), steam, sx * 0.42, 1.8, -0.25);
    puffs.push({ puff, sx });
  }
  k.cyl(torso, 0.07, 0.09, 0.4, 8, steel, 0, 1.1, -0.5, 0.2);   // the safety valve

  /* --- the flywheel on its back: a spoked wheel, a crank, the cross-head it drives --- */
  const wheel = k.node(torso, 0, 0.1, -1.05);
  k.torus(wheel, 0.95, 0.12, ironDark, 0, 0, 0, 0, Math.PI / 2, 0, 10, 36);
  k.cyl(wheel, 0.2, 0.2, 0.34, 16, steel, 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.beam(wheel, [0, 0, 0], [0, Math.cos(a) * 0.9, Math.sin(a) * 0.9], 0.1, 0.07, iron);
  }
  k.box(wheel, 0.28, 0.2, 0.2, rust, 0, 0.82, 0, 0, 0, 0, 0.02);   // the counterweight
  const wheelBase = k.node(torso, 0, 0.1, -1.05);
  for (const sx of [-1, 1]) k.beam(wheelBase, [sx * 0.55, -1.05, 0.05], [sx * 0.2, 0.0, 0], 0.1, 0.12, ironDark);

  /* --- the arms: shoulder -> cylinder block with cooling fins -> piston rod -> crosshead --- */
  const arms = [];
  for (const sx of [-1, 1]) {
    const shoulder = k.node(torso, sx * 1.15, 0.42, 0.1, 0.1);
    k.sph(shoulder, 0.3, ironDark, 0, 0, 0);
    k.cyl(shoulder, 0.34, 0.34, 1.15, 20, iron, sx * 0.0, 0, 0.62, Math.PI / 2);
    for (let i = 0; i < 6; i++) k.cyl(shoulder, 0.43, 0.43, 0.05, 22, ironDark, 0, 0, 0.2 + i * 0.16, Math.PI / 2);
    monster.armour(k.cyl(shoulder, 0.28, 0.4, 0.18, 18, rust, 0, 0, 1.24, Math.PI / 2), sx < 0 ? 0.3 : 0.65);          // cylinder head
    k.cyl(shoulder, 0.14, 0.14, 0.12, 12, brass, 0, 0, 1.36, Math.PI / 2);
    const rod = k.node(shoulder, 0, 0, 1.36);
    k.cyl(rod, 0.09, 0.09, 1.1, 12, steel, 0, 0, 0.5, Math.PI / 2);
    k.cyl(rod, 0.3, 0.3, 0.34, 18, ironDark, 0, 0, 1.1, Math.PI / 2);                // the crosshead: the fist
    k.cyl(rod, 0.34, 0.34, 0.06, 18, steel, 0, 0, 1.3, Math.PI / 2);
    k.bolts(rod, Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * 0.23, Math.sin(a) * 0.23, 1.28]; }), 0.028, charcoal, [0, 0, 1]);
    arms.push({ sx, shoulder, rod });
  }

  /* --- the legs: a hull under the drum and four hydraulic stilts --- */
  k.box(torso, 1.9, 0.5, 1.6, ironDark, 0, -1.28, 0, 0, 0, 0, 0.07);
  k.box(torso, 1.5, 0.12, 1.2, charcoal, 0, -1.55, 0, 0, 0, 0, 0.03);
  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const hip = k.node(torso, sx * 0.95, -1.2, sz * 0.62);
    k.sph(hip, 0.3, rust, 0, 0, 0);
    k.strut(hip, [0, 0, 0], [sx * 0.5, -0.45, sz * 0.12], 0.2, iron, 10, 0.24);
    const knee = k.node(hip, sx * 0.5, -0.45, sz * 0.12);
    k.sph(knee, 0.25, ironDark, 0, 0, 0);
    k.strut(knee, [0, 0, 0], [sx * 0.08, -0.62, 0], 0.16, steel, 10, 0.2);
    k.strut(knee, [sx * 0.26, 0.05, 0.18], [sx * 0.24, -0.5, 0.18], 0.06, brass, 7);
    const foot = k.node(knee, sx * 0.08, -0.62, 0);
    k.box(foot, 0.62, 0.14, 0.78, ironDark, 0, 0.02, sz * 0.05, 0, 0, 0, 0.04);
    k.box(foot, 0.34, 0.2, 0.3, iron, 0, 0.17, 0, 0, 0, 0, 0.05);
    legs.push({ sx, sz, hip, knee });
  }

  let wheelAngle = 0;
  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      // The wheel turns faster the more it is hurt and the more it has gathered; the pistons follow its crank.
      wheelAngle += (s.calm ? 0 : s.dt) * (2.2 + s.wound * 5 + up * 3);
      wheel.rotation.x = wheelAngle;
      const pump = idle * Math.sin(wheelAngle * 2);
      torso.position.y = TORSO_Y + idle * Math.sin(t * 2.4) * 0.018 - 0.1 * up - 0.06 * s.hurt - s.throes * 0.4;
      torso.rotation.x = -0.1 * up + 0.14 * down - 0.14 * s.roar - 0.12 * s.hurt + s.throes * 0.18;
      torso.rotation.z = Math.sin(t * 40) * 0.025 * s.hurt + Math.sin(t * 29) * 0.04 * s.throes + idle * Math.sin(wheelAngle * 2) * 0.004;
      // The needle goes up with the wound, up again as it gathers and into the red at the blow.
      const v = clamp01(0.22 + 0.5 * s.wound + 0.22 * up + 0.2 * down + 0.05 * pump + 0.12 * s.roar + s.throes * 0.3 * Math.sin(t * 30));
      needlePivot.rotation.z = -(-2.3 + 4.6 * v);
      for (const a of arms) {
        a.shoulder.rotation.x = 0.1 - up * 0.75 + down * 0.4 - s.roar * 0.35 + s.throes * Math.sin(t * 19 + a.sx) * 0.4;
        a.shoulder.rotation.y = a.sx * (0.05 + up * 0.3 + s.roar * 0.5 - down * 0.2);
        // the rod: pumping at idle, drawn back to gather, driven out at the blow
        a.rod.position.z = 1.36 + 0.07 * pump * (a.sx > 0 ? 1 : -1) - up * 0.45 + down * 0.9;
      }
      for (const l of legs) {
        l.knee.rotation.x = (0.05 + 0.15 * up) * l.sz * 0.3;
        l.hip.rotation.z = idle * Math.sin(t * 1.1 + l.sx) * 0.004;
      }
      // Steam: a breath at idle, a gout when it vents (roar) or is hurt.
      const vent = clamp01(0.15 + 0.5 * s.roar + 0.4 * s.hurt + 0.3 * up + 0.5 * s.wound * (0.5 + 0.5 * Math.sin(t * 5)));
      for (const p of puffs) {
        const grow = 0.55 + vent * 1.3 + idle * Math.sin(t * 3 + p.sx) * 0.12;
        p.puff.scale.set(grow, grow * (1 + vent * 0.8), grow);
        p.puff.position.y = 1.78 + vent * 0.28;
      }
      steam.opacity = 0.2 + vent * 0.4;
    }
  };
}

/* ======================================================================
   THE CRUCIBLE
   A furnace pot hung in a gantry, a face of tap-holes on its belly. It tilts back to gather, forward to pour slag, lifts its lid to
   vent; the molten surface and the seam under the lid are its only light.
   ====================================================================== */

function buildCrucible(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x77706a);
  const ironDark = k.plate(0x403b37);
  const brick = k.plate(0x9a6048);
  const brickDark = k.plate(0x6a4434);
  const brass = k.std(0xb48a3a, { rough: 0.4, metal: 0.85 });
  const charcoal = k.std(0x1d1a18, { rough: 0.9, metal: 0.3 });
  const steel = k.std(0xc8c4ba, { rough: 0.3, metal: 0.9 });
  const rust = k.plate(0xa85a26);
  const magma = k.glow(0xff6a1a, 2.6);
  const magmaSoft = k.glow(0xff8a2a, 1.6);
  const slag = monster.mat(new THREE.MeshStandardMaterial({ color: 0x2a0d05, roughness: 0.6, metalness: 0.1, emissive: 0xff5a14, emissiveIntensity: 2.0, transparent: true, opacity: 0.95 }));
  const steam = monster.mat(new THREE.MeshStandardMaterial({ color: 0xe0dcd4, roughness: 1, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));

  const body = k.node(monster.group, 0, 0, 0);
  const AXIS_Y = 3.3;

  /* --- the gantry: two A-frames on skids, a cross beam, bearing blocks on the pins --- */
  for (const sx of [-1, 1]) {
    k.beam(body, [sx * 1.9, 0.2, 0.95], [sx * 1.4, AXIS_Y - 0.1, 0.12], 0.3, 0.3, iron);
    k.beam(body, [sx * 1.9, 0.2, -0.95], [sx * 1.4, AXIS_Y - 0.1, -0.12], 0.3, 0.3, iron);
    k.beam(body, [sx * 1.74, 1.2, 0.58], [sx * 1.74, 1.2, -0.58], 0.18, 0.18, ironDark);
    k.beam(body, [sx * 1.88, 0.5, 0.9], [sx * 1.6, 1.9, -0.45], 0.1, 0.1, ironDark);
    k.box(body, 0.8, 0.22, 2.6, ironDark, sx * 1.9, 0.11, 0, 0, 0, 0, 0.05);       // the skid
    k.bolts(body, [-1.0, -0.5, 0, 0.5, 1.0].map(z => [sx * 1.9, 0.23, z]), 0.04, charcoal, [0, 1, 0]);
    k.box(body, 0.62, 0.62, 0.86, ironDark, sx * 1.4, AXIS_Y, 0, 0, 0, 0, 0.06);    // the bearing block
    k.cyl(body, 0.27, 0.27, 0.42, 18, steel, sx * 1.05, AXIS_Y, 0, 0, 0, Math.PI / 2);   // the pin
    k.torus(body, 0.3, 0.04, brass, sx * 1.12, AXIS_Y, 0, 0, Math.PI / 2, 0, 8, 22);
    k.box(body, 0.46, 0.22, 0.46, rust, sx * 1.9, 0.32, 0.95, 0, 0, 0, 0.03);
  }
  k.beam(body, [-1.4, AXIS_Y + 0.42, 0], [1.4, AXIS_Y + 0.42, 0], 0.34, 0.5, ironDark);
  k.beam(body, [-1.0, AXIS_Y + 0.7, 0], [1.0, AXIS_Y + 0.7, 0], 0.12, 0.12, steel);

  /* --- the pot: lathed, hooped in brass, a face of tap-holes on its belly --- */
  const pivot = k.node(body, 0, AXIS_Y, 0);
  const pot = k.node(pivot, 0, -0.4, 0);
  const profile = [[0.02, -1.5], [0.55, -1.46], [0.88, -1.12], [1.04, -0.55], [1.0, 0.0], [0.84, 0.45], [0.66, 0.68], [0.72, 0.8], [0.78, 0.9]];
  const shell = k.lathe(pot, profile, brick, 0, 0, 0, 36);
  shell.material.side = THREE.DoubleSide;
  // the inside: a dark floor and the molten surface, a hand under the rim
  k.mesh(pot, new THREE.CircleGeometry(0.66, 32).rotateX(-Math.PI / 2), magma, 0, 0.62, 0);
  for (const [y, r, m] of [[-1.05, 0.9, brass], [-0.35, 1.05, ironDark], [0.3, 0.93, brass]]) k.torus(pot, r + 0.02, 0.05, m, 0, y, 0, Math.PI / 2, 0, 0, 8, 40);
  k.bolts(pot, Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.sin(a) * 1.07, -0.35, Math.cos(a) * 1.07]; }), 0.035, steel, [0, 1, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    k.box(pot, 0.1, 0.9, 0.06, ironDark, Math.sin(a) * 0.98, -0.8, Math.cos(a) * 0.98, 0, a, 0, 0.012);
  }
  // the face: two slit eyes cut through the belly, a tap-hole for a mouth
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = k.box(pot, 0.4, 0.1, 0.07, magma, sx * 0.4, -0.12, 0.98, 0, sx * 0.4, sx * -0.28, 0.01);
    eyes.push(eye);
    k.box(pot, 0.5, 0.05, 0.05, ironDark, sx * 0.4, 0.0, 1.0, 0, sx * 0.4, sx * -0.28, 0.01);
  }
  const mouth = k.node(pot, 0, -0.78, 1.0, 0.0);
  k.torus(mouth, 0.24, 0.07, ironDark, 0, 0, 0, 0, 0, 0, 8, 22);
  k.mesh(mouth, new THREE.CircleGeometry(0.2, 20), magmaSoft, 0, 0, 0.02);
  const potPlate = k.box(pot, 0.7, 0.5, 0.06, rust, 0.0, -0.55, 1.1, 0.12, 0, 0, 0.015);
  monster.armour(potPlate, 0.45);
  const potPlate2 = k.box(pot, 0.5, 0.7, 0.06, brickDark, 0.92, -0.2, 0.4, 0, 1.0, 0, 0.015);
  monster.armour(potPlate2, 0.7);

  /* --- the lid: a clamped cap on the rim that lifts to vent --- */
  const lid = k.node(pot, 0, 0.9, 0);
  k.lathe(lid, [[0.8, 0.0], [0.74, 0.1], [0.5, 0.34], [0.2, 0.52], [0.0, 0.56]], ironDark, 0, 0, 0, 28);
  k.torus(lid, 0.8, 0.045, brass, 0, 0.03, 0, Math.PI / 2, 0, 0, 8, 34);
  k.sph(lid, 0.15, steel, 0, 0.62, 0);
  k.torus(lid, 0.2, 0.03, steel, 0, 0.72, 0, Math.PI / 2, 0, 0);
  k.torus(lid, 0.77, 0.03, magma, 0, -0.02, 0, Math.PI / 2, 0, 0, 6, 34);   // the seam of light under the lid
  const puff = k.mesh(lid, new THREE.IcosahedronGeometry(0.4, 1), steam, 0, 0.9, 0);
  // clamps: three toggles that open with the lid
  const clamps = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const c = k.node(pot, Math.sin(a) * 0.86, 0.78, Math.cos(a) * 0.86, 0, a, 0);
    k.box(c, 0.1, 0.34, 0.07, steel, 0, 0, 0.05, 0, 0, 0, 0.012);
    clamps.push(c);
  }

  /* --- the slag it pours, and the point it pours from --- */
  const stream = k.cyl(body, 0.15, 0.1, 1, 10, slag, 0, 1.5, 1.05);
  stream.scale.y = 0.001;
  const muzzle = k.node(body, 0, 2.8, 1.05);
  monster.muzzle = muzzle;
  k.cyl(body, 0.5, 0.6, 0.06, 18, magma, 0, 0.04, 1.05);          // the pool it pours into
  const pool = body.children[body.children.length - 1];
  pool.scale.setScalar(0.001);

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      // It tilts back to gather, forward to pour, and swings in its pins when it is struck.
      const swing = Math.sin(t * 5) * s.hurt * 0.07;
      pivot.rotation.x = -0.18 * up + 1.25 * down - 0.1 * s.roar + s.throes * 0.3 * Math.sin(t * 9) + idle * Math.sin(t * 0.9) * 0.012;
      pivot.rotation.z = swing + idle * Math.sin(t * 0.7) * 0.01 + s.throes * Math.sin(t * 21) * 0.06;
      // The lid rises on a roar, a gather and a pour; the clamps drop away from it.
      const lift = clamp01(s.roar * 0.9 + up * 0.5 + down * 1.0 + s.wound * 0.12 * (0.5 + 0.5 * Math.sin(t * 3)));
      lid.position.y = 0.9 + lift * 0.55 + (s.calm ? 0 : Math.sin(t * 22) * 0.012 * s.roar);
      lid.position.z = -down * 0.55;
      lid.rotation.x = -down * 0.9;
      for (const c of clamps) c.rotation.x = lift * 1.1;
      // Steam off the open pot; it thickens as the pot is hurt.
      const vent = clamp01(0.1 + lift * 0.9 + s.wound * 0.3);
      puff.scale.setScalar(0.5 + vent * 1.3 + idle * Math.sin(t * 3.4) * 0.1);
      steam.opacity = 0.12 + 0.3 * vent;
      // The pour: a column from the lip to the pool, only while the pot is tipped.
      const pour = clamp01((down - 0.35) / 0.5);
      stream.scale.set(1 + 0.2 * Math.sin(t * 30), Math.max(0.001, pour * 2.7), 1 + 0.2 * Math.cos(t * 27));
      stream.position.y = 2.8 - pour * 1.35;
      pool.scale.setScalar(Math.max(0.001, pour * (1.2 + 0.2 * Math.sin(t * 12))));
      body.position.y = -s.throes * 0.5 * clamp01(s.throes);
      body.rotation.z = Math.sin(t * 38) * 0.012 * s.hurt;
      body.rotation.x = s.throes * 0.06 * Math.sin(t * 11);
    }
  };
}

/* ======================================================================
   THE BASALT WARDEN
   Jointed columnar basalt: hexagonal prisms with cleavage planes, bundled into a colossus. Magma shows in its seams, its heart and
   the slit of its visor, and brightens as it is hurt. Pieces of its own lattice hang about it.
   ====================================================================== */

function buildWarden(monster) {
  const k = new Kit(monster);
  const rock = k.plate(0x8a8892, { flat: true });
  const rockDark = k.plate(0x4c4b53, { flat: true });
  const rockLight = k.plate(0xaaa8b0, { flat: true });
  const magma = k.glow(0xff4818, 2.6);
  const magmaSoft = k.glow(0xff6a24, 1.6);

  const hexMesh = new THREE.CylinderGeometry(1, 0.95, 1, 6);
  monster.own(hexMesh);
  /** One basalt column: a hexagonal prism, `r` across and `h` tall, standing on y = 0 of its own node (turned on its axis by `yaw`). */
  const col = (parent, r, h, mat, x, y, z, yaw = 0, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(hexMesh, mat);
    m.scale.set(r, h, r);
    m.position.set(x, y + h / 2, z);
    m.rotation.set(rx, yaw, rz);
    parent.add(m);
    return m;
  };
  /** A column hung from its node's origin downward (an arm, a thigh): top at y = 0. */
  const hang = (parent, r, h, mat, x = 0, z = 0, yaw = 0) => col(parent, r, h, mat, x, -h, z, yaw);
  /** A cleavage plane: a thin dark disc on a column's face. */
  const joint = (parent, r, y, z = 0, x = 0) => col(parent, r * 1.04, 0.07, rockDark, x, y, z);

  const root = k.node(monster.group, 0, 0, 0);

  /* --- legs: thigh, knee slab, shin, a broad foot --- */
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = k.node(root, sx * 0.85, 2.0, 0);
    hang(hip, 0.56, 1.05, rock, 0, 0, sx);
    joint(hip, 0.56, -0.5);
    const knee = k.node(hip, 0, -1.05, 0);
    col(knee, 0.64, 0.3, rockDark, 0, -0.16, 0.04, 0.2);
    hang(knee, 0.5, 0.78, rock, 0, 0.02, -sx);
    k.box(knee, 0.2, 0.46, 0.06, magmaSoft, sx * 0.22, -0.55, 0.52, 0, 0, 0, 0.008);
    const foot = k.node(knee, 0, -1.1, 0.1);
    col(foot, 0.86, 0.34, rockDark, 0, 0, 0.12, 0.3);
    col(foot, 0.5, 0.26, rock, 0, 0.34, 0.0, 0.1);
    legs.push({ sx, hip, knee });
  }
  col(root, 1.25, 0.55, rockDark, 0, 1.95, 0, 0.1);   // the pelvis

  /* --- the chest: a waist, a flared breast, a heart in a plate --- */
  const chest = k.node(root, 0, 2.5, 0);
  col(chest, 0.95, 0.75, rock, 0, 0, 0, 0.4);
  const breast = k.node(chest, 0, 0.75, 0);
  col(breast, 1.5, 1.35, rock, 0, 0, 0, 0.0);
  joint(breast, 1.5, 0.62);
  for (const sx of [-1, 1]) {
    k.box(breast, 0.06, 1.1, 0.06, magma, sx * 0.62, 0.7, 1.0, 0, 0, 0, 0.01);
    k.box(breast, 0.06, 0.7, 0.06, magmaSoft, sx * 1.1, 0.55, 0.62, 0, -0.6 * sx, 0, 0.01);
  }
  col(breast, 0.6, 0.12, rockDark, 0, 0.65, 1.2, 0, Math.PI / 2);
  col(breast, 0.4, 0.1, magma, 0, 0.65, 1.28, 0, Math.PI / 2);   // the heart
  const chestPlate = col(breast, 0.7, 0.26, rockLight, 0, 0.18, 1.18, 0.0, Math.PI / 2 - 0.35);
  monster.armour(chestPlate, 0.5);
  // the organ-pipe ridge down its back
  [[-0.9, 1.6, 0.4], [-0.45, 2.3, 0.36], [0, 2.7, 0.42], [0.45, 2.2, 0.34], [0.9, 1.5, 0.4]].forEach(([x, h, r], i) => {
    col(breast, r, h, i % 2 ? rockLight : rock, x, 0.5, -1.1, i * 0.4);
  });

  /* --- the head: a block set between the shoulders, a visor of magma, two short horns --- */
  const head = k.node(breast, 0, 1.25, 0.4);
  head.scale.setScalar(1.2);
  k.box(head, 0.98, 0.78, 0.96, rockDark, 0, 0.36, 0, 0, 0, 0, 0.06);
  k.box(head, 0.8, 0.12, 0.1, magma, 0, 0.42, 0.5, 0, 0, 0, 0.012);
  k.box(head, 0.12, 0.4, 0.1, magmaSoft, 0.2, 0.3, 0.5, 0, 0, 0, 0.01);
  k.box(head, 0.12, 0.4, 0.1, magmaSoft, -0.2, 0.3, 0.5, 0, 0, 0, 0.01);
  const brow = k.box(head, 1.1, 0.22, 0.4, rock, 0, 0.78, 0.35, 0.2, 0, 0, 0.04);
  monster.armour(brow, 0.38);
  for (const sx of [-1, 1]) col(head, 0.2, 0.85, rockLight, sx * 0.62, 0.5, -0.1, 0, 0, -sx * 0.45);
  const muzzle = k.node(head, 0, 0.4, 0.55);
  monster.muzzle = muzzle;

  /* --- the arms: a pauldron, a thick upper arm, an elbow slab, a thicker forearm, a hex fist --- */
  const arms = [];
  for (const sx of [-1, 1]) {
    const shoulder = k.node(breast, sx * 1.95, 0.95, 0);
    const pauldron = col(shoulder, 0.92, 0.5, rockLight, sx * -0.1, 0.0, 0, 0.3);
    monster.armour(pauldron, sx < 0 ? 0.3 : 0.62);
    col(shoulder, 0.64, 0.5, rockDark, 0, -0.1, 0, 0, 0, Math.PI / 2).rotation.z = Math.PI / 2;
    const arm = k.node(shoulder, 0, -0.1, 0);
    hang(arm, 0.5, 1.7, rock, 0, 0, sx * 0.3);
    joint(arm, 0.5, -0.85);
    k.box(arm, 0.06, 1.2, 0.06, magmaSoft, sx * 0.4, -0.95, 0.38, 0, 0, 0, 0.01);
    const elbow = k.node(arm, 0, -1.7, 0);
    col(elbow, 0.58, 0.34, rockDark, 0, -0.17, 0.0, 0.2);
    hang(elbow, 0.58, 1.4, rock, 0, 0.05, -sx * 0.2).position.y -= 0.12;
    const fist = k.node(elbow, 0, -1.65, 0.1);
    col(fist, 0.95, 0.85, rockLight, 0, -0.5, 0.1, 0.5);
    k.box(fist, 1.35, 0.1, 0.1, magma, 0, -0.1, 0.78, 0, 0, 0, 0.012);
    for (const dx of [-0.42, 0, 0.42]) col(fist, 0.2, 0.3, rockDark, dx, -0.72, 0.72, 0.2);
    arms.push({ sx, shoulder, elbow, fist });
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      root.position.y = idle * Math.sin(t * 1.6) * 0.02 - 0.12 * up - 0.06 * s.hurt - s.throes * 0.5;
      chest.rotation.x = 0.03 - 0.12 * up + 0.24 * down - 0.14 * s.roar - 0.12 * s.hurt + s.throes * 0.22;
      chest.rotation.z = Math.sin(t * 41) * 0.02 * s.hurt + Math.sin(t * 27) * 0.04 * s.throes;
      breast.rotation.y = idle * Math.sin(t * 0.5) * 0.04;
      for (const a of arms) {
        const flail = s.throes * Math.sin(t * 15 + a.sx * 2) * 0.5;
        a.shoulder.rotation.x = 0.1 + idle * Math.sin(t * 1.2 + a.sx) * 0.03 - up * 2.8 - down * 1.15 - s.roar * 1.0 + flail;
        a.shoulder.rotation.z = a.sx * (0.1 + s.roar * 0.9 + up * 0.18);
        a.elbow.rotation.x = -0.35 - up * 0.25 - down * 0.35 - s.roar * 0.2;
      }
      head.rotation.x = -0.26 * s.roar - 0.14 * up + 0.2 * down + 0.2 * s.throes;
      head.rotation.y = idle * Math.sin(t * 0.7) * 0.1;
      for (const l of legs) {
        l.hip.rotation.x = -0.05 * up;
        l.knee.rotation.x = 0.1 * up + 0.07 * s.hurt;
      }
    }
  };
}

/* ======================================================================
   THE LANTERN-EATER
   A gaunt winged thing built round an iron lantern cage with a stolen light caged inside it; a camera's iris is its mouth and the
   light shows when it opens. Dead lanterns hang from it on chains. Its body hovers: the origin is where it floats, tendrils below.
   ====================================================================== */

/** A membrane between a wing's spars, scalloped between the tips. Points are in the wing's frame; the sheet is two-sided. */
function wingSheet(S, tips, B) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const notch = (a, b) => mix(mix(a, b, 0.5), S, 0.24);
  const ring = [];
  for (let i = 0; i < tips.length; i++) {
    ring.push(tips[i]);
    ring.push(notch(tips[i], i + 1 < tips.length ? tips[i + 1] : B));
  }
  ring.push(B);
  const pos = [];
  for (let i = 0; i + 1 < ring.length; i++) pos.push(...S, ...ring[i], ...ring[i + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function buildLanternEater(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x6c6a72);
  const ironDark = k.plate(0x34333a);
  const cloth = k.std(0x2a2a31, { rough: 0.95, metal: 0.05, side: THREE.DoubleSide });
  const brass = k.std(0xb08a3c, { rough: 0.4, metal: 0.85 });
  const bone = k.std(0xd9d3c0, { rough: 0.8, metal: 0.05 });
  const core = k.glow(0xcdf3a2, 2.4);
  const eyeGlow = k.glow(0xcdf3a2, 2.0);
  const lampGlow = k.glow(AMBER, 1.2);
  const ringGlow = k.glow(0xa9e07a, 1.6);

  const BODY_Y = 2.0;
  const body = k.node(monster.group, 0, BODY_Y, 0);
  // the cage, the mask and the chains are larger than the beat of the wings suggests: the wings hang off `body`, the rest off `frame`
  const frame = k.node(body, 0, 0, 0);
  frame.scale.setScalar(1.3);

  /* --- the cage: ribs between three rings, a cap, a hook --- */
  const ringsAt = [[0.95, 0.62], [0.0, 0.8], [-0.95, 0.34]];
  for (const [y, r] of ringsAt) k.torus(frame, r, 0.05, ironDark, 0, y, 0, Math.PI / 2, 0, 0, 6, 30);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const sa = Math.sin(a), ca = Math.cos(a);
    k.strut(frame, [sa * 0.62, 0.95, ca * 0.62], [sa * 0.8, 0, ca * 0.8], 0.032, iron, 6);
    k.strut(frame, [sa * 0.8, 0, ca * 0.8], [sa * 0.34, -0.95, ca * 0.34], 0.032, iron, 6);
  }
  k.cone(frame, 0.62, 0.55, 8, ironDark, 0, 1.22, 0);
  k.cone(frame, 0.34, 0.45, 8, ironDark, 0, -1.2, 0, Math.PI);
  k.torus(frame, 0.1, 0.025, brass, 0, -1.5, 0, 0, 0, 0, 6, 16);
  // the stolen light
  k.sph(frame, 0.45, core, 0, 0, 0);
  const gyros = [];
  for (const [r, rx] of [[0.56, 0.3], [0.66, 1.3]]) gyros.push(k.torus(frame, r, 0.018, ringGlow, 0, 0, 0, rx, 0, 0, 6, 34));

  /* --- the iris: a bezel, a lit disc behind it, ten blades --- */
  const IRIS_Z = 0.86;
  const iris = k.node(frame, 0, 0.0, IRIS_Z);
  k.torus(iris, 0.52, 0.055, brass, 0, 0, 0, 0, 0, 0, 8, 34);
  k.mesh(iris, new THREE.CircleGeometry(0.5, 30), core, 0, 0, -0.03);
  const blades = [];
  const bladeGeo = monster.own(new THREE.ExtrudeGeometry(
    new THREE.Shape([new THREE.Vector2(0, -0.15), new THREE.Vector2(0.66, -0.01), new THREE.Vector2(0.66, 0.02), new THREE.Vector2(0, 0.15)]),
    { depth: 0.012, bevelEnabled: false }
  ));
  const N_BLADES = 10;
  for (let i = 0; i < N_BLADES; i++) {
    const th = (i / N_BLADES) * Math.PI * 2;
    const node = k.node(iris, Math.cos(th) * 0.52, Math.sin(th) * 0.52, 0.02 + (i % 2) * 0.012);
    const b = new THREE.Mesh(bladeGeo, i % 2 ? iron : ironDark);
    node.add(b);
    blades.push({ node, th });
  }
  const muzzle = k.node(iris, 0, 0, 0.12);
  monster.muzzle = muzzle;
  const irisPlate = k.box(frame, 0.5, 0.3, 0.06, ironDark, 0, -0.62, 0.62, -0.5, 0, 0, 0.012);
  monster.armour(irisPlate, 0.4);

  /* --- the head: a mask on a neck, a beak, eye slits, two horns --- */
  const neck = k.node(frame, 0, 1.45, 0.02);
  k.strut(neck, [0, -0.2, 0], [0, 0.35, 0.06], 0.1, iron, 8, 0.07);
  const head = k.node(neck, 0, 0.5, 0.08);
  k.sph(head, 0.36, ironDark, 0, 0.12, 0, 1, 1.3, 1.15);
  const mask = k.box(head, 0.5, 0.72, 0.1, bone, 0, 0.05, 0.38, 0.1, 0, 0, 0.03);
  const beak = k.cone(head, 0.13, 0.62, 5, bone, 0, -0.3, 0.46, Math.PI - 0.15, 0, 0);
  for (const sx of [-1, 1]) {
    k.box(head, 0.2, 0.05, 0.06, eyeGlow, sx * 0.14, 0.16, 0.44, 0, 0, sx * -0.3, 0.008);
    // a horn: four segments of a rising curve
    const P = [[sx * 0.26, 0.38, 0.0], [sx * 0.5, 0.6, -0.04], [sx * 0.66, 0.98, -0.1], [sx * 0.6, 1.45, -0.2]];
    for (let i = 0; i < 3; i++) k.strut(head, P[i], P[i + 1], 0.012 + (2 - i) * 0.0, bone, 6, 0.06 - i * 0.015);
  }
  monster.armour(mask, 0.55);
  monster.armour(beak, 0.75);

  /* --- wings: three spars and a scalloped sheet each --- */
  const wings = [];
  for (const sx of [-1, 1]) {
    const wing = k.node(body, sx * 1.0, 0.8, -0.1);
    const tips = [[sx * 3.1, 1.6, 0.35], [sx * 3.6, 0.2, -0.6], [sx * 2.9, -1.1, -1.1]];
    const B = [sx * 0.25, -0.9, -0.45];
    k.sph(wing, 0.17, ironDark, 0, 0, 0);
    for (const T of tips) {
      k.strut(wing, [0, 0, 0], T, 0.022, iron, 6, 0.06);
      k.sph(wing, 0.04, brass, ...T);
    }
    k.mesh(wing, wingSheet([0, 0, 0], tips, B), cloth, 0, 0, 0);
    // a cross-spar, where the sheet is hung
    k.strut(wing, [sx * 1.6, 0.85, 0.12], [sx * 1.8, -0.5, -0.6], 0.016, iron, 5);
    wings.push({ sx, wing });
  }

  /* --- tendrils: chains of dead lanterns hung from the cage --- */
  const tendrils = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const root = k.node(frame, Math.sin(a) * 0.3, -1.0, Math.cos(a) * 0.3);
    const L1 = 0.7 + (i % 3) * 0.2;
    k.strut(root, [0, 0, 0], [0, -L1, 0], 0.012, ironDark, 5);
    const mid = k.node(root, 0, -L1, 0);
    const L2 = 0.6 + ((i + 1) % 3) * 0.18;
    k.strut(mid, [0, 0, 0], [0, -L2, 0], 0.012, ironDark, 5);
    const lamp = k.node(mid, 0, -L2, 0);
    k.torus(lamp, 0.045, 0.01, brass, 0, 0.0, 0, Math.PI / 2, 0, 0, 5, 12);
    k.box(lamp, 0.17, 0.05, 0.17, ironDark, 0, -0.06, 0, 0, 0, 0, 0.01);
    k.box(lamp, 0.12, 0.18, 0.12, i % 3 === 0 ? lampGlow : k.std(0x8d8a7a, { rough: 0.2, metal: 0.1, opacity: 0.55 }), 0, -0.18, 0, 0, 0, 0, 0.012);
    k.box(lamp, 0.17, 0.04, 0.17, ironDark, 0, -0.29, 0, 0, 0, 0, 0.01);
    tendrils.push({ root, mid, lamp, ph: i * 0.9 });
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      body.position.y = BODY_Y + idle * Math.sin(t * 1.5) * 0.12 + 0.25 * up - 0.3 * s.hurt - 0.9 * s.throes;
      body.rotation.x = -0.12 * up + 0.3 * down - 0.2 * s.roar - 0.2 * s.hurt + s.throes * 0.5;
      body.rotation.z = idle * Math.sin(t * 0.8) * 0.04 + Math.sin(t * 36) * 0.03 * s.hurt + Math.sin(t * 23) * 0.12 * s.throes;
      // Wings: a slow beat at idle, raised to gather, swept down on the blow, flung wide on a roar, thrashing at the end.
      const beat = idle * Math.sin(t * 3.4) * 0.32;
      for (const w of wings) {
        const sx = w.sx;
        w.wing.rotation.z = sx * (0.22 + beat * (1 - up * 0.6) + up * 0.75 - down * 1.15 + s.roar * 0.5 + s.throes * Math.sin(t * 17) * 0.6);
        w.wing.rotation.y = sx * (-0.15 * up + 0.2 * down);
      }
      // The iris: a breath at idle, wide to gather, wider on the blow.
      const open = clamp01(0.12 + idle * (0.5 + 0.5 * Math.sin(t * 1.1)) * 0.1 + 0.65 * up + 0.4 * s.roar + 0.5 * down + s.wound * 0.12);
      for (const b of blades) b.node.rotation.z = b.th + Math.PI + open * 1.05;
      for (const [i, g] of gyros.entries()) g.rotation.set((i ? 1.3 : 0.3) + (s.calm ? 0 : t * (0.8 + i * 0.5)), (s.calm ? 0 : t * (0.5 - i * 0.9)), 0);
      for (const d of tendrils) {
        const sw = idle ? 1 : 0;
        d.root.rotation.z = sw * Math.sin(t * 1.4 + d.ph) * 0.2 + 0.15 * s.hurt * Math.sin(t * 20 + d.ph);
        d.root.rotation.x = sw * Math.cos(t * 1.1 + d.ph) * 0.14 - 0.35 * down;
        d.mid.rotation.z = sw * Math.sin(t * 1.9 + d.ph + 1) * 0.3;
        d.lamp.rotation.z = sw * Math.sin(t * 2.3 + d.ph) * 0.2;
      }
      head.rotation.x = -0.25 * s.roar - 0.15 * up + 0.22 * down;
      head.rotation.y = idle * Math.sin(t * 0.7) * 0.14;
    }
  };
}


/* ======================================================================
   THE UNDERTOW
   A brine crawler: a riveted cast-iron tank on six jointed legs, crusted white with the salt it has dragged out of the canal.
   An intake maw rings the front of the tank, and a siphon head on a boom looks out over it with two lenses. It rears its
   front legs to gather, drops its weight to strike, and what drips from its maw is only water. Its lenses and the glow in
   its throat are its only light.
   ====================================================================== */

function buildUndertow(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x676d73);
  const ironDark = k.plate(0x33373b);
  const rust = k.plate(0x7d4c36);
  const salt = k.std(0xe8eeee, { rough: 0.95, metal: 0.0, flat: true });
  const saltBlue = k.std(0xbcd6e0, { rough: 0.8, metal: 0.0, flat: true });
  const brass = k.std(0xb48a3a, { rough: 0.4, metal: 0.85 });
  const steel = k.std(0xcfd4d6, { rough: 0.3, metal: 0.9 });
  const charcoal = k.std(0x1d2022, { rough: 0.9, metal: 0.3 });
  const hose = k.std(0x15181a, { rough: 0.9, metal: 0.1 });
  const lens = k.glow(AMBER, 2.4);
  const lensSmall = k.glow(AMBER, 1.6);
  const throat = k.glow(AMBER, 1.2);
  const drip = monster.mat(new THREE.MeshStandardMaterial({ color: 0xcfe4ea, roughness: 0.3, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));
  const steam = monster.mat(new THREE.MeshStandardMaterial({ color: 0xe0e6e8, roughness: 1, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));

  const body = k.node(monster.group, 0, 0, 0);
  const HULL_Y = 2.6;
  const hull = k.node(body, 0, HULL_Y, 0);

  /* --- the tank: a capsule on its side, hooped, riveted, with a manway and a gauge --- */
  k.mesh(hull, new THREE.CapsuleGeometry(1.05, 1.4, 6, 20), iron, 0, 0, 0, Math.PI / 2);
  for (const [z, m] of [[-1.3, ironDark], [-0.45, rust], [0.45, ironDark], [1.3, rust]]) k.torus(hull, 1.075, 0.045, m, 0, 0, z, 0, 0, 0, 6, 30);
  k.bolts(hull, [-1.1, -0.7, -0.3, 0.1, 0.5, 0.9, 1.3].map(z => [Math.sin(0.5) * 1.07, Math.cos(0.5) * 1.07, z]), 0.03, charcoal, [Math.sin(0.5), Math.cos(0.5), 0]);
  k.bolts(hull, [-1.1, -0.7, -0.3, 0.1, 0.5, 0.9, 1.3].map(z => [-Math.sin(0.5) * 1.07, Math.cos(0.5) * 1.07, z]), 0.03, charcoal, [-Math.sin(0.5), Math.cos(0.5), 0]);
  k.cyl(hull, 0.34, 0.34, 0.14, 16, ironDark, 0, 1.06, -0.2);
  k.torus(hull, 0.3, 0.035, brass, 0, 1.14, -0.2, Math.PI / 2, 0, 0, 6, 22);
  // The gauge on its flank: a brass bezel and a dark face.
  k.cyl(hull, 0.2, 0.2, 0.07, 20, brass, 1.07, 0.1, 0.55, 0, 0, Math.PI / 2);
  k.cyl(hull, 0.16, 0.16, 0.02, 20, charcoal, 1.11, 0.1, 0.55, 0, 0, Math.PI / 2);
  // The salt it has dragged out of the canal, caked on the back and the shoulders of the tank.
  for (const [x, y, z, r, m] of [
    [0.35, 1.0, 0.5, 0.3, salt], [-0.4, 0.95, 0.9, 0.28, salt], [0.1, 1.05, -0.9, 0.34, salt], [-0.55, 0.8, -0.5, 0.26, saltBlue],
    [0.75, 0.7, -0.3, 0.26, salt], [-0.8, 0.65, 0.2, 0.24, saltBlue], [0.6, 0.78, 1.1, 0.2, salt], [-0.1, 0.9, 1.4, 0.2, salt],
    [0.95, 0.35, 0.9, 0.2, saltBlue], [-0.98, 0.3, -1.0, 0.22, salt]
  ]) k.mesh(hull, new THREE.IcosahedronGeometry(r, 0), m, x, y, z).scale.y = 0.65;
  const flank = k.box(hull, 0.06, 0.8, 1.0, rust, 1.07, -0.25, -0.4, 0, 0, 0.12, 0.012);
  monster.armour(flank, 0.35);
  const flank2 = k.box(hull, 0.06, 0.8, 1.0, rust, -1.07, -0.25, 0.4, 0, 0, -0.12, 0.012);
  monster.armour(flank2, 0.6);

  /* --- the exhaust: a stack off the back that breathes --- */
  k.cyl(hull, 0.13, 0.17, 0.9, 10, ironDark, 0.45, 1.15, -1.3);
  k.cyl(hull, 0.19, 0.19, 0.06, 10, charcoal, 0.45, 1.65, -1.3);
  const puff = k.mesh(hull, new THREE.IcosahedronGeometry(0.35, 1), steam, 0.45, 1.95, -1.3);

  /* --- the legs: three a side, hip -> upper leg -> knee -> lower leg -> a foot pad on the ground --- */
  const legs = [];
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 1.3;
      const hip = k.node(hull, sx * 0.95, -0.2, z);
      k.cyl(hip, 0.27, 0.27, 0.46, 14, ironDark, 0, 0, 0, Math.PI / 2);
      k.strut(hip, [0, 0, 0], [sx * 1.6, 0.9, 0], 0.19, iron, 8, 0.23);
      const knee = k.node(hip, sx * 1.6, 0.9, 0);
      k.sph(knee, 0.3, rust, 0, 0, 0);
      k.cyl(knee, 0.2, 0.2, 0.5, 12, ironDark, 0, 0, 0, Math.PI / 2);
      const dz = (i - 1) * 0.5;
      k.strut(knee, [0, 0, 0], [sx * 0.5, -3.2, dz], 0.13, ironDark, 8, 0.19);
      k.bolts(knee, [0.4, 0.9, 1.5, 2.1].map(d => [sx * (0.5 * d / 3.2) + 0.12, -d, dz * d / 3.2]), 0.028, charcoal, [1, 0, 0]);
      const foot = k.node(knee, sx * 0.5, -3.2, dz);
      k.cyl(foot, 0.44, 0.52, 0.2, 14, ironDark, 0, 0.1, 0);
      for (let t = 0; t < 3; t++) {
        const a = (t - 1) * 0.55;
        k.box(foot, 0.14, 0.14, 0.46, steel, Math.sin(a) * 0.4, 0.28, Math.cos(a) * 0.4, 0, a, 0, 0.02);
      }
      legs.push({ hip, sx, i, ph: i * 2.1 + (sx > 0 ? 0 : 1.0) });
    }
  }

  /* --- the intake maw: a toothed ring round the front of the tank, a lit throat behind it --- */
  const maw = k.node(hull, 0, -0.1, 1.95);
  k.torus(maw, 0.82, 0.13, ironDark, 0, 0, 0, 0, 0, 0, 8, 28);
  k.torus(maw, 0.95, 0.04, brass, 0, 0, -0.02, 0, 0, 0, 6, 28);
  k.mesh(maw, new THREE.CircleGeometry(0.68, 26), throat, 0, 0, -0.08);
  const teeth = k.node(maw, 0, 0, 0.05);
  for (let t = 0; t < 10; t++) {
    const a = (t / 10) * Math.PI * 2;
    k.cone(teeth, 0.09, 0.42, 5, steel, Math.sin(a) * 0.66, Math.cos(a) * 0.66, 0.1, Math.PI / 2, 0, 0);
  }
  const mawPlate = k.box(hull, 0.9, 0.36, 0.06, rust, 0, 0.82, 1.7, 0.25, 0, 0, 0.012);
  monster.armour(mawPlate, 0.2);
  // What drips from the maw: water, falling to the ground in front of it.
  const stream = k.cyl(body, 0.09, 0.07, 1, 8, drip, 0, 1.5, 2.15);
  stream.scale.y = 0.001;

  /* --- the siphon head, on a boom over the tank: two lenses and a visor --- */
  k.strut(hull, [0, 0.9, 0.6], [0, 1.9, 1.2], 0.2, ironDark, 8, 0.25);
  k.sph(hull, 0.28, rust, 0, 1.9, 1.2);
  const head = k.node(hull, 0, 2.15, 1.55);
  k.box(head, 0.9, 0.62, 0.95, iron, 0, 0, 0.25, 0, 0, 0, 0.07);
  k.box(head, 1.0, 0.1, 0.7, ironDark, 0, 0.36, 0.24, -0.16, 0, 0, 0.02);
  const eyeZ = 0.76;
  for (const sx of [-1, 1]) {
    k.cyl(head, 0.17, 0.17, 0.08, 18, lens, sx * 0.24, 0.04, eyeZ, Math.PI / 2);
    k.torus(head, 0.19, 0.028, ironDark, sx * 0.24, 0.04, eyeZ + 0.02, 0, 0, 0, 8, 20);
    k.cyl(head, 0.06, 0.06, 0.06, 12, lensSmall, sx * 0.43, -0.2, 0.68, Math.PI / 2);
  }
  const headPlate = k.box(head, 0.7, 0.2, 0.05, rust, 0, -0.26, 0.74, 0, 0, 0, 0.01);
  monster.armour(headPlate, 0.8);
  for (const sx of [-1, 1]) {
    const root = k.node(head, sx * 0.34, 0.34, 0.1, -0.2, 0, sx * 0.3);
    k.strut(root, [0, 0, 0], [0, 0.8, 0.1], 0.016, steel, 5, 0.022);
  }
  const muzzle = k.node(head, 0, -0.02, 0.8);
  monster.muzzle = muzzle;

  /* --- the siphon hoses: from the back of the tank, up over it, to the head --- */
  for (const sx of [-1, 1]) {
    k.strut(hull, [sx * 0.55, 0.95, -0.9], [sx * 0.7, 1.9, -0.3], 0.07, hose);
    k.strut(hull, [sx * 0.7, 1.9, -0.3], [sx * 0.5, 2.2, 0.8], 0.07, hose);
    k.strut(hull, [sx * 0.5, 2.2, 0.8], [sx * 0.34, 2.2, 1.45], 0.07, hose);
    k.sph(hull, 0.09, brass, sx * 0.7, 1.9, -0.3);
    k.sph(hull, 0.09, brass, sx * 0.5, 2.2, 0.8);
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      // The tank settles on its legs, rears its front end to gather and drops its weight to strike.
      hull.position.y = HULL_Y + idle * Math.sin(t * 1.3) * 0.04 - 0.35 * down - clamp01(s.throes) * 0.45;
      hull.position.z = 0.4 * down - 0.1 * up;
      hull.rotation.x = -0.13 * up + 0.14 * down - 0.1 * s.roar + s.throes * 0.06 * Math.sin(t * 11);
      hull.rotation.z = Math.sin(t * 5) * s.hurt * 0.05 + idle * Math.sin(t * 0.7) * 0.01;
      // The legs shuffle in turn at idle; the front pair lifts to gather.
      for (const l of legs) {
        const step = idle * clamp01(0.5 + 0.5 * Math.sin(t * 1.6 + l.ph)) * 0.05;
        const rear = l.i === 2 ? 0.28 * up : 0;
        l.hip.rotation.z = l.sx * (step + rear + 0.04 * s.roar);
      }
      // The maw: a slow turn of the teeth at idle, quick when it gathers and strikes.
      teeth.rotation.z = idle * t * 0.5 + up * 2.2 + down * 3.5 + s.roar * 1.2;
      maw.scale.setScalar(1 + 0.08 * (up + down) + 0.04 * s.roar);
      // The head looks about, lifts to roar and drops on the blow.
      head.rotation.x = -0.22 * s.roar - 0.14 * up + 0.22 * down;
      head.rotation.y = idle * Math.sin(t * 0.6) * 0.16;
      // Water from the maw while it strikes, and the stack breathes harder as it is hurt.
      const pour = clamp01(0.15 + down * 1.0 + s.wound * 0.35);
      drip.opacity = 0.1 + 0.3 * pour;
      stream.scale.set(1 + 0.2 * Math.sin(t * 24), Math.max(0.001, pour * 2.7), 1 + 0.2 * Math.cos(t * 21));
      stream.position.y = 2.7 - pour * 1.35;
      const vent = clamp01(0.15 + s.roar * 0.7 + s.wound * 0.4);
      puff.scale.setScalar(0.5 + vent * 1.2 + idle * Math.sin(t * 3.1) * 0.08);
      steam.opacity = 0.1 + 0.3 * vent;
      body.position.y = -clamp01(s.throes) * 0.3;
      body.rotation.z = Math.sin(t * 36) * 0.012 * s.hurt;
    }
  };
}


/* ====================================================================== the Recipe Golem */

/**
 * THE RECIPE GOLEM (Kettle). A furnace vessel on four pipe legs: a riveted drum with a firebrick belly band, a charging hopper for a
 * head with one lens, two pipe arms ending in valve-wheel fists, a ledger plate on its chest and a stack off its back that breathes.
 * Each leg is a hip, a pipe, a knee and a foot; each arm a shoulder, a pipe and a fist with a wheel that turns as it strikes.
 */
function buildGolem(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x6a6760);
  const ironDark = k.plate(0x35332f);
  const rust = k.plate(0x80503a);
  const brick = k.std(0x7d5644, { rough: 1, metal: 0, flat: true });
  const brass = k.std(0xb48a3a, { rough: 0.4, metal: 0.85 });
  const steel = k.std(0xcfd0cc, { rough: 0.3, metal: 0.9 });
  const charcoal = k.std(0x1d1c1a, { rough: 0.9, metal: 0.3 });
  const ledger = k.std(0xe6dcc0, { rough: 0.8, metal: 0.0, flat: true });
  const lens = k.glow(AMBER, 2.4);
  const mouth = k.glow(AMBER, 1.2);
  const steam = monster.mat(new THREE.MeshStandardMaterial({ color: 0xe0dcd2, roughness: 1, metalness: 0, transparent: true, opacity: 0, depthWrite: false }));

  const body = k.node(monster.group, 0, 0, 0);
  const VESSEL_Y = 2.72;
  const vessel = k.node(body, 0, VESSEL_Y, 0);

  /* --- the vessel: a drum with domed ends, hoops, a firebrick belly band, rivets, a ledger plate on its front --- */
  k.cyl(vessel, 0.95, 1.05, 1.9, 24, iron, 0, 0.05, 0);
  k.sph(vessel, 0.95, iron, 0, 1.0, 0, 1, 0.55, 1);
  k.cyl(vessel, 1.08, 1.08, 0.5, 24, brick, 0, -0.35, 0);
  for (const y of [-0.8, -0.05, 0.7]) k.torus(vessel, 1.0 + (y < -0.4 ? 0.06 : 0), 0.045, y > 0 ? rust : ironDark, 0, y, 0, Math.PI / 2, 0, 0, 6, 30);
  k.bolts(vessel, [-0.7, -0.3, 0.1, 0.5, 0.9].map(y => [0, y, 1.0]), 0.035, charcoal, [0, 0, 1]);
  k.bolts(vessel, [-0.7, -0.3, 0.1, 0.5, 0.9].map(y => [0.9, y, 0.45]), 0.035, charcoal, [0.9, 0, 0.45]);
  k.box(vessel, 1.0, 0.7, 0.06, ledger, 0, 0.38, 1.04, 0, 0, 0, 0.01);
  for (let r = 0; r < 4; r++) k.box(vessel, 0.8, 0.03, 0.02, charcoal, 0, 0.6 - r * 0.15, 1.08, 0, 0, 0, 0.005);
  const chestPlate = k.box(vessel, 0.9, 0.5, 0.06, rust, 0, -0.45, 1.1, 0, 0, 0, 0.012);
  monster.armour(chestPlate, 0.3);
  const sidePlate = k.box(vessel, 0.06, 0.9, 0.8, rust, -1.08, 0.2, 0, 0, 0, 0, 0.012);
  monster.armour(sidePlate, 0.55);
  const backPlate = k.box(vessel, 0.8, 0.8, 0.06, rust, 0, 0.1, -1.08, 0, 0, 0, 0.012);
  monster.armour(backPlate, 0.8);

  /* --- the stack off its back, and the steam it lets go --- */
  k.cyl(vessel, 0.2, 0.28, 1.5, 12, ironDark, 0, 1.7, -0.55);
  k.cyl(vessel, 0.3, 0.3, 0.1, 12, charcoal, 0, 2.5, -0.55);
  const puff = k.mesh(vessel, new THREE.IcosahedronGeometry(0.4, 1), steam, 0, 2.9, -0.55);

  /* --- the hopper head: a funnel on a short neck, one lens, a lit mouth, a visor --- */
  const head = k.node(vessel, 0, 1.45, 0.25);
  k.cyl(head, 0.2, 0.3, 0.35, 12, ironDark, 0, -0.2, 0);
  k.cyl(head, 0.7, 0.28, 0.8, 4, iron, 0, 0.3, 0, 0, Math.PI / 4, 0);
  k.box(head, 1.15, 0.08, 1.15, ironDark, 0, 0.74, 0, 0, 0, 0, 0.02);
  k.cyl(head, 0.2, 0.2, 0.12, 18, lens, 0, 0.35, 0.66, Math.PI / 2);
  k.torus(head, 0.22, 0.035, brass, 0, 0.35, 0.68, 0, 0, 0, 8, 20);
  k.mesh(head, new THREE.CircleGeometry(0.16, 18), mouth, 0, 0.0, 0.43);
  const visor = k.box(head, 0.6, 0.16, 0.05, rust, 0, 0.62, 0.6, -0.4, 0, 0, 0.01);
  monster.armour(visor, 0.2);
  monster.muzzle = k.node(head, 0, 0.35, 0.8);

  /* --- the arms: shoulder -> pipe -> elbow -> pipe -> a fist with a valve wheel --- */
  const arms = [];
  for (const sx of [-1, 1]) {
    const shoulder = k.node(vessel, sx * 1.15, 0.6, 0.1);
    k.sph(shoulder, 0.32, rust, 0, 0, 0);
    k.cyl(shoulder, 0.26, 0.26, 0.4, 14, ironDark, 0, 0, 0, 0, 0, Math.PI / 2);
    k.strut(shoulder, [0, 0, 0], [sx * 0.55, -0.9, 0.35], 0.17, iron, 8, 0.2);
    const elbow = k.node(shoulder, sx * 0.55, -0.9, 0.35);
    k.sph(elbow, 0.26, rust, 0, 0, 0);
    k.strut(elbow, [0, 0, 0], [sx * 0.15, -0.85, 1.0], 0.15, ironDark, 8, 0.19);
    const fist = k.node(elbow, sx * 0.15, -0.85, 1.0);
    k.cyl(fist, 0.38, 0.38, 0.5, 14, iron, 0, 0, 0, Math.PI / 2);
    const wheel = k.node(fist, 0, 0, 0.3);
    k.torus(wheel, 0.3, 0.04, brass, 0, 0, 0, 0, 0, 0, 6, 22);
    for (let a = 0; a < 3; a++) k.box(wheel, 0.6, 0.04, 0.04, brass, 0, 0, 0, 0, 0, a * Math.PI / 3, 0.01);
    arms.push({ shoulder, elbow, fist, wheel, sx });
  }

  /* --- the legs: four pipes on valve knees, each ending in a flanged foot on the ground --- */
  const legs = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const hip = k.node(vessel, sx * 0.8, -0.85, sz * 0.7);
    k.cyl(hip, 0.26, 0.26, 0.4, 14, ironDark, 0, 0, 0, 0, 0, Math.PI / 2);
    k.strut(hip, [0, 0, 0], [sx * 0.45, -0.8, sz * 0.3], 0.17, iron, 8, 0.2);
    const knee = k.node(hip, sx * 0.45, -0.8, sz * 0.3);
    k.sph(knee, 0.23, rust, 0, 0, 0);
    k.cyl(knee, 0.04, 0.04, 0.35, 8, brass, sx * 0.3, 0.05, 0, 0, 0, Math.PI / 2);      // a valve stem and its wheel
    k.torus(knee, 0.12, 0.02, brass, sx * 0.47, 0.05, 0, 0, Math.PI / 2, 0, 5, 14);
    k.strut(knee, [0, 0, 0], [sx * 0.2, -1.05, sz * 0.15], 0.13, ironDark, 8, 0.17);
    k.bolts(knee, [0.3, 0.6, 0.9].map(d => [sx * 0.2 * d / 1.05 + 0.1, -d, sz * 0.15 * d / 1.05]), 0.028, charcoal, [1, 0, 0]);
    const foot = k.node(knee, sx * 0.2, -1.05, sz * 0.15);
    k.cyl(foot, 0.42, 0.5, 0.18, 16, ironDark, 0, 0.09, 0);
    k.torus(foot, 0.42, 0.03, steel, 0, 0.18, 0, Math.PI / 2, 0, 0, 5, 18);
    legs.push({ hip, sx, sz, ph: (sx * sz > 0 ? 0 : 2.4) + (sz > 0 ? 1.0 : 0) });
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      // The vessel settles on its legs, rears to gather and drops its weight to strike.
      vessel.position.y = VESSEL_Y + idle * Math.sin(t * 1.2) * 0.04 - 0.28 * down - clamp01(s.throes) * 0.4;
      vessel.position.z = 0.35 * down - 0.1 * up;
      vessel.rotation.x = -0.1 * up + 0.12 * down - 0.08 * s.roar + s.throes * 0.06 * Math.sin(t * 11);
      vessel.rotation.z = Math.sin(t * 5) * s.hurt * 0.05;
      for (const l of legs) {
        const step = idle * clamp01(0.5 + 0.5 * Math.sin(t * 1.5 + l.ph)) * 0.05;
        l.hip.rotation.z = l.sx * step * 0.5;
        l.hip.rotation.x = l.sz * (0.03 * up - 0.03 * down);
      }
      // The arms rise to gather and swing down on the blow; the wheels spin as they come.
      for (const a of arms) {
        a.shoulder.rotation.x = -1.0 * up + 0.9 * down - 0.3 * s.roar + idle * Math.sin(t * 0.9 + a.sx) * 0.05;
        a.shoulder.rotation.z = a.sx * (0.1 * up + 0.12 * s.roar);
        a.elbow.rotation.x = -0.4 * up + 0.3 * down;
        a.wheel.rotation.z = a.sx * (idle * t * 0.4 + up * 3 + down * 6);
      }
      // The head looks about, lifts to roar and drops on the blow.
      head.rotation.x = -0.2 * s.roar - 0.12 * up + 0.2 * down;
      head.rotation.y = idle * Math.sin(t * 0.55) * 0.18;
      const vent = clamp01(0.15 + s.roar * 0.7 + s.wound * 0.4);
      puff.scale.setScalar(0.5 + vent * 1.2 + idle * Math.sin(t * 3.0) * 0.08);
      steam.opacity = 0.1 + 0.3 * vent;
      body.position.y = -clamp01(s.throes) * 0.3;
      body.rotation.z = Math.sin(t * 36) * 0.012 * s.hurt;
    }
  };
}

/* ====================================================================== the Tipper */

/** The Tipper's face: a scale with its zero at the top and a tick at each tenfold step either side, drawn once. */
function levelFace(size = 256) {
  try {
    const c = canvas2d(size, size);
    const g = c.getContext('2d');
    g.fillStyle = '#d8d2c0';
    g.fillRect(0, 0, size, size);
    const cx = size / 2;
    const span = 4.6;
    g.strokeStyle = '#1c1a17';
    for (let i = 0; i <= 30; i++) {
      const a = -Math.PI / 2 + (i / 30 - 0.5) * span;
      const major = i % 5 === 0;
      g.lineWidth = major ? size * 0.016 : size * 0.007;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * size * (major ? 0.31 : 0.34), cx + Math.sin(a) * size * (major ? 0.31 : 0.34));
      g.lineTo(cx + Math.cos(a) * size * 0.37, cx + Math.sin(a) * size * 0.37);
      g.stroke();
    }
    g.strokeStyle = '#b8681a';
    g.lineWidth = size * 0.034;
    g.beginPath();
    g.moveTo(cx, cx - size * 0.28);
    g.lineTo(cx, cx - size * 0.42);
    g.stroke();
    return new THREE.CanvasTexture(c);
  } catch (e) {
    return null;
  }
}

/**
 * THE TIPPER (Teeter). A beam pump grown to a boss: a riveted lattice beam on a pivot at the apex of two trestles, a shallow salt pan
 * hung from each end (the left one rust, the right one slate), and a dial on a neck above the pivot that follows the beam. It rocks
 * at idle, tips up to gather and slams down on the blow; a wound leaves it listing. The pans hang from their own pins and stay level.
 */
function buildTipper(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x7d8078);
  const ironDark = k.plate(0x3f423e);
  const rust = k.plate(0xa9622c);
  const slate = k.plate(0x4f6b7a);
  const charcoal = k.std(0x1f1f1d, { rough: 0.85, metal: 0.4 });
  const steel = k.std(0xd2d4cf, { rough: 0.25, metal: 0.92 });
  const brass = k.std(0xb8913f, { rough: 0.4, metal: 0.85 });
  const salt = k.std(0xe4ddca, { rough: 0.95, metal: 0.0, flat: true });
  const brineA = k.std(0xb4642a, { rough: 0.7, metal: 0.1 });
  const brineB = k.std(0x6f8fb0, { rough: 0.7, metal: 0.1 });
  const lens = k.glow(AMBER, 2.2);
  const faceTex = levelFace();
  if (faceTex) monster.own(faceTex);
  const face = monster.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: faceTex, roughness: 0.55, metalness: 0.0 }));

  const PIVOT_Y = 3.6;
  const HALF = 3.4;
  const body = k.node(monster.group, 0, 0, 0);

  /* --- the plinth: a deep iron base with a salt-stained lip --- */
  k.box(body, 5.6, 0.5, 2.7, ironDark, 0, 0.25, 0, 0, 0, 0, 0.06);
  k.box(body, 4.9, 0.14, 2.1, charcoal, 0, 0.57, 0, 0, 0, 0, 0.03);
  k.box(body, 5.7, 0.08, 2.8, salt, 0, 0.04, 0, 0, 0, 0, 0.02);
  k.bolts(body, [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map(x => [x, 0.52, 1.37]), 0.05, steel, [0, 0, 1]);

  /* --- the trestles: a pair of legs a side, braced, meeting at the pivot housing --- */
  const lean = Math.atan2(1.8, PIVOT_Y - 0.55);
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      k.strut(body, [sx * 1.8, 0.55, sz * 0.9], [0, PIVOT_Y, sz * 0.9], 0.17, iron, 8, 0.2);
      k.sph(body, 0.22, ironDark, sx * 1.8, 0.58, sz * 0.9);
    }
    k.strut(body, [-1.15, 1.75, sz * 0.9], [1.15, 1.75, sz * 0.9], 0.1, ironDark, 8);
    k.strut(body, [-0.75, 2.45, sz * 0.9], [0.75, 2.45, sz * 0.9], 0.08, ironDark, 8);
  }
  // Armour: a plate on each front leg and one on each side of the plinth, struck off as it is wounded.
  for (const sx of [-1, 1]) {
    const leg = k.box(body, 0.9, 1.0, 0.07, rust, sx * 0.95, 1.32, 1.06, 0, 0, -sx * lean, 0.014);
    monster.armour(leg, sx < 0 ? 0.3 : 0.55);
    const side = k.box(body, 0.07, 0.5, 1.5, rust, sx * 2.88, 0.3, 0, 0, 0, 0, 0.012);
    monster.armour(side, sx < 0 ? 0.75 : 0.9);
  }

  /* --- the pivot housing: a bearing block across the trestles with a brass collar either side --- */
  k.cyl(body, 0.52, 0.52, 2.3, 24, ironDark, 0, PIVOT_Y, 0, Math.PI / 2);
  for (const sz of [-1, 1]) {
    k.torus(body, 0.55, 0.07, brass, 0, PIVOT_Y, sz * 1.12, 0, 0, 0, 8, 28);
    k.cyl(body, 0.2, 0.2, 0.14, 12, steel, 0, PIVOT_Y, sz * 1.22, Math.PI / 2);
  }

  /* --- the beam: a riveted lattice, flanged above and below, on the pivot --- */
  const beam = k.node(body, 0, PIVOT_Y, 0);
  k.box(beam, HALF * 2 + 0.6, 0.12, 1.0, ironDark, 0, 0.3, 0, 0, 0, 0, 0.03);
  k.box(beam, HALF * 2 + 0.6, 0.12, 1.0, ironDark, 0, -0.3, 0, 0, 0, 0, 0.03);
  k.box(beam, HALF * 2 + 0.6, 0.48, 0.2, iron, 0, 0, 0, 0, 0, 0, 0.03);
  for (let i = -6; i < 6; i++) {
    const x0 = i * 0.56 + 0.1;
    const up = i % 2 === 0;
    for (const sz of [-1, 1]) k.strut(beam, [x0, up ? -0.26 : 0.26, sz * 0.46], [x0 + 0.56, up ? 0.26 : -0.26, sz * 0.46], 0.045, ironDark, 6);
  }
  k.bolts(beam, Array.from({ length: 22 }, (_, i) => [-HALF - 0.1 + i * 0.32, 0.3, 0.52]), 0.04, steel, [0, 0, 1]);
  k.box(beam, 0.9, 0.5, 1.12, rust, 0, 0, 0, 0, 0, 0, 0.04);          // the saddle over the pivot

  /* --- the pans: a shallow dish on two chains from each end, one rust, one slate --- */
  const hangers = [];
  for (const sx of [-1, 1]) {
    const end = k.node(beam, sx * HALF, 0, 0);
    k.cyl(end, 0.16, 0.16, 1.14, 12, brass, 0, 0, 0, Math.PI / 2);
    const hang = k.node(end, 0, 0, 0);
    for (const sz of [-1, 1]) k.strut(hang, [0, 0, sz * 0.5], [sx * 0.04, -1.25, sz * 0.78], 0.04, steel, 6);
    k.cyl(hang, 1.1, 0.85, 0.3, 24, sx < 0 ? rust : slate, 0, -1.4, 0);
    k.torus(hang, 1.1, 0.06, ironDark, 0, -1.26, 0, Math.PI / 2, 0, 0, 6, 32);
    k.cyl(hang, 0.96, 0.96, 0.06, 24, sx < 0 ? brineA : brineB, 0, -1.27, 0);
    for (let m = 0; m < 5; m++) k.sph(hang, 0.14, salt, Math.cos(m * 1.26) * 0.5, -1.22, Math.sin(m * 1.26) * 0.5, 1, 0.55, 1);
    hangers.push(hang);
  }

  /* --- the head: a dial on a neck over the pivot, two lenses over it --- */
  const head = k.node(body, 0, PIVOT_Y + 0.5, 0.1);
  k.cyl(head, 0.24, 0.3, 0.7, 12, ironDark, 0, 0.25, 0);
  const dial = k.node(head, 0, 0.95, 0);
  k.cyl(dial, 0.72, 0.72, 0.34, 32, ironDark, 0, 0, 0, Math.PI / 2);
  k.torus(dial, 0.72, 0.07, brass, 0, 0, 0.17, 0, 0, 0, 10, 36);
  k.mesh(dial, new THREE.CircleGeometry(0.66, 40), face, 0, 0, 0.2);
  const needle = k.node(dial, 0, 0, 0.24);
  k.box(needle, 0.04, 0.5, 0.015, charcoal, 0, 0.22, 0, 0, 0, 0, 0.004);
  k.box(needle, 0.05, 0.18, 0.015, charcoal, 0, -0.1, 0, 0, 0, 0, 0.004);
  k.cyl(needle, 0.06, 0.06, 0.03, 12, brass, 0, 0, 0.01, Math.PI / 2);
  for (const sx of [-1, 1]) {
    k.cyl(dial, 0.17, 0.17, 0.14, 16, ironDark, sx * 0.4, 0.86, 0.12, Math.PI / 2 - 0.3);
    k.cyl(dial, 0.12, 0.12, 0.05, 16, lens, sx * 0.4, 0.88, 0.2, Math.PI / 2 - 0.3);
    k.torus(dial, 0.17, 0.025, brass, sx * 0.4, 0.88, 0.19, -0.3, 0, 0, 8, 20);
  }
  monster.muzzle = k.node(dial, 0, 0.2, 0.5);

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      // The beam rocks at idle, tips up on its right to gather, drops on the blow and lists the more it is hurt.
      const tilt = Math.max(-0.36, Math.min(0.36,
        idle * Math.sin(t * 0.9) * 0.07 + 0.3 * up - 0.38 * down - 0.14 * s.wound + s.roar * Math.sin(t * 7) * 0.08 + s.throes * Math.sin(t * 13) * 0.1));
      beam.rotation.z = tilt;
      const swing = idle * Math.sin(t * 1.3) * 0.03;
      for (const h of hangers) h.rotation.z = -tilt + swing;
      needle.rotation.z = -tilt * 5.5;
      head.position.y = PIVOT_Y + 0.5 - 0.06 * s.hurt - 0.2 * down - clamp01(s.throes) * 0.3;
      head.rotation.x = -0.12 * s.roar + 0.1 * down;
      head.rotation.y = idle * Math.sin(t * 0.5) * 0.12;
      body.position.y = -clamp01(s.throes) * 0.25;
      body.rotation.z = Math.sin(t * 36) * 0.012 * s.hurt;
    }
  };
}

/* ====================================================================== the Leach */

/**
 * THE LEACH (Verdigris). A sump pump that learned to hunt: a volute casing on four braced legs, a motor column and a domed head
 * with two lenses, five copper-rimmed intake vats ringed round its back (one for each sample it holds) and two long intake hoses
 * for arms, each jointed at the shoulder, the elbow and the wrist and ending in a bell-mouth. At idle the hoses sway and the motor
 * shudders; the arms rise to gather, swing down on the blow, and a wound leaves it listing with its hoses slack.
 */
function buildLeach(monster) {
  const k = new Kit(monster);
  const verd = k.plate(0x4f8a74);
  const verdDark = k.plate(0x2d5748);
  const iron = k.plate(0x6a6e68);
  const ironDark = k.plate(0x33373a);
  const rust = k.plate(0x8a5a36);
  const copper = k.std(0x9a6b3d, { rough: 0.45, metal: 0.9 });
  const steel = k.std(0xcfd3cd, { rough: 0.25, metal: 0.92 });
  const rubber = k.std(0x1d1f1c, { rough: 0.9, metal: 0.05 });
  const sludge = k.std(0x4a5a2e, { rough: 0.55, metal: 0.05 });
  const hose = k.std(0x2a3a33, { rough: 0.8, metal: 0.1 });
  const lens = k.glow(AMBER, 2.2);

  const body = k.node(monster.group, 0, 0, 0);

  /* --- the sled: a deep iron base with a green-stained lip --- */
  k.box(body, 5.6, 0.45, 3.6, ironDark, 0, 0.22, 0, 0, 0, 0, 0.06);
  k.box(body, 5.0, 0.12, 3.0, rubber, 0, 0.5, 0, 0, 0, 0, 0.03);
  k.bolts(body, [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map(x => [x, 0.46, 1.81]), 0.05, steel, [0, 0, 1]);

  /* --- four braced legs, hip to knee to foot pad, from the casing to the sled's corners --- */
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const hip = [sx * 1.1, 1.8, sz * 0.8], knee = [sx * 2.5, 1.5, sz * 1.3], foot = [sx * 2.7, 0.55, sz * 1.5];
      k.strut(body, hip, knee, 0.16, iron, 8, 0.2);
      k.strut(body, knee, foot, 0.13, ironDark, 8, 0.15);
      k.sph(body, 0.22, ironDark, ...knee);
      k.cyl(body, 0.34, 0.4, 0.14, 12, ironDark, foot[0], 0.57, foot[2]);
    }
  }

  /* --- the volute casing: a fat green scroll with a discharge flange, armoured on the front --- */
  k.sph(body, 1.5, verd, 0, 2.0, 0, 1, 0.85, 1);
  k.torus(body, 1.35, 0.1, copper, 0, 2.0, 0, Math.PI / 2, 0, 0, 8, 36);
  k.cyl(body, 0.45, 0.45, 1.3, 16, verdDark, -1.85, 2.0, 0, 0, 0, Math.PI / 2);          // the discharge, to the left
  k.torus(body, 0.5, 0.06, copper, -2.5, 2.0, 0, 0, Math.PI / 2, 0, 8, 20);
  for (let i = 0; i < 10; i++) {                                                           // casing bolts
    const a = (i / 10) * Math.PI * 2;
    k.cyl(body, 0.07, 0.07, 0.1, 6, steel, Math.cos(a) * 1.43, 2.0 + Math.sin(a) * 0.1, Math.sin(a) * 1.43, Math.PI / 2, -a, 0);
  }
  for (const sx of [-1, 1]) {
    const plate = k.box(body, 1.0, 1.0, 0.08, rust, sx * 0.62, 1.95, 1.34, 0.1, sx * 0.3, 0, 0.015);
    monster.armour(plate, sx < 0 ? 0.3 : 0.55);
    const flank = k.box(body, 0.08, 0.9, 1.3, rust, sx * 1.52, 2.2, -0.2, 0, 0, sx * 0.18, 0.015);
    monster.armour(flank, sx < 0 ? 0.75 : 0.9);
  }

  /* --- the motor column and head --- */
  k.cyl(body, 0.85, 0.95, 1.6, 24, ironDark, 0, 3.7, 0);
  for (let i = 0; i < 4; i++) k.torus(body, 0.9, 0.05, copper, 0, 3.2 + i * 0.35, 0, Math.PI / 2, 0, 0, 6, 28);
  const head = k.node(body, 0, 4.55, 0.05);
  k.sph(head, 0.8, verdDark, 0, 0.25, 0, 1, 0.8, 1);
  for (const sx of [-1, 1]) {
    k.cyl(head, 0.2, 0.2, 0.16, 16, ironDark, sx * 0.34, 0.3, 0.6, Math.PI / 2);
    k.cyl(head, 0.14, 0.14, 0.05, 16, lens, sx * 0.34, 0.3, 0.7, Math.PI / 2);
    k.torus(head, 0.2, 0.03, copper, sx * 0.34, 0.3, 0.69, 0, 0, 0, 8, 20);
  }
  k.cyl(head, 0.1, 0.1, 0.6, 8, steel, 0, 1.0, -0.1);                                       // a breather stack

  /* --- five intake vats ringed round the back, each piped to the casing --- */
  const vatLevels = [];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.62 + i * 0.19);                                                  // the back arc, left to right behind the casing
    const x = Math.cos(a) * 2.3, z = -Math.abs(Math.sin(a)) * 2.0 - 0.1;
    k.cyl(body, 0.58, 0.62, 1.0, 20, i % 2 ? verd : verdDark, x, 1.3, z);
    k.torus(body, 0.6, 0.06, copper, x, 1.82, z, Math.PI / 2, 0, 0, 8, 24);
    const level = k.cyl(body, 0.5, 0.5, 0.05, 20, sludge, x, 1.78, z);
    vatLevels.push(level);
    k.strut(body, [x * 0.6, 1.9, z * 0.6], [x, 1.5, z], 0.09, hose, 8);
  }

  /* --- two arms: intake hoses jointed at the shoulder, elbow and wrist, ending in bell-mouths --- */
  const arms = [];
  for (const sx of [-1, 1]) {
    const shoulder = k.node(body, sx * 1.45, 3.4, 0.2);
    k.sph(shoulder, 0.34, copper, 0, 0, 0);
    k.cyl(shoulder, 0.3, 0.3, 0.3, 14, ironDark, sx * 0.1, 0, 0, 0, 0, Math.PI / 2);
    k.strut(shoulder, [0, 0, 0], [0, -1.7, 0], 0.2, hose, 10);
    for (let r = 0; r < 4; r++) k.torus(shoulder, 0.23, 0.035, steel, 0, -0.35 - r * 0.38, 0, Math.PI / 2, 0, 0, 6, 16);
    const elbow = k.node(shoulder, 0, -1.7, 0);
    k.sph(elbow, 0.3, copper, 0, 0, 0);
    k.strut(elbow, [0, 0, 0], [0, -1.55, 0], 0.17, hose, 10);
    for (let r = 0; r < 3; r++) k.torus(elbow, 0.2, 0.03, steel, 0, -0.35 - r * 0.4, 0, Math.PI / 2, 0, 0, 6, 16);
    const wrist = k.node(elbow, 0, -1.55, 0);
    k.sph(wrist, 0.24, copper, 0, 0, 0);
    k.cyl(wrist, 0.2, 0.62, 0.7, 20, verdDark, 0, -0.4, 0, 0, 0, 0, true);                // the bell-mouth
    k.torus(wrist, 0.62, 0.06, copper, 0, -0.76, 0, Math.PI / 2, 0, 0, 8, 28);
    k.cyl(wrist, 0.5, 0.5, 0.04, 20, sludge, 0, -0.5, 0);
    arms.push({ sx, shoulder, elbow, wrist });
  }
  monster.muzzle = k.node(arms[1].wrist, 0, -0.85, 0);

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      for (const a of arms) {
        const ph = a.sx * 0.9;
        a.shoulder.rotation.x = -0.7 - 1.75 * up + 0.5 * down + idle * Math.sin(t * 0.8 + ph) * 0.07 + 0.18 * s.wound + s.roar * Math.sin(t * 6 + ph) * 0.1;
        a.shoulder.rotation.z = a.sx * (0.18 + 0.2 * s.roar) + idle * Math.sin(t * 0.55 + ph) * 0.05;
        a.elbow.rotation.x = -0.5 + 0.7 * up - 0.95 * down + idle * Math.sin(t * 1.1 + ph) * 0.1 + 0.3 * s.wound;
        a.wrist.rotation.x = 0.4 * up - 0.35 * down + idle * Math.sin(t * 1.7 + ph) * 0.08;
      }
      head.rotation.y = idle * Math.sin(t * 0.45) * 0.14;
      head.rotation.x = -0.14 * s.roar + 0.12 * down;
      head.position.y = 4.55 - 0.05 * s.hurt - 0.18 * down - clamp01(s.throes) * 0.35;
      // The motor shudders; the vats slop; a wound leaves it listing.
      body.rotation.z = -0.07 * s.wound + Math.sin(t * 34) * 0.01 * (idle + s.hurt) + Math.sin(t * 36) * 0.012 * s.hurt;
      body.position.y = -clamp01(s.throes) * 0.3;
      vatLevels.forEach((v, i) => { v.position.y = 1.78 + Math.sin(t * 2.2 + i) * 0.02 * idle - 0.06 * s.wound; });
    }
  };
}

/* ====================================================================== the Clamp */

/**
 * THE CLAMP (Brinewire). A drain clamp on a pylon: a lattice mast on a concrete sled, braced at three levels, carrying a patina
 * housing with two lenses and a crossarm, five glass-sided copper-capped cells ringed round its back (one for each sample it holds,
 * each on a cable up to the mast) and two heavy arms jointed at the shoulder, elbow and wrist, each ending in a pair of clamp jaws.
 * At idle the arms sway and the jaws work; the arms rise to gather, swing down on the blow, and a wound leaves it listing with its
 * jaws slack and its cells low.
 */
function buildClamp(monster) {
  const k = new Kit(monster);
  const steel = k.plate(0x7d8a92);
  const steelDark = k.plate(0x3a4147);
  const patina = k.plate(0x5d8f7c);
  const rust = k.plate(0x8a5a36);
  const concrete = k.std(0x8d8a80, { rough: 0.95, metal: 0.02 });
  const copper = k.std(0xb0713f, { rough: 0.42, metal: 0.92 });
  const bright = k.std(0xd7dad4, { rough: 0.25, metal: 0.92 });
  const rubber = k.std(0x1d1f1c, { rough: 0.9, metal: 0.05 });
  const brine = k.std(0x3f7f86, { rough: 0.3, metal: 0.05, opacity: 0.9 });
  const glass = k.std(0xcfe0e0, { rough: 0.1, metal: 0, opacity: 0.35 });
  const cable = k.std(0x24282a, { rough: 0.8, metal: 0.1 });
  const lens = k.glow(AMBER, 2.2);

  const body = k.node(monster.group, 0, 0, 0);

  /* --- the sled: a deep concrete footing with an iron lip --- */
  k.box(body, 5.8, 0.45, 3.8, concrete, 0, 0.22, 0, 0, 0, 0, 0.06);
  k.box(body, 5.2, 0.12, 3.2, rubber, 0, 0.5, 0, 0, 0, 0, 0.03);
  k.bolts(body, [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map(x => [x, 0.46, 1.91]), 0.05, bright, [0, 0, 1]);

  /* --- the mast: four legs drawn in toward the waist, braced at three levels --- */
  const levels = [[0.5, 1.5, 1.05], [1.9, 1.15, 0.85], [3.3, 0.85, 0.65], [4.6, 0.6, 0.5]];
  const corner = (lv, sx, sz) => [sx * lv[1], lv[0], sz * lv[2]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < levels.length - 1; i++) k.strut(body, corner(levels[i], sx, sz), corner(levels[i + 1], sx, sz), 0.1, steel, 8, 0.12);
    k.cyl(body, 0.26, 0.3, 0.14, 10, steelDark, corner(levels[0], sx, sz)[0], 0.55, corner(levels[0], sx, sz)[2]);
  }
  for (let i = 0; i < levels.length - 1; i++) {
    const a = levels[i], b = levels[i + 1];
    for (const [sx, sz, tx, tz] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) {
      k.strut(body, corner(a, sx, sz), corner(b, tx, tz), 0.04, steelDark, 5);
    }
    for (const [sx, sz, tx, tz] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) k.strut(body, corner(b, sx, sz), corner(b, tx, tz), 0.05, steelDark, 5);
  }

  /* --- the housing and the crossarm --- */
  const head = k.node(body, 0, 5.2, 0);
  k.box(head, 1.7, 1.0, 1.3, patina, 0, 0.1, 0, 0, 0, 0, 0.06);
  k.beam(head, [-3.0, -0.6, 0], [3.0, -0.6, 0], 0.22, 0.22, steel);
  for (const sx of [-1, 1]) {
    k.cyl(head, 0.2, 0.2, 0.16, 16, steelDark, sx * 0.4, 0.2, 0.68, Math.PI / 2);
    k.cyl(head, 0.14, 0.14, 0.05, 16, lens, sx * 0.4, 0.2, 0.78, Math.PI / 2);
    k.torus(head, 0.2, 0.03, copper, sx * 0.4, 0.2, 0.77, 0, 0, 0, 8, 20);
  }
  for (let i = 0; i < 4; i++) k.cyl(head, 0.2 - i * 0.02, 0.2 - i * 0.02, 0.1, 12, bright, 0, 0.72 + i * 0.16, 0);   // the insulator stack
  k.cyl(head, 0.06, 0.06, 0.4, 8, copper, 0, 1.45, 0);

  /* --- five cells ringed round the back, each on a cable up to the arm --- */
  const cellLevels = [];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.62 + i * 0.19);
    const x = Math.cos(a) * 2.3, z = -Math.abs(Math.sin(a)) * 1.7 - 0.2;
    k.cyl(body, 0.56, 0.6, 1.0, 20, glass, x, 1.0, z);
    const level = k.cyl(body, 0.5, 0.5, 0.7, 20, brine, x, 0.85, z);
    cellLevels.push(level);
    k.cyl(body, 0.6, 0.6, 0.1, 20, copper, x, 1.55, z);                                   // the cap
    k.box(body, 0.5, 0.2, 0.3, steelDark, x, 1.7, z);                                      // the jaw that grips the rod
    k.strut(body, [x, 1.8, z], [x * 0.28, 4.5, z * 0.25], 0.045, cable, 6);
  }

  /* --- two arms: heavy clamp arms jointed at the shoulder, elbow and wrist, ending in a pair of jaws --- */
  const arms = [];
  for (const sx of [-1, 1]) {
    const shoulder = k.node(body, sx * 1.15, 4.1, 0.25);
    k.sph(shoulder, 0.32, copper, 0, 0, 0);
    k.cyl(shoulder, 0.28, 0.28, 0.3, 14, steelDark, sx * 0.1, 0, 0, 0, 0, Math.PI / 2);
    k.beam(shoulder, [0, 0, 0], [0, -1.5, 0], 0.3, 0.26, steel);
    for (let r = 0; r < 3; r++) k.torus(shoulder, 0.22, 0.035, bright, 0, -0.35 - r * 0.38, 0, Math.PI / 2, 0, 0, 6, 16);
    const elbow = k.node(shoulder, 0, -1.5, 0);
    k.sph(elbow, 0.28, copper, 0, 0, 0);
    k.beam(elbow, [0, 0, 0], [0, -1.3, 0], 0.24, 0.22, steelDark);
    const wrist = k.node(elbow, 0, -1.3, 0);
    k.sph(wrist, 0.22, copper, 0, 0, 0);
    k.box(wrist, 0.5, 0.3, 0.4, rust, 0, -0.2, 0, 0, 0, 0, 0.03);
    const jaws = [-1, 1].map(js => {
      const jaw = k.node(wrist, js * 0.18, -0.35, 0);
      k.box(jaw, 0.12, 0.7, 0.34, steel, js * 0.04, -0.3, 0, 0, 0, 0, 0.02);
      k.box(jaw, 0.1, 0.12, 0.34, bright, -js * 0.02, -0.62, 0, 0, 0, 0, 0.02);          // the serrated tip
      return { jaw, js };
    });
    arms.push({ sx, shoulder, elbow, wrist, jaws });
  }
  monster.muzzle = k.node(arms[1].wrist, 0, -1.2, 0);

  /* --- armour on the front of the mast, struck off as it is wounded --- */
  for (const sx of [-1, 1]) {
    const plate = k.box(body, 0.9, 0.9, 0.08, rust, sx * 0.55, 2.6, 0.95, 0.1, sx * 0.25, 0, 0.015);
    monster.armour(plate, sx < 0 ? 0.3 : 0.55);
    const flank = k.box(body, 0.08, 0.9, 1.0, rust, sx * 1.12, 3.5, 0.0, 0, 0, sx * 0.18, 0.015);
    monster.armour(flank, sx < 0 ? 0.75 : 0.9);
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t;
      for (const a of arms) {
        const ph = a.sx * 0.9;
        a.shoulder.rotation.x = -0.6 - 1.7 * up + 0.5 * down + idle * Math.sin(t * 0.8 + ph) * 0.07 + 0.18 * s.wound + s.roar * Math.sin(t * 6 + ph) * 0.1;
        a.shoulder.rotation.z = a.sx * (0.16 + 0.2 * s.roar) + idle * Math.sin(t * 0.55 + ph) * 0.05;
        a.elbow.rotation.x = -0.45 + 0.7 * up - 0.9 * down + idle * Math.sin(t * 1.1 + ph) * 0.1 + 0.3 * s.wound;
        a.wrist.rotation.x = 0.35 * up - 0.3 * down + idle * Math.sin(t * 1.7 + ph) * 0.08;
        // The jaws work at idle, snap shut on the blow, and hang slack when it is hurt.
        const open = clamp01(0.45 + 0.4 * up - 0.45 * down - 0.25 * s.wound + idle * Math.sin(t * 1.3 + ph) * 0.15);
        for (const { jaw, js } of a.jaws) jaw.rotation.z = -js * (0.05 + open * 0.5);
      }
      head.rotation.y = idle * Math.sin(t * 0.45) * 0.14;
      head.rotation.x = -0.12 * s.roar + 0.1 * down;
      head.position.y = 5.2 - 0.05 * s.hurt - 0.16 * down - clamp01(s.throes) * 0.35;
      // The mast hums; a wound leaves it listing; the cells slop and run low.
      body.rotation.z = -0.07 * s.wound + Math.sin(t * 34) * 0.01 * (idle + s.hurt) + Math.sin(t * 36) * 0.012 * s.hurt;
      body.position.y = -clamp01(s.throes) * 0.3;
      cellLevels.forEach((v, i) => { v.scale.y = 1 - 0.45 * s.wound + Math.sin(t * 2.2 + i) * 0.02 * idle; });
    }
  };
}

function buildFlare(monster) {
  const k = new Kit(monster);
  const steel = k.plate(0x525b68);
  const darkIron = k.plate(0x262930);
  const copper = k.std(0xb66e43, { rough: 0.42, metal: 0.88 });
  const rust = k.plate(0x7c4f33);
  const concrete = k.std(0x6e7178, { rough: 0.94, metal: 0.04 });
  const bright = k.std(0xd7dad4, { rough: 0.25, metal: 0.9 });
  const flame = k.glow(AMBER, 2.2);

  const body = k.node(monster.group, 0, 0, 0);

  // Heavy octagonal-style concrete plinth + bolted steel skirt
  k.cyl(body, 2.35, 2.6, 0.55, 16, concrete, 0, 0.275, 0);
  k.cyl(body, 1.95, 2.15, 0.45, 16, darkIron, 0, 0.72, 0);
  k.bolts(body, [-1.5, -0.75, 0, 0.75, 1.5].map(x => [x, 0.58, 1.85]), 0.06, bright, [0, 0, 1]);

  // Central cracking stack + flanged induction rings
  k.cyl(body, 0.92, 1.45, 3.6, 20, darkIron, 0, 2.65, 0);
  for (const [y, r] of [[1.4, 1.5], [2.4, 1.32], [3.4, 1.15], [4.25, 1.02]]) {
    k.cyl(body, r, r, 0.16, 20, steel, 0, y, 0);
    k.cyl(body, r + 0.12, r + 0.12, 0.1, 20, copper, 0, y + 0.12, 0);
  }

  // Four external riser struts bracing the stack
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      k.strut(body, [sx * 1.65, 0.75, sz * 1.25], [sx * 0.92, 4.15, sz * 0.75], 0.085, steel, 8);
    }
  }

  // Flare crown + eye housing
  const crown = k.node(body, 0, 4.5, 0);
  k.cyl(crown, 1.15, 0.85, 0.45, 18, darkIron, 0, 0.2, 0);
  k.cyl(crown, 0.35, 0.95, 1.2, 16, flame, 0, 0.95, 0);

  const head = k.node(body, 0, 4.05, 0.92);
  k.box(head, 0.9, 0.55, 0.55, darkIron, 0, 0, 0, 0, 0, 0, 0.02);
  k.cyl(head, 0.2, 0.2, 0.12, 14, flame, 0, 0, 0.26, Math.PI / 2, 0, 0);

  // Two articulated discharge arms + muzzle on the right arm
  const arms = [-1, 1].map(sx => {
    const shoulder = k.node(body, sx * 1.35, 3.55, 0.15);
    k.box(shoulder, 0.55, 0.55, 0.55, steel, 0, 0, 0, 0, 0, 0, 0.02);
    const upper = k.node(shoulder, sx * 0.25, -0.5, 0);
    k.cyl(upper, 0.2, 0.24, 1.2, 12, copper, 0, -0.3, 0);
    const elbow = k.node(upper, 0, -0.95, 0);
    k.cyl(elbow, 0.24, 0.24, 0.35, 12, darkIron, 0, 0, 0, 0, 0, Math.PI / 2);
    const wrist = k.node(elbow, 0, -0.85, 0.15);
    k.cyl(wrist, 0.14, 0.18, 0.9, 12, steel, 0, 0, 0);
    k.cyl(wrist, 0.2, 0.12, 0.24, 12, flame, 0, -0.55, 0);
    return { sx, shoulder, elbow, wrist };
  });
  monster.muzzle = k.node(arms[1].wrist, 0, -0.7, 0);

  // Four copper-clad armour plates struck off as it is wounded
  for (const sx of [-1, 1]) {
    const p1 = k.box(body, 0.85, 0.85, 0.09, rust, sx * 0.55, 1.9, 1.32, 0.08, sx * 0.22, 0, 0.015);
    monster.armour(p1, sx < 0 ? 0.3 : 0.55);
    const p2 = k.box(body, 0.85, 0.85, 0.09, copper, sx * 0.58, 3.0, 1.15, 0.06, sx * 0.2, 0, 0.015);
    monster.armour(p2, sx < 0 ? 0.75 : 0.9);
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t || 0;
      for (const a of arms) {
        const ph = a.sx * 0.8;
        a.shoulder.rotation.x = -0.5 - 1.5 * up + 0.5 * down + idle * Math.sin(t * 0.9 + ph) * 0.08 + 0.16 * s.wound;
        a.shoulder.rotation.z = a.sx * (0.18 + 0.18 * s.roar) + idle * Math.sin(t * 0.6 + ph) * 0.05;
        a.elbow.rotation.x = -0.4 + 0.65 * up - 0.85 * down + idle * Math.sin(t * 1.2 + ph) * 0.1;
        a.wrist.rotation.x = 0.3 * up - 0.25 * down;
      }
      const pulse = 1 + 0.18 * Math.sin(t * 4.5) * (1 - 0.4 * s.wound) + 0.25 * s.roar;
      crown.scale.set(pulse, 1 + 0.3 * s.roar - 0.25 * s.wound, pulse);
      head.rotation.y = idle * Math.sin(t * 0.5) * 0.14;
      body.rotation.z = -0.06 * s.wound + Math.sin(t * 28) * 0.008 * (idle + s.hurt);
      body.position.y = -clamp01(s.throes) * 0.3;
    }
  };
}


/* ======================================================================
   THE COIL
   The canyon's sorting magnet: a horseshoe electromagnet on a slewing mast, its two iron legs wound thick with copper, the gap
   between its poles faintly hot; a tracked sled under it, a transformer cabinet behind, and two lifting-magnet jibs that swing
   their discs down like fists. Steel cover plates over the mast come off as it is hurt.
   ====================================================================== */
function buildCoil(monster) {
  const k = new Kit(monster);
  const iron = k.plate(0x3a3e45);
  const darkIron = k.plate(0x23262b);
  const steel = k.plate(0x5d6670);
  const rust = k.plate(0x6e4630);
  const copper = k.std(0xb06a3c, { rough: 0.38, metal: 0.92 });
  const rubber = k.std(0x17181a, { rough: 0.95, metal: 0 });
  const lacquer = k.std(0x4a3a22, { rough: 0.6, metal: 0.3 });
  const bright = k.std(0xb9bcb6, { rough: 0.3, metal: 0.9 });
  const gap = k.glow(AMBER, 1.4);
  const seam = k.glow(AMBER, 0.7);

  // Tracked sled: two crawler tracks under a deck plate, bolted.
  const sled = k.node(monster.group, 0, 0, 0);
  for (const sx of [-1, 1]) {
    k.box(sled, 0.7, 0.55, 3.1, rubber, sx * 1.35, 0.3, 0, 0, 0, 0, 0.2);
    for (const z of [-1.1, -0.37, 0.37, 1.1]) k.cyl(sled, 0.2, 0.2, 0.74, 12, darkIron, sx * 1.35, 0.3, z, 0, 0, Math.PI / 2);
  }
  k.box(sled, 2.4, 0.3, 2.6, darkIron, 0, 0.7, 0);
  k.bolts(sled, [-0.9, -0.3, 0.3, 0.9].map(x => [x, 0.7, 1.31]), 0.05, bright, [0, 0, 1]);

  // The slewing ring and everything that turns on it.
  k.cyl(sled, 1.05, 1.15, 0.24, 24, steel, 0, 0.97, 0);
  const body = k.node(sled, 0, 1.09, 0);
  k.cyl(body, 0.95, 0.95, 0.12, 24, iron, 0, 0.06, 0);

  // Mast: two box columns braced in an X, front and back.
  for (const sx of [-1, 1]) k.box(body, 0.32, 2.7, 0.42, iron, sx * 0.62, 1.47, 0);
  for (const z of [-0.18, 0.18]) {
    k.beam(body, [-0.62, 0.4, z], [0.62, 2.5, z], 0.1, 0.08, steel);
    k.beam(body, [0.62, 0.4, z], [-0.62, 2.5, z], 0.1, 0.08, steel);
  }
  k.box(body, 1.6, 0.26, 0.5, darkIron, 0, 2.85, 0);

  // Transformer cabinet at the back, with cooling fins and a warm seam along its door.
  k.box(body, 1.3, 1.3, 0.7, lacquer, 0, 1.1, -0.75);
  for (let i = 0; i < 7; i++) k.box(body, 0.04, 1.1, 0.22, darkIron, -0.54 + i * 0.18, 1.1, -1.18);
  k.box(body, 1.0, 0.03, 0.02, seam, 0, 1.55, -0.39);

  // The head: an iron horseshoe, opening down, on a yoke at the mast top.
  const head = k.node(body, 0, 3.55, 0.2);
  const horse = new THREE.TorusGeometry(0.62, 0.22, 10, 26, Math.PI);
  k.mesh(head, horse, iron, 0, 0, 0);
  const coils = [];
  for (const sx of [-1, 1]) {
    // Each leg runs down from the arch to a squared pole piece.
    k.cyl(head, 0.22, 0.22, 0.7, 14, iron, sx * 0.62, -0.35, 0);
    k.box(head, 0.5, 0.2, 0.5, darkIron, sx * 0.62, -0.78, 0);
    // Copper windings: tight turns stacked up the leg, the coil's own colour, with a faint heat line between turns.
    const leg = k.node(head, sx * 0.62, -0.36, 0);
    for (let i = 0; i < 6; i++) k.torus(leg, 0.27, 0.055, copper, 0, -0.27 + i * 0.105, 0, Math.PI / 2, 0, 0, 6, 20);
    k.cyl(leg, 0.29, 0.29, 0.6, 18, seam, 0, -0.01, 0, 0, 0, 0, true);
    coils.push(leg);
  }
  // The field between the poles: a thin hot bar across the gap, the one bright thing on the body.
  const field = k.box(head, 0.7, 0.05, 0.05, gap, 0, -0.8, 0.12);
  k.bolts(head, [[-0.62, -0.78, 0.26], [0.62, -0.78, 0.26]], 0.05, bright, [0, 0, 1]);

  // Two lifting-magnet jibs: a shoulder on each side of the mast top, a boom, a cable drop and a disc magnet for a fist.
  const arms = [-1, 1].map(sx => {
    const shoulder = k.node(body, sx * 0.95, 2.8, 0.1);
    k.cyl(shoulder, 0.24, 0.24, 0.36, 14, darkIron, 0, 0, 0, 0, 0, Math.PI / 2);
    const upper = k.node(shoulder, sx * 0.2, 0, 0);
    k.beam(upper, [0, 0, 0], [0, -1.1, 0.35], 0.18, 0.18, steel);
    const elbow = k.node(upper, 0, -1.1, 0.35);
    k.cyl(elbow, 0.16, 0.16, 0.3, 12, darkIron, 0, 0, 0, 0, 0, Math.PI / 2);
    const wrist = k.node(elbow, 0, -0.75, 0.1);
    k.beam(wrist, [0, 0.75, -0.1], [0, 0.05, 0], 0.12, 0.12, iron);
    // The disc magnet: an iron drum with a copper coil cap and a hot ring round its face.
    k.cyl(wrist, 0.42, 0.46, 0.24, 22, darkIron, 0, -0.12, 0);
    k.cyl(wrist, 0.3, 0.34, 0.1, 22, copper, 0, 0.05, 0);
    k.torus(wrist, 0.3, 0.025, seam, 0, -0.245, 0, Math.PI / 2, 0, 0, 6, 24);
    return { sx, shoulder, elbow, wrist };
  });
  monster.muzzle = k.node(head, 0, -0.85, 0.2);

  // Steel cover plates over the mast front, struck off as it is wounded, exposing the bracing behind.
  for (const [x, y, at] of [[-0.35, 0.8, 0.3], [0.35, 0.8, 0.55], [-0.35, 1.9, 0.75], [0.35, 1.9, 0.9]]) {
    const pl = k.box(body, 0.66, 0.95, 0.06, at > 0.6 ? steel : rust, x, y, 0.27, 0, 0, 0, 0.015);
    monster.armour(pl, at);
  }

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t || 0;
      for (const a of arms) {
        const ph = a.sx * 0.9;
        a.shoulder.rotation.x = -0.25 - 1.2 * up + 0.7 * down + idle * Math.sin(t * 0.8 + ph) * 0.07 + 0.2 * s.wound;
        a.shoulder.rotation.z = a.sx * (0.12 + 0.25 * s.roar) + idle * Math.sin(t * 0.55 + ph) * 0.04;
        a.elbow.rotation.x = -0.3 + 0.7 * up - 0.9 * down + idle * Math.sin(t * 1.1 + ph) * 0.08;
        a.wrist.rotation.x = 0.25 * up - 0.3 * down;
      }
      // The head leans in to wind up and dips as it is hurt; the windings hum (a fine shiver), harder when it rears.
      head.rotation.x = -0.25 * up + 0.2 * down + 0.15 * s.wound;
      head.rotation.y = idle * Math.sin(t * 0.45) * 0.12;
      const hum = (idle + s.roar) * 0.004;
      coils.forEach((c, i) => { c.position.x = (i ? 0.62 : -0.62) + Math.sin(t * 50 + i) * hum; });
      field.scale.x = 1 + 0.15 * Math.sin(t * 7) * (1 - s.wound) + 0.4 * s.roar;
      body.rotation.y = idle * Math.sin(t * 0.3) * 0.1;
      body.rotation.z = -0.05 * s.wound + Math.sin(t * 26) * 0.006 * (idle + s.hurt);
      sled.position.y = -clamp01(s.throes) * 0.3;
      body.position.y = 1.09 - clamp01(s.throes) * 0.15;
    }
  };
}


function buildCarapace(monster) {
  const k = new Kit(monster);
  const resin = k.plate(0x2f2a24, { rough: 0.9, metal: 0.15 });
  const shell = k.plate(0x4a4136, { rough: 0.85, metal: 0.2 });
  const seamed = k.plate(0x5e5446, { rough: 0.8, metal: 0.25 });
  const steel = k.plate(0x555c63);
  const pitch = k.std(0x15120f, { rough: 0.55, metal: 0.05 });
  const bright = k.std(0xd7dad4, { rough: 0.25, metal: 0.9 });
  const lens = k.glow(AMBER, 2);

  const body = k.node(monster.group, 0, 1.55, 0);

  // The hull: a low barrel of ribs, and over it rows of curved plates laid like scales, each row a chain of linked units.
  k.sph(body, 1.55, resin, 0, 0.45, 0, 1.15, 0.62, 1.35);
  const rows = [];
  for (let r = 0; r < 5; r++) {
    const row = k.node(body, 0, 0.75 + r * 0.05, -1.25 + r * 0.62);
    const span = 1.1 + Math.sin((r + 0.5) / 5 * Math.PI) * 0.75;
    for (let i = -2; i <= 2; i++) {
      const a = (i / 2) * 0.95;
      const plateM = k.box(row, span * 0.48, 0.12, 0.72, (r + i) % 2 ? shell : seamed, Math.sin(a) * span, Math.cos(a) * 0.55 - 0.3, 0, 0.18, 0, -a * 0.9, 0.02);
      if (r % 2 === 0 && Math.abs(i) === 1) monster.armour(plateM, 0.2 + r * 0.15 + (i > 0 ? 0.08 : 0));
    }
    k.bolts(row, [-1, 0, 1].map(i => [i * span * 0.55, 0.42, 0.3]), 0.05, bright, [0, 1, 0]);
    rows.push(row);
  }

  // The head: a wedge of plate, two lenses, and a mouth of cutting plates.
  const head = k.node(body, 0, 0.45, 1.75);
  k.box(head, 1.25, 0.62, 0.8, shell, 0, 0, 0, -0.12, 0, 0, 0.05);
  for (const sx of [-1, 1]) k.cyl(head, 0.11, 0.11, 0.08, 12, lens, sx * 0.34, 0.12, 0.41, Math.PI / 2, 0, 0);
  const jaw = k.node(head, 0, -0.32, 0.25);
  k.box(jaw, 0.9, 0.12, 0.55, pitch, 0, 0, 0.1);

  // Six legs, each a hip, a thigh and a shin, set into the hull's flanks.
  const legs = [];
  for (const sx of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const hip = k.node(body, sx * 1.35, 0.15, -0.9 + j * 0.9);
      k.cyl(hip, 0.2, 0.2, 0.28, 10, steel, 0, 0, 0, 0, 0, Math.PI / 2);
      const thigh = k.node(hip, 0, 0, 0, 0, 0, sx * -0.9);
      k.beam(thigh, [0, 0, 0], [sx * 0.95, 0.35, 0], 0.18, 0.18, shell);
      const knee = k.node(thigh, sx * 0.95, 0.35, 0);
      k.sph(knee, 0.14, steel, 0, 0, 0);
      const shin = k.node(knee, 0, 0, 0, 0, 0, sx * 1.6);
      k.beam(shin, [0, 0, 0], [sx * 0.25, -1.55, 0], 0.13, 0.13, resin);
      k.cone(shin, 0.09, 0.3, 8, steel, sx * 0.27, -1.65, 0, Math.PI, 0, 0);
      legs.push({ sx, j, thigh, knee });
    }
  }

  // Two forearms ending in shears: the plates it cuts with.
  const arms = [-1, 1].map(sx => {
    const shoulder = k.node(body, sx * 0.85, 0.5, 1.45);
    k.sph(shoulder, 0.22, steel, 0, 0, 0);
    const upper = k.node(shoulder, 0, 0, 0, -0.6, sx * 0.3, 0);
    k.beam(upper, [0, 0, 0], [0, 0, 1.1], 0.2, 0.2, shell);
    const elbow = k.node(upper, 0, 0, 1.1);
    k.cyl(elbow, 0.16, 0.16, 0.3, 10, steel, 0, 0, 0, 0, 0, Math.PI / 2);
    const fore = k.node(elbow, 0, 0, 0);
    k.beam(fore, [0, 0, 0], [0, -0.2, 0.9], 0.16, 0.22, seamed);
    const blades = [-1, 1].map(bs => {
      const b = k.node(fore, 0, -0.2, 0.9);
      k.extrude(b, [[0, 0], [0.1 * bs, 0.05], [0.04 * bs, 0.7], [-0.02 * bs, 0.62]], 0.05, bright).rotation.set(Math.PI / 2, 0, 0);
      return { b, bs };
    });
    return { sx, shoulder, elbow, blades };
  });
  monster.muzzle = k.node(arms[1].elbow, 0, -0.2, 1.0);

  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t || 0;
      // The legs step in two sets of three; hurt, the near legs fold.
      for (const L of legs) {
        const ph = (L.j + (L.sx > 0 ? 1 : 0)) % 2 ? Math.PI : 0;
        L.thigh.rotation.y = idle * Math.sin(t * 1.4 + ph) * 0.14;
        L.thigh.rotation.z = L.sx * (-0.9 + 0.12 * Math.max(0, Math.sin(t * 1.4 + ph)) * idle + 0.25 * s.wound);
        L.knee.rotation.z = L.sx * (0.1 * down - 0.15 * s.wound);
      }
      for (const a of arms) {
        a.shoulder.rotation.x = -0.4 * up + 0.5 * down + idle * Math.sin(t * 0.9 + a.sx) * 0.06 + 0.2 * s.wound;
        a.elbow.rotation.x = -0.6 * up + 0.8 * down;
        const open = clamp01(0.3 + 0.6 * up - 0.5 * down + idle * Math.sin(t * 1.6 + a.sx) * 0.1);
        for (const { b, bs } of a.blades) b.rotation.y = bs * open * 0.45;
      }
      // The plate rows ripple as it breathes and gape as it is wounded.
      rows.forEach((row, i) => { row.rotation.x = idle * Math.sin(t * 1.1 + i * 0.7) * 0.03 + 0.05 * s.wound * (i % 2 ? 1 : -1) - 0.08 * s.roar; });
      head.rotation.x = -0.15 * s.roar + 0.12 * down;
      head.rotation.y = idle * Math.sin(t * 0.5) * 0.12;
      body.position.y = 1.55 - 0.12 * down - clamp01(s.throes) * 0.5 - 0.15 * s.wound;
      body.rotation.z = Math.sin(t * 20) * 0.006 * s.hurt;
    }
  };
}

/** The Transmutation Core: a squat reactor vessel on four braced legs, its head of control-rod drives, two grapples of bent rods. */
function buildCore(monster) {
  const k = new Kit(monster);
  const vessel = k.plate(0x4b4f56, { rough: 0.6, metal: 0.7 });
  const band = k.plate(0x6b625a, { rough: 0.7, metal: 0.6 });
  const concrete = k.std(0x7d7a74, { rough: 0.95, metal: 0.02 });
  const brass = k.std(0xb8944f, { rough: 0.4, metal: 0.9 });
  const lens = k.glow(AMBER, 1.6);
  const body = k.node(monster.group, 0, 1.9, 0);
  k.cyl(body, 1.25, 1.35, 2.2, 40, vessel, 0, 0, 0);
  const bands = [-0.7, 0, 0.7].map(y => k.cyl(body, 1.4, 1.4, 0.16, 40, band, 0, y, 0));
  // The vessel's dished bottom and the head's lifting lugs.
  k.sph(body, 1.3, vessel, 0, -1.1, 0, 1, 0.4, 1);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; k.torus(body, 0.18, 0.05, band, Math.cos(a) * 1.0, 1.42, Math.sin(a) * 1.0, 0, a, 0); }
  for (const y of [-0.7, 0.7]) k.bolts(body, Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2) * 1.42, y + 0.09, Math.sin((i / 24) * Math.PI * 2) * 1.42]), 0.045, brass, [0, 1, 0]);
  monster.armour(bands[1], 0.5);
  monster.armour(bands[2], 0.85);
  const head = k.node(body, 0, 1.15, 0);
  k.cyl(head, 1.2, 1.3, 0.3, 40, concrete, 0, 0, 0);
  const rods = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const rod = k.node(head, Math.cos(a) * 0.75, 0.15, Math.sin(a) * 0.75);
    k.cyl(rod, 0.07, 0.07, 1.1, 8, brass, 0, 0.55, 0);
    rods.push(rod);
  }
  k.cyl(head, 0.16, 0.16, 0.06, 12, lens, 0, 0.2, 1.05, Math.PI / 2, 0, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.strut(body, [sx * 1.0, -0.9, sz * 1.0], [sx * 1.6, -1.9, sz * 1.6], 0.12, band);
  const arms = [-1, 1].map(sx => {
    const shoulder = k.node(body, sx * 1.35, 0.4, 0.6);
    k.sph(shoulder, 0.22, band, 0, 0, 0);
    const fore = k.node(shoulder, 0, 0, 0);
    k.strut(fore, [0, 0, 0], [sx * 0.4, -0.3, 1.2], 0.09, brass);
    k.strut(fore, [sx * 0.4, -0.3, 1.2], [sx * 0.2, -0.7, 1.6], 0.07, brass);
    return { sx, shoulder };
  });
  monster.muzzle = k.node(head, 0, 0.2, 1.1);
  return {
    update(s) {
      const { up, down } = attackPose(s);
      const idle = s.calm ? 0 : 1;
      const t = s.t || 0;
      rods.forEach((r, i) => { r.position.y = 0.15 + idle * Math.max(0, Math.sin(t * 1.3 + i)) * 0.18 - 0.12 * s.wound; });
      for (const a of arms) a.shoulder.rotation.x = -0.5 * up + 0.6 * down + idle * Math.sin(t * 0.8 + a.sx) * 0.08;
      head.rotation.y = idle * Math.sin(t * 0.4) * 0.1;
      body.position.y = 1.9 - 0.1 * down - clamp01(s.throes) * 0.5 - 0.12 * s.wound;
      body.rotation.z = Math.sin(t * 22) * 0.006 * s.hurt;
    }
  };
}

/* ====================================================================== registry */

const BUILDERS = {
  'the hopper': buildHopper,
  'the compressor': buildCompressor,
  'the crucible': buildCrucible,
  'the undertow': buildUndertow,
  'basalt warden': buildWarden,
  'the lantern-eater': buildLanternEater,
  'recipe golem': buildGolem,
  'the tipper': buildTipper,
  'the leach': buildLeach,
  'the clamp': buildClamp,
  'the flare': buildFlare,
  'the coil': buildCoil,
  'the carapace': buildCarapace,
  'the core': buildCore
};

/** Build the body for `species` into `monster.group`; returns its rig, or null when this file does not build that species. */
export function buildBossRig(species, monster) {
  const build = BUILDERS[species];
  return build ? build(monster) : null;
}

export const BOSS_SPECIES = Object.keys(BUILDERS);
