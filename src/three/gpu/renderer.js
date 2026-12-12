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
import { Fn, vec4, toneMapping, toneMappingExposure } from 'three/tsl';

let outputPatched = false;

function patchMaterialOutput() {
  if (outputPatched) return;
  outputPatched = true;
  // WebGLRenderer's programs ended: tone mapping, colour space, THEN fog (three's fog_fragment comes after
  // colorspace_fragment, so fog was mixed in display space). The order is kept, so fog reads as it did.
  NodeMaterial.prototype.setupOutput = function (builder, outputNode) {
    let out = toOutput(builder, outputNode, this);
    if (this.fog === true) out = this.setupFog(builder, out);
    return out;
  };
}

function toOutput(builder, c, material = null) {
  const r = builder.renderer;
  const inline = r?.userData?.inlineOutput;
  if (!inline || r.getRenderTarget() !== null || material?.userData?.rawOutput) return c;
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
export async function createRenderer({
  canvas,
  antialias = true,
  alpha = false,
  powerPreference = 'high-performance',
  toneMapping: mapping = THREE.NoToneMapping
} = {}) {
  patchMaterialOutput();
  const renderer = new WebGPURenderer({ canvas, antialias, alpha, powerPreference });
  renderer.userData = { inlineOutput: { toneMapping: mapping } };
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  await renderer.init();

  // A colour background and the clear colour are written to the screen as they
  // are, so they are sRGB-encoded first, as WebGLRenderer did.
  const render = renderer.render.bind(renderer);
  renderer.render = (scene, camera) => {
    const bg = scene?.background;
    if (bg && bg.isColor && renderer.getRenderTarget() === null) {
      _bg.copy(bg).convertLinearToSRGB();
      scene.background = _bg;
      try { return render(scene, camera); } finally { scene.background = bg; }
    }
    return render(scene, camera);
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
