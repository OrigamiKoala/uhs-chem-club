/**
 * gpu/renderer.js — the one way this app makes a renderer.
 *
 * Every 3D view (the stage and each explainer viewer) draws through three.js's
 * `WebGPURenderer` in one codebase, choosing between its two backends per device:
 * - WebGPU tier: capable non-touch desktops/laptops where WebGPU is faster and
 *   supports WebGPU-only extras (clustered lights, compute particles).
 * - WebGL 2 tier (`forceWebGL: true` or automatic fallback): Chromebooks (CrOS),
 *   low-memory (<= 4 GB) or weak/legacy iGPU machines, software adapters, phones/
 *   tablets, and browsers without WebGPU. Desktop WebGL 2 machines still keep
 *   dynamic shadows, matching the `3d`/`main` look, while skipping WebGPU extras.
 *
 * TONE MAPPING AND sRGB ARE DONE IN EACH MATERIAL, NOT IN A PASS AFTER.
 * Left to itself, r174's `WebGPURenderer` draws every frame into a full-screen
 * half-float buffer and then copies it to the screen through one more pass that
 * tone maps and encodes it. That is a second full-screen read and write every
 * frame on the weakest machines we serve, and it tone maps everything, including
 * the materials that say `toneMapped: false` (indicator lamps, screens, painted
 * labels), which would dim and grey them. So the renderer is told its output is
 * linear with no tone mapping (no extra buffer, no extra pass), and every node
 * material ends its fragment with what `WebGLRenderer` used to add to every
 * program: ACES (unless `toneMapped` is false) at the renderer's
 * `toneMappingExposure`, then sRGB. Drawing into a render target (an
 * environment map, a shadow map) stays linear, as before. A ported raw shader
 * that wrote its colour straight out marks `userData.rawOutput` and gets
 * neither, exactly as a `ShaderMaterial` without the output chunks did.
 */

import * as THREE from 'three';
import { WebGPURenderer, NodeMaterial, AnalyticLightNode, ShadowNode } from 'three/webgpu';
import { Fn, vec3, vec4, uniform, toneMapping, toneMappingExposure, output } from 'three/tsl';
import { isTouchPrimary } from '../tier.js';
import { noteHitchCause } from '../hitch-log.js';
import { shadowMissed } from '../shadow-pace.js';
import { dressRinged, installCut } from '../ring.js';
import { stillAtIt } from '../arrivals.js';

/**
 * Render targets drawn as the screen is (tone mapped and sRGB-encoded by each material): the scene pass of the
 * post effects (gpu/post.js), whose picture is copied to the screen unchanged. Every other target stays linear.
 */
const displayTargets = new WeakSet();
export function markDisplayTarget(rt) { displayTargets.add(rt); }
/** Targets drawn again every frame (a mirror): linear like any other, but their shaders wait their turn as the screen's do. */
const pacedTargets = new WeakSet();
export function markPacedTarget(rt) { pacedTargets.add(rt); }
/** Is the renderer drawing what the screen will show (the screen itself, or a display target)? */
function toDisplay(r) {
  const rt = r.getRenderTarget();
  return rt === null || displayTargets.has(rt);
}

/**
 * THE SPRITE QUAD IS NEVER FREED. three gives every `Sprite` the same module-wide geometry, and our teardown
 * walks (`table3d.freeGroup`, `bench3d`, the explainers' viewers, foe bodies…) dispose each object's geometry.
 * Freeing one bench's ion labels therefore freed the quad every other sprite still drew with, and the next
 * draw wrote into a buffer that was gone: "Failed to execute 'writeBuffer' on 'GPUQueue': parameter 1 is not
 * of type 'GPUBuffer'". Guarding the one shared geometry here covers every teardown, present and future.
 */
export const SPRITE_GEOMETRY = new THREE.Sprite().geometry;
SPRITE_GEOMETRY.dispose = function () {};

let outputPatched = false;

/** Installs the per-material output below (createRenderer does; exported for the shader check). */
export function installMaterialOutput() {
  if (outputPatched) return;
  outputPatched = true;
  // WebGLRenderer's programs ended: tone mapping, colour space, THEN fog (three's fog_fragment comes after
  // colorspace_fragment, so fog was mixed in display space). The order is kept, so fog reads as it did.
  NodeMaterial.prototype.setupOutput = function (builder, outputNode) {
    let out = toOutput(builder, outputNode, this);
    if (this.fog === true) out = this.setupFog(builder, out);
    // As three's own setupOutput (r187) does last.
    if (this.premultipliedAlpha === true) out = this.setupPremultipliedAlpha(builder, out);
    // A material with its own fragmentNode skips three's MRT step (NodeMaterial.setup), so in a pass that writes
    // several targets (the post effects' colour, normal and motion) it would write only the first. Done here as
    // three does it for a custom output.
    const r = builder.renderer;
    if (this.fragmentNode !== null && r.getRenderTarget() !== null && r.getMRT() !== null && !out.isOutputStructNode) {
      output.assign(out);
      return this.mrtNode !== null ? r.getMRT().merge(this.mrtNode) : r.getMRT();
    }
    return out;
  };
}

let oneShadow = false;

/**
 * ONE SHADER WHETHER A THING TAKES THE LIVE SHADOW OR NOT. three writes `receiveShadow` into the shader, so a material worn by a wall that takes the shadow and
 * a lamp indoors that does not was two, each compiled for the pass and again for a mirror: 37 materials of Kettle's 89. Here it is a number of the drawn
 * thing's own: one that takes none has its place put beyond the shadow map's far side, where three's own test answers "lit" without reading the map, so
 * the picture and its cost are what they were. It may hold the map in one more texture slot: only where a shader may have more than 16.
 */
export function installOneShadow() {
  if (oneShadow) return;
  oneShadow = true;
  const setup = AnalyticLightNode.prototype.setup, coord = ShadowNode.prototype.setupShadowCoord;
  AnalyticLightNode.prototype.setup = function (builder) {
    const o = builder.object;
    if (!o || o.receiveShadow || !this.light.castShadow || !builder.renderer.shadowMap.enabled || !builder.renderer.backend?.isWebGPUBackend) return setup.call(this, builder);
    o.receiveShadow = true;
    try { return setup.call(this, builder); } finally { o.receiveShadow = false; }
  };
  ShadowNode.prototype.setupShadowCoord = function (builder, at) {
    const c = coord.call(this, builder, at);
    if (!builder.renderer.backend?.isWebGPUBackend) return c;
    const beyond = uniform(0).onObjectUpdate(({ object }) => (object.receiveShadow ? 0 : 4));
    return vec3(c.x, c.y, c.z.add(beyond));
  };
}

let calmShadow = false;

/**
 * THE SHADOW MAP IS DRAWN THE SAME WAY WHOEVER ASKS FOR IT. three draws it inside whichever picture needs it first (a mirror, the scene pass) and leaves that
 * picture's context (the pass's occlusion) on, and a shader is built for its context: asked for by the mirror and by the pass by turns, every caster's
 * shader was built anew twice a frame, 12 ms of script. It reads no occlusion, so it is always drawn in the plain context.
 */
