// Archived 2026-12-11 from src/three/brinewire.js: steepGround under WebGLRenderer.

function steepGround(material) {
  if (material.userData.bwSteep) return material;
  material.userData.bwSteep = true;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBwSteepP;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vBwSteepP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBwSteepP;
        float bwSteepK = 0.0;
        #ifdef USE_MAP
          uniform mat3 mapTransform;
        #endif`)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
        {
          vec3 gn = normalize(cross(dFdx(vBwSteepP), dFdy(vBwSteepP)));
          float steep = smoothstep(0.45, 0.8, 1.0 - abs(gn.y));
          bwSteepK = steep;
          vec2 side = (abs(gn.x) > abs(gn.z) ? vBwSteepP.zy : vBwSteepP.xy) / 7.0;
          vec2 sideUv = (mapTransform * vec3(side, 1.0)).xy;
          vec4 top = texture2D(map, vMapUv);
          vec4 cliff = steep > 0.001 ? texture2D(map, sideUv) : top;
          diffuseColor *= mix(top, cliff, steep);
        }
        #endif`)
      // On a cliff the photo's relief and the anti-tile sample would still read the smeared top-down uv: drop both there.
      .replace('float w = smoothstep(0.35, 0.65, wvN(vWVPos * 0.31 + 5.0)) * uWVTile;',
        'float w = smoothstep(0.35, 0.65, wvN(vWVPos * 0.31 + 5.0)) * uWVTile * (1.0 - bwSteepK);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 bwFlatN = normal;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, bwFlatN, bwSteepK));`);
  };
  const key = `${prevKey}|bwSteep`;
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}