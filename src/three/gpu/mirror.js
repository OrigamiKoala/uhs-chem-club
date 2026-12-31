/**
 * gpu/mirror.js — a level mirror: the scene as it is seen in a still, flat surface at one height (Thornmere's tar).
 *
 * The scene is drawn a second time from the eye's own mirror image under the surface, cut off at the surface (Lengyel's oblique near plane, as
 * three's ReflectorNode does it), into a smaller picture kept linear. A surface reads it by its own place in the world:
 *
 *   const mirror = new LevelMirror({ y, scale, hide });
 *   scene.userData.beforeDraw = (renderer, camera) => mirror.draw(renderer, scene, camera);
 *   mirror.light(offset, level)      TSL: the reflected light at this pixel, moved by `offset` (a ripple), `level` blurring it (each step halves it)
 *
 * Not three's own `reflector()`: that one draws from inside the frame's own draw, at the pass's targets and occlusion context, and cannot be
 * told what to leave out or how often to run.
 */

import * as THREE from 'three';
import { texture, uniform, positionWorld, cameraPosition, vec2, vec4 } from 'three/tsl';
import { WebGPUCoordinateSystem } from 'three';
import { CubeRenderTarget, PMREMGenerator } from 'three/webgpu';
import { undissolved } from '../dissolve.js';
import { markPacedTarget, drawsSettled, warmCompile } from './renderer.js';

const _size = new THREE.Vector2(), _q = new THREE.Vector4(), _clip = new THREE.Vector4(), _plane = new THREE.Plane(), _up = new THREE.Vector3(0, 1, 0);
const _pos = new THREE.Vector3(), _dir = new THREE.Vector3(), _look = new THREE.Vector3(), _frustum = new THREE.Frustum(), _mat = new THREE.Matrix4(), _ball = new THREE.Sphere(), _way = new THREE.Box3();

/**
 * Whether any of `ways` ({ minX, maxX, minY, maxY, minZ, maxZ }: a room's doorway) is in the camera's view. Indoors a mirror out of doors shows
 * only through one, and is drawn while it does: left at its last picture, the water beyond a door went dull and then jumped as the player stepped out.
 */