export function installCalmShadow() {
  if (calmShadow) return;
  calmShadow = true;
  const draw = ShadowNode.prototype.updateShadow;
  ShadowNode.prototype.updateShadow = function (frame) {
    const r = frame.renderer, was = r.contextNode, plain = r.userData?.defaultContextNode;
    if (plain) r.contextNode = plain;
    try { return draw.call(this, frame); } finally { r.contextNode = was; }
  };
}

function toOutput(builder, c, material = null) {
  const r = builder.renderer;
  const inline = r?.userData?.inlineOutput;
  if (!inline || !toDisplay(r) || material?.userData?.rawOutput) return c;
  let out = c;
  if ((!material || material.toneMapped) && inline.toneMapping !== THREE.NoToneMapping) {
    out = toneMapping(inline.toneMapping, toneMappingExposure, out);
  }
  return out.workingToColorSpace(THREE.SRGBColorSpace);
}

/**
 * A colour taken to what the screen shows (tone mapped, then sRGB) when drawing to the screen, and left linear
 * when drawing into a render target (an environment map), as GLSL `toneMapping()` + `linearToOutputTexel()`
 * did. For a world's own fog, which mixes an already-displayed sky colour into a displayed surface.
 */
export const outputTransform = Fn(([c], builder) => {
  const v = vec4(c, 1.0);
  return toOutput(builder, v).rgb;
});

const _bg = new THREE.Color();

const SOFTWARE_ADAPTER_RE = /swiftshader|llvmpipe|lavapipe|softpipe|basic render|warp|\bcpu\b/i;
const WEAK_INTEL_RE = /\b(hd graphics|uhd graphics|celeron|pentium|gen-?9|gen-?11)\b/i;
const STRONG_INTEL_RE = /\b(arc|iris|xe)\b/i;
const WEAK_MOBILE_GPU_RE = /\b(mali|powervr|vivante|adreno\s*[3456]\d\d)\b/i;

const webgpuProbeCache = new Map();
/** How many textures one shader may read on this machine's WebGPU adapter (set by the probe; WebGPU's own default is 16). */
let sampledTextures = 16;
/**
 * A baked, shadowed, clustered-light ground reads 17 or more textures in one shader, one past WebGPU's default of 16: its pipeline was
 * refused and the ground went undrawn. The device is asked for up to 32, never more than the adapter has (asking past it fails).
 */
export const deviceLimits = () => (sampledTextures > 16 ? { maxSampledTexturesPerShaderStage: Math.min(32, sampledTextures) } : {});

let webgl2 = null;
/** Can this browser make a WebGL 2 context? (Asked once.) */
function hasWebGL2() {
  if (webgl2 === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      webgl2 = Boolean(gl);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch (e) {
      webgl2 = false;
    }
  }
  return webgl2;
}

/**
 * Synchronous check for machines that should stay on WebGPURenderer's WebGL 2
 * backend instead of WebGPU: browsers without `navigator.gpu`, touch-primary
 * devices (phones/tablets), ChromeOS (Chromebooks), and <= 4 GB RAM machines.
 */
export function shouldForceWebGLSync(env = null) {
  const nav = env ? null : (typeof navigator !== 'undefined' ? navigator : null);
  const hasGpu = env ? Boolean(env.gpu) : Boolean(nav?.gpu);
  if (!hasGpu) return true;
  const touch = env ? Boolean(env.touchPrimary) : isTouchPrimary();
  if (touch) return true;
  const ua = env ? (env.userAgent || '') : (nav?.userAgent || '');
  if (/\bCrOS\b/i.test(ua)) return true;
  const mem = env ? env.deviceMemory : nav?.deviceMemory;
  if (typeof mem === 'number' && mem > 0 && mem <= 4) return true;
  return false;
}

/**
 * True when a WebGPU adapter is a software fallback, a weak/legacy integrated
 * GPU where WebGL 2 is safer and faster, or below the limits this engine needs.
 */
export function isWeakWebGPUAdapter(adapter) {
  if (!adapter) return true;
  if (adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) return true;
  const info = adapter.info || {};
  const label = `${info.vendor || ''} ${info.architecture || ''} ${info.device || ''} ${info.description || ''}`.trim();
  if (label) {
    if (SOFTWARE_ADAPTER_RE.test(label)) return true;
    if (/\bintel\b/i.test(label) && WEAK_INTEL_RE.test(label) && !STRONG_INTEL_RE.test(label)) return true;
    if (WEAK_MOBILE_GPU_RE.test(label)) return true;
  }
  const lim = adapter.limits;
  if (lim) {
    if (typeof lim.maxVertexBuffers === 'number' && lim.maxVertexBuffers < 8) return true;
    if (typeof lim.maxStorageBuffersPerShaderStage === 'number' && lim.maxStorageBuffersPerShaderStage < 4) return true;
    if (typeof lim.maxComputeWorkgroupStorageSize === 'number' && lim.maxComputeWorkgroupStorageSize < 16384) return true;
    if (typeof lim.maxTextureDimension2D === 'number' && lim.maxTextureDimension2D < 4096) return true;
  }
  return false;
}

/**
 * Probe whether this device should use the native WebGPU backend or the WebGL 2
 * tier (`forceWebGL: true`). Cached per powerPreference for the session.
 */
export async function probePreferWebGPU({ powerPreference = 'high-performance' } = {}) {
  if (webgpuProbeCache.has(powerPreference)) return webgpuProbeCache.get(powerPreference);
  if (shouldForceWebGLSync()) {
    webgpuProbeCache.set(powerPreference, false);
    return false;
  }
  let ok = false;
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference });
    ok = !isWeakWebGPUAdapter(adapter);
    sampledTextures = adapter?.limits?.maxSampledTexturesPerShaderStage || 16;
  } catch (e) {
    ok = false;
  }
  webgpuProbeCache.set(powerPreference, ok);
  return ok;
}

/**
 * Make a renderer and wait for it to be ready. `toneMapping` is what the
 * materials apply (ACES for the stage, none for the explainers, which were
 * plain `WebGLRenderer`s). Resolves to the renderer, or rejects when neither
 * WebGPU nor WebGL 2 can start.
 */
export async function createRenderer(opts = {}) {
  let forceWebGL = opts.forceWebGL;
  if (typeof forceWebGL !== 'boolean') {
    const preferWebGPU = await probePreferWebGPU({ powerPreference: opts.powerPreference || 'high-performance' });
    forceWebGL = !preferWebGPU;
  } else if (!forceWebGL) await probePreferWebGPU({ powerPreference: opts.powerPreference || 'high-performance' }); // the device's limits
  // When desktop WebGPU uses PostEffects (TRAA), the scene is already anti-aliased temporally and the final
  // draw is a flat full-screen quad; keeping swapchain MSAA on allocates 4x color+depth targets and resolves
  // them every frame for no visual gain. WebGL 2 fallback has no TRAA and keeps MSAA.
  const antialias = (opts.disableMSAAOnWebGPU && !forceWebGL && !isTouchPrimary()) ? false : opts.antialias;
  const renderer = createRendererNow({ ...opts, antialias, forceWebGL });
  await renderer.init();
  return renderer;
}

