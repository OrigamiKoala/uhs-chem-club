/**
 * lanternfall/surfaces.js — how the snow, the ice and the far country look: shader patches on stock materials (gpu/patch.js).
 *
 * THE GROUND (`groundLook`). Four materials on one mesh, each vertex saying how much of each may lie there (`lay`: trodden, bare ice, rock, and
 * whether the path runs along x or z) and how much of the sky it sees (`shade`). Which one a pixel shows is settled by their own relief, so an
 * edge between two is broken as a real one is: a bootprint filled with drift, stones standing out of thin snow.
 * THE LAKE (`lakeLook`). Clear ice half a metre thick over dark water. What is frozen into it (fractures, their white leaning faces, bubbles)
 * is read at three depths, each shifted along the refracted line of sight, so it slides under the surface as the player walks.
 * GLACIER ICE (`iceLook`). Ice takes red light out a little for every metre light travels in it, so where the light has come out of deep clear
 * ice it is blue, and where it comes back off bubbles and cracks near the surface it is white.
 * A CREVASSE (`crevasseLook`). The slot is not cut in the ground's mesh: each pixel of a strip over it follows the line of sight down between
 * the two walls to where it meets one.
 *
 * The glint of the snow: each crystal is a small mirror. It shows when it happens to be turned to throw the light at the eye, so which crystals
 * are lit changes with every step.
 */

import {
  vec2, vec3, vec4, float, texture, attribute, mix, abs, normalize, cross, dFdx, dFdy, positionWorld, select, smoothstep, cameraViewMatrix,
  cameraPosition, clamp, length, max, min, dot, pow, exp, sqrt, sign, uv, If, Discard, normalViewGeometry, faceDirection
} from 'three/tsl';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { lfSkyUniforms } from './atmosphere.js';
import { PAD, PAD_R } from './glacier-plan.js';
import { SKIN_METRES } from './skin.js';

export const SNOW_M = 8, SNOW_H = 0.14, TROD_M = 2.4, TROD_H = 0.07, LAKE_M = 6, CRACK_M = 5, ICE_M = 5;
const toView = n => cameraViewMatrix.mul(vec4(n, 0.0)).xyz;
const relief = s => s.xy.mul(2.0).sub(1.0);
/** One value worked out once a build: `once(make)` -> get(), forgotten when the material is built again. */
const memo = () => { let v = null; return { get: make => v || (v = make()), drop: () => { v = null; } }; };

/** Colours (linear). Old snow is a little grey and very faintly blue. */
const FRESH = [0.80, 0.835, 0.865], PACKED = [0.70, 0.745, 0.785];

/** Snow's own reading at world `p` (metres in plan): normal in xy, height in z (metres). */
function snowAt(t, p, dx, dy, broken) {
  const a = t.sample(p.div(SNOW_M)).grad(dx.div(SNOW_M), dy.div(SNOW_M)).rgb;
  // The same relief larger and shifted, in patches, so that eight metres never repeats in a row.
  const b = t.sample(p.div(SNOW_M * 2.3).add(vec2(0.37, 0.61))).grad(dx.div(SNOW_M * 2.3), dy.div(SNOW_M * 2.3)).rgb;
  return mix(a, b, broken);
}

/** How the crystals at `p` flash toward an eye along `V`: a factor on the light that falls there. */
function glints(grain, p, V, dist) {
  const turn = V.xz.mul(1.7).add(V.y);
  const a = grain.sample(p.mul(1.31).add(turn.mul(0.13))).b, b = grain.sample(p.mul(1.07).yx.sub(turn.mul(0.17))).b;
  return pow(a.mul(b).mul(4.0), 1.4).mul(90.0).mul(smoothstep(26.0, 3.0, dist));
}

