/**
 * gpu/post.js — temporal anti-aliasing (TRAA) and ground-truth ambient occlusion (GTAO) at 3D On, desktop only.
 *
 * WHAT IT ADDS
 * - GTAO darkens creases, corners and the ground right under props: places the sky's light reaches less.
 *   The bake (bake/) already shades large surfaces; this is the small-scale contact the bake's texels are too
 *   coarse to hold, and it moves with crew and doors.
 * - TRAA moves the camera by less than a pixel each frame and blends the frames, so edges, thin rails and shiny
 *   speckles stop crawling as the player walks. It replaces MSAA for the scene (the pass is drawn with no MSAA).
 *
 * OCCLUSION DIMS ONLY THE SKY'S LIGHT, NOT THE SUN'S.
 * A crease in full sun is lit by the sun as fully as the face beside it; only the light from the sky and from
 * nearby surfaces (the ambient, or "indirect", light) is blocked by the walls of the crease. Multiplying the
 * finished picture by the occlusion (as this did until 2026-12-12) darkened sunlit creases and the ground in full
 * sun under every rail, which is the grimy "game" look. Now each material takes the occlusion into its indirect
 * light only (three's `getAO` context on the scene pass, `builtinAOContext`), as a renderer with a depth pre-pass
 * does, but without drawing the scene twice: the occlusion each material reads is the one GTAO worked out from
 * the frame before, read where this fragment was on that frame (its motion vector), so a turn or a walk does not
 * drag it. The first frame after a cut reads none (`aoOn`).
 *
 * HOW IT KEEPS THE PICTURE AS IT WAS
 * Each material tone maps and encodes its own colour (gpu/renderer.js), and materials marked `toneMapped: false`
 * (lamps, screens) skip the tone map. The scene pass is drawn into a "display target" (markDisplayTarget) that gets
 * exactly what the screen got, so the pass holds the finished picture, and the last full-screen draw copies it out
 * untouched (rawOutput).
 *
 * ONE CHAIN, WHATEVER SCENE AND CAMERA DRAW THROUGH IT. The chain is built on a camera of its own that copies the
 * drawing camera every frame, and its scene pass is pointed at the scene being drawn (`PostEffects.getChain`). A
 * chain made per scene, and thrown away for another camera, held a set of full-screen targets per world visited
 * and made the world's materials build again for each new set.
 *
 * One scene pass, one draw of the scene, writes colour, the view-space normal (8 bits a channel) and the motion of
 * each pixel (velocity, which TRAA uses to follow moving things). GTAO runs at half resolution, its noise turned each frame for TRAA to
 * average out.
 */

