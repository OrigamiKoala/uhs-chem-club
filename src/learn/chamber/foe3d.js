/**
 * chamber/foe3d.js — A boss's body at 3D On, standing in the bog behind the molecules.
 *
 * THE LIGHT ON IT IS PATH-TRACED. `tools/foe-forge/` builds a body from photographed scans, and bakes what falls on every point of it from
 * the two lights and the sky of `LIGHTS` (`light`), and from the lamps it carries (`mask`, red), so the glass draws soft shadow and turned
 * light for the price of a picture. Only the shine is worked out here, since it moves with the eye: the same two lights and the same sky.
 *
 * It is drawn a fixed way behind the molecules whatever their size, fills the part of the glass nothing covers, and turns a little with the
 * eye so it reads as standing further off. Its middle is dark and open on purpose: that is where the molecules hang.
 */
import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { texture, uniform, uv, attribute, vec2, vec3, float, normalMap, positionView, positionLocal, positionViewDirection, dot, max, min, mix, pow, normalize, reflect, smoothstep, clamp, asin, atan, length, sqrt } from 'three/tsl';
import { loadImageTexture } from '../../three/materials/image-texture.js';
import { isTouchPrimary } from '../../three/tier.js';
import { Foe } from './foe.js';
import { FOE_DIR, LOOK, metre } from './foe3d-files.js';
import { unpacked } from '../../shared/packed-file.js';

/** The forge's own lights (`tools/foe-forge/forge.py`: KEY, RIM), in the game's axes: [place, colour, how strong a metre off, how wide]. */
export const LIGHTS = [
  { at: [-3.4, 5.6, -1.2], color: [0.80, 0.90, 1.0], power: 620, wide: 2.6 },
  { at: [4.4, 2.6, -2.8], color: [1.0, 0.72, 0.46], power: 380, wide: 1.6 },
  { at: [2.5, 2.6, 6.5], color: [0.86, 0.92, 1.0], power: 70, wide: 4.0 }
];
const BEHIND = 2.3;       // the body stands this many times as far off as the molecules
const GAIN = 1.0;         // how bright it is kept against how it was lit; bonds and letters must read over it
const files = new Map();

const pict = (url, srgb) => new Promise((done, fail) => loadImageTexture(url, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; done(t); }, fail));

/** Everything a body is made of, fetched together. A phone takes the half-size pictures. */
export function loadFoe(id) {
  if (!files.has(id)) {
    const s = isTouchPrimary() ? '.s' : ''; const at = f => `${FOE_DIR}/${id}/${f}`;
    const got = Promise.all([
      fetch(at('body.json')).then(r => r.json()), fetch(at('body.bin')).then(unpacked), pict(at(`color${s}.webp`), true), pict(at(`normal${s}.webp`)), pict(at(`light${s}.webp`)), pict(at(`mask${s}.webp`)), pict(`${FOE_DIR}/sky.webp`), pict(`${FOE_DIR}/bog.webp`, true)
    ]).then(([body, bin, color, normal, light, mask, sky, bog]) => { sky.wrapS = THREE.RepeatWrapping; return { body, bin, color, normal, light, mask, sky, bog }; });
    got.catch(() => files.delete(id)); files.set(id, got);
  }
  return files.get(id);
}