export function groundLook(mat, { t4 = true } = {}) {
  const snow = texture(picture('snow_n')), grain = texture(picture('grain_n')), trodN = texture(picture('trod_n'));
  const tillC = texture(picture('till_c')), tillN = texture(picture('till_n')), rockC = texture(picture('bedrock_c')), rockN = texture(picture('bedrock_n')), iceM = texture(picture('ice_m'));
  const lay = attribute('lay', 'vec4'), shade = attribute('shade', 'float');
  const S = memo();
  const at = () => S.get(() => {
    const P = positionWorld, V = normalize(cameraPosition.sub(P)).toVar('gV'), dist = length(P.sub(cameraPosition)).toVar('gD');
    const px = dFdx(P).toVar(), py = dFdy(P).toVar(), Ng = normalize(cross(px, py)).toVar();
    const N = select(Ng.y.lessThan(0.0), Ng.negate(), Ng).toVar('gN');
    const dx = px.xz.toVar(), dy = py.xz.toVar();
    const broken = smoothstep(0.40, 0.62, weatherNoise(P.xz.mul(0.11).add(5.0))).toVar('gB');
    const drift = weatherNoise(P.xz.mul(0.9)).mul(0.65).add(weatherNoise(P.xz.mul(3.7)).mul(0.35)).toVar('gW');
    const along = smoothstep(0.35, 0.65, lay.w).toVar();
    // Boots go along the path: the scan's own prints run up its v.
    const pathUv = p => mix(p, vec2(p.y, p.x), along).div(TROD_M);
    const trodden = smoothstep(0.30, 0.62, lay.x.add(drift.sub(0.5).mul(0.55))).toVar('gT');
    const p = P.xz.toVar('gP');
    if (t4) {
      // Relief: where the line of sight comes down on the snow, not on the flat sheet over it.
      const close = smoothstep(15.0, 6.0, dist).toVar(), step = V.xz.div(max(V.y, 0.22)).toVar();
      If(close.greaterThan(0.01), () => {
        for (let i = 0; i < 3; i++) {
          const s = snow.sample(p.div(SNOW_M)).grad(dx.div(SNOW_M), dy.div(SNOW_M)).b.mul(SNOW_H * 0.6);
          const t = trodN.sample(pathUv(p)).grad(pathUv(dx), pathUv(dy)).b.mul(TROD_H);
          const h = mix(s.sub(SNOW_H * 0.6), t.sub(TROD_H), trodden);
          p.assign(P.xz.add(step.mul(h).mul(close)));
        }
      });
    }
    const s = snowAt(snow, p, dx, dy, broken).toVar('gS');
    const n = relief(s).mul(vec2(0.95)).toVar('gNn');
    const c = vec3(...FRESH).mul(s.b.mul(0.16).add(0.90)).mul(drift.mul(0.05).add(0.975)).toVar('gC');
    const r = float(0.86).toVar('gR');
    // Trodden: packed grey, the prints in it, new drift lying in the deepest of them.
    If(trodden.greaterThan(0.004), () => {
      const tu = pathUv(p), tx = pathUv(dx), ty = pathUv(dy), tn = trodN.sample(tu).grad(tx, ty).rgb;
      const t2 = relief(tn), tw = mix(t2, vec2(t2.y, t2.x), along);
      const k = smoothstep(-0.25, 0.25, tn.b.sub(s.b).mul(0.7).add(trodden.mul(2.0).sub(0.95))).toVar();
      c.assign(mix(c, vec3(...PACKED).mul(tn.b.mul(0.42).add(0.82)).mul(drift.mul(0.16).add(0.88)), k));
      n.assign(mix(n, tw.mul(1.15), k)); r.assign(mix(r, 0.72, k));
    });
    if (t4) {
      // Spindrift: loose snow running over the packed in long low snakes that braid and break up as they go, from the west.
      const w = lfSkyUniforms.uLfTime, q = P.xz.toVar(), bend = weatherNoise(q.mul(0.16).sub(vec2(w.mul(0.10), 0.0))).sub(0.5).mul(2.6);
      const gust = smoothstep(0.46, 0.74, weatherNoise(vec2(q.x.mul(0.045).sub(w.mul(0.16)), q.y.mul(0.06).add(w.mul(0.01)))));
      const run = weatherNoise(vec2(q.x.mul(0.30).sub(w.mul(1.15)), q.y.add(bend).mul(2.1))).mul(0.62).add(weatherNoise(vec2(q.x.mul(0.8).sub(w.mul(2.6)), q.y.add(bend).mul(6.5))).mul(0.38));
      const thin = smoothstep(0.50, 0.78, run).mul(gust).mul(smoothstep(70.0, 25.0, dist)).mul(smoothstep(0.80, 0.95, N.y)).mul(0.5).toVar('gF');
      c.assign(mix(c, vec3(0.86, 0.88, 0.90), thin)); r.assign(mix(r, 0.95, thin)); n.mulAssign(thin.oneMinus());
    }
    // Close to, the crystals themselves.
    const g = grain.sample(p.mul(1.0)).grad(dx, dy).rgb;
    n.addAssign(relief(g).mul(0.34).mul(smoothstep(9.0, 2.0, dist)));
    const nn = normalize(N.add(vec3(n.x, 0.0, n.y))).toVar('gNw');
    // Wind-scoured ice.
    // (A wall of it: snow does not lie there, and it is read from the side, not from above.)
    const wall = smoothstep(0.62, 0.45, N.y).mul(smoothstep(0.10, 0.03, abs(lay.z))).toVar();
    const bare = max(smoothstep(0.42, 0.56, lay.y.add(drift.sub(0.5).mul(0.5)).sub(s.b.mul(0.35))), wall).toVar('gI');
    If(bare.greaterThan(0.004), () => {
      const lie = v => select(N.y.greaterThan(0.6), v.xz, select(abs(N.x).greaterThan(abs(N.z)), v.zy, v.xy)).div(ICE_M * 1.4);
      const m = iceM.sample(select(N.y.greaterThan(0.6), p.div(ICE_M * 1.4), lie(P))).grad(lie(px), lie(py)).rgb;
      const v = smoothstep(0.25, 0.8, m.r.add(drift.sub(0.5).mul(0.4)));
      c.assign(mix(c, mix(vec3(0.16, 0.36, 0.48), vec3(0.62, 0.76, 0.82), v), bare)); r.assign(mix(r, m.r.mul(0.35).add(0.10), bare));
      nn.assign(normalize(mix(nn, normalize(N.add(vec3(n.x, 0, n.y).mul(mix(0.25, 0.0, wall)))), bare)));
    });
    // Rock and till where it is too steep for snow to lie, and stones that stand out of it.
    const rk = lay.z.toVar();
    If(abs(rk).greaterThan(0.03), () => {
      const A = abs(N), up = A.y.greaterThan(0.72), side = A.x.greaterThan(A.z);
      const box = v => select(up, v.xz, select(side, v.zy, v.xy));
      // Farther off (and in patches) a reading three times as large, so that a hillside is never rows of the same stones.
      const far = clamp(smoothstep(10.0, 55.0, dist).mul(0.75).add(smoothstep(0.42, 0.62, weatherNoise(P.xz.mul(0.13).add(P.y.mul(0.09)))).mul(0.45)), 0.0, 1.0).toVar();
      const one = (T, M) => { const L = M * 3.3; return mix(T.sample(box(P).div(M)).grad(box(px).div(M), box(py).div(M)).rgb, T.sample(box(P).yx.div(L).add(0.37)).grad(box(px).yx.div(L), box(py).yx.div(L)).rgb, far); };
      const read = (C, T, M) => [one(C, M), one(T, M)];
      const [c1, n1] = read(tillC, tillN, SKIN_METRES.till), [c2, n2] = read(rockC, rockN, SKIN_METRES.bedrock * 1.6);
      const bed = rk.lessThan(0.0), rc = select(bed, c2, c1).toVar(), rn = select(bed, n2, n1).toVar();
      const lum = dot(rc, vec3(0.33)), shelf = smoothstep(0.62, 0.95, N.y);
      const k = smoothstep(0.40, 0.55, abs(rk).add(lum.sub(0.13).mul(1.6)).add(drift.sub(0.5).mul(0.7)).sub(shelf.mul(0.25)).sub(s.b.mul(0.2))).toVar('gK');
      const t = relief(rn), w = select(up, vec3(t.x, 0.0, t.y), select(side, vec3(0.0, t.y, t.x), vec3(t.x, t.y, 0.0)));
      c.assign(mix(c, rc.mul(drift.mul(0.4).add(0.85)), k)); r.assign(mix(r, rn.b, k)); nn.assign(normalize(mix(nn, normalize(N.add(w.mul(1.2))), k)));
      bare.assign(max(bare, k));
    });
    return { c: c.mul(shade), r, n: nn, flash: glints(grain, p, V, dist).mul(bare.oneMinus()).toVar('gG') };
  });
  return addPatch(mat, {
    key: `lf-ground:${t4 ? 1 : 0}`, share: 'one', setup: S.drop,
    // The vertex colour is the land's colour for the light bake and the 3D Off map (three multiplies it in after this), so it is taken out here.
    color: () => vec4(at().c.div(max(attribute('color', 'vec3'), 0.02)), 1.0),
    roughness: () => at().r,
    normal: () => normalize(toView(at().n)),
    direct: c => c.mul(at().flash.add(1.0))
  });
}

