/**
 * ember/atmosphere.js — Where Ember Reach's sun stands, and the two followers every world with a sky dome shares: the dome keeps to the eye, and the
 * sun's shadow box keeps to the player. The sky, the haze and the light are `air.js`, from a photograph; the painted sky this file used to
 * hold is in /Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/ember-procedural/.
 */

import * as THREE from 'three';

/** Toward the sun: west-south-west, twenty-one degrees up. */
export const EMBER_SUN = new THREE.Vector3(-0.82, 0.39, 0.44).normalize();

/** A dome that follows the eye, so the sky never parallaxes. Takes a position or a camera. */
export function followCamera(dome, eye) {
  const pos = eye?.isVector3 ? eye : eye?.position;
  if (pos) dome.position.copy(pos);
}

const _dir = new THREE.Vector3();
const _snap = new THREE.Vector3();

/**
 * The sun's shadow box follows the player in whole texels, so nothing swims,
 * and reports whether it moved (so the shadow is only re-drawn then).
 */
export function followErShadow(key, focus, step = 0) {
  if (!key.castShadow) return false;
  const cam = key.shadow.camera;
  const texel = (cam.right - cam.left) / key.shadow.mapSize.x;
  const q = Math.max(1, Math.round(step / texel)) * texel;
  _dir.copy(key.position).sub(key.target.position).normalize();
  const right = _snap.set(0, 1, 0).cross(_dir).normalize().clone();
  const up = new THREE.Vector3().copy(_dir).cross(right).normalize();
  const a = Math.round(focus.dot(right) / q) * q;
  const b = Math.round(focus.dot(up) / q) * q;
  const c = Math.round(focus.dot(_dir) / 0.5) * 0.5;
  const target = new THREE.Vector3().copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(_dir, c);
  if (target.equals(key.target.position)) return false;
  key.target.position.copy(target);
  key.position.copy(target).addScaledVector(_dir, 240);
  key.target.updateMatrixWorld();
  return true;
}

