# WebGPU switch + baked lighting — plan and progress

Prompt: `docs/webgpu-bake-prompt.md`. First run: `<WORLD>` = `tallow` (started 2026-12-11). Owner, 2026-12-11 (third
session): bake **every** world, not only Tallow; commit on `archive/webgpu-port` (overrides the prompt's "don't commit").

## Status

- [x] Phase 0: measured "before", inventoried files
- [x] Phase 1: WebGPURenderer for the whole app
- [x] Phase 2: bake every world's static scenery (Tallow first): see "Phase 2: the bake"
- [ ] Measure after, hand back
- [x] three r187 + TRAA/GTAO (fifth session): see "three r187 + TRAA/GTAO"
- [x] Scenery probe grid, all fourteen Learn worlds (sixth session): see "Scenery bake: the probe grid"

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

## Progress, 2026-12-11 (third session)

Done (steps 1-4 of the list above), each clean under `verify:shaders` (now 1452 material kinds, WGSL + GLSL):
- erebus/atmosphere.js: sky dome, `erebusFogNode` (aerial perspective as a fog patch), celestials through the shared
  `veilCelestial` (sun direction is the same Vector3 as the sky's), `skyUniforms`/`hazeUniforms` as TSL uniforms.
- erebus/surfaces (`addDustCover`, reads `transformedNormalWorld`, the normal after the normal map, as GLSL `normal`
  did), erebus/terrain (sand/clay/bedrock colour and the distance-faded ripple normal), erebus/landmarks (bone).
- ship/wear.js: the grime pass; the relief bump is worked out with no branch (derivatives need uniform control
  flow) and passed through past 7 m by a `select`, as the GLSL branch did.
- materials/holo, materials/starfield (the star material carries its own `uFade`; voyage reads it), voyage veil and
  jump tunnel, ui/bond-overlap-animator's density raymarch (Loop/Continue/Break).
- All 10 src/ui viewers make their renderer with `createRendererNow` (new in gpu/renderer.js): returned at once, its
  backend starting in the background; a render asked for before it is up is drawn when it is, so a still view still
  shows. The lazily loaded viewers import the renderer lazily too.
- Tallow and Ligar skies: `fwidth` moved out of the horizon branch (Chrome turns the uniformity check off, Firefox
  does not).
- `optionalAttribute` (tsl-lib): Lodestone's rock reads `lsStain`/`lsFoot` without three's warning on geometry that
  has none. The "uv not found" warnings from the second session no longer appear.
- verify:shaders also builds the voyage's veil and tunnel and the bond volume (`voyage`, `ui` places).
- Archive: `archive/2026-12-11/README.md`; the transpile scratch moved to `archive/2026-12-11/tools/`.
- Phase 1 gate met: `verify:shaders` clean across 1452 material kinds, `npm run build` clean, one three (r174) and
  one `WebGPURenderer` in the bundle, no `WebGLRenderer`. The Ligar pixel map was already stale at the port commit
  (the HEAD code bakes the same map in a clean worktree), so its re-bake is a real catch-up, not a change.

## Phase 2: the bake (2026-12-11, third session)

### What was measured first, and why the prompt's method was not used

The prompt asks for lightmap UVs on merged static meshes, unwrapped and baked. Surveyed after `consolidateStatic`:
Tallow's static scenery is 508k vertices (64 merged meshes) plus 273k with vertex colour; Teeter keeps 522k
vertices of masonry `noMerge` (`ttFoot`); Ligar 1.3M `noMerge` vertices. A second UV set for every static vertex is
8 bytes a vertex before the texture (4–10 MB of attribute data a world, against a 2 MB budget), and a texel density
good enough for a building's corner over 220 m of world needs several 2048² atlases. That is a departure:

**Departure 1: no per-vertex lightmap UVs.** The bake is split into the part a texture does well and the part a
shadow map does well:

1. **Ground lightmap, ray traced offline.** One 1024² map a world over the walked square (x, z in [-110, 110] m),
   addressed by world x/z in the shader, so it needs no UVs at all. R sun visibility (soft, rays over the sun's
   disc), G sky visibility (cosine-weighted, the terrain included), B bounce off nearby static surfaces (their albedo
   times their own sun and sky light, as a share of the open sky). 8-bit PNG.
2. **Static sun map, drawn once at warm-up.** At desktop T4 the static casters are drawn from the sun into a 2048²
   depth map over the same square, once, and stop casting into the live map. Every lit material reads it through a
   `direct` patch on the sun (5 compares), so live benches and crew are still shaded by scenery exactly as before,
   and the live map, which follows the player and is re-drawn when anything moves, holds only live casters.

**Departure 2: props' own ambient occlusion stays as it is** (the per-world `aoMap`s, vertex AO and the cover
masks). Only the ground gets baked sky occlusion; a per-vertex AO bake would need the same per-vertex storage
ruled out above.

**Departure 3: ray tracing in Node with three-mesh-bvh 0.10.1** (pinned dev dependency, owner allowed it), on
worker threads, about 40 s a world on 8 cores. No GPU bake, no Blender.

### Rules kept

- Benches never baked: `buildBayBench` sets `userData.bench`, `static-set.js` keeps anything under it live,
  `consolidateStatic` merges a bench's parts only with that bench's and marks the merged mesh a bench's. `verify:bake` proves on every run that adding or moving a bench leaves
  the bake fingerprint unchanged (and that moving scenery 10 cm changes it).
- Live, never baked: movers, `noMerge`, hidden, instanced, skinned (crew), sprites, transparent, the sky.
- Same light on bench and ground: the sun's direction, colour and strength stay live; the bake stores only
  visibility and ratios, not light.
- Fallback: until the lightmap loads, or if it fails, the ground reads a neutral texel (= its live lighting before);
  if the static map cannot be drawn, nothing stops casting live.
- Cover masks: ground inside a cover box is left neutral by the bake (the mask already takes sun and sky away;
  both would darken it twice). Where two ground surfaces are stacked, also neutral.
- No new lights, no layout, collider or bay-box change; DPR cap untouched.

### After (2026-12-11, `node tools/perf-worlds.mjs` vs `--no-bake`, headless)

Taken while the owner's machine ran a heavy render: the counts are exact, the build and update times are slow and
noisy and are not a fair comparison with the "Before" table above. Draws and triangles are the main pass's, which
the bake does not change. The shadow columns are what the live sun map re-draws (desktop T4: every time its box
moves with the player, and one frame in three when idle); "static casters" were drawn once, at warm-up.

| world | draws | k tris | live shadow casters before → after | their k tris before → after | static casters (once) | lightmap KB | build ms* | update ms* |
|---|---|---|---|---|---|---|---|---|
| tallow | 330 | 810 | 149 → 10 | 444 → 0 | 139 | 747 | 1609 | 0.447 |
| lanternfall | 238 | 352 | 84 → 41 | 215 → 183 | 43 | 1561 | 1385 | 0.122 |
| ligar | 566 | 872 | 198 → 87 | 462 → 310 | 111 | 1344 | 2385 | 1.171 |
| bellows | 259 | 402 | 43 → 8 | 248 → 1 | 35 | 1970 | 892 | 0.07 |
| ember | 371 | 230 | 100 → 7 | 100 → 0 | 93 | 1674 | 688 | 0.448 |
| mirrowen | 299 | 443 | 96 → 7 | 187 → 0 | 89 | 813 | 1373 | 0.121 |
| kettle | 212 | 237 | 101 → 7 | 152 → 0 | 94 | 1031 | 250 | 0.077 |
| teeter | 423 | 471 | 240 → 185 | 156 → 109 | 55 | 1466 | 1371 | 0.02 |
| verdigris | 355 | 427 | 172 → 98 | 180 → 115 | 74 | 646 | 1189 | 0.018 |
| brinewire | 284 | 360 | 125 → 72 | 131 → 89 | 53 | 1149 | 1423 | 0.02 |
| quicklight | 278 | 840 | 135 → 73 | 447 → 51 | 62 | 1389 | 3170 | 0.051 |
| lodestone | 171 | 627 | 67 → 15 | 421 → 299 | 52 | 969 | 1090 | 0.015 |
| thornmere | 186 | 267 | 73 → 8 | 104 → 8 | 65 | 1035 | 717 | 0.013 |
| cinderhalo | 158 | 254 | 71 → 6 | 97 → 0 | 65 | 1192 | 863 | 0.009 |
| erebus | 178 | 500 | 139 → 93 | 228 → 80 | 46 | 1609 | 583 | 0.367 |

\* under load. Lightmaps total 18.6 MB across 15 worlds, one world's (≤ 2 MB) fetched per landing.

What improved: the live shadow map's triangles fall to near zero in nine worlds (Tallow 444k → 0). What did not:
main-pass draws and triangles (the bake does not merge or remove anything), and six worlds keep 90–310k live
caster triangles, all of it `noMerge` (Ligar and Lodestone rock, Teeter masonry, Lanternfall, Verdigris and
Brinewire props kept unmerged for a per-vertex shader attribute or a name the code looks up). The prompt lists
`noMerge` as never baked, so they stay live; marking the ones that never move as bakeable would take them out too.
Warm-up adds one static-map draw (the static casters once, 2048² depth, ~16 MB of GPU memory); it could not be
timed headlessly.

### Hand-back state (2026-12-11)

- `npm run verify`: every check passes (verify:bake, verify:shaders, verify:pixel included) after one docs fix
  (two live mentions of the archived GLSL checker). `npm run build`: built in 18.7 s, `dist/art` kept.
- Pixel maps re-baked after the last `src/three` edit (source hashes only; Ligar's map as noted above).
- The realism plans' "Left out" items (bevels, far detail, planks, wall AO) were reviewed with the owner; none restored.
- Never seen rendered: no part of the port or the bake has been drawn on a GPU yet (no browser testing by rule).

## Load and smoothness fix (2026-12-11, fourth session)

Owner: the WebGPU branch loads slower than `3d` and feels heavier, with no visible gain. Found and fixed:

1. **Every material was its own shader build.** The patch layer keyed each patched material's program on its uuid,
   and the bake put a patch on every lit material, so Tallow's 150 materials were 150 main-thread node builds
   (~1.3 s in Node) of 25 distinct shaders. Now patches name a `share` and build once per key: all places 1452 →
   524 builds (Tallow 154 → 43, Ligar 210 → 36, ship 138 → 35). `verify:shaders` proves every shared pair builds the same code
   from the same inputs (a planted per-material uniform fails it with 61 errors). **Correction (fifth session):**
   this commit also made shared builds read each map's transform live by switching off the transform of three's
   map node (`setUpdateMatrix(false)`). three keeps ONE such node per map property for every material, so that
   switched the transform off for every material built later, patched or not: a texture's repeat/offset was lost
   wherever it was not the identity. Fixed in the r187 upgrade (below), where three reads the transform per object
   itself and the patch no longer touches the node.
2. **Warm-up built almost nothing.** r174's `compileAsync` frustum-culls, and `warmWorld` ran it from the ship's
   camera; the voyage shell and crew passed a non-scene root, which builds against an empty scene the draw never
   reuses. `warmCompile` builds every visible object, in slices of 24 with a frame between (checked headlessly).
3. **Looked at and not done:** compute shaders (particle systems are 12–520 points, updated in microseconds on
   the CPU; nothing to win). Render bundles (`BundleGroup`): r174 still refreshes every node material per object
   on replay and a bundle draws its objects without frustum culling, so the gain is unclear and it cannot be
   checked without a GPU. Three r174 refreshes every uniform of any material carrying a node, every frame
   (`NodeMaterialObserver.containsNode`), which since the bake is nearly every material: a real per-draw CPU cost,
   but skipping it means patching renderer internals that must be seen on a GPU first. Newer three releases
   reworked much of this; an upgrade is the larger lever, with its own migration risk.

## three r187 + TRAA/GTAO (2026-12-12, fifth session)

Owner: make realism changes 1 (upgrade three) and 2 (TRAA + GTAO at 3D On, desktop only, the shadows' gate), write
prompts for 3 and 4, commit when green.

- **three 0.174.0 → 0.187.0** (exact pin). Migration: normal names (r174 `normalView` → `normalViewGeometry` in 7
  files, `transformedNormalWorld` → `normalWorld`), patch hooks wrapped in `Fn` (r187 drops assigns made outside a
  function), `THREE.Clock` → `THREE.Timer`, `PCFSoftShadowMap` → `PCFShadowMap`, premultiplied alpha kept in the
  output patch. All places: 1452 material kinds in **510** builds (was 524 on r174).
- **Map-transform bug of the fourth session fixed** (see the correction above): the live-matrix code is gone; r187's
  map nodes read the drawn object's texture transform themselves, and `MaterialTextureNode` does the same for its own.
- **`verify:shaders` gaps closed:** it now installs the per-material output patch (before, it never compiled the
  tone mapping and sRGB code every material ends with); WGSL builds all run before GLSL ones (since r18x a WebGL
  build leaves WebGL-only uniforms on shared texture nodes); a bare `normalView` fails unless marked.
- **TRAA + GTAO:** `gpu/post.js`, see the engine doc's "Post effects". Checked headlessly: 584 pass builds (Tallow,
  ship) on both backends, each writing colour, normal and motion; planted faults fail.
- **Prompts:** `docs/plans/prompt-scenery-bake.md` (3: probe-grid indirect light on the scenery) and
  `docs/plans/prompt-lights-particles.md` (4: clustered lights, compute particles).
- **Never seen:** none of this has been drawn on a GPU (no browser testing by rule). The effects' look (AO strength,
  TRAA ghosting on fast turns) and their frame cost need the owner's eye on a desktop.

## Scenery bake: the probe grid (2026-12-12, sixth session)

Prompt: `docs/plans/prompt-scenery-bake.md` (realism change 3). Owner, mid-session: do it for every Learn world, not
Tallow alone. Erebus was left out here and got its grid in the seventh session (below).

### What was built

- **Bake** (`tools/bake-lightmaps.mjs`, `--only probes` keeps ground.png): probes every 1.5 m over the 220 m square
  (147 x 147 columns), 9 layers a column at 0.4, 1.12, 2.08, 3.28, 4.72, 6.4, 8.32, 10.48, 12.88 m over the column's
  top ground surface. 192 rays a probe (one fixed Fibonacci sphere, the same for every probe, so neighbours share
  their noise and the field comes out smooth), traced on worker threads with three-mesh-bvh against the same static
  set as the ground (`tools/lib/probe-trace.mjs`, `probe-worker.mjs`). For each axis direction: the light a surface
  facing it gets there (sky, plus one bounce: hit surface's colour x its sun and sky light), over what it gets alone
  on an open sunlit plain of the column's ground, as a luminance ratio held to 0.2–1.6 (floor: only one bounce is
  traced; cap: surface colours are guessed from materials, so nothing may glow), plus a hue relative to the plain's
  own. So 1 is today's look, and the sun, sky and environment stay live. One tint a probe (the colour from the sides
  and below). Ground colours are held to a luminance of at least 0.12 (Thornmere's ground material is near black).
- **Faces beyond a surface:** where a probe's ray along an axis meets a surface up to 2 m thick before the next probe
  that way, that facing is traced again from 0.8 m beyond it, the side whose faces read it (a roof's top reads the sky,
  not the dark under the roof). 650–23,500 facings a world.
- **Fill:** probes in a cover box (the mask already takes sun and sky away inside), inside solid geometry (over 60%
  of rays hit a face's back) and the outer rind of shut-in air (no ray reaches the sky: a tank's inside, a wall's
  cavity) are filled from their open neighbours, pass by pass; then each one's ratio for facing d is replaced by the
  nearest open probe's in direction d (up to 8 cells), the side a surface facing d stands on. So no outside face
  reads a building's dark inside, and no slab's underside reads its own sunlit top.
- **Storage:** `public/lightmaps/<world>/probes.png`, one RGB atlas 441 x 1470 (tiles: +X -X +Y | -Y +Z -Z | tint;
  one row of tiles a layer; a ground-height tile). Byte/128 = ratio. RGB only, so the browser's decoder cannot
  premultiply a value. 358–852 KB a world (7.5 MB over 14), fetched with the ground map at landing.
- **Runtime** (`bake/runtime.js`, `probeRatio`): every lit material but the ground's multiplies its indirect diffuse
  by the grid's RGB ratio and its indirect specular by the ratio's luminance (never above 1). Read 0.8 m off the
  surface along its geometric normal; bilinear over columns, linear between layers; the six ratios blended by the
  normal's squared components. 7 texture reads a fragment. 1 until the grid loads, near the square's edge and above
  the top layer (fading over 6 m). Same patch key and `share` as before: no new shader builds (all places: 510).
- **Checks:** `verify:bake` (grid version, layout, fingerprint = the static scenery's, so benches never change it;
  size ≤ 2 MB; no ratio under the floor; reads exactly 1 outside the square and above its top; no stray grid on a
  world outside `PROBE_WORLDS`). `verify:shaders` fails when a lit material in a Learn world does not read the grid.
  Planted faults (a black probe; the patch switched off) fail them.
- **Looking at it:** `node tools/inspect-probes.mjs [world]`: slices, vertical cuts (grid beside directly traced
  light), spot values, and the grid's error against light traced at 1200 random points on the scenery.

### Departures

1. **Baked offline in Node, not with `LightProbeGrid`.** r187's addon captures cube maps on the GPU at warm-up. It
   could not be looked at or checked here (no GPU in Node, no browser testing), it would add warm-up GPU time, and
   its capture would include benches and crew (they are in the scene). The offline bake reuses the ground bake's
   static set and tracer, is deterministic, and can be checked against traced truth. Its cost: one bounce only.
2. **Ambient cube + one tint instead of L2 spherical harmonics:** 8 numbers a probe instead of 27, three RGB texels.
3. **The ground does not read the grid.** It has its own 21 cm lightmap; reading both would darken it twice.
4. **Nothing in `LightMapper`/`uv1`.** The grid's error against traced light (below) did not show a large surface
   the grid cannot hold, beyond sub-metre nooks that GTAO (0.45 m) and the props' own AO cover.

### Scenery bake catalogue (patterns and pitfalls, for anyone touching it next)

- **Ratios, not light.** Store "this surface gets x of what the open plain gives it" and multiply the live indirect
  light. A neutral grid is today's look; a failed fetch is today's look; the live sun and sky still decide colour.
- **Reference per column.** The open-plain reference uses the column's own ground colour, so a pink brine pan or a
  dark slag field is not itself read as "bounce": only what differs from open ground shows.
- **Fill what nobody sees from what they do.** Untraced and shut-in probes take their open neighbours' values. The
  first try marked only solid probes; hollow tanks then printed dark halos on their own outside faces (side-facing
  95th-percentile error 0.30 → 0.20 once shut-in rinds were filled).
- **Fill by direction.** An averaged fill let a solid box's buried probes take their -Y value from the probe above
  its sunlit top, so the box's underside read 1.28 against a traced 0.43 (Teeter). Filling facing d from the open
  probe in direction d fixed it: the surfaces that read a face live on that side.
- **Measure leaks, don't assume them.** Sample real surface points, trace the truth at the point the grid is read
  (0.8 m off), compare. Area-weighted samples hit hidden faces (insides of tanks and wall cavities); skip points that
  see no sky at all, or the "worst spots" are all invisible.
- **The tint belongs to the sides and below.** Applied to an up-facing face, a coloured pan tinted the air above it.
- **Floor it.** One bounce leaves shaded undersides near black (0.1–0.15 of today's fill on Tallow's flat, where 84%
  of the ground's light is sun). 0.2 stands for the later bounces.
- **Don't trust a material colour to be the surface's.** Thornmere's ground material is #5c4a34 (its look is drawn
  by its shader): against that reference, anything paler bounced 4–7 times "open plain" light onto undersides. A
  luminance ratio, a hue taken separately, the ground floored at 0.12 on BOTH sides of the ratio (flooring only the
  reference darkened all open ground) and a cap of 1.6 fixed it: down-facing error 0.65 → 0.06.
- **Probes under a roof are read by the roof's top.** Interpolation between the layer under a roof and the one over
  it made roof tops 0.55–0.69 where the light is 1. Retracing that facing from beyond the surface fixed it; the
  retraced facings must then survive the fills (a probe under a wide slab is shut in and would be overwritten).
- **Judge against doing nothing.** The inspection prints |1 − truth| beside |grid − truth|: a grid that is merely
  close is not enough if today's flat light is closer. Count leaks separately (grid brighter than the light where 1
  would have been nearer): a glow is worse than a missed shadow.
