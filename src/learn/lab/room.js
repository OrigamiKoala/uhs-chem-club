/**
 * lab/room.js — The room the bench stands in, as light: a tiled wall behind, a black resin worktop, a tall window to the left and strip lamps above.
 *
 * `room(from, dir)` is TSL: the color a ray sees. The wall is drawn with it, glass mirrors it, and liquid bends it (`glass.js`), so a flask of water turns the tiles behind it upside
 * down as a real one does. Centimeters throughout; the scene itself is in meters.
 */
import * as THREE from 'three';
import { Fn, vec2, vec3, float, mix, smoothstep, step, abs, min, max, select, texture, clamp, exp, fract } from 'three/tsl';
import { loadImageTexture } from '../../three/materials/image-texture.js';

export const WALL = -34; export const SIDE = { left: -210, right: 240, top: 250, front: 330 };
const held = new Map();
/** One picture, shared by everything that wears it, standing in as one texel until it comes. */
export function picture(url, repeat = true) {
  if (held.has(url)) return held.get(url); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = url.includes('_n.') ? 'rgb(128,128,140)' : '#a8a49b'; g.fillRect(0, 0, 1, 1); const t = new THREE.Texture(c);
  const set = q => { q.colorSpace = url.includes('_n.') ? THREE.NoColorSpace : THREE.SRGBColorSpace; q.wrapS = q.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; q.generateMipmaps = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.magFilter = THREE.LinearFilter; q.anisotropy = 4; q.needsUpdate = true; return q; };
  set(t); t.userData.ready = new Promise(done => loadImageTexture(url, q => { t.dispose(); t.source = q.source; t.flipY = q.flipY; t.needsUpdate = true; done(); }, () => done())); held.set(url, t); return t;
}
export const pictures = () => Promise.all([...held.values()].map(t => t.userData.ready));

const TILES = '/textures/brinewire/real/glazed_c.jpg'; const TILES_N = '/textures/brinewire/real/glazed_n.jpg'; const TOP = '/textures/cinderhalo/real/floor_c.jpg';
const SUN = vec3(1.0, 0.965, 0.9);

/** Daylight on the wall at (x, y): from the window on the left, falling off to the right, with the strip lamps over it and the bench's own shade at its foot. */
const wallLight = Fn(([x, y]) => {
  const day = exp(abs(x.add(95)).div(-85)).mul(0.9); const lamp = smoothstep(0, 130, y).mul(0.24).add(0.17); const foot = smoothstep(-2, 16, y).mul(0.35).add(0.65);
  return SUN.mul(day).add(vec3(0.94, 0.97, 1).mul(lamp)).mul(foot);
});
/** The wall's tiles, `blur` mip levels out of focus. */
const tiles = (p, blur) => texture(picture(TILES), p.div(127)).bias(blur).rgb.mul(0.86);
export const wallColor = Fn(([p, blur]) => tiles(p.xy, blur).mul(wallLight(p.x, p.y)));
const topColor = Fn(([p]) => { const l = exp(abs(p.x.add(70)).div(-120)).mul(0.5).add(0.5); return texture(picture(TOP), p.xz.div(90)).bias(1).rgb.mul(vec3(0.105, 0.108, 0.115)).mul(l).add(vec3(0.02)); });

/** The left wall: a window of eight panes with a deep frame, a bright sky in it. */
const left = Fn(([y, z]) => {
  const u = z.add(40).div(150); const v = y.sub(18).div(170); const inside = step(0, u).mul(step(u, 1)).mul(step(0, v)).mul(step(v, 1)); const bars = smoothstep(0.03, 0.05, abs(fract(u.mul(3)).sub(0.5)).mul(-1).add(0.5)).mul(smoothstep(0.02, 0.035, abs(fract(v.mul(3)).sub(0.5)).mul(-1).add(0.5)));
  const sky = mix(vec3(3.2, 3.4, 3.6), vec3(5.2, 5.5, 6.0), smoothstep(0, 1, v)); return mix(vec3(0.3, 0.29, 0.27), mix(vec3(0.42, 0.4, 0.37), sky, bars), inside);
});
const ceiling = Fn(([x, z]) => { const a = smoothstep(9, 7, abs(z.sub(40))).mul(smoothstep(75, 73, abs(x.add(0)))); const b = smoothstep(9, 7, abs(z.sub(150))).mul(smoothstep(75, 73, abs(x))); return mix(vec3(0.34, 0.33, 0.31), vec3(6.4, 6.6, 6.5), max(a, b)); });

export const room = Fn(([o, d]) => {
  const e = 1e-4; const dx = select(abs(d.x).lessThan(e), float(e), d.x); const dy = select(abs(d.y).lessThan(e), float(e), d.y); const dz = select(abs(d.z).lessThan(e), float(e), d.z);
  const tx = select(dx.greaterThan(0), float(SIDE.right), float(SIDE.left)).sub(o.x).div(dx); const ty = select(dy.greaterThan(0), float(SIDE.top), float(0)).sub(o.y).div(dy); const tz = select(dz.greaterThan(0), float(SIDE.front), float(WALL)).sub(o.z).div(dz); const t = max(min(tx, min(ty, tz)), 0).toVar(); const p = o.add(d.mul(t)).toVar();
  const far = vec3(0.2, 0.195, 0.185).mul(smoothstep(0, 90, p.y).mul(0.8).add(0.35)); const onTop = topColor(p); const floor = select(p.z.greaterThan(30), vec3(0.11, 0.105, 0.1), onTop);
  const sideC = select(dx.greaterThan(0), far.mul(1.25), left(p.y, p.z)); const upC = select(dy.greaterThan(0), ceiling(p.x, p.z), floor); const depthC = select(dz.greaterThan(0), far, wallColor(vec3(p.xy, 0), float(1.6)));
  return select(tx.lessThanEqual(min(ty, tz)), sideC, select(ty.lessThanEqual(tz), upC, depthC));
});
export { clamp, vec2, TILES_N };
