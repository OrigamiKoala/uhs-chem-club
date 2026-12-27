/**
 * quicklight/ground.js — What the refinery stands on, wet from the storm.
 *
 *   THE LAVA    ropy pahoehoe, broken to clinker in patches, rusted where steam has altered it, grey ash in its hollows; rain lies in the folds.
 *   THE YARD    crushed basalt rolled flat, oil soaked into it, puddles in the wheel ruts; cinder and earth banked over the bunkers; the bund's silt.
 *   THE PAVING  hardstanding cast in bays and sawn: scrubbed pale where feet go, black where the racks drip, a drain down one side, and standing water in
 *               every place it has sunk. The water shows the plant overhead, drawn again from under it (`gpu/mirror.js`); without a mirror, the sky.
 *
 * Each picture is in world metres. The meshes carry `kind`, four numbers a vertex that say what lies there (`terrain.js`).
 */

import * as THREE from 'three';
import {
  Fn, If, cross, dFdx, dFdy, float, vec2, vec3, vec4, attribute, texture, positionWorld, cameraPosition, cameraViewMatrix, normalize, dot, max, mix, smoothstep, clamp, length, reflect, abs, fract, fwidth, min, uniform, select
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, weatherFbm } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { skyLight, qlAir } from './atmosphere.js';

/** How far a face really looks up, whatever its smoothed normal says: a cut bank is a wall though its corners are shared with the ground above. */
const facing = P => abs(normalize(cross(dFdx(P), dFdy(P))));
const slope = n => n.xy.mul(2.0).sub(1.0);
const lean = (n, t) => normalize(n.add(cameraViewMatrix.mul(vec4(t.x, 0.0, t.y, 0.0)).xyz));

/** The water's own light: the plant and the sky in it, by how flat the eye looks along it. `ruffle` is the wind on it. */
function shine(mirror, P, V, ruffle, far) {
  const F = float(0.021).add(float(0.979).mul(float(1).sub(clamp(V.y, 0, 1)).pow(5)));
  const r = reflect(V.negate(), normalize(vec3(ruffle.x, 1, ruffle.y))), up = normalize(vec3(r.x, max(r.y, 0.03), r.z));
  const sky = mix(qlAir(up), skyLight(up, 2), smoothstep(0.02, 0.2, up.y));
  // With no mirror (`lib/lite.js`) the plant stands in the water as a dark skyline, uneven as racks and columns are; only a steep look finds the sky.
  if (!mirror) { const top = weatherNoise(normalize(vec2(up.x, up.z).add(1e-4)).mul(9)).mul(0.42).add(0.12); return mix(vec3(0.075, 0.077, 0.080), sky, smoothstep(top.sub(0.03), top.add(0.03), up.y)).mul(F); }
  // The mirror lies at one height: a puddle on another shows the sky alone.
  const on = smoothstep(0.30, 0.12, abs(P.y.sub(mirror.level)));
  return mix(sky, mirror.light(vec2(ruffle.x.mul(0.35), ruffle.y.mul(0.7)), smoothstep(12, 60, far).mul(1.6).add(0.4)), on).mul(F);
}

function ground(key, mean, look, mirror) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.userData.skinMean = mean;
  let S = null;
  const at = () => S || (S = look());
  return addPatch(m, {
    key: `ql-${key}${mirror ? ':m' : ''}`,
    setup() { S = null; },
    color: c => vec4(at().colour, c.a),
    roughness: () => at().rough,
    normal: n => lean(n, at().tilt),
    // What the water shows is `emissive` below, not the sky's plain reflection as well.
    indirect: () => ({ specular: float(1).sub(at().pool).mul(at().sheen ?? 1) }),
    emissive: () => { const s = at(); return Fn(() => { const o = vec3(0).toVar(); If(s.pool.greaterThan(0.01), () => { o.assign(shine(mirror, s.P, s.V, s.ruffle, s.far).mul(s.pool)); }); return o; })(); }
  });
}

const eye = () => { const P = positionWorld, V = cameraPosition.sub(P).toVar('qeV'), far = length(V).toVar('qeF'); V.divAssign(far); return { P, V, far }; };
/** The wind on standing water, a few millimetres. */
const wind = w => vec2(weatherNoise(w.mul(7.0)).sub(0.5), weatherNoise(w.mul(7.0).add(19)).sub(0.5)).mul(0.012);