import * as THREE from 'three';
import { RenderPipeline, BlendMode, NodeMaterial, QuadMesh } from 'three/webgpu';
import {
  pass, mrt, output, normalView, velocity, packNormalToRGB, unpackRGBToNormal, sample, float, vec2, vec4, mix, texture, Fn, // mapped normal
  uniform, screenUV, builtinAOContext, rtt, textureSize
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { depthAwareBlur } from 'three/addons/tsl/display/depthAwareBlur.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { markDisplayTarget } from './renderer.js';
import { isTouchPrimary } from '../tier.js';

/** How far (metres) GTAO looks for something blocking the sky around a point. */
const AO_RADIUS = 0.45;
/** GTAO samples a pixel each frame (three's default is 16; 6 gives 3 directions × 2 steps, denoised by the 5-tap bilateral blur). */
const AO_SAMPLES = 6;
/** Once the camera has settled, refresh half-res GTAO + its blur passes every Nth frame instead of every frame. */
export const STILL_AO_EVERY = 4;
/** More camera movement in one frame than this is a cut, not a walk or a turn: TRAA's history is dropped. */
const MAX_STEP_M = 1.5;
/** How long the occlusion takes to come up when the post effects take over from a plain picture. */
const AO_IN_MS = 1800;
const MAX_TURN_RAD = 0.6;
/**
 * Less camera movement in one frame than this is standing still: 0.1 mm, and 10 µrad (about a hundredth of a pixel).
 * For a few hours on 2026-12-16 these were raised so the walk camera's "breathing" sway (1.5 px up and down) counted
 * as still. That locked the jitter off and rested GTAO while the picture was still sliding, and edges crawled. The
 * sway is gone (fps-controls.js), so still means the camera did not move.
 */
const STILL_STEP_M = 1e-4;
const STILL_TURN_RAD = 1e-5;
/**
 * 8-sample Halton(2, 3) sub-pixel jitter, scaled to +-0.25 px and halted once the camera is stationary.
 * Three's default 32-sample +-0.5 px jitter runs forever even while standing still: on 1-2 px edges (corrugated
 * wall ribs, trusses, wires) the 3x3 variance box in TRAANode shifts across the edge every frame, snapping history
 * back and forth at 60 Hz, and half-res GTAO's depth gather flips across silhouette edges on the 1-frame feedback.
 */
const JITTER_OFFSETS = [
  [0.5, 1 / 3], [0.25, 2 / 3], [0.75, 1 / 9], [0.125, 4 / 9],
  [0.625, 7 / 9], [0.375, 2 / 9], [0.875, 5 / 9], [0.0625, 8 / 9]
];
const JITTER_SCALE = 0.5;
/** Stationary frames to accumulate sub-pixel coverage before locking the camera projection unjittered. */
export const JITTER_SETTLE_FRAMES = 8;
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3();
const _size = new THREE.Vector2();

/** Does this material blend into what is behind it? The same test three makes for a pipeline's blend state. */
export function blendsInto(m) {
  return Boolean(m) && m.blending !== THREE.NoBlending && (m.blending !== THREE.NormalBlending || m.transparent === true);
}
/** `v` for a material that overwrites, zero for one that blends (it then leaves the target as it was). */
const unlessBlended = Fn(([v], builder) => (blendsInto(builder.material) ? vec4(0) : v));

/** The chain's own camera takes the drawing camera's pose and lens (never its children or userData). */
// It has no parent, so its local matrix is the drawing camera's world matrix (what three re-derives it from).
function follow(proxy, cam) {
  cam.matrixWorld.decompose(proxy.position, proxy.quaternion, proxy.scale);
  proxy.matrix.copy(cam.matrixWorld);
  proxy.matrixWorld.copy(cam.matrixWorld);
  proxy.matrixWorldInverse.copy(cam.matrixWorldInverse);
  proxy.layers.mask = cam.layers.mask;
  if (cam.isPerspectiveCamera) {
    proxy.fov = cam.fov;
    proxy.aspect = cam.aspect;
    proxy.zoom = cam.zoom;
    proxy.filmGauge = cam.filmGauge;
    proxy.filmOffset = cam.filmOffset;
  }
  proxy.near = cam.near;
  proxy.far = cam.far;
  proxy.projectionMatrix.copy(cam.projectionMatrix);
  proxy.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
}

/**
 * Some cameras look off centre (`camera.setViewOffset`: the chamber keeps its molecule clear of the card). TRAA rebuilds the projection for
 * its jitter and used to drop that shift, which left the 3D picture in the middle and everything drawn over it somewhere else. `shift` is
 * the drawing camera's own offset, and the jitter goes on top of it. Returns whether it changed.
 */
function keepShift(chain, cam) {
  const v = cam.view?.enabled ? cam.view : null; const w = chain.shift;
  const same = v ? Boolean(w) && ['fullWidth', 'fullHeight', 'offsetX', 'offsetY', 'width', 'height'].every(k => v[k] === w[k]) : !w;
  if (!same) chain.shift = v ? { ...v } : null;
  chain.camera.view = chain.shift ? { ...chain.shift } : null;
  return !same;
}

function makeChain(renderer, scene) {
  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  const scenePass = pass(scene, camera, { samples: 0 });
  // ONE DRAW OF THE SCENE A FRAME. Transparent things (dust, smoke, glass, halos) must not overwrite the solid
  // surface's normal or motion behind them: a smoke puff's quad would tear TRAA and GTAO. Until 2026-12-12 they were
  // kept out by drawing the whole scene a second time, transparent things only, with blending that kept those two
  // targets: a second walk of every object in the world and a second load and store of all four full-screen targets,
  // every frame. Now the normal and motion targets blend as each material does (MaterialBlending), and a material
  // that blends writes zero, alpha zero, to them, which every blend this app uses (normal, additive, premultiplied)
  // turns into "keep what is there". A material that does not blend overwrites them as before.
  const passMRT = mrt({ output, normal: unlessBlended(vec4(packNormalToRGB(normalView), 1)), velocity: unlessBlended(vec4(velocity, 0, 1)) }); // mapped normal: AO follows bumps
  const followMaterial = new BlendMode(THREE.MaterialBlending);
  passMRT.setBlendMode('normal', followMaterial);
  passMRT.setBlendMode('velocity', followMaterial);
  scenePass.setMRT(passMRT);
  // Color is already tone-mapped and sRGB-encoded by each material ([0, 1]), so it uses the renderer's
  // 8-bit display buffer type (half the bandwidth and VRAM of HalfFloatType). Velocity holds signed NDC
  // offsets and stays HalfFloatType.
  const colorType = renderer.getOutputBufferType?.() ?? THREE.UnsignedByteType;
  scenePass.renderTarget.texture.type = colorType;
  scenePass.getTexture('normal').type = THREE.UnsignedByteType;
  scenePass.getTexture('velocity').type = THREE.HalfFloatType;
  markDisplayTarget(scenePass.renderTarget);

  const color = scenePass.getTextureNode('output');
  const depth = scenePass.getTextureNode('depth');
  const normalTex = scenePass.getTextureNode('normal');
  const motion = scenePass.getTextureNode('velocity');
  const normal = sample(uvAt => unpackRGBToNormal(normalTex.sample(uvAt)));

  const aoPass = ao(depth, normal, camera);
  aoPass.resolutionScale = 0.5;
  // Keep GTAO temporally deterministic and denoise it spatially with a separable 5-tap depth-aware blur at half
  // resolution. Rotating GTAO directions/white noise every frame at half resolution fed 2x2-correlated flicker into
  // scenePass that TRAA's 3x3 variance clipping could not average out, making every lit surface shimmer.
  aoPass.useTemporalFiltering = false;
  aoPass.radius.value = AO_RADIUS;
  aoPass.samples.value = AO_SAMPLES;

  // Plain texture wrappers keep the blur RTT passes from re-triggering scenePass or aoPass under their own frameId.
  const rawAoTex = texture(aoPass.getTextureNode().value);
  const rawDepthTex = texture(scenePass.renderTarget.depthTexture);
  const aoStepH = vec2(float(1).div(float(textureSize(rawAoTex, 0).x)), 0);
  const blurOpts = { depthBuffer: false, format: THREE.RedFormat, type: THREE.UnsignedByteType, resolutionScale: 0.5 };
  const aoBlurH = rtt(vec4(depthAwareBlur(rawAoTex, rawDepthTex, aoStepH, camera, 2, AO_RADIUS), 0, 0, 1), null, null, blurOpts);
  const aoStepV = vec2(0, float(1).div(float(textureSize(aoBlurH, 0).y)));
  const aoBlurV = rtt(vec4(depthAwareBlur(aoBlurH, rawDepthTex, aoStepV, camera, 2, AO_RADIUS), 0, 0, 1), null, null, blurOpts);

  // Last frame's denoised occlusion where this fragment was then (velocity is the NDC step; TRAA reads it the same way).
  const aoOn = uniform(0);
  const lastAo = texture(aoBlurV.renderTarget.texture);
  const wasAt = screenUV.sub(velocity.mul(vec2(0.5, -0.5)));
  const inView = wasAt.x.greaterThan(0.0).and(wasAt.x.lessThan(1.0)).and(wasAt.y.greaterThan(0.0)).and(wasAt.y.lessThan(1.0));
  const occlusion = mix(float(1.0), lastAo.sample(wasAt).r, aoOn.mul(inView.select(float(1.0), float(0.0))));
  scenePass.contextNode = builtinAOContext(occlusion);

  const aa = traa(color, depth, motion, camera);
  aa._historyRenderTarget.texture.type = colorType;
  aa._resolveRenderTarget.texture.type = colorType;
  // Disable subpixel weight spiking (which adds up to +0.25 current-frame weight during slow motion and introduces
  // shimmer/square patterns), relax depthThreshold slightly so near/grazing surfaces (benches, ship walls at
  // 0.8-2 m) do not falsely trigger disocclusion, and lower edgeDepthDiff so distant edges (30-100 m) still
  // classify as edges under standard perspective depth instead of rejecting history.
  aa.useSubpixelCorrection = false;
  aa.depthThreshold = 0.002;
  aa.edgeDepthDiff = 0.0004;
  // GTAO + its blur are read only by the materials (through a plain texture), so nothing in the last draw would ask
  // for them: one texel of each, times zero, runs GTAO then the separable blur once each frame after the scene pass.
  const out = aa.add(aoPass.getTextureNode().sample(vec2(0.5)).r.mul(0.0)).add(aoBlurV.sample(vec2(0.5)).r.mul(0.0));
  const pipeline = new RenderPipeline(renderer, out);
  // The pass already holds display colour: no tone map or sRGB on the way out.
  pipeline.outputColorTransform = false;
  const quad = pipeline._quadMesh?.material;
  if (!quad) throw new Error('RenderPipeline has no output quad (three changed): post effects left off');
  quad.userData.rawOutput = true;
  const chain = {
    scene, camera, scenePass, aoPass, aoBlurH, aoBlurV, aa, aoOn, pipeline,
    lastFrame: -10, lastW: 0, lastH: 0, stillFrames: 0, aoTick: 0, skipAo: false,
    lastPos: new THREE.Vector3(), lastQuat: new THREE.Quaternion(), shift: null
  };
  // While the camera is stationary and settled, skip re-running GTAO and its two bilateral blur passes on
  // intermediate frames, reusing the last denoised occlusion texture (which is exact for all static geometry).
  for (const node of [aoPass, aoBlurH, aoBlurV]) {
    const origUpdate = node.updateBefore.bind(node);
    node.updateBefore = (frame) => {
      if (chain.skipAo) return;
      return origUpdate(frame);
    };
  }
  // Dampen sub-pixel jitter to +-0.25 px while moving/settling and lock it off once stationary so edges and
  // half-res GTAO never flicker like z-fighting when standing still.
  aa.setViewOffset = function (width, height) {
    const v = chain.shift;
    this.camera.view = v ? { ...v } : null;
    this.camera.updateProjectionMatrix();
    this._originalProjectionMatrix.copy(this.camera.projectionMatrix);
    this._velocityNode?.setProjectionMatrix(this._originalProjectionMatrix);
    if (chain.stillFrames >= JITTER_SETTLE_FRAMES) return;
    const j = JITTER_OFFSETS[this._jitterIndex % JITTER_OFFSETS.length];
    const jx = (j[0] - 0.5) * JITTER_SCALE; const jy = (j[1] - 0.5) * JITTER_SCALE;
    // A shift is in the drawing camera's own units (CSS pixels), so the jitter is put into those.
    if (v) this.camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX + jx * v.width / width, v.offsetY + jy * v.height / height, v.width, v.height);
    else this.camera.setViewOffset(width, height, jx, jy, width, height);
  };
  const clearJitter = aa.clearViewOffset;
  aa.clearViewOffset = function () {
    clearJitter.call(this);
    if (chain.shift) { this.camera.view = { ...chain.shift }; this.camera.updateProjectionMatrix(); }
  };
  return chain;
}

