/**
 * starfield.js — Deep-space sky: stars on a distant shell plus a faint galactic band.
 *
 * Stars sit well beyond every planet so they can never draw in front of one. Sizes are
 * in screen pixels (no perspective), drawn from a steep magnitude distribution: thousands
 * of pinpricks, a handful of bright ones. Colours follow stellar temperature, muted.
 */

import * as THREE from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  Fn, Loop, uniform, varying, float, vec3, vec4, dot, exp, fract, floor, mix, smoothstep, normalize, positionLocal
} from 'three/tsl';
import { PointSprites, pointAttribute, pointClip, pointCoord } from '../gpu/points.js';

const bandHash = Fn(([p_immutable]) => {
  const p = vec3(fract(vec3(p_immutable).mul(0.3183099).add(0.1))).mul(17.0).toVar();
  return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z)));
}).setLayout({ name: 'bandHash', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

const bandNoise = Fn(([x_immutable]) => {
  const x = vec3(x_immutable);
  const i = floor(x);
  const f0 = fract(x);
  const f = f0.mul(f0).mul(f0.mul(-2.0).add(3.0));
  return mix(
    mix(mix(bandHash(i), bandHash(i.add(vec3(1, 0, 0))), f.x), mix(bandHash(i.add(vec3(0, 1, 0))), bandHash(i.add(vec3(1, 1, 0))), f.x), f.y),
    mix(mix(bandHash(i.add(vec3(0, 0, 1))), bandHash(i.add(vec3(1, 0, 1))), f.x), mix(bandHash(i.add(vec3(0, 1, 1))), bandHash(i.add(vec3(1, 1, 1))), f.x), f.y),
    f.z);
}).setLayout({ name: 'bandNoise', type: 'float', inputs: [{ name: 'x', type: 'vec3' }] });

const bandFbm = Fn(([p_immutable]) => {
  const p = vec3(p_immutable).toVar();
  const s = float(0.0).toVar();
  const a = float(0.5).toVar();
  Loop(5, () => { s.addAssign(a.mul(bandNoise(p))); p.mulAssign(2.1); a.mulAssign(0.5); });
  return s;
}).setLayout({ name: 'bandFbm', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

// Temperature classes, weighted roughly by how they appear to the eye.
const STAR_CLASSES = [
  { color: '#aebfdc', weight: 0.14 }, // hot blue-white
  { color: '#dfe4ee', weight: 0.34 }, // white
  { color: '#f3ead8', weight: 0.3 },  // yellow-white
  { color: '#ecd2a6', weight: 0.15 }, // sand-gold
  { color: '#e0b48a', weight: 0.07 }  // cool orange
];

// Tilt of the galactic plane across the sky.
const GALAXY_NORMAL = new THREE.Vector3(0.35, 0.82, 0.45).normalize();

function pickClass() {
  let r = Math.random();
  for (const c of STAR_CLASSES) {
    if ((r -= c.weight) <= 0) return c;
  }
  return STAR_CLASSES[0];
}

function gaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

export function createStarfield(count = 8000, radius = 600) {
  const group = new THREE.Group();

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const dir = new THREE.Vector3();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    dir.randomDirection();
    // About 40% of stars crowd toward the galactic plane.
    if (Math.random() < 0.4) {
      const off = dir.dot(GALAXY_NORMAL);
      dir.addScaledVector(GALAXY_NORMAL, -off + gaussian() * 0.08).normalize();
    }
    const r = radius * (1 + Math.random() * 0.25);
    positions[i * 3] = dir.x * r;
    positions[i * 3 + 1] = dir.y * r;
    positions[i * 3 + 2] = dir.z * r;

    // Brightness ~ power law: most stars barely resolve.
    const m = Math.pow(Math.random(), 7);
    sizes[i] = 0.9 + m * 3.2;
    const intensity = 0.35 + 0.65 * Math.min(1, m * 3 + Math.random() * 0.35);

    color.set(pickClass().color).multiplyScalar(intensity);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  // Sizes in framebuffer pixels (no perspective), as gl_PointSize drew them. Colour-space converted, never tone mapped.
  const starMaterial = new NodeMaterial();
  Object.assign(starMaterial, {
    name: 'stars', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    fog: false, lights: false
  });
  const uPixelRatio = uniform(Math.min(window.devicePixelRatio || 1, 2));
  // uFade: the voyage dims the stars as the ship drops into a sky (1 everywhere else).
  const uFade = uniform(1);
  starMaterial.uniforms = { uPixelRatio, uFade };
  starMaterial.vertexNode = pointClip(pointAttribute('position', 'vec3'), pointAttribute('size', 'float').mul(uPixelRatio));
  const vColor = varying(pointAttribute('color', 'vec3'), 'vStarColor');
  starMaterial.fragmentNode = Fn(() => {
    const d = pointCoord().sub(0.5);
    const r2 = dot(d, d).mul(4.0);
    const a = exp(r2.mul(-3.5)).toVar();
    a.lessThan(0.02).discard();
    return vec4(vColor.mul(a).mul(uFade), 1.0);
  })();
  group.add(new PointSprites(geometry, starMaterial));

  // Unresolved starlight and dust lanes along the galactic plane. Very dim on purpose.
  const bandMaterial = new NodeMaterial();
  Object.assign(bandMaterial, {
    name: 'galactic-band', side: THREE.BackSide, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, fog: false, lights: false
  });
  const uNormal = uniform(GALAXY_NORMAL);
  bandMaterial.uniforms = { uNormal };
  const vDir = varying(normalize(positionLocal), 'vBandDir');
  bandMaterial.fragmentNode = Fn(() => {
    const d = normalize(vDir).toVar();
    const lat = dot(d, uNormal).toVar();
    const cloud = bandFbm(d.mul(6.0)).toVar();
    const bw = lat.div(cloud.mul(0.06).add(0.13));
    const cw = lat.div(0.05);
    const band = exp(bw.mul(bw).negate());
    const core = exp(cw.mul(cw).negate());
    const lanes = smoothstep(0.42, 0.62, bandFbm(d.mul(11.0).add(4.0))).mul(core);
    const glow = band.mul(cloud.mul(0.65).add(0.35)).mul(float(1.0).sub(lanes.mul(0.85)));
    const col = mix(vec3(0.55, 0.58, 0.66), vec3(0.78, 0.7, 0.58), cloud);
    return vec4(col.mul(glow).mul(0.045), 1.0);
  })();
  const band = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.4, 48, 24), bandMaterial);
  band.renderOrder = -1;
  group.add(band);

  return group;
}
