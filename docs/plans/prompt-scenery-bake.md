# Prompt: bake indirect light into the scenery (realism change 3)

Send with: `Run docs/plans/prompt-scenery-bake.md for {world}` (one world a session; `tallow` first, as the exemplar).

**Done 2026-12-12 for all fourteen Learn worlds in one session** (owner's call). What was built, the numbers and the
catalogue: `docs/plans/webgpu-bake.md`, "Scenery bake: the probe grid".

---

You are extending the baked lighting of one Avalon world, **{world}**, from the ground to the scenery: buildings,
rocks, machinery, walls, the undersides of roofs. Do the whole job in this one session. Stop to ask only for a
decision that is genuinely the owner's: a change to a world's look the owner has not seen (a palette or mood
shift), a budget you cannot meet, or a conflict with `PRODUCT.md` or `CLAUDE.md`.

## Why

The owner asked whether WebGPU makes the worlds more photorealistic. The honest answer was "not by itself". The
largest gap left is **indirect light on the scenery**. Today only the ground is baked (`src/three/bake/`,
`docs/plans/webgpu-bake.md`: sun visibility, sky visibility, bounce, all addressed by world x/z). Every wall and
prop still gets a flat hemisphere-plus-environment ambient. So an alcove is as bright as an open face, the
underside of an overhang is as bright as its top, and a wall next to sunlit sand gets none of the sand's warm
bounce. That flatness is what makes the scenery read as "game".

**Done, from the owner's seat:** on 3D On, walking {world}, the inside corners, doorways, overhangs and the feet of
buildings are darker than open faces. Walls facing a bright surface pick up its colour. Nothing has a seam, a
blotch, light leaking through a wall, or a black patch. Benches, crew and anything that moves still look exactly as
lit as the scenery around them. Load time and frame time are no worse than before, measured. 3D Off (the pixel game)
is unchanged except for a re-bake.

## Read first, in this order

1. `CLAUDE.md` (hard engineering rules: overlaps, lamp pool, shadows resting, DPR cap, archive-don't-delete).
2. `docs/plans/webgpu-bake.md`: all of it except the "Before" table. Read **Departure 1 and 2** closely: per-vertex
   lightmap UVs were ruled out for memory (4–10 MB of attributes per world), and props' own AO stayed as it was.
   Your job is the part that was left out, so you must meet that budget another way or argue the trade-off
   explicitly.
3. `docs/engineering/engine-and-worlds.md`: the sections "Shader builds under WebGPURenderer" and "Post effects"
   (shared builds: a patch must name `share`; TRAA + GTAO are on at desktop T4).
4. `src/three/bake/runtime.js`, `tools/bake-lightmaps.mjs`, `tools/verify-bake.mjs`.
5. The world's own files: `src/three/{world}.js` and `src/three/{world}/`.

Do not read `docs/archive/` or old feedback files whole.

## The tools three r187 gives you (the project is on r187)

- `three/addons/lighting/LightProbeGrid.js`: a 3D grid of spherical-harmonic irradiance probes, captured on
  the GPU, sampled in TSL with `lightProbeGridIrradiance(probes, position, normal)`. **No UVs needed**: it is
  addressed by world position, like the ground map. This is the recommended route. Bake a coarse grid (about 1–2 m
  spacing over the walked square, plus height layers to the tallest roof) offline or at warm-up, store it as a small
  texture (a few hundred KB), and read it for the indirect diffuse of every static, lit material through a
  `gpu/patch.js` patch with a `share` key.
- `three/addons/lighting/LightMapper.js` + `unwrapUVs`: true lightmaps. They need `uv1` on each mesh, which is the
  memory problem Departure 1 describes. Use them only for a few large surfaces where the probe grid is visibly too
  coarse (a big wall's inside corner), if you can show the bytes.
- Probes leak through thin walls. Deal with it: a validity mask per probe (a probe inside geometry is skipped),
  normal-biased sampling, or a per-world list of probe-blocking boxes. Check by looking at it in a still (below), not
  by assumption.

## Rules that do not change

- **Benches are never baked** (`userData.bench`; `src/three/bake/static-set.js`). `verify:bake` proves that adding or moving a
  bench leaves the bake fingerprint unchanged. Keep that check passing and extend it to the new data.
- **Same light on bench and scenery.** The sun's direction, colour and strength stay live. The bake stores
  visibility and ratios, never absolute light, so the live sun and the bench still match it.
- **Nothing counted twice.** Where the probe grid supplies indirect light, the material's hemisphere and environment
  diffuse must step down by the same share. Where GTAO (`gpu/post.js`) already darkens contact creases, check that
  the creases are not now doubly dark. Material `aoMap`s apply once.
- **Fallback.** Until the data loads, or if it fails, every material reads a neutral value that equals today's
  look. At 3D On on a phone (no post effects, no static sun map), the bake still applies. It is data, not a pass.
- No new lights, no layout, collider or bay-box changes, no new `PointLight`s, DPR cap untouched.
- **Shared builds.** A new patch names `share`. Run `node tools/verify-shaders.mjs {world}` after every patch change.
  It fails if materials that share a build would draw differently.
- Retire by archiving (`archive/<date>/` with a README), never delete.
- **No browser testing** (owner's rule), and Node has no GPU, so nothing renders offline. Look at the data
  instead: write the baked irradiance out as PNGs (horizontal slices at 0.5 m, 1.5 m and 3 m over the walked square,
  and a vertical cut through each of 4–6 spots: an alcove, an overhang, a wall by bright ground, a bench, an open
  face), using `tools/lib/png.mjs` as `tools/bake-lightmaps.mjs` does, and open them yourself. Also print the
  shading factor a material would get at each spot (sampled on the CPU from the same data) next to an open face's.

## Method

1. **Measure.** Record the world's numbers before you change anything: `node tools/perf-worlds.mjs {world}`, the
   shading values at the spots above, and the bake's KB.
2. **Build it for {world}.** Get it right on this one world before it is copied anywhere.
3. **Inspect the slices and spot values against the "done" list.** Fix every seam, leak, blotch and
   double-darkening, then write them again.
4. **Generalize carefully.** If this is the Tallow exemplar, write the patterns that worked and the pitfalls you hit
   into a short "Scenery bake catalogue" section in `docs/plans/webgpu-bake.md`. Later worlds read that instead of
   this whole session.
5. **Checks:** `node tools/verify-bake.mjs`, `node tools/verify-shaders.mjs {world}`, then
   `node tools/gen-pixel-maps.mjs` (any `src/three` edit makes the pixel maps stale), then `npm run verify` and
   `npm run build` once at the end. `dist/art` holds the owner's reference art and the build wipes `dist/`, so copy
   it out first and back after.
6. Update `docs/plans/webgpu-bake.md` (progress, numbers after, departures) and the engine doc. Commit on the
   current branch with the project's attribution line. Do not push.

## Hand back

- What changed, with before/after numbers (KB, load ms, draws, spot shading values) and the slice PNGs' paths.
- Where you departed from this prompt and why.
- What is still weak. This should be nothing; if it is not, say why you could not fix it.
- What the owner should look at, in which world and where to stand.
- One honest line: nothing in this pipeline has been seen on a real GPU in a browser.
