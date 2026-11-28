/**
 * lodestone/rock.js — The banded iron the canyon is cut through, drawn per pixel by where it lies in the world.
 *
 * WHAT THE ROCK IS. Banded iron formation: beds laid down flat, a few centimetres to a metre thick, of red jasper and
 * pale chert alternating with dark iron oxide (steel-grey hematite that catches the light, black magnetite that does
 * not). The beds are flat over the whole site, with a gentle warp, so a band seen on one wall is at the same height on
 * the wall opposite and round the next bend. That is how the rock is drawn: the colour of a rock face is a function of
 * its HEIGHT IN THE WORLD (and a little of x and z, for the warp), never of its texture coordinates, so the bands run
 * level and unbroken across the ground mesh, the canyon's faces and the alcoves' roofs, however they were built.
 *
 * WHAT THE FLOOR IS. Where a surface faces up it is the dry wash's floor: the canyon's own gravel (the texture map), with
 * black iron sand gathered along the runnel down the middle of a run, where water last ran.
 *
 * `bandRock(material)` adds this to a MeshStandardMaterial (its map supplies grain); it chains any `onBeforeCompile`, and
 * the cover mask (`lib/cover.js`) chains after it. `bandAt(y)` is the same banding in plain JS, for the hosts to colour
 * a seam or a core box the colour of the band it was cut from.
 */

import * as THREE from 'three';

/**
 * What stains or crosses a face, by index (the second number of a geometry's `lsStain` attribute; the first is how
 * much): 0 copper's blue-green, 1 iron's ochre, 2 the black of manganese and magnetite; 3 on the ground is where people
 * walk (trodden flat and paler). A geometry with no `lsStain` reads 0 for both, so it is unstained.
 */
export const STAIN = [[0.07, 0.2, 0.17], [0.42, 0.22, 0.06], [0.022, 0.021, 0.024]];

/** The four rocks of the formation, in linear colour. */
export const ROCK = {
  jasper: [0.42, 0.13, 0.085],
  chert: [0.5, 0.37, 0.31],
  hematite: [0.2, 0.19, 0.2],
  magnetite: [0.055, 0.053, 0.058]
};

const GLSL = /* glsl */ `
  varying vec3 vLsWorld;
  varying vec3 vLsNormal;
  // A hash with no sin(): the same on every GPU and in plain JS (\`h1\` below), so the ledges the faces are built with
  // (\`terrain.js\`) stand exactly at the iron-rich beds drawn here.
  float lsH1(float n) { n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
  float lsN1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(lsH1(i), lsH1(i + 1.0), f); }
  float lsH2(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
  float lsN2(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(lsH2(i), lsH2(i + vec2(1, 0)), u.x), mix(lsH2(i + vec2(0, 1)), lsH2(i + vec2(1, 1)), u.x), u.y);
  }
  // The beds: x is how much iron oxide (0 jasper or chert, 1 iron), y is 1 for magnetite and 0 for hematite, z is chert.
  vec3 lsBeds(vec3 p) {
    float y = p.y + (lsN2(p.xz * 0.035) - 0.5) * 1.1 + (lsN2(p.xz * 0.19) - 0.5) * 0.08;
    float meso = lsN1(y * 1.25 + 3.0);
    // The thin beds (about 11 cm): a pulse train, box-filtered over the pixel's footprint so that, far off, they
    // blend to their mix instead of aliasing into hairlines.
    // Each thin bed pinches and swells a few centimetres along the wall, as real ones do: never a ruled line.
    float t = (y + (lsN2(p.xz * 0.7 + p.y * 0.3) - 0.5) * 0.06) * 9.0 + lsN1(y * 2.7) * 1.7;
    float thr = mix(0.18, 0.62, smoothstep(0.35, 0.8, meso));
    float fw = max(fwidth(t), 1e-3);
    float i1 = floor(t + fw * 0.5) * thr + min(fract(t + fw * 0.5), thr);
    float i0 = floor(t - fw * 0.5) * thr + min(fract(t - fw * 0.5), thr);
    float iron = clamp((i1 - i0) / fw, 0.0, 1.0);
    float mag = step(0.58, lsN1(y * 0.9 + 11.0));
    float chert = smoothstep(0.45, 0.75, lsN1(y * 3.1 + 7.0));
    return vec3(iron, mag, chert);
  }
`;

