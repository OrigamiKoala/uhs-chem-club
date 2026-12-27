/**
 * props.js — the problem props a world shows: the thing a crew member walks the player to (`walkup.js`) and
 * the world's own trouble (`site.js`). Every prop is built from primitives with plain PBR materials, no
 * textures, so nothing uploads on the frame it first appears; it is built with the world and warmed with it.
 *
 * A builder takes (kit, opts) and returns `{ group, parts, focus, radius }`:
 *   group   built facing +z at the origin; `site.js` places and turns it
 *   parts   named meshes/points an effect drives (`effects.js`); each is `noMerge`
 *   focus   the point the camera looks at, in the group's frame
 *   radius  the footprint, for colliders and the spot picker
 *
 * Kinds are listed in `PROP_KINDS` (read by the checks). A prop's moving parts never cast a shadow, so an
 * effect never keeps the sun's shadow map redrawing (`shadow-pace.js`).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * The shared materials, one set per world. A world built from photographs hands over its own coats (`world.propCoats()`: a material by the names below, and
 * `boulder(r)`, a rock's geometry), so what the story leaves lying about is made of what the place is made of.
 */
export function makeKit(own = o => o, coats = {}) {
  const cache = new Map(Object.entries(coats).filter(([, m]) => m?.isMaterial));
  const mat = (key, make) => {
    if (!cache.has(key)) cache.set(key, own(make()));
    return cache.get(key);
  };
  const std = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  return {
    own,
    mat,
    boulder: r => coats.boulder?.(r) || new THREE.IcosahedronGeometry(r, 0),
    steel: () => mat('steel', () => std(0x5d6168, 0.45, 0.8)),
    darkSteel: () => mat('darkSteel', () => std(0x2c2e33, 0.55, 0.75)),
    rust: () => mat('rust', () => std(0x6e3b22, 0.9, 0.25)),
    copper: () => mat('copper', () => std(0xb06a3e, 0.4, 0.9)),
    zinc: () => mat('zinc', () => std(0x9aa1a6, 0.5, 0.7)),
    verdigris: () => mat('verdigris', () => std(0x4f8f78, 0.85, 0.2)),
    wood: () => mat('wood', () => std(0x6b4f33, 0.85, 0)),
    canvas: () => mat('canvas', () => std(0x8a7c5e, 0.95, 0)),
    rubber: () => mat('rubber', () => std(0x1d1c1b, 0.9, 0)),
    concrete: () => mat('concrete', () => std(0x77736b, 0.95, 0)),
    rock: () => mat('rock', () => std(0x4a4541, 0.95, 0)),
    basaltCut: () => mat('basaltCut', () => std(0x16171a, 0.06, 0.15)),
    ice: () => mat('ice', () => std(0xbfd8e6, 0.15, 0, { transparent: true, opacity: 0.82 })),
    frost: () => mat('frost', () => std(0xe4eef2, 0.8, 0)),
    salt: () => mat('salt', () => std(0xe9e4da, 0.85, 0)),
    plastic: () => mat('plastic', () => std(0x2f4a3a, 0.25, 0, { transparent: true, opacity: 0.9 })),
    glass: () => mat('glass', () => std(0xcfe3ea, 0.05, 0, { transparent: true, opacity: 0.3 })),
    paint: color => mat(`paint:${color}`, () => std(color, 0.6, 0.3)),
    liquid: color => mat(`liquid:${color}`, () => std(color, 0.15, 0, { transparent: true, opacity: 0.88 })),
    // Lit parts: each its own material, so an effect can drive one prop's lamp without touching another's.
    lit: color => own(std(0x111111, 0.4, 0, { emissive: new THREE.Color(color), emissiveIntensity: 1.6 })),
    hot: () => own(std(0x3a2418, 0.7, 0.4, { emissive: new THREE.Color(0xc2501c), emissiveIntensity: 0 })),
    puffTexture: () => mat('puff', () => puffTexture())
  };
}

function puffTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g?.createRadialGradient) return null;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/* ---------------- helpers ---------------- */

function add(group, geo, material, [x, y, z] = [0, 0, 0], { rot = null, shadow = true, kit } = {}) {
  const m = new THREE.Mesh(kit ? kit.own(geo) : geo, material);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = shadow;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

/** A part an effect drives: kept out of the merge, never casting a shadow. */
function part(m) {
  m.userData.noMerge = true;
  m.castShadow = false;
  return m;
}

function drum(kit, g, [x, y, z], color, { band = null, lid = true, tilt = 0 } = {}) {
  // Rolled out of one sheet: a chime at each end, two swaged hoops, a sunk lid with its two bungs.
  const hoop = h => [[0.285, h - 0.03], [0.302, h - 0.012], [0.302, h + 0.012], [0.285, h + 0.03]], prof = [[0.001, 0.012], [0.28, 0.012], [0.298, 0], [0.298, 0.02], [0.285, 0.035], ...hoop(0.3), ...hoop(0.58), [0.285, 0.845], [0.298, 0.86], [0.298, 0.88], [0.284, 0.88], [0.28, 0.862], [0.001, 0.862]].map(p => new THREE.Vector2(...p));
  const d = add(g, new THREE.LatheGeometry(prof, 28).translate(0, -0.44, 0), kit.paint(color), [x, y + 0.44, z], { kit, rot: [tilt, 0, 0] });
  if (band) add(g, new THREE.CylinderGeometry(0.2865, 0.2865, 0.14, 28, 1, true), kit.paint(band), [x, y + 0.44, z], { kit });
  if (lid) for (const [r, q] of [[0.034, 0.17], [0.022, -0.18]]) add(g, new THREE.CylinderGeometry(r, r, 0.022, 10), kit.darkSteel(), [x + q, y + 0.872, z + q * 0.3], { kit });
  return d;
}

/* ---------------- builders ---------------- */

const B = {};

/** A cluster of steel drums. opts: n, color, band, warm (a hot skin to glow), tags */
B.drums = (kit, { n = 4, color = 0x4d5b4a, band = 0xc9a23a, warm = false, tipped = false } = {}) => {
  const g = new THREE.Group();
  const spots = [[-0.34, 0.3], [0.34, 0.3], [0, -0.3], [-0.68, -0.3], [0.68, -0.3], [0.34, -0.9]].slice(0, n);
  const parts = { skins: [] };
  spots.forEach(([x, z], i) => {
    const d = drum(kit, g, [x, 0, z], color, { band });
    if (warm) {
      const skin = part(add(g, new THREE.CylinderGeometry(0.2875, 0.2875, 0.2, 28, 1, true), kit.hot(), [x, 0.42, z], { kit }));
      parts.skins.push(skin);
    }
    void d; void i;
  });
  if (tipped) add(g, new THREE.CylinderGeometry(0.29, 0.29, 0.88, 14), kit.paint(color), [1.0, 0.29, 0.35], { kit, rot: [0, 0, Math.PI / 2] });
  parts.top = new THREE.Object3D();
  parts.top.position.set(0, 1.0, 0);
  g.add(parts.top);
  return { group: g, parts, focus: [0, 0.6, 0], radius: 1.1 };
};

/** A tank on legs with a sight glass. opts: liquid (colour), level 0..1, tall */
B.tank = (kit, { liquid = 0x2f6fae, level = 0.7, tall = 1.9 } = {}) => {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) add(g, new THREE.BoxGeometry(0.08, 0.5, 0.08), kit.darkSteel(), [x, 0.25, z], { kit });
  add(g, new THREE.CylinderGeometry(0.62, 0.62, tall, 18), kit.steel(), [0, 0.5 + tall / 2, 0], { kit });
  add(g, new THREE.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.steel(), [0, 0.5 + tall, 0], { kit });
  // Sight glass on the front: a clear tube with the liquid standing in it.
  add(g, new THREE.CylinderGeometry(0.05, 0.05, tall * 0.85, 8), kit.glass(), [0, 0.5 + tall / 2, 0.64], { kit, shadow: false });
  const h = tall * 0.85 * level;
  const fill = part(add(g, new THREE.CylinderGeometry(0.038, 0.038, h, 8), kit.liquid(liquid), [0, 0.5 + tall * 0.075 + h / 2, 0.64], { kit }));
  // A drip tray under the drain cock.
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), kit.darkSteel(), [0.3, 0.62, 0.62], { kit, rot: [Math.PI / 2, 0, 0] });
  const tray = part(add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16), kit.liquid(liquid), [0.3, 0.02, 0.95], { kit }));
  const spout = new THREE.Object3D();
  spout.position.set(0.3, 0.6, 0.76);
  g.add(spout);
  return { group: g, parts: { fill, tray, spout }, focus: [0, 1.2, 0.6], radius: 1.0 };
};