export function lakeLook(mat, { mirror = null, t4 = true } = {}) {
  const top = texture(picture('lake_c')), topN = texture(picture('lake_n')), crack = texture(picture('crack')), snow = texture(picture('snow_n')), grain = texture(picture('grain_n'));
  const shade = attribute('shade', 'float'), shore = attribute('shore', 'float');
  const S = memo();
  const at = () => S.get(() => {
    const P = positionWorld, p = P.xz, V = normalize(cameraPosition.sub(P)).toVar('lV'), dist = length(P.sub(cameraPosition)).toVar('lD');
    const dx = dFdx(p).toVar(), dy = dFdy(p).toVar();
    const w = weatherNoise(p.mul(0.13).add(9.0)).mul(0.6).add(weatherNoise(p.mul(0.61)).mul(0.4)).toVar('lW');
    // Drifted snow: thin tongues lying downwind, thicker toward the shore.
    const s = snowAt(snow, p, dx, dy, smoothstep(0.4, 0.6, w)).toVar('lS');
    const tongues = weatherNoise(vec2(p.x.mul(0.07), p.y.mul(0.34)).add(2.0)).mul(0.7).add(weatherNoise(vec2(p.x.mul(0.3), p.y.mul(1.3))).mul(0.3));
    const ks = smoothstep(0.60, 0.70, tongues.add(s.b.sub(0.5).mul(0.42)).add(shore.mul(0.55))).toVar('lK');
    const a = top.sample(p.div(LAKE_M)).grad(dx.div(LAKE_M), dy.div(LAKE_M)).rgb;
    const b = top.sample(p.yx.div(LAKE_M * 1.9).add(0.31)).grad(dx.yx.div(LAKE_M * 1.9), dy.yx.div(LAKE_M * 1.9)).rgb;
    const q = topN.sample(p.div(LAKE_M)).grad(dx.div(LAKE_M), dy.div(LAKE_M)).rgb.toVar('lQ');
    const c = vec3(0.004, 0.016, 0.022).add(mix(a, b, smoothstep(0.35, 0.65, w)).mul(0.62)).toVar('lC');
    // Below the surface the line of sight is bent toward straight down (ice: 1.31).
    const down = V.xz.div(sqrt(V.y.mul(V.y).add(0.716)).max(0.2)).toVar();
    const rot = [[1, 0], [0.62, 0.785], [-0.42, 0.907]];
    (t4 ? [0.05, 0.19, 0.46] : [0.12]).forEach((d, i) => {
      const [u, v] = rot[i], T = x => vec2(x.x.mul(u).add(x.y.mul(v)), x.x.mul(-v).add(x.y.mul(u))).div(CRACK_M * [1, 0.72, 1.45][i]);
      const k = crack.sample(T(p.sub(down.mul(d))).add(i * 0.37)).grad(T(dx), T(dy)).rgb;
      const fade = exp(-d * 2.6);
      c.addAssign(vec3(0.42, 0.62, 0.66).mul(k.r.mul(0.55).add(k.g.mul(0.34)).add(k.b.mul(i === 0 ? 0.10 : 0.20))).mul(fade));
    });
    const gl = grain.sample(p).grad(dx, dy).rgb;
    const n = relief(q).mul(0.18).toVar();
    n.assign(mix(n, relief(s).mul(0.9).add(relief(gl).mul(0.4)), ks));
    c.assign(mix(c, vec3(...FRESH).mul(s.b.mul(0.2).add(0.86)), ks));
    return { c: c.mul(shade), ks, r: mix(q.b.mul(0.9).add(0.03), 0.86, ks), n: normalize(vec3(n.x, 1.0, n.y)).toVar('lN'), V, q, flash: glints(grain, p, V, dist).mul(ks) };
  });
  const fresnel = () => { const k = at(); return pow(clamp(dot(k.V, vec3(0, 1, 0)), 0.0, 1.0).oneMinus(), 5.0).mul(0.98).add(0.02).mul(k.ks.oneMinus()); };
  return addPatch(mat, {
    key: `lf-lake:${mirror ? 1 : 0}:${t4 ? 1 : 0}`, share: 'one', setup: S.drop,
    color: () => vec4(at().c.div(max(attribute('color', 'vec3'), 0.02)), 1.0),
    roughness: () => at().r,
    normal: () => normalize(toView(at().n)),
    direct: c => c.mul(at().flash.add(1.0)),
    ...(mirror ? {
      emissive: e => { const k = at(); return e.add(mirror.light(k.n.xz.mul(0.05), k.r.mul(9.0)).mul(fresnel())); },
      indirect: () => ({ specular: at().ks })
    } : {})
  });
}