/**
 * Put the banded rock on a material. `floorTint` colours the map where a surface faces up; `faceGrain` how much of the
 * map's grain shows on a face; `grainMean` the map's mean luminance (linear), so the grain is centred on 1 and the beds
 * keep their colour over whatever map is underneath. All three are uniforms (`material.userData.lsRock`): a photo
 * dressed on later (`lodestone.js` `initPacks`) changes them without a new program. The defaults are the procedural
 * gravel's.
 *
 * WHERE ROCK MEETS FLOOR. A geometry may carry `lsFoot` (1 + metres from the crease where a wall meets the floor; 0 or
 * absent for none): on a face it is the height over the floor, and the rock is darker and smoother below a ragged flood
 * line about 0.85 m up, with a thin line of pale silt at its top; on the ground it is the distance from the wall's foot,
 * and the floor is darker there with iron sand gathered in the crease.
 */
export function bandRock(material, { floorTint = [0.86, 0.72, 0.66], faceGrain = 0.55, grainMean = 1 / 2.6 } = {}) {
  const U = {
    uLsGrainMean: { value: grainMean },
    uLsFaceGrain: { value: faceGrain },
    uLsFloorTint: { value: new THREE.Vector3(...floorTint) }
  };
  material.userData.lsRock = U;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    Object.assign(shader.uniforms, U);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 lsStain;
        attribute float lsFoot;
        varying vec3 vLsWorld;
        varying vec3 vLsNormal;
        varying vec2 vLsStain;
        varying float vLsFoot;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vLsStain = lsStain;
        vLsFoot = lsFoot;
        {
          vec4 lsP = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            lsP = instanceMatrix * lsP;
          #endif
          vLsWorld = (modelMatrix * lsP).xyz;
          vLsNormal = normalize(mat3(modelMatrix) * objectNormal);
        }`);
    const J = ROCK.jasper, C = ROCK.chert, H = ROCK.hematite, M = ROCK.magnetite;
    const v3 = a => `vec3(${a.map(n => n.toFixed(4)).join(', ')})`;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${GLSL}
        uniform float uLsGrainMean, uLsFaceGrain;
        uniform vec3 uLsFloorTint;
        varying vec2 vLsStain;
        varying float vLsFoot;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lsFace = 1.0 - smoothstep(0.55, 0.82, normalize(vLsNormal).y);
        // An overhang's underside is a bedding plane, one bed: drawn without the warp, so a flat roof is one band and
        // only its scars, where a slab fell out, show the bed above.
        float lsDown = smoothstep(-0.45, -0.7, normalize(vLsNormal).y);
        vec3 lsB = lsBeds(vec3(vLsWorld.xz * (1.0 - lsDown), vLsWorld.y).xzy);
        float lsGrain = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        vec3 lsStone = mix(${v3(J)}, ${v3(C)}, lsB.z * 0.8);
        vec3 lsIron = mix(${v3(H)}, ${v3(M)}, lsB.y);
        vec3 lsRock = mix(lsStone, lsIron, lsB.x) * max(0.0, 1.0 - uLsFaceGrain + uLsFaceGrain * lsGrain / uLsGrainMean);
        // What has seeped down or crosses a face: a stain or a seam (\`lsStain\`: how much, and which).
        float lsStainW = vLsStain.y > 2.5 ? 0.0 : vLsStain.x;
        vec3 lsStainC = vLsStain.y < 0.5 ? ${v3(STAIN[0])} : (vLsStain.y < 1.5 ? ${v3(STAIN[1])} : ${v3(STAIN[2])});
        lsRock = mix(lsRock, lsStainC * (0.75 + lsGrain / uLsGrainMean * 0.35), clamp(lsStainW, 0.0, 1.0));
        // The flood line: below it the rock is darker and polished, at it a thin line of pale silt.
        float lsFootH = vLsFoot > 0.5 ? vLsFoot - 1.0 : 99.0;
        float lsFl = 0.85 + (lsN2(vLsWorld.xz * 0.9 + vLsWorld.y * 0.1) - 0.5) * 0.35;
        float lsBelow = 1.0 - smoothstep(lsFl - 0.08, lsFl + 0.04, lsFootH);
        float lsSilt = smoothstep(lsFl - 0.02, lsFl + 0.03, lsFootH) * (1.0 - smoothstep(lsFl + 0.05, lsFl + 0.14, lsFootH));
        lsRock *= 1.0 - 0.3 * lsBelow;
        lsRock = mix(lsRock, vec3(0.30, 0.17, 0.11), lsSilt * 0.45);
        // The dry wash's floor: its gravel, darker with iron sand where a surface lies lowest in its run.
        vec3 lsFloor = diffuseColor.rgb * uLsFloorTint;
        float lsSand = smoothstep(0.55, 0.85, lsN2(vLsWorld.xz * 0.45)) * 0.35;
        lsFloor = mix(lsFloor, ${v3(M)} * 2.2, lsSand * (1.0 - lsFace));
        // Where people walk (a ground vertex's \`lsStain\` with 3 for its second number): the gravel trodden flat and paler.
        float lsWorn = vLsStain.y > 2.5 ? clamp(vLsStain.x, 0.0, 1.0) : 0.0;
        lsFloor = mix(lsFloor, mix(lsFloor, ${v3(C)} * 1.25, 0.45), lsWorn * (1.0 - lsFace));
        // The crease at a wall's foot: in its shade, and dark with the iron sand the last flood left there.
        float lsCrease = 1.0 - smoothstep(0.0, 1.2, lsFootH);
        lsFloor = mix(lsFloor, lsFloor * 0.5 + ${v3(M)} * 0.8, lsCrease * 0.75 * (1.0 - lsFace));
        diffuseColor.rgb = mix(lsFloor, lsRock, lsFace);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.55, lsFace * lsB.x * (1.0 - lsB.y));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.48, lsFace * lsB.x * (1.0 - lsB.y));
        roughnessFactor *= 1.0 - 0.22 * lsBelow * lsFace;
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.82, (vLsStain.y > 2.5 ? clamp(vLsStain.x, 0.0, 1.0) : 0.0) * (1.0 - lsFace));`);
  };
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.customProgramCacheKey = () => `${prevKey}|lodestone-rock`;
  material.userData.bandedRock = true;
  material.needsUpdate = true;
  return material;
}

