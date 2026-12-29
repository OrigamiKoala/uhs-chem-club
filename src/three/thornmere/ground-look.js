/**
 * thornmere/ground-look.js — What Thornmere's ground is made of: wet peat-black mud, the litter that falls from the trees, and moss where
 * nobody walks, with rain lying in the hollows.
 *
 * Three photographs (`public/textures/thornmere/real/`, CC0), each a colour picture and a picture holding its relief: the normal's x and y,
 * and its height. They are laid by world position at their real size, never by a mesh's uvs, so every piece of ground meets the next.
 *
 *   WHERE EACH LIES   mud everywhere; litter in drifts; moss on level ground away from the ways people walk (`wear`, a vertex attribute worked
 *                     out from the plan) and from the tar's edge.
 *   HOW THEY MEET     by height: the litter lies in the mud's hollows and the mud's lumps stand through it, so there is no soft blur between.
 *   NO REPEAT         each layer is read twice, at two turns and scales, and a slow noise picks between them.
 *   RAIN              the ground is damp all over (darker, a little shiny). In the hollows, where the relief is below a level that drifts over
 *                     metres, stands water: flat, dark, a mirror. None on a slope.
 */

import * as THREE from 'three';
import {
  float, vec2, vec3, vec4, texture, uniform, positionWorld, cameraPosition, cameraViewMatrix, normalize, abs, max, mix, smoothstep, clamp, select, step, fract, dot, screenCoordinate
} from 'three/tsl';
import { addPatch, ownNumbers } from '../gpu/patch.js';
import { surfaceNormalWorld, noise127, optionalAttribute } from '../gpu/tsl-lib.js';
import { loadImageTexture } from '../materials/image-texture.js';
import { TAR_LEVEL } from './site-plan.js';
import { leafNoise } from './trees.js';

const BASE = '/textures/thornmere/real';
/** The layers and the size of one tile in metres. The photographs are 1.3, 2.35 and 1.3 m; mud and moss are laid a little larger, at eye height nobody can tell. */
const LAYERS = { mud: 1.9, litter: 2.35, moss: 1.7 };
const blank = (r, g, b) => {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};
const TEX = {
  mudC: texture(blank(70, 62, 52)), mudN: texture(blank(128, 128, 128)),
  litterC: texture(blank(52, 42, 32)), litterN: texture(blank(128, 128, 128)),
  mossC: texture(blank(62, 66, 40)), mossN: texture(blank(128, 128, 128))
};
/** The same pictures for whatever else shows them (leaves afloat on the tar). */
export const groundTextures = TEX;
let asked = null;
/** Fetch the photographs once; each takes its place in every ground as it lands. Until then the ground is plain wet mud. */
export function loadGround(onTexture = null, aniso = 8) {
  if (asked || typeof document === 'undefined') return asked;
  return (asked = Promise.all(Object.keys(LAYERS).flatMap(k => ['c', 'n'].map(p => new Promise(done => loadImageTexture(`${BASE}/${k}_${p}.jpg`, t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = p === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso;
    onTexture?.(t);
    TEX[k + p.toUpperCase()].value = t;
    done();
  }, () => done()))))));
}

/** A layer's photograph, once `loadGround` has it: for a thing covered in the same moss. */
export const groundPhoto = layer => TEX[`${layer}C`].value;

/** How wet the ground is all over (0 dry, 1 streaming) and how high the rain stands. */
export const groundRain = { damp: uniform(0.62), water: uniform(1) };

/**
 * One layer at `p` (metres): colour, height, and the relief's slope. Read at one of two turns and scales (`k`, 0 or 1 at each pixel); where one gives
 * way to the other the pixels are dealt out between them, afresh each frame, and TRAA averages them: half the readings of mixing the two.
 */
