/**
 * cinderhalo/skin.js — Cinder Halo's surfaces: the ground, and the scanned skins its works are built in (`scan/skin.js`).
 *
 *   THE GROUND  is silver ash over black cinder, each showing where the other has blown away; on a slope the rock under them stands out in beds, dark scoria
 *               and pale tuff by turns, as the impacts laid them; people's boots have marked the way.
 *   THE GLASS   is the great crater's floor: rock the reactor's heat melted, set black-green and glossy, crazed as it cooled, frothed along the cracks, ash
 *               blown over it in drifts. What stands on it is seen in it (`gpu/mirror.js`).
 *   THE WORKS   are cast concrete and painted steel, rusted where the paint is off, ash on whatever faces up.
 */

import * as THREE from 'three';
import {
  Fn, If, float, vec2, vec3, vec4, texture, positionWorld, cameraViewMatrix, normalize, max, abs, smoothstep, mix, clamp,
  dFdx, dFdy, cameraPosition, length, reflect
} from 'three/tsl';
import { wardrobe } from '../scan/skin.js';
import { laidOn } from '../scan/laid.js';
import { weathering } from '../scan/wear.js';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise, optionalAttribute } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { skyLight, chAir } from './atmosphere.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  ash: 3.2, cinder: 1.8, stone: 3.6, cast: 2, forms: 2, floor: 3, spall: 2, paint: 2.2, worn: 2.2, rust: 2.2, plate: 2, tread: 0.5, sheet: 2.7, profile: 2, clad: 2, lead: 1.2, tiles: 1.2,
  'quicklight:jacket': 3.6, props: 1
};
/** The mean colour of each (sRGB hex), for the light bake's bounce and the 3D Off map. */
export const SKIN_MEAN = {
  ash: 0x8b8a8a, cinder: 0x413f3e, stone: 0x615f5c, cast: 0x9a9995, forms: 0x7c7b78, floor: 0x7d7c78, spall: 0x6f6c68, paint: 0xc3c2c1, worn: 0xa19894, rust: 0x5e473b, plate: 0x767778,
  tread: 0x666767, sheet: 0x868584, profile: 0x999999, clad: 0x929291, lead: 0x6b6d70, tiles: 0xbebeb8, 'quicklight:jacket': 0xb7b8b8, props: 0x5a524a
};
export const wearSkin = wardrobe({ key: 'ch-skin', picture, metres: SKIN_METRES, mean: SKIN_MEAN });

/** Ash: what the wind leaves on whatever faces up. */
const DUST = vec3(0.232, 0.228, 0.222);
export const applyWear = weathering({ key: 'ch-wear', dust: DUST });

const laid = laidOn(picture);

/** The light in the glass: the works and the sky, by how flat the eye looks along it. */
function shine(mirror, P, V, tilt, rough) {
  const F = float(0.045).add(float(0.955).mul(float(1.0).sub(clamp(V.y, 0.0, 1.0)).pow(5.0)));
  const r = reflect(V.negate(), normalize(vec3(tilt.x, 1.0, tilt.y))), up = normalize(vec3(r.x, max(r.y, 0.03), r.z));
  const sky = mix(chAir(up), skyLight(up, 2), smoothstep(0.02, 0.2, up.y));
  // With no mirror the crater's rim and the wrecked reactor stand in it as a dark skyline; only a steeper look finds the sky.
  if (!mirror) { const top = weatherNoise(normalize(vec2(up.x, up.z).add(1e-4)).mul(5.0)).mul(0.24).add(0.34); return mix(vec3(0.085, 0.084, 0.082), sky, smoothstep(top.sub(0.03), top.add(0.03), up.y)).mul(F); }
  return mirror.light(vec2(tilt.x.mul(0.22), tilt.y.mul(0.4)), rough.mul(5.0).add(0.3)).mul(F);
}

/**
 * The ground. The mesh carries `lay`: how trodden (x), how shut in by what stands beside it (y), how much ash lies there (z), how far it was melted (w).
 */
