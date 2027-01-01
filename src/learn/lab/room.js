/**
 * lab/room.js — The room the bench stands in, as light: a tiled wall behind, a black resin worktop, a tall window to the left and strip lamps above.
 *
 * `room(from, dir)` is TSL: the color a ray sees. The wall is drawn with it, glass mirrors it, and liquid bends it (`glass.js`), so a flask of water turns the tiles behind it upside
 * down as a real one does. Centimeters throughout; the scene itself is in meters.
 */
import * as THREE from 'three';
import { Fn, vec2, vec3, float, mix, smoothstep, step, abs, min, max, select, texture, clamp, exp, fract, floor, sin, uniform } from 'three/tsl';
import { loadImageTexture } from '../../three/materials/image-texture.js';

export const WALL = -34; export const SIDE = { left: -210, right: 240, top: 250, front: 330 };
const held = new Map();
/** One picture, shared by everything that wears it, standing in as one texel until it comes. */
export function picture(url, repeat = true) {
  if (held.has(url)) return held.get(url); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = url.includes('_n.') ? 'rgb(128,128,140)' : '#a8a49b'; g.fillRect(0, 0, 1, 1); const t = new THREE.Texture(c);
  const set = q => { q.colorSpace = url.includes('_n.') ? THREE.NoColorSpace : THREE.SRGBColorSpace; q.wrapS = q.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; q.generateMipmaps = true; q.minFilter = THREE.LinearMipmapLinearFilter; q.magFilter = THREE.LinearFilter; q.anisotropy = 4; q.needsUpdate = true; return q; };
  set(t); t.userData.keep = true; /* the ship's housekeeping leaves it be (gpu/shared-textures.js `free`) */ t.userData.ready = new Promise(done => loadImageTexture(url, q => { t.dispose(); t.source = q.source; t.flipY = q.flipY; t.needsUpdate = true; done(); }, () => done())); held.set(url, t); return t;
}
export const pictures = () => Promise.all([...held.values()].map(t => t.userData.ready));

const TOP = '/textures/cinderhalo/real/floor_c.jpg';
const SUN = vec3(1.0, 0.965, 0.9);

/** The shelves, for the shade they throw: each (middle x, half width, height of its underside, depth from the wall); a half width of nought is no shelf. */
export const shelves = [uniform(new THREE.Vector4(0, 0, 25.2, 16)), uniform(new THREE.Vector4(0, 0, 48.2, 16))];
/** How much of the window a shelf hides from the wall at (x, y): all of it close under the board, less and less farther down, and softer at the ends the farther down one looks. */
const shadeOf = (s, x, y) => { const down = s.z.sub(y); const slope = down.div(s.w); const soft = max(down, 0).mul(0.35).add(0.6); const along = x.sub(s.x).sub(down.mul(0.35)); return smoothstep(0, 0.5, down).mul(float(1).sub(smoothstep(0.1, 2.1, slope))).mul(smoothstep(s.y.negate().sub(soft), s.y.negate().add(soft), along)).mul(float(1).sub(smoothstep(s.y.sub(soft), s.y.add(soft), along))).mul(step(0.5, s.y)); };
/** Daylight on the wall at (x, y): from the window on the left, falling off to the right, with the strip lamps over it, what the shelves keep off, and the bench's own shade at its foot. */
const wallLight = Fn(([x, y]) => {
  const day = exp(abs(x.add(95)).div(-130)).mul(0.78); const lamp = smoothstep(0, 130, y).mul(0.14).add(0.3); const foot = smoothstep(-1, 9, y).mul(0.3).add(0.7); const shade = max(shadeOf(shelves[0], x, y), shadeOf(shelves[1], x, y));
  return SUN.mul(day).mul(float(1).sub(shade.mul(0.62))).add(vec3(0.94, 0.97, 1).mul(lamp).mul(float(1).sub(shade.mul(0.3)))).mul(foot);
});
/**
 * White glazed tiles, 15 by 7.5 cm in a running bond, worked out and not photographed: a photograph of a wall this near is a few dots to the centimeter, and was a blur
 * behind the glass. `soft` is how many centimeters an edge is spread over: a pixel's width on the wall itself, more where it is seen through a flask.
 */
const TILE = vec2(15, 7.5); const JOINT = 0.13;
export const tileAt = Fn(([p]) => { const row = floor(p.y.div(TILE.y)); const u = p.x.div(TILE.x).add(fract(row.mul(0.5)).mul(1)); return vec3(fract(u).sub(0.5).mul(TILE.x), fract(p.y.div(TILE.y)).sub(0.5).mul(TILE.y), fract(sin(floor(u).mul(127.1).add(row.mul(311.7))).mul(437.585))); });
export const wallColor = Fn(([p, soft]) => {
  const t = tileAt(p.xy).toVar(); const gap = min(TILE.x.mul(0.5).sub(abs(t.x)), TILE.y.mul(0.5).sub(abs(t.y))).toVar(); const on = smoothstep(float(JOINT).sub(soft), float(JOINT).add(soft), gap);
  // The glaze runs thin over the pressed edge: a light line along the top of a tile and a dark one along its foot.
  const edge = float(1).sub(smoothstep(0.1, 0.42, gap.sub(JOINT))).mul(0.1); const lip = edge.mul(smoothstep(2.6, 3.5, t.y).sub(smoothstep(-2.6, -3.5, t.y)));
  const glaze = vec3(0.5, 0.5, 0.475).mul(t.z.mul(0.075).add(0.945)).mul(lip.add(1)); return mix(vec3(0.235, 0.225, 0.205), glaze, on).mul(wallLight(p.x, p.y));
});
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
  const sideC = select(dx.greaterThan(0), far.mul(1.25), left(p.y, p.z)); const upC = select(dy.greaterThan(0), ceiling(p.x, p.z), floor); const depthC = select(dz.greaterThan(0), far, wallColor(vec3(p.xy, 0), float(0.16)));
  return select(tx.lessThanEqual(min(ty, tz)), sideC, select(ty.lessThanEqual(tz), upC, depthC));
});
export { clamp, vec2 };