/**
 * The same renderer, returned at once for code that builds its view synchronously (the explainer viewers). Its
 * backend starts in the background: a `render()` before it is ready is drawn as soon as it is (so a still view
 * that renders once still shows), and `renderer.ready` is that start-up's promise. If neither backend can start,
 * nothing is drawn and the view's canvas stays as it is.
 */
export function createRendererNow({
  canvas,
  antialias = true,
  alpha = false,
  powerPreference = 'high-performance',
  toneMapping: mapping = THREE.NoToneMapping,
  outputBufferType = THREE.UnsignedByteType,
  forceWebGL
} = {}) {
  installMaterialOutput();
  // The explainer viewers (everything that does not pass `forceWebGL`) draw on the WebGL 2 backend. On WebGPU each
  // one opened a second GPU device beside the stage's: a device start-up, every pipeline compiled from nothing with
  // no warm-up, and two devices fighting over one GPU process while a modal was open over a world. They are small
  // still-or-spinning scenes that use nothing WebGPU-only, and they were plain WebGL viewers before the port.
  const useWebGL = typeof forceWebGL === 'boolean' ? forceWebGL : hasWebGL2();
  const renderer = new WebGPURenderer({ canvas, antialias, alpha, powerPreference, outputBufferType, forceWebGL: useWebGL, ...(useWebGL ? {} : { requiredLimits: deviceLimits() }) });
  renderer.userData = { inlineOutput: { toneMapping: mapping }, defaultContextNode: renderer.contextNode };
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  installPreCompileContext(renderer);
  const setLoop = renderer.setAnimationLoop.bind(renderer);
  // Each frame of the loop is one frame of draw smoothing (installSmoothDraws): its build budget starts afresh.
  renderer.setAnimationLoop = (cb) => setLoop(cb ? (...a) => {
    releaseLeftoverTarget(renderer);
    const st = renderer.userData.smooth;
    if (!st) return cb(...a);
    st.buildMs = 0;
    st.lastDeferred = st.deferred;
    st.deferred = 0;
    st.inFrame = true;
    try { return cb(...a); } finally { st.inFrame = false; }
  } : null);
  let failed = false;
  renderer.ready = renderer.init().catch(e => { failed = true; console.warn('3D view could not start:', e?.message || e); });

  // Until the backend is up, draw the latest requested frame once it is (not one queued draw per frame asked for).
  const base = renderer.render.bind(renderer);
  let pending = null;
  const draw = (scene, camera) => {
    if (failed) return undefined;
    if (renderer._initialized) return base(scene, camera);
    const first = !pending;
    pending = { scene, camera };
    if (first) renderer.ready.then(() => { const p = pending; pending = null; if (p && !failed) renderer.render(p.scene, p.camera); });
    return undefined;
  };

  // A colour background and the clear colour are written to the screen as they
  // are, so they are sRGB-encoded first, as WebGLRenderer did.
  renderer.render = (scene, camera) => {
    const bg = scene?.background;
    if (bg && bg.isColor && toDisplay(renderer) && renderer._initialized) {
      _bg.copy(bg).convertLinearToSRGB();
      scene.background = _bg;
      try { return draw(scene, camera); } finally { scene.background = bg; }
    }
    return draw(scene, camera);
  };
  const setClear = renderer.setClearColor.bind(renderer);
  renderer.setClearColor = (color, a = 1) => setClear(new THREE.Color(color).convertLinearToSRGB(), a);
  return renderer;
}

/**
 * KEEP `compileAsync` SLICES ON THE PASS'S `contextNode` AND RESTORE THE SCREEN BETWEEN THEM.
 *
 * Three's r18x `compileAsync` builds work items across microtasks/frames via `_beginPreCompile` / `_finishPreCompile`.
 * Its `precompilationState` snapshots `mrt` and `renderTarget`, but NOT `renderer.contextNode` (where PostEffects'
 * `scenePass` puts its GTAO occlusion context). `warmCompileNow` leaves the pass in `finally` as soon as Item 0 hits
 * its first `await`, resetting `renderer.contextNode` to the default; Items 1..N then built without GTAO, so their
 * `initialCacheKey` missed `PostEffects.render()` on landing and almost the whole world had to rebuild on screen.
 * Wrapping `_beginPreCompile` / `_finishPreCompile` snapshots `contextNode` when the compile starts, rebinds it and
 * the pass's target for every item, and restores whatever was bound right before each slice instead of leaking the pass.
 */
/**
 * BEHIND THE LOADING PLATE, NO WAITING FOR THE NEXT FRAME. three builds for 8 ms and then waits until a frame has been drawn, so that an animation
 * stays smooth: on a 60 Hz screen more than half of the time a world took to build was spent waiting. While the plate hides the scene there is no
 * such animation, and the browser draws the plate itself between two tasks. three has no option for it: its wait is a `requestAnimationFrame`
 * called straight after `_finishPreCompile`, and that one call is answered with a new task instead.
 */
const tasks = typeof MessageChannel === 'undefined' ? null : { port: new MessageChannel(), waiting: [] };
if (tasks) {
  tasks.port.port1.onmessage = () => tasks.waiting.shift()?.(performance.now());
  tasks.port.port1.unref?.(); // Node, in the checks
}
function hurryNextYield() {
  const frame = globalThis.requestAnimationFrame;
  if (!tasks || typeof frame !== 'function' || frame.hurried) return;
  const back = () => { if (globalThis.requestAnimationFrame === soon) globalThis.requestAnimationFrame = frame; };
  const soon = cb => { back(); tasks.waiting.push(cb); tasks.port.port2.postMessage(0); return 0; };
  soon.hurried = true;
  globalThis.requestAnimationFrame = soon;
  queueMicrotask(back);
}

export function installPreCompileContext(renderer) {
  if (!renderer?._beginPreCompile || !renderer?._finishPreCompile || renderer.userData?.preCompileContext) return;
  const origBegin = renderer._beginPreCompile.bind(renderer);
  const origFinish = renderer._finishPreCompile.bind(renderer);
  renderer._beginPreCompile = (state) => {
    if (state && !('contextNode' in state)) {
      state.contextNode = renderer.contextNode;
    }
    if (state) {
      state._prev = {
        contextNode: renderer.contextNode,
        mrt: renderer.getMRT(),
        rt: renderer.getRenderTarget(),
        face: renderer.getActiveCubeFace?.() ?? 0,
        mip: renderer.getActiveMipmapLevel?.() ?? 0
      };
    }
    origBegin(state);
    if (state) {
      if (state.contextNode !== undefined) renderer.contextNode = state.contextNode;
      if (!state.useFrameBufferTarget) renderer.setRenderTarget(state.renderTarget, state.activeCubeFace, state.activeMipmapLevel);
    }
  };
  renderer._finishPreCompile = () => {
    const state = renderer._precompilationState;
    origFinish();
    const prev = state?._prev;
    if (prev) {
      renderer.contextNode = prev.contextNode;
      renderer.setMRT(prev.mrt);
      renderer.setRenderTarget(prev.rt, prev.face, prev.mip);
    }
    if (!renderer.userData.compileOpening && renderer.userData.unseen?.()) hurryNextYield();
  };
  renderer.userData ??= {};
  renderer.userData.preCompileContext = true;
}

