/**
 * chamber/view3d.js — The chamber at 3D On: ball-and-stick molecules, lone pairs, and the charge map as a skin round each molecule.
 *
 * The stage draws it (`stage.setQuestScene(view)` wants `scene`, `camera`, `update`, `dispose`). It owns no input and no camera maths: it
 * stands its camera where the shared `Eye` says. Every material is made once, so moving to a new stage compiles nothing.
 */
import * as THREE from 'three';
import { Blobs } from '../../three/gpu/blobs.js';
import { pieces } from './chem.js';
import { LONE_OUT, LOBE_R, unseen, capsulesOf } from './scene.js';
import { FOV_DEG } from './eye.js';
import { ballOf, STICK, PAIR, LOBE, LOBE_ALPHA, sticksOf, dotsOf, chargeRgb } from './look.js';

const UP = new THREE.Vector3(0, 1, 0);
const GRID = 34;
const LEVEL = 0.32;
const REACH = 3.3;
let cubes = null;
/** One workspace for every charge map: the shape is worked out here and copied into a mesh of its exact size (`gpu/blobs.js`). */
const workspace = () => { if (!cubes) { cubes = new Blobs(GRID, new THREE.MeshBasicMaterial(), false, true, 24000); cubes.isolation = LEVEL; } return cubes; };

export class View3D {
  constructor(eye) {
    this.eye = eye; this.onTick = null; this.last = null;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0b0a0c');
    this.camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 0.1, 200);
    const key = new THREE.DirectionalLight('#fff1dc', 2.6); key.position.set(4, 7, 6);
    const fill = new THREE.DirectionalLight('#c9d2e0', 0.9); fill.position.set(-6, -1, 4);
    const rim = new THREE.DirectionalLight('#ffe0b8', 1.1); rim.position.set(0, 3, -7);
    this.scene.add(new THREE.HemisphereLight('#d8d4cc', '#2a2724', 1.1), key, fill, rim);
    this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.scene.add(this.root);
    this.ball = new THREE.SphereGeometry(1, 32, 20); this.rod = new THREE.CylinderGeometry(1, 1, 1, 16, 1);
    this.mats = new Map();
    this.stick = new THREE.MeshStandardMaterial({ color: STICK, roughness: 0.5, metalness: 0.1 });
    this.pair = new THREE.MeshStandardMaterial({ color: PAIR, roughness: 0.35, emissive: PAIR, emissiveIntensity: 0.18 });
    this.skin = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.42, roughness: 0.55, depthWrite: false, side: THREE.FrontSide });
    this.lobe = new THREE.MeshStandardMaterial({ color: LOBE, transparent: true, opacity: LOBE_ALPHA, roughness: 0.6, depthWrite: false }); this.capsule = new THREE.CapsuleGeometry(LOBE_R, 1, 8, 20);
    this.balls = []; this.rods = []; this.dots = []; this.clouds = []; this.lobes = [];
    this.cloudOn = true; this.cloudK = 1;
  }

  matFor(el) {
    if (!this.mats.has(el)) this.mats.set(el, new THREE.MeshStandardMaterial({ color: ballOf(el)[0], roughness: 0.42, metalness: 0.02 }));
    return this.mats.get(el);
  }
  /** The nth mesh of a pool, made the first time it is wanted. */
  take(pool, n, geo, mat) {
    if (!pool[n]) { pool[n] = new THREE.Mesh(geo, mat); this.root.add(pool[n]); }
    pool[n].material = mat; pool[n].visible = true; return pool[n];
  }

  setScene(scene, { cloud = true } = {}) {
    this.molecule = scene; const flat = !scene || scene.drawing;
    for (const m of [...this.balls, ...this.rods, ...this.dots, ...this.lobes]) m.visible = false;
    for (const c of this.clouds) c.visible = false;
    if (flat) return;
    this.pose(scene.graph, scene.p, scene.graph.bonds.filter(b => !unseen(scene, b.a) && !unseen(scene, b.b)), scene.lone);
    scene.graph.atoms.forEach((_, n) => { if (unseen(scene, n)) this.balls[n].visible = false; });
    const a = new THREE.Vector3(); const d = new THREE.Vector3(); let k = 0;
    for (const l of scene.lobes || []) for (const c of capsulesOf(scene.p, l)) { const m = this.take(this.lobes, k++, this.capsule, this.lobe); a.fromArray(c.from); d.fromArray(c.to).sub(a); m.renderOrder = 3; m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }
    this.hasCloud = cloud && !scene.off?.has('map'); if (this.hasCloud) this.wrap(scene);
  }

  /** The same scene with its atoms moved a little (`vibrate.js`). */
  moved(scene) { if (!scene || scene.drawing) return; this.pose(scene.graph, scene.p, scene.graph.bonds.filter(b => !unseen(scene, b.a) && !unseen(scene, b.b)), scene.lone); scene.graph.atoms.forEach((_, n) => { if (unseen(scene, n)) this.balls[n].visible = false; }); }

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
    this.pose(from.graph, frame.p, frame.bonds, []);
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
      mc.update(); const drawn = mc.geometry.drawRange.count; let skin = this.clouds[c]; if (!skin) { skin = this.clouds[c] = new THREE.Mesh(new THREE.BufferGeometry(), this.skin); skin.frustumCulled = false; skin.renderOrder = 2; this.root.add(skin); }
      const old = skin.geometry; const geo = skin.geometry = new THREE.BufferGeometry(); for (const [name, from] of [['position', mc.positionArray], ['normal', mc.normalArray], ['color', mc.colorArray]]) geo.setAttribute(name, new THREE.BufferAttribute(from.slice(0, drawn * 3), 3)); old.dispose();
      skin.position.set(...mid); skin.scale.setScalar(half); skin.visible = true;
    }
  }

  setCloud(on) { this.cloudOn = on; }

  /** A boss's body behind the molecules (`foe3d.js`), or none. */
  setFoe(foe) { this.foe?.dispose(); this.foe = foe; this.last = null; if (foe) this.scene.add(...foe.nodes); }

  update(delta) {
    this.onTick?.(delta);
    const E = this.eye; const cam = this.camera; const [cx, cy] = E.centre; const at = `${E.W}|${E.H}|${cx}|${cy}|${E.dist}|${E.yaw}|${E.pitch}|${E.box?.w}|${E.box?.h}`;
    if (at !== this.last) {
      this.last = at; cam.aspect = E.W / E.H; this.foe?.place(E); cam.far = Math.max(200, E.dist * 4, (this.foe?.reachZ || 0) * 1.1); cam.position.set(0, 0, E.dist); cam.setViewOffset(E.W, E.H, E.W / 2 - cx, E.H / 2 - cy, E.W, E.H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      this.root.matrix.makeRotationX(E.pitch).multiply(new THREE.Matrix4().makeRotationY(E.yaw)); this.root.matrixWorldNeedsUpdate = true;
    }
    this.foe?.update(delta);
    this.skin.opacity = 0.42 * this.cloudK;
    const show = Boolean(this.molecule && !this.molecule.drawing && this.hasCloud && this.cloudOn && this.cloudK > 0.02); const n = show ? pieces(this.molecule.graph).count : 0;
    this.clouds.forEach((c, i) => { c.visible = i < n; });
  }

  dispose() {
    this.onTick = null; this.setFoe(null); this.ball.dispose(); this.rod.dispose(); this.capsule.dispose();
    for (const m of [...this.mats.values(), this.stick, this.pair, this.skin, this.lobe]) m.dispose();
    for (const c of this.clouds) c.geometry.dispose();
  }
}
