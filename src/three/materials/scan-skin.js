/**
 * materials/scan-skin.js — photographed surfaces worn by a world's stock materials, as one shader patch (Tallow, Bellows).
 *
 * A SKIN is two pictures shared by every material that wears it (`scan-pictures.js`): `<name>_c`, the colour with the shade of its own
 * cavities in it, and `<name>_n`, the surface normal in R and G and the roughness in B. They are read through a patch and not through
 * three's map slots, because a slot's repeat belongs to the texture: six materials at six scales would be six copies of a 2048 picture on
 * the GPU (`Material.map` clones do not share an upload under WebGPURenderer). Here the scale belongs to the material.
 *
 * HOW IT LIES. `box: true` lays it from the world, each fragment reading along the axis its face looks down, so a member of any length
 * carries its rust at true size whatever uvs its geometry came with. `box: false` reads the mesh's own uv, which the builder has laid in
 * metres times `uvMetres` (a wall's sheets have to run on across its pieces, a drum's plates have to go round it).
 *
 * WHAT STOPS IT REPEATING. A second, turned reading at a different rate is blended in by patches (`mixing`), the whole drifts slowly
 * lighter and darker over several metres (`drift`), and water has run down it (`streaks`).
 */

import {
  vec2, vec3, vec4, float, uv, texture, uniform, mix, abs, normalize, cross, dFdx, dFdy, positionWorld, select, smoothstep,
  cameraViewMatrix, cameraPosition, clamp, If, length
} from 'three/tsl';
import { addPatch, sharedUniforms } from '../gpu/patch.js';
import { perturbNormalFromUv, weatherNoise } from '../gpu/tsl-lib.js';

/**
 * A world's skins.
 * @param {{ id: string, picture: (name: string) => THREE.Texture, metres: Record<string, number>, mean: Record<string, number> }} o
 *   metres — how wide one tile of each skin is; mean — each one's mean colour (sRGB hex): the light bake's bounce and the 3D Off map read a
 *   material's `color`, which is only a tint here.
 * @returns {(mat: THREE.MeshStandardMaterial, name: string, o?: object) => THREE.MeshStandardMaterial} wearSkin
 */