/**
 * SEND A LIST WHEN IT HAS CHANGED.
 *
 * three sends an attribute marked `DynamicDrawUsage` to the graphics card at every draw, whether or not anything in it has changed: Verdigris's reeds
 * and Thornmere's trees went over whole, several times a frame, while the player stood still. A list that has ever been marked with `needsUpdate` is one
 * whose owner says when it changes, so it goes over when its version moves and not otherwise. One never marked keeps three's rule.
 */
export function installSendOnChange(renderer) {
  const attributes = renderer?._attributes;
  if (!attributes?.update || attributes.sendOnChange) return;
  const update = attributes.update.bind(attributes);
  attributes.update = (attribute, ...rest) => {
    const list = attribute.isInterleavedBufferAttribute ? attribute.data : attribute;
    if (attributes.sendOnChange && list.usage === THREE.DynamicDrawUsage && list.version > 0 && attributes.has(list) && attributes.get(list).version >= list.version) return undefined;
    return update(attribute, ...rest);
  };
  attributes.sendOnChange = true;
}

/**
 * NEAR THINGS FIRST.
 *
 * What is hidden behind something already drawn costs next to nothing, so solid things go from near to far. three orders them by where the middle of
 * each lands on the screen's depth, and that is no order for a world joined into large pieces: the middle of the building beside the player is often
 * behind them, where the division by depth turns it round and it was drawn last, after everything it hides had been shaded. Ordered by the plain
 * distance to its middle instead; only the order changes, never the picture. What is see-through keeps three's order, which its blending needs.
 */
const _nearEye = new THREE.Vector3(), _nearMid = new THREE.Vector3();
export function installNearFirst(renderer) {
  const p = renderer?.drawingPipeline;
  if (!p?.pushRenderItem || !p.begin || p.nearFirst) return;
  const begin = p.begin.bind(p), push = p.pushRenderItem.bind(p);
  p.begin = (camera, ...rest) => { _nearEye.setFromMatrixPosition(camera.matrixWorld); return begin(camera, ...rest); };
  p.pushRenderItem = (list, object, geometry, material, groupOrder, z, ...rest) => {
    const ball = (object.isInstancedMesh && object.boundingSphere) || geometry?.boundingSphere;
    if (p.nearFirst && ball && !material.transparent && !(material.transmission > 0)) z = _nearMid.copy(ball.center).applyMatrix4(object.matrixWorld).distanceTo(_nearEye);
    return push(list, object, geometry, material, groupOrder, z, ...rest);
  };
  p.nearFirst = true;
}

/**
 * KEEP A BACKGROUND COMPILE FROM STEALING THE SCREEN.
 *
 * Since r18x, `compileAsync` builds in slices spread over later frames. Around each slice it binds the target the
 * work was queued for, and afterwards puts back the target that was bound when the WHOLE compile STARTED. warmCompile
 * starts its compiles with the post effects' scene-pass target bound (so the world is built for the pass it will be
 * drawn in), and several compiles run at once, so after their slices that pass target (and its MRT) was left bound.
 * Every draw after it, the voyage's included, then went into that offscreen target and the screen kept its last
 * frame: the trip looked frozen on the helm, the stars stayed up after landing, and the ground never appeared.
 *
 * Nothing in this app leaves a target bound between frames on purpose, and three ends every slice before it yields to
 * the main thread, so no slice is open when a frame starts. So each frame starts with the screen bound.
 */
export function releaseLeftoverTarget(renderer) {
  if (renderer._precompilationState) return;
  if (renderer.getRenderTarget() !== null) renderer.setRenderTarget(null);
  if (renderer.getMRT() !== null) renderer.setMRT(null);
  const defCtx = renderer.userData?.defaultContextNode;
  if (defCtx && renderer.contextNode !== defCtx) renderer.contextNode = defCtx;
}

/**
 * NO FRAME WAITS FOR A SHADER.
 *
 * Left to itself, three builds a material's shader (node graph to WGSL, on the main thread) and creates its GPU
 * pipeline the first frame the material is drawn, and it creates that pipeline with the blocking
 * `createRenderPipeline`. The draw is then submitted with a pipeline the GPU process has not compiled yet, so the
 * GPU process stops until it has. On a Mac that process also draws every other window, so anything new on screen
 * (a bench being laid out, a crew member walking into view, a world's first look round, a boss) froze the whole
 * computer for as long as its shaders took, tens of pipelines at a time. WebGL 2 had the same build on first draw,
 * but its driver links programs off the main thread and keeps them in a disk cache, so the old builds hid it.
 *
 * On the stage's renderer, for draws to the screen (or to the post effects' scene pass, which is the screen's
 * picture), now:
 * - Pipelines are created with `createRenderPipelineAsync` (on a phone's WebGL 2, linked in parallel and polled:
 *   `linksOffFrame`), at most MAX_PIPELINES_IN_FLIGHT at a time. Until its
 *   pipeline is ready an object is not drawn (three's own `isReady` check). It appears a few frames later instead
 *   of the screen stopping. When that many are already compiling, a new object waits for a later frame.
 * - Shader builds share a budget of BUILD_MS_PER_FRAME a frame. Once a frame has spent it, an object whose build
 *   is not done (and not cached from another object) waits for the next frame.
 * Only something never drawn before waits. An object already on screen whose material changes is rebuilt in the
 * frame, blocking as before: holding it back would make scenery the player is looking at blink out.
 * The sun's live shadow map is treated the same way. It is redrawn within half a second at most (shadow-pace.js),
 * so a caster that waits a frame for its pipeline is in the next redraw; until 2026-12-12 it was left out, and the
 * first crew body, door or mover to step into the shadow box built its shadow pipeline blocking, mid-walk.
 * Draws into any other target (the bake's sun maps, an environment map, a measurement) are drawn once and kept, so
 * they are left as three makes them: a skipped object there would stay missing.
 *
 * Everything already warmed (warmCompile, under the loading plate) is unaffected: its builds and pipelines exist.
 */
const BUILD_MS_PER_FRAME = 4;

/**
 * CAN A NEW PIPELINE BE MADE WITHOUT HOLDING THE FRAME? On WebGPU, always (`createRenderPipelineAsync`). On WebGL 2
 * a program is linked by the driver, and three then reads its link status at once, which makes the main thread wait
 * for the whole link: on a phone that is tens of milliseconds a shader, and a prop, a lead item or a crew member
 * first coming into view mid-walk froze the screen for it. With `KHR_parallel_shader_compile` (Chrome and Safari on
 * phones) three can instead poll for the link to finish, as `compileAsync` already does, so on a touch device the
 * object simply appears a frame or two later. Desktop WebGL 2 keeps three's own blocking link.
 */