/** A pipe run that elbows down into the ground. opts: len, frost, valve, hot, crust, burst */
B.pipe = (kit, { len = 3.2, frost = false, valve = true, hot = false, crust = false, burst = false } = {}) => {
  const g = new THREE.Group();
  const m = frost ? kit.frost() : kit.steel();
  add(g, new THREE.CylinderGeometry(0.16, 0.16, len, 12), m, [0, 0.9, 0], { kit, rot: [0, 0, Math.PI / 2] });
  add(g, new THREE.CylinderGeometry(0.16, 0.16, 1.0, 12), m, [len / 2, 0.4, 0], { kit });
  for (const x of [-len / 2 + 0.3, 0, len / 2 - 0.3]) add(g, new THREE.BoxGeometry(0.1, 0.9, 0.1), kit.darkSteel(), [x, 0.45, -0.22], { kit });
  add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), kit.darkSteel(), [-len / 2, 0.9, 0], { kit, rot: [0, 0, Math.PI / 2] });
  // A collar where it goes into the ground.
  add(g, new THREE.CylinderGeometry(0.34, 0.4, 0.12, 12), kit.concrete(), [len / 2, 0.05, 0], { kit });
  if (valve) add(g, new THREE.TorusGeometry(0.2, 0.03, 6, 16), kit.paint(0x8c2a1e), [0, 1.18, 0], { kit, rot: [Math.PI / 2, 0, 0] });
  const parts = {};
  if (hot) parts.skin = part(add(g, new THREE.CylinderGeometry(0.185, 0.185, len * 0.45, 12, 1, true), kit.hot(), [-len * 0.15, 0.9, 0], { kit, rot: [0, 0, Math.PI / 2] }));
  if (crust) {
    const c = new THREE.IcosahedronGeometry(0.12, 0);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.1, x = -len * 0.3 + (i % 6) * (len * 0.12);
      add(g, c.clone(), kit.salt(), [x, 0.9 + Math.cos(a) * 0.17, Math.sin(a) * 0.17], { kit, rot: [a, i, 0] });
    }
  }
  if (burst) {
    // Torn seam flaps + spilled puddle below.
    add(g, new THREE.BoxGeometry(0.35, 0.04, 0.22), kit.darkSteel(), [-0.1, 1.1, 0.18], { kit, rot: [0.6, 0.2, -0.3] });
    add(g, new THREE.BoxGeometry(0.32, 0.04, 0.2), kit.darkSteel(), [0.18, 1.08, -0.18], { kit, rot: [-0.7, -0.3, 0.25] });
    add(g, new THREE.CircleGeometry(0.65, 16), kit.liquid(frost ? 0x99bbcc : 0x5c7a88), [0, 0.02, 0.2], { kit, rot: [-Math.PI / 2, 0, 0], shadow: false });
  }
  parts.ground = new THREE.Object3D();
  parts.ground.position.set(len / 2, 0.15, 0);
  g.add(parts.ground);
  parts.joint = new THREE.Object3D();
  parts.joint.position.set(0, 0.95, 0.16);
  g.add(parts.joint);
  return { group: g, parts, focus: [0.2, 0.85, 0], radius: len / 2 + 0.5 };
};

/** A lamp post whose head can go dark or flicker. */
B.lamp = (kit, { color = 0xe6a443 } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6), kit.darkSteel(), [0, 1.6, 0], { kit });
  add(g, new THREE.BoxGeometry(0.5, 0.04, 0.04), kit.darkSteel(), [0.24, 3.1, 0], { kit });
  const head = part(add(g, new THREE.BoxGeometry(0.18, 0.26, 0.18), kit.lit(color), [0.46, 2.9, 0], { kit }));
  return { group: g, parts: { head }, focus: [0.3, 2.4, 0], radius: 0.4 };
};

/** Crates, stacked. opts: n, tag (paint colour of the stencil band) */
B.crates = (kit, { n = 3, tag = 0xc9a23a, wrapped = false } = {}) => {
  const g = new THREE.Group();
  const at = [[-0.5, 0, 0], [0.5, 0, 0], [0, 0.8, 0], [0, 0, -0.85]].slice(0, n);
  for (const [x, y, z] of at) {
    add(g, new THREE.BoxGeometry(0.9, 0.8, 0.8), kit.wood(), [x, y + 0.4, z], { kit });
    add(g, new THREE.BoxGeometry(0.5, 0.18, 0.01), kit.paint(tag), [x, y + 0.45, z + 0.405], { kit, shadow: false });
    if (wrapped) add(g, new THREE.BoxGeometry(0.96, 0.86, 0.86), kit.plastic(), [x, y + 0.4, z], { kit, shadow: false });
  }
  const top = new THREE.Object3D();
  top.position.set(0, 1.5, 0.1);
  g.add(top);
  return { group: g, parts: { top }, focus: [0, 0.7, 0.3], radius: 1.2 };
};

/** A shallow pool in a kerb. opts: r, liquid, cloudy */
B.pond = (kit, { r = 1.6, liquid = 0x5d7d6c } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.TorusGeometry(r, 0.12, 6, 28), kit.concrete(), [0, 0.1, 0], { kit, rot: [Math.PI / 2, 0, 0] });
  const surface = part(add(g, new THREE.CircleGeometry(r, 28), kit.liquid(liquid), [0, 0.08, 0], { kit, rot: [-Math.PI / 2, 0, 0] }));
  const centre = new THREE.Object3D();
  centre.position.set(0, 0.1, 0);
  g.add(centre);
  return { group: g, parts: { surface, centre, r }, focus: [0, 0.1, 0], radius: r + 0.2 };
};

/** A pylon with two different metal plates bolted together, one corroding. */
B.pylon = (kit, { corroded = true } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.3, 3.6, 0.3), kit.darkSteel(), [0, 1.8, 0], { kit });
  add(g, new THREE.BoxGeometry(1.6, 0.12, 0.12), kit.darkSteel(), [0, 3.4, 0], { kit });
  add(g, new THREE.BoxGeometry(0.42, 0.7, 0.06), kit.copper(), [0, 1.3, 0.18], { kit });
  add(g, new THREE.BoxGeometry(0.42, 0.7, 0.06), corroded ? kit.verdigris() : kit.zinc(), [0, 1.3, 0.24], { kit });
  for (const [x, y] of [[-0.14, 1.55], [0.14, 1.55], [-0.14, 1.05], [0.14, 1.05]]) add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), kit.steel(), [x, y, 0.25], { kit, rot: [Math.PI / 2, 0, 0] });
  for (const x of [-0.75, 0.75]) add(g, new THREE.CylinderGeometry(0.05, 0.08, 0.25, 8), kit.paint(0x7c6a4c), [x, 3.25, 0], { kit });
  const joint = new THREE.Object3D();
  joint.position.set(0, 1.3, 0.3);
  g.add(joint);
  return { group: g, parts: { joint }, focus: [0, 1.4, 0.2], radius: 0.6 };
};

