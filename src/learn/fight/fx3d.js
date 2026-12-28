/**
 * fx3d.js — What a fight throws about at 3D On: sparks, smoke, dust, broken ground, the marks on the floor that say what is coming, and the
 * things in the air. Everything is pooled and built once before the fight starts, so nothing is compiled or allocated while it runs.
 */
import * as THREE from 'three';
import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import { Fn, texture, vec2, cameraProjectionMatrix, modelViewMatrix, uniform, uv, float, vec3, vec4, smoothstep, abs, fract, mix, max, step, sin, time, normalViewGeometry, positionViewDirection, dot, pow, positionLocal, length, mx_noise_float } from 'three/tsl';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { PointSprites, pointAttribute, pointCoord } from '../../three/gpu/points.js';

const rnd = (a, b) => a + (b - a) * Math.random();
const pic = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/** A hot grain: white in the middle, soft at the edge. */
const grain = () => pic(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.22, 'rgba(255,255,255,0.75)'); r.addColorStop(0.55, 'rgba(255,255,255,0.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
/** A billow of smoke: many soft lumps, lit from above, worn away at the edge. */
const billow = () => pic(128, (g, s) => {
  const d = g.createImageData(s, s), P = Array.from({ length: 26 }, () => [rnd(0.26, 0.74), rnd(0.26, 0.74), rnd(0.07, 0.22), rnd(0.4, 1)]);
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = x / s, v = y / s; let a = 0, top = 0; for (const [px, py, r, w] of P) { const k = Math.max(0, 1 - ((u - px) ** 2 + (v - py) ** 2) / (r * r)); a += k * k * w; top += k * k * w * (0.5 - (v - py) / r * 0.5); } const n = 0.55 * noise(u * 7, v * 7) + 0.3 * noise(u * 15, v * 15) + 0.15 * noise(u * 31, v * 31), rim = Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2.05), al = Math.min(1, a * 1.1) * Math.min(1, rim * 3) * Math.max(0, n * 1.9 - 0.35), l = 150 + 105 * Math.min(1, (a > 0 ? top / a : 0.5) * 0.9 + n * 0.35), o = (y * s + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = l; d.data[o + 3] = 255 * Math.min(1, al); }
  g.putImageData(d, 0, 0);
});

/** A cloud of sprites that each go their own way. */
export class Grains {
  constructor(n, map, additive, ground = 0) {
    this.n = n; this.next = 0; this.live = 0; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3).fill(-999); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1)); this.geo = g;
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: false }), at = pointCoord();
    // A grain is `aSize` metres across, wherever it is: the corner is moved in clip space by its size over its depth.
    m.vertexNode = Fn(() => { const c = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(pointAttribute('position', 'vec3'), 1))).toVar(); c.xy.addAssign(uv().sub(0.5).mul(pointAttribute('aSize', 'float')).mul(vec2(cameraProjectionMatrix.element(0).x, cameraProjectionMatrix.element(1).y))); return c; })(); const tint = pointAttribute('color', 'vec4'), pictured = texture(map, vec2(at.x, at.y.oneMinus()));
    // Smoke thins out where it meets the ground, so no sprite is seen cut off by it.
    const up = pointAttribute('position', 'vec3').y.add(uv().y.sub(0.5).mul(pointAttribute('aSize', 'float'))).sub(ground), soft = additive ? float(1) : smoothstep(0, pointAttribute('aSize', 'float').mul(0.30).add(0.05), up); m.colorNode = vec4(pictured.rgb.mul(tint.rgb), pictured.a.mul(tint.a).mul(soft)); this.mat = m; this.mesh = new PointSprites(g, m); this.mesh.renderOrder = additive ? 12 : 10; this.mesh.name = additive ? 'fight-sparks' : 'fight-smoke';
    this.p = Array.from({ length: n }, () => ({ life: 0 }));
  }
  put(x, y, z, vx, vy, vz, o) { const i = this.next; this.next = (i + 1) % this.n; const p = this.p[i]; p.life = p.max = o.life; p.vx = vx; p.vy = vy; p.vz = vz; p.g = o.g ?? 0; p.drag = o.drag ?? 0; p.s = o.size; p.grow = o.grow ?? 0; p.a = o.alpha ?? 1; p.r = o.color[0]; p.gr = o.color[1]; p.b = o.color[2]; p.floor = o.floor ?? -1e9; p.cool = o.cool ?? 0; p.fadeIn = o.fadeIn ?? 0; this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; }
  update(dt) {
    let live = 0; const { pos, col, size } = this;
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; if (p.life <= 0) { if (size[i]) { size[i] = 0; col[i * 4 + 3] = 0; pos[i * 3 + 1] = -999; } continue; } live++; p.life -= dt; const u = Math.max(0, p.life / p.max), k = Math.exp(-p.drag * dt), j = i * 3;
      p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; pos[j] += p.vx * dt; pos[j + 1] += p.vy * dt; pos[j + 2] += p.vz * dt; if (pos[j + 1] < p.floor) { pos[j + 1] = p.floor; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
      const in_ = p.fadeIn ? Math.min(1, (1 - u) / p.fadeIn) : 1; size[i] = (p.s + p.grow * (1 - u)) * (p.life > 0 ? 1 : 0); const q = i * 4, c = 1 - p.cool * (1 - u); col[q] = p.r; col[q + 1] = p.gr * c; col[q + 2] = p.b * c * c; col[q + 3] = p.a * in_ * Math.min(1, u * 1.8);
    }
    this.live = live; this.mesh.visible = live > 0 || this.warm; const A = this.geo.attributes; A.position.needsUpdate = A.color.needsUpdate = A.aSize.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.geo.dispose(); this.mat.dispose(); }
}