/**
 * Glacier ice, lake-ice slabs, ice walls. The vertex colour (or the material's own) says what ice it is. `metres`: a tile's size; `snow`: how
 * much snow lies on what faces up; `clear`: how much of the blue shows; `gloss`: over the scanned roughness.
 */
export function iceLook(mat, { metres = ICE_M, snow = 0, clear = 1, gloss = 1, bump = 1 } = {}) {
  const { U: { M, T, sn }, share } = sharedUniforms('lf-ice', [metres, snow, clear, gloss, bump], () => ({ M: texture(picture('ice_m')), T: texture(picture('ice_n')), sn: texture(picture('snow_n')) }));
  const S = memo();
  const at = () => S.get(() => {
    const P = positionWorld, px = dFdx(P).toVar(), py = dFdy(P).toVar(), Ng = normalize(cross(px, py)).toVar();
    const A = abs(Ng), up = A.y.greaterThan(0.72), side = A.x.greaterThan(A.z);
    const box = v => select(up, v.xz, select(side, v.zy, v.xy)).div(metres);
    const q = box(P).toVar(), dx = box(px).toVar(), dy = box(py).toVar();
    const w = weatherNoise(vec2(P.x.add(P.z).mul(0.31), P.y.mul(0.27).add(P.x.mul(0.1)))).toVar('iW');
    const k = smoothstep(0.38, 0.62, w).toVar();
    const q2 = q.mul(0.43).add(vec2(0.27, 0.53));
    const m = mix(M.sample(q).grad(dx, dy).rgb, M.sample(q2).grad(dx.mul(0.43), dy.mul(0.43)).rgb, k).toVar('iM');
    const n = mix(T.sample(q).grad(dx, dy).rgb, T.sample(q2).grad(dx.mul(0.43), dy.mul(0.43)).rgb, k).toVar('iN');
    const v = smoothstep(0.18, 0.80, m.r.add(w.sub(0.5).mul(0.5))).toVar('iV');
    const c = mix(mix(vec3(0.92), vec3(0.42, 0.70, 0.82), clear), vec3(1.04, 1.07, 1.10), v).mul(mix(0.55, 1.0, m.g)).toVar('iC');
    const r = clamp(n.b.mul(gloss), 0.05, 1.0).toVar('iR');
    const t = relief(n).mul(bump), e = select(up, vec3(t.x, 0.0, t.y), select(side, vec3(0.0, t.y, t.x), vec3(t.x, t.y, 0.0)));
    const face = toView(e).toVar();
    const ks = float(0.0).toVar('iK');
    if (snow > 0) {
      const s = sn.sample(P.xz.div(SNOW_M)).rgb;
      // The normal seen, not the winding: a sheet is drawn from both sides.
      const upward = normalize(vec4(normalViewGeometry.mul(faceDirection), 0.0).mul(cameraViewMatrix).xyz).y;
      ks.assign(smoothstep(0.52, 0.70, upward.add(s.b.sub(0.5).mul(0.35)).add(w.sub(0.5).mul(0.25))).mul(snow));
      face.assign(mix(face, toView(vec3(relief(s).x, 0.0, relief(s).y)).mul(0.8), ks));
      r.assign(mix(r, 0.86, ks));
    }
    return { c, r, face, ks };
  });
  return addPatch(mat, {
    key: `lf-ice:${snow > 0 ? 1 : 0}`, share, setup: S.drop,
    color: (c, m) => {
      const k = at();
      const snowC = vec3(...FRESH);
      const out = mix(c.rgb.mul(k.c), m.vertexColors ? snowC.div(max(attribute('color', 'vec3'), 0.02)) : snowC, k.ks);
      return vec4(out, c.a);
    },
    roughness: () => at().r,
    normal: n => normalize(n.add(at().face))
  });
}

