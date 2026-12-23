/**
 * chamber/view3d.js — The chamber at 3D On: ball-and-stick molecules, lone pairs, and the charge map as a skin round each molecule.
 *
 * The stage draws it (`stage.setQuestScene(view)` wants `scene`, `camera`, `update`, `dispose`). It owns no input and no camera maths: it
 * stands its camera where the shared `Eye` says. Every material is made once, so moving to a new stage compiles nothing.
 *
 * It is lit and built like a photograph of a molecular model: glossy plastic balls with worn patches, satin steel rods, a gel round them for
 * the charge map, on a dark studio sweep. The light comes from a small studio of soft boxes (`studio`), blurred once into an environment map,
 * so every highlight is the shape of a real lamp, and from one key light that casts the model's shadow on itself and on the sweep. Phones and
 * the WebGL fallback keep the studio's reflections and go without the shadow and the lacquer.
 */
import * as THREE from 'three';
import { MeshPhysicalNodeMaterial } from 'three/webgpu';
import { normalViewGeometry, positionViewDirection, uniform, float } from 'three/tsl';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { pieces } from './chem.js';
import { LONE_OUT, LOBE_R, unseen, capsulesOf } from './scene.js';
import { FOV_DEG } from './eye.js';
import { ballOf, STICK, PAIR, LOBE, LOBE_ALPHA, sticksOf, dotsOf, chargeRgb } from './look.js';

const UP = new THREE.Vector3(0, 1, 0);
const GRID = 50;
const LEVEL = 0.32;
const REACH = 3.3;
let cubes = null;
/** One workspace for every charge map: the shape is worked out here and copied into a mesh of its exact size. */
const workspace = () => { if (!cubes) { cubes = new MarchingCubes(GRID, new THREE.MeshBasicMaterial(), false, true, 60000); cubes.isolation = LEVEL; } return cubes; };

