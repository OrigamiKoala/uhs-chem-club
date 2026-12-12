// Archived 2026-12-11 from src/three/lodestone/rock.js: the banded-rock GLSL and bandRock under WebGLRenderer.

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