# WebGPU switch + baked lighting

Replace `<WORLD>` with the world whose scenery gets baked lighting in this run. First run: `tallow`. Later runs on other worlds skip Phase 1 once it's done (check `docs/plans/webgpu-bake.md`).

---

You are making Avalon's 3D cheaper to draw, for two reasons. Students play in the browser, often on school Chromebooks with weak integrated graphics, and the owner wants **less battery drain and less glitching**. "Glitching" means three things students see: **stutters and frame drops**, **visual flicker** (shimmering surfaces, crawling or jagged shadow edges), and **slow loading** when landing on a world or opening a bench.

This run does two things:

1. **Switch the whole app's 3D stage from `WebGLRenderer` to three.js's `WebGPURenderer`**, for every student, in this one change. `WebGPURenderer` falls back to WebGL 2 by itself where WebGPU isn't available, so older Chromebooks must keep working.
2. **Bake the lighting on `<WORLD>`'s fixed scenery** (ground, terrain, buildings, static props) into textures, so that light is read from a texture instead of computed every frame.

Nothing a student sees or does should change, except that it runs smoother and the baked world looks at least as good as before. Layout, benches, teaching and gameplay stay exactly as they are.

## The one hard limit: benches are never baked

The owner updates the benches constantly. The 3D worlds themselves rarely change. So:

- Everything built by `buildBayBench` (`src/three/bench-bay.js`), everything inside a bench's bay boxes (`BENCH_BAY` / `bayBoxes()`), and every instrument, table piece and bench prop stays **fully live**: live light, live shadows, no lightmap.
- The bake **ignores benches completely**: they neither receive baked light nor cast shadows into the bake. A bench edit can never make the bake stale or leave a ghost shadow where a bench used to be.
- Live lighting on a bench must match the baked surroundings (same sun direction, colour and strength, same sky/ambient), so a bench doesn't look pasted in.
- Also live, never baked: anything that moves or is addressable (`mover`, `noMerge`), the crew, the player, doors, the ship, and anything animated.

## Done, from the owner's seat

The owner will open the game on a Chromebook, a Mac and a phone. They will find:
- every world, the ship, the flight and Quest 1 (Charge Gardens) looking the same as before or better;
- no missing, black, pink or untextured surfaces, no new flicker, no new hitches;
- `<WORLD>`'s scenery with soft, believable baked light and contact shadows;
- benches working and looking exactly as before;
- the game still running at 3D On on a device without WebGPU (it falls back to WebGL 2).

Before-and-after numbers prove it's cheaper (see Measure).

## Read first (in chunks, only what you need)

- `CLAUDE.md`: hard rules (performance, lamp pool, shadow pacing, DPR cap, 2D/3D parity, keeping the pixel game in step).
- `docs/engineering/engine-and-worlds.md`, section "Worlds, ship, voyage (3D)": `mergeStatic` / `consolidateStatic`, `pbr-kit.js` (`aoMap` uses uv2), `texture-pack.js`, `LampPool`, `shadow-pace.js`, warming worlds before the first frame, and the Tallow realism notes.
- `PRODUCT.md` section 5 "Pitfalls ledger".
- `src/three/stage.js` (the one shared renderer, about line 167), `src/three/voyage.js` (header comment: two passes, one camera), `src/three/tier.js`, `src/three/shadow-pace.js`, `src/three/lamp-pool.js`.
- `src/three/<WORLD>.js` and `src/three/<WORLD>/`, plus `tools/verify-<WORLD>.mjs`.
- Do not read `docs/archive/` or old feedback files whole.

## Run it in one go

Don't stop between phases to ask what's next. Stop only if (a) a doctrine rule in `CLAUDE.md` or `PRODUCT.md` would have to break, or (b) something can't be ported without a change a student would see. In either case, write down the problem and your proposed choice in the plan file, then ask. For anything else that's unclear, pick the option that changes the least, record the choice and why in the plan file, and keep going.

Keep `docs/plans/webgpu-bake.md` current as you go (plan, decisions, progress, measured numbers), so a cut-off session can resume from it.

## Phase 0: Measure and plan

1. Record the current costs: `node tools/perf-worlds.mjs` (all worlds) and `node tools/perf-bench-rest.mjs`. Also time a cold world build and its warm-up. Save the output in the plan file as "before".
2. List every file that has to change, by grouping: the stage and renderer; every `ShaderMaterial` / `RawShaderMaterial` (27 files today); every `onBeforeCompile` patch (26 files today, including `addWorldVariation`, `addWorldBoxUV`, `patchEmberGround`, contact-shade patches); every other `WebGLRenderer` in `src/ui/` (10 explainer/viewer files); and anything that reads `renderer.capabilities`, `getContext`, or WebGL extensions.
3. Write the plan: order of work, the three.js version (see pitfalls), the bake method, and how each piece will be checked.

## Phase 1: Switch to WebGPURenderer (whole app)