/** A pressure gauge on a post, needle and all. */
B.gauge = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.08, 1.3, 0.08), kit.darkSteel(), [0, 0.65, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 20), kit.darkSteel(), [0, 1.45, 0.02], { kit, rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.CircleGeometry(0.2, 20), kit.salt(), [0, 1.45, 0.065], { kit, shadow: false });
  add(g, new THREE.BoxGeometry(0.07, 0.03, 0.005), kit.paint(0x8c2a1e), [0.12, 1.42, 0.068], { kit, shadow: false, rot: [0, 0, -0.6] });
  const needle = new THREE.Group();
  needle.position.set(0, 1.45, 0.075);
  const n = part(add(needle, new THREE.BoxGeometry(0.012, 0.17, 0.006), kit.rubber(), [0, 0.07, 0], { kit }));
  void n;
  needle.userData.noMerge = true;
  g.add(needle);
  return { group: g, parts: { needle }, focus: [0, 1.4, 0.05], radius: 0.3 };
};

/** A bank of battery cells with an indicator lamp. */
B.cells = (kit, { n = 4 } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(n * 0.5 + 0.2, 0.12, 0.7), kit.wood(), [0, 0.06, 0], { kit });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.5;
    add(g, new THREE.BoxGeometry(0.42, 0.6, 0.55), kit.paint(0x2c3a33), [x, 0.42, 0], { kit });
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), kit.copper(), [x - 0.1, 0.76, 0], { kit });
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), kit.zinc(), [x + 0.1, 0.76, 0], { kit });
  }
  const lamp = part(add(g, new THREE.SphereGeometry(0.05, 10, 8), kit.lit(0x6fd06a), [n * 0.25 + 0.05, 0.85, 0.2], { kit }));
  add(g, new THREE.BoxGeometry(0.05, 0.75, 0.05), kit.darkSteel(), [n * 0.25 + 0.05, 0.42, 0.2], { kit });
  return { group: g, parts: { lamp }, focus: [0, 0.6, 0.1], radius: n * 0.25 + 0.4 };
};

/** A vent stack with a cowl. */
B.vent = (kit, { hot = false } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.42, 0.5, 0.3, 14), kit.concrete(), [0, 0.15, 0], { kit });
  const stack = add(g, new THREE.CylinderGeometry(0.26, 0.3, 2.2, 14), kit.darkSteel(), [0, 1.4, 0], { kit });
  void stack;
  add(g, new THREE.ConeGeometry(0.42, 0.3, 14, 1, true), kit.darkSteel(), [0, 2.75, 0], { kit });
  const parts = {};
  if (hot) parts.skin = part(add(g, new THREE.CylinderGeometry(0.31, 0.31, 0.9, 14, 1, true), kit.hot(), [0, 1.9, 0], { kit }));
  parts.mouth = new THREE.Object3D();
  parts.mouth.position.set(0, 2.55, 0);
  g.add(parts.mouth);
  return { group: g, parts, focus: [0, 2.0, 0], radius: 0.6 };
};

/** A heap of blast rubble, and a block sliced glass-smooth. */
B.rubble = (kit, { cut = false } = {}) => {
  const g = new THREE.Group();
  const rocks = [[0, 0.35, 0, 0.55], [0.7, 0.25, 0.3, 0.4], [-0.6, 0.3, 0.2, 0.45], [0.2, 0.2, 0.8, 0.3], [-0.3, 0.75, -0.1, 0.35], [0.5, 0.2, -0.5, 0.35]];
  for (const [x, y, z, r] of rocks) add(g, kit.boulder(r), kit.rock(), [x, y, z], { kit, rot: [x * 3, z * 2, y] });
  if (cut) {
    add(g, new THREE.BoxGeometry(1.2, 1.1, 0.9), kit.rock(), [-1.3, 0.55, -0.4], { kit });
    add(g, new THREE.BoxGeometry(1.21, 1.11, 0.02), kit.basaltCut(), [-1.3, 0.55, 0.06], { kit });
  }
  const crack = new THREE.Object3D();
  crack.position.set(0.15, 0.5, 0.35);
  g.add(crack);
  return { group: g, parts: { crack }, focus: [cut ? -0.6 : 0, 0.5, 0], radius: cut ? 2.0 : 1.2 };
};

/** A sealed glass tube on a stand; its gas glows when lit. */
B.tube = (kit, { color = 0xc8b6ff } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.9, 0.9, 0.5), kit.wood(), [0, 0.45, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10), kit.glass(), [0, 1.1, 0], { kit, shadow: false, rot: [0, 0, Math.PI / 2] });
  const gas = part(add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.64, 10), kit.lit(color), [0, 1.1, 0], { kit, rot: [0, 0, Math.PI / 2] }));
  for (const x of [-0.38, 0.38]) add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), kit.darkSteel(), [x, 1.1, 0], { kit, rot: [0, 0, Math.PI / 2] });
  return { group: g, parts: { gas }, focus: [0, 1.05, 0], radius: 0.6 };
};

/** A heap of powder or ore on a tray. opts: color, specks (a second colour scattered in) */
B.heap = (kit, { color = 0xe9e4da, specks = null, r = 0.8, h = 0.6 } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(r + 0.25, r + 0.25, 0.06, 20), kit.darkSteel(), [0, 0.03, 0], { kit });
  add(g, new THREE.ConeGeometry(r, h, 20), kit.paint(color), [0, 0.06 + h / 2, 0], { kit });
  if (specks) {
    const s = new THREE.IcosahedronGeometry(0.035, 0);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399, k = (i % 9) / 9;
      const rr = r * (0.2 + 0.75 * k);
      add(g, s.clone(), kit.paint(specks), [Math.cos(a) * rr, 0.06 + h * (1 - rr / r) + 0.01, Math.sin(a) * rr], { kit, shadow: false });
    }
  }
  return { group: g, parts: {}, focus: [0, 0.4, 0], radius: r + 0.3 };
};

/** A solar plate on a frame, tilted to the sky. opts: lamp (colour of a work lamp aimed at it) */
B.plate = (kit, { lamp = null } = {}) => {
  const g = new THREE.Group();
  for (const x of [-0.7, 0.7]) add(g, new THREE.BoxGeometry(0.07, 1.2, 0.07), kit.darkSteel(), [x, 0.6, 0], { kit });
  const cells = part(add(g, new THREE.BoxGeometry(1.8, 0.04, 1.1), kit.lit(0x1b2f5a), [0, 1.3, 0], { kit, rot: [-0.6, 0, 0] }));
  add(g, new THREE.BoxGeometry(1.9, 0.03, 1.2), kit.darkSteel(), [0, 1.27, -0.02], { kit, rot: [-0.6, 0, 0] });
  const parts = { cells };
  if (lamp !== null) {
    add(g, new THREE.CylinderGeometry(0.04, 0.05, 1.6, 6), kit.darkSteel(), [1.3, 0.8, 0.9], { kit });
    parts.lamp = part(add(g, new THREE.CylinderGeometry(0.14, 0.1, 0.22, 12), kit.lit(lamp), [1.2, 1.65, 0.8], { kit, rot: [0.9, 0.8, 0] }));
  }
  parts.edge = new THREE.Object3D();
  parts.edge.position.set(0.6, 1.45, 0.2);
  g.add(parts.edge);
  return { group: g, parts, focus: [0, 1.2, 0], radius: lamp !== null ? 1.6 : 1.0 };
};

/** Two beacon lamps on one mast. opts: colors */
B.beacons = (kit, { colors = [0xd8352a, 0x7a4cf0] } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8), kit.darkSteel(), [0, 2.1, 0], { kit });
  add(g, new THREE.BoxGeometry(1.4, 0.08, 0.08), kit.darkSteel(), [0, 4.0, 0], { kit });
  const heads = colors.map((c, i) => part(add(g, new THREE.SphereGeometry(0.2, 14, 10), kit.lit(c), [i ? 0.6 : -0.6, 3.75, 0], { kit })));
  return { group: g, parts: { heads }, focus: [0, 3.4, 0], radius: 0.9 };
};

/** A block of canal ice the height of a wall. */
B.icewall = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(3.2, 1.8, 1.2), kit.ice(), [0, 0.9, 0], { kit, shadow: false });
  add(g, new THREE.BoxGeometry(3.22, 0.05, 1.22), kit.frost(), [0, 1.8, 0], { kit, shadow: false });
  add(g, new THREE.BoxGeometry(0.8, 0.5, 0.5), kit.ice(), [1.9, 0.25, 0.3], { kit, shadow: false, rot: [0, 0.4, 0.2] });
  const top = new THREE.Object3D();
  top.position.set(0, 1.85, 0);
  g.add(top);
  return { group: g, parts: { top }, focus: [0, 1.0, 0.6], radius: 1.9 };
};

