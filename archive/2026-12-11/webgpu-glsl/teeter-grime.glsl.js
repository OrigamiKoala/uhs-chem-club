// Archived 2026-12-11 from src/three/teeter/grime.js: addFootGrime under WebGLRenderer.

export function addFootGrime(material, { damp = 0.36, salt = 0.5 } = {}) {
  if (!material || material.userData.footGrime) return material;
  material.userData.footGrime = true;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uTtDamp = { value: damp };
    shader.uniforms.uTtSalt = { value: salt };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float ttFoot;
        varying float vTtFootH;
        varying vec3 vTtFPos;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 ttw = modelMatrix * vec4(transformed, 1.0);
          vTtFPos = ttw.xyz;
          vTtFootH = ttw.y - ttFoot;
        }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTtDamp;
        uniform float uTtSalt;
        varying float vTtFootH;
        varying vec3 vTtFPos;
        float ttDampV = 0.0;
        float ttSaltV = 0.0;
        float ttgH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ttgN(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(ttgH(i), ttgH(i + vec2(1.0, 0.0)), f.x), mix(ttgH(i + vec2(0.0, 1.0)), ttgH(i + vec2(1.0, 1.0)), f.x), f.y);
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          // Along the wall: the walls run north-south or east-west, so x + z is a distance along any of them.
          float s = vTtFPos.x * 0.83 + vTtFPos.z;
          float h = vTtFootH + (ttgN(vec2(s * 0.9, 1.3)) - 0.5) * 0.14;
          float hp = max(h, 0.0);
          ttDampV = (exp(-hp / 0.26) * 0.75 + exp(-hp / 1.05) * 0.25) * step(-3.0, h);
          // The tide line wanders up and down the wall (0.4 to 0.9 m) and thins and breaks along it.
          float t0 = 0.62 + (ttgN(vec2(s * 0.21, 7.1)) - 0.5) * 0.5;
          float top = t0 + 0.18 + 0.38 * ttgN(vec2(s * 1.3, 3.3));
          float band = smoothstep(t0 - 0.06, t0 + 0.02, h) * (1.0 - smoothstep(t0 + 0.05, top, h));
          band *= smoothstep(0.25, 0.75, ttgN(vec2(s * 2.7, h * 5.0)) * 0.6 + ttgN(vec2(s * 0.6, 9.0)) * 0.6);
          ttSaltV = band * uTtSalt;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.89, 0.85), ttSaltV);
          diffuseColor.rgb *= 1.0 - ttDampV * uTtDamp;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor - ttDampV * uTtDamp * 0.45 + ttSaltV * 0.1, 0.04, 1.0);`);
  };
  const key = `${prevKey}|ttgrime:${damp}:${salt}`;
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}