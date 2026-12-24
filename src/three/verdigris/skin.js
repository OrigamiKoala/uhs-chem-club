/**
 * verdigris/skin.js — the scanned surfaces the fort is built in, as one shader patch (after `tallow/skin.js`).
 *
 * A SKIN is two pictures shared by every material that wears it (`pictures.js`): `<name>_c`, the colour with the shade of its own cavities in
 * it, and `<name>_n`, the surface normal in R and G and, in B, the HEIGHT of a masonry or ground skin (`RELIEF`) or the ROUGHNESS of any other.
 * They are read through a patch and not through three's map slots, because a slot's repeat belongs to the texture: here the scale belongs to
 * the material and a picture is on the GPU once.
 *
 * HOW IT LIES. `box: true` lays it from the world, each fragment along the axis its face looks down, so courses run on from block to block.
 * `box: false` reads the mesh's own uv, laid in metres (times `uvMetres`) by its builder: timber, whose grain has to run along each piece,
 * and turned work.
 *
 * REAL DEPTH. A relief skin near the eye is marched into (`relief` metres deep): joints sink behind the stones' faces as one walks past.
 *
 * WHAT STOPS IT REPEATING. A masonry skin has a second (`mend`): the same wall patched with other stone, let in where the plan's noise says
 * and along the stones' own edges. Any other is read twice, turned, in patches (`mixing`). The whole drifts lighter and darker (`drift`).
 *
 * WHAT STANDING IN A MARSH DOES (`marsh`), on faces that look out (`vdOut`, terrain.js): slime from the water's face up a hand or two, damp
 * climbing over it, a broken line of dried scum where the water once stood, rain's black runs down from the copings, and moss: on ledges, in
 * joints near the water, on faces the sun does not reach.
 */

import {
  vec2, vec3, vec4, float, uv, texture, uniform, mix, abs, normalize, cross, dFdx, dFdy, positionWorld, select, smoothstep, max, min, dot, exp,
  cameraViewMatrix, cameraPosition, clamp, If, Loop, Break, length, attribute, faceDirection
} from 'three/tsl';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { perturbNormalFromUv, weatherNoise } from '../gpu/tsl-lib.js';
import { picture } from './pictures.js';
import { WATER } from './fort-plan.js';

/** Metres one tile of each skin covers (LICENSE.md). */
export const SKIN_METRES = {
  wall: 2.5, mend: 2, dressed: 1.96, cap: 3, brick: 2.5, flags: 2, salt: 2, boards: 1, oak: 0.5, bark: 1, copper: 2, chipped: 2, paint: 1, rust: 2.2, iron: 2.2,
  mud: 1.3, turf: 1.3, sacking: 0.27, props: 1
};
/** The mean colour of each (sRGB hex): the light bake's bounce and the 3D Off map read a material's `color`, which is only a tint here. */
export const SKIN_MEAN = {
  wall: 0x6f6c62, mend: 0x726f66, dressed: 0x827f75, cap: 0x7a7a6c, brick: 0x675d53, flags: 0x706c61, salt: 0xbfbcb0, boards: 0x716c62, oak: 0x656057, bark: 0x55524a,
  copper: 0x6f877c, chipped: 0x6c635c, paint: 0xb9b9b9, rust: 0x6e523f, iron: 0x45413c, mud: 0x4d4739, turf: 0x515435, sacking: 0x9e9683, props: 0x5a5046
};
/** The skins whose blue is a height. */
const RELIEF = new Set(['wall', 'mend', 'dressed', 'cap', 'brick', 'flags', 'salt', 'mud', 'turf']);
/** How far off (m) a relief is still marched into. */
const NEAR = 11;
/** 0 while the water's mirror is being drawn (`verdigris.js`): a picture that small and that rippled shows neither relief nor a second layer. */
export const skinDetail = uniform(1);