/** A salt bin with its doors torn open. */
B.bin = (kit, { specks = null } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(2.0, 1.3, 1.4), kit.wood(), [0, 0.65, -0.1], { kit });
  add(g, new THREE.BoxGeometry(1.7, 0.5, 0.02), kit.salt(), [0, 1.0, 0.61], { kit, shadow: false });
  add(g, new THREE.BoxGeometry(0.9, 1.0, 0.05), kit.wood(), [-1.25, 0.6, 0.85], { kit, rot: [0, -1.2, 0] });
  add(g, new THREE.BoxGeometry(0.9, 1.0, 0.05), kit.wood(), [1.3, 0.55, 0.75], { kit, rot: [0, 1.4, 0.06] });
  add(g, new THREE.CylinderGeometry(1.2, 1.5, 0.12, 20), kit.salt(), [0, 0.06, 1.1], { kit, shadow: false });
  if (specks) {
    const s = new THREE.IcosahedronGeometry(0.04, 0);
    for (let i = 0; i < 30; i++) {
      const a = i * 2.399, r = 0.2 + 1.1 * ((i % 7) / 7);
      add(g, s.clone(), kit.paint(specks), [Math.cos(a) * r, 0.13, 1.1 + Math.sin(a) * r * 0.8], { kit, shadow: false });
    }
  }
  const centre = new THREE.Object3D();
  centre.position.set(0, 0.25, 1.0);
  g.add(centre);
  return { group: g, parts: { centre, r: 0.7 }, focus: [0, 0.5, 0.6], radius: 1.7 };
};

/** A gas cylinder on a cradle. opts: hot (a skin that glows and shimmers) */
B.cylinder = (kit, { hot = false, color = 0x3d4a5a } = {}) => {
  const g = new THREE.Group();
  for (const x of [-0.7, 0.7]) add(g, new THREE.BoxGeometry(0.12, 0.45, 0.7), kit.darkSteel(), [x, 0.22, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.38, 0.38, 2.0, 16), kit.paint(color), [0, 0.68, 0], { kit, rot: [0, 0, Math.PI / 2] });
  add(g, new THREE.SphereGeometry(0.38, 16, 8), kit.paint(color), [1.0, 0.68, 0], { kit });
  add(g, new THREE.SphereGeometry(0.38, 16, 8), kit.paint(color), [-1.0, 0.68, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.07, 0.07, 0.25, 8), kit.steel(), [1.42, 0.68, 0], { kit, rot: [0, 0, Math.PI / 2] });
  const parts = {};
  if (hot) parts.skin = part(add(g, new THREE.CylinderGeometry(0.385, 0.385, 1.6, 16, 1, true), kit.hot(), [0, 0.68, 0], { kit, rot: [0, 0, Math.PI / 2] }));
  parts.top = new THREE.Object3D();
  parts.top.position.set(0, 1.1, 0);
  g.add(parts.top);
  return { group: g, parts, focus: [0, 0.7, 0], radius: 1.5 };
};

/** An electromagnet on a jib with a drum hanging from it. */
B.magnet = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.4, 4.2, 0.4), kit.paint(0x8a6a2a), [-1.4, 2.1, 0], { kit });
  add(g, new THREE.BoxGeometry(2.4, 0.3, 0.3), kit.paint(0x8a6a2a), [-0.3, 4.1, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), kit.darkSteel(), [0.6, 3.4, 0], { kit });
  const disc = part(add(g, new THREE.CylinderGeometry(0.5, 0.5, 0.25, 18), kit.lit(0x2a2a2a), [0.6, 2.7, 0], { kit }));
  drum(kit, g, [0.6, 1.7, 0], 0x5b6a7a, { band: 0xc9a23a });
  return { group: g, parts: { disc }, focus: [0.4, 2.2, 0], radius: 1.7 };
};

/** Iron bars stacked by an ore pile. */
B.ingots = (kit, { rows = 4 } = {}) => {
  const g = new THREE.Group();
  const bar = new THREE.BoxGeometry(0.6, 0.12, 0.18);
  for (let r = 0; r < rows; r++) for (let i = 0; i < 5; i++) {
    const turn = r % 2 ? Math.PI / 2 : 0;
    const x = r % 2 ? 0 : (i - 2) * 0.2, z = r % 2 ? (i - 2) * 0.2 : 0;
    add(g, bar.clone(), kit.steel(), [x - 0.6, 0.06 + r * 0.12, z], { kit, rot: [0, turn, 0] });
  }
  add(g, new THREE.ConeGeometry(0.6, 0.5, 14), kit.rust(), [0.6, 0.25, 0], { kit });
  const top = new THREE.Object3D();
  top.position.set(-0.2, 0.6, 0);
  g.add(top);
  return { group: g, parts: { top }, focus: [0, 0.4, 0], radius: 1.2 };
};

/** A beam pump nodding on a pond's edge. */
B.pump = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.6, 0.2, 0.8), kit.concrete(), [0, 0.1, 0], { kit });
  add(g, new THREE.BoxGeometry(0.14, 1.5, 0.14), kit.darkSteel(), [0, 0.95, 0], { kit });
  const beam = new THREE.Group();
  beam.position.set(0, 1.7, 0);
  beam.userData.noMerge = true;
  part(add(beam, new THREE.BoxGeometry(2.0, 0.14, 0.14), kit.paint(0x8c5a2a), [0, 0, 0], { kit }));
  part(add(beam, new THREE.BoxGeometry(0.3, 0.4, 0.2), kit.darkSteel(), [0.95, -0.15, 0], { kit }));
  g.add(beam);
  add(g, new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), kit.steel(), [0.95, 0.6, 0], { kit });
  return { group: g, parts: { beam }, focus: [0, 1.2, 0], radius: 1.2 };
};

/** A cable clamped onto a line with a crude tap box. */
B.clamp = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(0.14, 2.6, 0.14), kit.wood(), [0, 1.3, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6), kit.rubber(), [0, 2.4, 0], { kit, rot: [0, 0, Math.PI / 2] });
  add(g, new THREE.BoxGeometry(0.22, 0.14, 0.14), kit.copper(), [0.25, 2.4, 0], { kit });
  add(g, new THREE.BoxGeometry(0.5, 0.6, 0.3), kit.paint(0x3a3f36), [0.6, 0.3, 0.3], { kit });
  add(g, new THREE.CylinderGeometry(0.02, 0.02, 2.2, 5), kit.rubber(), [0.42, 1.3, 0.15], { kit, rot: [0.1, 0, 0.12] });
  const jaw = new THREE.Object3D();
  jaw.position.set(0.25, 2.4, 0.08);
  g.add(jaw);
  return { group: g, parts: { jaw }, focus: [0.3, 1.6, 0], radius: 0.8 };
};

/** A skiff frozen into a slab of ice. */
B.iceboat = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(3.6, 0.5, 2.0), kit.ice(), [0, 0.25, 0], { kit, shadow: false });
  add(g, new THREE.BoxGeometry(2.6, 0.5, 0.9), kit.wood(), [0, 0.5, 0], { kit, rot: [0, 0, 0.08] });
  add(g, new THREE.ConeGeometry(0.45, 0.8, 4), kit.wood(), [1.6, 0.52, 0], { kit, rot: [0, Math.PI / 4, -Math.PI / 2] });
  add(g, new THREE.BoxGeometry(3.6, 0.04, 2.0), kit.frost(), [0, 0.51, 0], { kit, shadow: false });
  const top = new THREE.Object3D();
  top.position.set(0, 0.65, 0);
  g.add(top);
  return { group: g, parts: { top }, focus: [0, 0.5, 0], radius: 2.0 };
};