export function lavaMaterial({ mirror = null } = {}) {
  const ac = texture(picture('ropes_c')), an = texture(picture('ropes_n')), bc = texture(picture('clink_c')), bn = texture(picture('clink_n'));
  return ground('lava', 0x4a4847, () => {
    const { P, V, far } = eye(), N = surfaceNormalWorld().toVar('lvN'), K = attribute('kind', 'vec4').toVar('lvK');
    const face = facing(P).toVar('lvU'), rise = face.y, flat = rise.greaterThan(0.55), w = select(flat, P.xz, select(face.x.greaterThan(face.z), P.zy, P.xy)).toVar('lvW');
    const wide = smoothstep(35, 150, far).toVar('lvWide'), f = weatherFbm(P.xz.mul(0.13)).toVar('lvF'), g = weatherFbm(P.xz.mul(1.1).add(7)).toVar('lvG');
    // Two readings of each: at its own size underfoot, and five times as large beyond, so neither repeats across the field.
    const t = vec2(w.x.mul(0.8).add(w.y.mul(0.6)), w.y.mul(0.8).sub(w.x.mul(0.6)));
    const a = mix(ac.sample(w.div(5)).rgb, ac.sample(t.div(31)).rgb, wide.mul(0.75)).toVar('lvA'), ah = mix(an.sample(w.div(5)), an.sample(t.div(31)), wide.mul(0.75)).toVar('lvAn');
    const b = mix(bc.sample(w.div(2.5)).rgb, bc.sample(t.div(17)).rgb, wide.mul(0.75)).toVar('lvB'), bh = mix(bn.sample(w.div(2.5)), bn.sample(t.div(17)), wide.mul(0.75)).toVar('lvBn');
    const k = smoothstep(0.38, 0.62, K.y.add(bh.b.sub(ah.b).mul(0.55)).add(g.sub(0.5).mul(0.5))).toVar('lvM');
    const n = mix(slope(ah).mul(1.5), slope(bh).mul(1.2), k).toVar('lvT'), h = mix(ah.b, bh.b, k).toVar('lvH');
    const c = mix(a.mul(1.35), b.mul(1.25), k).toVar('lvC');
    c.assign(mix(c, c.mul(vec3(2.1, 1.12, 0.66)), K.z.mul(smoothstep(0.35, 0.65, g.mul(0.6).add(f.mul(0.4))))));
    // Ash and grit washed into the folds.
    c.assign(mix(c, vec3(0.135, 0.128, 0.118).mul(g.mul(0.5).add(0.75)), K.w.mul(smoothstep(0.6, 0.2, h)).mul(0.75)));
    // Lichen, pale and grey-green, on the oldest tops.
    c.assign(mix(c, vec3(0.20, 0.21, 0.165), smoothstep(0.60, 0.76, weatherFbm(P.xz.mul(2.9).add(31))).mul(smoothstep(0.45, 0.62, f)).mul(smoothstep(0.7, 0.95, N.y)).mul(0.5)));
    const damp = smoothstep(0.34, 0.62, f.mul(0.7).add(g.mul(0.3))).mul(smoothstep(0.3, 0.8, N.y)).toVar('lvD');
    const pool = smoothstep(0.02, 0.06, f.mul(0.55).add(K.w.mul(0.16)).sub(h.mul(0.35)).sub(0.29)).mul(smoothstep(0.975, 0.995, N.y.min(rise))).mul(smoothstep(140, 60, far)).toVar('lvP');
    c.mulAssign(mix(float(0.66), float(0.42), damp)); c.mulAssign(K.x); c.assign(mix(c, c.mul(0.35), pool));
    return { P, V, far, colour: c, rough: mix(mix(mix(float(0.9), float(0.55), damp), float(1), smoothstep(10, 60, far)), float(0.05), pool), tilt: n.mul(float(1).sub(pool)).mul(select(flat, float(1), float(0.6))), pool, ruffle: wind(P.xz), sheen: mix(float(0.75), float(0.12), smoothstep(6, 70, far)) };
  }, mirror);
}