function layer(name, p, k) {
  const s = 1 / LAYERS[name], ca = Math.cos(0.9), sa = Math.sin(0.9), S2 = 0.71;
  const u1 = p.mul(s).toVar(), u2 = vec2(p.x.mul(ca).sub(p.y.mul(sa)), p.x.mul(sa).add(p.y.mul(ca))).mul(s * S2).add(0.37).toVar();
  const u = mix(u1, u2, k), dx = mix(u1.dFdx(), u2.dFdx(), k), dy = mix(u1.dFdy(), u2.dFdy(), k);
  const n = TEX[`${name}N`].sample(u).grad(dx, dy).toVar(), g = n.xy.mul(2).sub(1).toVar();
  // The second reading's slope turned back to the first one's axes.
  const g2 = vec2(g.x.mul(ca).add(g.y.mul(sa)), g.x.mul(-sa).add(g.y.mul(ca)));
  return { c: TEX[`${name}C`].sample(u).grad(dx, dy).rgb.toVar(), h: n.b, g: mix(g, g2, k).toVar() };
}

/**
 * Put the ground's look on a material. `lift`: its vertex colour was made for a darker picture and is raised by this much; `moss`, `litter`:
 * how much of each it may carry; `rain` false: no standing water (a cut face); `mirror`: a LevelMirror the puddles show. It was drawn for
 * the tar, a metre or so lower, which moves what stands far off by a hand: nobody sees it, and a puddle without the trees in it is a hole.
 */
