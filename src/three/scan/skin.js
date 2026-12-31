/**
 * scan/skin.js — the scanned surfaces a world's plant is built in, as one shader patch.
 *
 * A SKIN is two pictures shared by every material that wears it (`scan/store.js`): `<name>_c`, the colour with the shade of its own cavities
 * in it, and `<name>_n`, the surface normal in R and G and the roughness in B. They are read through a patch and not through three's map
 * slots, because a slot's repeat belongs to the texture: six materials at six scales would be six copies of a 2048 picture on the GPU
 * (`Material.map` clones do not share an upload under WebGPURenderer). Here the scale belongs to the material.
 *
 * HOW IT LIES. `box: true` lays it from the world, each fragment reading along the axis its face looks down, so a member of any length
 * carries its rust at true size whatever uvs its geometry came with. `box: false` reads the mesh's own uv, which the builder has laid in
 * metres times `uvMetres` (a wall's sheets have to run on across its pieces, a drum's plates have to go round it).
 *
 * WHAT STOPS IT REPEATING. A second, turned reading at a different rate is blended in by patches (`mixing`), the whole drifts slowly
 * lighter and darker over several metres (`drift`), and water has run down it (`streaks`).
 */

import * as THREE from 'three';
import {
  vec2, vec3, vec4, float, uv, texture, uniform, mix, abs, normalize, cross, dFdx, dFdy, positionWorld, select, smoothstep,
  cameraViewMatrix, cameraPosition, clamp, If, length, fract, sin, min
} from 'three/tsl';
import { addPatch, sharedUniforms, ownNumbers } from '../gpu/patch.js';
import { perturbNormalFromUv, weatherNoise } from '../gpu/tsl-lib.js';

/**
 * A world's wardrobe: `picture` its store's, `metres` what one tile of each skin covers, `mean` the mean colour of each (sRGB hex: the light
 * bake's bounce and the 3D Off map read a material's `color`, which is only a tint here), `key` the name of its shader programs.
 */
export function wardrobe({ key, picture, metres: metresOf, mean: meanOf }) {
  /**
   * Dress a stock MeshStandardMaterial in a skin. Its `color` stays a tint over the picture and its `metalness` stays what it is.
   *
   * @param {THREE.MeshStandardMaterial} mat
   * @param {string} name
   * @param {{ box?: boolean, uvMetres?: number, scale?: number, bump?: number, rough?: [number, number], mixing?: number, drift?: number, streaks?: number, glow?: boolean, shift?: [number, number], panels?: number, pitch?: number }} o
   *   scale — times true size; bump — strength of the relief; rough — [times, plus] over the scanned roughness; glow — the material's emissive light
   *   comes through the picture (a translucent roof sheet, dirty where the picture is); shift — the second reading that breaks the repeat is
   *   moved by this much of a tile and not turned (courses of brick, ribs: what has a direction); panels — sheets to a tile's width, each its own
   *   length of the picture, moved across by whole ribs (`pitch` of them to a tile), with the lap dark between them; soft — how far the picture is drawn in toward its own mean (0 as scanned, 1 plain): a coat that has worn less; upright — the patches of the second reading lie
   *   square on each face and do not lean across a wall
   */
  function wearSkin(mat, name, { box = true, uvMetres = 1, scale = 1, bump = 1, rough = [1, 0], mixing = 0.5, drift = 0.12, streaks = 0, glow = false, shift = null, panels = 0, pitch = 16, soft = 0, upright = false } = {}) {
    if (!mat || mat.userData.skin) return mat;
    const metres = metresOf[name] * scale;
    if (!(metres > 0)) throw new Error(`${key}: no skin called "${name}" (its size is not listed), so its picture would be stretched to nothing`);
    mat.userData.skin = name;
    mat.userData.skinMean = meanOf[name];
    mat.userData.skinLay = { box, per: box ? 1 / metres : uvMetres / metres };   // read by tools/blender-stills.mjs
    const { U, share } = sharedUniforms(key, [name, picture(`${name}_c`), picture(`${name}_n`), metres, bump, ...rough, mixing, drift, streaks, uvMetres, ...(shift || []), panels, pitch, ...(soft ? [soft] : [])], () => ({
      c: texture(picture(`${name}_c`)), n: texture(picture(`${name}_n`)),
      per: uniform(box ? 1 / metres : uvMetres / metres), bump: uniform(bump), rk: uniform(rough[0]), rp: uniform(rough[1]),
      mixing: uniform(mixing), drift: uniform(drift), streaks: uniform(streaks), ...(soft ? { soft: uniform(soft), mean: uniform(new THREE.Color(meanOf[name])) } : {})
    }));
    // Per material, not per shader: brick laid by half a tile and brick laid by a third are one shader.
    const own = shift ? ownNumbers(mat, `${key}-skin`, { shift: new THREE.Vector2(...shift) }) : null;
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
      if (panels > 0) {
        const cell = s.uv.x.mul(panels).floor(), h = fract(sin(cell.mul(12.9898)).mul(43758.5453)).toVar('skH');
        const x = fract(s.uv.x.mul(panels));
        s.lap = smoothstep(0.0, 0.035, min(x, float(1.0).sub(x)));
        s.uv.assign(vec2(s.uv.x.add(h.mul(pitch).floor().div(pitch)), s.uv.y.add(h.mul(7.31))));
      }
      if (mixing > 0) {
        const moved = !box || shift, by = own ? own.shift : vec2(0.5, 0.31);
        const turn = v => vec2(v.x.mul(0.8).add(v.y.mul(0.6)), v.x.mul(-0.6).add(v.y.mul(0.8))).mul(0.47);
        s.uv2 = moved ? s.uv.add(by) : turn(s.uv).add(vec2(0.37, 0.11));
        s.dx2 = moved ? s.dx : turn(s.dx); s.dy2 = moved ? s.dy : turn(s.dy);
        const q = P.mul(0.37);
        s.w = smoothstep(0.42, 0.62, weatherNoise((upright ? s.uv.div(U.per).mul(0.37) : vec2(q.x.add(q.y.mul(0.7)), q.z.sub(q.y.mul(0.6)))).add(3.7))).mul(U.mixing)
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
      if (soft > 0) s.c.assign(mix(s.c, U.mean, U.soft));
      if (panels > 0) s.c.mulAssign(s.lap.mul(0.45).add(0.55));
      return s;
    })());
    return addPatch(mat, {
      key: `${key}:${box ? 1 : 0}:${mixing > 0 ? 1 : 0}:${streaks > 0 ? 1 : 0}${shift ? ':s' : ''}${panels ? `:p${panels},${pitch}` : ''}${glow ? ':glow' : ''}${soft ? ':soft' : ''}${upright ? ':up' : ''}`,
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