/** The strip over a crevasse: `slot` (across, half the width, how deep it can be seen) in metres; it runs along the strip's u, its walls face z. */
export function crevasseLook(mat) {
  const M = texture(picture('ice_m')), slot = attribute('slot', 'vec3');
  const S = memo();
  const at = () => S.get(() => {
    const P = positionWorld, D = normalize(P.sub(cameraPosition)).toVar();
    const rag = weatherNoise(P.xz.mul(1.9)).sub(0.5).mul(0.42).add(weatherNoise(P.xz.mul(6.0)).sub(0.5).mul(0.16));
    const half = slot.y.mul(rag.add(0.80)).toVar();
    Discard(abs(slot.x).greaterThan(half));
    // How far down before the line of sight reaches a wall. The walls close in with depth.
    const run = max(abs(D.z), 0.02).div(max(D.y.negate(), 0.02)).add(half.div(slot.z.mul(1.5)));
    const deep = min(half.sub(slot.x.mul(sign(D.z))).div(run), slot.z).toVar();
    const x = P.x.add(D.x.div(max(D.y.negate(), 0.02)).mul(deep));
    const m = M.sample(vec2(x.div(3.4), deep.div(2.6))).level(1.0).rgb;
    const firn = exp(deep.mul(-0.9));
    const body = mix(vec3(0.05, 0.24, 0.40), vec3(0.74, 0.81, 0.86), firn.mul(0.8).add(m.r.sub(0.5).mul(0.7)).clamp(0.0, 1.0));
    return body.mul(exp(deep.mul(-0.62)).mul(0.92).add(0.015)).mul(m.g);
  });
  return addPatch(mat, { key: 'lf-crevasse', share: 'one', setup: S.drop, color: () => vec4(at(), 1.0), roughness: () => float(0.8), normal: () => normalize(toView(vec3(0, 1, 0))) });
}