export function yardMaterial({ mirror = null } = {}) {
  const ac = texture(picture('gravel_c')), an = texture(picture('gravel_n')), bc = texture(picture('clink_c')), bn = texture(picture('clink_n')), tc = texture(picture('tar_c')), tn = texture(picture('tar_n'));
  return ground('yard', 0x62605e, () => {
    const { P, V, far } = eye(), N = surfaceNormalWorld().toVar('ydN'), face = facing(P).toVar('grU'), rise = face.y, up = rise.greaterThan(0.55), w = select(up, P.xz, select(face.x.greaterThan(face.z), P.zy, P.xy)).toVar('ydW'), K = attribute('kind', 'vec4').toVar('ydK'), f = weatherFbm(w.mul(0.17).add(3)).toVar('ydF'), g = weatherFbm(w.mul(1.3)).toVar('ydG');
    const t = vec2(w.x.mul(0.8).add(w.y.mul(0.6)), w.y.mul(0.8).sub(w.x.mul(0.6))), q = smoothstep(0.42, 0.58, weatherNoise(w.mul(0.45))).toVar();
    const a = mix(ac.sample(w.div(2)).rgb, ac.sample(t.div(2.3)).rgb, q).toVar('ydA'), ah = mix(an.sample(w.div(2)), an.sample(t.div(2.3)), q).toVar('ydAn');
    // Where lorries have gone round it is rolled into tar; over the bunkers it is cinder.
    const road = smoothstep(0.50, 0.58, weatherFbm(w.mul(0.06).add(12)).add(g.sub(0.5).mul(0.10)).add(ah.b.sub(0.5).mul(-0.10))).mul(float(1).sub(K.y)).toVar('ydR');
    const e = max(select(up, float(0), float(0.8)), smoothstep(0.4, 0.6, K.y.add(g.sub(0.5).mul(0.3)))).toVar('ydE'), bh = bn.sample(w.div(2.5)).toVar('ydBn'), th = tn.sample(t.div(3)).toVar('ydTn');
    const c = mix(mix(a.mul(vec3(1.10, 1.06, 1.0)), tc.sample(t.div(3)).rgb.mul(1.3), road.mul(0.85)), bc.sample(w.div(2.5)).rgb.mul(vec3(1.9, 1.62, 1.34)), e).toVar('ydC');
    // Wiry growth on the heaps.
    c.assign(mix(c, vec3(0.085, 0.090, 0.040), smoothstep(0.55, 0.68, weatherFbm(w.mul(3.7).add(5))).mul(smoothstep(0.42, 0.6, f)).mul(e).mul(0.7)));
    const oil = smoothstep(0.45, 0.75, K.z.mul(0.75).add(g.sub(0.5).mul(0.7))).mul(float(1).sub(e)).toVar('ydO');
    c.mulAssign(mix(vec3(1), vec3(0.42, 0.39, 0.37), oil));
    c.assign(mix(c, vec3(0.088, 0.076, 0.058).mul(g.mul(0.6).add(0.7)), K.w.mul(smoothstep(0.35, 0.7, f.add(g.mul(0.3)))).mul(0.8)));
    const h = mix(mix(ah.b, th.b, road.mul(0.8)), bh.b, e).toVar('ydH'), damp = smoothstep(0.32, 0.55, f.mul(0.75).add(g.mul(0.25))).toVar('ydD');
    const pool = smoothstep(0.0, 0.035, f.add(K.w.mul(0.08)).sub(h.mul(0.16)).sub(0.475)).mul(float(1).sub(e)).mul(smoothstep(0.98, 0.997, N.y.min(rise))).toVar('ydP');
    c.mulAssign(mix(float(1), float(0.62), damp)); c.mulAssign(K.x); c.assign(mix(c, c.mul(0.42).add(vec3(0.006, 0.005, 0.003)), pool));
    const n = mix(mix(slope(ah).mul(1.1), slope(th), road.mul(0.8)), slope(bh).mul(1.2), e);
    return { P, V, far, colour: c, rough: mix(mix(float(0.92), float(0.46), damp), float(0.05), pool), tilt: n.mul(float(1).sub(pool)), pool, ruffle: wind(w) };
  }, mirror);
}

