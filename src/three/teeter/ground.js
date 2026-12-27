/**
 * teeter/ground.js — the ground of Teeter from photographs, as two materials that meet along the terraces' edge in the same marl.
 *
 *   THE TERRACES   trodden clay on the dikes, worn dark where people walk and white where brine has slopped and dried; the pans' floors, green-brown mud under weak
 *                  brine and a sheet of cracked salt under strong; the clay banks round them, crusted from the waterline up.
 *   THE HILL       marl in beds of cream, rose and ochre, its harder ones standing out as broken rock, chips and washed-down earth lying below them. Its shape
 *                  finer than the mesh, its shade and the sun on it are in one picture (`land`: tools/scans/prep_teeter_land.py).
 *
 * What the terraces are at each vertex is `aG` (pan floor 0..1, how ripe its brine is, how trodden, how open to the sky) and `aSalt` (how crusted). Every layer is
 * read twice, the second time turned and at another size, so its tile does not show; which lies where is settled by the layers' own heights.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, attribute, positionWorld, cameraPosition, cameraViewMatrix, normalize, length, smoothstep, mix, abs, dot, clamp, max, min, sqrt, If, dFdx, dFdy
} from 'three/tsl';
import { addPatch } from '../gpu/patch.js';
import { surfaceNormalWorld, weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { laid, SALT, SKIN_METRES } from './skin.js';
import { HALF } from './land-grid.js';
import { SHELF, TERRACE_Z } from './terrace-plan.js';

const turn = v => vec2(v.x.mul(0.8).add(v.y.mul(0.6)), v.x.mul(-0.6).add(v.y.mul(0.8)));
const flat = n => vec3(n.x, 0.0, n.y.negate());

export function terraceMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true });
  const Cc = texture(picture('clay_c')), Cn = texture(picture('clay_n')), Kc = texture(picture('crust_c')), Kn = texture(picture('crust_n')), Sc = texture(picture('salt_c')), Mc = texture(picture('marl_c')), Mn = texture(picture('marl_n'));
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, G = attribute('aG', 'vec4').toVar('tgG'), salted = attribute('aSalt', 'float').toVar('tgS'), q = P.xz, dx = dFdx(q).toVar('tgX'), dy = dFdy(q).toVar('tgY');
    const N = surfaceNormalWorld().toVar('tgN'), dist = length(P.sub(cameraPosition)).toVar('tgD'), far = smoothstep(26.0, 110.0, dist).toVar('tgF');
    const big = weatherNoise(q.mul(0.071).add(2.7)).toVar('tgB'), mid = weatherNoise(q.mul(0.37).add(9.1)).toVar('tgM'), fine = weatherNoise(q.mul(2.1).add(4.3)).toVar('tgI');
    const w2 = mix(smoothstep(0.38, 0.62, mid).mul(0.65), 0.7, far).toVar('tgW');
    const read = (T, metres, wide = 0.41) => { const per = 1 / metres, u = q.mul(per), v = turn(q).mul(per * wide).add(vec2(0.37, 0.11)); return mix(T.sample(u).grad(dx.mul(per), dy.mul(per)).rgb, T.sample(v).grad(turn(dx).mul(per * wide), turn(dy).mul(per * wide)).rgb, w2); };
    const cc = read(Cc, 2.6).toVar('tgCc'), cn = read(Cn, 2.6).toVar('tgCn'), kn = read(Kn, 2.2, 0.62).toVar('tgKn'), kc = read(Kc, 2.2, 0.62).toVar('tgKc'), sc = read(Sc, 1.7).toVar('tgSc');
    // The dikes: clay, its stones trodden in along the way.
    const way = smoothstep(0.15, 0.8, G.z.add(mid.sub(0.5).mul(0.35))).toVar('tgT');
    const c = cc.mul(mix(vec3(1.12, 1.03, 0.93), vec3(0.86, 0.80, 0.73), way.mul(0.75))).mul(big.mul(0.5).add(mid.mul(0.22)).add(0.64)).toVar('tgC'), n = cn.xy.mul(2.0).sub(1.0).mul(way.mul(-0.55).add(1.1)).toVar('tgNn');
    const rough = float(0.95).toVar('tgR'), high = cn.b.toVar('tgH');
    // The floor of a pan: mud under weak brine, plates of salt under strong.
    const ripe = G.y, pan = G.x.toVar('tgP');
    If(pan.greaterThan(0.01), () => {
      const plates = smoothstep(0.10, 0.62, ripe.add(mid.sub(0.5).mul(0.5)).add(kn.b.sub(0.5).mul(0.25))).toVar();
      const mud = cc.mul(vec3(0.62, 0.60, 0.40)).toVar(), white = kc.mul(mix(vec3(0.92, 0.80, 0.62), vec3(1.0, 0.975, 0.93), smoothstep(0.35, 0.8, ripe.add(big.sub(0.5).mul(0.4)))));
      c.assign(mix(c, mix(mud, white, plates), pan)); n.assign(mix(n, kn.xy.mul(2.0).sub(1.0).mul(plates.mul(0.9).add(0.35)), pan)); rough.assign(mix(rough, 0.72, pan)); high.assign(mix(high, kn.b, pan));
    });
    // Dried salt: along the waterline, where a barrow has slopped, in the hollows between the stones.
    const lie = salted.add(big.sub(0.5).mul(0.7)).add(mid.sub(0.5).mul(0.55)).add(fine.sub(0.5).mul(0.28)).add(float(0.5).sub(high).mul(0.34)).sub(way.mul(0.32)).toVar('tgL');
    const k = smoothstep(0.42, 0.74, lie).toVar('tgK');
    c.assign(mix(c, sc.mul(SALT).mul(1.28).mul(fine.mul(0.18).add(0.88)), k.mul(0.95))); n.assign(mix(n, n.mul(0.45).add(vec2(sc.r.sub(sc.g.mul(1.0)), 0.0)), k)); rough.assign(mix(rough, 0.82, k));
    // A damp edge of darker clay round each patch, where the brine crept before it dried.
    c.mulAssign(float(1.0).sub(smoothstep(0.22, 0.42, lie).mul(float(1.0).sub(k)).mul(0.24).mul(float(1.0).sub(pan))));
    // The terraces' edge is the hill's own marl.
    const edge = smoothstep(TERRACE_Z - 9, TERRACE_Z - 0.5, abs(P.z).add(mid.sub(0.5).mul(7.0))).toVar('tgE');
    If(edge.greaterThan(0.01), () => { const mc = read(Mc, SKIN_METRES.marl), mn = read(Mn, SKIN_METRES.marl); c.assign(mix(c, mc.mul(0.95), edge)); n.assign(mix(n, mn.xy.mul(2.0).sub(1.0), edge)); });
    c.mulAssign(mix(0.55, 1.0, G.w));
    return { c, rough, n: normalize(N.add(flat(n).mul(mix(1.0, 0.45, far)))) };
  })());
  return addPatch(m, { key: 'tt-terrace', setup() { S = null; }, color: c => vec4(at().c, c.a), roughness: () => at().rough, normal: () => normalize(cameraViewMatrix.mul(vec4(at().n, 0.0)).xyz) });
}

/** The colours of the beds (over the marl's photograph): cream, rose, ochre, grey-green, white, red. */
const BEDS = [[1.12, 1.06, 0.98], [1.10, 0.82, 0.68], [1.08, 0.92, 0.70], [0.88, 0.90, 0.80], [1.34, 1.31, 1.24], [0.98, 0.72, 0.60]];

