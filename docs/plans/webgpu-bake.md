# WebGPU switch + baked lighting — plan and progress

Prompt: `docs/webgpu-bake-prompt.md`. First run: `<WORLD>` = `tallow` (started 2026-12-11).

## Status

- [x] Phase 0: measured "before", inventoried files
- [ ] Phase 1: WebGPURenderer for the whole app
- [ ] Phase 2: bake Tallow's static scenery
- [ ] Measure after, hand back

## Decisions

1. **three.js stays on 0.174.0, pinned exact** (`^0.174.0` -> `0.174.0`). r174 already ships `three/webgpu`
   and `three/tsl`, both built on the shared `three.core.js` (checked in Node: `three.Mesh === three/webgpu.Mesh`),
   and has everything this needs: `compileAsync`, `initTexture(Async)`, per-light `shadow.autoUpdate` /
   `needsUpdate` in `ShadowNode`, `lightMap` in node materials. Upgrading to
   0.187 would add 13 versions of migration risk to code that is otherwise untouched; least change wins.
2. **One copy of three in the bundle:** Vite aliases the bare `three` import to `three/webgpu`, so every
   import (and every addon that imports `three`) gets the WebGPU build. Node checks keep plain `three`, which
   shares the same core classes, so `instanceof` holds there too.
3. **Tone mapping and sRGB are done in each material, not in an output pass.** r174's `WebGPURenderer` would
   otherwise draw into a full-screen half-float buffer and tone map it in an extra pass (more bandwidth on a
   Chromebook) and would ignore `toneMapped: false` (lamps, screens, labels would dim). `gpu/renderer.js` sets the
   renderer to linear/no tone mapping and patches `NodeMaterial.setupOutput` to append ACES (if `toneMapped`) at
   `toneMappingExposure` and sRGB when drawing to the screen. A colour background and the clear colour are
   sRGB-encoded first, as WebGLRenderer did. Ported raw shaders that wrote `gl_FragColor` straight out set
   `userData.rawOutput`.
4. **Shader patches are a TSL patch layer** (`gpu/patch.js`): getters for `colorNode`/`roughnessNode`/... on the
   stock material, composed from its patches in order; three copies every property when it turns a stock material
   into a node material at build time, so the getters' nodes are what it draws. Extra map samples read the live
   slot (`liveTexture`), so a texture pack swapped in later is read too. Lighting hooks (`direct`, `indirect`)
   wrap the material's lighting model (used by the cover masks). A patched material's program key carries its
   uuid, because nodes hold per-material uniforms.
5. **Check:** `tools/verify-shaders.mjs` (`verify:shaders`) builds every world, Erebus and the ship headlessly and
   builds each material with three's own node builders for WGSL and GLSL ES 3.00, compiling the GLSL with
   `glslangValidator`; it also fails on any `ShaderMaterial`/`onBeforeCompile`/`WebGLRenderer` left in src.
   (A Node WebGPU binding to compile WGSL too was not allowed to be installed.)
6. **Patched stock materials become node materials** (`MeshStandardNodeMaterial` etc.) with the patch written as
   TSL nodes (`colorNode`, `roughnessNode`, `normalNode`, `positionNode`, ...). Unpatched stock materials are left
   alone: `WebGPURenderer` converts them itself.

## Before (2026-12-11, `node tools/perf-worlds.mjs`, headless, no renderer)