/** The body's one buffer as three.js attributes, and each part's own range, middle and reach. */
export function shapeOf(body, bin) {
  // 16 bytes a corner: place (three int16, 1/8192 m) and whether it burns, normal (int8), place in the atlas (uint16); then the triangles.
  const n = body.verts; const I = new Int16Array(bin, 0, n * 8); const B = new Int8Array(bin, 0, n * 16); const U = new Uint16Array(bin, 0, n * 8); const idx = new Uint32Array(bin, n * 16, body.tris * 3);
  const pos = new Float32Array(n * 3); const nor = new Int8Array(n * 4); const uvs = new Uint16Array(n * 2); const glow = new Float32Array(n);
  for (let i = 0; i < n; i++) { for (let d = 0; d < 3; d++) { pos[i * 3 + d] = I[i * 8 + d] * body.scale; nor[i * 4 + d] = B[i * 16 + 8 + d]; } glow[i] = I[i * 8 + 3]; uvs[i * 2] = U[i * 8 + 6]; uvs[i * 2 + 1] = U[i * 8 + 7]; }
  const parts = body.parts.map(p => {
    const lo = [1e9, 1e9, 1e9]; const hi = [-1e9, -1e9, -1e9]; for (let k = p.start; k < p.start + p.count; k++) for (let d = 0; d < 3; d++) { const v = pos[idx[k] * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; }
    return { ...p, mid: lo.map((v, d) => (v + hi[d]) / 2 - p.pivot[d]), reach: Math.max(...lo.map((v, d) => hi[d] - v)) / 2 + 0.3 };
  });
  return { pos, nor, uvs, glow, idx, parts };
}

function skinOf(f, u, ground) {
  const m = new MeshBasicNodeMaterial(); const at = uv(); const mask = texture(f.mask, at); const rough = clamp(mask.g, 0.09, 1); const metal = mask.b;
  const albedo = texture(f.color, at).rgb; const lit = texture(f.light, at).rgb; const key = lit.mul(lit).mul(f.body.key).toVar(); const own = mask.r.mul(mask.r).mul(f.body.lamp).toVar();
  const N = normalMap(texture(f.normal, at)).toVar(); const V = positionViewDirection; const nv = max(dot(N, V), 0.02).toVar(); const F0 = mix(vec3(0.04), albedo, metal).toVar();
  // Shine: each of the forge's lights as a wide lobe, let through only where its light was let through in the bake.
  let shine = vec3(0); let open = float(0.02);
  LIGHTS.forEach((L, k) => {
    const d = u.lights[k].sub(positionView); const r2 = dot(d, d).div(u.scale.mul(u.scale)); const l = normalize(d); const nl = max(dot(N, l), 0); const E = float(L.power / Math.PI).div(r2); const c = vec3(...L.color); open = open.add(nl.mul(E).mul(0.8 / Math.PI));
    const h = normalize(l.add(V)); const a = clamp(rough.mul(rough).add(float(L.wide * 0.22).div(sqrt(r2))), 0.02, 1); const a2 = a.mul(a); const nh = max(dot(N, h), 0); const q = nh.mul(nh).mul(a2.sub(1)).add(1); const D = a2.div(q.mul(q).mul(Math.PI)).mul(rough.mul(rough).mul(rough.mul(rough)).add(0.004).div(a2)).min(6);
    const G = float(0.25).div(mix(nl, 1, a.mul(0.5)).mul(mix(nv, 1, a.mul(0.5))).max(0.05)); const F = F0.add(vec3(1).sub(F0).mul(pow(float(1).sub(max(dot(V, h), 0)), 5))); shine = shine.add(F.mul(c).mul(D.mul(G).mul(nl).mul(E)));
  });
  const lum = dot(key, vec3(0.3, 0.5, 0.2)); const through = clamp(lum.div(open), 0, 1).toVar();
  const R = reflect(V.negate(), N).toVar(); const skyAt = vec2(atan(R.x, R.z.negate()).div(2 * Math.PI).add(0.5), asin(clamp(R.y, -1, 1)).div(Math.PI).add(0.5)); const sky = texture(f.sky, skyAt).level(rough.mul(5)).rgb; const seen = F0.add(max(vec3(float(1).sub(rough)), F0).sub(F0).mul(pow(float(1).sub(nv), 5)));
  const lampTint = vec3(...f.body.lampColor); let c = albedo.mul(float(1).sub(metal.mul(0.72))).mul(key.mul(u.lit).add(lampTint.mul(own).mul(u.lamp)));
  c = c.add(shine.mul(through).mul(u.lit)).add(sky.mul(sky).mul(seen).mul(u.lit).mul(smoothstep(0, 0.5, through).mul(0.8).add(0.2)).mul(0.55)).add(F0.mul(lampTint).mul(own).mul(u.lamp).mul(0.35));
  const burn = attribute('aGlow', 'float'); c = c.add(lampTint.mul(burn).mul(u.lamp).mul(nv.mul(nv).mul(1.7).add(0.8))); if (!ground) c = c.add(vec3(1.0, 0.80, 0.52).mul(pow(float(1).sub(nv), 2.2).mul(0.85).add(0.10)).mul(u.flash)); m.colorNode = c.mul(u.gain).mul(u.rise);
  if (ground) { m.transparent = true; m.depthWrite = false; m.opacityNode = float(1).sub(smoothstep(1.75, 3.25, length(positionLocal.xz.mul(vec2(0.92, 1.12))))).mul(u.rise); }
  return m;
}

export class Foe3D {
  /** `f` is what `loadFoe` gave. */
  constructor(f, { shed, calm = false }) {
    this.f = f; const { body } = f; const s = shapeOf(body, f.bin); this.motion = new Foe({ parts: s.parts }, { shed, calm }); this.calm = calm; this.age = 0; this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.own = [];
    this.u = { lights: LIGHTS.map(() => uniform(new THREE.Vector3())), scale: uniform(1), lamp: uniform(1), lit: uniform(1), gain: uniform(GAIN), flash: uniform(0), rise: uniform(calm ? 1 : 0) };
    const A = { position: new THREE.BufferAttribute(s.pos, 3), normal: new THREE.BufferAttribute(s.nor, 4, true), uv: new THREE.BufferAttribute(s.uvs, 2, true), aGlow: new THREE.BufferAttribute(s.glow, 1) }; const index = new THREE.BufferAttribute(s.idx, 1);
    const skin = skinOf(f, this.u, false); const mud = skinOf(f, this.u, true); this.own.push(skin, mud); this.mesh = new Map();
    for (const p of s.parts) {
      if (!p.count) continue; const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(A)) g.setAttribute(k, a); g.setIndex(index); g.setDrawRange(p.start, p.count); const m = new THREE.Mesh(g, p.name === 'ground' ? mud : skin); m.name = `foe-${p.name}`; m.matrixAutoUpdate = false; m.frustumCulled = false; if (p.name === 'ground') m.renderOrder = -1; this.group.add(m); this.mesh.set(p.name, m); this.own.push(g);
    }
    // The bog far behind it, out of focus.
    const far = new MeshBasicNodeMaterial(); const at = uv(); const edge = smoothstep(0.80, 0.25, length(at.sub(vec2(0.5, 0.55)).mul(vec2(1, 0.9)))); far.colorNode = texture(f.bog, at).rgb.mul(edge).mul(this.u.lit).mul(this.u.rise).mul(0.85); far.depthWrite = false; const card = new THREE.PlaneGeometry(1, 1); this.back = new THREE.Mesh(card, far); this.back.renderOrder = -3; this.back.frustumCulled = false; this.back.name = 'foe-bog'; this.own.push(far, card);
    this.nodes = [this.group, this.back]; this.world = new Map(); this.m = new THREE.Matrix4(); this.e = new THREE.Euler(); this.qt = new THREE.Quaternion(); this.at = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1); this.root = new THREE.Matrix4(); this.motion.step(0); this.pose();
  }

  /** Where one part stands: its own turn about its pivot, carried by whatever it hangs on, unless it has come away. */
  matrixOf(p) {
    if (this.world.has(p.name)) return this.world.get(p.name); const [x, y, z] = p.pivot; const f = p.loose; const free = f && !f.hidden && !(f.wait > 0); const r = free ? p.r.map((v, i) => v + f.r[i]) : p.r; const M = new THREE.Matrix4().makeRotationFromEuler(this.e.set(...r)); const T = new THREE.Matrix4();
    // A loose part turns about its own middle.
    const c = free ? p.mid : [0, 0, 0]; M.premultiply(T.makeTranslation(x + c[0] + (free ? f.at[0] : 0), y + c[1] + (free ? f.at[1] : 0), z + c[2] + (free ? f.at[2] : 0))).multiply(T.makeTranslation(-x - c[0], -y - c[1], -z - c[2]));
    const up = p.parent ? this.matrixOf(this.motion.by.get(p.parent)) : this.root; const out = free ? M : M.premultiply(up); this.world.set(p.name, out); return out;
  }
  hidden(p) { return Boolean(p.loose?.hidden || (p.parent && this.hidden(this.motion.by.get(p.parent)))); }
  pose() {
    const { root, turn, parts } = this.motion; this.world.clear(); this.root.compose(this.at.set(...root), this.qt.setFromEuler(this.e.set(...turn)), this.one);
    for (const p of parts) { const m = this.mesh.get(p.name); if (!m) continue; m.visible = !this.hidden(p); if (m.visible) { m.matrix.copy(this.matrixOf(p)); m.matrixWorldNeedsUpdate = true; } }
  }

  /** Put it behind the molecules for where the eye stands. */
  place(E) {
    const D = E.dist * BEHIND; const px = 2 * D * Math.tan(E.fov / 2) / E.H; const s = metre(E) * px;
    const yaw = Math.sin(E.yaw) * 0.16; const pitch = Math.max(-0.05, Math.min(0.10, E.pitch * 0.12)); const z = E.dist - D;
    this.group.matrix.makeTranslation(0, 0, z).multiply(this.m.makeRotationX(pitch)).multiply(this.m.makeRotationY(yaw)).multiply(this.m.makeScale(s, s, s)).multiply(this.m.makeTranslation(0, -LOOK, 0)); this.group.matrixWorldNeedsUpdate = true; this.u.scale.value = s;
    LIGHTS.forEach((L, k) => { this.u.lights[k].value.set(...L.at).applyMatrix4(this.group.matrix); this.u.lights[k].value.z -= E.dist; });
    const far = D * 1.7; const h = 2 * far * Math.tan(E.fov / 2) * 2.1; this.back.position.set(-Math.sin(E.yaw) * far * 0.03, h * 0.06, E.dist - far); this.back.scale.set(Math.max(h * 1.6, h * E.W / E.H), h, 1); this.reachZ = far * 1.2;
  }

  update(dt) {
    this.motion.step(dt); this.age += dt; const k = this.calm ? 1 : Math.min(1, this.age / 1.8); this.u.rise.value = k * k * (3 - 2 * k); this.u.lamp.value = this.motion.lamp; this.u.lit.value = this.motion.lit; this.pose();
  }
  dispose() { for (const n of this.nodes) n.removeFromParent(); this.own.forEach(o => o.dispose()); }
}
