# Prompt: clustered lights and GPU particles (realism change 4)

Send with: `Run docs/plans/prompt-lights-particles.md for {world}` (one world a session; start with the world that
has the most lamps, e.g. `erebus` or `lanternfall`, as the exemplar).

**Done 2026-12-13.** What was built: `docs/engineering/engine-and-worlds.md`, "Clustered lighting and GPU compute particles". Do not run it again.

---

You are giving one Avalon world, **{world}**, many real lights and particle effects simulated on the GPU. Do the
whole job in this one session. Stop to ask only for a decision that is genuinely the owner's: a new visual element
the owner has not seen (a new kind of effect, not a better version of an existing one), a budget you cannot meet,
or a conflict with `PRODUCT.md` or `CLAUDE.md`.

## Why

The owner asked whether WebGPU would make the worlds more photorealistic. Two things it does that WebGL cannot
do cheaply:

1. **Many lights.** Today a forward renderer shades every pixel against every light, so the project keeps a fixed
   pool of a few `PointLight`s handed to the nearest lamps (`src/three/lamp-pool.js`). Every other lamp is a glowing
   mesh that lights nothing: a row of pylons or lanterns lights only the stretch round the player, and a doorway
   lamp does not light its doorway until you are near it. three r187's **clustered lighting** splits the view into a
   3D grid of cells (clusters) and shades each pixel only against the lights that reach its cell. Every lamp can then
   have a real light at a cost that grows with how many lights overlap a pixel, not with how many exist.
2. **Particles that behave.** The particle systems (`*/effects.js`, `gpu/points.js`: dust, smoke, embers, spray)
   are 12–520 points animated by formula in the vertex shader or on the CPU. A compute shader (a GPU program that is
   not drawing anything, only updating data) can move tens of thousands of particles a frame with real behaviour:
   carried by wind, rising with heat, settling on the ground, parting round the player. Smoke that drifts and
   thins, dust that piles in the lee of a wall, sparks that bounce. At today's counts compute gains nothing
   (measured in an earlier session); it pays only when the effect needs the larger count or the behaviour.

**Done, from the owner's seat:** in {world} at 3D On on a desktop WebGPU machine, every lamp lights its surroundings (ground,
walls, the player's view of a bench) at any distance it is visible from. Nothing pops as you walk. The world's
smoke, dust or spray moves like the real thing and reacts to wind and to the player. Frame time at desktop WebGPU is no
worse than before, measured. On the WebGL 2 tier (Chromebooks, low-RAM or weak-iGPU laptops, software adapters,
browsers without WebGPU) and on phones (T4 touch, T3), the world looks as it does today: the pool and the current
particles stay as the fallback (desktop WebGL 2 machines still keep dynamic shadows). 3D Off is unchanged.

## Read first, in this order

1. `CLAUDE.md`, especially "Fixed pooled `PointLight`s only (`src/three/lamp-pool.js`)". This prompt is the
   owner's permission to replace that rule **on the desktop WebGPU tier only** (`tierAtLeast("T4") && isWebGPUTier(renderer)`),
   through clustered lighting. Update the rule's wording in `CLAUDE.md` and the engine doc to say exactly that.
   Elsewhere (WebGL 2 tier and phones) it holds.
2. `src/three/lamp-pool.js` (why the pool exists: a changing light count recompiles every material; nothing pops).
3. `docs/engineering/engine-and-worlds.md`: "Shader builds under WebGPURenderer" and "Post effects". Shared builds,
   warm-up of every build before the first frame, and TRAA's motion vectors (particles must write a sensible
   velocity, or TRAA smears them).
4. `src/three/gpu/points.js` and `src/three/{world}/effects.js`.
5. three r187: `three/addons/lighting/ClusteredLighting.js` (`renderer.lighting = new ClusteredLighting(maxLights)`),
   `DynamicLighting.js` (light counts change without recompiling), and the compute examples' pattern: `instancedArray`
   storage buffers, `Fn(...)().compute(count)`, `renderer.compute()`.

Do not read `docs/archive/` or old feedback whole.

## Pitfalls known in this codebase

- **A changing light count recompiles every material in view** (seconds of freeze). The chest-lamp story in
  `stage.js` (`cameraLight.visible`) is the precedent. Clustered lighting must keep a fixed shader. Prove it: no
  material rebuilds when lamps turn on or off (count the builds before and after, as `verify-shaders` counts them).
- **Warm-up.** `warmCompile` (`gpu/renderer.js`) builds every material for the pass it is drawn in before the first
  frame. A new lighting system changes the builds, so the warm-up must cover them, or the load-time hitch the
  previous sessions removed comes back.
- **Shadows stay resting** (`shadow-pace.js`): clustered lights do not cast shadows; do not add shadowed point
  lights.
- **Lamps are honest.** A lamp's light colour and falloff match its glowing mesh. A lamp that is drawn off gives no
  light.
- **Physical honesty in particles** (`PRODUCT.md`): an effect that is part of a bench's teaching (a gas, heat as
  particle motion) must keep showing exactly the mechanism the words describe. Change only scenery effects unless
  the bench's own doctrine is kept. Benches never move to compute without the owner's word.
- **No overlaps, DPR cap 1.5, no `backdrop-filter` over the canvas.**
- Retire by archiving, never delete.
- **No browser testing** (owner's rule), and Node has no GPU. Verify with scripts: a headless count of lights per
  cluster at the densest spot (from the lamp positions and ranges), the build counts, and a CPU run of each compute
  step's update rule over a few hundred frames that checks particles stay in bounds and settle where they should.
  Say plainly what was never seen.

## Method

1. **Measure.** Count the world's lamps, pooled lights and particles, and take `node tools/perf-worlds.mjs {world}`.
2. **Lights.** Behind the desktop WebGPU tier gate (`tierAtLeast("T4") && isWebGPUTier(renderer)` from `gpu/renderer.js`,
   also cached as `stage.isWebGPUTier`), give every lamp source a real light through `ClusteredLighting`; keep the pool
   below the gate (all WebGL 2 tier machines — Chromebooks, <= 4 GB / weak-iGPU laptops, software adapters, browsers
   without WebGPU — and phones). Make a lamp's light follow its on/off state without recompiling. Check the cost of
   light overlap in the densest spot.
3. **Particles.** For each scenery effect in {world}, decide whether real behaviour would make it read as the real
   thing. If yes, move it to compute behind the same gate, with the current effect as the fallback. Write velocity
   for TRAA. If no, leave it and say why.
4. **Exemplar gate.** If this is the first world, write the patterns and pitfalls into a short catalogue section in
   `docs/engineering/engine-and-worlds.md`. Later worlds read that instead of the whole session.
5. **Checks:** `node tools/verify-shaders.mjs {world}` after each change (add a check that a lamp toggling rebuilds
   nothing). Then `node tools/gen-pixel-maps.mjs`, then `npm run verify` and `npm run build` once at the end. Copy
   `dist/art` out before the build and back after.
6. Update the docs and commit on the current branch with the project's attribution line. Do not push.

## Hand back

- What changed, with before/after numbers: lamps lit, lights per pixel at the densest spot, particle counts, frame ms
  where it could be measured.
- Where you departed from this prompt and why.
- What is still weak. This should be nothing.
- What the owner should look at, in which world and where to stand.
- One honest line: nothing here has been seen on a real GPU in a browser.