/** `pitch` the bay (m) and where the grid of joints starts. */
export function pavingMaterial({ mirror = null, pitch = 6, offset = [1.5, 2.5] } = {}) {
  const ac = texture(picture('slab_c')), an = texture(picture('slab_n')), off = uniform(new THREE.Vector2(...offset));
  return ground('paving', 0x7b7974, () => {
    const { P, V, far } = eye(), N = surfaceNormalWorld().toVar('pvN'), face = facing(P).toVar('grU'), rise = face.y, up = rise.greaterThan(0.55), w = select(up, P.xz, select(face.x.greaterThan(face.z), P.zy, P.xy)).toVar('pvW'), K = attribute('kind', 'vec4').toVar('pvK'), f = weatherFbm(w.mul(0.31).add(8)).toVar('pvF'), g = weatherFbm(w.mul(2.3)).toVar('pvG');
    // Each bay was cast on its own day: a shade apart, and its own piece of the picture.
    const q = w.add(off).div(pitch).toVar(), cell = q.floor(), own = weatherNoise(cell.mul(3.17).add(0.5)).toVar('pvO');
    const a = ac.sample(w.div(3).add(vec2(own.mul(7), own.mul(3)))).rgb.toVar('pvA'), ah = an.sample(w.div(3).add(vec2(own.mul(7), own.mul(3)))).toVar('pvAn');
    // The joint: 8 mm, spalled in places, a tar fill, dirt either side; and it fades before it can shimmer.
    const d = float(0.5).sub(abs(fract(q).sub(0.5))).mul(pitch).toVar(), fw = max(fwidth(w), vec2(1e-4)).toVar(), wob = weatherNoise(w.mul(5.1)).sub(0.45).mul(0.02).max(0).add(0.005);
    const line = vec2(1).sub(smoothstep(vec2(wob), vec2(wob).add(fw.mul(1.2)), d)).mul(clamp(vec2(0.03).div(fw), 0, 1)).toVar(), cut = max(line.x, line.y).toVar('pvJ'), near = min(d.x, d.y).toVar();
    // Cracks run where a bay has settled.
    const crack = smoothstep(0.022, 0.006, abs(weatherFbm(w.mul(0.62).add(own.mul(9))).sub(0.5))).mul(smoothstep(0.55, 0.7, own)).mul(smoothstep(40, 15, far)).toVar('pvX');
    const c = a.mul(own.mul(0.35).add(0.92)).mul(vec3(1.03, 1.0, 0.95)).toVar('pvC');
    c.mulAssign(K.z.mul(0.28).add(0.92));
    const oil = smoothstep(0.42, 0.72, K.y.mul(0.7).add(g.sub(0.45).mul(0.8))).toVar('pvL');
    c.mulAssign(mix(vec3(1), vec3(0.36, 0.33, 0.31), oil)); c.mulAssign(near.div(-0.09).exp().mul(-0.28).add(1));
    c.assign(mix(c, vec3(0.020), max(cut, crack.mul(0.8))));
    // Rust washed off the racks along the drain.
    c.assign(mix(c, c.mul(vec3(1.25, 0.86, 0.62)), smoothstep(0.52, 0.72, g).mul(smoothstep(0.62, 0.4, K.z)).mul(0.5)));
    c.assign(mix(c, vec3(0.032, 0.030, 0.027), K.w.mul(0.72)));
    const damp = smoothstep(0.30, 0.50, f.mul(0.8).add(g.mul(0.2)).add(K.w.mul(0.3)).sub(K.z.mul(0.04))).toVar('pvD');
    // Water stands where the slab has sunk: against the drain, and in the middle of old bays.
    const pool = smoothstep(0.0, 0.03, f.add(K.w.mul(0.10)).add(own.mul(0.05)).sub(ah.b.mul(0.10)).sub(0.475)).mul(smoothstep(0.985, 0.998, N.y.min(rise))).toVar('pvP');
    c.mulAssign(mix(float(1), float(0.58), damp)); c.mulAssign(K.x); c.assign(mix(c, c.mul(0.5), pool));
    const n = slope(ah).mul(1.1);
    return { P, V, far, colour: c, rough: mix(mix(mix(float(0.88), float(0.5), oil), float(0.34), damp), float(0.04), pool), tilt: n.mul(float(1).sub(pool)), pool, ruffle: wind(w) };
  }, mirror);
}