| world | build ms | draws | k tris | materials | casters | caster k tris | update ms | lights |
|---|---|---|---|---|---|---|---|---|
| tallow | 774 | 330 | 811 | 150 | 149 | 444 | 0.261 | Dir*1 Hemi1 Point2 |
| lanternfall | 582 | 238 | 352 | 58 | 84 | 215 | 0.032 | Dir*1 Hemi1 Point3 |
| ligar | 955 | 566 | 874 | 200 | 198 | 462 | 0.306 | Dir*1 Hemi1 Point*1 Point3 |
| bellows | 425 | 259 | 402 | 41 | 43 | 248 | 0.025 | Dir*1 Hemi1 Point3 |
| ember | 237 | 371 | 231 | 76 | 100 | 100 | 0.185 | Dir*1 Hemi1 Dir1 Point3 |
| mirrowen | 484 | 299 | 444 | 67 | 96 | 187 | 0.077 | Dir*1 Hemi1 Point3 |
| kettle | 207 | 212 | 237 | 64 | 101 | 152 | 0.009 | Dir*1 Hemi1 Point3 |
| teeter | 660 | 423 | 471 | 62 | 240 | 156 | 0.009 | Dir*1 Hemi1 Point3 |
| verdigris | 565 | 355 | 427 | 69 | 172 | 180 | 0.012 | Dir*1 Hemi1 Point3 |
| brinewire | 491 | 284 | 360 | 65 | 125 | 131 | 0.008 | Dir*1 Hemi1 Point3 |
| quicklight | 1420 | 278 | 840 | 51 | 135 | 447 | 0.016 | Dir*1 Hemi1 Point3 |
| lodestone | 490 | 171 | 627 | 53 | 67 | 421 | 0.006 | Dir*1 Hemi1 Point3 |
| thornmere | 256 | 186 | 267 | 46 | 73 | 104 | 0.004 | Dir*1 Hemi1 Point3 |
| cinderhalo | 329 | 158 | 254 | 40 | 71 | 97 | 0.007 | Dir*1 Hemi1 Point3 |

(* = casts shadow.) Headless numbers are pre-`consolidateStatic` (no renderer in Node), so draw counts are the
unmerged ones; a live world draws fewer. `perf-bench-rest`: 473 of 709 deployed table stages come to rest
untouched. Warm-up time (shader compile + texture upload) can't be measured headlessly: no GPU in Node.

7. **Points become instanced quads (`gpu/points.js`, `PointSprites`).** r174 draws a `THREE.Points` one pixel
   per point on both backends (WebGPU has no point size; the WebGL backend writes `gl_PointSize = 1.0`). Every
   `new THREE.Points` (25, in 13 files) is now `new PointSprites(geometry, material)`: same geometry (its
   arrays are shared, so `needsUpdate` still works; read it as `.points`, `.geometry` is the quad), same
   material, sized as WebGL sized it (`size` in framebuffer pixels, or `size * (h/2) / depth` with attenuation).
   Per-point attributes reach a shader as `i` + Name. Difference a student could see: WebGL clamped a point to the
   GPU's largest point size (often 64–511 px), quads aren't clamped, so a mote right at the eye can be bigger.
8. **Fog is per material, after tone mapping, as WebGL had it.** Three's own fog is used where the world used it;
   a world that replaced three's fog (Ligar's air) gives the material a `fog` patch hook returning its own fog
   node (`gpu/patch.js`), mixed after tone mapping and sRGB as the old `fog_fragment` was.
