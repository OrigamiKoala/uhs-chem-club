/**
 * body3d.js — A boss's body at 3D On: a machine in rigid parts, built from photographed scans in Blender (`tools/foe-forge/`), standing in
 * its own world under that world's own sun, sky and lamps.
 *
 * `public/foes/<id>/`: body.json (the parts, how they hang on one another, and its marks: where it can be hurt, where it fires from), body.bin
 * (the mesh) and its pictures: colour, normal, orm (what blocks the sky, roughness, metal) and lamp (what its own fires throw on it).
 * What moves it is `motion.js`; this only draws the pose.
 */
import * as THREE from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { texture, uniform, uv, attribute, vec3, float, normalMap, positionViewDirection, normalView, dot, max, mix, pow, smoothstep } from 'three/tsl'; // mapped normal
import { loadImageTexture } from '../../three/materials/image-texture.js';
import { isTouchPrimary } from '../../three/tier.js';
import { shapeOf } from '../chamber/foe3d.js';
import { Pose, measure, handOf } from './pose.js';
import { Motion } from './motion.js';
import { unpacked } from '../../shared/packed-file.js';

const DIR = '/foes', files = new Map();
const pict = (url, srgb) => new Promise((done, fail) => loadImageTexture(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; done(t); }, fail));

/** Everything a body is made of, fetched together and kept. A phone takes the half-size pictures. */
export function loadBody(id) {
  if (!files.has(id)) {
    const s = isTouchPrimary() ? '.s' : '', at = f => `${DIR}/${id}/${f}`, ok = r => { if (!r.ok) throw new Error(`${r.url}: ${r.status}`); return r; };
    const got = Promise.all([fetch(at('body.json')).then(ok).then(r => r.json()), fetch(at('body.bin')).then(ok).then(unpacked), pict(at(`color${s}.webp`), true), pict(at(`normal${s}.webp`)), pict(at('orm.webp')), pict(at('lamp.webp'))]).then(([body, bin, color, normal, orm, lamp]) => ({ body, bin, color, normal, orm, lamp }));
    got.catch(() => files.delete(id)); files.set(id, got);
  }
  return files.get(id);
}

function skinOf(f, u) {
  const m = new MeshStandardNodeMaterial(); const at = uv(), orm = texture(f.orm, at), albedo = texture(f.color, at).rgb, burn = attribute('aGlow', 'float');
  const own = texture(f.lamp, at).r, light = own.mul(own).mul(f.body.lamp), tint = vec3(...f.body.lampColor), nv = max(dot(normalView, positionViewDirection), 0.03); // mapped normal
  m.normalNode = normalMap(texture(f.normal, at)); m.roughnessNode = orm.g.clamp(0.12, 1); m.metalnessNode = orm.b.mul(0.92); m.aoNode = mix(float(1), orm.r, 0.9);
  // Wounded, it is scorched from the feet up; what burns in it gutters, flares as it gathers, and whitens where a shot has just landed.
  const scorch = smoothstep(0.35, 0.9, orm.r.oneMinus().add(u.hurt.mul(0.35))).mul(u.hurt); m.colorNode = mix(albedo, albedo.mul(vec3(0.38, 0.34, 0.31)), scorch).mul(burn.oneMinus());
  const rim = pow(nv.oneMinus(), 2.2); let e = albedo.mul(tint).mul(light).mul(u.lamp).mul(3.4); e = e.add(albedo.mul(burn).mul(u.lamp).mul(nv.mul(0.9).add(0.35)).mul(u.burn)); e = e.add(vec3(1.0, 0.80, 0.52).mul(rim.mul(0.85).add(0.10)).mul(u.flash)); e = e.add(vec3(1.0, 0.42, 0.12).mul(rim).mul(u.rage).mul(0.28));
  m.emissiveNode = e; return m;
}