/* ------------------------------------------------------------ marks on the ground */

const RED = [0.86, 0.17, 0.09], AMBER = [1.0, 0.62, 0.16], PALE = [1.0, 0.90, 0.72];
export const MARK = { zone: RED, wall: RED, beam: RED, wave: PALE, sweep: PALE, bolt: AMBER, charge: AMBER, seeker: AMBER };

function laneSkin() {
  const u = { fill: uniform(0), color: uniform(new THREE.Vector3(...RED)), on: uniform(0), size: uniform(new THREE.Vector2(2, 6)), hit: uniform(0) }; const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const p = uv(), x = abs(p.x.sub(0.5)).mul(2), edgeW = float(0.10).div(u.size.x), edge = smoothstep(edgeW.mul(2.4).oneMinus(), edgeW.oneMinus(), x), run = p.y.mul(u.size.y);
  const chev = smoothstep(0.42, 0.5, abs(fract(run.mul(0.75).add(x.mul(0.55)).sub(time.mul(1.6))).sub(0.5)).mul(1.0)), full = step(p.y, u.fill), front = smoothstep(0.05, 0.0, abs(p.y.sub(u.fill))).mul(step(0.01, u.fill));
  const ends = smoothstep(0, 0.10, p.y).mul(smoothstep(1.0, 0.93, p.y)); const a = max(edge.mul(0.95), max(full.mul(0.34), chev.mul(0.20))).add(front.mul(0.7)).add(u.hit.mul(0.6)); m.colorNode = vec4(u.color.mul(u.hit.mul(1.4).add(1.15)), a.mul(ends).mul(u.on).clamp(0, 1)); return { m, u };
}
/** A ring of ground heaved up and running outward. */
function ringSkin() {
  const u = { color: uniform(new THREE.Vector3(...PALE)), on: uniform(0) }; const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const h = uv().y, wob = sin(uv().x.mul(160).add(time.mul(9))).mul(0.12).add(sin(uv().x.mul(61).sub(time.mul(6))).mul(0.12)); m.colorNode = vec4(u.color, pow(h.oneMinus().add(wob).clamp(0, 1), 1.6).mul(u.on).mul(0.85)); return { m, u };
}
function beamSkin(core) {
  const u = { color: uniform(new THREE.Vector3(1, 0.5, 0.2)), on: uniform(0) }; const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const near = smoothstep(0, 0.10, uv().y).oneMinus(), f = abs(dot(normalViewGeometry, positionViewDirection)), n = sin(uv().y.mul(34).sub(time.mul(46)).add(sin(uv().x.mul(12.566)).mul(1.2))).mul(0.16).add(0.84); m.colorNode = vec4(core ? mix(u.color, vec3(1), 0.75) : u.color, pow(f, core ? 1.2 : 2.4).mul(n).mul(near.mul(0.85).oneMinus()).mul(u.on).mul(core ? 0.9 : 0.6)); return { m, u };
}

