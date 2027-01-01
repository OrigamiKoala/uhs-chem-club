/** avalon-studio.js — the page half of `tools/avalon-views.mjs`: one ship at a time on a plain floor in plain daylight. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createRendererNow } from '/src/three/gpu/renderer.js';
import { buildShipExterior, DECK_CLEARANCE } from '/src/three/ship-exterior.js';
import { buildShip, SOLID_STRIDE } from '/src/landing/build.js';

const MAKE = {
  /** The Avalon of the worlds and the voyage. */
  world: () => { const s = buildShipExterior(null); s.group.userData.floor = -DECK_CLEARANCE; return s.group; },
  /** The landing page's, out of its own triangles. */
  landing: () => {
    const v = buildShip(); for (let i = 0; i < v.length; i += SOLID_STRIDE) for (let k = 6; k < 9; k++) v[i + k] **= 2.2; // painted in sRGB
    const b = new THREE.InterleavedBuffer(v, SOLID_STRIDE), g = new THREE.BufferGeometry();
    for (const [k, n, at] of [['position', 3, 0], ['normal', 3, 3], ['color', 3, 6]]) g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, n, at));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true;
    const e = new THREE.Group(); e.add(m); e.userData.floor = -DECK_CLEARANCE; return e;
  },
  /** The survey craft parked on Erebus. */
  lander: async () => { const { buildLander } = await import('/src/three/erebus/lander.js'), g = new THREE.Group(); g.add(buildLander({}).group); g.userData.floor = 0; return g; }
};

let renderer, env; const made = {};
window.avalonStudio = async (what, view, W, H) => {
  if (!renderer) {
    const canvas = document.createElement('canvas'); document.body.append(canvas);
    renderer = createRendererNow({ canvas, antialias: true }); await renderer.init?.(); renderer.setSize(W, H); renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
    env = new RoomEnvironment();
  }
  made[what] ||= await MAKE[what]();
  const ship = made[what], scene = new THREE.Scene(), floor = ship.userData.floor;
  scene.background = new THREE.Color('#9aa3ab'); scene.add(new THREE.HemisphereLight('#dfe8f2', '#8c7f6c', 2.2), ship);
  const sun = new THREE.DirectionalLight('#fff1dc', 3.4); sun.position.set(...(view.sun || [Math.sign(view.eye[0] || 1) * 26, 40, 22])); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 120 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; scene.add(sun);
  if (view.eye[1] > floor) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#8f8a80', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = floor; ground.receiveShadow = true; scene.add(ground);
    // Somebody 1.75 m tall, for the size of it.
    const who = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.27, 6, 14), new THREE.MeshStandardMaterial({ color: '#c8742a', roughness: 0.9 })); who.position.set(...(view.who || [11.5, 0, -6.6])); who.position.y = floor + 0.875; who.castShadow = true; scene.add(who);
  }
  const w = view.flat, cam = w ? new THREE.OrthographicCamera(-w / 2, w / 2, w / 2 * H / W, -w / 2 * H / W, 0.1, 400) : new THREE.PerspectiveCamera(36, W / H, 0.1, 800);
  cam.up.set(...(view.up || [0, 1, 0])); cam.position.set(...view.eye); cam.lookAt(...view.at); cam.updateMatrixWorld();
  // Shaders and painted pictures arrive over the first frames.
  for (let i = 0; i < 40; i++) { await renderer.renderAsync?.(scene, cam) ?? renderer.render(scene, cam); await new Promise(r => setTimeout(r, 40)); }
};
