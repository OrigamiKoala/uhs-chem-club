/**
 * bog3d.js — An assault at 3D On for a boss worked in the chamber (Thornmere's). The chamber has no ground to run on, so the fight cuts to the
 * bog the boss stands in: the same body, in the light it was baked in (`chamber/foe3d.js`), on a causeway in the black water, with the trees behind it.
 */
import * as THREE from 'three';
import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import { texture, uv, vec2, vec3, float, sin, time, mix, smoothstep, length, positionWorld, pow } from 'three/tsl';
import { Foe3D, loadFoe, LIGHTS } from '../chamber/foe3d.js';
import { loadBody, orbOf } from './body3d.js';
import { Pose, measure, handOf } from './pose.js';
import { Motion } from './motion.js';
import { Arena3D } from './arena3d.js';
import { Assault } from './assault.js';
import { bossOf } from './bosses.js';
import { warmCompile } from '../../three/gpu/renderer.js';
import { isTouchPrimary } from '../../three/tier.js';

const SCALE = 1.9, DIST = 8.2, HALF = 4.8;

/** A chamber body with the face `Body3D` has: it is posed by `Motion` and answers where its marks are. */
class BogBody {
  constructor(f, shed) {
    this.foe = new Foe3D(f, { shed: [], calm: true }); this.scale = SCALE; this.group = new THREE.Group(); this.group.scale.setScalar(SCALE); this.foe.group.matrix.identity(); this.group.add(this.foe.group); const parts = this.foe.motion.parts; this.pose = new Pose(parts); this.meshes = [...this.foe.mesh].filter(([n]) => n !== 'ground').map(([n, m]) => { m.userData.part = n; const p = this.pose.by.get(n); m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.pivot[0] + p.mid[0], p.pivot[1] + p.mid[1], p.pivot[2] + p.mid[2]), p.reach * 1.5); return m; });
    const mud = this.foe.mesh.get('ground'); if (mud) mud.visible = false; const g = this.meshes[0].geometry; measure(this.pose, { pos: g.attributes.position.array, idx: g.index.array });
    const mid = n => { const p = this.pose.by.get(n); return p ? { part: n, at: [p.pivot[0] + p.mid[0], p.pivot[1] + p.mid[1], p.pivot[2] + p.mid[2]], r: Math.min(0.32, Math.max(0.18, p.reach * 0.5)) } : null; }, has = l => l.map(mid).find(Boolean);
    this.marks = { weak1: has(['lamp', 'core', 'body']), weak2: has(['face', 'head', 'headL', 'coil', 'stack', 'web', 'arc3', 'body']), muzzle: has(['face', 'head', 'headR', 'coil', 'lamp']) }; this.shed = shed; for (const n of shed) { const p = this.pose.by.get(n); if (p) this.lost(n); }
    const b = f.body.box || [[-1.9, 0, -1.5], [1.9, 3, 1]]; this.height = (b[1][1] - b[0][1]) * SCALE; this.radius = b[1][0] * SCALE; this.lampGain = 1; this.m = new THREE.Matrix4(); this.u = { hurt: { value: 0 } };
  }
  /** What earlier phases knocked off it is gone, with all that hung on it. */
  lost(n) { const go = k => { const m = this.foe.mesh.get(k); if (m) { m.visible = false; this.meshes = this.meshes.filter(q => q !== m); } for (const p of this.pose.parts) if (p.parent === k) go(p.name); }; go(n); }
  update(M, dt) {
    this.pose.set(M, dt); for (const m of this.meshes) { m.matrix.copy(this.pose.by.get(m.userData.part).world); m.matrixWorldNeedsUpdate = true; } const u = this.foe.u, t = M.t; u.lamp.value = (0.92 + 0.08 * Math.sin(t * 7.3)) * this.lampGain * (1 + 0.5 * Math.max(0, M.v.jaw)) * M.glow; u.flash.value = M.flash * 0.8; u.lit.value = 1.15 - 0.35 * this.u.hurt.value; u.scale.value = SCALE;
  }
  /** Its lights are kept in the eye's own axes: put them there for where the eye is now. */
  light(cam) { this.group.updateMatrixWorld(true); this.m.multiplyMatrices(cam.matrixWorldInverse, this.group.matrixWorld); LIGHTS.forEach((L, k) => this.foe.u.lights[k].value.set(...L.at).applyMatrix4(this.m)); }
  at(name, out = new THREE.Vector3()) { const k = this.marks[name] || this.marks.weak1; out.set(...k.at).applyMatrix4(this.pose.by.get(k.part).world); return this.group.localToWorld(out); }
  size(name) { return (this.marks[name]?.r || 0.24) * SCALE; }
  limb(name, out = new THREE.Vector3()) { const p = name === 'armL' ? handOf(this.pose.by, 'L') : name === 'armR' ? handOf(this.pose.by, 'R') : null; if (!p) return this.at('muzzle', out); out.set(p.pivot[0] + p.mid[0], p.pivot[1] + p.mid[1], p.pivot[2] + p.mid[2]).applyMatrix4(p.world); return this.group.localToWorld(out); }
  dispose() { this.foe.dispose(); this.group.removeFromParent(); }
}