/* ------------------------------------------------------------ solid things */

function lump(r, seed, detail = 1, rough = 0.3) { let g = new THREE.IcosahedronGeometry(r, detail); if (detail > 1) { g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); } const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 9.1 / r + seed) * Math.sin(v.y * 7.3 / r + seed * 2) * Math.sin(v.z * 8.7 / r + seed * 3), k = 1 + n * rough + 0.3 * rough * Math.sin(v.x * 5 / r + v.y * 4 / r); p.setXYZ(i, v.x * k, v.y * k * 0.9, v.z * k); } g.computeVertexNormals(); return g; }

/** What each kind of thing in the air is made of: [shape, colour, how rough, how metal, how much it burns, its trail]. */
export const STUFF = {
  slag: { shape: 'lump', color: 0x3a2a22, rough: 0.9, metal: 0.1, burn: [1.0, 0.34, 0.06], glow: 2.4, trail: 'fire', r: 0.30 },
  flame: { shape: 'ball', color: 0x000000, rough: 1, metal: 0, burn: [1.0, 0.46, 0.12], glow: 4.0, trail: 'fire', r: 0.26 },
  boulder: { shape: 'lump', color: 0x6d675f, rough: 0.95, metal: 0, burn: [1, 0.4, 0.1], glow: 0.0, trail: 'dust', r: 0.52 },
  scrap: { shape: 'shard', color: 0x7a6e64, rough: 0.5, metal: 0.85, burn: [1, 0.5, 0.2], glow: 0.15, trail: 'dust', r: 0.36 },
  rivet: { shape: 'rod', color: 0x8d857a, rough: 0.4, metal: 0.9, burn: [1, 0.5, 0.15], glow: 0.9, trail: 'steam', r: 0.22 },
  water: { shape: 'ball', color: 0x90a4aa, rough: 0.08, metal: 0, burn: [0.6, 0.72, 0.74], glow: 0.25, trail: 'water', r: 0.34 },
  acid: { shape: 'ball', color: 0x7f9a5a, rough: 0.1, metal: 0, burn: [0.55, 0.75, 0.25], glow: 0.7, trail: 'acid', r: 0.32 },
  tar: { shape: 'ball', color: 0x120f0c, rough: 0.15, metal: 0, burn: [1, 0.4, 0.1], glow: 0.05, trail: 'dust', r: 0.36 },
  spark: { shape: 'ball', color: 0x000000, rough: 1, metal: 0, burn: [1.0, 0.86, 0.58], glow: 4.5, trail: 'spark', r: 0.18 },
  ember: { shape: 'lump', color: 0x2a1e18, rough: 0.9, metal: 0.1, burn: [1.0, 0.42, 0.10], glow: 2.6, trail: 'fire', r: 0.30 },
  mine: { shape: 'mine', color: 0x4a4038, rough: 0.6, metal: 0.6, burn: [1.0, 0.5, 0.15], glow: 0.5, trail: 'water', r: 0.36 },
  salt: { shape: 'lump', color: 0xe6e2d6, rough: 0.6, metal: 0, burn: [1, 1, 1], glow: 0.05, trail: 'dust', r: 0.42 }
};
/** The colours of what is thrown about: [grain colour, is it bright, smoke colour]. */
const TRAIL = { fire: [[1.0, 0.45, 0.12], [0.22, 0.19, 0.17]], dust: [null, null], steam: [null, [0.86, 0.87, 0.86]], water: [[0.62, 0.70, 0.72], [0.80, 0.86, 0.88]], acid: [[0.60, 0.80, 0.30], [0.62, 0.70, 0.48]], spark: [[1.0, 0.82, 0.5], null] };