export function linksOffFrame(backend, touch = isTouchPrimary()) {
  if (!backend) return false;
  if (backend.isWebGPUBackend) return true;
  return Boolean(touch && backend.parallel);
}
/**
 * A PROGRAM IS NOT DELETED WHILE IT IS LINKING. On WebGL 2 three asks once a frame whether a link has finished. When what a program was for
 * changes or goes meanwhile (a photograph lands in its material), three deletes the program and goes on asking: a deleted program never
 * answers, so the promise never settles, the loading plate waits for it and one of the few links allowed at once is lost for good. Here such a
 * program is kept until its link is in, is not set up, and is deleted then.
 */
export function keepLinkingPrograms(backend) {
  if (!backend || backend.isWebGPUBackend || !backend.parallel || !backend.destroyPipeline || backend._keepsLinking) return;
  backend._keepsLinking = true;
  const linking = new Set(), gone = new Set(), destroy = backend.destroyPipeline.bind(backend);
  for (const [make, complete, pipelineOf] of [['createRenderPipeline', '_completeCompile', ro => ro.pipeline], ['createComputePipeline', '_completeComputeCompile', p => p]]) {
    const create = backend[make]?.bind(backend), finish = backend[complete]?.bind(backend);
    if (!create || !finish) continue;
    backend[complete] = (...a) => (gone.has(make === 'createRenderPipeline' ? a[1] : a[0]) ? undefined : finish(...a));
    backend[make] = (...a) => {
      const promises = a[a.length - 1], from = Array.isArray(promises) ? promises.length : 0, pipeline = pipelineOf(a[0]);
      const r = create(...a);
      if (!Array.isArray(promises) || promises.length === from) return r;
      linking.add(pipeline);
      Promise.all(promises.slice(from)).finally(() => { linking.delete(pipeline); if (gone.delete(pipeline)) destroy(pipeline); });
      return r;
    };
  }
  backend.destroyPipeline = pipeline => { if (linking.has(pipeline)) gone.add(pipeline); else destroy(pipeline); };
}

/**
 * THE SAME SHADER, WRITTEN THE SAME WAY EVERY TIME.
 *
 * A browser keeps the shaders it has compiled, from one visit to the next, and finds one again by its exact text. three writes the uniforms that all
 * materials share (the camera, the lamps, the air) in the order of their nodes' numbers, and a node's number is how many nodes were made before it: by
 * whichever world was visited first, whichever file loaded first, whatever changed in the last release. The lines were the same and their order was
 * not, so a world flown to by another road, and every world after every release, was compiled from nothing: ten seconds instead of two or three.
 *
 * Here they stand in the order the first shader with that set of them names them, which its own code decides. Later shaders with the same set take the
 * same order, so they go on sharing one buffer as three means them to. three's own function otherwise, line by line.
 */
export function installSteadyUniforms(renderer) {
  const b = renderer?._bindings;
  if (!b?.getSharedBindGroup || !b._sharedBindGroups || b.steady) return;
  const orders = new Map();
  b.getSharedBindGroup = function (bindGroup, renderContext = null) {
    if (renderContext === null) renderContext = this.backend.renderer._currentRenderContext || this.backend.renderer;
    let key = '';
    for (const binding of bindGroup.bindings) {
      if (!binding.isNodeUniformsGroup) { key += `${binding.nodeUniform.id},`; continue; }
      const idOf = u => u.nodeUniform.node.id, set = binding.uniforms.map(idOf).sort((p, q) => p - q).join();
      const order = orders.get(set);
      if (!order) orders.set(set, new Map(binding.uniforms.map((u, i) => [idOf(u), i])));
      else binding.uniforms.sort((p, q) => order.get(idOf(p)) - order.get(idOf(q)));
      key += `${set};`;
    }
    let groups = this._sharedBindGroups.get(renderContext);
    if (!groups) this._sharedBindGroups.set(renderContext, groups = new Map());
    let shared = groups.get(key);
    if (!shared) {
      shared = this.has(bindGroup) ? bindGroup.clone() : bindGroup;
      groups.set(key, shared);
      Object.assign(this.get(shared), { renderContext, cacheKey: key });
    }
    return shared;
  };
  b.steady = true;
}