export function hillMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true });
  const La = texture(picture('land')); for (const k of ['marl_c', 'marl_n', 'rock_c', 'rock_n']) picture(k);
  let S = null;
  const at = () => S || (S = (() => {
    const P = positionWorld, dP = dFdx(P).toVar('thX'), eP = dFdy(P).toVar('thY'), dist = length(P.sub(cameraPosition)).toVar('thD');
    // The hill's own shape, finer than the mesh.
    const u = P.x.add(HALF).div(2 * HALF), v = clamp(P.z.add(HALF).div(2 * HALF), 0.003, 0.997), ln = La.sample(vec2(u, float(1.0).sub(v.mul(2 / 3)))).rgb.toVar('thLn'), lm = La.sample(vec2(u, float(1 / 3).sub(v.div(3)))).rgb.toVar('thLm');
    const nl = ln.xy.mul(2.0).sub(1.0), Nf = vec3(nl.x, sqrt(max(float(1.0).sub(dot(nl, nl)), 0.03)), nl.y);
    const out = max(P.x.sub(SHELF.maxX + 1.0), max(abs(P.z).sub(TERRACE_Z), P.x.negate().sub(146.0))), far = smoothstep(1.0, 16.0, out).toVar('thF');
    const N = normalize(mix(surfaceNormalWorld(), Nf, far.mul(0.9))).toVar('thN'), steep = float(1.0).sub(N.y).toVar('thS');
    const big = weatherNoise(P.xz.mul(0.021).add(2.7)).toVar('thB'), mid = weatherNoise(P.xz.mul(0.13).add(P.y.mul(0.2)).add(9.1)).toVar('thM'), fine = weatherNoise(P.xz.mul(0.9).add(P.y.mul(0.7)).add(4.3)).toVar('thI');
    const s = laid('marl', P, N, 1 / SKIN_METRES.marl, dP, eP), w = laid('marl', P.mul(vec3(0.27, 0.27, 0.27)).add(3.7), N, 1 / SKIN_METRES.marl, dP.mul(0.27), eP.mul(0.27)), wide = smoothstep(14.0, 70.0, dist).mul(0.65).add(smoothstep(0.4, 0.62, mid).mul(0.3)).toVar('thW');
    const c = mix(s.c, w.c, wide).toVar('thC'), t = mix(s.t, w.t, wide).toVar('thT'), h = mix(s.b, w.b, wide);
    const face = clamp(smoothstep(0.16, 0.42, steep.add(h.sub(0.5).mul(0.16))).mul(float(1.0).sub(lm.x.mul(0.7))).add(smoothstep(0.62, 0.8, lm.z).mul(smoothstep(0.08, 0.2, steep)).mul(0.6)), 0.0, 1.0).mul(far).toVar('thR');
    If(face.greaterThan(0.01), () => { const r = laid('rock', P, N, 1 / SKIN_METRES.rock, dP, eP); c.assign(mix(c, r.c.mul(1.05), face)); t.assign(mix(t, r.t.mul(1.3), face)); });
    // The beds, following the height: tilted a little, bent, no two as thick.
    const y = P.y.add(P.x.mul(0.05)).sub(P.z.mul(0.035)).add(big.sub(0.5).mul(20.0)).add(mid.sub(0.5).mul(2.2)), a = weatherNoise(vec2(y.mul(0.19), 3.3)), b = weatherNoise(vec2(y.mul(0.071), 17.7)), d = weatherNoise(vec2(y.mul(0.83), 9.9));
    const V = i => vec3(...BEDS[i]), tone = mix(V(0), V(1), smoothstep(0.52, 0.66, a)).toVar(); tone.assign(mix(tone, V(2), smoothstep(0.55, 0.70, b))); tone.assign(mix(tone, V(3), smoothstep(0.40, 0.28, a).mul(0.8))); tone.assign(mix(tone, V(4), smoothstep(0.70, 0.84, d).mul(0.75))); tone.assign(mix(tone, V(5), smoothstep(0.34, 0.24, b).mul(0.7)));
    // What has washed down is all of them together.
    c.mulAssign(mix(tone, vec3(1.04, 0.95, 0.83), clamp(lm.x.mul(0.62).add(0.12), 0.0, 1.0))).mulAssign(lm.z.mul(0.35).add(0.82)); c.mulAssign(fine.mul(0.22).add(mid.mul(0.2)).add(0.80));
    // Dry grass in what earth there is, thin and tawny.
    const grass = smoothstep(0.46, 0.72, big.mul(0.55).add(mid.mul(0.45)).add(fine.sub(0.5).mul(0.35))).mul(lm.x).mul(smoothstep(0.4, 0.2, steep)).toVar(); c.assign(mix(c, vec3(0.215, 0.165, 0.082).mul(h.mul(0.8).add(0.55)), grass.mul(0.62)));
    // Salt seeps out of the rock down the gully over the spring, and lies in the valley floor's hollows.
    const seep = smoothstep(26.0, 6.0, abs(P.z.sub(9.0)).add(mid.sub(0.5).mul(22.0))).mul(smoothstep(SHELF.maxX, SHELF.maxX + 5.0, P.x)).mul(smoothstep(168.0, 120.0, P.x)), low = smoothstep(-19.5, -21.5, P.y).mul(smoothstep(0.46, 0.62, mid.mul(0.36).add(big.mul(0.30)).add(fine.mul(0.20)).add(float(0.5).sub(h).mul(0.35)).add(0.07))).mul(0.66);
    c.assign(mix(c, SALT.mul(h.mul(0.35).add(0.78)), clamp(max(smoothstep(0.50, 0.62, seep.add(fine.sub(0.5).mul(0.55)).add(float(0.5).sub(h).mul(0.7))).mul(0.9), low), 0.0, 0.92)));
    const open = mix(float(1.0), ln.z.mul(0.9).add(0.1), far), near = float(1.0).div(dist.mul(0.014).add(1.0));
    const NN = normalize(N.add(t.mul(near.mul(0.7).add(0.35)))).toVar(), see = normalize(cameraPosition.sub(P)), nv = dot(NN, see);
    return { c: c.mul(mix(0.8, 1.0, open)), n: normalize(NN.add(see.mul(max(float(0.1).sub(nv), 0.0)))), open, sun: mix(float(1.0), lm.y, far) };
  })());
  return addPatch(m, {
    key: 'tt-hill', setup() { S = null; }, color: c => vec4(at().c, c.a), roughness: () => float(0.95), normal: () => normalize(cameraViewMatrix.mul(vec4(at().n, 0.0)).xyz),
    // The hill lies outside the sun's shadow map: what its ridges keep from it is in the picture.
    direct: (c, light) => (light?.name === 'teeter-sun' ? c.mul(at().sun) : c), indirect: () => ({ diffuse: at().open, specular: at().open.mul(0.5) })
  });
}
/** A boulder's or a ledge's own rock, laid from the world so no seam shows; `tint` brings it to the hill's colour. */
export function stoneMaterial(tint = [1, 1, 1]) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.userData.skin = 'rock'; m.userData.skinMean = SKIN_MEAN_ROCK; picture('rock_c'); picture('rock_n');
  let S = null; const at = () => S || (S = (() => { const P = positionWorld, N = surfaceNormalWorld().toVar(), s = laid('rock', P, N, 1 / 2.6, dFdx(P).toVar(), dFdy(P).toVar()), k = weatherNoise(P.xz.mul(0.7).add(P.y)); return { c: s.c.mul(vec3(...tint)).mul(k.mul(0.4).add(0.8)), n: normalize(N.add(s.t.mul(0.9))) }; })());
  return addPatch(m, { key: `tt-stone:${tint}`, setup() { S = null; }, color: c => vec4(c.rgb.mul(at().c), c.a), roughness: () => float(0.92), normal: () => normalize(cameraViewMatrix.mul(vec4(at().n, 0.0)).xyz) });
}
const SKIN_MEAN_ROCK = 0x948677;