export function makeSkins({ id, picture, metres: metresOf, mean: meanOf }) {
  /**
   * Dress a stock MeshStandardMaterial in a skin. Its `color` stays a tint over the picture and its `metalness` stays what it is.
   *
   * @param {THREE.MeshStandardMaterial} mat
   * @param {string} name
   * @param {{ box?: boolean, uvMetres?: number, scale?: number, bump?: number, rough?: [number, number], mixing?: number, drift?: number, streaks?: number, glow?: boolean }} o
   *   upright — what is in the picture runs down it (stains, sheets), so the second reading is moved along and not turned; scale — times true size; bump — strength of the relief; rough — [times, plus] over the scanned roughness; glow — the material's emissive light
   *   comes through the picture (a translucent roof sheet, dirty where the picture is)
   */
  function wearSkin(mat, name, { box = true, uvMetres = 1, scale = 1, bump = 1, rough = [1, 0], mixing = 0.5, drift = 0.12, streaks = 0, glow = false, upright = false } = {}) {
    if (!mat || mat.userData.skin) return mat;
    const metres = metresOf[name] * scale;
    if (!(metres > 0)) throw new Error(`${id}: no skin called "${name}" (its size is not listed), so its picture would be stretched to nothing`);
    mat.userData.skin = name;
    mat.userData.skinMean = meanOf[name];
    const { U, share } = sharedUniforms(`${id}-skin`, [name, picture(`${name}_c`), picture(`${name}_n`), metres, bump, ...rough, mixing, drift, streaks, uvMetres], () => ({
      c: texture(picture(`${name}_c`)), n: texture(picture(`${name}_n`)),
      per: uniform(box ? 1 / metres : uvMetres / metres), bump: uniform(bump), rk: uniform(rough[0]), rp: uniform(rough[1]),
      mixing: uniform(mixing), drift: uniform(drift), streaks: uniform(streaks)
    }));
    let S = null;
    const at = () => S || (S = (() => {
      const s = {};
      const P = positionWorld;
      if (box) {
        const px = dFdx(P).toVar(), py = dFdy(P).toVar();
        const N = abs(normalize(cross(px, py))).toVar('skN');
        const up = N.y.greaterThan(0.7), side = N.x.greaterThan(N.z);
        const lay = p => select(up, p.xz, select(side, p.zy, p.xy)).mul(U.per);
        s.uv = lay(P).toVar('skUv'); s.dx = lay(px).toVar('skDx'); s.dy = lay(py).toVar('skDy');
        s.up = up; s.side = side;
      } else {
        s.uv = uv().mul(U.per).toVar('skUv');
        s.dx = dFdx(s.uv).toVar('skDx'); s.dy = dFdy(s.uv).toVar('skDy');
      }
      if (mixing > 0) {
        const turn = v => vec2(v.x.mul(0.8).add(v.y.mul(0.6)), v.x.mul(-0.6).add(v.y.mul(0.8))).mul(0.47);
        const turned = box && !upright;
        s.uv2 = turned ? turn(s.uv).add(vec2(0.37, 0.11)) : s.uv.add(vec2(0.5, 0.31));
        s.dx2 = turned ? turn(s.dx) : s.dx; s.dy2 = turned ? turn(s.dy) : s.dy;
        const q = P.mul(0.37);
        s.w = smoothstep(0.42, 0.62, weatherNoise(vec2(q.x.add(q.y.mul(0.7)), q.z.sub(q.y.mul(0.6))).add(3.7))).mul(U.mixing)
          .mul(smoothstep(60.0, 40.0, length(P.sub(cameraPosition)))).toVar('skW');
      }
      const q2 = P.mul(0.16);
      s.m = weatherNoise(vec2(q2.x.add(q2.y), q2.z.sub(q2.y.mul(0.8)))).sub(0.5).mul(1.7).toVar('skM');
      s.c = U.c.sample(s.uv).grad(s.dx, s.dy).rgb.toVar('skC');
      s.n = U.n.sample(s.uv).grad(s.dx, s.dy).rgb.toVar('skNR');
      // The second reading only where it shows: half the surface does without it.
      if (mixing > 0) {
        If(s.w.greaterThan(0.004), () => {
          s.c.assign(mix(s.c, U.c.sample(s.uv2).grad(s.dx2, s.dy2).rgb, s.w));
          s.n.assign(mix(s.n, U.n.sample(s.uv2).grad(s.dx2, s.dy2).rgb, s.w));
        });
      }
      return s;
    })());
    return addPatch(mat, {
      key: `${id}-skin:${box ? 1 : 0}:${mixing > 0 ? 1 : 0}:${streaks > 0 ? 1 : 0}${glow ? ':glow' : ''}${upright ? ':up' : ''}`,
      share,
      setup() { S = null; },
      color(c) {
        const s = at();
        const rgb = c.rgb.mul(s.c).mul(s.m.mul(U.drift).add(1.0)).toVar();
        if (streaks > 0) {
          const P = positionWorld;
          const st = weatherNoise(vec2(P.x.add(P.z).mul(2.3), P.y.mul(0.13).add(P.x.sub(P.z).mul(0.9))));
          rgb.mulAssign(float(1.0).sub(smoothstep(0.5, 0.95, st).mul(U.streaks)));
        }
        return vec4(rgb, c.a);
      },
      roughness: r => clamp(r.mul(at().n.b.mul(U.rk).add(U.rp)), 0.08, 1.0),
      ...(glow ? { emissive: e => e.mul(at().c) } : {}),
      normal: n => {
        const s = at();
        const t = vec2(s.n.xy.mul(2.0).sub(1.0)).mul(U.bump).toVar();
        if (!box) return perturbNormalFromUv(vec3(t, 1.0), vec2(1.0), s.uv, n);
        // The picture's x and y lie along two of the world's axes on every face.
        const along = select(s.up, vec3(t.x, 0.0, t.y), select(s.side, vec3(0.0, t.y, t.x), vec3(t.x, t.y, 0.0)));
        return normalize(n.add(cameraViewMatrix.mul(vec4(along, 0.0)).xyz));
      }
    });
  }
  return wearSkin;
}
