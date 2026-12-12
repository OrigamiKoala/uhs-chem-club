// Archived 2026-12-11 from src/three/cinderhalo/ground.js: the fused-floor patch under WebGLRenderer.

  const G = PARTS.G;
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    // After the normal map and before the lights: roughness and normal are final here.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uEGOn > 0.5) {
        float chD = length(vEGPos.xz - vec2(${G.x.toFixed(1)}, ${G.z.toFixed(1)}));
        float chGlass = (1.0 - smoothstep(${(G.r - 3).toFixed(1)}, ${(G.r + 1).toFixed(1)}, chD)) * smoothstep(0.92, 0.98, normalize(vEGN).y);
        float chMottle = egNoise(vEGPos.xz * 0.45) * 0.6 + egNoise(vEGPos.xz * 2.1) * 0.4;
        roughnessFactor = mix(roughnessFactor, 0.22 + chMottle * 0.22, chGlass);
        normal = normalize(mix(normal, nonPerturbedNormal, chGlass * 0.7));
      }`);
  };
  const key = `${prevKey}|cinderGlass:v1`;
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return u;
}