/** A radiation counter on a tripod, its needle twitching. */
B.monitor = (kit) => {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3);
    add(g, new THREE.CylinderGeometry(0.02, 0.02, 1.1, 5), kit.darkSteel(), [Math.cos(a) * 0.25, 0.52, Math.sin(a) * 0.25], { kit, rot: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25] });
  }
  // A cast case with a flange where its halves meet, a carrying handle, a rimmed dial, a knob, and the tube it listens with on its lead.
  add(g, new RoundedBoxGeometry(0.4, 0.28, 0.2, 3, 0.03), kit.paint(0xb89a3a), [0, 1.15, 0], { kit });
  add(g, new RoundedBoxGeometry(0.42, 0.3, 0.018, 2, 0.008), kit.steel(), [0, 1.15, -0.02], { kit });
  add(g, new THREE.CylinderGeometry(0.055, 0.075, 0.05, 16), kit.darkSteel(), [0, 1.0, 0], { kit });
  for (const s of [-1, 1]) {
    add(g, new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), kit.steel(), [s * 0.11, 1.315, 0], { kit });
    for (const q of [-1, 1]) add(g, new THREE.CylinderGeometry(0.009, 0.009, 0.008, 6), kit.steel(), [s * 0.17, 1.15 + q * 0.11, 0.102], { kit, rot: [Math.PI / 2, 0, 0], shadow: false });
  }
  add(g, new THREE.CapsuleGeometry(0.016, 0.2, 4, 10), kit.rubber(), [0, 1.355, 0], { kit, rot: [0, 0, Math.PI / 2] });
  add(g, new THREE.TorusGeometry(0.102, 0.009, 8, 32), kit.darkSteel(), [0, 1.17, 0.102], { kit });
  add(g, new THREE.CircleGeometry(0.1, 32), kit.salt(), [0, 1.17, 0.101], { kit, shadow: false });
  for (let i = 0; i <= 10; i++) { const a = -1.05 + i * 0.21, r = i % 5 ? 0.084 : 0.08; add(g, new THREE.BoxGeometry(0.0025, i % 5 ? 0.01 : 0.018, 0.001), kit.rubber(), [Math.sin(a) * r, 1.12 + Math.cos(a) * r, 0.102], { kit, rot: [0, 0, -a], shadow: false }); }
  add(g, new THREE.CylinderGeometry(0.018, 0.022, 0.025, 14), kit.rubber(), [-0.15, 1.05, 0.11], { kit, rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.CylinderGeometry(0.024, 0.024, 0.2, 14), kit.steel(), [0.235, 1.12, 0.03], { kit });
  add(g, new THREE.CylinderGeometry(0.027, 0.027, 0.03, 14), kit.rubber(), [0.235, 1.235, 0.03], { kit });
  add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.235, 1.25, 0.03], [0.25, 1.32, 0.02], [0.2, 1.36, 0], [0.15, 1.29, 0]].map(p => new THREE.Vector3(...p))), 16, 0.006, 6), kit.rubber(), [0, 0, 0], { kit });
  const needle = new THREE.Group();
  needle.position.set(0, 1.12, 0.105);
  needle.userData.noMerge = true;
  part(add(needle, new THREE.BoxGeometry(0.008, 0.09, 0.004), kit.rubber(), [0, 0.04, 0], { kit }));
  g.add(needle);
  const lamp = part(add(g, new THREE.SphereGeometry(0.025, 8, 6), kit.lit(0xd04a2a), [0.15, 1.25, 0.1], { kit }));
  return { group: g, parts: { needle, lamp }, focus: [0, 1.1, 0], radius: 0.4 };
};

/** A rack of sample jars. opts: colors */
B.jars = (kit, { colors = [0x5d8db0, 0x6aa07c, 0xc8c2a0] } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.3, 0.9, 0.5), kit.wood(), [0, 0.45, 0], { kit });
  colors.forEach((c, i) => {
    const x = (i - (colors.length - 1) / 2) * 0.36;
    add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.3, 12), kit.glass(), [x, 1.05, 0], { kit, shadow: false });
    add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.22, 12), kit.liquid(c), [x, 1.01, 0], { kit });
  });
  const top = new THREE.Object3D();
  top.position.set(0, 1.22, 0);
  g.add(top);
  return { group: g, parts: { top }, focus: [0, 1.0, 0], radius: 0.8 };
};

/** A slab of tar-black swamp oil seeping from a cut pipe. */
B.tar = (kit) => {
  const p = B.pond(kit, { r: 1.3, liquid: 0x141210 });
  const g = p.group;
  add(g, new THREE.CylinderGeometry(0.14, 0.14, 1.8, 10), kit.rust(), [-1.6, 0.25, 0], { kit, rot: [0, 0, Math.PI / 2 - 0.2] });
  return { ...p, focus: [0, 0.2, 0], radius: 2.4 };
};

/** A shattered, burst pressure tank: split steel shell, bent outward flaps, scattered shards, bent gauge. */
B.burstTank = (kit, { color = 0x4b5663, frost = false, hot = false } = {}) => {
  const g = new THREE.Group();
  const shellMat = frost ? kit.frost() : kit.paint(color);
  // Concrete plinth + bent cradle brackets
  for (const x of [-0.65, 0.65]) add(g, new THREE.BoxGeometry(0.16, 0.36, 0.72), kit.darkSteel(), [x, 0.18, 0], { kit });
  // Intact back half & closed left endcap
  add(g, new THREE.CylinderGeometry(0.46, 0.46, 1.9, 16, 1, true, Math.PI * 0.25, Math.PI * 1.45), shellMat, [-0.05, 0.76, 0], { kit, rot: [0, 0, Math.PI / 2] });
  add(g, new THREE.SphereGeometry(0.46, 14, 8), shellMat, [-1.0, 0.76, 0], { kit });
  // Torn right rim ring
  add(g, new THREE.TorusGeometry(0.46, 0.03, 5, 16), kit.darkSteel(), [0.9, 0.76, 0], { kit, rot: [0, Math.PI / 2, 0] });
  // Outward-peeled torn metal flaps framing the breach
  add(g, new THREE.BoxGeometry(0.75, 0.05, 0.42), shellMat, [0.25, 1.18, 0.38], { kit, rot: [0.65, 0.25, -0.35] });
  add(g, new THREE.BoxGeometry(0.68, 0.05, 0.38), shellMat, [0.4, 0.42, 0.42], { kit, rot: [-0.85, -0.15, 0.22] });
  add(g, new THREE.BoxGeometry(0.55, 0.05, 0.34), shellMat, [-0.28, 1.16, 0.4], { kit, rot: [0.75, -0.3, 0.28] });
  // Scattered metal & glass shards on the ground
  const shards = [[0.35, 0.04, 0.92, 0.38, 0.03, 0.2], [-0.45, 0.03, 0.98, 0.28, 0.03, 0.16], [0.95, 0.03, 0.68, 0.26, 0.03, 0.24], [1.22, 0.03, -0.18, 0.3, 0.03, 0.18], [-0.85, 0.03, 0.65, 0.22, 0.03, 0.18]];
  for (const [x, y, z, sx, sy, sz] of shards) add(g, new THREE.BoxGeometry(sx, sy, sz), kit.steel(), [x, y, z], { kit, rot: [0.1, x * 2.1, z * 0.4] });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    add(g, new THREE.BoxGeometry(0.12, 0.02, 0.09), kit.glass(), [Math.cos(a) * 0.9, 0.02, 0.55 + Math.sin(a) * 0.45], { kit, shadow: false, rot: [0.1, a, 0.2] });
  }
  // Bent gauge post pinned to red
  add(g, new THREE.BoxGeometry(0.06, 0.95, 0.06), kit.darkSteel(), [-0.95, 0.48, 0.55], { kit, rot: [0.22, 0, -0.25] });
  add(g, new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14), kit.darkSteel(), [-1.06, 0.95, 0.65], { kit, rot: [Math.PI / 2, 0, -0.25] });
  add(g, new THREE.CircleGeometry(0.11, 14), kit.salt(), [-1.06, 0.95, 0.685], { kit, shadow: false });
  const needle = new THREE.Group();
  needle.position.set(-1.06, 0.95, 0.695);
  needle.userData.noMerge = true;
  part(add(needle, new THREE.BoxGeometry(0.01, 0.09, 0.005), kit.paint(0xaa2618), [0, 0.038, 0], { kit }));
  g.add(needle);
  const parts = { needle };
  if (hot) parts.skin = part(add(g, new THREE.CylinderGeometry(0.38, 0.38, 1.3, 14), kit.hot(), [0.05, 0.76, -0.02], { kit, rot: [0, 0, Math.PI / 2] }));
  parts.breach = new THREE.Object3D();
  parts.breach.position.set(0.25, 0.8, 0.32);
  g.add(parts.breach);
  return { group: g, parts, focus: [0.05, 0.78, 0.2], radius: 1.55 };
};