export class PostEffects {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = false;
    this.failed = false;
    this.chain = null;
    // warmCompile (gpu/renderer.js) builds a scene's materials for the pass they will be drawn in. The pass's
    // targets and context are the same for every scene, so the build does not depend on which scene it is drawing.
    renderer.userData.postPass = () => (this.enabled ? this.getChain()?.scenePass ?? null : null);
    renderer.userData.enterPostPass = (scene, size, opts) => {
      if (this.crispFor(scene)) return this.enterCrisp(size);
      const p = renderer.userData.postPass(scene);
      return p ? enterScenePass(renderer, p, size, opts) : null;
    };
  }

  /**
   * ONE CHAIN FOR EVERY SCENE. Its targets (colour, normal, motion, depth, occlusion, TRAA's history) are about 70 MB
   * at a laptop's resolution. One was kept per scene and never freed, so each world visited held another set: by the
   * fifth world the GPU's memory was full and the whole machine paged. The scene pass now draws whichever scene is
   * asked for; only one scene is drawn through it in a frame. Keeping the same targets also keeps every material's
   * build (a build is keyed on the targets it draws into).
   */
  getChain() {
    if (this.failed) return null;
    if (!this.chain) {
      try {
        this.chain = makeChain(this.renderer, new THREE.Scene());
      } catch (e) {
        console.warn('Post effects could not start:', e?.message || e);
        this.failed = true;
        return null;
      }
    }
    return this.chain;
  }

  /** The chain, drawing `scene` (for checks). */
  chainFor(scene) {
    const c = this.getChain();
    if (c && c.scene !== scene) { c.scenePass.scene = scene; c.scene = scene; c.lastFrame = -10; }
    return c;
  }

  /**
   * Build GTAO, TRAA and the output quad's shaders and pipelines once under the loading plate,
   * before the animation loop starts, so the first live frame never stalls on offscreen pipelines.
   */
  warm(scene, camera) {
    if (!this.enabled || this.failed || !scene || !camera) return;
    const c = this.chainFor(scene);
    if (!c) return;
    try {
      camera.updateMatrixWorld();
      follow(c.camera, camera);
      keepShift(c, camera);
      c.aoOn.value = 0;
      c.skipAo = false;
      c.pipeline.render();
      c.lastFrame = -10;
    } catch (e) {
      console.warn('Post effects warm-up failed:', e?.message || e);
    }
  }

  /**
   * ONE KIND OF SCENE IS DRAWN SHARP INSTEAD (`scene.userData.crisp`: the laboratory benches, and nothing else; the owner's decision, 2027-01-01).
   * All that moves there is see-through, and glass writes no motion, so TRAA blended a carried flask with the wall it had been in front of; and at rest, its jitter
   * locked, it gave back stepped edges. GTAO's reach is as wide as the bench, which greyed all of it. So such a scene is drawn once, with four samples a pixel, into a
   * picture of its own that is copied to the screen: cheaper than the passes it stands in for.
   */
  crispFor(scene) { return Boolean(scene?.userData?.crisp) && !isTouchPrimary(); }

  enterCrisp(size) {
    const r = this.renderer, was = [r.getRenderTarget(), r.getMRT(), r.contextNode];
    if (!this.sharp) {
      const target = new THREE.RenderTarget(16, 16, { samples: 4, type: r.getOutputBufferType?.() ?? THREE.UnsignedByteType, generateMipmaps: false });
      target.texture.name = 'crisp';
      markDisplayTarget(target);
      const m = new NodeMaterial(); m.fragmentNode = texture(target.texture); m.depthTest = m.depthWrite = false; m.toneMapped = false; m.userData.rawOutput = true;
      this.sharp = { target, copy: new QuadMesh(m) };
    }
    const { target } = this.sharp;
    if (size && (target.width !== size.width || target.height !== size.height)) target.setSize(size.width, size.height);
    r.setMRT(null);
    if (r.userData.defaultContextNode) r.contextNode = r.userData.defaultContextNode;
    r.setRenderTarget(target);
    return () => { r.setRenderTarget(was[0]); r.setMRT(was[1]); r.contextNode = was[2]; };
  }

  /** Draws a `crisp` scene; false when it is not one. */
  crisp(scene, camera) {
    if (!this.crispFor(scene)) return false;
    const r = this.renderer, leave = this.enterCrisp(r.getDrawingBufferSize(_size));
    try { r.render(scene, camera); } finally { leave(); }
    this.sharp.copy.render(r);
    return true;
  }

  /** The sharp picture is as large as the glass four times over: not kept once its scene has gone. */
  dropCrisp() { this.sharp?.target.dispose(); this.sharp?.copy.material.dispose(); this.sharp = null; }

  /** Draws the scene through TRAA and GTAO; false when they are off (the caller draws it plainly). */
  render(scene, camera, drawFrame) {
    if (!this.enabled) return false;
    const c = this.chainFor(scene);
    if (!c) return false;
    camera.updateMatrixWorld();
    follow(c.camera, camera);
    this.keepHistoryHonest(c, drawFrame, keepShift(c, camera));
    c.pipeline.render();
    return true;
  }

  /**
   * Whatever `draw` draws, into the scene pass's own targets and from there to the screen as it is: no occlusion, no TRAA. For several scenes over one another
   * (the voyage: the world, the cloud, the ship), whose materials so need no second build for the screen. The screen has no MSAA when the effects are on
   * (createRenderer), so nothing is lost by it. False when the effects are off, and nothing was drawn.
   */
  through(draw) {
    if (!this.enabled) return false;
    const c = this.getChain(), r = this.renderer;
    if (!c) return false;
    if (!c.copy) {
      const m = new NodeMaterial(); m.fragmentNode = texture(c.scenePass.renderTarget.texture); m.depthTest = m.depthWrite = false; m.toneMapped = false; m.userData.rawOutput = true;
      c.copy = new QuadMesh(m);
    }
    c.aoOn.value = 0;
    const leave = enterScenePass(r, c.scenePass, r.getDrawingBufferSize(_size));
    try { draw(); } finally { leave(); }
    c.copy.render(r);
    return true;
  }

  /**
   * TRAA blends each frame with the frames before it. Coming back to the chain after a frame it was not drawn (the
   * voyage drew the world plainly), on a new scene (the ship after a world), or after the camera jumped further than
   * a walk or a turn carries it in a frame (landing, a spawn, a door), the history is a different view, and blending
   * it in was the smear on entering and landing. Then the history is dropped: TRAA restarts from the current frame
   * when its history target's size does not match. Last frame's occlusion is of the old view too, so that frame
   * reads none.
   *
   * `drawFrame` is the stage's count of drawn frames (not `renderer.info.frame`, which increments on every rAF
   * callback including refreshes skipped by `skipRefresh` on 90/120/144 Hz displays and on every `compileAsync`
   * slice — comparing against `renderer.info.frame` falsely treated every skipped refresh as a camera cut).
   */
  keepHistoryHonest(c, drawFrame = this.renderer.info.frame, shifted = false) {
    c.camera.matrixWorld.decompose(_pos, _quat, _scl);
    this.renderer.getDrawingBufferSize?.(_size);
    const resized = _size.width !== c.lastW || _size.height !== c.lastH;
    const posMoveSq = _pos.distanceToSquared(c.lastPos);
    const turnRad = _quat.angleTo(c.lastQuat);
    const moved = shifted || posMoveSq > STILL_STEP_M * STILL_STEP_M || turnRad > STILL_TURN_RAD;
    const cut = c.lastFrame !== drawFrame - 1 ||
      posMoveSq > MAX_STEP_M * MAX_STEP_M ||
      turnRad > MAX_TURN_RAD;
    if (cut && c.lastFrame !== drawFrame) c.aa._historyRenderTarget?.setSize(1, 1);
    // On landing the voyage's plain picture gives way to this one: the occlusion comes up over a moment, or every corner darkens in one frame.
    const now = performance.now();
    if (cut && c.lastFrame !== drawFrame && c.lastFrame !== drawFrame - 1) c.aoFrom = now;
    const k = Math.min(1, (now - (c.aoFrom ?? -Infinity)) / AO_IN_MS);
    c.aoOn.value = cut || resized ? 0 : k * k * (3 - 2 * k);
    c.stillFrames = cut || resized || moved ? 0 : Math.min((c.stillFrames || 0) + 1, JITTER_SETTLE_FRAMES);
    if (cut || resized || moved || c.stillFrames < JITTER_SETTLE_FRAMES) {
      c.aoTick = 0;
      c.skipAo = false;
    } else {
      c.aoTick = (c.aoTick || 0) + 1;
      c.skipAo = (c.aoTick % STILL_AO_EVERY) !== 0;
    }
    c.lastFrame = drawFrame;
    c.lastW = _size.width;
    c.lastH = _size.height;
    c.lastPos.copy(_pos);
    c.lastQuat.copy(_quat);
  }

  dispose() {
    this.dropCrisp();
    const c = this.chain;
    if (!c) return;
    this.chain = null;
    c.pipeline.dispose();
    c.copy?.material.dispose();
    c.aa.dispose();
    c.aoBlurV.dispose();
    c.aoBlurH.dispose();
    c.aoPass.dispose();
    c.scenePass.dispose();
    c.scenePass.renderTarget.dispose();
  }

  /** A scene being left for good: the chain no longer holds it. */
  forget(scene) {
    if (this.chain?.scene === scene) this.chainFor(new THREE.Scene());
  }
}

/**
 * Bind what a draw of the scene pass binds (its target, its targets' layout, its context with the occlusion), so a
 * build made now is the one the pass will draw with. Returns the function that puts the renderer back.
 * Used by warmCompile (gpu/renderer.js) and verify:shaders.
 */
export function enterScenePass(renderer, scenePass, size) {
  const rt = renderer.getRenderTarget(), m = renderer.getMRT(), ctx = renderer.contextNode;
  scenePass.renderTarget.samples = scenePass.options.samples === undefined ? renderer.samples : scenePass.options.samples;
  scenePass.renderTarget.texture.type = renderer.getOutputBufferType();
  if (size) scenePass.setSize(size.width, size.height);
  renderer.setRenderTarget(scenePass.renderTarget);
  renderer.setMRT(scenePass.getMRT());
  if (scenePass.contextNode !== null) renderer.contextNode = scenePass._getContextNode(renderer);
  return () => {
    renderer.setRenderTarget(rt);
    renderer.setMRT(m);
    renderer.contextNode = ctx;
  };
}
