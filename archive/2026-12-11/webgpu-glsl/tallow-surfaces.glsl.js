// Archived 2026-12-11 from src/three/tallow/surfaces.js: the salt-weather patch under WebGLRenderer.

const SALT_NOISE = /* glsl */ `
  float sH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 17853.231); }
  float sN(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sH(i), sH(i + vec2(1.0, 0.0)), f.x), mix(sH(i + vec2(0.0, 1.0)), sH(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float sF(vec2 p) { return 0.55 * sN(p) + 0.3 * sN(p * 2.3 + 7.1) + 0.15 * sN(p * 5.1 - 3.7); }
`;

/**
 * Crust a prop's material with salt.
 *
 * @param {THREE.Material} mat a MeshStandardMaterial (anything else is left alone)
 * @param {{ ground: THREE.Texture, creep?: number, top?: number, tide?: number }} o
 *   creep — how high the crust climbs (metres at full noise); top — salt on
 *   up-facing surfaces; tide — the dried brine lines above the crust.
 */
export function applySaltWeather(mat, { ground, creep = 0.55, top = 0.45, tide = 0.3 } = {}) {
  if (!mat || !mat.isMeshStandardMaterial || mat.userData.tallowSalt) return;
  if (mat.transparent || mat.userData.noSalt) return;
  mat.userData.tallowSalt = true;
  const uniforms = {
    uSGround: { value: ground },
    uSHalf: { value: GROUND_HALF },
    uSCreep: { value: creep },
    uSTop: { value: top },
    uSTide: { value: tide }
  };
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSW;
        varying vec3 vSN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 sp = vec4(transformed, 1.0);
          vec3 sn = objectNormal;
          #ifdef USE_INSTANCING
            sp = instanceMatrix * sp;
            sn = mat3(instanceMatrix) * sn;
          #endif
          vSW = (modelMatrix * sp).xyz;
          vSN = normalize(mat3(modelMatrix) * sn);
        }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uSGround;
        uniform float uSHalf;
        uniform float uSCreep;
        uniform float uSTop;
        uniform float uSTide;
        varying vec3 vSW;
        varying vec3 vSN;
        float sSalt = 0.0;
        ${SALT_NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec2 gUv = (vSW.xz + uSHalf) / (2.0 * uSHalf);
          float g = texture2D(uSGround, gUv).r * 8.0 - 6.0;
          float above = vSW.y - g;
          vec3 N = normalize(vSN);
          float n1 = sF(vSW.xz * 2.7 + vSW.y * 1.9);
          float n2 = sF(vec2(vSW.x + vSW.z, vSW.y * 0.4) * 0.8);
          // The crust climbs higher on the windward side and in sheltered corners.
          float line = uSCreep * (0.35 + 0.9 * n2);
          float creep = 1.0 - smoothstep(line * 0.45, line, above + (n1 - 0.5) * 0.14);
          creep *= smoothstep(-2.5, -0.2, above + 2.0);
          // Salt settles on whatever faces up, patchily.
          float up = smoothstep(0.62, 0.95, N.y) * uSTop * smoothstep(0.35, 0.75, n1 + (n2 - 0.5) * 0.4);
          // Dried brine lines: thin horizontal bands just above the crust.
          float tidePh = above * 19.0 + n2 * 2.5;
          float tideL = smoothstep(0.86, 0.98, sin(tidePh)) * (1.0 - smoothstep(line, line + 1.1, above));
          tideL *= uSTide * smoothstep(0.0, 0.15, above) * (1.0 - abs(N.y));
          sSalt = clamp(max(creep, up) + tideL, 0.0, 1.0);
          vec3 saltC = vec3(0.68, 0.65, 0.59) * (0.9 + 0.16 * n1);   // linear
          // A dirty grey band at the very foot, where the crust holds grit.
          saltC = mix(saltC * vec3(0.8, 0.77, 0.72), saltC, smoothstep(0.0, 0.12, above));
          diffuseColor.rgb = mix(diffuseColor.rgb, saltC, sSalt);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.96, sSalt);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.0, sSalt);`);
  };
  const key = `${prevKey}|tallow-salt:${creep}:${top}:${tide}`;
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
}