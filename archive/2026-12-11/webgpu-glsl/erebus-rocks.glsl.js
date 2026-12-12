// Archived 2026-12-11 from src/three/erebus/rocks.js: createRockMaterial's shader under WebGLRenderer.

  const uniforms = {
    uRDetail: { value: detail.map },
    uRDetailN: { value: detail.normalMap },
    uRSand: { value: sand },
    uRMacro: { value: macro },
    uRStrata: { value: strata },
    uRSandCover: { value: sandCover },
    uRVarnish: { value: varnish }
  };
  mat.userData.rockUniforms = uniforms;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRW;
        varying vec3 vRN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 rp = vec4(transformed, 1.0);
          vec3 rn = objectNormal;
          #ifdef USE_INSTANCING
            rp = instanceMatrix * rp;
            rn = mat3(instanceMatrix) * rn;
          #endif
          vRW = (modelMatrix * rp).xyz;
          vRN = normalize(mat3(modelMatrix) * rn);
        }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uRDetail;
        uniform sampler2D uRDetailN;
        uniform sampler2D uRSand;
        uniform sampler2D uRMacro;
        uniform sampler2D uRStrata;
        uniform float uRSandCover;
        uniform float uRVarnish;
        varying vec3 vRW;
        varying vec3 vRN;
        vec3 rTriW;
        float rSandAmt;
        vec3 rTriBlend(vec3 n) {
          vec3 w = pow(abs(n), vec3(4.0));
          return w / (w.x + w.y + w.z);
        }`)
      .replace('#include <map_fragment>', `
        {
          vec3 N = normalize(vRN);
          rTriW = rTriBlend(N);
          const float S = 0.33;
          vec3 dx = texture2D(uRDetail, vRW.zy * S).rgb;
          vec3 dy = texture2D(uRDetail, vRW.xz * S).rgb;
          vec3 dz = texture2D(uRDetail, vRW.xy * S).rgb;
          vec3 det = dx * rTriW.x + dy * rTriW.y + dz * rTriW.z;
          float lum = dot(det, vec3(0.33));
          float m = texture2D(uRMacro, vRW.xz / 37.0 + vRW.y / 53.0).r;
          // Bed contacts wander a little, as real ones do across a face.
          float yb = vRW.y + (m - 0.5) * 1.1;
          vec3 bed = texture2D(uRStrata, vec2(0.5, (yb - (${STRATA_Y0.toFixed(1)})) / ${STRATA_SPAN.toFixed(1)})).rgb;
          vec3 c = bed * (0.55 + 0.9 * lum);
          // Desert varnish: manganese streaks down the steep faces.
          float steep = 1.0 - abs(N.y);
          float streak = texture2D(uRMacro, vec2((vRW.x + vRW.z) * 0.09, vRW.y * 0.006)).r;
          c *= 1.0 - uRVarnish * steep * smoothstep(0.45, 0.8, streak) * 0.45;
          // Sand lies on whatever faces up.
          vec3 sand = texture2D(uRSand, vRW.xz / 5.0).rgb;
          rSandAmt = uRSandCover * smoothstep(0.55, 0.85, N.y + (m - 0.5) * 0.5 + (lum - 0.5) * 0.3);
          c = mix(c, sand * 0.95, rSandAmt);
          diffuseColor.rgb *= c;
        }`)
      .replace('#include <normal_fragment_maps>', `
        #ifndef ROCK_LITE
        {
          vec3 N = normalize(vRN);
          const float S = 0.33;
          // Two scales of the same bedded grain. Each projection's tangent x/y
          // run along the two world axes it is sampled on, matching pbr-kit's
          // OpenGL-style maps (+y is +v), so no channel is flipped.
          vec3 tx = texture2D(uRDetailN, vRW.zy * S).xyz * 2.0 - 1.0;
          vec3 ty = texture2D(uRDetailN, vRW.xz * S).xyz * 2.0 - 1.0;
          vec3 tz = texture2D(uRDetailN, vRW.xy * S).xyz * 2.0 - 1.0;
          vec3 fx = texture2D(uRDetailN, vRW.zy * S * 3.7 + 0.31).xyz * 2.0 - 1.0;
          vec3 fy = texture2D(uRDetailN, vRW.xz * S * 3.7 + 0.31).xyz * 2.0 - 1.0;
          vec3 fz = texture2D(uRDetailN, vRW.xy * S * 3.7 + 0.31).xyz * 2.0 - 1.0;
          tx = vec3(tx.xy + fx.xy * 0.6, tx.z); ty = vec3(ty.xy + fy.xy * 0.6, ty.z); tz = vec3(tz.xy + fz.xy * 0.6, tz.z);
          float k = 1.5 * (1.0 - rSandAmt * 0.7);
          tx.xy *= k; ty.xy *= k; tz.xy *= k;
          // Whiteout blend (Golus): each projection's normal swizzled back into world space.
          tx = vec3(tx.xy + N.zy, abs(tx.z) * N.x);
          ty = vec3(ty.xy + N.xz, abs(ty.z) * N.y);
          tz = vec3(tz.xy + N.xy, abs(tz.z) * N.z);
          vec3 wN = normalize(tx.zyx * rTriW.x + ty.xzy * rTriW.y + tz.xyz * rTriW.z);
          normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
        }
        #endif`);
  };
  mat.customProgramCacheKey = () => (lite ? 'erebus-rock-lite-v1' : 'erebus-rock-v1');
  return mat;
}