export class Fx {
  /** `light` 0..1: how bright the world is, for smoke that is not lit; `air`: the colour of its dust; `pool`: the world's lamps. */
  constructor(root, { light = 0.6, ground = 0, air = 0x9a9080, pool = null, phone = false } = {}) {
    this.root = root; this.group = new THREE.Group(); this.group.name = 'fight-fx'; this.group.userData.walkThrough = this.group.userData.noMerge = true; root.add(this.group); this.own = []; this.light = light; const c = new THREE.Color(air); this.air = [c.r, c.g, c.b].map(v => Math.sqrt(v) * (0.35 + 0.65 * light)); this.tex = [grain(), billow()];
    this.sparks = new Grains(phone ? 500 : 1100, this.tex[0], true); this.smoke = new Grains(phone ? 160 : 340, this.tex[1], false, ground); this.group.add(this.smoke.mesh, this.sparks.mesh);
    // Marks.
    this.lanes = Array.from({ length: 12 }, () => { const { m, u } = laneSkin(), g = new THREE.PlaneGeometry(1, 1, 1, 10), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; this.group.add(mesh); this.own.push(m, g); return { mesh, u, g, on: false }; });
    const wallG = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true); wallG.translate(0, 0.5, 0); this.own.push(wallG); this.rings = Array.from({ length: 5 }, () => { const { m, u } = ringSkin(), mesh = new THREE.Mesh(wallG, m); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false; this.group.add(mesh); this.own.push(m); return { mesh, u }; });
    const tubeG = new THREE.CylinderGeometry(1, 0.25, 1, 20, 6, true); tubeG.translate(0, 0.5, 0); tubeG.rotateX(Math.PI / 2); this.own.push(tubeG); this.beams = Array.from({ length: 3 }, () => { const o = beamSkin(false), i = beamSkin(true), outer = new THREE.Mesh(tubeG, o.m), inner = new THREE.Mesh(tubeG, i.m); for (const q of [outer, inner]) { q.frustumCulled = false; q.renderOrder = 11; q.visible = false; this.group.add(q); } this.own.push(o.m, i.m); return { outer, inner, uo: o.u, ui: i.u }; });
    // Things in the air: one set of shapes, one skin for each stuff.
    const G = this.shapes = { lump: lump(1, 2.1, 4), ball: new THREE.IcosahedronGeometry(1, 3), shard: lump(1, 5.3, 1).scale(1, 0.35, 0.75), rod: new THREE.CylinderGeometry(0.35, 0.5, 3.0, 10).rotateX(Math.PI / 2), mine: lump(1, 0.4, 4) }; this.own.push(...Object.values(G)); this.skins = {}; this.things = [];
    // Each is a rough lump of something: pitted and stained, and where it is hot the heat shows in thin cracks between plates of dark crust.
    for (const [k, s] of Object.entries(STUFF)) {
      const m = new MeshStandardNodeMaterial({ roughness: s.rough, metalness: s.metal }), f = max(dot(normalViewGeometry, positionViewDirection), 0), P = positionLocal, coarse = mx_noise_float(P.mul(2.3).add(4)), fine = mx_noise_float(P.mul(9)), vein = smoothstep(0.16, 0.0, abs(coarse.add(fine.mul(0.22)))), heat = smoothstep(-0.3, 0.7, mx_noise_float(P.mul(1.4).sub(7)));
      const c = new THREE.Color(s.color); m.colorNode = vec3(c.r, c.g, c.b).mul(fine.mul(0.45).add(coarse.mul(0.3)).add(0.95)); m.emissiveNode = vec3(...s.burn).mul(s.shape === 'ball' ? pow(f, 1.6).mul(0.45).add(smoothstep(0.25, -0.05, abs(mx_noise_float(P.mul(3.2).add(vec3(0, time.mul(1.7), 0))))).mul(0.9)).add(0.06) : vein.mul(1.6).add(heat.mul(0.16)).add(0.02)).mul(s.glow); this.skins[k] = m; this.own.push(m);
    }
    this.stock = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(G.lump, this.skins.slag); m.visible = false; m.castShadow = true; m.userData.free = true; this.group.add(m); return m; });
    // Broken ground.
    this.rockG = lump(1, 7.7, 2, 0.2); this.rockM = new MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 }); const ac = new THREE.Color(air).multiplyScalar(0.55), pw = positionLocal.mul(9), nz = sin(pw.x.add(sin(pw.y.mul(1.7)).mul(2))).mul(sin(pw.z.mul(1.3).add(sin(pw.x.mul(2.3))))).mul(0.5).add(0.5), fine = sin(pw.x.mul(5.1).add(pw.y.mul(3.7))).mul(sin(pw.z.mul(6.3).sub(pw.y.mul(2.9)))).mul(0.5).add(0.5); this.rockM.colorNode = vec3(ac.r, ac.g, ac.b).mul(nz.mul(0.55).add(fine.mul(0.3)).add(0.35)); this.own.push(this.rockG, this.rockM); this.rockN = phone ? 60 : 150; this.rocks = new THREE.InstancedMesh(this.rockG, this.rockM, this.rockN); this.rocks.frustumCulled = false; this.rocks.castShadow = !phone; this.rocks.receiveShadow = true; this.rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(this.rocks); this.rock = Array.from({ length: this.rockN }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: 0 })); this.rockI = 0;
    // The player's own shots.
    const shotG = new THREE.CylinderGeometry(0.030, 0.012, 1, 6); shotG.rotateX(Math.PI / 2); const shotM = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }); shotM.colorNode = vec4(vec3(1.0, 0.76, 0.40).mul(1.3), smoothstep(-0.5, 0.45, positionLocal.z)); this.own.push(shotG, shotM); this.shots = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(shotG, shotM); m.visible = false; m.frustumCulled = false; m.renderOrder = 13; this.group.add(m); return { m, t: 1, d: 1, a: new THREE.Vector3(), b: new THREE.Vector3() }; }); this.shotI = 0;
    // Spikes of rock driven up out of the ground.
    this.spikeG = new THREE.ConeGeometry(0.34, 2.4, 6, 3); const sp = this.spikeG.attributes.position; for (let i = 0; i < sp.count; i++) sp.setXYZ(i, sp.getX(i) * rnd(0.8, 1.2) + 0.12 * Math.sin(sp.getY(i) * 3), sp.getY(i), sp.getZ(i) * rnd(0.8, 1.2)); this.spikeG.computeVertexNormals(); this.spikeG.translate(0, -0.2, 0); this.own.push(this.spikeG); this.spikes = Array.from({ length: 28 }, () => { const m = new THREE.Mesh(this.spikeG, this.rockM); m.visible = false; m.castShadow = true; this.group.add(m); return { m, t: 9, y: 0, s: 1 }; }); this.spikeI = 0;
    // Pools that stay on the ground.
    this.poolU = []; this.pools = Array.from({ length: 4 }, () => { const u = { on: uniform(0), color: uniform(new THREE.Vector3(1, 0.4, 0.1)), hot: uniform(1) }; const m = new MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: 0.18, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const q = uv().sub(0.5).mul(2), r = length(q).add(sin(q.x.mul(9).add(q.y.mul(5))).mul(0.06)).add(sin(q.y.mul(11).sub(q.x.mul(4))).mul(0.05)), n = sin(q.x.mul(8).add(time)).mul(sin(q.y.mul(7).sub(time.mul(1.3)))).mul(0.5).add(0.5); m.colorNode = u.color.mul(0.35); m.emissiveNode = u.color.mul(mix(float(0.5), float(1.6), n)).mul(u.hot); m.opacityNode = smoothstep(1.0, 0.86, r).mul(u.on); const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); const mesh = new THREE.Mesh(g, m); mesh.visible = false; mesh.renderOrder = 5; this.group.add(mesh); this.own.push(m, g); return { mesh, u }; });
    this.lamps = pool ? [0, 1].map(() => pool.add({ position: new THREE.Vector3(), color: 0xffa040, intensity: 0, distance: 22, decay: 1.8, on: false })) : []; this.pool = pool; this.lampT = [0, 0]; this.lampP = [0, 0]; this.lampI = 0;
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.rockN; i++) this.rocks.setMatrixAt(i, this.zero);
  }

  /** Show one of everything far under the ground, so it is all compiled before the first blow. */
  warm(on) { this.sparks.warm = this.smoke.warm = on; const all = [...this.lanes.map(l => l.mesh), ...this.rings.map(r => r.mesh), ...this.beams.flatMap(b => [b.outer, b.inner]), ...this.shots.map(s => s.m), ...this.spikes.map(s => s.m), ...this.pools.map(p => p.mesh)]; for (const m of all) m.visible = on; const K = Object.keys(STUFF); this.stock.forEach((m, i) => { m.visible = on; const k = K[i % K.length]; m.material = this.skins[k]; m.geometry = this.shapes[STUFF[k].shape]; }); }

  flash(at, color, power, life = 0.16) { if (!this.lamps.length) return; const i = this.lampI = (this.lampI + 1) % this.lamps.length, l = this.lamps[i]; l.position.copy(at); l.color.set(color); l.on = true; this.lampT[i] = this.lampP[i] = life; l.peak = power; }
  /** Sparks thrown from a point, along `dir` if there is one. */
  spray(at, n, { speed = 7, color = [1, 0.62, 0.24], size = 0.10, life = 0.5, g = 12, dir = null, floor = -1e9, spread = 1, cool = 0.8 } = {}) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), z = rnd(-1, 1), r = Math.sqrt(1 - z * z), s = speed * rnd(0.3, 1); this.sparks.put(at.x, at.y, at.z, (r * Math.cos(a) * spread + (dir ? dir.x : 0)) * s, (z * spread + (dir ? dir.y : 0.5)) * s, (r * Math.sin(a) * spread + (dir ? dir.z : 0)) * s, { life: life * rnd(0.5, 1.2), size: size * rnd(0.6, 1.4), color, g, drag: 1.4, cool, floor }); } }
  bloom(at, color, size, life = 0.14, alpha = 1) { this.sparks.put(at.x, at.y, at.z, 0, 0, 0, { life, size, grow: size * 0.8, color, alpha }); }
  puff(at, n, { r = 0.5, size = 1.1, grow = 2.2, life = 1.1, rise = 1, out = 2, color = null, alpha = 0.55 } = {}) { const c = color ? color.map(v => v * (0.35 + 0.65 * this.light)) : this.air; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), k = rnd(0.75, 1.1); this.smoke.put(at.x + Math.cos(a) * r * Math.random(), at.y + rnd(0, 0.3), at.z + Math.sin(a) * r * Math.random(), Math.cos(a) * out * rnd(0.2, 1), rise * rnd(0.3, 1.1), Math.sin(a) * out * rnd(0.2, 1), { life: life * rnd(0.7, 1.3), size: size * rnd(0.7, 1.3), grow: grow * rnd(0.6, 1.2), color: c.map(v => v * k), alpha, drag: 2.0, fadeIn: 0.12 }); } }
  chunks(at, n, { speed = 5, size = 0.10, up = 1, r = 0.6, floor = at.y } = {}) { for (let i = 0; i < n; i++) { const k = this.rock[this.rockI = (this.rockI + 1) % this.rockN], a = rnd(0, 6.283), s = speed * rnd(0.3, 1); k.life = rnd(1.2, 2.4); k.p.set(at.x + Math.cos(a) * r * Math.random(), at.y + 0.1, at.z + Math.sin(a) * r * Math.random()); k.v.set(Math.cos(a) * s * 0.7, s * up * rnd(0.6, 1.3), Math.sin(a) * s * 0.7); k.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); k.s = size * (0.25 + 1.5 * Math.random() ** 3); k.floor = floor; } }
  trail(kind, at, k = 1) { const t = TRAIL[kind] || TRAIL.dust; if (t[0]) this.sparks.put(at.x + rnd(-0.1, 0.1), at.y + rnd(-0.1, 0.1), at.z + rnd(-0.1, 0.1), rnd(-0.6, 0.6), rnd(-0.3, 1.0), rnd(-0.6, 0.6), { life: rnd(0.18, 0.42), size: 0.55 * k * rnd(0.6, 1.2), color: t[0], alpha: 0.75, cool: 0.7 }); if (Math.random() < 0.4) this.puff(at, 1, { r: 0.1, size: 0.4 * k, grow: 0.9 * k, life: 0.6, rise: 0.4, out: 0.3, color: t[1], alpha: 0.32 }); }
  /** A blow on the ground. */
  slam(at, r, { fire = false, floor = at.y } = {}) { this.puff(at, Math.round(10 + r * 6), { r, size: 1.3, grow: 3.0, life: 1.4, rise: 1.8, out: 4.5, alpha: 0.6 }); this.chunks(at, Math.round(14 + r * 10), { speed: 6.5, size: 0.12, r, floor }); this.spray(at, 16, { speed: 8, size: 0.09, floor, color: fire ? [1, 0.45, 0.12] : [1, 0.72, 0.42] }); if (fire) { this.bloom(at, [1, 0.5, 0.16], 3.4, 0.2); this.flash(at, 0xff7a2a, 26, 0.3); } }
  shot(from, to) { const s = this.shots[this.shotI = (this.shotI + 1) % this.shots.length]; s.a.copy(from); s.b.copy(to); s.t = 0; s.d = Math.max(0.02, from.distanceTo(to) / 95); s.m.visible = true; }
  thing(look) { const s = STUFF[look] || STUFF.slag, m = this.stock.find(o => o.userData.free); if (!m) return null; m.userData.free = false; m.visible = true; m.geometry = this.shapes[s.shape]; m.material = this.skins[STUFF[look] ? look : 'slag']; m.scale.setScalar(s.r); m.userData.stuff = s; m.rotation.set(rnd(0, 6), rnd(0, 6), 0); return m; }
  free(m) { if (m) { m.visible = false; m.userData.free = true; } }
  spike(at, s) { const k = this.spikes[this.spikeI = (this.spikeI + 1) % this.spikes.length]; k.t = 0; k.s = s; k.y = at.y; k.m.visible = true; k.m.position.copy(at); k.m.rotation.set(rnd(-0.3, 0.3), rnd(0, 6), rnd(-0.3, 0.3)); k.m.scale.setScalar(s); }

  update(dt) {
    this.sparks.update(dt); this.smoke.update(dt); let any = false; const one = this.v;
    for (let i = 0; i < this.rockN; i++) { const k = this.rock[i]; if (k.life <= 0) { if (k.s) { k.s = 0; this.rocks.setMatrixAt(i, this.zero); any = true; } continue; } any = true; k.life -= dt; k.v.y -= 14 * dt; k.p.addScaledVector(k.v, dt); if (k.p.y < k.floor + k.s * 0.4) { k.p.y = k.floor + k.s * 0.4; k.v.y *= -0.32; k.v.x *= 0.65; k.v.z *= 0.65; k.w.multiplyScalar(0.6); } const w = k.w.length() * dt; if (w > 1e-4) k.q.premultiply(this.q.setFromAxisAngle(one.copy(k.w).normalize(), w)); const s = k.s * Math.min(1, k.life * 3); this.rocks.setMatrixAt(i, this.m4.compose(k.p, k.q, one.set(s, s, s))); }
    if (any) this.rocks.instanceMatrix.needsUpdate = true;
    for (const s of this.shots) if (s.m.visible && s.t < 1) { s.t = Math.min(1, s.t + dt / s.d); s.m.position.lerpVectors(s.a, s.b, s.t); s.m.lookAt(s.b); const L = Math.min(2.6, s.a.distanceTo(s.b) * 0.5); s.m.scale.set(1, 1, L); if (s.t >= 1) s.m.visible = false; }
    for (const k of this.spikes) if (k.m.visible) { k.t += dt; const u = k.t < 0.09 ? k.t / 0.09 : k.t < 0.55 ? 1 : Math.max(0, 1 - (k.t - 0.55) / 0.35); k.m.position.y = k.y + (u * 1.9 - 1.6) * k.s * 0.62; if (k.t > 0.95) k.m.visible = false; }
    this.lamps.forEach((l, i) => { if (this.lampT[i] > 0) { this.lampT[i] = Math.max(0, this.lampT[i] - dt); const u = this.lampT[i] / this.lampP[i]; l.intensity = l.peak * u * u; l.on = u > 0; } });
  }
  dispose() { this.group.removeFromParent(); this.sparks.dispose(); this.smoke.dispose(); this.own.forEach(o => o.dispose?.()); this.rocks.dispose(); this.tex.forEach(t => t.dispose()); for (const l of this.lamps) this.pool.remove(l); }
}
