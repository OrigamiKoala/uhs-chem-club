// Archived 2026-12-11 from src/three/ligar/terrain.js: createLigarTerrainMaterial under WebGLRenderer.

export function createLigarTerrainMaterial({ stone, grit, detail, macro, tracks }) {
  const mat = new THREE.MeshStandardMaterial({
    map: stone.map,
    normalMap: stone.normalMap,
    roughnessMap: stone.roughnessMap,
    aoMap: stone.aoMap,
    aoMapIntensity: 0.8,
    roughness: 1.0,
    metalness: 0.0,
    normalScale: new THREE.Vector2(1.0, 1.0)
  });
  mat.userData.ligarAir = true;
  mat.userData.surfaceMaps = [stone.map, stone.normalMap, stone.roughnessMap, stone.aoMap,
    grit.map, grit.normalMap, grit.roughnessMap, detail, macro].filter(Boolean);

  const ruts = segments(tracks?.ruts, MAX_RUTS, 3.3);
  const uniforms = {
    uGritMap: { value: grit.map },
    uGritNormal: { value: grit.normalMap },
    uGritRough: { value: grit.roughnessMap },
    uDetail: { value: detail },
    uMacro: { value: macro },
    uRuts: { value: ruts.list },
    uRutBox: { value: ruts.boxes },
    uRutSpan: { value: ruts.spans },
    uRutLines: { value: ruts.lineN }
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, ligarSkyUniforms, ligarHazeUniforms);
    shader.vertexShader = patchFogVertex(shader.vertexShader)
      .replace('#include <common>', `#include <common>
        attribute vec4 aMask;
        varying vec4 vMask;
        varying vec3 vGW;
        varying vec3 vGN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vMask = aMask;
        vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vGN = normalize(mat3(modelMatrix) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uGritMap;
        uniform sampler2D uGritNormal;
        uniform sampler2D uGritRough;
        uniform sampler2D uDetail;
        uniform sampler2D uMacro;
        uniform vec4 uRuts[${MAX_RUTS}];
        uniform vec4 uRutBox[${MAX_TRACK_LINES}];
        uniform vec2 uRutSpan[${MAX_TRACK_LINES}];
        uniform int uRutLines;
        varying vec4 vMask;
        varying vec3 vGW;
        varying vec3 vGN;
        float gCamD;
        float gJoint;
        float gRim;
        float gWet;
        float gYard;
        float gAsh;
        float gRut;
        float gCliff;
        vec2 gTilt;
        vec2 gRimDir;
        float gH1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        vec2 gH2(vec2 p) {
          return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
        }
        float gN(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gH1(i), gH1(i + vec2(1.0, 0.0)), f.x), mix(gH1(i + vec2(0.0, 1.0)), gH1(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        // The column tops: an irregular polygon field. Returns the distance to
        // the nearest joint in .x, the cell id in .yz, and in gRimDir the way
        // to that joint (for the bevel).
        vec3 gCells(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 mr = vec2(0.0), mg = vec2(0.0);
          float md = 8.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = 0.15 + 0.7 * gH2(i + g);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md) { md = d; mr = r; mg = g; }
          }
          float ed = 8.0;
          vec2 edir = vec2(0.0);
          // Sites are jittered within 0.15–0.85 of their cell, so the nearest
          // joint is always among the 3 x 3 round the winner.
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = mg + vec2(float(x), float(y));
            vec2 o = 0.15 + 0.7 * gH2(i + g);
            vec2 r = g + o - f;
            vec2 dd = r - mr;
            if (dot(dd, dd) > 1e-5) {
              float e = dot(0.5 * (mr + r), normalize(dd));
              if (e < ed) { ed = e; edir = normalize(dd); }
            }
          }
          gRimDir = edir;
          return vec3(ed, i + mg);
        }
        float gSeg(vec2 p, vec4 s, out float along, out float side) {
          vec2 a = s.xy, b = s.zw, ab = b - a;
          float L = max(length(ab), 1e-3);
          vec2 t = ab / L;
          vec2 ap = p - a;
          along = clamp(dot(ap, t), 0.0, L);
          side = dot(ap, vec2(-t.y, t.x));
          return length(ap - t * along);
        }`)
      .replace('#include <fog_pars_fragment>', `
        #ifdef USE_FOG
          ${LIGAR_FOG_PARS}
        #endif`)
      .replace('#include <map_fragment>', `
        gCamD = distance(cameraPosition, vGW);
        gYard = vMask.x;
        gAsh = vMask.y;
        gWet = vMask.z;
        float tone = vMask.w;
        vec3 Ng = normalize(vGN);
        gCliff = 1.0 - smoothstep(0.55, 0.8, Ng.y);
        float m1 = texture2D(uMacro, vGW.xz / 280.0).r;
        float m2 = texture2D(uMacro, vGW.xz / 41.0 + 0.37).r;
        float near = 1.0 - smoothstep(55.0, 140.0, gCamD);

        // THE COLUMN TOPS.
        // Past two hundred metres a stone is under a pixel and the pavement is
        // drawn as its average below, so the cell search is skipped there.
        float edge = 1.0;
        float cr = 0.5, cr2 = 0.0;
        gTilt = vec2(0.0);
        gRimDir = vec2(0.0);
        if (gCamD < 200.0) {
          vec3 cc = gCells(vGW.xz / 1.05);
          edge = cc.x * 1.05;
          vec2 cid = cc.yz;
          cr = gH1(cid * 1.37);
          cr2 = gH1(cid * 0.71 + 5.3);
          gTilt = (gH2(cid + 3.1) - 0.5) * 0.16;
        }
        // A stone sunk a little is where water and dust sit first.
        float sunk = step(0.72, cr2);
        gJoint = (1.0 - smoothstep(0.012, 0.035 + 0.03 * sunk, edge)) * near;
        gRim = (1.0 - smoothstep(0.03, 0.11, edge)) * near;

        vec3 stoneC = texture2D(map, vMapUv).rgb;
        stoneC *= 0.78 + 0.42 * cr;                          // every stone its own
        stoneC *= 0.85 + 0.3 * m1;
        stoneC = mix(stoneC, stoneC * vec3(1.12, 1.0, 0.86), smoothstep(0.55, 0.8, m2) * 0.4);
        // Weathered rims are paler: the edge dries first and catches dust.
        stoneC = mix(stoneC, stoneC * 1.35 + vec3(0.02, 0.016, 0.01), gRim * 0.35);
        // Lichen: orange and grey-green crusts on the stones nobody walks.
        float lich = smoothstep(0.62, 0.8, gN(vGW.xz * 0.7 + cr * 9.0)) * (1.0 - gYard) * near;
        vec3 lichC = mix(vec3(0.33, 0.13, 0.04), vec3(0.2, 0.21, 0.15), step(0.5, cr));
        stoneC = mix(stoneC, lichC, lich * 0.55 * smoothstep(0.1, 0.4, edge));
        // A film of dust over every stone (it is a quarry), and dust packed
        // into the joints, lighter than the stone it separates.
        vec3 dust = vec3(0.13, 0.105, 0.08) * (0.85 + 0.3 * m2);
        stoneC = mix(stoneC, dust, 0.22 + 0.2 * smoothstep(0.4, 0.8, m1));
        vec3 ground = mix(stoneC, dust, gJoint * 0.85);
        // Far off, the pavement is its average: joints merge into a brown field.
        vec3 avg = vec3(0.074, 0.062, 0.051) * (0.9 + 0.2 * m2);
        ground = mix(ground, avg, smoothstep(50.0, 220.0, gCamD) * 0.65);

        // Ash drifted into the low places.
        float ashN = gN(vGW.xz * 0.35) * 0.6 + gN(vGW.xz * 1.3) * 0.4;
        float ash = smoothstep(0.35, 0.75, gAsh + (ashN - 0.5) * 0.5);
        ground = mix(ground, vec3(0.12, 0.098, 0.078) * (0.85 + 0.3 * ashN), ash * 0.75);

        // The yard: loose scoria over everything.
        vec3 gritC = texture2D(uGritMap, vMapUv * 1.3).rgb;
        float yard = smoothstep(0.3, 0.7, gYard + (m2 - 0.5) * 0.4);
        ground = mix(ground, gritC * (0.9 + 0.2 * m1), yard);

        // The haul road: ruts through the scoria, and the crushed berm between.
        gRut = 0.0;
        float rutEdge = 0.0;
        for (int l = 0; l < ${MAX_TRACK_LINES}; l++) {
          if (l >= uRutLines) break;
          vec4 bb = uRutBox[l];
          if (vGW.x < bb.x || vGW.z < bb.y || vGW.x > bb.z || vGW.z > bb.w) continue;
          int s1i = int(uRutSpan[l].y);
          for (int i = int(uRutSpan[l].x); i < s1i; i++) {
            float along, side;
            float d = gSeg(vGW.xz, uRuts[i], along, side);
            if (d > 3.2) continue;
            float wob = (gN(vec2(along * 0.07, float(i) * 3.1)) - 0.5) * 0.9;
            float s1 = abs(abs(side + wob) - 1.25);
            float rut = 1.0 - smoothstep(0.14, 0.36, s1);
            gRut = max(gRut, rut);
            rutEdge = max(rutEdge, (1.0 - smoothstep(0.36, 0.7, s1)) * (1.0 - rut));
          }
        }
        ground = mix(ground, vec3(0.045, 0.038, 0.032), gRut * 0.8);
        ground = mix(ground, ground * 1.25, rutEdge * 0.3);
        // Water stands in a rut bottom.
        gWet = max(gWet, gRut * 0.55 * step(0.45, gN(vGW.xz * 0.25)));

        // Rain: the pools, and the joints that hold water beyond them.
        float pool = smoothstep(0.45, 0.75, gWet + (gN(vGW.xz * 0.9) - 0.5) * 0.35);
        float wetJ = gJoint * smoothstep(0.1, 0.4, gWet + 0.12 * sunk);
        gWet = clamp(max(pool, wetJ), 0.0, 1.0) * (1.0 - gCliff);
        // Damp stone round a pool is darker before it is wet.
        ground *= 1.0 - 0.35 * smoothstep(0.2, 0.55, vMask.z) * (1.0 - pool);
        ground = mix(ground, vec3(0.012, 0.011, 0.01), gWet * 0.9);

        // THE CLIFFS beyond the walk: the colonnade in section.
        if (gCliff > 0.01) {
          vec2 hzN = normalize(Ng.xz + 1e-4);
          float along = dot(vGW.xz, vec2(-hzN.y, hzN.x));
          float colId = floor(along / 1.6 + gN(vec2(vGW.y * 0.05, along * 0.1)) * 0.8);
          float colF = fract(along / 1.6 + gN(vec2(vGW.y * 0.05, along * 0.1)) * 0.8);
          float rib = smoothstep(0.0, 0.12, colF) * smoothstep(1.0, 0.88, colF);
          float band = gN(vec2(along * 0.02, vGW.y * 0.35));
          vec3 cliffC = vec3(0.05, 0.045, 0.04) * (0.7 + 0.6 * gH1(vec2(colId, 1.0))) * (0.6 + 0.5 * rib);
          cliffC *= 0.8 + 0.4 * band;
          // Iron weep down the face.
          cliffC = mix(cliffC, vec3(0.12, 0.05, 0.02), smoothstep(0.7, 0.9, gN(vec2(along * 0.4, vGW.y * 0.05))) * 0.4);
          ground = mix(ground, cliffC, gCliff);
        }
        vec4 sampledDiffuseColor = vec4(ground, 1.0);
        diffuseColor *= sampledDiffuseColor;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, texture2D(uGritRough, vRoughnessMapUv * 1.3).g, smoothstep(0.3, 0.7, gYard));
        roughnessFactor = mix(roughnessFactor, 0.97, gJoint * (1.0 - gWet));
        roughnessFactor = mix(roughnessFactor, 0.04, gWet);`)
      .replace('#include <normal_fragment_maps>', `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
          vec3 gN2 = texture2D(uGritNormal, vNormalMapUv * 1.3).xyz * 2.0 - 1.0;
          mapN.xy = mix(mapN.xy, gN2.xy * 1.2, smoothstep(0.3, 0.7, gYard));
          vec3 detN = texture2D(uDetail, vNormalMapUv * 3.1).xyz * 2.0 - 1.0;
          mapN.xy += detN.xy * 0.3 * (1.0 - smoothstep(4.0, 18.0, gCamD));
          // Each column top at its own slight tilt, and the rim rolling off
          // toward the joint: the bevel is what catches a sun this low.
          float stoneK = (1.0 - smoothstep(0.3, 0.7, gYard)) * (1.0 - gCliff);
          mapN.xy += gTilt * stoneK;
          mapN.xy += gRimDir * gRim * 0.9 * stoneK;
          mapN.xy *= normalScale * (1.0 - gWet) * (1.0 - 0.75 * smoothstep(30.0, 160.0, gCamD));
          normal = normalize(tbn * mapN);
        #endif
      `)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        // The joint is a crack: light does not get to the bottom of it.
        reflectedLight.indirectDiffuse *= 1.0 - gJoint * 0.5 * (1.0 - gWet);
      `)
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          {
            vec3 gV = normalize(vGW - cameraPosition);
            // Standing water is a mirror of the burning sky.
            if (gWet > 0.01) {
              vec3 rd = reflect(gV, vec3(0.0, 1.0, 0.0));
              rd.y = max(rd.y, 0.0008);
              float ripple = (gN(vGW.xz * 3.0 + uLTime * 0.7) - 0.5) * 0.012 * (1.0 - smoothstep(10.0, 60.0, gCamD));
              rd.x += ripple; rd.z -= ripple;
              float fres = 0.03 + 0.97 * pow(1.0 - max(-gV.y, 0.0), 5.0);
              vec3 refl = lgSky(normalize(rd)) * 0.92;
              gl_FragColor.rgb = mix(gl_FragColor.rgb, lgOut(refl), gWet * clamp(fres * 1.05 + 0.18, 0.0, 0.95));
            }
          }
          ${LIGAR_FOG_APPLY}
        #endif`);
  };
  mat.customProgramCacheKey = () => 'ligar-terrain-v1';
  return mat;
}