- Replace the renderer in `stage.js` with `WebGPURenderer` (`await renderer.init()` before first use). Keep the DPR cap at 1.5, tone mapping, exposure per world (`exposureFor`), shadow settings and colour space identical, so the picture doesn't shift.
- Port every `ShaderMaterial` and every `onBeforeCompile` patch to node materials written in TSL (three.js's shader language for `WebGPURenderer`). `WebGPURenderer` supports neither GLSL `ShaderMaterial` nor `onBeforeCompile`. Each ported material must draw the same image as before. Keep the existing opt-in flags and the pattern from the engine doc: patches go on after the build, on the material and its `__vc` twin, because `Material.clone` doesn't copy them.
- Keep the voyage's two-pass draw working (outside scene through the ship-pose camera, clear depth, then the interior), including `autoClear` handling.
- Keep `shadow-pace.js` working (shadow maps update only when something moves) and `LampPool`'s fixed lights.
- Move shader and pipeline compiling, and texture uploads, to the warm-up step (`compileAsync`, `initTexture`) during the flight or loading, never on the first frame a student sees. This is the main fix for stutters and slow loading.
- Switch the `src/ui/` explainer viewers too, so the bundle carries one copy of three.js (see pitfalls).
- Update `tier.js` so a browser counts as 3D-capable when `WebGPURenderer` can start on either backend (WebGPU or WebGL 2).
- While porting, fix the flicker causes you find in what you touch: shadow acne and shimmer (bias, normal bias, shadow camera snapped to texels), z-fighting between coplanar faces, and sparkle on very shiny or very small details.

**Gate before Phase 2:** `npm run verify` and `npm run build` pass, and no file still uses `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile` or `WebGLRenderer` (archived copies excepted).

## Phase 2: Bake `<WORLD>`'s lighting

- **Method:** the bake runs from one script, `node tools/bake-lightmaps.mjs <world>`, with no manual steps, and writes its output under `public/lightmaps/<world>/`. Blender is not installed, so don't depend on it. A headless path tracer or GPU lightmapper run from Node is fine. Running a headless browser inside the bake script is a build tool, not browser testing. New npm dependencies are allowed if pinned and listed in the hand-back.
- **What gets baked:** sun and sky light on static scenery, light bouncing between surfaces, and contact shadow where things meet the ground. Lamp light from `LampPool` lamps that never move or switch may be baked too; then that lamp only needs to light live objects.
- **UVs:** baked meshes need their own non-overlapping lightmap UVs. Unwrap the merged static meshes that `consolidateStatic` makes (per material, per 40 m square), not the individual props. `aoMap` already uses uv2, so check which UV channel the lightmap uses and that the two don't collide.
- **After baking:** baked scenery takes its light from the lightmap. The live sun only lights and shadows live objects (benches, crew, player, movers). Shadow casters shrink to live objects only, and the shadow map stays at rest when nothing moves. This is where most of the saving is.
- **Size:** keep the lightmaps small (target ≤ 2 MB for the whole world, compressed). Lower tiers may use half-size maps. Report the real size.
- **Fallback:** if the lightmap file fails to load, the world keeps its current live lighting. Never a black or unlit world.
- **Staleness check:** add a check to `verify` (like `verify:pixel`) that fails when the baked meshes no longer match the world's current geometry (vertex counts or a geometry hash stored with the bake) and names the re-bake command. Bench changes must never trip it.
- Update the engine doc with a short section on the bake pipeline, so later worlds can reuse it.

## Pitfalls (don't build these)

- **Two copies of three.js.** Mixing imports of `three` and `three/webgpu` (or addons that import `three`) puts two copies in the bundle, and `instanceof` checks fail silently. Make Vite resolve everything to one build, and check the built bundle has one.
- **Node checks have no GPU.** The verify scripts build every world headlessly with no renderer (`tools/lib/dom-shim.mjs`). Node materials and TSL must still import and build there, and lightmap loading must be skipped when there's no renderer, as `texture-pack.js` already does.
- **three.js version.** The project is on `^0.174.0`. `WebGPURenderer` and TSL change quickly. If you upgrade, pin an exact version, read the migration notes for every version in between, and record what changed.
- **Baked props lose their part names** after `mergeStatic`. Anything a check or the game finds by name must stay unmerged or be found another way.
- **The pixel game.** `verify:pixel` fails when a map is older than any `src/three/` file it's baked from. After editing files under `src/three/`, re-bake with `node tools/gen-pixel-maps.mjs` and confirm the maps are unchanged in content.
- Read `PRODUCT.md`'s pitfall ledger for the rest.

## Rules you must not break

- No change to layout, site ids, labels, colliders, bay boxes (`verify:bench`), walkable cells, or any bench or table behaviour.
- Budget at T4 stays within the limits in the engine doc. Draw calls and shadow casters should go down, not up.
- No new `PointLight`s outside the pool, DPR cap 1.5, no `backdrop-filter` over the canvas, no pointer lock.
- SCOURED PLATE look unchanged. No added UI text.
- Retire by archiving: replaced GLSL shaders and old code move to `archive/<date>/` with a README. Never delete them.
- `dist/` is wiped by `npm run build`. If anything that isn't build output is in `dist/` (e.g. `dist/art`), copy it out first.
- **Browser:** don't test in the browser unless the owner says so when sending this prompt. Rely on the checks and the measurements. The owner tests on real devices.
- Don't commit or switch branches. The owner reviews and commits.

## Measure (after)

Run the same commands as Phase 0 and put before/after side by side in the plan file: draw calls, triangles, lights, shadow casters, CPU time per `update()`, world build and warm-up time, and lightmap download size. Say plainly which numbers improved, which didn't, and why.

## Hand back

1. `npm run verify` and `npm run build` summary lines, pasted.
2. The before/after table.
3. What changed, by grouping (renderer, shaders ported, explainers, tier detection, bake pipeline, staleness check).
4. Where you departed from this prompt, and why.
5. What's still weak. This should be nothing. If it isn't, say why you couldn't fix it, with evidence.
6. What the owner should look at on each device (Chromebook, Mac, phone, a browser without WebGPU), with the specific spots in `<WORLD>` and the ported shaders most likely to look different.
7. One honest line on what you never saw rendered.
