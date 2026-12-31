/**
 * points.js — point sprites for WebGPURenderer.
 *
 * WebGPU has no point size: three r174 draws a `THREE.Points` as one pixel per point on both of its backends
 * (WebGPUUtils: PointList; WebGLBackend: gl.POINTS with gl_PointSize = 1). Every dust mote, ember, star and puff
 * in the game was a sized point, so `PointSprites` stands in for `THREE.Points`: the same geometry (its arrays are
 * shared, so `attributes.position.needsUpdate` keeps working) and the same material, drawn as one camera-facing
 * quad per point, instanced. A point's own attributes reach the shader per instance as `i` + Name
 * (`position` → `iPosition`, `aAge` → `iAAge`).
 *
 * The size is what WebGL drew: `size` in framebuffer pixels, or with `sizeAttenuation` `size * (h / 2) / depth`
 * (three's points_vert), so the quad matches the old point to the pixel; WebGL clamped big points to the GPU's
 * largest point size, which quads do not.
 *
 * A custom node material drawn as points sets its own vertex with `pointClip(center, sizePx)` and reads
 * `pointCoord()` (gl_PointCoord: y runs down the point).
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, attribute, vec2, vec3, vec4, float, uv, screenSize, positionView, materialPointSize, materialColor,
  modelViewMatrix, cameraProjectionMatrix
} from 'three/tsl';


const instName = name => 'i' + name[0].toUpperCase() + name.slice(1);

/** A point's attribute, read per instance (the quad's own vertices are its corners). */
export const pointAttribute = (name, type = null) => attribute(instName(name), type);

/** gl_PointCoord: 0..1 across the sprite, y running down. */
export const pointCoord = () => vec2(uv().x, float(1.0).sub(uv().y));

/**
 * Clip position of this corner of a point sprite centred on `center` (local), `sizePx` framebuffer pixels across.
 * For a material that writes its own `vertexNode`.
 */
export const pointClip = (center, sizePx) => Fn(() => {
  const clip = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(center, 1.0))).toVar();
  const q = vec2(uv().x.sub(0.5), uv().y.sub(0.5));
  clip.xy.addAssign(q.mul(sizePx).mul(vec2(2.0).div(screenSize)).mul(clip.w));
  return clip;
})();

/** The vertex stage three's PointsMaterial had, for a classic PointsMaterial drawn as sprites. */
function pointsSetupVertex(builder) {
  const mvp = NodeMaterial.prototype.setupVertex.call(this, builder);
  const q = vec2(uv().x.sub(0.5), uv().y.sub(0.5));
  const size = this.sizeNode ? float(this.sizeNode) : materialPointSize;
  const aspect = screenSize.x.div(screenSize.y);
  let off;
  if (this.sizeAttenuation && builder.camera?.isPerspectiveCamera !== false) {
    // diameter in pixels = size * (h / 2) / depth, so in clip space (w = depth) it is `size` on y.
    off = q.mul(size).mul(vec2(float(1.0).div(aspect), 1.0));
  } else {
    off = q.mul(size).mul(vec2(2.0).div(screenSize)).mul(mvp.w);
  }
  // A new position, not `mvp.addAssign`: the stage hands on the node it was given, so what is added to it afterwards is lost and
  // every sprite is drawn with no size at all.
  return vec4(mvp.xy.add(off), mvp.zw);
}

/** Make a material draw on point sprites. Done once per material; shared materials are fine. */
function installSprite(material, geometry) {
  if (!material || material.userData.__pointSprite) return;
  Object.defineProperty(material.userData, '__pointSprite', { value: true, enumerable: false });
  if (material.isNodeMaterial) {
    // A ported custom material: if it says nothing about position, centre it on the point.
    if (!material.positionNode && !material.vertexNode) material.positionNode = pointAttribute('position', 'vec3');
    return;
  }
  // Classic PointsMaterial (or any classic material): the node build copies these own properties over.
  material.positionNode = pointAttribute('position', 'vec3');
  material.setupVertex = pointsSetupVertex;
  if (material.vertexColors && geometry.getAttribute('color')) {
    const c = geometry.getAttribute('color');
    // With a map, `materialColor` is already colour times texture, a vec4; without one it is the bare colour, a vec3.
    const base = material.map ? materialColor : vec4(materialColor, 1.0);
    material.colorNode = c.itemSize === 4
      ? base.mul(pointAttribute('color', 'vec4'))
      : base.mul(vec4(pointAttribute('color', 'vec3'), 1.0));
  }
}

export class PointSprites extends THREE.Mesh {
  /**
   * @param {THREE.BufferGeometry} geometry the points (position, and any per-point attributes)
   * @param {THREE.Material} material a PointsMaterial, or a node material written for point sprites
   */
  constructor(geometry = new THREE.BufferGeometry(), material = new THREE.PointsMaterial()) {
    // Its own quad (four corners): disposing a shared one would free buffers other sprites still draw with.
    const corners = new THREE.PlaneGeometry(1, 1);
    const quad = new THREE.InstancedBufferGeometry();
    quad.setIndex(corners.index);
    quad.setAttribute('position', corners.getAttribute('position'));
    quad.setAttribute('uv', corners.getAttribute('uv'));
    super(quad, material);
    this.isPointSprites = true;
    this.type = 'PointSprites';
    /** The points: change this geometry's attributes as you would a THREE.Points'. */
    this.points = geometry;
    this.frustumCulled = false;
    this.userData.noMerge = true;
    this.userData.phys = 'ambient';
    this.sync();
  }

  /** Mirror the points' attributes into the quad as per-instance attributes, and draw as many as there are. */
  sync() {
    const src = this.points;
    const quad = this.geometry;
    for (const name in src.attributes) {
      const a = src.attributes[name];
      const key = instName(name);
      let m = quad.getAttribute(key);
      if (!m || m.array !== a.array || m.itemSize !== a.itemSize) {
        m = new THREE.InstancedBufferAttribute(a.array, a.itemSize, a.normalized);
        m.setUsage(THREE.DynamicDrawUsage); m.needsUpdate = true; // sent again only when marked again (renderer.js, installSendOnChange)
        m.srcVersion = a.version;
        quad.setAttribute(key, m);
      } else if (m.srcVersion !== a.version) {
        m.srcVersion = a.version;
        m.needsUpdate = true;
      }
    }
    const n = src.getAttribute('position')?.count ?? 0;
    const dr = src.drawRange;
    quad.instanceCount = Math.max(0, Math.min(n - dr.start, dr.count));
    for (const mat of Array.isArray(this.material) ? this.material : [this.material]) installSprite(mat, src);
  }

  onBeforeRender() { this.sync(); }

  raycast() {}
  copy(source, recursive) {
    super.copy(source, recursive);
    this.points = source.points;
    return this;
  }
  dispose() { this.points.dispose?.(); this.geometry.dispose(); }
}

/** True for anything drawn as points: a PointSprites, or a stray THREE.Points. */
export const isPointsLike = o => !!(o && (o.isPointSprites || o.isPoints));