/** Optical prism/lamp rig showing colored light beams or electron-wave target patterns. */
B.prism = (kit, { colorA = 0x5aa8ff, colorB = 0xd98040, screen = true } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.5, 0.12, 0.7), kit.darkSteel(), [0, 0.06, 0], { kit });
  add(g, new THREE.BoxGeometry(0.16, 0.95, 0.16), kit.darkSteel(), [0, 0.55, 0], { kit });
  // Triangular glass prism
  add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.45, 3), kit.glass(), [0, 1.18, 0], { kit, shadow: false, rot: [0, Math.PI / 6, 0] });
  // Lamp housing on left
  add(g, new THREE.CylinderGeometry(0.14, 0.12, 0.28, 12), kit.darkSteel(), [-0.62, 1.15, 0], { kit, rot: [0, 0, Math.PI / 2] });
  const beamA = part(add(g, new THREE.BoxGeometry(0.48, 0.04, 0.04), kit.lit(colorA), [-0.28, 1.15, 0], { kit }));
  const beamB = part(add(g, new THREE.BoxGeometry(0.55, 0.04, 0.04), kit.lit(colorB), [0.35, 1.12, 0.08], { kit, rot: [0, -0.25, -0.18] }));
  const parts = { beams: [beamA, beamB] };
  if (screen) {
    add(g, new THREE.BoxGeometry(0.08, 0.7, 0.6), kit.darkSteel(), [0.7, 1.08, 0.08], { kit });
    parts.screen = part(add(g, new THREE.BoxGeometry(0.02, 0.56, 0.48), kit.lit(colorA), [0.65, 1.08, 0.08], { kit }));
  }
  parts.top = new THREE.Object3D();
  parts.top.position.set(0, 1.38, 0);
  g.add(parts.top);
  return { group: g, parts, focus: [0, 1.05, 0], radius: 0.95 };
};

/** Fractured rock & translucent crystal pillars, with glowing crack or clinging spark point. */
B.crystal = (kit, { color = 0x7eb6c9, hot = false, cracked = true } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.85, 0.95, 0.35, 10), kit.rock(), [0, 0.175, 0], { kit });
  const shards = [[-0.22, 0.75, 0, 0.16, 0.95, 0.2], [0.22, 0.62, 0.18, 0.13, 0.75, -0.25], [0.05, 0.55, -0.24, 0.14, 0.62, 0.15]];
  for (const [x, y, z, r, h, tilt] of shards) {
    add(g, new THREE.CylinderGeometry(r * 0.25, r, h, 6), kit.liquid(color), [x, y, z], { kit, rot: [tilt, x * 2, -tilt * 0.5] });
  }
  if (cracked) add(g, new THREE.BoxGeometry(0.9, 0.06, 0.1), kit.basaltCut(), [0, 0.36, 0.35], { kit, rot: [0, 0.3, 0] });
  const parts = {};
  if (hot) parts.skin = part(add(g, new THREE.BoxGeometry(0.75, 0.08, 0.14), kit.hot(), [0, 0.37, 0.22], { kit, rot: [0, 0.3, 0] }));
  parts.crack = new THREE.Object3D();
  parts.crack.position.set(0, 0.75, 0.12);
  g.add(parts.crack);
  return { group: g, parts, focus: [0, 0.65, 0], radius: 1.0 };
};

/** Open steel/glass vat (or twin comparison vessels) showing liquid columns, bubbles, vapor, or sediment. */
B.boilVat = (kit, { liquid = 0x5c94b8, liquidB = 0xb87a46, twin = false, sediment = false, level = 0.68, levelB = 0.42 } = {}) => {
  const g = new THREE.Group();
  const makeOne = (x, col, lvl) => {
    add(g, new THREE.BoxGeometry(0.9, 0.12, 0.9), kit.darkSteel(), [x, 0.06, 0], { kit });
    add(g, new THREE.CylinderGeometry(0.38, 0.38, 1.0, 18), kit.glass(), [x, 0.62, 0], { kit, shadow: false });
    add(g, new THREE.TorusGeometry(0.38, 0.03, 5, 18), kit.steel(), [x, 1.12, 0], { kit, rot: [Math.PI / 2, 0, 0] });
    const h = 0.88 * lvl;
    part(add(g, new THREE.CylinderGeometry(0.35, 0.35, h, 18), kit.liquid(col), [x, 0.14 + h / 2, 0], { kit }));
    if (sediment) add(g, new THREE.CylinderGeometry(0.34, 0.35, 0.1, 16), kit.salt(), [x, 0.17, 0], { kit });
  };
  if (twin) {
    makeOne(-0.55, liquid, level);
    makeOne(0.55, liquidB, levelB);
  } else {
    makeOne(0, liquid, level);
  }
  const top = new THREE.Object3D();
  top.position.set(twin ? -0.55 : 0, 1.14, 0);
  g.add(top);
  return { group: g, parts: { top, centre: top, r: 0.32 }, focus: [0, 0.72, 0], radius: twin ? 1.15 : 0.65 };
};

/** Acid-eaten trough/tank with pitted green-stained sides, foaming puddle below, and dripping spout. */
B.corrodedVat = (kit, { liquid = 0x7d9a3a, level = 0.62 } = {}) => {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) add(g, new THREE.BoxGeometry(0.08, 0.45, 0.08), kit.darkSteel(), [x, 0.225, z], { kit });
  add(g, new THREE.BoxGeometry(1.15, 0.95, 0.95), kit.steel(), [0, 0.92, 0], { kit });
  // Green acid-stained patches eating down the front wall
  add(g, new THREE.BoxGeometry(0.75, 0.45, 0.02), kit.verdigris(), [0.08, 0.78, 0.48], { kit, shadow: false });
  add(g, new THREE.BoxGeometry(0.45, 0.28, 0.02), kit.rust(), [-0.28, 0.98, 0.48], { kit, shadow: false });
  // Open liquid top + leaking spout
  const surface = part(add(g, new THREE.BoxGeometry(1.02, 0.04, 0.82), kit.liquid(liquid), [0, 0.55 + level * 0.8, 0], { kit }));
  add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.26, 8), kit.verdigris(), [0.22, 0.62, 0.56], { kit, rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.CircleGeometry(0.55, 16), kit.liquid(liquid), [0.22, 0.02, 0.72], { kit, rot: [-Math.PI / 2, 0, 0], shadow: false });
  const spout = new THREE.Object3D();
  spout.position.set(0.22, 0.6, 0.68);
  g.add(spout);
  const centre = new THREE.Object3D();
  centre.position.set(0.22, 0.05, 0.72);
  g.add(centre);
  return { group: g, parts: { surface, spout, centre, r: 0.42 }, focus: [0.05, 0.78, 0.25], radius: 0.95 };
};