/**
 * Dress a stock MeshStandardMaterial in a skin. Its `color` stays a tint over the picture and its `metalness` stays what it is.
 *
 * @param {{ box?: boolean, uvMetres?: number, scale?: number, bump?: number, rough?: [number, number], mixing?: number, drift?: number,
 *   mend?: string|null, relief?: number, marsh?: number, moss?: number, salt?: number|null }} o
 *   scale: times true size. bump: strength of the normal. rough: [times, plus] over the scanned roughness (for a relief skin, [_, the roughness]).
 *   mend: the second masonry. relief: metres from the highest stone face to the deepest joint. marsh: how strongly the water's marks lie on
 *   it (0: none; needs `vdOut`). dry: `mend` is what lies on the ground above the water (turf over mud), not a second masonry. moss: how much grows. salt: a world height; salt has crept up the stone from the floor to there.
 */
export function wearSkin(mat, name, { box = true, uvMetres = 1, scale = 1, bump = 1, rough = null, mixing = 0.5, drift = 0.14, mend = null, relief = 0, marsh = 0, moss = 0, salt = null, dry = false } = {}) {
  if (!mat || mat.userData.skin) return mat;
  const tall = RELIEF.has(name), deep = tall && box ? relief : 0, creep = marsh > 0 || moss > 0;
  const metres = SKIN_METRES[name] * scale;
  const [rk, rp] = rough || (tall ? [0, 0.92] : [1, 0]);
  if (mend) mixing = 0;
  mat.userData.skin = name;
  mat.userData.skinMean = SKIN_MEAN[name];
  const pics = [picture(`${name}_c`), picture(`${name}_n`)];
  if (mend) pics.push(picture(`${mend}_c`), picture(`${mend}_n`));
  if (salt !== null) pics.push(picture('salt_c'), picture('salt_n'));
  if (creep) pics.push(picture('stains'));
  const { U, share } = sharedUniforms('vd-skin', [name, box, ...pics, metres, bump, rk, rp, mixing, drift, mend, deep, marsh, moss, salt, uvMetres, dry], () => ({
    c: texture(pics[0]), n: texture(pics[1]), c2: mend && texture(pics[2]), n2: mend && texture(pics[3]),
    sc: salt !== null && texture(picture('salt_c')), sn: salt !== null && texture(picture('salt_n')), st: creep && texture(picture('stains')),
    per: uniform(box ? 1 / metres : uvMetres / metres), per2: uniform(mend ? 1 / SKIN_METRES[mend] : 1), bump: uniform(bump), rk: uniform(rk), rp: uniform(rp),
    mixing: uniform(mixing), drift: uniform(drift), deep: uniform(deep), marsh: uniform(marsh), moss: uniform(moss), salt: uniform(salt ?? 0)
  }));
  let S = null;
  const at = () => S || (S = (() => {
    const s = {};
    const P = positionWorld;
    const px = dFdx(P).toVar('vsPx'), py = dFdy(P).toVar('vsPy');
    const G = normalize(cross(px, py)).toVar('vsG');
    // Toward the eye, whichever way the screen's axes run.
    const V = cameraPosition.sub(P).toVar(), far = length(V).toVar('vsFar');
    G.assign(select(dot(G, V).lessThan(0.0), G.negate(), G));
    const N = abs(G);
    const up = N.y.greaterThan(0.7), side = N.x.greaterThan(N.z);
    const lay = p => select(up, p.xz, select(side, p.zy, p.xy));
    s.up = up; s.side = side; s.G = G; s.far = far;
    if (box) {
      const w = lay(P).toVar('vsW'), dx = lay(px).toVar('vsDx'), dy = lay(py).toVar('vsDy');
      if (deep) {
        // Marched down through the stone's own height, from its highest face, along the line of sight; then the last step split.
        const vn = select(up, V.y, select(side, V.x, V.z)).abs().div(far);
        const run = lay(V).div(far).div(max(vn, 0.28)).mul(U.deep).negate().toVar();
        const live = smoothstep(NEAR, NEAR * 0.6, far).mul(skinDetail).toVar();
        If(live.greaterThan(0.01), () => {
          const H = q => U.n.sample(q.mul(U.per)).grad(dx.mul(U.per), dy.mul(U.per)).b;
          const step = run.mul(live).div(10.0).toVar(), q = w.toVar(), z = float(0.0).toVar(), was = float(0.0).toVar(), d = float(1.0).sub(H(w)).toVar();
          Loop(10, () => {
            If(z.greaterThanEqual(d), () => { Break(); });
            was.assign(d.sub(z)); q.addAssign(step); z.addAssign(1 / 10); d.assign(float(1.0).sub(H(q)));
          });
          const over = z.sub(d); w.assign(q.sub(step.mul(clamp(over.div(max(over.add(was), 1e-3)), 0.0, 1.0))));
        });
      }
      s.w = w;
      s.uv = w.mul(U.per).toVar('vsUv'); s.dx = dx.mul(U.per).toVar(); s.dy = dy.mul(U.per).toVar();
      s.wdx = dx; s.wdy = dy;
    } else {
      s.uv = uv().mul(U.per).toVar('vsUv');
      s.dx = dFdx(s.uv).toVar(); s.dy = dFdy(s.uv).toVar();
    }
    s.c = U.c.sample(s.uv).grad(s.dx, s.dy).rgb.toVar('vsC');
    s.n = U.n.sample(s.uv).grad(s.dx, s.dy).rgb.toVar('vsNR');
    const big = weatherNoise(vec2(P.x.add(P.y.mul(0.7)), P.z.sub(P.y.mul(0.6))).mul(0.29).add(3.7)).toVar('vsBig');
    if (mend) {
      // The mended patches keep to the stones: where the old wall's stone stands proud it holds out against the new.
      const t = (dry ? smoothstep(0.05, 0.24, P.y.sub(WATER).add(big.sub(0.5).mul(0.35)).add(s.n.b.sub(0.5).mul(0.2))) : smoothstep(0.50, 0.58, big.add(s.n.b.sub(0.5).mul(0.16)))).toVar();
      If(t.greaterThan(0.004), () => {
        const u2 = s.w.mul(U.per2), a = s.wdx.mul(U.per2), b = s.wdy.mul(U.per2);
        s.c.assign(mix(s.c, U.c2.sample(u2).grad(a, b).rgb, t));
        s.n.assign(mix(s.n, U.n2.sample(u2).grad(a, b).rgb, t));
      });
    } else if (mixing > 0) {
      const turn = v => vec2(v.x.mul(0.8).add(v.y.mul(0.6)), v.x.mul(-0.6).add(v.y.mul(0.8))).mul(0.47);
      const t = smoothstep(0.42, 0.62, big).mul(U.mixing).toVar();
      If(t.greaterThan(0.004), () => {
        const u2 = box ? turn(s.uv).add(vec2(0.37, 0.11)) : s.uv.add(vec2(0.5, 0.31)), a = box ? turn(s.dx) : s.dx, b = box ? turn(s.dy) : s.dy;
        s.c.assign(mix(s.c, U.c.sample(u2).grad(a, b).rgb, t));
        s.n.assign(mix(s.n, U.n.sample(u2).grad(a, b).rgb, t));
      });
    }
    s.t = vec2(s.n.xy.mul(2.0).sub(1.0)).mul(U.bump).toVar('vsT');
    s.r = (tall ? U.rp : clamp(s.n.b.mul(U.rk).add(U.rp), 0.08, 1.0)).toVar('vsR');
    const m = weatherNoise(vec2(P.x.add(P.y), P.z.sub(P.y.mul(0.8))).mul(0.13).add(9.1)).sub(0.5).mul(1.7);
    s.c.mulAssign(m.mul(U.drift).add(1.0));
    const h = tall ? s.n.b : float(0.5);
    if (salt !== null) {
      // Salt from the floor up to the old water line, thinning to a crust that keeps to the hollows, its edge crept up unevenly.
      const e = weatherNoise(vec2(P.x.add(P.z).mul(2.6), P.y.mul(1.7))).mul(0.34).add(weatherNoise(vec2(P.x.sub(P.z).mul(9.0), P.y.mul(8.0))).mul(0.16));
      const t = smoothstep(-0.05, 0.30, U.salt.sub(P.y).add(e).sub(0.25).add(h.oneMinus().mul(0.25))).mul(marsh > 0 ? attribute('vdOut', 'float').clamp(0.0, 1.0).oneMinus() : 1.0).toVar();
      If(t.greaterThan(0.004), () => {
        const u2 = s.w.mul(1 / SKIN_METRES.salt), a = s.wdx.mul(1 / SKIN_METRES.salt), b = s.wdy.mul(1 / SKIN_METRES.salt), sn = U.sn.sample(u2).grad(a, b).rgb;
        s.c.assign(mix(s.c, U.sc.sample(u2).grad(a, b).rgb, t));
        s.t.assign(mix(s.t, sn.xy.mul(2.0).sub(1.0).mul(1.4), t));
      });
    }
    if (creep) {
      const out = marsh > 0 ? attribute('vdOut', 'float').clamp(0.0, 1.0) : float(1.0);
      const y = P.y.sub(WATER).toVar(), along = P.x.mul(0.91).add(P.z).toVar();
      const wall = select(up, P.xz, vec2(along, P.y));
      const st = U.st.sample(wall.div(vec2(3.1, 5.3))).rgb.toVar('vsSt'), fine = U.st.sample(wall.div(0.9)).b.toVar();
      const slope = weatherNoise(vec2(along.mul(0.9), 4.0)), wet = float(0.0).toVar('vsWet');
      if (marsh > 0) {
        // Rain: soot and lichen washed down in dark runs, stronger in some bays than others.
        const runs = select(up, float(0.0), st.r.mul(smoothstep(0.30, 0.75, big)).mul(smoothstep(0.8, 2.6, y))).mul(U.marsh).mul(out);
        s.c.mulAssign(mix(vec3(1.0), vec3(0.46, 0.47, 0.44), runs.mul(0.75)));
        // Damp, then the line the water once stood at, then slime.
        const damp = exp(max(y.sub(0.25).sub(st.g.mul(0.9)), 0.0).negate().div(0.55)).mul(out).mul(U.marsh).toVar();
        s.c.mulAssign(mix(vec3(1.0), vec3(0.50, 0.52, 0.45), damp.mul(0.85)));
        const l0 = slope.mul(0.3).add(1.02), line = smoothstep(l0.sub(0.05), l0, y).mul(smoothstep(l0.add(0.15), l0.add(0.02), y)).mul(smoothstep(0.4, 0.75, st.b.mul(0.6).add(slope.mul(0.5)))).mul(select(up, 0.0, 1.0));
        s.c.assign(mix(s.c, vec3(0.30, 0.30, 0.245), line.mul(0.5).mul(out).mul(U.marsh)));
        const slime = smoothstep(0.10, -0.04, y.sub(0.16).sub(slope.mul(0.16)).sub(fine.mul(0.16))).mul(out).mul(min(U.marsh.mul(1.3), 1.0)).toVar();
        const weed = mix(vec3(0.022, 0.026, 0.012), vec3(0.060, 0.072, 0.022), fine.mul(st.b).mul(smoothstep(0.0, 0.25, y)));
        s.c.assign(mix(s.c, weed, slime.mul(0.92)));
        s.t.mulAssign(slime.mul(-0.45).add(1.0));
        // Inside a cistern, under the swamp's own level, the walls sweat: dark, and darkest where it runs from the joints; a tide mark at the top.
        const level = y.add(slope.sub(0.5).mul(0.9)).add(big.sub(0.5).mul(0.9)).add(fine.sub(0.5).mul(0.35)).add(st.b.sub(0.4).mul(0.5)).toVar();
        const seep = select(up, 0.0, smoothstep(0.75, -1.9, level).mul(st.r.mul(0.55).add(h.oneMinus().mul(0.5)).add(0.12)).clamp(0.0, 1.0)).mul(out.oneMinus()).mul(U.marsh).toVar();
        s.c.mulAssign(mix(vec3(1.0), vec3(0.40, 0.42, 0.34), seep.mul(salt !== null ? 0.3 : 0.9)));
        // Lime left where the level last stood, in a broken line.
        const tide = smoothstep(0.10, 0.0, abs(level)).mul(smoothstep(0.35, 0.6, st.b)).mul(out.oneMinus()).mul(select(up, 0.0, 1.0));
        s.c.assign(mix(s.c, vec3(0.34, 0.33, 0.28), tide.mul(0.45)));
        wet.assign(max(max(slime.mul(0.9), damp.mul(0.45)), seep.mul(seep).mul(0.42)));
      }
      if (moss > 0) {
        // It wants a ledge, or a joint near the water, or a wall with its back to the sun; and it comes in cushions.
        const shade = smoothstep(0.35, -0.55, dot(G, vec3(-0.848, 0.0, 0.53)));
        const seat = select(up, float(0.62), shade.mul(0.20).add(exp(y.max(0.0).div(-1.5)).mul(0.34)).add(h.oneMinus().mul(0.22))).mul(U.moss);
        const patch = weatherNoise(vec2(P.x.add(P.y.mul(1.3)), P.z.add(P.y.mul(0.7))).mul(1.1)).mul(0.6).add(big.mul(0.4));
        const t = smoothstep(0.0, 0.10, seat.add(patch.mul(0.62)).add(fine.sub(0.5).mul(0.32)).sub(0.86)).mul(smoothstep(0.02, 0.3, y)).mul(out).toVar();
        const green = mix(vec3(0.026, 0.036, 0.010), vec3(0.115, 0.135, 0.036), fine.mul(0.75).add(st.b.mul(0.35)));
        s.c.assign(mix(s.c, green, t.mul(0.95)));
        s.t.mulAssign(t.mul(-0.6).add(1.0));
        s.r.assign(mix(s.r, 0.96, t));
        wet.mulAssign(t.oneMinus());
      }
      if (marsh > 0 && name === 'flags') {
        // Joints full of dirt; and in the cisterns a film of water that never dries, lying in the low flags.
        s.c.mulAssign(mix(0.42, 1.0, smoothstep(0.12, 0.42, h)));
        const pool = smoothstep(0.50, 0.66, big.mul(0.7).add(slope.mul(0.3)).add(fine.sub(0.5).mul(0.12))).mul(smoothstep(0.2, -1.2, y)).mul(out.oneMinus()).toVar();
        s.c.mulAssign(pool.mul(-0.45).add(1.0));
        s.t.mulAssign(pool.mul(-0.55).add(1.0));
        wet.assign(max(wet, pool.mul(0.62)));
      }
      s.r.assign(mix(s.r, 0.16, wet));
    }
    return s;
  })());
  return addPatch(mat, {
    key: `vd-skin:${name === 'flags' ? 'floor:' : ''}${box ? 1 : 0}${mend ? ':mend' : mixing > 0 ? ':mix' : ''}${tall ? ':tall' : ''}${deep ? ':deep' : ''}${marsh > 0 ? ':marsh' : ''}${moss > 0 ? ':moss' : ''}${salt !== null ? ':salt' : ''}${dry ? ':dry' : ''}`,
    share,
    setup() { S = null; },
    color: c => vec4(c.rgb.mul(at().c), c.a),
    roughness: r => clamp(r.mul(at().r), 0.08, 1.0),
    normal: n => {
      const s = at();
      if (!box) return perturbNormalFromUv(vec3(s.t, 1.0), vec2(1.0), s.uv, n, faceDirection);
      // The picture's x and y lie along two of the world's axes on every face.
      const along = select(s.up, vec3(s.t.x, 0.0, s.t.y), select(s.side, vec3(0.0, s.t.y, s.t.x), vec3(s.t.x, s.t.y, 0.0)));
      return normalize(n.add(cameraViewMatrix.mul(vec4(along, 0.0)).xyz));
    }
  });
}
