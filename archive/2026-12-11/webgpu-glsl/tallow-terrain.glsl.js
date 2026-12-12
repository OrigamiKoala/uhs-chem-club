// Archived 2026-12-11 from src/three/tallow/terrain.js: createTallowTerrainMaterial's shader under WebGLRenderer.

  const uniforms = {
    uGrit: { value: grit },
    uMacro: { value: macro },
    uStrata: { value: strata },
    uRuts: { value: ruts.list },
    uRutBox: { value: ruts.boxes },
    uRutSpan: { value: ruts.spans },
    uRutLines: { value: ruts.lineN },
    uPaths: { value: paths.list },
    uPathBox: { value: paths.boxes },
    uPathSpan: { value: paths.spans },
    uPathLines: { value: paths.lineN },
    // The crystal grain at the player's feet: the procedural grit normal and a neutral grey until the
    // photographed pack lands, then the photo's normal and its high-passed luminance (`setTallowGrain`).
    uGrainAlb: { value: neutralGrey() },
    uGritTile: { value: GRIT_TILE },
    uGrainK: { value: 0.0 },
    uGritK: { value: 0.35 },
    // Contact occlusion: the ground darkens toward the foot of every building and round structure.
    uContactBox: { value: Array.from({ length: MAX_CONTACT_BOXES }, () => new THREE.Vector4()) },
    uContactN: { value: 0 },
    uContactCirc: { value: Array.from({ length: MAX_CONTACT_CIRCLES }, () => new THREE.Vector4()) },
    uContactCN: { value: 0 }
  };
  mat.userData.terrainUniforms = uniforms;
  mat.userData.surfaceMaps.push(uniforms.uGrainAlb.value);

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, tallowSkyUniforms, tallowHazeUniforms);
    shader.vertexShader = patchFogVertex(shader.vertexShader)
      .replace('#include <common>', `#include <common>
        attribute vec4 aMask;
        varying vec4 vMask;
        varying vec3 vTW;
        varying vec3 vTN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vMask = aMask;
        vTW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTN = normalize(mat3(modelMatrix) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uGrit;
        uniform sampler2D uMacro;
        uniform sampler2D uStrata;
        uniform vec4 uRuts[${MAX_RUTS}];
        uniform vec4 uRutBox[${MAX_TRACK_LINES}];
        uniform vec2 uRutSpan[${MAX_TRACK_LINES}];
        uniform int uRutLines;
        uniform vec4 uPaths[${MAX_PATHS}];
        uniform vec4 uPathBox[${MAX_TRACK_LINES}];
        uniform vec2 uPathSpan[${MAX_TRACK_LINES}];
        uniform int uPathLines;
        uniform sampler2D uGrainAlb;
        uniform float uGritTile;
        uniform float uGrainK;
        uniform float uGritK;
        uniform vec4 uContactBox[${MAX_CONTACT_BOXES}];
        uniform int uContactN;
        uniform vec4 uContactCirc[${MAX_CONTACT_CIRCLES}];
        uniform int uContactCN;
        varying vec4 vMask;
        varying vec3 vTW;
        varying vec3 vTN;
        float gCamD;
        float gRut;
        float gRutEdge;
        float gPath;
        float gWet;
        float gDamp;
        float gRock;
        float gSeg(vec2 p, vec4 s, out float along, out float side) {
          vec2 a = s.xy, b = s.zw, ab = b - a;
          float L = max(length(ab), 1e-3);
          vec2 t = ab / L;
          vec2 ap = p - a;
          along = clamp(dot(ap, t), 0.0, L);
          side = dot(ap, vec2(-t.y, t.x));
          return length(ap - t * along);
        }
        float gH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float gN(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), f.x), f.y);
        }`)
      .replace('#include <fog_pars_fragment>', `
        #ifdef USE_FOG
          ${TALLOW_FOG_PARS}
        #endif`)
      .replace('#include <map_fragment>', `
        gCamD = distance(cameraPosition, vTW);
        gWet = vMask.y;
        gDamp = vMask.z;
        gRock = vMask.x;
        float m1 = texture2D(uMacro, vTW.xz / 310.0).r;
        float m2 = texture2D(uMacro, vTW.xz / 47.0 + 0.37).r;
        // Two scales of one crust, rotated against each other.
        vec2 uvB = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.37 + vec2(0.31, 0.57);
        vec3 cA = texture2D(map, vMapUv).rgb;
        vec3 cB = texture2D(map, uvB).rgb;
        vec3 ground = mix(cA, cB, 0.25 + 0.35 * smoothstep(0.35, 0.7, m2));
        // Far off, the crust is its average: the ridges merge into a white field.
        vec3 avg = vec3(0.60, 0.575, 0.52);   // linear: the crust's mean
        ground = mix(ground, avg * (0.95 + 0.1 * m2), smoothstep(60.0, 260.0, gCamD) * 0.7);
        ground *= 0.9 + 0.2 * m1;
        ground = mix(ground, ground * vec3(1.03, 0.99, 0.93), smoothstep(0.55, 0.8, m2) * 0.5);

        // Crystal grain, photographed: a high-passed detail layer that fades out by 25 m.
        {
          vec2 gu = mat2(0.96, -0.28, 0.28, 0.96) * vTW.xz / uGritTile;
          float gl = texture2D(uGrainAlb, gu).r;
          ground *= 1.0 + (gl - 0.5) * 0.55 * uGrainK * (1.0 - smoothstep(6.0, 25.0, gCamD));
        }
        // Contact occlusion round every footprint: darker at the foot, gone by about two metres.
        {
          float occ = 0.0;
          for (int i = 0; i < ${MAX_CONTACT_BOXES}; i++) {
            if (i >= uContactN) break;
            vec4 b = uContactBox[i];
            vec2 q = abs(vTW.xz - b.xy) - b.zw;
            float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
            d = max(d, 0.0);
            occ = max(occ, max(exp(-d / 0.3), 0.6 * exp(-d / 1.6)));
          }
          for (int i = 0; i < ${MAX_CONTACT_CIRCLES}; i++) {
            if (i >= uContactCN) break;
            vec4 c = uContactCirc[i];
            float d = distance(vTW.xz, c.xy) - c.z;
            d = max(d, 0.0);
            occ = max(occ, max(exp(-d / 0.3), 0.6 * exp(-d / (0.6 + 0.15 * c.z))) * c.w);
          }
          ground *= 1.0 - 0.45 * occ;
        }

        // Damp: greyer and darker where brine sits under the skin.
        ground = mix(ground, ground * vec3(0.78, 0.77, 0.76), gDamp * 0.7);

        // Tracks and paths. Each polyline is tested by its box first, so a
        // pixel away from every track (nearly all of them) pays for eleven
        // box tests rather than thirty-five segments and their noise.
        gRut = 0.0; gRutEdge = 0.0; gPath = 0.0;
        for (int l = 0; l < ${MAX_TRACK_LINES}; l++) {
          if (l >= uRutLines) break;
          vec4 bb = uRutBox[l];
          if (vTW.x < bb.x || vTW.z < bb.y || vTW.x > bb.z || vTW.z > bb.w) continue;
          int s1i = int(uRutSpan[l].y);
          for (int i = int(uRutSpan[l].x); i < s1i; i++) {
            float along, side;
            float d = gSeg(vTW.xz, uRuts[i], along, side);
            if (d > 3.2) continue;
            // Wheels wander; so do the ruts they leave.
            float wob = (gN(vec2(along * 0.07, float(i) * 3.1)) - 0.5) * 0.9;
            float s1 = abs(abs(side + wob) - 1.2);
            float s2 = abs(abs(side + wob * 0.6 + 0.45) - 1.25);
            float rut = max(1.0 - smoothstep(0.12, 0.34, s1), 0.55 * (1.0 - smoothstep(0.1, 0.26, s2)));
            float brk = smoothstep(0.25, 0.6, gN(vec2(along * 0.6, side * 3.0 + float(i))));
            gRut = max(gRut, rut * (0.55 + 0.45 * brk));
            gRutEdge = max(gRutEdge, (1.0 - smoothstep(0.34, 0.6, s1)) * (1.0 - rut));
          }
        }
        for (int l = 0; l < ${MAX_TRACK_LINES}; l++) {
          if (l >= uPathLines) break;
          vec4 bb = uPathBox[l];
          if (vTW.x < bb.x || vTW.z < bb.y || vTW.x > bb.z || vTW.z > bb.w) continue;
          int s1i = int(uPathSpan[l].y);
          for (int i = int(uPathSpan[l].x); i < s1i; i++) {
            float along, side;
            float d = gSeg(vTW.xz, uPaths[i], along, side);
            // A path is its segment, not the whole line it lies on: past 1.1 m
            // (half-width and wobble) nothing is drawn.
            if (d > 1.1) continue;
            float wob = (gN(vec2(along * 0.11, float(i) * 1.7)) - 0.5) * 0.5;
            gPath = max(gPath, 1.0 - smoothstep(0.35, 0.8, abs(side + wob)));
          }
        }
        // The skin broken: rust-red mud under the salt, wet and dark in the rut bottom.
        vec3 mud = vec3(0.19, 0.082, 0.048) * (0.8 + 0.3 * gN(vTW.xz * 3.0));
        ground = mix(ground, mud, gRut * 0.85);
        // Crushed crust thrown up either side of a rut: whiter, chalkier.
        ground = mix(ground, vec3(0.70, 0.67, 0.61), gRutEdge * 0.35);
        // Trodden: the ridges flattened into a grey, faintly pink track.
        ground = mix(ground, ground * vec3(0.84, 0.8, 0.78), gPath * 0.55);

        // Mirror flats: under the brine the crust is dark and drowned.
        ground = mix(ground, vec3(0.15, 0.14, 0.125), gWet * 0.8);

        // The shore: bedded rock by altitude, salt drifted over its flats.
        if (gRock > 0.002) {
          vec3 bed = texture2D(uStrata, vec2(0.5, (vTW.y + 40.0) / 256.0 + m1 * 0.02)).rgb;
          bed *= 0.8 + 0.3 * m2;
          float steep = 1.0 - clamp(normalize(vTN).y, 0.0, 1.0);
          ground = mix(ground, bed, gRock * smoothstep(0.02, 0.2, steep + gRock * 0.08));
        }
        vec4 sampledDiffuseColor = vec4(ground, 1.0);
        diffuseColor *= sampledDiffuseColor;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.5, gDamp * 0.6);
        roughnessFactor = mix(roughnessFactor, 0.62, gRut * 0.7);
        roughnessFactor = mix(roughnessFactor, 0.4, gWet);`)
      .replace('#include <normal_fragment_maps>', `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
          vec3 mapN2 = texture2D(normalMap, mat2(0.8, -0.6, 0.6, 0.8) * vNormalMapUv * 0.37 + vec2(0.31, 0.57)).xyz * 2.0 - 1.0;
          mapN.xy = mix(mapN.xy, mapN2.xy, 0.3);
          vec3 gritN = texture2D(uGrit, mat2(0.96, -0.28, 0.28, 0.96) * vTW.xz / uGritTile).xyz * 2.0 - 1.0;
          mapN.xy += gritN.xy * uGritK * (1.0 - smoothstep(3.0, 12.0, gCamD));
          float flatK = max(gWet, max(gPath * 0.7, gRut * 0.5));
          mapN.xy *= normalScale * (1.0 - flatK) * (1.0 - 0.8 * smoothstep(30.0, 180.0, gCamD));
          normal = normalize(tbn * mapN);
        #endif
      `)
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          {
            vec3 gV = normalize(vTW - cameraPosition);
            // Standing brine is a mirror: the sky and the ranges, given back.
            if (gWet > 0.01) {
              vec3 rd = reflect(gV, vec3(0.0, 1.0, 0.0));
              rd.y = max(rd.y, 0.0005);
              float fres = 0.05 + 0.95 * pow(1.0 - max(-gV.y, 0.0), 5.0);
              float shiver = (gN(vTW.xz * 0.8 + uTTime * 0.4) - 0.5) * 0.004;
              rd.y += shiver;
              vec3 refl = tlSky(normalize(rd)) * vec3(0.93, 0.92, 0.9);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, tlOut(refl), gWet * clamp(fres * 1.1 + 0.25, 0.0, 0.92));
            }
            // Mirage over the far pan: the low sky, trembling on the ground.
            float grazing = 1.0 - smoothstep(0.004, 0.035, -gV.y);
            float mir = smoothstep(240.0, 620.0, gCamD) * grazing * (1.0 - gRock) * 0.75;
            if (mir > 0.001) {
              vec3 md = vec3(gV.x, abs(gV.y) + 0.002 + (gN(vec2(vTW.x * 0.05, uTTime * 1.3)) - 0.5) * 0.004, gV.z);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, tlOut(tlSky(normalize(md))), mir);
            }
          }
          ${TALLOW_FOG_APPLY}
        #endif`);
  };
  mat.customProgramCacheKey = () => 'tallow-terrain-v3';
  return mat;
}