/** The ground: a causeway of peat between sheets of still black water, going off into the mist. */
function bog(f, own) {
  const g = new THREE.Group(), mist = [0.115, 0.132, 0.130];
  const far = new MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), up = uv().y.mul(110 / 44); const wide = uv().x.mul(5).fract(), pic = texture(f.bog, vec2(wide.sub(0.5).abs().mul(2), up.mul(0.92).add(0.04).min(0.96))).rgb; far.colorNode = mix(vec3(...mist), pic.mul(1.25), smoothstep(0.02, 0.34, up).mul(smoothstep(0.98, 0.42, up))).mul(smoothstep(0.6, 1.6, up).mul(0.55).oneMinus()); const wall = new THREE.CylinderGeometry(58, 58, 110, 64, 1, true); const back = new THREE.Mesh(wall, far); back.position.y = 50; back.renderOrder = -5; back.frustumCulled = false;
  const m = new MeshStandardNodeMaterial({ metalness: 0 }), p = positionWorld.xz, n = (k, s) => sin(p.x.mul(k).add(sin(p.y.mul(k * 0.83).add(s)).mul(1.7))).mul(sin(p.y.mul(k * 1.13).add(sin(p.x.mul(k * 0.71).sub(s)).mul(1.9)))).mul(0.5).add(0.5); const lump = n(0.55, 1).mul(0.55).add(n(1.9, 4).mul(0.3)).add(n(6.1, 2).mul(0.15)), grit = n(17, 3).mul(0.6).add(n(41, 5).mul(0.4)), wet = smoothstep(0.56, 0.44, lump.add(smoothstep(9, 0, length(p.sub(vec2(0, 4)))).mul(0.16))), dist = smoothstep(14, 50, length(p));
  const dry = mix(vec3(0.045, 0.036, 0.026), vec3(0.12, 0.098, 0.066), lump.mul(grit).add(grit.mul(0.25))), ripple = pow(sin(length(p).mul(5).sub(time.mul(1.2)).add(lump.mul(6))).mul(0.5).add(0.5), 8).mul(0.02); m.colorNode = mix(mix(dry, vec3(0.012, 0.014, 0.013), wet), vec3(0.01), dist); m.roughnessNode = mix(grit.mul(0.25).add(0.7), float(0.10), wet); m.emissiveNode = vec3(...mist).mul(dist).add(vec3(...mist).mul(wet).mul(ripple.add(0.10))); const plane = new THREE.CircleGeometry(57, 48).rotateX(-Math.PI / 2); const floor = new THREE.Mesh(plane, m); floor.receiveShadow = true;
  own.push(far, wall, m, plane); g.add(back, floor); return g;
}

/** How long a cut to the fight waits for shaders, in seconds. What is not built by then comes in a moment late (`installSmoothDraws`). */
const PATIENCE = 2.5;

/** The bog and the boss in it, built while the first phase is being worked and kept for every phase of the section. */
export class Bog {
  static async build(stage, { id, species, shed }, gone = () => false) { const [f, em] = await Promise.all([loadFoe(id), loadBody('orb').catch(() => null)]); return gone() ? null : new Bog(stage, f, em, species, shed); }