export class Body3D {
  /** `f` is what `loadBody` gave; `scale` its size in the world. */
  constructor(f, { scale = 2.2 } = {}) {
    this.f = f; this.body = f.body; const s = shapeOf(f.body, f.bin); this.scale = scale; this.pose = new Pose(s.parts); this.group = new THREE.Group(); this.group.name = 'boss-body'; this.group.scale.setScalar(scale); this.group.userData.walkThrough = true; this.group.userData.noMerge = true;
    this.u = { lamp: uniform(1), burn: uniform(5), flash: uniform(0), hurt: uniform(0), rage: uniform(0) }; this.skin = skinOf(f, this.u); this.geos = []; this.meshes = [];
    const A = { position: new THREE.BufferAttribute(s.pos, 3), normal: new THREE.BufferAttribute(s.nor, 4, true), uv: new THREE.BufferAttribute(s.uvs, 2, true), aGlow: new THREE.BufferAttribute(s.glow, 1) }, index = new THREE.BufferAttribute(s.idx, 1);
    for (const p of s.parts) { if (!p.count) continue; const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(A)) g.setAttribute(k, a); g.setIndex(index); g.setDrawRange(p.start, p.count); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.pivot[0] + p.mid[0], p.pivot[1] + p.mid[1], p.pivot[2] + p.mid[2]), p.reach * 1.8); const m = new THREE.Mesh(g, this.skin); m.name = `boss-${p.name}`; m.matrixAutoUpdate = false; m.castShadow = true; m.receiveShadow = true; m.userData.part = p.name; this.group.add(m); this.geos.push(g); this.meshes.push(m); }
    measure(this.pose, s);
    this.height = (f.body.box[1][1] - f.body.box[0][1]) * scale; this.radius = Math.max(f.body.box[1][0], -f.body.box[0][0]) * scale; this.marks = f.body.marks || {}; this.lampGain = 1; this.tmp = new THREE.Vector3();
  }
  /** Draw the pose `M` (a `Motion`) is in. `M.v.x` and `M.v.z` move the whole body over its ground, in the world's metres. */
  update(M, dt) {
    this.pose.set(M, dt); for (const m of this.meshes) { m.matrix.copy(this.pose.by.get(m.userData.part).world); m.matrixWorldNeedsUpdate = true; }
    const t = M.t; const flick = 0.92 + 0.06 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 17.9 + 2 * Math.sin(t * 3.1)); this.u.lamp.value = flick * this.lampGain * (1 + 0.55 * Math.max(0, M.v.jaw)) * M.glow; this.u.flash.value = M.flash * 0.9; this.u.rage.value += (M.anger - this.u.rage.value) * Math.min(1, dt * 3);
  }
  /** Where a mark is in the world now. */
  at(name, out = new THREE.Vector3()) { const k = this.marks[name] || this.marks.weak1; if (!k) return this.group.getWorldPosition(out); out.set(...k.at).applyMatrix4(this.pose.by.get(k.part)?.world || this.pose.root); return this.group.localToWorld(out); }
  size(name) { return (this.marks[name]?.r || 0.2) * this.scale; }
  /** Where the end of a limb is in the world now: what a blow is thrown from. */
  limb(name, out = new THREE.Vector3()) { const p = name === 'armL' ? handOf(this.pose.by, 'L') : name === 'armR' ? handOf(this.pose.by, 'R') : null; if (!p) return this.at(this.marks.muzzle ? 'muzzle' : 'weak1', out); const m = p.mid || [0, 0, 0]; out.set(p.pivot[0] + m[0], p.pivot[1] + m[1], p.pivot[2] + m[2]).applyMatrix4(p.world); return this.group.localToWorld(out); }
  dispose() { this.group.removeFromParent(); this.geos.forEach(g => g.dispose()); this.skin.dispose(); }
}

/** What the player's blasts leave from: a glowing sphere turning in brass rings (`tools/foe-forge/bodies/orb.py`). It turns faster and burns brighter as it is used. */
export function orbOf(f) {
  const body = new Body3D(f, { scale: 0.105 }), M = new Motion({ calm: true }); for (const m of body.meshes) m.castShadow = false;
  const turn = (dt, rate = 1, glow = 1) => { M.spin = rate; body.update(M, dt); body.u.lamp.value = glow; }; turn(0); return { object: body.group, heart: new THREE.Vector3(...(f.body.marks?.muzzle?.at || [0, 0, 0])), turn, dispose: () => body.dispose() };
}