/** The far country: its colour, its slopes and how much of the aurora's light reaches it past the ridges, all measured (vista.js). */
export function vistaLook(mat) {
  const C = texture(picture('far_c')), T = texture(picture('far_n')), sn = texture(picture('snow_n')), R = texture(picture('bedrock_c')), Rn = texture(picture('bedrock_n'));
  const S = memo();
  const at = () => S.get(() => {
    const u = uv(), P = positionWorld, t = T.sample(u).rgb, d = sn.sample(P.xz.div(31.0)).rgb, near = smoothstep(560.0, 170.0, length(P.sub(cameraPosition))).toVar();
    const h = t.xy.mul(2.0).sub(1.0).toVar(), c = C.sample(u).rgb.toVar();
    // The nearer slopes: the survey's rock and snow parted along the relief of real rock, at the size a slope half a kilometre off shows it.
    const lie = vec2(P.x.add(P.z.mul(0.35)), P.y.mul(1.5).add(P.z.mul(0.6))), r = R.sample(lie.div(38.0)).rgb, r2 = R.sample(lie.yx.div(13.0)).rgb, rn = Rn.sample(lie.div(38.0)).rgb;
    const lum = dot(c, vec3(0.3333)), k = smoothstep(0.42, 0.20, lum).add(dot(r.add(r2), vec3(0.3333)).sub(0.17).mul(-3.0)).add(d.b.sub(0.5).mul(-0.5)).toVar();
    const rock = smoothstep(0.30, 0.60, k).toVar();
    c.assign(mix(c, mix(max(c, vec3(0.42, 0.45, 0.48)), r.mul(r2).mul(11.0).add(0.018), rock), near));
    const n = vec3(h.x, sqrt(max(dot(h, h).oneMinus(), 0.03)), h.y).add(mix(vec3(relief(d).x, 0.0, relief(d).y).mul(0.6), vec3(relief(rn).x, relief(rn).y.mul(0.5), relief(rn).x.negate()).mul(1.1), rock).mul(near));
    return { c: c.mul(mix(1.0, d.b.mul(0.2).add(0.9), near)), n: normalize(n), lit: t.b };
  });
  return addPatch(mat, {
    key: 'lf-vista', share: 'one', setup: S.drop,
    color: () => vec4(at().c, 1.0), roughness: () => float(0.92), normal: () => normalize(toView(at().n)),
    direct: (c, light) => (light?.isDirectionalLight ? c.mul(at().lit) : c)
  });
}