/* The banding's noise in plain JS, the same functions as the GLSL above (the hashes use no sin(), so they agree). */
const fr = v => v - Math.floor(v);
const h1 = n => { n = fr(n * 0.1031); n *= n + 33.33; n *= n + n; return fr(n); };
const n1 = x => { const i = Math.floor(x); let f = x - i; f = f * f * (3 - 2 * f); return h1(i) + (h1(i + 1) - h1(i)) * f; };
const h2 = (x, z) => {
  let px = fr(x * 233.34), pz = fr(z * 851.73);
  const d = px * (px + 23.45) + pz * (pz + 23.45);
  px += d; pz += d;
  return fr(px * pz);
};
const n2 = (x, z) => {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fz;
};

/** The height a point's bed was laid at: `y` with the formation's gentle warp taken out (as `lsBeds`). */
export const bedY = (x, y, z) => y + (n2(x * 0.035, z * 0.035) - 0.5) * 1.1 + (n2(x * 0.19, z * 0.19) - 0.5) * 0.08;

/**
 * How iron-rich (so how hard) the beds are at a point, 0..1: the share of the thin beds that are iron oxide there. The
 * iron-rich beds resist the water and stand proud as ledges; `terrain.js` builds the faces from this.
 */
export function bedHardness(x, y, z) {
  const meso = n1(bedY(x, y, z) * 1.25 + 3);
  const t = Math.min(1, Math.max(0, (meso - 0.35) / 0.45));
  return t * t * (3 - 2 * t);
}

/** The band at height `y` (no warp), in plain JS: 'jasper' | 'chert' | 'hematite' | 'magnetite'. */
export function bandAt(y) {
  const meso = n1(y * 1.25 + 3);
  const micro = ((y * 9 + n1(y * 2.7) * 1.7) % 1 + 1) % 1;
  const t = Math.min(1, Math.max(0, (meso - 0.35) / 0.45));
  const iron = micro < 0.18 + (0.62 - 0.18) * t * t * (3 - 2 * t);
  if (iron) return n1(y * 0.9 + 11) > 0.58 ? 'magnetite' : 'hematite';
  return n1(y * 3.1 + 7) > 0.6 ? 'chert' : 'jasper';
}

/** A colour for a band, as a THREE.Color (linear). */
export const bandColor = name => new THREE.Color(...ROCK[name]);