/** Contrasting bolted metal plates on a frame (shiny vs heavily corroded) with sparking lead and indicator lamp. */
B.metalRack = (kit, { plated = false } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.6, 0.12, 0.65), kit.wood(), [0, 0.06, 0], { kit });
  for (const x of [-0.68, 0.68]) add(g, new THREE.BoxGeometry(0.08, 1.35, 0.08), kit.darkSteel(), [x, 0.74, 0], { kit });
  add(g, new THREE.BoxGeometry(1.48, 0.08, 0.08), kit.darkSteel(), [0, 1.38, 0], { kit });
  add(g, new THREE.BoxGeometry(0.45, 0.85, 0.06), kit.copper(), [-0.32, 0.8, 0.06], { kit });
  add(g, new THREE.BoxGeometry(0.45, 0.85, 0.06), plated ? kit.zinc() : kit.verdigris(), [0.32, 0.8, 0.06], { kit });
  // Crossbar + indicator lamp
  add(g, new THREE.BoxGeometry(0.7, 0.04, 0.04), kit.rubber(), [0, 1.16, 0.12], { kit });
  const lamp = part(add(g, new THREE.SphereGeometry(0.06, 10, 8), kit.lit(0xd99b38), [0, 1.5, 0], { kit }));
  const jaw = new THREE.Object3D();
  jaw.position.set(0.08, 1.12, 0.14);
  g.add(jaw);
  return { group: g, parts: { lamp, jaw }, focus: [0, 0.85, 0.1], radius: 0.95 };
};

/** Side-by-side fuel vents: one cool and quiet, one glowing blazing hot and pouring vapor/sparks. */
B.twinVent = (kit) => {
  const g = new THREE.Group();
  for (const x of [-0.62, 0.62]) {
    add(g, new THREE.CylinderGeometry(0.34, 0.4, 0.25, 14), kit.concrete(), [x, 0.125, 0], { kit });
    add(g, new THREE.CylinderGeometry(0.22, 0.26, 2.0, 14), kit.darkSteel(), [x, 1.25, 0], { kit });
    add(g, new THREE.ConeGeometry(0.34, 0.26, 14, 1, true), kit.darkSteel(), [x, 2.48, 0], { kit });
  }
  const skin = part(add(g, new THREE.CylinderGeometry(0.265, 0.265, 0.9, 14, 1, true), kit.hot(), [0.62, 1.7, 0], { kit }));
  const mouth = new THREE.Object3D();
  mouth.position.set(0.62, 2.3, 0);
  g.add(mouth);
  return { group: g, parts: { skin, mouth }, focus: [0.1, 1.5, 0], radius: 1.1 };
};

/** Row of clear/cutaway drums or carboys holding vivid different colored solutions with scorched tags. */
B.colorDrums = (kit, { colors = [0x2255aa, 0x2e8b57, 0xc97b28] } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(colors.length * 0.68 + 0.3, 0.12, 0.72), kit.darkSteel(), [0, 0.06, 0], { kit });
  const glows = [];
  colors.forEach((c, i) => {
    const x = (i - (colors.length - 1) / 2) * 0.68;
    add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.85, 16), kit.glass(), [x, 0.55, 0], { kit, shadow: false });
    add(g, new THREE.CylinderGeometry(0.25, 0.25, 0.06, 16), kit.darkSteel(), [x, 0.98, 0], { kit });
    glows.push(part(add(g, new THREE.CylinderGeometry(0.21, 0.21, 0.68, 16), kit.lit(c), [x, 0.48, 0], { kit })));
    // Scorched/peeled label band
    add(g, new THREE.BoxGeometry(0.26, 0.14, 0.02), kit.paint(0x2a241f), [x, 0.62, 0.245], { kit, shadow: false, rot: [0, 0, (i - 1) * 0.15] });
  });
  return { group: g, parts: { glows }, focus: [0, 0.58, 0.1], radius: colors.length * 0.34 + 0.3 };
};

/** Heavy steel-and-lead cask with a peeled outer panel revealing lead plating and glowing warm inner seams. */
B.shieldCask = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.68, 0.72, 0.16, 16), kit.concrete(), [0, 0.08, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.56, 0.56, 1.35, 18), kit.paint(0x3a403a), [0, 0.84, 0], { kit });
  // Peeled outer hatch showing dull heavy lead plating underneath
  add(g, new THREE.BoxGeometry(0.52, 0.68, 0.08), kit.zinc(), [0, 0.88, 0.55], { kit });
  add(g, new THREE.BoxGeometry(0.5, 0.68, 0.04), kit.paint(0x3a403a), [0.46, 0.82, 0.56], { kit, rot: [0, 0.85, 0] });
  // Warm glowing inner seams
  const skin = part(add(g, new THREE.CylinderGeometry(0.57, 0.57, 0.14, 18, 1, true), kit.hot(), [0, 1.24, 0], { kit }));
  // Melting frost ring on the concrete base
  add(g, new THREE.TorusGeometry(0.8, 0.08, 6, 20), kit.frost(), [0, 0.06, 0], { kit, rot: [Math.PI / 2, 0, 0], shadow: false });
  const top = new THREE.Object3D();
  top.position.set(0, 1.54, 0);
  g.add(top);
  return { group: g, parts: { skin, top }, focus: [0, 0.86, 0.2], radius: 1.05 };
};

/** Twin glass-walled steel troughs for side-by-side acid runoff, corrosion, and color-changing indicator strips. */
B.acidTrough = (kit, { liquidA = 0x78a142, liquidB = 0x5c8478, stripColor = 0xd6c88a, corroded = true } = {}) => {
  const g = new THREE.Group();
  const makeTrough = (x, col, lvl, eat) => {
    add(g, new THREE.BoxGeometry(0.68, 0.34, 0.68), kit.darkSteel(), [x, 0.17, 0], { kit });
    add(g, new THREE.BoxGeometry(0.66, 0.56, 0.64), kit.glass(), [x, 0.62, 0], { kit, shadow: false });
    const liq = part(add(g, new THREE.BoxGeometry(0.6, lvl * 0.48, 0.58), kit.own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.88 })), [x, 0.36 + (lvl * 0.48) / 2, 0], { kit }));
    const strip = part(add(g, new THREE.BoxGeometry(0.08, 0.42, 0.02), kit.own(new THREE.MeshStandardMaterial({ color: stripColor, roughness: 0.8 })), [x + 0.12, 0.72, 0.34], { kit, shadow: false }));
    if (eat) add(g, new THREE.BoxGeometry(0.14, 0.36, 0.14), kit.verdigris(), [x - 0.16, 0.68, 0.0], { kit });
    return { liq, strip };
  };
  const a = makeTrough(-0.42, liquidA, 0.82, corroded);
  const b = makeTrough(0.42, liquidB, 0.78, false);
  const centre = new THREE.Object3D();
  centre.position.set(-0.42, 0.76, 0);
  g.add(centre);
  const top = new THREE.Object3D();
  top.position.set(-0.42, 0.92, 0);
  g.add(top);
  const spout = new THREE.Object3D();
  spout.position.set(0.42, 0.78, 0.25);
  g.add(spout);
  return { group: g, parts: { liqA: a.liq, liqB: b.liq, strip: a.strip, centre, top, spout, r: 0.28 }, focus: [0, 0.68, 0.15], radius: 0.95 };
};