export function wayInView(camera, ways) {
  camera.updateMatrixWorld();
  _frustum.setFromProjectionMatrix(_mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
  return ways.some(w => _frustum.intersectsBox(_way.set(_look.set(w.minX, w.minY, w.minZ), _dir.set(w.maxX, w.maxY, w.maxZ))));
}

export class LevelMirror {
  /** `y` the surface's height; `scale` the picture's size against the screen's; `hide()` the objects left out (always the surface itself); `within` a Box3 that must be in view for it to be drawn. */
  constructor({ y = 0, scale = 0.5, hide = () => [], within = null, every = 1, least = 0 } = {}) {
    Object.assign(this, { y, scale, hide, within, every, least, frame: 0 });
    this.target = new THREE.RenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 0 });
    this.target.texture.name = 'level-mirror';
    markPacedTarget(this.target);
    this.camera = new THREE.PerspectiveCamera();
    // What a surface reads while the mirror itself is being drawn (a puddle seen in the lake): a picture cannot be read and drawn into at once.
    this.dull = new THREE.DataTexture(new Uint8Array([150, 156, 166, 255]), 1, 1); this.dull.magFilter = this.dull.minFilter = THREE.LinearFilter; this.dull.needsUpdate = true;
    this.node = texture(this.target.texture);
    this.seenBy = uniform(new THREE.Matrix4()); // the view the picture was drawn from
    this.level = uniform(y);
  }

  /**
   * The picture is read where the line of sight meets the surface, as the mirrored eye saw that spot when it was drawn: so one that is a frame
   * old still lies still on the water while the player turns, and it need not be drawn again for every frame.
   */
  light(offset = vec2(0), level = 0) {
    const ray = positionWorld.sub(cameraPosition), spot = cameraPosition.add(ray.mul(this.level.sub(cameraPosition.y).div(ray.y.min(-1e-4))));
    const c = this.seenBy.mul(vec4(spot.x, this.level, spot.z, 1)), at = vec2(c.x.div(c.w).mul(0.5).add(0.5), c.y.div(c.w).mul(-0.5).add(0.5));
    return this.node.sample(at.add(offset).clamp(0.002, 0.998)).level(level).rgb;
  }

  /** What would be a few dots in the picture: left out, looked for again now and then. */
  specks(scene) {
    if (this.dots && this.frame % 24) return this.dots;
    this.dots = [];
    const walk = o => {
      if (!o.visible) return;
      if (o.isMesh && !o.isInstancedMesh && o.geometry) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const s = _ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        if (s.radius < this.least * _pos.distanceTo(s.center)) this.dots.push(o);
      }
      for (const k of o.children) walk(k);
    };
    walk(scene);
    return this.dots;
  }

  /** Bind the picture as `draw` does, for shaders to be built for it (`warmCompile`'s `into`); returns what puts everything back. */
  enter(renderer) {
    const rt = renderer.getRenderTarget(), mrt = renderer.getMRT(), ctx = renderer.contextNode;
    this.node.value = this.dull;
    renderer.setMRT(null);
    if (renderer.userData?.defaultContextNode) renderer.contextNode = renderer.userData.defaultContextNode;
    renderer.setRenderTarget(this.target);
    return () => {
      this.node.value = this.target.texture;
      renderer.setRenderTarget(rt);
      renderer.setMRT(mrt);
      renderer.contextNode = ctx;
    };
  }

  /**
   * Build what this mirror shows before it is looked at. Its picture is a build of its own (another target, no post effects), and was only made
   * when water first came into view: the reflection then filled in over a couple of seconds, a ship and a roof at a time.
   */
  warm(renderer, scene, camera, opts = {}) { return warmCompile(renderer, scene, camera, scene, { hidden: true, fading: false, ...opts, into: this }); }

  draw(renderer, scene, camera) {
    if (!renderer || this.drawing) return;
    camera.updateMatrixWorld();
    _pos.setFromMatrixPosition(camera.matrixWorld);
    if (_pos.y <= this.y + 0.02) return;
    if (this.within && !_frustum.setFromProjectionMatrix(_mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem).intersectsBox(this.within)) return;
    if (this.frame++ % this.every) return;

    renderer.getDrawingBufferSize(_size);
    const w = Math.max(16, Math.round(_size.x * this.scale)), h = Math.max(16, Math.round(_size.y * this.scale));
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);

    const v = this.camera;
    v.coordinateSystem = camera.coordinateSystem;
    v.near = camera.near; v.far = camera.far; v.fov = camera.fov; v.aspect = camera.aspect;
    v.layers.mask = camera.layers.mask;
    _dir.set(0, 0, -1).transformDirection(camera.matrixWorld);
    _look.copy(_pos).add(_dir);
    _look.y = 2 * this.y - _look.y;
    v.position.set(_pos.x, 2 * this.y - _pos.y, _pos.z);
    v.up.set(0, 1, 0).transformDirection(camera.matrixWorld);
    v.up.y *= -1;
    v.lookAt(_look);
    v.updateMatrixWorld();
    v.projectionMatrix.copy(camera.projectionMatrix);
    const e = v.projectionMatrix.elements;
    e[8] *= -1; e[12] *= -1;
    // The near plane laid in the surface, so nothing below it is drawn.
    _plane.setFromNormalAndCoplanarPoint(_up, _look.set(0, this.y, 0)).applyMatrix4(v.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    _q.set((Math.sign(_clip.x) + e[8]) / e[0], (Math.sign(_clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    _clip.multiplyScalar(1 / _clip.dot(_q));
    e[2] = _clip.x; e[6] = _clip.y; e[10] = renderer.coordinateSystem === WebGPUCoordinateSystem ? _clip.z : _clip.z + 1; e[14] = _clip.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert();

    // A bench's table is left out: seen from under the water, the bench's own top is in front of it.
    const back = undissolved(), hidden = [...this.hide(), scene.userData.offMirror?.table, ...(this.least ? this.specks(scene) : [])].filter(o => o && o.visible);
    for (const o of hidden) o.visible = false;
    const clear = renderer.autoClear, leave = this.enter(renderer);
    this.drawing = true;
    try {
      renderer.autoClear = true;
      renderer.render(scene, v);
      this.seenBy.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
    } finally {
      leave();
      renderer.autoClear = clear;
      for (const o of hidden) o.visible = true;
      back();
      this.drawing = false;
    }
  }

  dispose() { this.target.dispose(); this.dull.dispose(); }
}

/**
 * The surroundings as they are seen from one place, photographed once into the six faces of a cube: what a polished thing that stands there shows.
 * `draw` takes one face a frame, goes round again until every shader it asked for has been built, and then rests for good (`done`).
 */
export class StillMirror {
  constructor({ at, size = 512, hide = () => [], near = 0.1, far = 700 }) {
    Object.assign(this, { at, hide, face: 0, round: 0, done: false });
    this.target = new CubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    markPacedTarget(this.target);
    this.camera = new THREE.CubeCamera(near, far, this.target);
    this.camera.position.copy(at);
  }

  /** Bind the picture as `draw` does (`warmCompile`'s `into`); returns what puts everything back. */
  enter(renderer) {
    const rt = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel(), mrt = renderer.getMRT(), ctx = renderer.contextNode;
    renderer.setMRT(null);
    if (renderer.userData?.defaultContextNode) renderer.contextNode = renderer.userData.defaultContextNode;
    renderer.setRenderTarget(this.target, this.face, 0);
    return () => { renderer.setRenderTarget(rt, face, level); renderer.setMRT(mrt); renderer.contextNode = ctx; };
  }

  /** Build everything it is about to show: left to the drawing, a few shaders a frame, it went round for seconds. */
  warm(renderer, scene, camera, opts = {}) { return warmCompile(renderer, scene, camera, scene, { hidden: true, fading: false, ...opts, into: this }); }

  /** The finished picture, ready to be an `envMap`. */
  get texture() { return this.blurred?.texture; }

  draw(renderer, scene) {
    if (this.done || !renderer) return false;
    const c = this.camera;
    if (c.coordinateSystem !== renderer.coordinateSystem) { c.coordinateSystem = renderer.coordinateSystem; c.updateCoordinateSystem(); }
    c.updateMatrixWorld(true);
    const back = undissolved(), hidden = this.hide().filter(o => o && o.visible); for (const o of hidden) o.visible = false;
    const clear = renderer.autoClear, leave = this.enter(renderer);
    try {
      renderer.autoClear = true;
      renderer.render(scene, c.children[this.face]);
      // The last face of the last round: blurred for rough surfaces here, between frames (three would do it inside the frame's own pass, at its targets).
      if (this.face === 5 && (this.calm >= 1 && drawsSettled(renderer) || this.round >= 40)) {
        const gen = new PMREMGenerator(renderer); this.blurred = gen.fromCubemap(this.target.texture); gen.dispose(); this.done = true;
      }
    } finally {
      leave(); renderer.autoClear = clear;
      for (const o of hidden) o.visible = true;
      back();
    }
    if (this.done) { this.target.dispose(); return true; }
    if (++this.face < 6) return false;
    this.face = 0; this.round++;
    this.calm = drawsSettled(renderer) ? (this.calm || 0) + 1 : 0;
    return false;
  }

  dispose() { this.target.dispose(); this.blurred?.dispose(); }
}