/** The landing pad's steel planks: a ring, an inner ring and a chevron in paint most of which the skids have taken off, and snow blown in over the rim. */
export function padLook(mat, { at: [cx, cz] = PAD, r = PAD_R } = {}) {
  const sn = texture(picture('snow_n'));
  const S = memo();
  const at = () => S.get(() => {
    const q = positionWorld.xz.sub(vec2(cx, cz)).toVar(), d = length(q).toVar();
    const w = weatherNoise(q.mul(1.3)).mul(0.6).add(weatherNoise(q.mul(9.0)).mul(0.4)).toVar(), s = sn.sample(positionWorld.xz.div(SNOW_M)).b;
    const line = (a, half) => smoothstep(half + 0.03, half - 0.03, abs(d.sub(a)));
    const ring = max(line(r * 0.8, 0.22), line(r * 0.56, 0.1));
    // The chevron points north, to the lake.
    const y = q.y.add(2.0).sub(abs(q.x).mul(1.7)), chev = smoothstep(-0.03, 0.03, y).mul(smoothstep(1.33, 1.27, y)).mul(smoothstep(1.4, 1.34, abs(q.x)));
    const worn = smoothstep(0.62, 0.40, w);
    const snow = smoothstep(0.42, 0.60, w.mul(0.55).add(s.mul(0.35)).add(smoothstep(r * 0.55, r * 1.0, d).mul(0.62)).sub(0.12)).toVar();
    return { white: ring.mul(worn), amber: chev.mul(worn), snow };
  });
  return addPatch(mat, {
    key: 'lf-pad', share: 'one', setup: S.drop,
    color: c => { const k = at(); return vec4(mix(mix(mix(c.rgb, vec3(0.52, 0.55, 0.56), k.white), vec3(0.46, 0.27, 0.05), k.amber), vec3(...FRESH).mul(0.96), k.snow), c.a); },
    roughness: v => mix(v, float(0.88), at().snow),
    metalness: m => m.mul(max(at().snow, max(at().white, at().amber)).oneMinus())
  });
}

/** A lit lantern's glass: the flame shows through the middle of it, the glass itself is dimmer toward its edge. */
export function lanternLook(mat) {
  return addPatch(mat, {
    key: 'lf-lantern', share: 'one',
    emissive: e => { const f = clamp(abs(normalViewGeometry.z), 0.0, 1.0); return e.mul(f.mul(f).mul(1.25).add(0.22)).mul(mix(vec3(1.0, 0.82, 0.62), vec3(1.12, 1.08, 1.0), pow(f, 6.0))); }
  });
}