/** Dual pressurized gas chambers with flexing bellows diaphragm, pinhole nozzles, and live gauge needle. */
B.gasRig = (kit, { frost = false, hot = false } = {}) => {
  const g = new THREE.Group();
  const body = frost ? kit.frost() : kit.steel();
  add(g, new THREE.BoxGeometry(1.4, 0.14, 0.8), kit.darkSteel(), [0, 0.07, 0], { kit });
  // Flexing cylindrical chamber (left)
  const chamber = part(add(g, new THREE.CylinderGeometry(0.32, 0.32, 1.0, 18), body, [-0.34, 0.64, 0], { kit }));
  chamber.userData.noMerge = true;
  add(g, new THREE.TorusGeometry(0.33, 0.035, 6, 18), kit.darkSteel(), [-0.34, 0.36, 0], { kit, rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.TorusGeometry(0.33, 0.035, 6, 18), kit.darkSteel(), [-0.34, 0.92, 0], { kit, rot: [Math.PI / 2, 0, 0] });
  // Side chamber with twin pinhole nozzles (right)
  add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.95, 16), kit.paint(0x3f4e5c), [0.38, 0.62, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.04, 0.06, 0.18, 10), kit.darkSteel(), [0.38, 0.84, 0.28], { kit, rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.CylinderGeometry(0.04, 0.06, 0.18, 10), kit.darkSteel(), [-0.34, 0.84, 0.36], { kit, rot: [Math.PI / 2, 0, 0] });
  // Gauge facing player
  add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), kit.darkSteel(), [0.02, 1.28, 0.04], { kit, rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.CircleGeometry(0.13, 16), kit.salt(), [0.02, 1.28, 0.075], { kit, shadow: false });
  const needle = new THREE.Group();
  needle.position.set(0.02, 1.28, 0.082);
  needle.userData.noMerge = true;
  part(add(needle, new THREE.BoxGeometry(0.01, 0.11, 0.005), kit.paint(0x8c2a1e), [0, 0.048, 0], { kit }));
  g.add(needle);
  const parts = { chamber, needle };
  if (hot) parts.skin = part(add(g, new THREE.CylinderGeometry(0.335, 0.335, 0.42, 16, 1, true), kit.hot(), [-0.34, 0.64, 0], { kit }));
  parts.jetA = new THREE.Object3D(); parts.jetA.position.set(-0.34, 0.84, 0.44); g.add(parts.jetA);
  parts.jetB = new THREE.Object3D(); parts.jetB.position.set(0.38, 0.84, 0.36); g.add(parts.jetB);
  parts.top = new THREE.Object3D(); parts.top.position.set(0, 1.15, 0); g.add(parts.top);
  return { group: g, parts, focus: [0, 0.82, 0.25], radius: 0.95 };
};

/** Assay tray with twin glass reaction flasks capable of color shifts, precipitation, and bubbling. */
B.reactTray = (kit, { liquidA = 0x5c94b8, liquidB = 0xc9a86a, sediment = false, hot = false } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.36, 0.12, 0.72), kit.darkSteel(), [0, 0.06, 0], { kit });
  const makeFlask = (x, col) => {
    add(g, new THREE.CylinderGeometry(0.12, 0.28, 0.56, 16), kit.glass(), [x, 0.4, 0], { kit, shadow: false });
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), kit.glass(), [x, 0.8, 0], { kit, shadow: false });
    const liq = part(add(g, new THREE.CylinderGeometry(0.16, 0.25, 0.32, 16), kit.own(new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, metalness: 0, transparent: true, opacity: 0.9 })), [x, 0.28, 0], { kit }));
    if (sediment) add(g, new THREE.CylinderGeometry(0.22, 0.24, 0.07, 14), kit.salt(), [x, 0.15, 0], { kit });
    return liq;
  };
  const liqA = makeFlask(-0.34, liquidA);
  const liqB = makeFlask(0.34, liquidB);
  const parts = { liqA, liqB };
  if (hot) parts.skin = part(add(g, new THREE.CylinderGeometry(0.31, 0.31, 0.18, 16, 1, true), kit.hot(), [-0.34, 0.21, 0], { kit }));
  parts.topA = new THREE.Object3D(); parts.topA.position.set(-0.34, 0.92, 0); g.add(parts.topA);
  parts.topB = new THREE.Object3D(); parts.topB.position.set(0.34, 0.92, 0); g.add(parts.topB);
  parts.centre = new THREE.Object3D(); parts.centre.position.set(-0.34, 0.44, 0); g.add(parts.centre);
  parts.r = 0.2;
  return { group: g, parts, focus: [0, 0.56, 0.1], radius: 0.85 };
};

/** Clear electrolytic cell with copper/zinc electrodes, bubbling bath, copper plating color shift, and live lamp. */
B.electroCell = (kit, { liquid = 0x42877f } = {}) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.25, 0.12, 0.72), kit.wood(), [0, 0.06, 0], { kit });
  add(g, new THREE.BoxGeometry(1.06, 0.62, 0.58), kit.glass(), [0, 0.43, 0], { kit, shadow: false });
  const bath = part(add(g, new THREE.BoxGeometry(1.0, 0.44, 0.52), kit.own(new THREE.MeshStandardMaterial({ color: liquid, roughness: 0.15, transparent: true, opacity: 0.8 })), [0, 0.35, 0], { kit }));
  const anode = part(add(g, new THREE.BoxGeometry(0.16, 0.68, 0.08), kit.zinc(), [-0.28, 0.56, 0], { kit }));
  const cathode = part(add(g, new THREE.BoxGeometry(0.16, 0.68, 0.08), kit.own(new THREE.MeshStandardMaterial({ color: 0x9aa1a6, roughness: 0.4, metalness: 0.75 })), [0.28, 0.56, 0], { kit }));
  add(g, new THREE.BoxGeometry(0.68, 0.04, 0.04), kit.rubber(), [0, 0.94, 0], { kit });
  const lamp = part(add(g, new THREE.SphereGeometry(0.06, 10, 8), kit.lit(0xf5b742), [0, 1.06, 0], { kit }));
  const lead = new THREE.Object3D(); lead.position.set(0.28, 0.92, 0.05); g.add(lead);
  const centre = new THREE.Object3D(); centre.position.set(0, 0.58, 0); g.add(centre);
  return { group: g, parts: { bath, anode, cathode, lamp, lead, centre, r: 0.35 }, focus: [0, 0.62, 0.15], radius: 0.88 };
};

/** Magnetic separator arch over an ore tray that lifts dark filings toward its glowing coil. */
B.magSorter = (kit) => {
  const g = new THREE.Group();
  add(g, new THREE.BoxGeometry(1.4, 0.14, 0.8), kit.darkSteel(), [0, 0.07, 0], { kit });
  add(g, new THREE.CylinderGeometry(0.45, 0.55, 0.16, 16), kit.salt(), [0, 0.2, 0], { kit });
  for (const x of [-0.52, 0.52]) add(g, new THREE.BoxGeometry(0.14, 1.32, 0.14), kit.darkSteel(), [x, 0.74, 0], { kit });
  add(g, new THREE.BoxGeometry(1.18, 0.16, 0.16), kit.darkSteel(), [0, 1.4, 0], { kit });
  const coil = part(add(g, new THREE.CylinderGeometry(0.28, 0.28, 0.24, 18), kit.lit(0xab5722), [0, 1.18, 0], { kit }));
  const pole = new THREE.Object3D(); pole.position.set(0, 1.05, 0); g.add(pole);
  return { group: g, parts: { coil, pole }, focus: [0, 0.78, 0.1], radius: 0.95 };
};

/**
 * Marks on the ground along a path: boot prints, a spill of salt, a drag of tar. `points` are [x, z] in the
 * world; `ground(x, z)` is the terrain height. Returned as one group in world space.
 */
export function buildTrail(kit, points, ground, { kind = 'prints' } = {}) {
  const g = new THREE.Group();
  g.name = 'mystery-trail';
  const material = kind === 'tar' ? kit.liquid(0x141210) : kind === 'salt' ? kit.salt() : kit.paint(0x2a2622);
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    const [nx, nz] = points[Math.min(points.length - 1, i + 1)];
    const yaw = Math.atan2(nx - x, nz - z);
    const side = kind === 'prints' ? (i % 2 ? 0.13 : -0.13) : 0;
    const px = x + Math.cos(yaw) * side, pz = z - Math.sin(yaw) * side;
    const geo = kind === 'prints' ? new THREE.CircleGeometry(0.09, 8) : new THREE.CircleGeometry(kind === 'tar' ? 0.32 : 0.22, 10);
    const m = new THREE.Mesh(kit.own(geo), material);
    m.rotation.set(-Math.PI / 2, 0, yaw);
    if (kind === 'prints') m.scale.set(1, 2.4, 1);
    else m.scale.set(1, 1.6 + (i % 3) * 0.3, 1);
    m.position.set(px, ground(px, pz) + 0.015, pz);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

export const PROP_KINDS = Object.freeze(Object.keys(B));

/** Build a prop of `kind`. Throws on an unknown kind (the checks catch it first). */
export function buildProp(kit, kind, opts = {}) {
  const make = B[kind];
  if (!make) throw new Error(`no problem prop "${kind}"`);
  const p = make(kit, opts);
  p.group.name = `mystery-prop:${kind}`;
  return p;
}
