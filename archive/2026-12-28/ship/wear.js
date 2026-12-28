/**
 * ship/wear.js — The dirt that forty years of crew leave on a ship.
 *
 * A texture tile repeats; dirt does not. Every lit surface aboard is patched
 * here with grime worked out from its WORLD position and facing, so it runs
 * continuously across part boundaries the way real dirt does:
 *
 *   - a broad mottle, so no two metres of wall are the same tone
 *   - scuffing and dark dirt along the bottom of everything, where boots and
 *     carts and mop water reach
 *   - drip streaks down vertical faces, under every ledge
 *   - soot on the deckhead and on the undersides of things
 *   - a film of dust on surfaces that face up, above the deck
 *   - fine relief (pitting, hairline scratches, old paint's orange-peel) in
 *     the shading normal, close to the camera only
 *
 * Grime is darkening and dulling only: it never adds light, never adds colour
 * that is not already brown-grey, and raises roughness where it lies, which is
 * what takes the showroom sheen off the metal.
 */

import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { surfaceNormalWorld } from '../gpu/tsl-lib.js';
import {
  Fn, float, vec2, vec3, vec4, uniform, fract, floor, mix, smoothstep, step, abs, max, clamp, dot, normalize, length,
  cross, sign, select, dFdx, dFdy, positionWorld, positionView, faceDirection
} from 'three/tsl';