const MAX_PIPELINES_IN_FLIGHT = 4;
const _now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function installSmoothDraws(renderer, { touch = isTouchPrimary() } = {}) {
  const nodes = renderer?._nodes, pipelines = renderer?._pipelines, objects = renderer?._objects, backend = renderer?.backend;
  if (!nodes || !pipelines || !objects || !backend || renderer.userData.smooth) return renderer?.userData?.smooth || null;
  keepLinkingPrograms(backend);
  installNearFirst(renderer);
  installSendOnChange(renderer);
  installSteadyUniforms(renderer);
  installCut(renderer);
  installCalmShadow();
  if (backend.isWebGPUBackend && sampledTextures > 16) installOneShadow();
  const st = { inFrame: false, buildMs: 0, inFlight: 0, deferred: 0, lastDeferred: 0 };
  renderer.userData.smooth = st;

  // Every build is timed (a cache hit costs nothing measurable).
  const build = nodes.getForRender.bind(nodes);
  nodes.getForRender = (renderObject, yieldFn = null) => {
    if (!st.inFrame || yieldFn !== null) return build(renderObject, yieldFn);
    const t0 = _now();
    try { return build(renderObject, yieldFn); } finally {
      const ms = _now() - t0;
      st.buildMs += ms;
      if (ms > 4) noteHitchCause(`shader build ${Math.round(ms)} ms`);
    }
  };

  // three names the target of every light's live shadow map 'ShadowMap' (ShadowNode.setupRenderTarget)
  // and point-light shadow maps 'PointShadowMap'.
  const liveShadow = () => {
    const name = renderer.getRenderTarget()?.texture?.name;
    return name === 'ShadowMap' || name === 'PointShadowMap';
  };
  const held = () => toDisplay(renderer) || liveShadow() || pacedTargets.has(renderer.getRenderTarget() || renderer);
  const smooth = () => st.inFrame && renderer._compilationPromises === null && held();
  // Objects drawn at least once to this display target (screen vs post pass): never held back again for that target.
  // Keyed per render target so an object drawn plainly during voyage.render() is not treated as already compiled
  // for the post pass on disembark (which uses different pipelines).
  const shownScreen = new WeakSet();
  const shownByTarget = new WeakMap();
  const shownSet = () => {
    const rt = renderer.getRenderTarget();
    if (rt === null) return shownScreen;
    let set = shownByTarget.get(rt);
    if (!set) { set = new WeakSet(); shownByTarget.set(rt, set); }
    return set;
  };
  let drawingShown = false;
  const putOff = (object, material) => { st.deferred++; if (liveShadow()) shadowMissed(); st.onHeld?.(object, material); };
  const draw = backend.draw.bind(backend);
  backend.draw = (renderObject, info) => {
    if (held()) shownSet().add(renderObject.object);
    return draw(renderObject, info);
  };

  if (linksOffFrame(backend, touch)) {
    const create = backend.createRenderPipeline.bind(backend);
    // A pipeline made off the frame can fail (three now and then binds one against a stale layout), and three never tries again: what it was
    // for would stay unseen for good. So it is dropped from the cache, and every material that was given it is built afresh (`isReady`
    // finds them, since materials with the same shader share one), three times at most.
    const again = new WeakMap(), remaking = new Set(), isReady = pipelines.isReady?.bind(pipelines);
    if (isReady) pipelines.isReady = (renderObject) => {
      if (st.broken && renderObject.pipeline && backend.get(renderObject.pipeline).error) {
        const m = renderObject.material, n = again.get(m) || 0;
        if (n < 3 && !remaking.has(m)) {
          again.set(m, n + 1); remaking.add(m); st.remade = (st.remade || 0) + 1;
          console.warn(`shader for "${m.name || m.type}" failed to build; building it again (${n + 1})`);
          // After this frame: nothing is thrown away while it is being drawn.
          Promise.resolve().then(() => { remaking.delete(m); m.dispatchEvent({ type: 'dispose' }); });
        }
        return false;
      }
      return isReady(renderObject);
    };
    const remake = (pipeline) => {
      if (!isReady || !backend.get(pipeline)?.error) return;
      st.broken = true;
      if (pipelines.caches?.get(pipeline.cacheKey) === pipeline) pipelines.caches.delete(pipeline.cacheKey);
    };
    backend.createRenderPipeline = (renderObject, promises) => {
      if (promises !== null) {
        const from = promises.length, { pipeline } = renderObject;
        create(renderObject, promises);
        if (pipeline && promises.length > from) Promise.all(promises.slice(from)).then(() => remake(pipeline));
        return undefined;
      }
      if (drawingShown || !smooth()) {
        if (st.inFrame) noteHitchCause(`pipeline built blocking (${liveShadow() ? 'shadow' : toDisplay(renderer) ? 'screen' : 'offscreen'})`);
        return create(renderObject, promises);
      }
      const list = [];
      const { pipeline } = renderObject;
      create(renderObject, list);
      if (!list.length) return undefined;
      st.inFlight++;
      Promise.all(list).finally(() => { st.inFlight--; if (pipeline) remake(pipeline); });
      return undefined;
    };
  }

  const hasCachedPipeline = (ro) => {
    if (!pipelines.programs || !pipelines.caches || !pipelines._getRenderCacheKey) return false;
    const nbs = ro.getNodeBuilderState();
    const sv = nbs && pipelines.programs.vertex.get(nbs.vertexShader);
    const sf = nbs && pipelines.programs.fragment.get(nbs.fragmentShader);
    return Boolean(sv && sf && pipelines.caches.has(pipelines._getRenderCacheKey(ro, sv, sf)));
  };

  const bindings = renderer._bindings;
  if (bindings && typeof bindings.deleteForRender === 'function' && !bindings._guardedSmoothDispose) {
    const origDelete = bindings.deleteForRender.bind(bindings);
    bindings.deleteForRender = (renderObject) => {
      if (!bindings.has(renderObject) || bindings.get(renderObject).initialized !== true) {
        bindings.delete(renderObject);
        return;
      }
      return origDelete(renderObject);
    };
    bindings._guardedSmoothDispose = true;
  }

  const direct = renderer._renderObjectDirect;
  renderer._renderObjectDirect = function (object, material, scene, camera, lightsNode, group, clippingContext, passId) {
    // Save and restore drawingShown across nested renders: PostEffects' output quad (already in shownScreen)
    // renders the whole scenePass inside its _nodes.updateBefore, and any shown mesh can trigger ShadowNode's
    // live shadow pass inside its _nodes.updateBefore. Without scoping drawingShown per call, every unshown
    // mesh and shadow caster inside those nested passes inherited drawingShown = true and built blocking.
    const prevShown = drawingShown;
    if (held() && shownSet().has(object)) {
      drawingShown = true;
      try { return direct.call(this, object, material, scene, camera, lightsNode, group, clippingContext, passId); } finally { drawingShown = prevShown; }
    }
    drawingShown = false;
    try {
      if ((st.buildMs >= BUILD_MS_PER_FRAME || st.inFlight >= MAX_PIPELINES_IN_FLIGHT) && smooth()) {
        const ro = objects.get(object, material, scene, camera, lightsNode, this._currentRenderContext, clippingContext, passId);
        if (pipelines.get(ro).pipeline === undefined) {
          const built = ro._nodeBuilderState !== null || nodes.nodeBuilderCache.has(ro.initialCacheKey);
          if (!built) {
            if (st.buildMs >= BUILD_MS_PER_FRAME || st.inFlight >= MAX_PIPELINES_IN_FLIGHT) { putOff(object, material); return; }
          } else if (st.inFlight >= MAX_PIPELINES_IN_FLIGHT && !hasCachedPipeline(ro)) {
            putOff(object, material);
            return;
          }
        }
      }
      return direct.call(this, object, material, scene, camera, lightsNode, group, clippingContext, passId);
    } finally {
      drawingShown = prevShown;
    }
  };
  renderer._handleObjectFunction = renderer._renderObjectDirect;
  return st;
}

/** Did the last frame draw everything it was asked to (nothing waiting for a shader build or a pipeline)? */
export function drawsSettled(renderer) {
  const st = renderer?.userData?.smooth;
  return !st || (st.lastDeferred === 0 && st.inFlight === 0);
}

/** Which backend a ready renderer runs on: 'webgpu' or 'webgl2'. */
export function backendOf(renderer) {
  return renderer?.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2';
}

/**
 * True when the renderer is on the desktop WebGPU tier (native WebGPU backend,
 * non-touch). Machines routed to WebGL 2 (Chromebooks, low-RAM/weak-iGPU
 * laptops, software adapters, phones) return false and stay on pooled lights
 * and standard particles; desktop WebGL 2 machines still keep dynamic shadows.
 */
export function isWebGPUTier(renderer) {
  return backendOf(renderer) === 'webgpu' && !isTouchPrimary();
}

/**
 * Can this browser run the renderer at all, on either backend? WebGPU needs an
 * adapter; failing that, WebGL 2 is what `WebGPURenderer` falls back to (it has
 * no WebGL 1 path, so a WebGL-1-only browser is not 3D-capable any more).
 */
export function canRender3D() {
  try {
    if (typeof navigator !== 'undefined' && navigator.gpu) return true;
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2'));
  } catch (e) {
    return false;
  }
}

const isDrawn = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;