  constructor(stage, f, em, species, shed) {
    this.stage = stage; this.boss = bossOf(species); this.shed = shed; this.own = []; this.gone = false; this.late = []; const scene = this.scene = new THREE.Scene(); scene.background = new THREE.Color(0.052, 0.060, 0.059); const camera = this.camera = new THREE.PerspectiveCamera(60, 1, 0.05, 160); camera.position.set(0, 2.6, 13); camera.lookAt(0, 2, 0); scene.add(camera, bog(f, this.own));
    const key = new THREE.DirectionalLight(0xcfe0ff, 1.5); key.position.set(-7, 11, 5); const warm = new THREE.DirectionalLight(0xffc48a, 0.7); warm.position.set(9, 5, -5); scene.add(new THREE.HemisphereLight(0x9fb3b4, 0x2a241c, 0.9), key, warm); const root = new THREE.Group(); scene.add(root); this.body = new BogBody(f, []); root.add(this.body.group); this.motion = new Motion({ dist: DIST, reach: 3.0 });
    const orb = this.orb = em ? orbOf(em) : null;
    // This scene is ours alone, so the fire's light is two lamps of its own and not the world's.
    this.lamps = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 22, 1.8); scene.add(l); return l; }); const pool = this.pool = { list: [], add(s) { const e = { ...s, position: s.position.clone(), color: new THREE.Color(s.color) }; this.list.push(e); return e; }, remove() {} };
    this.view = new Arena3D({ root, camera, body: this.body, motion: this.motion, boss: this.boss, origin: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), dist: DIST, half: HALF, groundAt: () => 0, pool, light: 0.34, phone: isTouchPrimary(), orb }); this.size = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; this.size(); addEventListener('resize', this.size); this.view.stand(0); this.body.light(camera);
    this.warm = this.prepare();
  }
  async prepare() { const r = this.stage.renderer; if (!r?.compileAsync) return; const v = this.view; v.fx.warm(true); v.rig.visible = true; await warmCompile(r, this.scene, this.camera, this.scene, { priority: true }).catch(() => {}); if (!this.gone && !this.fight) { v.fx.warm(false); v.rig.visible = false; } }

  /** One phase's assault. `onEnd` is told how it went. */
  async run({ index, total, last, clean, dead = () => false, onEnd }) {
    await Promise.race([this.warm, new Promise(r => setTimeout(r, PATIENCE * 1000))]); if (dead() || this.gone) return null;
    const { stage, view, body, motion: M, late } = this; view.fx.warm(false); this.shed.slice(0, index).forEach(n => body.lost(n)); M.setMode('fight'); M.roar(0.9); late.length = 0;
    const end = () => { this.fight = null; if (stage.fight?.scene === this.scene) stage.fight = null; }; const fight = this.fight = new Assault({ view, boss: this.boss, index, total, half: HALF, clean, onCollapse: () => this.collapse(), onEnd: r => { end(); onEnd(r, last); } }); view.onStep = () => fight.score.play('step', 0.7); fight.score.play('roar');
    stage.fight = { scene: this.scene, camera: this.camera, update: dt => { for (let i = late.length - 1; i >= 0; i--) if ((late[i].t -= dt) <= 0) late.splice(i, 1)[0].fn(); fight.update(dt); if (this.gone) return; body.light(this.camera); this.pool.list.forEach((s, i) => { const l = this.lamps[i]; if (!l) return; l.position.copy(s.position); l.color.copy(s.color); l.intensity = s.on ? s.intensity : 0; }); } };
    return { fight, dispose: () => { fight.dispose(); end(); } };
  }
  /** It comes apart: blast after blast, then all of it at once. */
  collapse() {
    const { motion: M, body, view, fight } = this, after = (t, fn) => this.late.push({ t, fn }); M.setMode('broken');
    for (let i = 0; i < 7; i++) after(i * 0.19, () => { const p = body.at(i % 2 ? 'weak1' : 'weak2'); p.x += rnd(body.radius); p.y += rnd(1.6) + 0.4; view.boom(p, 0.7 + Math.random() * 0.7); M.hit(0.6); fight.score.play('crack'); view.shake(0.3); });
    after(1.33, () => { view.boom(body.at('weak1'), 3); view.fx.slam(body.group.position.clone(), 4); view.shake(1); fight.score.play('finisher'); body.pose.burst(1.2); body.lampGain = 0.25; }); return 4.3;
  }
  dispose() { if (this.gone) return; this.gone = true; this.fight?.dispose(); this.fight = null; if (this.stage.fight?.scene === this.scene) this.stage.fight = null; removeEventListener('resize', this.size); this.view.dispose(); this.body.dispose(); this.orb?.dispose(); this.own.forEach(x => x.dispose()); this.stage.post?.forget?.(this.scene); }
}
const rnd = k => (Math.random() - 0.5) * k;
