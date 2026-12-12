# The GLSL shaders before the WebGPU switch (2026-12-11)

On 2026-12-11 the whole app moved from `WebGLRenderer` to three.js's `WebGPURenderer` (which falls back to WebGL 2
by itself). `WebGPURenderer` draws only node materials, so every GLSL `ShaderMaterial` and every `onBeforeCompile`
patch was rewritten in TSL. The GLSL they replaced is kept here for reference. Nothing imports these files, and they
are not meant to run: they need `WebGLRenderer`. Plan and decisions: `docs/plans/webgpu-bake.md`.

- `webgpu-glsl/<file>.glsl.js`: one per live file (or group of functions) that was ported. The first line of each
  names the live file it came from; the live TSL version is in the same place under `src/`, drawing the same image.
  Shared pieces now live in `src/three/gpu/` (`patch.js` for patches on stock materials, `sky.js` for sky domes,
  `points.js` for sized points, `tsl-lib.js` for the shared noise and normal helpers, `renderer.js` for tone mapping
  and sRGB).
- `webgpu-glsl/pbr-kit-patches.glsl.js` also holds pbr-kit's `addDetailNormal` and `addMacroVariation`, which
  nothing called and which were retired rather than ported.
- `tools/tsl-transpile.mjs`: the scratch script used during the port to run three's GLSL-to-TSL transpiler over a
  shader (its output was a starting point, rewritten by hand). Not needed after the port.
- `tools/glsl-check.mjs`: a reading aid that ran a world's `onBeforeCompile` patches over three's GLSL and compiled
  them with `glslangValidator`. With no `onBeforeCompile` left it checks nothing; `npm run verify:shaders` builds
  every material in WGSL and GLSL instead (and compiles the GLSL when `glslangValidator` is installed).