- **Skip faces nobody sees in the numbers**: the bottoms of slabs lying on the ground (their air is underground) and
  points that see no sky; otherwise the "worst" list is all hidden faces.
- **Spacing.** On Tallow, 2 m spacing (267 KB) gave a down-facing 95th-percentile error of 0.39 and 1.5 m (445 KB)
  gave 0.26 (same method, measured before the later fixes).
- **Interiors are the cover mask's.** Inside a cover box the grid holds the outside's values (filled), and the mask
  removes sky and environment there anyway, so benches in their rooms are lit as before.
- **Re-bake** with the ground (`node tools/bake-lightmaps.mjs <world>`) when static scenery moves; `verify:bake`
  names it.

### After (2026-12-12)

Error of the grid against light traced at 1200 random visible points of each world's static scenery (outside cover
boxes), at the point the grid is read, as the mean |grid − truth| of the luminance ratio; "today" is the mean
|1 − truth| (today's uniform light); "leaks" counts points the grid lights 0.15 or more too bright where 1 was nearer.
`node tools/inspect-probes.mjs --numbers`:

| world | up: grid / today / leaks | down | side | probes KB |
|---|---|---|---|---|
| tallow | 0.03 / 0.06 / 2 | 0.12 / 0.46 / 0 | 0.05 / 0.27 / 5 | 442 |
| lanternfall | 0.02 / 0.06 / 0 | 0.08 / 0.44 / 0 | 0.05 / 0.20 / 0 | 559 |
| ligar | 0.09 / 0.17 / 18 | 0.13 / 0.46 / 2 | 0.08 / 0.30 / 7 | 598 |
| bellows | 0.06 / 0.27 / 1 | 0.06 / 0.35 / 0 | 0.06 / 0.22 / 1 | 700 |
| ember | 0.06 / 0.10 / 4 | 0.13 / 0.30 / 1 | 0.06 / 0.16 / 9 | 664 |
| mirrowen | 0.02 / 0.02 / 5 | 0.09 / 0.31 / 0 | 0.04 / 0.22 / 2 | 569 |
| kettle | 0.03 / 0.11 / 0 | 0.05 / 0.26 / 0 | 0.04 / 0.26 / 0 | 457 |
| teeter | 0.05 / 0.08 / 22 | 0.08 / 0.27 / 2 | 0.03 / 0.10 / 4 | 390 |
| verdigris | 0.01 / 0.00 / 1 | 0.04 / 0.10 / 2 | 0.03 / 0.04 / 11 | 503 |
| brinewire* | 0.01 / 0.47 / 0 | 0.01 / 0.67 / 0 | 0.05 / 0.35 / 0 | 479 |
| quicklight | 0.10 / 0.34 / 1 | 0.10 / 0.41 / 1 | 0.07 / 0.35 / 3 | 852 |
| lodestone* | 0.03 / 0.09 / 0 | 0.03 / 0.27 / 0 | 0.03 / 0.27 / 0 | 358 |
| thornmere | 0.05 / 0.04 / 3 | 0.06 / 0.40 / 3 | 0.04 / 0.10 / 11 | 463 |
| cinderhalo | 0.02 / 0.06 / 0 | 0.14 / 0.34 / 1 | 0.03 / 0.35 / 1 | 592 |

\* Brinewire (23 points) and Lodestone (77) have little static scenery outside their cover boxes and live props.

Where the grid does not beat today it ties it within 0.01 (up-facing in Mirrowen, Verdigris, Thornmere: open tops
that today already lights right). The remaining leaks were looked at: a deck sealed under a lid 0.1 m above it
(Teeter), floor-level plates under low machines (Ligar): faces finer than 1.5 m, or not visible.

Unchanged: draws and triangles (the grid adds no geometry), headless build and update time (within noise of the
"Before" run), shader builds (all places 510, as before). Added: 7 texture reads per lit fragment, and one 358–852 KB
fetch per landing. Frame time on a GPU: not measured (no browser testing; nothing here has been drawn on a GPU).

## Erebus probe grid and sharp static shadows (2026-12-12, seventh session)

Prompt: `docs/plans/prompt-scenery-bake.md` for Erebus. The owner also reported blocky scenery shadows on Erebus
(a screenshot of the skeleton's ribs: stair-stepped shadow stripes on the sand).

### The blocky shadows (every world, not only Erebus)

Cause, measured: the static sun map (`bake/runtime.js`) is one 2048² depth map over the whole 220 m square, read
with **nearest** filtering. Erebus's sun is 17° up, so its texels land on the sand as 15 x 20 cm cells (Tallow's
15 x 17 cm). The skeleton's ribs are 10-20 cm thick, so their shadows came out as staircases of whole texels. Three's
own live shadow map uses linear (hardware PCF) filtering; ours did not.

Fix, in `bake/runtime.js`:

- **Filtered compares.** Both static maps' depth textures use `LessEqualCompare` with linear filtering where the
  device has compare filtering (`Compatibility.TEXTURE_COMPARE`, as three's PCF shadow map does): each of the five
  taps is a 2x2 PCF. The surface is lifted two texels along its normal (was 1.5), because the filter reaches further.
- **A near map.** A second 2048² static map over a disc round the player (radius: the live shadow box's half-size
  plus 20 m, held to 40-90 m; Erebus 75 m, so 7 x 4 cm texels). Redrawn, static casters only, when the player has
  walked 20 m from where it was last drawn (`bake.follow`, called from `Stage.draw` through `scene.userData.bakeFollow`).
  Its sides keep one size and its centre moves in whole texels, so a redraw never shifts an edge. The far map is
  read outside it; the two blend over the disc's outer 10 m. Cost: one more 2048² depth target (~16 MB GPU memory,
  desktop T4 only) and one static-caster depth draw per 20 m walked. Without shadow maps (phones, low tiers) nothing
  changes.

### The probe grid on Erebus

Erebus joins `PROBE_WORLDS`. Baked like the others (147 x 147 x 9, 192 rays, 24 s): 669 KB.

First result (`node tools/inspect-probes.mjs erebus`): down and side faces far better than today, but up-facing
faces slightly worse (0.11 against today's 0.09) with 63 up faces lit brighter than doing nothing. They cluster on
rock shelves beside the tall sunlit cliff at about (-55, -35). Cause: under a 17° sun a sunlit cliff is two to three
times brighter than the sky, so a level face at its foot truly gets about 1.5x (the probes read the 1.6 cap facing
up, and the traced light agrees); but the ambient cube blends facings by the normal's squared components, so a top
tilted away from the cliff still took half the level value (read 1.3-1.5, traced 1.05).

**Departure: a per-world tilt cap** (`PROBE_TILT_CAP` in `bake/probes.js`, written into the manifest as
`probes.tiltCap`, read by the shader and by `sampleProbes`): a face reads at most 1 + cap x (1 - its normal's up
component). Erebus 0.3; absent for the other fourteen, whose data and shading are unchanged. A cap for every world
was measured and rejected: 0.6 everywhere took Ligar's up-facing error from 0.09 to 0.11 (Ligar's bright up faces are
real). `verify:bake` fails when a manifest's cap is not the table's (planted fault: caught).

| Erebus, `inspect-probes` | up: grid / today / leaks | down | side |
|---|---|---|---|
| no cap | 0.11 / 0.09 / 63 | 0.07 / 0.33 / 0 | 0.10 / 0.18 / 181 |
| cap 0.3 (shipped) | 0.08 / 0.09 / 0 | 0.07 / 0.33 / 0 | 0.10 / 0.18 / 112 |

Spots (grid / traced at the grid point): alcove (-72.5, 4.9, 9.1) 0.21 / 0.20; overhang (43.7, 5.8, 6.4) 0.28 / 0.21;
wall by bright ground (-30.8, 3.3, -31.6) 1.13 / 1.44 (held under by the cap; darker than the truth, never brighter);
open face 1.14 / 1.00. The worst single misses are details under 1.5 m (a post's top under its cap, a small fitting
at 0.9 m), which GTAO and the props' own AO cover. The slices show no seam or blotch; the dark corner in the side and
down slices is a real cliff shadow on the sand (the ground bake has it too).

Unchanged: draws 178, triangles 500k, build and update time (headless), the ground lightmap. Added: one 669 KB fetch
on landing. Pictures: `tools/bake-previews/erebus/` (not committed).

### State at hand-back

- Passing: `verify:bake` (15 worlds, 15 with a grid), `verify:shaders erebus` (run before the concurrent session's
  changes below).
- Another session ("3D worlds photorealistic lighting") was editing the same checkout at the same time: `gpu/post.js`,
  `gpu/renderer.js`, `stage.js`, `shadow-pace.js`, `voyage.js`, `daylight.js`, and `bake/runtime.js` on top of the
  near map (rotating the PCF taps under TRAA). With its edits in progress, `npm run verify` failed in its files
  (warm-up compile, `post.js` normals, the loading plate) and the pixel maps kept going stale. Not committed, not built:
  the two sessions' changes share files and land together.
- Never drawn on a GPU (no browser testing by rule).
