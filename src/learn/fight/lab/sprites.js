/**
 * sprites.js — Makes the pixel bodies of 3D Off from the 3D ones: every part of a body drawn from the front on its own, small, outlined, and laid
 * in one picture. Run by `tools/foe-forge/sprites.mjs`; `pixel-body.js` hangs the parts back together and moves them with the same `Motion`.
 */
import * as THREE from 'three';
import { createRendererNow } from '../../../three/gpu/renderer.js';
import { loadBody, Body3D } from '../body3d.js';
import { loadFoe, Foe3D, LIGHTS } from '../../chamber/foe3d.js';
import { Pose } from '../pose.js';

const PPM = 30, FINE = 5;   // pixels to a metre in the sprite, and how many samples across each

export async function makeSprites(id) {
  const chamber = !(await (await fetch(`/foes/${id}/body.json`)).json()).kind; const r = createRendererNow({ toneMapping: THREE.ACESFilmicToneMapping, antialias: true, alpha: true, forceWebGL: true }); await r.ready; r.toneMappingExposure = chamber ? 1.5 : 1.15; r.setClearColor(0x000000, 0); r.setPixelRatio(1);
  const scene = new THREE.Scene(), group = new THREE.Group(); scene.add(group); let parts, meshes, marks, box;
  const dome = document.createElement('canvas'); dome.width = 256; dome.height = 128; const d = dome.getContext('2d'), g = d.createLinearGradient(0, 0, 0, 128); for (const [k, v] of [[0, '#8fa2b4'], [0.45, '#d8d2c4'], [0.52, '#8d8272'], [1, '#40382e']]) g.addColorStop(k, v); d.fillStyle = g; d.fillRect(0, 0, 256, 128); const sky = new THREE.CanvasTexture(dome); sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace; scene.environment = sky; scene.environmentIntensity = 0.75; const sun = new THREE.DirectionalLight(0xffe6c4, 2.8); sun.position.set(-5, 9, 7); const rim = new THREE.DirectionalLight(0xbfd0e6, 1.2); rim.position.set(6, 3, -4); scene.add(sun, rim);
  let own; if (chamber) { const f = await loadFoe(id); own = new Foe3D(f, { shed: [], calm: true }); own.group.matrix.identity(); own.back.visible = false; group.add(own.group); parts = own.motion.parts; meshes = own.mesh; meshes.get('ground').visible = false; own.u.scale.value = 1; own.u.lit.value = 1.5; box = f.body.box; marks = null; } else { const f = await loadBody(id); own = new Body3D(f, { scale: 1 }); group.add(own.group); parts = own.pose.parts; meshes = new Map(own.meshes.map(m => [m.userData.part, m])); box = f.body.box; marks = own.marks; }
  const pose = new Pose(parts), pad = 0.2, x0 = box[0][0] - pad, x1 = box[1][0] + pad, y0 = -0.15, y1 = box[1][1] + pad, W = Math.ceil((x1 - x0) * PPM), H = Math.ceil((y1 - y0) * PPM); r.setSize(W * FINE, H * FINE, false);
  // A little above, so the top of it is seen: the slant is small enough for the parts to be moved as flat pictures.
  const cam = new THREE.OrthographicCamera(x0, x0 + W / PPM, y0 + H / PPM, y0, 0.1, 40); cam.position.set(0, 0, 14); cam.updateMatrixWorld(true); if (chamber) LIGHTS.forEach((L, k) => own.u.lights[k].value.set(...L.at).applyMatrix4(cam.matrixWorldInverse));
  const out = [], big = document.createElement('canvas'); big.width = W * FINE; big.height = H * FINE; const bg = big.getContext('2d', { willReadFrequently: true }); await r.compileAsync(scene, cam); r.render(scene, cam); await new Promise(q => setTimeout(q, 300));
  for (const p of pose.parts) {
    const m = meshes.get(p.name); if (!m) continue; for (const [n, q] of meshes) q.visible = n === p.name; for (let k = 0; k < 2; k++) r.render(scene, cam); bg.clearRect(0, 0, big.width, big.height); bg.drawImage(r.domElement, 0, 0); const s = bg.getImageData(0, 0, big.width, big.height).data, px = new Uint8ClampedArray(W * H * 4); let a0 = W, a1 = -1, b0 = H, b1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = [0, 0, 0], a = 0; for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) { const o = ((y * FINE + j) * W * FINE + x * FINE + i) * 4, al = s[o + 3] / 255; a += al; for (let k = 0; k < 3; k++) c[k] += s[o + k] * al; } if (a < FINE * FINE * 0.42) continue; const o = (y * W + x) * 4; const th = ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.7; const v = c.map(q => q / a), L = Math.max(1, v[0] * 0.3 + v[1] * 0.55 + v[2] * 0.15), step = 21, L2 = Math.max(9, Math.round((L * 1.12 + 4) / step + th) * step); for (let k = 0; k < 3; k++) px[o + k] = Math.min(255, (v[k] * 1.18 - L * 0.18) * L2 / L); px[o + 3] = 255; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
    if (a1 < 0) continue; a0 = Math.max(0, a0 - 1); b0 = Math.max(0, b0 - 1); a1 = Math.min(W - 1, a1 + 1); b1 = Math.min(H - 1, b1 + 1); const w = a1 - a0 + 1, h = b1 - b0 + 1, im = new ImageData(w, h), at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + a0, Y = y + b0, o = (y * w + x) * 4, q = (Y * W + X) * 4; if (at(X, Y)) { for (let k = 0; k < 4; k++) im.data[o + k] = px[q + k]; } else if (at(X - 1, Y) || at(X + 1, Y) || at(X, Y - 1) || at(X, Y + 1)) { im.data[o] = 12; im.data[o + 1] = 9; im.data[o + 2] = 8; im.data[o + 3] = 255; } }
    out.push({ name: p.name, parent: p.parent || null, pivot: p.pivot, mid: p.mid, w, h, x: x0 + a0 / PPM, y: y0 + (H - b0) / PPM, z: p.pivot[2] + p.mid[2], im });
  }
  // Pack them in rows, tallest first.
  const sheet = 256; let x = 0, y = 0, row = 0; for (const o of [...out].sort((a, b) => b.h - a.h)) { if (x + o.w > sheet) { x = 0; y += row; row = 0; } o.sx = x; o.sy = y; x += o.w; row = Math.max(row, o.h); } const c = document.createElement('canvas'); c.width = sheet; c.height = y + row; const cg = c.getContext('2d'); for (const o of out) cg.putImageData(o.im, o.sx, o.sy);
  const n = v => Math.round(v * 1000) / 1000; const meta = { ppm: PPM, height: n(box[1][1]), parts: out.map(({ im, ...o }) => ({ name: o.name, parent: o.parent, pivot: o.pivot.map(n), mid: o.mid.map(n), at: [o.sx, o.sy, o.w, o.h], x: n(o.x), y: n(o.y), z: n(o.z) })), ...(marks ? { marks } : {}) }; own.dispose(); r.dispose(); return { png: c.toDataURL('image/png').split(',')[1], meta };
}