export function groundMaterial({ mirror = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  // Asked for now, not when the shader is built: `fetchSkins` fetches what has been asked for.
  const an = texture(picture('ash_n')), bc = texture(picture('cinder_c')), bn = texture(picture('cinder_n')), pn = texture(picture('prints_n')), gn = texture(picture('glass_n'));
  m.userData.skin = 'ash'; m.userData.skinMean = 0x6b6968;
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, lay = optionalAttribute('lay', 'vec4', vec4(0.0, 0.0, 0.5, 0.0)).toVar('gdL'), q = P.xz, dP = dFdx(P).toVar('gdX'), eP = dFdy(P).toVar('gdY'), dx = dP.xz, dy = eP.xz;
    const V = cameraPosition.sub(P).toVar('gdV'), dist = length(V).toVar('gdD'); V.divAssign(dist);
    const far = smoothstep(28.0, 110.0, dist).toVar('gdF');
    const big = weatherNoise(q.mul(0.061).add(2.7)).toVar('gdB'), mid = weatherNoise(q.mul(0.31).add(9.1)).toVar('gdM'), fine = weatherNoise(q.mul(1.9).add(4.3)).toVar('gdS');
    // Each picture is read twice, turned, so its tile does not show: more of the wide reading far off.
    const turn = v => vec2(v.x.mul(0.8).add(v.y.mul(0.6)), v.x.mul(-0.6).add(v.y.mul(0.8)));
    const w2 = mix(smoothstep(0.38, 0.62, mid).mul(0.6), 0.72, far).toVar('gdW2');
    const read = (T, per, wide = 0.37) => { const u = q.mul(per), v = turn(q).mul(per * wide).add(vec2(0.37, 0.11)); return mix(T.sample(u).grad(dx.mul(per), dy.mul(per)).rgb, T.sample(v).grad(turn(dx).mul(per * wide), turn(dy).mul(per * wide)).rgb, w2).toVar(); };
    const aN = read(an, 1 / SKIN_METRES.ash), bC = read(bc, 1 / SKIN_METRES.cinder, 0.43), bN = read(bn, 1 / SKIN_METRES.cinder, 0.43);
    // Ash is one grey: its colour is worked out from its relief (sixteen pictures is all a WebGPU shader may read, and the light, the air and the occlusion take eight).
    const aC = vec3(0.262, 0.257, 0.250).mul(aN.b.mul(0.42).add(0.79)).toVar('gdAc'), nw = surfaceNormalWorld().toVar('gdU');
    // Ash lies in the stones' hollows: a drift of it ends pebble by pebble. A slope sheds it.
    const lie = clamp(lay.z.add(big.sub(0.5).mul(0.75)).add(mid.sub(0.5).mul(0.55)).add(fine.sub(0.5).mul(0.16)).sub(smoothstep(0.95, 0.74, nw.y).mul(0.42)), 0.0, 1.0);
    const kA = smoothstep(-0.13, 0.13, lie.sub(0.5).mul(1.7).add(aN.b.sub(0.5).mul(0.35)).sub(bN.b.sub(0.5).mul(0.75))).toVar('gdA');
    const c = mix(bC.mul(1.12), aC, kA).toVar('gdC'), n = mix(bN.xy, aN.xy, kA).mul(2.0).sub(1.0).toVar('gdN'), rough = mix(float(0.90), float(0.97), kA).toVar('gdR');
    // Far off the pebbles are smaller than a dot: the two colours run together.
    c.assign(mix(c, mix(bC, aC, lie), far.mul(0.6)));
    // Boots: the way is trodden finer and darker, prints lying in the ash.
    const tread = smoothstep(0.10, 0.75, lay.x.add(mid.sub(0.5).mul(0.35))).toVar('gdT');
    If(tread.greaterThan(0.01).and(dist.lessThan(60.0)), () => {
      const u = vec2(q.x.div(1.55), q.y.div(3.1)), v = turn(q).mul(vec2(1 / 1.55, 1 / 3.1)).add(vec2(0.31, 0.57)), h = smoothstep(0.44, 0.56, weatherNoise(q.mul(0.23).add(31.0)));
      const p = mix(pn.sample(u).grad(dx.div(vec2(1.55, 3.1)), dy.div(vec2(1.55, 3.1))).rgb, pn.sample(v).grad(turn(dx).div(vec2(1.55, 3.1)), turn(dy).div(vec2(1.55, 3.1))).rgb, h).toVar();
      const k = tread.mul(kA.mul(0.75).add(0.25)); n.assign(mix(n, p.xy.mul(2.0).sub(1.0).mul(1.25), k)); c.mulAssign(mix(float(1.0), smoothstep(0.20, 0.62, p.b).mul(0.36).add(0.68), k));
    });
    c.mulAssign(big.mul(0.26).add(mid.mul(0.18)).add(fine.mul(0.08)).add(0.74));
    // Where it is steep the rock stands out, in beds.
    const steep = smoothstep(0.885, 0.70, nw.y.add(fine.sub(0.5).mul(0.14)).add(mid.sub(0.5).mul(0.10))).toVar('gdP'), t3 = vec3(n.x, 0.0, n.y.negate()).toVar('gdN3');
    If(steep.greaterThan(0.01), () => {
      const s = laid('stone', P, nw, 1 / SKIN_METRES.stone, dP, eP);
      const w = P.y.add(big.sub(0.5).mul(3.0)).add(mid.sub(0.5).mul(0.7)).toVar(), thick = weatherNoise(vec2(w.mul(0.62), 5.3)).toVar(), thin = weatherNoise(vec2(w.mul(3.4), 11.7)).toVar();
      const tone = mix(float(0.52), float(1.95), smoothstep(0.34, 0.68, thick.mul(0.68).add(thin.mul(0.32)))).toVar();
      const rock = s.c.mul(tone).mul(mix(vec3(1.0, 0.985, 0.96), vec3(1.05, 1.0, 0.93), smoothstep(0.9, 1.9, tone))).toVar();
      // Rust weeps from the iron in the dark beds.
      const side = q.x.add(q.y), run = weatherNoise(vec2(side.mul(0.7), P.y.mul(0.12))).mul(0.6).add(weatherNoise(vec2(side.mul(2.9), P.y.mul(0.3))).mul(0.4));
      rock.assign(mix(rock, rock.mul(vec3(1.35, 0.94, 0.66)), smoothstep(0.58, 0.80, run).mul(0.55)));
      // Ash caught on every ledge of it.
      const caught = smoothstep(0.62, 0.90, nw.y.add(s.b.sub(0.5).mul(0.55)).add(fine.sub(0.5).mul(0.2))); rock.assign(mix(rock, aC.mul(0.82), caught.mul(0.8)));
      c.assign(mix(c, rock, steep)); t3.assign(mix(t3, s.t.mul(1.15), steep)); rough.assign(mix(rough, float(0.90), steep));
    });
    // The glass.
    const pool = float(0.0).toVar('gdG'), tilt = vec2(0.0).toVar('gdI'), gloss = float(0.0).toVar('gdO');
    If(lay.w.greaterThan(0.01), () => {
      const g = gn.sample(q.div(6.0)).grad(dx.div(6.0), dy.div(6.0)).rgb.toVar(), g2 = gn.sample(turn(q).div(2.3).add(0.41)).grad(turn(dx).div(2.3), turn(dy).div(2.3)).rgb.toVar();
      const crack = max(smoothstep(0.35, 0.75, g.b), smoothstep(0.42, 0.85, g2.b).mul(0.42)).toVar(), melt = smoothstep(0.30, 0.62, lay.w.add(mid.sub(0.5).mul(0.5)).add(fine.sub(0.5).mul(0.2)).sub(aN.b.sub(0.5).mul(0.2))).toVar();
      const flow = weatherNoise(vec2(q.x.mul(0.35).add(mid.mul(2.0)), q.y.mul(0.35).sub(big.mul(3.0)))).toVar();
      const body = mix(vec3(0.0085, 0.0125, 0.0100), vec3(0.030, 0.042, 0.031), smoothstep(0.35, 0.85, flow)), froth = vec3(0.125, 0.128, 0.115).mul(fine.mul(0.5).add(0.7));
      // Ash blown over it in long low drifts, and scoured off again.
      const drift = smoothstep(0.50, 0.70, weatherNoise(vec2(q.x.mul(0.10).add(q.y.mul(0.05)), q.y.mul(0.26).sub(q.x.mul(0.11)).add(8.0))).mul(0.62).add(fine.mul(0.16)).add(mid.mul(0.22)).add(g.b.sub(0.4).mul(0.16)).add(lay.x.mul(0.16)).add(lay.y.mul(0.20))).toVar();
      c.assign(mix(c, mix(mix(body, froth, crack.mul(0.8)), c.mul(0.80), drift), melt)); rough.assign(mix(rough, mix(mix(float(0.07), float(0.55), crack), float(0.95), drift), melt));
      const f = float(1.0).sub(drift).mul(melt).toVar(); pool.assign(f.mul(float(1.0).sub(crack.mul(0.85))).mul(smoothstep(0.985, 0.998, nw.y)).mul(smoothstep(0.35, 0.06, abs(P.y.add(15.0))))); gloss.assign(crack.mul(0.35).add(flow.mul(0.10)).add(far.mul(0.2)));
      tilt.assign(g.xy.mul(2.0).sub(1.0).mul(0.16).add(vec2(weatherNoise(q.mul(1.1)).sub(0.5), weatherNoise(q.mul(1.1).add(19.0)).sub(0.5)).mul(0.045)));
      t3.assign(mix(t3, vec3(g.x.mul(2.0).sub(1.0), 0.0, g.y.mul(2.0).sub(1.0).negate()).mul(0.5), f));
    });
    // Up the wall it ran down in, the glass is dull and dark: only the floor of it lies level enough to be a mirror.
    c.mulAssign(float(1.0).sub(lay.y.mul(0.34)));
    return { P, V, c, rough, t: t3.mul(mix(float(0.95), float(0.40), far)), pool, tilt, gloss, shut: lay.y };
  })());
  return addPatch(m, {
    key: `ch-ground${mirror ? ':m' : ''}`, share: '',
    setup() { S = null; },
    color: c => vec4(at().c.mul(c.rgb), c.a),
    roughness: () => at().rough,
    // What the glass shows is `emissive` below, not the sky's plain reflection as well.
    indirect: () => ({ diffuse: float(1.0).sub(at().shut.mul(0.62)), specular: float(1.0).sub(at().pool).mul(float(1.0).sub(at().shut.mul(0.6))).mul(0.8) }),
    normal: n => normalize(n.add(cameraViewMatrix.mul(vec4(at().t, 0.0)).xyz)),
    emissive: () => { const s = at(); return Fn(() => { const o = vec3(0.0).toVar(); If(s.pool.greaterThan(0.01), () => { o.assign(shine(mirror, s.P, s.V, s.tilt, s.gloss).mul(s.pool)); }); return o; })(); }
  });
}

