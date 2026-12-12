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
 * One scene pass writes colour, the view-space normal (8 bits a channel) and the motion of each pixel (velocity,
 * which TRAA uses to follow moving things). GTAO runs at half resolution, its noise turned each frame for TRAA to
 * average out.
 */

import * as THREE from 'three';
import { RenderPipeline, BlendMode } from 'three/webgpu';
import {
  pass, mrt, output, normalView, velocity, packNormalToRGB, unpackRGBToNormal, sample, float, vec2, vec3, mix, texture, // mapped normal
  uniform, screenUV, builtinAOContext
} from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { markDisplayTarget } from './renderer.js';

/** How far (metres) GTAO looks for something blocking the sky around a point. */
const AO_RADIUS = 0.45;
/** GTAO samples a pixel each frame (three's default is 16). */
const AO_SAMPLES = 8;
/** More camera movement in one frame than this is a cut, not a walk or a turn: TRAA's history is dropped. */
const MAX_STEP_M = 1.5;
const MAX_TURN_RAD = 0.6;
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3();
const _size = new THREE.Vector2();
const _noop = () => {};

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

function makeChain(renderer, scene) {
  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  const scenePass = pass(scene, camera, { samples: 0 });
  const opaqueMRT = mrt({ output, normal: packNormalToRGB(normalView), velocity }); // mapped normal: AO follows bumps
  scenePass.setMRT(opaqueMRT);
  scenePass.getTexture('normal').type = THREE.UnsignedByteType;
  markDisplayTarget(scenePass.renderTarget);

  // Transparent meshes (dust motes, smoke puffs, ground streams, glass, halos) must never overwrite the opaque
  // scene's normal or velocity buffers: MRTNode defaults non-output attachments to NoBlending (overwrite), so even
  // an opacity-0 particle quad overwrote velocity with bogus quad-origin motion and tore TRAA behind it.
  // Draw opaque first with normal/velocity writes, then transparent into the same target with Zero/One blending
  // on normal and velocity so the opaque surface's normal and velocity are preserved untouched.
  const preserveDst = new BlendMode(THREE.CustomBlending);
  preserveDst.blendSrc = THREE.ZeroFactor;
  preserveDst.blendDst = THREE.OneFactor;
  preserveDst.blendEquation = THREE.AddEquation;
  preserveDst.blendSrcAlpha = THREE.ZeroFactor;
  preserveDst.blendDstAlpha = THREE.OneFactor;
  preserveDst.blendEquationAlpha = THREE.AddEquation;
  const transparentMRT = mrt({ output, normal: vec3(0), velocity: vec2(0) });
  transparentMRT.setBlendMode('normal', preserveDst);
  transparentMRT.setBlendMode('velocity', preserveDst);
  scenePass.userData = { transparentMRT };
  scenePass.transparent = false;
  const baseUpdate = scenePass.updateBefore.bind(scenePass);
  scenePass.updateBefore = function (frame) {
    const s = this.scene;
    const savedBefore = s.onBeforeRender;
    const savedAfter = s.onAfterRender;
    const savedBg = s.background;
    s.onAfterRender = _noop;
    try {
      baseUpdate(frame);
    } finally {
      s.onAfterRender = savedAfter;
    }
    const { renderer } = frame;
    const prevRT = renderer.getRenderTarget();
    const prevMRT = renderer.getMRT();
    const prevAuto = renderer.autoClear;
    const prevOpaque = renderer.opaque;
    const prevTrans = renderer.transparent;
    const prevCtx = renderer.contextNode;
    s.onBeforeRender = _noop;
    s.background = null;
    try {
      renderer.setRenderTarget(this.renderTarget);
      renderer.setMRT(transparentMRT);
      renderer.autoClear = false;
      renderer.opaque = false;
      renderer.transparent = true;
      if (this.contextNode !== null) renderer.contextNode = this._getContextNode(renderer);
      renderer.render(s, this.camera);
    } finally {
      s.onBeforeRender = savedBefore;
      s.background = savedBg;
      renderer.setRenderTarget(prevRT);
      renderer.setMRT(prevMRT);
      renderer.autoClear = prevAuto;
      renderer.opaque = prevOpaque;
      renderer.transparent = prevTrans;
      renderer.contextNode = prevCtx;
    }
  };

  const color = scenePass.getTextureNode('output');
  const depth = scenePass.getTextureNode('depth');
  const normalTex = scenePass.getTextureNode('normal');
  const motion = scenePass.getTextureNode('velocity');
  const normal = sample(uvAt => unpackRGBToNormal(normalTex.sample(uvAt)));

  const aoPass = ao(depth, normal, camera);
  aoPass.resolutionScale = 0.5;
  aoPass.useTemporalFiltering = true;
  aoPass.radius.value = AO_RADIUS;
  // Half of GTAO's 16 samples a pixel: its directions turn every frame and TRAA blends six or more frames, so a
  // pixel still gathers more than 16 over a few frames, for about half the pass's cost (about 0.5 ms of 1.05).
  aoPass.samples.value = AO_SAMPLES;

  // Last frame's occlusion where this fragment was then (velocity is the NDC step; TRAA reads it the same way).
  const aoOn = uniform(0);
  const lastAo = texture(aoPass.getTextureNode().value);
  const wasAt = screenUV.sub(velocity.mul(vec2(0.5, -0.5)));
  const inView = wasAt.x.greaterThan(0.0).and(wasAt.x.lessThan(1.0)).and(wasAt.y.greaterThan(0.0)).and(wasAt.y.lessThan(1.0));
  const occlusion = mix(float(1.0), lastAo.sample(wasAt).r, aoOn.mul(inView.select(float(1.0), float(0.0))));
  scenePass.contextNode = builtinAOContext(occlusion);

  const aa = traa(color, depth, motion, camera);
  // GTAO's result is read only by the materials (through a plain texture), so nothing in the last draw would ask
  // for it: one texel of it, times zero, keeps it in the graph, so it is worked out each frame after the scene.
  const out = aa.add(aoPass.getTextureNode().sample(vec2(0.5)).r.mul(0.0));
  const pipeline = new RenderPipeline(renderer, out);
  // The pass already holds display colour: no tone map or sRGB on the way out.
  pipeline.outputColorTransform = false;
  const quad = pipeline._quadMesh?.material;
  if (!quad) throw new Error('RenderPipeline has no output quad (three changed): post effects left off');
  quad.userData.rawOutput = true;
  return {
    scene, camera, scenePass, aoPass, aa, aoOn, pipeline,
    lastFrame: -10, lastW: 0, lastH: 0, lastPos: new THREE.Vector3(), lastQuat: new THREE.Quaternion()
  };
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

  /** Draws the scene through TRAA and GTAO; false when they are off (the caller draws it plainly). */
  render(scene, camera, drawFrame) {
    if (!this.enabled) return false;
    const c = this.chainFor(scene);
    if (!c) return false;
    camera.updateMatrixWorld();
    follow(c.camera, camera);
    this.keepHistoryHonest(c, drawFrame);
    c.pipeline.render();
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
  keepHistoryHonest(c, drawFrame = this.renderer.info.frame) {
    c.camera.matrixWorld.decompose(_pos, _quat, _scl);
    this.renderer.getDrawingBufferSize?.(_size);
    const resized = _size.width !== c.lastW || _size.height !== c.lastH;
    const cut = c.lastFrame !== drawFrame - 1 ||
      _pos.distanceTo(c.lastPos) > MAX_STEP_M ||
      _quat.angleTo(c.lastQuat) > MAX_TURN_RAD;
    if (cut && c.lastFrame !== drawFrame) c.aa._historyRenderTarget?.setSize(1, 1);
    c.aoOn.value = cut || resized ? 0 : 1;
    c.lastFrame = drawFrame;
    c.lastW = _size.width;
    c.lastH = _size.height;
    c.lastPos.copy(_pos);
    c.lastQuat.copy(_quat);
  }

  dispose() {
    const c = this.chain;
    if (!c) return;
    this.chain = null;
    c.pipeline.dispose();
    c.aa.dispose();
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
export function enterScenePass(renderer, scenePass, size, { transparent = false } = {}) {
  const rt = renderer.getRenderTarget(), m = renderer.getMRT(), ctx = renderer.contextNode;
  const op = renderer.opaque, tr = renderer.transparent;
  scenePass.renderTarget.samples = scenePass.options.samples === undefined ? renderer.samples : scenePass.options.samples;
  scenePass.renderTarget.texture.type = renderer.getOutputBufferType();
  if (size) scenePass.setSize(size.width, size.height);
  renderer.setRenderTarget(scenePass.renderTarget);
  renderer.setMRT(transparent && scenePass.userData?.transparentMRT ? scenePass.userData.transparentMRT : scenePass.getMRT());
  renderer.opaque = !transparent;
  renderer.transparent = transparent;
  if (scenePass.contextNode !== null) renderer.contextNode = scenePass._getContextNode(renderer);
  return () => {
    renderer.setRenderTarget(rt);
    renderer.setMRT(m);
    renderer.contextNode = ctx;
    renderer.opaque = op;
    renderer.transparent = tr;
  };
}
