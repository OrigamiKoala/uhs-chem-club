// Archived 2026-12-11 from src/three/kettle/terrain.js: patchKettleGround under WebGLRenderer.

export const ktGroundUniforms = {
  uKtSlag: { value: null },
  uKtSlagOn: { value: 0 }
};

export function patchKettleGround(mat) {
  if (!mat || mat.userData.ktGround) return mat;
  mat.userData.ktGround = true;
  if (!ktGroundUniforms.uKtSlag.value) {
    const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    t.needsUpdate = true;
    ktGroundUniforms.uKtSlag.value = t;
  }
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    shader.uniforms.uKtSlag = ktGroundUniforms.uKtSlag;
    shader.uniforms.uKtSlagOn = ktGroundUniforms.uKtSlagOn;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float kheap;
        varying float vKHeap;
        varying vec3 vKtGPos;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vKHeap = kheap;
        vKtGPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uKtSlag;
        uniform float uKtSlagOn;
        varying float vKHeap;
        varying vec3 vKtGPos;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (vKHeap > 0.001) {
          vec3 heapCol = diffuse * 0.82;
          if (uKtSlagOn > 0.5) {
            // Clinker in world metres, a second rotated coarser sample against repeats (the photo's linear mean is 0.23).
            vec2 q = vKtGPos.xz;
            vec3 a = texture2D(uKtSlag, q / 2.0).rgb;
            vec3 b = texture2D(uKtSlag, mat2(0.8, -0.6, 0.6, 0.8) * q / 5.3 + 0.37).rgb;
            float w = smoothstep(0.3, 0.7, fract(sin(dot(floor(q / 7.0), vec2(12.9898, 78.233))) * 43758.5453));
            heapCol = diffuse * mix(a, b, 0.35 + 0.3 * w) * 2.6;
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, heapCol, vKHeap);
        }`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps
        .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - 0.85 * vKHeap);'));
  };
  const key = `${prevKey}|ktground`;
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return mat;
}