/** Loose stone: the crater walls' rock on a scanned shape. `tone` its share of light: the beds are dark and pale by turns. */
export function stoneMaterial(tone = 1) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(tone, tone * 0.99, tone * 0.965), roughness: 1, metalness: 0 });
  return applyWear(wearSkin(m, 'stone', { scale: 0.5, bump: 1.2, rough: [0.1, 0.85], drift: 0.25 }), { drift: 0.2, dust: 0.72 });
}

/** The pad's painted rings and arrow, half scoured off by the ships that have stood on it, and the burn under them. The arrow points at the works. */
export function applyPadPaint(mat, [cx, cz]) {
  const wear = P => weatherNoise(P.mul(1.9)).mul(0.6).add(weatherNoise(P.mul(7.3)).mul(0.4));
  return addPatch(mat, {
    key: 'ch-pad', share: `${cx},${cz}`,
    color: c => {
      const p = positionWorld.xz.sub(vec2(cx, cz)).toVar(), r = length(p).toVar(), ring = (R, w) => smoothstep(w, w * 0.8, abs(r.sub(R)));
      const a = p.y.negate().sub(1.2), arrow = smoothstep(0.03, -0.03, max(abs(p.x).sub(float(2.2).sub(a).mul(0.45)), max(a.sub(2.2), float(-1.6).sub(a).add(abs(p.x).mul(-0.9)))));
      const paint = max(max(ring(7.2, 0.17), ring(4.6, 0.09)), arrow).mul(smoothstep(0.30, 0.62, wear(p))), burn = smoothstep(4.4, 0.6, r.add(wear(p).sub(0.5).mul(2.4))).mul(0.6);
      return vec4(mix(mix(c.rgb, vec3(0.52, 0.36, 0.12), paint.mul(0.8)), vec3(0.040, 0.038, 0.036), burn), c.a);
    }
  });
}