9. **Layout functions must be pure** (found in three's source, not in the docs): a `Fn().setLayout()` is compiled
   once per builder class and its code string reused, so a uniform/texture/attribute it reads is declared only
   in the first shader that compiled it, and every later shader names something undeclared (or another
   material's uniform). Functions that read uniforms are left inline; `verify:shaders` fails on any layout
   function that declares something while being compiled.
10. **GLSL-patch vertex offsets before instancing** (Ligar's scrub sway, which read `instanceMatrix[3]`) can't be a
   TSL position node, which three applies after the instance matrix. `instanceColumns(mesh)` copies the instance
   matrices into per-instance attributes once; the patch adds `mat3(instanceMatrix) * offset` itself.

## Inventory (files that change)

- **Stage/renderer:** `src/three/stage.js`, `src/three/voyage.js` (two-pass draw), `src/three/tier.js`,
  `src/three/shadow-pace.js` (already per-light `shadow.autoUpdate`), `vite.config.js`, `package.json`.
- **ShaderMaterial (27):** materials/holo, materials/starfield, materials/celestial, lib/cover, thornmere/cover,
  voyage, every `<world>/atmosphere.js` (sky domes, 15), erebus/effects, mirrowen/effects, ember/effects,
  tallow/effects, ligar/effects, ui/bond-overlap-animator.
- **onBeforeCompile (26):** brinewire, cinderhalo/ground, ember/ground, erebus/{atmosphere,landmarks,rocks,surfaces,terrain},
  kettle/{grime,terrain}, lib/cover, ligar, ligar/{atmosphere,surfaces,terrain}, lodestone/rock, materials/pbr-kit,
  quicklight/grime, ship/wear, tallow/{atmosphere,surfaces,terrain}, teeter/grime, thornmere/{cover,grime}, verdigris/grime.
- **Own WebGLRenderer in src/ui (10):** radii-shrink-animator, cuvette-explainer, model-viewer, hybrid-explainer,
  bond-overlap-animator, ionic-radius-animator, orbital-3d-viewer, shape-explainer, slice-explainer, shielding-explainer.
- **WebGLRenderer type use in world atmospheres / texture-pack** (PMREM, initTexture): 15 atmosphere files, texture-pack.
- **Capabilities:** `renderer.capabilities.getMaxAnisotropy()` in 7 worlds (WebGPURenderer: `getMaxAnisotropy()` on the renderer).

## Progress log

- 2026-12-11: Phase 0 done.
- 2026-12-11: renderer factory, stage async init, router waits, tier probe, Vite alias, three pinned,
  anisotropy reads, patch layer, tsl-lib, pbr-kit `addWorldVariation`/`addWorldBoxUV` ported (unused
  `addDetailNormal`/`addMacroVariation` archived), `verify-shaders.mjs` written.
- 2026-12-11: lib/cover (TSL, lighting hooks), celestial (planet/shell/ring + `veilCelestial`), `gpu/simplex.js`,
  Kettle sky, all of Ligar (sky, air fog, cover mask, ground, weather, scrub sway, grit streams, smoke) ported;
  `verify-shaders kettle ligar`: Ligar clean in WGSL and GLSL. `PointSprites` written and swapped in at all 25
  `THREE.Points` sites. verify-shaders now feeds fog/environment to the builder as the renderer does, and fails on
  impure layout functions.
- Next: Kettle grime/terrain, then the other worlds (atmosphere sky + patches + effects), ship, voyage, starfield,
  holo, explainers.

## Progress, 2026-12-11 (second session, stopped at the usage limit)

Ported to TSL, each clean in WGSL and GLSL under `node tools/verify-shaders.mjs <world>` (GLSL archived in `archive/2026-12-11/webgpu-glsl/`):
- Sky domes: teeter, brinewire, cinderhalo, lodestone, quicklight, thornmere, verdigris, ember, mirrowen, lanternfall, bellows (plus its cloud sea, which now reads `cameraPosition`; the `uBwEye` copy in bellows.js is gone).
- Patches: teeter/grime, verdigris/grime, quicklight/grime (foot grime and sawn joints), thornmere/grime (tar line) and thornmere/cover (boxes now packed as vec4, with the round radius in w), brinewire steepGround (switches pbr-kit's anti-tile off through `userData.antiTileMask`), lodestone/rock, ember/ground (exposes `u.fields` for patches added later), cinderhalo/ground (the fused floor).
- tsl-lib: `hash127` / `noise127` (the grime patches' shared noise).
- verify-shaders: lists build errors first, one line per unported material and place; `--all` shows the whole list.

Still to do, in order:
1. erebus/atmosphere.js: sky dome (camera-centred, with a screen-space dither), `applyAerialPerspective` as a fog patch (as in `applyTallowAir`), the local `veilCelestial` moved to the shared one (keep `uSunDir` shared with the sky), `hazeUniforms`. world.js imports `skyUniforms` and `SKY` and sets `skyUniforms.uTime.value`.
2. erebus/{surfaces, landmarks, terrain}, ship/wear.
3. materials/holo, materials/starfield (2, plus voyage's `uFade` edit), voyage.js (2), ui/bond-overlap-animator.
4. The 10 src/ui explainers onto createRenderer.
5. Housekeeping: delete `tools/_tsl_transpile.mjs` (scratch); write the archive README; look into the "uv not found" warnings; re-bake the pixel maps and confirm they're unchanged; rescue dist/art, then `npm run verify` and `npm run build`; the engine doc.
6. Phase 2 (Tallow bake), the after measurements, and the hand-back.

Not yet run this session: npm run verify, npm run build, verify:pixel, gen-pixel-maps.