/** The room the model is photographed in, for its surfaces to reflect: near dark, a large soft box above and to the left, a tall one to the right, a strip behind. */
function studio(renderer) {
  const room = new THREE.Scene(); const made = [];
  const add = (geo, hex, k, side = THREE.DoubleSide) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side })); made.push(m); room.add(m); return m; };
  add(new THREE.SphereGeometry(40, 32, 16), '#2b292c', 0.35, THREE.BackSide);
  const box = (w, h, at, hex, k) => { const m = add(new THREE.PlaneGeometry(w, h), hex, k); m.position.set(...at); m.lookAt(0, 0, 0); };
  box(15, 10, [-9, 13, 9], '#fff3e2', 9); box(4, 17, [16, 3, 5], '#dfe6f0', 5.5); box(20, 2.4, [0, 9, -16], '#ffe7c6', 7); box(9, 5, [-16, -3, -3], '#ffdcb4', 1.4);
  const floor = add(new THREE.CircleGeometry(30, 32), '#3a3430', 0.55); floor.rotation.x = -Math.PI / 2; floor.position.y = -9;
  const pmrem = new THREE.PMREMGenerator(renderer); const out = pmrem.fromScene(room, 0.012); pmrem.dispose(); made.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); return out;
}
/** Smooth noise that repeats, as a gray texture: how worn a surface is from place to place. */
function worn(n, lo, hi, cells, seed) {
  let s = seed; const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const sum = new Float32Array(n * n); let whole = 0;
  for (let c = cells, a = 1; c <= n / 2; c *= 2, a *= 0.55) {
    const g = Array.from({ length: c * c }, next); whole += a; const e = t => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c; const v = y / n * c; const i = Math.floor(u); const j = Math.floor(v); const fu = e(u - i); const fv = e(v - j); const at = (p, q) => g[(q % c) * c + (p % c)]; sum[y * n + x] += a * ((at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv); }
  }
  const px = new Uint8Array(n * n * 4); for (let k = 0; k < n * n; k++) { const v = Math.round(255 * (lo + (hi - lo) * Math.min(1, Math.max(0, (sum[k] / whole - 0.28) / 0.44)))); px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = v; px[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(px, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** The sweep: a floor that curves up into a wall, one unit from its middle to the start of the curve. It is lit in a pool under the model and falls to near black away from it. */
function sweep() {
  const line = []; for (let k = 0; k <= 16; k++) line.push([3 - k / 4, 0]); for (let k = 1; k <= 14; k++) { const a = k / 14 * Math.PI / 2; line.push([-1 - Math.sin(a) * 1.1, 1.1 - Math.cos(a) * 1.1]); } for (let k = 1; k <= 12; k++) line.push([-2.1, 1.1 + k * 0.6]);
  const pos = []; const tone = []; const idx = []; const N = 40; let run = -3;
  line.forEach(([z, y], k) => {
    if (k) run += Math.hypot(z - line[k - 1][0], y - line[k - 1][1]);
    for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * 9; const v = 0.09 + 0.91 * Math.exp(-(x * x) / 5 - (run * run) / 3.2); pos.push(x, y, z); tone.push(v, v * 0.98, v * 0.95); if (k && i) { const b = k * (N + 1) + i; idx.push(b - N - 2, b - N - 1, b, b - N - 2, b, b - 1); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class View3D {
  constructor(eye, renderer = null) {
    this.eye = eye; this.onTick = null; this.last = null;
    const fine = this.fine = !renderer || Boolean(renderer.shadowMap?.enabled);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0b0a0c');
    this.camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.1, 400);
    // Without a renderer (a check in Node) there is nothing to blur a studio with, and the lights stand in for it.
    this.room = renderer ? studio(renderer) : null; if (this.room) { this.scene.environment = this.room.texture; this.scene.environmentIntensity = 0.9; }
    const key = this.key = new THREE.DirectionalLight('#fff1dc', this.room ? 2.4 : 2.6); key.position.set(-4, 7, 6); this.scene.add(key, key.target);
    if (this.room) { const rim = new THREE.DirectionalLight('#ffe0b8', 0.7); rim.position.set(2, 3, -7); this.scene.add(rim); } else {
      const fill = new THREE.DirectionalLight('#c9d2e0', 0.9); fill.position.set(-6, -1, 4); const rim = new THREE.DirectionalLight('#ffe0b8', 1.1); rim.position.set(0, 3, -7); this.scene.add(new THREE.HemisphereLight('#d8d4cc', '#2a2724', 1.1), fill, rim);
    }
    if (fine && renderer) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; }
    this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.scene.add(this.root);
    this.ball = new THREE.SphereGeometry(1, 48, 32); this.rod = new THREE.CylinderGeometry(1, 1, 1, 24, 1);
    this.wear = [worn(256, 0.62, 1, 4, 11), worn(256, 0.72, 1, 16, 29)]; this.wear[1].repeat.set(1, 6);
    this.mats = new Map();
    this.stick = new THREE.MeshStandardMaterial({ color: this.room ? '#b9b4ab' : STICK, roughness: 0.36, roughnessMap: this.wear[1], metalness: this.room ? 1 : 0.1 });
    this.pair = new MeshPhysicalNodeMaterial({ color: PAIR, roughness: 0.22, emissive: new THREE.Color(PAIR), emissiveIntensity: 0.14, clearcoat: fine ? 1 : 0, clearcoatRoughness: 0.08 });
    // A gel: thin to look through, denser and shinier where it curves away from the eye.
    this.fade = uniform(1); const gel = (more, thin, thick) => { const m = new MeshPhysicalNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, roughness: 0.2, clearcoat: fine ? 1 : 0, clearcoatRoughness: 0.1, ...more }); const edge = float(1).sub(normalViewGeometry.dot(positionViewDirection).abs().clamp(0, 1)); m.opacityNode = edge.pow(2.2).mul(thick - thin).add(thin).mul(this.fade); return m; };
    this.skin = gel({ vertexColors: true }, 0.22, 0.8);
    this.lobe = gel({ color: LOBE }, LOBE_ALPHA * 0.75, 0.9); this.capsule = new THREE.CapsuleGeometry(LOBE_R, 1, 12, 28);
    this.set = new THREE.Mesh(sweep(), new THREE.MeshLambertMaterial({ color: '#565356', vertexColors: true })); this.set.receiveShadow = true; this.set.frustumCulled = false; this.set.visible = Boolean(this.room); this.scene.add(this.set);
    this.balls = []; this.rods = []; this.dots = []; this.clouds = []; this.lobes = [];
    this.cloudOn = true; this.cloudK = 1; this.reach = 4;
  }

  matFor(el) {
    if (!this.mats.has(el)) {
      const base = { color: ballOf(el)[0], roughness: 0.42, roughnessMap: this.wear[0], metalness: 0 };
      this.mats.set(el, this.fine ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 0.85, clearcoatRoughness: 0.13, clearcoatRoughnessMap: this.wear[0] }) : new THREE.MeshStandardMaterial(base));
    }
    return this.mats.get(el);
  }
  /** The nth mesh of a pool, made the first time it is wanted. */
  take(pool, n, geo, mat) {
    if (!pool[n]) { const m = pool[n] = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = !mat.transparent; this.root.add(m); }
    pool[n].material = mat; pool[n].visible = true; return pool[n];
  }

  setScene(scene, { cloud = true } = {}) {
    this.molecule = scene; const flat = !scene || scene.drawing;
    for (const m of [...this.balls, ...this.rods, ...this.dots, ...this.lobes]) m.visible = false;
    for (const c of this.clouds) c.visible = false;
    this.last = null; this.set.visible = Boolean(this.room) && !flat; if (flat) return; this.reach = 0; for (let i = 0; i < scene.p.length; i += 3) this.reach = Math.max(this.reach, Math.hypot(scene.p[i], scene.p[i + 1], scene.p[i + 2]));
    this.pose(scene.graph, scene.p, scene.graph.bonds.filter(b => !unseen(scene, b.a) && !unseen(scene, b.b)), scene.lone);
    scene.graph.atoms.forEach((_, n) => { if (unseen(scene, n)) this.balls[n].visible = false; });
    const a = new THREE.Vector3(); const d = new THREE.Vector3(); let k = 0;
    for (const l of scene.lobes || []) for (const c of capsulesOf(scene.p, l)) { const m = this.take(this.lobes, k++, this.capsule, this.lobe); a.fromArray(c.from); d.fromArray(c.to).sub(a); m.renderOrder = 3; m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }
    this.hasCloud = cloud && !scene.off?.has('map'); if (this.hasCloud) this.wrap(scene);
  }

  /** The same scene with its atoms moved a little (`vibrate.js`). */
  moved(scene) { if (!scene || scene.drawing) return; this.pose(scene.graph, scene.p, scene.graph.bonds.filter(b => !unseen(scene, b.a) && !unseen(scene, b.b)), scene.lone); scene.graph.atoms.forEach((_, n) => { if (unseen(scene, n)) this.balls[n].visible = false; }); this.key.shadow.needsUpdate = true; }

  pose(graph, p, bonds, lone) {
    graph.atoms.forEach((A, n) => {
      const m = this.take(this.balls, n, this.ball, this.matFor(A.el)); m.position.set(p[n * 3], p[n * 3 + 1], p[n * 3 + 2]); m.scale.setScalar(ballOf(A.el)[1]);
    });
    let k = 0; const a = new THREE.Vector3(); const b = new THREE.Vector3(); const d = new THREE.Vector3();
    for (const bond of bonds) for (const s of sticksOf(graph, p, bond)) {
      const m = this.take(this.rods, k++, this.rod, this.stick);
      a.fromArray(s.from); b.fromArray(s.to); d.subVectors(b, a); const L = d.length();
      m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(s.r, L, s.r);
    }
    for (; k < this.rods.length; k++) this.rods[k].visible = false;
    let j = 0;
    for (const l of lone) for (const at of dotsOf(p, l, LONE_OUT)) { const m = this.take(this.dots, j++, this.ball, this.pair); m.position.fromArray(at); m.scale.setScalar(0.075); }
    for (; j < this.dots.length; j++) this.dots[j].visible = false;
  }

  /** One moment of a reaction. The charge map fades while atoms are between places and is drawn again for the product. */
  setFrame(from, frame) {
    for (const m of this.lobes) m.visible = false;
    this.pose(from.graph, frame.p, frame.bonds, []); this.key.shadow.needsUpdate = true;
    this.cloudK = Math.max(0, 1 - frame.k * 6);
  }

  /** The skin round each molecule: where its electrons are, coloured by how crowded they are at the nearest atoms. */
  wrap(scene) {
    const { graph: g, p, charges } = scene; const of = pieces(g); this.cloudK = 1;
    for (let c = 0; c < of.count; c++) {
      const atoms = g.atoms.map((A, n) => n).filter(n => of.at[n] === c);
      const lo = [0, 1, 2].map(d => Math.min(...atoms.map(n => p[n * 3 + d]))); const hi = [0, 1, 2].map(d => Math.max(...atoms.map(n => p[n * 3 + d])));
      const mid = lo.map((v, d) => (v + hi[d]) / 2); const half = Math.max(...lo.map((v, d) => (hi[d] - v) / 2)) + 2.1;
      const mc = workspace(); mc.reset(); const S = mc.size; const f = mc.field; const col = mc.palette; const step = 2 * half / S; const w = new Float32Array(S * S * S); const q = new Float32Array(S * S * S);
      for (const n of atoms) {
        const wide = g.atoms[n].el === 'H' ? 0.62 : 1.05 + ballOf(g.atoms[n].el)[1] * 0.5; const at = [0, 1, 2].map(d => p[n * 3 + d] - mid[d] + half); const [a, b] = [-1, 1].map(s => at.map(v => Math.max(0, Math.min(S - 1, Math.round((v + s * REACH) / step)))));
        for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) { const yz = (y * step - at[1]) ** 2 + (z * step - at[2]) ** 2; for (let x = a[0]; x <= b[0]; x++) { const r2 = (x * step - at[0]) ** 2 + yz; const i = (z * S + y) * S + x; f[i] += Math.exp(-r2 / wide); const near = 1 / (r2 + 0.12); w[i] += near * near; q[i] += near * near * charges[n]; } }
      }
      for (let i = 0; i < f.length; i++) if (w[i]) { const rgb = chargeRgb(q[i] / w[i]); for (let d = 0; d < 3; d++) col[i * 3 + d] = (rgb[d] / 255) ** 2.2; }
      mc.update(); let skin = this.clouds[c]; if (!skin) { skin = this.clouds[c] = new THREE.Mesh(new THREE.BufferGeometry(), this.skin); skin.frustumCulled = false; skin.renderOrder = 2; this.root.add(skin); }
      const old = skin.geometry; const geo = skin.geometry = new THREE.BufferGeometry(); for (const [name, from] of [['position', mc.positionArray], ['normal', mc.normalArray], ['color', mc.colorArray]]) geo.setAttribute(name, new THREE.BufferAttribute(from.slice(0, mc.count * 3), 3)); old.dispose();
      skin.position.set(...mid); skin.scale.setScalar(half); skin.visible = true;
    }
  }

  setCloud(on) { this.cloudOn = on; }

  update(delta) {
    this.onTick?.(delta);
    const E = this.eye; const cam = this.camera; const [cx, cy] = E.centre; const at = `${E.W}|${E.H}|${cx}|${cy}|${E.dist}|${E.yaw}|${E.pitch}`;
    if (at !== this.last) {
      this.last = at; cam.aspect = E.W / E.H; cam.far = Math.max(400, E.dist * 6); cam.position.set(0, 0, E.dist); cam.setViewOffset(E.W, E.H, E.W / 2 - cx, E.H / 2 - cy, E.W, E.H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      this.root.matrix.makeRotationX(E.pitch).multiply(new THREE.Matrix4().makeRotationY(E.yaw)); this.root.matrixWorldNeedsUpdate = true;
      // The sweep and the key light keep their distance from the model whatever its size.
      const R = this.reach + 0.9; const span = Math.max(R, E.dist * 0.34); this.set.scale.setScalar(span * 1.5); this.set.position.set(0, -R - 0.35, -span * 0.4);
      const K = this.key; const cs = K.shadow.camera; K.position.set(-4, 7, 6).multiplyScalar((R + 4) / 5); if (cs.right !== R * 1.7) { cs.right = cs.top = R * 1.7; cs.left = cs.bottom = -R * 1.7; cs.near = 0.5; cs.far = R * 9 + 20; cs.updateProjectionMatrix(); }
    }
    this.fade.value = this.cloudK;
    const show = Boolean(this.molecule && !this.molecule.drawing && this.hasCloud && this.cloudOn && this.cloudK > 0.02); const n = show ? pieces(this.molecule.graph).count : 0;
    this.clouds.forEach((c, i) => { c.visible = i < n; });
  }

  dispose() {
    this.onTick = null; this.ball.dispose(); this.rod.dispose(); this.capsule.dispose(); this.set.geometry.dispose(); this.room?.dispose(); this.key.dispose(); this.wear.forEach(t => t.dispose());
    for (const m of [...this.mats.values(), this.stick, this.pair, this.skin, this.lobe, this.set.material]) m.dispose();
    for (const c of this.clouds) c.geometry.dispose();
  }
}