/**
 * BUILD A WORLD'S SHADERS BEFORE IT IS SEEN, A SLICE AT A TIME.
 *
 * `renderer.compileAsync` (r174) builds only what the camera can see from where it stands (it frustum-culls like a
 * draw), so a world warmed from the ship's camera built almost nothing and compiled itself frame by frame as the
 * player turned round on it. It also builds every node graph on the main thread in one go. And given anything but
 * the scene itself, it builds against an empty scene (no fog, no environment), so the build did not match the draw
 * and was made again on the first frame.
 *
 * This builds every visible object under `root` (default: the whole scene) as part of `scene`, whatever the camera
 * sees, `slice` objects at a time, so the main thread is never held for long. Objects hidden on purpose stay unbuilt,
 * as before, unless `{ hidden: true }` (a phone, where one shader build in the frame is a visible stall: stage.js
 * warmWorld). Resolves when every build and pipeline is ready.
 *
 * WHICH BUILD. With the post effects on, a scene is drawn into their pass, on foot and from the ship alike (gpu/post.js `through`), and its shaders are
 * built for the pass; without them, for the screen.
 *
 * `{ background: true }` is for what may be wanted later: a few objects at a time with a rest between, and anything else asked for goes first.
 *
 * `{ fresh: true }` leaves out what has been built for the same picture before and has not changed since.
 *
 * `{ borrow: true }`: `root` stands in another scene, and is lent to this one for the moment each build needs.
 *
 * `{ into: mirror }` builds for a mirror's picture (gpu/mirror.js), which is a second build.
 *
 * ONE SLICE AT A TIME, ONE WARM-UP AT A TIME. Each `compileAsync` keeps up to 16 GPU pipelines compiling at once.
 * Started side by side (every slice of a world at once, plus the ship's shell and each crew body), a world had 18
 * compiles and 40 pipelines in flight together: the browser's GPU process took every core and the whole computer
 * stalled while a world loaded. Now each slice waits for the one before it, and warm-ups queue behind each other on
 * their renderer, so no more than one slice's pipelines (at most 16, usually far fewer) compile at a time.
 */
const _warmSize = new THREE.Vector2();
const warmQueues = new WeakMap();

function getWarmQueue(renderer) {
  let q = warmQueues.get(renderer);
  if (!q) {
    q = { running: false, items: [], background: false };
    warmQueues.set(renderer, q);
  }
  return q;
}

function pumpWarmQueue(q) {
  if (q.running) return;
  const next = q.items.shift();
  if (!next) return;
  q.running = true;
  q.background = Boolean(next.opts.background);
  warmCompileNow(next.renderer, next.scene, next.camera, next.root, next.opts)
    .catch(() => {})
    .finally(() => {
      q.running = false;
      next.resolve();
      pumpWarmQueue(q);
    });
}

export function warmCompile(renderer, scene, camera, root = scene, opts = {}) {
  if (!renderer?.compileAsync || !scene) return Promise.resolve();
  const q = getWarmQueue(renderer);
  return new Promise((resolve) => {
    const item = { renderer, scene, camera, root, opts, resolve };
    // What the player is waiting for goes ahead of the rest, in the order it was asked for.
    if (opts.priority) q.items.splice(q.items.filter(i => i.opts.priority).length, 0, item);
    else q.items.push(item);
    pumpWarmQueue(q);
  });
}

/** Are shaders being built that something is waiting for (not a warm-up in the background)? */
export function buildingShaders(renderer) {
  const q = renderer && warmQueues.get(renderer);
  return Boolean(q?.running && (!q.background || q.items.length));
}

/**
 * A world still building its last corners in the background is hundreds of objects long, and a bench asked for
 * meanwhile used to wait behind all of them. Between two slices the long one stands aside for it.
 */
async function letPriorityPass(renderer, anyone = false) {
  const q = getWarmQueue(renderer), { items } = q;
  while (items.length && (anyone || items[0].opts.priority)) {
    const it = items.shift();
    q.background = Boolean(it.opts.background);
    await warmCompileNow(it.renderer, it.scene, it.camera, it.root, it.opts).catch(() => {});
    it.resolve();
  }
  q.background = anyone;
}

/**
 * Every slice walks the whole scene and then waits for its last pipeline, so a world in slices of 16 spent most of its time waiting: a hundred
 * milliseconds a slice, sixty slices. three itself hands the page back every few milliseconds inside a slice and never has more than 16
 * pipelines compiling, so a slice is only as short as something urgent can wait (`letPriorityPass`).
 */
const SLICE = 192;
/** Between two slices of a warm-up in the background, so the walk it runs behind stays smooth. */
const BACKGROUND_REST_MS = 120;

/**
 * What was built for a picture (the pass, the screen, a mirror) and has not changed since: a world is swept twice, the second time for what came
 * in the meantime, and going through the nine hundred things that were there already took three three-quarters of a second.
 */
const builtFor = new WeakMap(); // renderer -> picture -> object -> what it wore when it was built
function wears(o, light) {
  let s = `${light}|${o.geometry?.uuid}|${o.receiveShadow ? 1 : 0}${o.castShadow ? 1 : 0}`;
  for (const m of [].concat(o.material)) s += m ? `|${m.uuid}:${m.version}` : '|';
  return s;
}
/** What the whole scene's shaders depend on: its lamps, its sky, its air. */
function lightOf(scene) {
  let s = `${scene.environment?.uuid}:${scene.environment?.version}:${scene.fogNode?.uuid || Boolean(scene.fog)}:${scene.environmentNode?.uuid}`;
  scene.traverseVisible(o => { if (o.isLight) s += `:${o.id}${o.castShadow ? 's' : ''}`; });
  return s;
}

