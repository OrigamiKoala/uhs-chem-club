/**
 * thornmere/cull.js — What of the trees and the undergrowth is drawn: only what the player could see.
 *
 * All the trees of one kind are one instanced mesh, and so is each plant; the GPU cannot leave out the ones behind the player, so they are left
 * out here, before the frame is drawn. The tar shows the same view upside down, so a thing counts as seen when it, or its image under the tar, is
 * between the sides of the view. The lists are made again only when the eye has turned or moved enough; the sides are opened a little to cover that.
 */

import * as THREE from 'three';
import { TAR_LEVEL } from './site-plan.js';

const _m = new THREE.Matrix4(), _dir = new THREE.Vector3(), _pos = new THREE.Vector3();
const TURN = 0.045, MOVE = 0.8;

export class Sight {
  /** `level`: the height of the mirror (the tar; another world's water). */
  constructor(level = TAR_LEVEL) { this.level = level; this.frustum = new THREE.Frustum(); this.at = new THREE.Vector3(Infinity, 0, 0); this.dir = new THREE.Vector3(); this.fov = 0; this.all = false; }
  /** Look through `camera`. Returns whether the lists have to be made again. */
  look(camera) {
    camera.updateMatrixWorld();
    _pos.setFromMatrixPosition(camera.matrixWorld); _dir.set(0, 0, -1).transformDirection(camera.matrixWorld);
    const wide = camera.fov * 1000 + camera.aspect;
    if (_pos.distanceTo(this.at) < MOVE && _dir.angleTo(this.dir) < TURN && wide === this.fov) return false;
    this.at.copy(_pos); this.dir.copy(_dir); this.fov = wide;
    this.frustum.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, _m.copy(camera.matrixWorld).invert()), camera.coordinateSystem);
    return true;
  }
  /** Is a ball at (x, y, z), or its image in the tar, between the sides of the view? */
  sees(x, y, z, r) {
    if (this.all) return true;
    const d = Math.hypot(x - this.at.x, z - this.at.z), R = r + MOVE + d * (TURN * 1.4);
    return this.within(x, y, z, R) || this.within(x, 2 * this.level - y, z, R);
  }
  within(x, y, z, R) {
    for (let i = 0; i < 4; i++) { const { normal: n, constant } = this.frustum.planes[i]; if (n.x * x + n.y * y + n.z * z + constant < -R) return false; }
    return true;
  }
}

/** An instanced mesh whose list is made afresh as the player turns. What stands in it never moves, so its last frame's places are this frame's (TRAA). */
export function listed(mesh) {
  mesh.instanceMatrix.clone = function () { return this; };
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
  return mesh;
}
export function close(mesh, n) { mesh.count = n; mesh.visible = n > 0; if (n) { mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16); mesh.instanceMatrix.needsUpdate = true; } }