const wearHash = Fn(([p_immutable]) => {
  const p = vec3(fract(vec3(p_immutable).mul(0.3183099).add(0.1))).mul(17.0).toVar();
  return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z)));
}).setLayout({ name: 'wearHash', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

const wearNoise = Fn(([x_immutable]) => {
  const x = vec3(x_immutable);
  const i = floor(x);
  const f0 = fract(x);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(
    mix(mix(wearHash(i), wearHash(i.add(vec3(1, 0, 0))), f.x), mix(wearHash(i.add(vec3(0, 1, 0))), wearHash(i.add(vec3(1, 1, 0))), f.x), f.y),
    mix(mix(wearHash(i.add(vec3(0, 0, 1))), wearHash(i.add(vec3(1, 0, 1))), f.x), mix(wearHash(i.add(vec3(0, 1, 1))), wearHash(i.add(vec3(1, 1, 1))), f.x), f.y),
    f.z);
}).setLayout({ name: 'wearNoise', type: 'float', inputs: [{ name: 'x', type: 'vec3' }] });

const wearFbm = Fn(([p]) => wearNoise(p).mul(0.55).add(wearNoise(p.mul(2.03).add(7.1)).mul(0.3)).add(wearNoise(p.mul(4.11).add(3.7)).mul(0.15)))
  .setLayout({ name: 'wearFbm', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

/*
 * Surface relief too fine to model: pitting, hairline scratches and the
 * orange-peel of old paint, as a height in world space. It fades out with
 * distance, where it could only shimmer.
 */
const wearRelief = Fn(([p]) => {
  const peel = wearNoise(p.mul(55.0)).mul(0.35);
  const pits = smoothstep(0.78, 0.95, wearNoise(p.mul(22.0).add(3.0))).negate();
  const q = p.mul(vec3(4.0, 90.0, 4.0)).add(vec3(p.y.mul(3.0), 0.0, p.x.mul(2.0)));
  const scratch = smoothstep(0.86, 1.0, wearNoise(q)).mul(-0.6);
  return peel.add(pits).add(scratch);
}).setLayout({ name: 'wearRelief', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

/* How dirty this point is, 0..1 (x), and how much dust lies on it (y). Reads the material's own deck and deckhead. */
function wearAmount(uDeck, uCeil) {
  return Fn(() => {
    const p = positionWorld.toVar();
    const n = surfaceNormalWorld();
    const up = n.y.toVar();
    const side = float(1.0).sub(abs(up));
    const h = p.y.sub(uDeck).toVar();

    const mottle = smoothstep(0.35, 0.85, wearFbm(p.mul(0.9)));

    // The low band: dirt kicked and mopped up the bottom 0.6 m of everything.
    const low = float(1.0).sub(smoothstep(0.0, 0.6, h)).mul(wearNoise(p.mul(vec3(6.0, 2.0, 6.0))).mul(0.45).add(0.55));

    // Drip streaks: fine across, long down, only on faces that stand upright.
    const streak0 = wearNoise(vec3(p.x.mul(14.0).add(p.z.mul(14.0)), p.y.mul(0.7), p.z.mul(3.0).sub(p.x.mul(3.0))));
    const streak = smoothstep(0.62, 0.95, streak0).mul(side).mul(smoothstep(0.3, 0.9, wearNoise(p.mul(0.6).add(11.0))));

    // Soot under the deckhead and on the underside of everything.
    const soot = smoothstep(uCeil.sub(0.9), uCeil, p.y).mul(0.6).add(max(0.0, up.negate()).mul(0.35));

    // The deck itself: traffic-dark in patches.
    const deck = step(0.7, up).mul(float(1.0).sub(smoothstep(0.02, 0.12, h))).mul(wearFbm(p.mul(1.7)));

    const dirt = clamp(mottle.mul(0.35).add(low.mul(0.55)).add(streak.mul(0.5)).add(soot.mul(0.5)).add(deck.mul(0.45)), 0.0, 1.0);
    const dust = step(0.6, up).mul(smoothstep(0.15, 0.4, h)).mul(wearFbm(p.mul(3.0).add(5.0)).mul(0.6).add(0.4));
    return vec2(dirt, dust);
  })();
}

/**
 * Patch every lit material under `root` with the grime pass. `deckY` and
 * `ceilY` are the world heights of the deck and the deckhead. Materials that
 * are lamps, screens or glass are left alone.
 */
export function applyShipWear(root, { deckY = 0, ceilY = 3 } = {}) {
  const done = new Set();
  root.traverse(o => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || done.has(m)) continue;
      done.add(m);
      if (!m.isMeshStandardMaterial || m.transparent || m.userData.noWear) continue;
      patch(m, deckY, ceilY);
    }
  });
}

function patch(mat, deckY, ceilY) {
  const { U: { uDeck, uCeil }, share } = sharedUniforms('shipwear', [deckY, ceilY], () => ({ uDeck: uniform(deckY), uCeil: uniform(ceilY) }));
  let amt = null;
  const wear = () => amt || (amt = wearAmount(uDeck, uCeil).toVar('wearAmt'));
  addPatch(mat, {
    key: 'shipwear',
    share,
    setup() { amt = null; },
    color: c => Fn(() => {
      const w = wear();
      const grime = vec3(0.16, 0.14, 0.12);
      const col = c.rgb.toVar();
      const lum = dot(col, vec3(0.299, 0.587, 0.114));
      // Dirt pulls the colour down toward brown-grey; dust pulls it toward a pale
      // flat grey and takes the saturation with it.
      col.assign(mix(col, col.mul(grime).mul(4.0), w.x.mul(0.55)));
      col.assign(mix(col, vec3(lum).mul(0.9).add(vec3(0.05, 0.045, 0.04)), w.y.mul(0.3)));
      return vec4(col, c.a);
    })(),
    roughness: r => clamp(r.add(wear().x.mul(0.22)).add(wear().y.mul(0.3)), 0.0, 1.0),
    // Bump from the relief height. Worked out everywhere (no branch): derivatives must run in uniform control
    // flow, and past the fade the normal is passed through untouched, as the GLSL's branch did.
    normal: n => Fn(() => {
      const nn = vec3(n).toVar();
      const fade = float(1.0).sub(smoothstep(2.5, 7.0, length(positionView))).toVar();
      const hgt = wearRelief(positionWorld).mul(0.0016).mul(fade).toVar();
      const dHdx = dFdx(hgt);
      const dHdy = dFdy(hgt);
      const sx = dFdx(positionView);
      const sy = dFdy(positionView);
      const r1 = cross(sy, nn).toVar();
      const r2 = cross(nn, sx).toVar();
      const det = dot(sx, r1).mul(faceDirection).toVar();
      const grad = sign(det).mul(r1.mul(dHdx).add(r2.mul(dHdy)));
      return select(fade.greaterThan(0.0), normalize(abs(det).mul(nn).sub(grad)), nn);
    })()
  });
  mat.needsUpdate = true;
}
