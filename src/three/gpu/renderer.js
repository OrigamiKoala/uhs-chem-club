/**
 * gpu/renderer.js — the one way this app makes a renderer.
 *
 * Every 3D view (the stage and each explainer viewer) draws through three.js's
 * `WebGPURenderer`. Where the browser has no WebGPU it runs on WebGL 2 by
 * itself, so an older Chromebook draws the same picture on the older API.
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
import { WebGPURenderer, NodeMaterial } from 'three/webgpu';
import { Fn, vec4, toneMapping, toneMappingExposure, output } from 'three/tsl';

/**
 * Render targets drawn as the screen is (tone mapped and sRGB-encoded by each material): the scene pass of the
 * post effects (gpu/post.js), whose picture is copied to the screen unchanged. Every other target stays linear.
 */
const displayTargets = new WeakSet();
export function markDisplayTarget(rt) { displayTargets.add(rt); }
/** Is the renderer drawing what the screen will show (the screen itself, or a display target)? */
function toDisplay(r) {
  const rt = r.getRenderTarget();
  return rt === null || displayTargets.has(rt);
}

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

/**
 * Make a renderer and wait for it to be ready. `toneMapping` is what the
 * materials apply (ACES for the stage, none for the explainers, which were
 * plain `WebGLRenderer`s). Resolves to the renderer, or rejects when neither
 * WebGPU nor WebGL 2 can start.
 */
export async function createRenderer(opts = {}) {
  const renderer = createRendererNow(opts);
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
  toneMapping: mapping = THREE.NoToneMapping
} = {}) {
  installMaterialOutput();
  const renderer = new WebGPURenderer({ canvas, antialias, alpha, powerPreference });
  renderer.userData = { inlineOutput: { toneMapping: mapping } };
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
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

/** Which backend a ready renderer runs on: 'webgpu' or 'webgl2'. */
export function backendOf(renderer) {
  return renderer?.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2';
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
 * sees, `slice` objects at a time with a frame between, so the main thread is never held for long. Objects hidden
 * on purpose stay unbuilt, as before. Resolves when every build and pipeline is ready.
 */
const _warmSize = new THREE.Vector2();

export async function warmCompile(renderer, scene, camera, root = scene, { slice = 24 } = {}) {
  if (!renderer?.compileAsync || !scene) return;
  // Before the backend is up compileAsync awaits it first, and the scene would be put back before it was read.
  if (renderer._initialized === false) await renderer.init();
  // Put a root that is not in a scene in this one while it is built (a crew body still loading, a ship shell).
  let host = root;
  while (host.parent) host = host.parent;
  const borrowed = host !== scene && !root.parent ? root : null;
  if (host !== scene && !borrowed) return renderer.compileAsync(root, camera, scene).catch(() => {});

  // What to build: drawn objects under root whose own chain up to root is visible.
  const targets = [];
  const walk = (o) => {
    if (!o.visible && o !== root) return;
    if (isDrawn(o)) targets.push(o);
    for (const c of o.children) walk(c);
  };
  if (borrowed) scene.add(borrowed);
  const rootWasVisible = root.visible;
  root.visible = true;
  walk(root);
  if (borrowed) scene.remove(borrowed);
  root.visible = rootWasVisible;

  // With the post effects on, the scene is drawn into their pass (several targets), whose builds differ from the
  // screen's: build those, set up as PassNode.compileAsync does.
  const pass = renderer.userData?.postPass?.(scene, camera) ?? null;
  const enterPass = () => {
    if (!pass) return () => {};
    const rt = renderer.getRenderTarget(), m = renderer.getMRT();
    pass.renderTarget.samples = pass.options.samples === undefined ? renderer.samples : pass.options.samples;
    pass.renderTarget.texture.type = renderer.getOutputBufferType();
    renderer.getDrawingBufferSize(_warmSize);
    pass.setSize(_warmSize.width, _warmSize.height);
    renderer.setRenderTarget(pass.renderTarget);
    renderer.setMRT(pass.getMRT());
    return () => { renderer.setRenderTarget(rt); renderer.setMRT(m); };
  };

  const pending = [];
  for (let i = 0; i < targets.length; i += slice) {
    const batch = targets.slice(i, i + slice);
    const keep = new Set();
    for (const o of batch) for (let a = o; a; a = a.parent) keep.add(a);
    if (borrowed) scene.add(borrowed);
    const hidden = [];
    const culled = [];
    root.visible = true;
    scene.traverse((o) => {
      if (keep.has(o) || !isDrawn(o) || !o.visible) return;
      o.visible = false;
      hidden.push(o);
    });
    for (const o of batch) if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); }
    // compileAsync projects and builds synchronously before its first await, so the scene is put back at once.
    const leavePass = enterPass();
    try {
      pending.push(renderer.compileAsync(scene, camera).catch(() => {}));
    } finally {
      leavePass();
      for (const o of hidden) o.visible = true;
      for (const o of culled) o.frustumCulled = true;
      root.visible = rootWasVisible;
      if (borrowed) scene.remove(borrowed);
    }
    if (i + slice < targets.length) await new Promise(r => setTimeout(r, 0));
  }
  await Promise.all(pending);
}