export function groundLook(material, { lift = 1, moss = 1, litter = 1, rain = true, mirror = null } = {}) {
  if (!material || material.userData.groundLook) return material;
  material.userData.groundLook = true;
  const own = ownNumbers(material, 'groundlook', { lift, moss, litter });
  let made = null;
  const look = () => made || (made = (() => {
    const w = positionWorld, N = surfaceNormalWorld().toVar();
    const up = N.y;
    // Level ground is seen from above; a cut face is laid from the side it faces.
    const side = select(abs(N.x).greaterThan(abs(N.z)), vec2(w.z, w.y), vec2(w.x, w.y));
    const steep = float(1).sub(smoothstep(0.52, 0.72, up)).toVar();
    const turned = smoothstep(0.45, 0.55, steep).toVar();
    const p = mix(w.xz, side, turned).toVar();
    const n0 = noise127(w.xz.mul(0.045)).toVar(), n1 = noise127(w.xz.mul(0.19).add(17)).toVar(), n2 = noise127(w.xz.mul(0.83).add(5)).toVar(), n3 = noise127(w.xz.mul(3.1)).toVar();
    const deal = fract(fract(dot(screenCoordinate.xy.add(leafNoise.mul(5.588238)), vec2(0.06711056, 0.00583715))).mul(52.9829189));
    const k = step(deal, smoothstep(0.42, 0.58, n1.mul(0.6).add(n2.mul(0.4)))).toVar();
    const trod = optionalAttribute('wear', 'vec4', vec4(0.35, 0, smoothstep(0.4, 0.62, n0), smoothstep(0.42, 0.62, n1))).toVar(), wear = trod.x;
    const above = w.y.sub(TAR_LEVEL).toVar();
    const M = layer('mud', p, k), L = layer('litter', p, k), G = layer('moss', p, k);
    // How much of each would like to lie here.
    // The plan's drifts (terrain.js `groundCover`, which the grass grows by as well), their edges broken up by the finer noise.
    const ragged = n2.sub(0.5).mul(0.5).add(n3.sub(0.5).mul(0.35));
    const wantL = smoothstep(0.2, 0.75, trod.w.add(ragged)).mul(own.litter);
    const wantG = smoothstep(0.25, 0.75, trod.z.add(ragged)).mul(smoothstep(0.02, 0.12, trod.z)).mul(smoothstep(0.5, 0.75, up)).mul(own.moss);
    const SHARP = 0.22;
    const wM = M.h.mul(0.55).add(0.35).toVar(), wL = L.h.mul(0.35).add(wantL.mul(1.25)).sub(0.12).toVar(), wG = G.h.mul(0.45).add(wantG.mul(1.45)).sub(0.12).toVar();
    const top = max(wM, max(wL, wG)).sub(SHARP).toVar();
    const bM = max(wM.sub(top), 0).toVar(), bL = max(wL.sub(top), 0).toVar(), bG = max(wG.sub(top), 0).toVar(), sum = bM.add(bL).add(bG).toVar();
    const kM = bM.div(sum).toVar(), kL = bL.div(sum).toVar(), kG = bG.div(sum).toVar();
    const tone = n0.mul(0.3).add(n1.mul(0.24)).add(n2.mul(0.16)).add(0.65);
    const col = M.c.mul(kM).add(L.c.mul(kL)).add(G.c.mul(kG)).mul(tone).toVar();
    const h = M.h.mul(kM).add(L.h.mul(kL)).add(G.h.mul(kG)).add(kG.mul(0.25)).toVar();
    const g = M.g.mul(kM.mul(1.15)).add(L.g.mul(kL)).add(G.g.mul(kG.mul(0.9))).toVar();
    // Damp: water in the pores darkens and shines; the lumps have drained, the hollows have not; and it is wetter toward the tar.
    const low = float(1).sub(smoothstep(0.2, 1.5, above));
    const damp = clamp(groundRain.damp.add(low.mul(0.4)).add(float(0.5).sub(h).mul(0.5)).sub(kG.mul(0.35)), 0, 1).toVar();
    // Standing water: where the relief lies below a level that drifts over metres; more where feet have trodden a hollow; none under a roof.
    const flat = smoothstep(0.978, 0.996, up);
    const basin = noise127(w.xz.mul(0.31).add(91)).mul(0.62).add(noise127(w.xz.mul(1.1).add(33)).mul(0.38));
    const level = smoothstep(0.58, 0.82, basin.add(wear.mul(0.05)).sub(kG.mul(0.3)));
    const pool = (rain
      ? smoothstep(0.0, 0.13, level.mul(1.25).sub(h.mul(0.55)).sub(0.16)).mul(flat).mul(groundRain.water).mul(trod.y.oneMinus())
      : float(0)).toVar();
    return { col, g, damp, pool, N, turned, kG, h };
  })());
  addPatch(material, {
    key: 'groundlook',
    share: `${rain}:${Boolean(mirror)}`,
    setup() { made = null; },
    color: c => {
      const k = look();
      // Under water the ground is seen through a hand's depth of brown rain.
      const wet = k.col.mul(mix(float(1), float(0.46), k.damp)).toVar();
      return vec4(mix(wet, wet.mul(vec3(0.52, 0.47, 0.4)), k.pool).mul(own.lift), c.a);
    },
    roughness: () => {
      const k = look();
      return mix(mix(float(0.92), float(0.4), k.damp.mul(k.damp)).add(k.kG.mul(0.16)).add(k.h.mul(0.1)), float(0.035), k.pool);
    },
    metalness: () => float(0),
    ...(mirror && rain ? {
      emissive: e => {
        const k = look(), F = float(0.03).add(float(0.97).mul(float(1).sub(clamp(normalize(cameraPosition.sub(positionWorld)).y, 0, 1)).pow(5)));
        return e.add(mirror.light(vec2(0), 0.5).mul(F).mul(k.pool));
      },
      indirect: () => ({ specular: look().pool.oneMinus() })
    } : {}),
    ao: () => { const k = look(); return mix(clamp(k.h.mul(0.75).add(0.55), 0, 1), float(1), k.pool); },
    normal: () => {
      const k = look(), g = k.g.mul(float(1.15).mul(float(1).sub(k.pool))).toVar();
      const facesX = abs(k.N.x).greaterThan(abs(k.N.z));
      const tilt = mix(vec3(g.x, 0, g.y), select(facesX, vec3(0, g.y, g.x), vec3(g.x, g.y, 0)), k.turned);
      const n = normalize(mix(k.N, vec3(0, 1, 0), k.pool).add(tilt));
      return normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);
    }
  });
  material.needsUpdate = true;
  return material;
}