async function warmCompileNow(renderer, scene, camera, root, { background = false, slice = background ? 4 : SLICE, hidden = false, priority = false, into = null, fresh = false, borrow = false } = {}) {
  if (!renderer?.compileAsync || !scene) return;
  // Before the backend is up compileAsync awaits it first, and the scene would be put back before it was read.
  if (renderer._initialized === false) await renderer.init();
  // Put a root that is not in a scene in this one while it is built (a crew body still loading, a ship shell).
  let host = root;
  while (host.parent) host = host.parent;
  let owner = null; // where it stands at the moment, which may have been taken down since
  const borrowed = host !== scene && (borrow || !root.parent) ? root : null;
  const lend = () => { owner = borrowed.parent; scene.add(borrowed); };
  const giveBack = () => { if (owner) owner.add(borrowed); else scene.remove(borrowed); };
  if (host !== scene && !borrowed) return renderer.compileAsync(root, camera, scene).catch(() => {});
  // The world's own air and roof shade go into a material's shader. A world gives them to what came late (a bench, a body) every tenth frame, which
  // threw away the shader built here a moment before and left the thing missing while it was built again: they go on first.
  if (!borrowed) scene.userData.dressLate?.(root);

  // What to build: drawn objects under root whose own chain up to root is visible.
  const targets = [];
  const left = new Set(into?.hide().concat(scene.userData.offMirror?.table) || []); // what a mirror never shows (gpu/mirror.js)
  const walk = (o) => {
    if (left.has(o)) return;
    if (!o.visible && o !== root && !hidden) return;
    if (isDrawn(o)) targets.push(o);
    for (const c of o.children) walk(c);
  };
  if (borrowed) lend();
  const rootWasVisible = root.visible;
  root.visible = true;
  walk(root);
  if (borrowed) giveBack();
  root.visible = rootWasVisible;

  // What the ring cuts gets its cut before its shader (ring.js).
  dressRinged(targets);

  // With the post effects on, the scene is drawn into their pass (several targets, the occlusion context), whose
  // builds differ from the screen's: build those (gpu/post.js enterScenePass).
  renderer.getDrawingBufferSize?.(_warmSize);
  const usePost = !into && Boolean(renderer.userData?.enterPostPass);
  const picture = into?.target || (usePost ? 'pass' : 'screen'), light = lightOf(scene);
  let built = builtFor.get(renderer); if (!built) builtFor.set(renderer, built = new Map());
  if (!built.has(picture)) built.set(picture, new WeakMap());
  const was = built.get(picture);
  if (fresh) for (let i = targets.length - 1; i >= 0; i--) if (was.get(targets[i]) === wears(targets[i], light)) targets.splice(i, 1);
  // Read by tools/perf-load.mjs: what the wait for a world is spent on (`ms` is null while it is still being built).
  const t0 = _now(), log = ((renderer.userData ||= {}).warmLog ||= []);
  const entry = { of: scene.name || root.name || 'scene', part: root === scene ? 'all' : root.name || 'part', build: into ? 'mirror' : usePost ? 'pass' : 'screen', objects: targets.length, done: 0, at: Math.round(t0), ms: null };
  log.push(entry);
  if (log.length > 60) log.shift();

  for (let i = 0; i < targets.length; i += slice) {
    if (scene.userData.takenDown) return;
    let batch = targets.slice(i, i + slice);
    // A long background build may have been overtaken by one that was waited for.
    if (fresh) { batch = batch.filter(o => was.get(o) !== wears(o, light)); if (!batch.length) continue; }
    // (What was put away since the list was made is not built now, and is not to be taken for built.)
    if (!hidden) { batch = batch.filter(o => { for (let a = o; a && a !== root; a = a.parent) if (!a.visible) return false; return true; }); if (!batch.length) continue; }
    for (const o of batch) was.set(o, wears(o, light));
    const keep = new Set();
    for (const o of batch) for (let a = o; a; a = a.parent) keep.add(a);
    if (borrowed) lend();
    const hiddenNow = [];
    const culled = [];
    const shownNow = [];
    root.visible = true;
    scene.traverse((o) => {
      if (keep.has(o) || !isDrawn(o) || !o.visible) return;
      o.visible = false;
      hiddenNow.push(o);
    });
    // `hidden`: what is hidden now (a lead's item, a symptom, a part that shows later) is built as well, shown just
    // for the projection, so it does not build in the frame it first appears.
    if (hidden) for (const o of keep) if (!o.visible) { o.visible = true; shownNow.push(o); }
    // A thing drawn from a list (trees, grass) may have nobody on its list yet: built as if it had one.
    const empty = batch.filter(o => o.isInstancedMesh && o.count === 0);
    for (const o of empty) o.count = 1;
    for (const o of batch) if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); }
    // compileAsync projects and builds synchronously before its first await, so the scene is put back at once.
    const leavePass = (into ? into.enter(renderer) : usePost ? renderer.userData.enterPostPass(scene, _warmSize) : null) || (() => {});
    let done;
    try {
      renderer.userData.compileOpening = true;
      done = renderer.compileAsync(scene, camera).catch(() => {});
    } finally {
      renderer.userData.compileOpening = false;
      // Item 0 suspends inside getForRenderAsync while _precompilationState is still open; update its saved
      // restore target after leavePass() so _finishPreCompile restores the screen instead of the pass.
      const open = renderer._precompilationState;
      leavePass();
      if (open?._prev) {
        open._prev = {
          contextNode: renderer.contextNode,
          mrt: renderer.getMRT(),
          rt: renderer.getRenderTarget(),
          face: renderer.getActiveCubeFace?.() ?? 0,
          mip: renderer.getActiveMipmapLevel?.() ?? 0
        };
      }
      for (const o of hiddenNow) o.visible = true;
      for (const o of shownNow) o.visible = false;
      for (const o of culled) o.frustumCulled = true;
      for (const o of empty) o.count = 0;
      root.visible = rootWasVisible;
      if (borrowed) giveBack();
    }
    await done;
    entry.done += batch.length;
    stillAtIt();
    if (!priority) await letPriorityPass(renderer, background);
    if (i + slice < targets.length) await new Promise(r => setTimeout(r, background ? BACKGROUND_REST_MS : 0));
  }
  entry.ms = Math.round(_now() - t0);
}

/**
 * SEND A WORLD'S TEXTURES TO THE GPU A FEW AT A TIME.
 *
 * A texture is uploaded (and its mipmaps made, by GPU draws) the first time it is drawn. warmWorld used to send a
 * whole world's up in one go, a hundred or more maps of up to 2048x2048 in a single task: the GPU queue filled at
 * once and the screen (the whole machine's, on a Mac) stopped for it while the ship was in flight. Now they go up
 * about four million texels a frame (one 2048 map, or a dozen small ones), in the frames the voyage spends in space.
 * Render targets, depth, video and textures with no image yet are left to be sent when they are drawn.
 */
const UPLOAD_TEXELS_PER_FRAME = 2.1e6;
/** Behind the loading plate, where no frame of the scene is waiting: this many times as much. */
const UPLOAD_UNSEEN = 3;
const uploadQueues = new WeakMap();

function pumpUploadQueue(renderer, q) {
  if (q.scheduled) return;
  const next = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
  if (!next) {
    q.items.length = 0;
    for (const r of q.waiters.splice(0)) r();
    return;
  }
  q.scheduled = true;
  const step = () => {
    let budget = UPLOAD_TEXELS_PER_FRAME * (renderer.userData?.unseen?.() ? UPLOAD_UNSEEN : 1);
    while (q.items.length && budget > 0) {
      const t = q.items.shift();
      const w = t.image?.width || 1, h = t.image?.height || 1;
      budget -= w * h * (t.generateMipmaps === false ? 1 : 1.34);
      try { renderer.initTexture(t); } catch (e) { /* drawn later instead */ }
    }
    if (q.items.length) {
      next(step);
    } else {
      q.scheduled = false;
      for (const r of q.waiters.splice(0)) r();
    }
  };
  next(step);
}

/** Queue textures to be uploaded to `renderer` under the shared per-frame texel budget. */
export function queueTextureUploads(renderer, textures) {
  if (!renderer?.initTexture || !textures?.length) return Promise.resolve();
  let q = uploadQueues.get(renderer);
  if (!q) {
    q = { items: [], scheduled: false, waiters: [] };
    uploadQueues.set(renderer, q);
  }
  const seen = new Set(q.items);
  for (const t of textures) {
    if (!t || !t.isTexture || seen.has(t)) continue;
    if (t.isRenderTargetTexture || t.isDepthTexture || t.isFramebufferTexture || t.isVideoTexture) continue;
    if (!(t.image?.width > 0 || t.image?.data)) continue;
    seen.add(t);
    q.items.push(t);
  }
  if (!q.items.length && !q.scheduled) return Promise.resolve();
  return new Promise((resolve) => {
    q.waiters.push(resolve);
    pumpUploadQueue(renderer, q);
  });
}

export function uploadTextures(renderer, root) {
  if (!renderer?.initTexture || !root) return Promise.resolve();
  const seen = new Set();
  const add = t => { if (t && t.isTexture) seen.add(t); };
  root.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      for (const k in m) add(m[k]);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) add(u?.value);
    }
  });
  return queueTextureUploads(renderer, [...seen]);
}
