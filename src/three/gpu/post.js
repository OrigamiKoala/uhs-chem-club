/**
 * gpu/post.js — temporal anti-aliasing (TRAA) and ground-truth ambient occlusion (GTAO) at 3D On, desktop only.
 *
 * WHAT IT ADDS
 * - GTAO darkens creases, corners and the ground right under props: places a sky or a lamp's light reaches less.
 *   The bake (bake/) already shades large surfaces; this is the small-scale contact the bake's texels are too
 *   coarse to hold, and it moves with crew and doors.
 * - TRAA moves the camera by less than a pixel each frame and blends the frames, so edges, thin rails and shiny
 *   speckles stop crawling as the player walks. It replaces MSAA for the scene (the pass is drawn with no MSAA).
 *
 * HOW IT KEEPS THE PICTURE AS IT WAS
 * Each material tone maps and encodes its own colour (gpu/renderer.js), and materials marked `toneMapped: false`
 * (lamps, screens) skip the tone map. The scene pass is drawn into a "display target" (markDisplayTarget) that gets
 * exactly what the screen got, so the pass holds the finished picture, and the last full-screen draw copies it out
 * untouched (rawOutput). The occlusion is applied to that picture with a 1/2.2 power, so it darkens about as much as
 * multiplying the linear light would.
 *
 * One scene pass writes colour, the view-space normal (8 bits a channel) and the motion of each pixel (velocity,
 * which TRAA uses to follow moving things). GTAO runs at half resolution and is smoothed over frames.
 */

import * as THREE from 'three';
import { RenderPipeline } from 'three/webgpu';
import { pass, mrt, output, normalView, velocity, packNormalToRGB, unpackRGBToNormal, sample, vec4, float } from 'three/tsl'; // mapped normal
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { markDisplayTarget } from './renderer.js';

/** How far (metres) GTAO looks for something blocking the sky around a point. */
const AO_RADIUS = 0.45;

function makeChain(renderer, scene, camera) {
  const scenePass = pass(scene, camera, { samples: 0 });
  scenePass.setMRT(mrt({ output, normal: packNormalToRGB(normalView), velocity })); // mapped normal: AO follows bumps
  scenePass.getTexture('normal').type = THREE.UnsignedByteType;
  markDisplayTarget(scenePass.renderTarget);

  const color = scenePass.getTextureNode('output');
  const depth = scenePass.getTextureNode('depth');
  const normalTex = scenePass.getTextureNode('normal');
  const motion = scenePass.getTextureNode('velocity');
  const normal = sample(uvAt => unpackRGBToNormal(normalTex.sample(uvAt)));

  const aoPass = ao(depth, normal, camera);
  aoPass.resolutionScale = 0.5;
  aoPass.useTemporalFiltering = true;
  aoPass.radius.value = AO_RADIUS;
  const occlusion = aoPass.getTextureNode().r.pow(float(1 / 2.2));
  const shaded = vec4(color.rgb.mul(occlusion), color.a);

  const aa = traa(shaded, depth, motion, camera);
  const pipeline = new RenderPipeline(renderer, aa);
  // The pass already holds display colour: no tone map or sRGB on the way out.
  pipeline.outputColorTransform = false;
  const quad = pipeline._quadMesh?.material;
  if (!quad) throw new Error('RenderPipeline has no output quad (three changed): post effects left off');
  quad.userData.rawOutput = true;
  return { scene, camera, scenePass, aoPass, aa, pipeline };
}

export class PostEffects {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = false;
    this.failed = false;
    this.chains = new Map();
    // warmCompile (gpu/renderer.js) builds a scene's materials for the pass they will be drawn in.
    renderer.userData.postPass = (scene, camera) => (this.enabled ? this.chainFor(scene, camera)?.scenePass ?? null : null);
  }

  chainFor(scene, camera) {
    if (this.failed) return null;
    let c = this.chains.get(scene);
    if (c && c.camera !== camera) { this.disposeChain(c); c = null; }
    if (!c) {
      try {
        c = makeChain(this.renderer, scene, camera);
      } catch (e) {
        console.warn('Post effects could not start:', e?.message || e);
        this.failed = true;
        return null;
      }
      this.chains.set(scene, c);
    }
    return c;
  }

  /** Draws the scene through TRAA and GTAO; false when they are off (the caller draws it plainly). */
  render(scene, camera) {
    if (!this.enabled) return false;
    const c = this.chainFor(scene, camera);
    if (!c) return false;
    c.pipeline.render();
    return true;
  }

  disposeChain(c) {
    this.chains.delete(c.scene);
    c.pipeline.dispose();
    c.aa.dispose();
    c.aoPass.dispose();
    c.scenePass.dispose();
    c.scenePass.renderTarget.dispose();
  }

  /** A world being left for good. */
  forget(scene) {
    const c = this.chains.get(scene);
    if (c) this.disposeChain(c);
  }
}
