/** lab/shapes.js — Geometry for the lab's 3D bench, in centimeters: glass turned from `ware.js` profiles, the liquid in it, its marks and its labels. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chamferBoxGeometry } from '../../three/kettle/kit.js';

const V2 = (r, y) => new THREE.Vector2(Math.max(1e-3, r), y); const SEG = 56;
/** Points no further apart than `gap`, so a smooth curve is lit smoothly. */
function dense(pts, gap = 0.9) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; const n = Math.min(12, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap))); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; }
/** Twice the area a profile closes with its axis: above nought when it runs up the outside, which is the way a lathe has to be told it. */
export const windsUp = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const [r, y] = pts[i]; const [r2, y2] = pts[(i + 1) % pts.length]; a += r * y2 - r2 * y; } return a >= 0; };
/** A profile turned round its axis. One listed from the top down is turned about: left so, its skin faced inward, and a cap showed the inside of its own far side. */
export const lathe = (pts, seg = SEG) => new THREE.LatheGeometry((windsUp(pts) ? pts : [...pts].reverse()).map(p => V2(...p)), seg);
/** The same profile as a smooth curve through its points, for things blown or molded round. */
export const rounded = (pts, n = 40) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n).map(p => [Math.max(0.01, p.x), p.y]);

/** The glass of a vessel: outside, over the lip, and down the inside. */
export function shell(w) {
  const lip = [[w.rim - w.wall * 0.15, w.h + w.wall * 0.3], [Math.max(0.02, w.rim - w.wall * 0.8), w.h + w.wall * 0.2]]; const up = dense(w.outer); const down = dense(w.inner.slice().reverse().filter(p => p[0] > 0 || p === w.inner[0])); const g = [lathe([...up, ...lip, ...down])];
  if (w.kind === 'cylinder') g.push(lathe([[0.02, 0], [w.foot / 2 + w.R * 0.5, 0], [w.foot / 2 + w.R * 0.52, 0.22], [w.R * 0.9, 0.62], [w.R * 0.7, 0.75]], 6));
  if (w.spout) { // a pinch of the lip, drawn out to the left
    const p = g[0].attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i); const near = Math.max(0, (y - (w.h - 0.9)) / 0.9); if (!near) continue; const a = Math.atan2(z, -x); const k = near * near * Math.exp(-((a / 0.3) ** 2)); p.setX(i, x * (1 + k * w.spout / w.R * 0.7)); p.setY(i, y - k * 0.12); } g[0].computeVertexNormals();
  }
  if (w.arm) { const t = new THREE.CylinderGeometry(0.42, 0.5, 3, 18, 1, true); t.rotateZ(Math.PI / 2 + 0.16); t.translate(w.R * 0.46 + 1.6, w.h - 2.6, 0); g.push(t); }
  return merged(g);
}
export function merged(list) { const flat = list.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; }); return flat.length === 1 ? flat[0] : mergeGeometries(flat); }

/** Liquid between two volumes of a vessel, its surface curved up where it meets the glass. */
export function liquid(w, from, to) {
  const y0 = w.levelOf(from); const y1 = w.levelOf(to); const pts = []; const n = 26; const eps = 0.985; const r1 = w.radiusAt(y1) * eps; const rise = Math.min(0.17, r1 * 0.45);
  if (from <= 0) pts.push([0, y0, w.radiusAt(y0 + 0.05)]); else pts.push([0, y0, w.radiusAt(y0)]);
  for (let i = 0; i <= n; i++) { const t = (i / n) ** 1.25; const y = y0 + (y1 - y0) * t; const r = w.radiusAt(Math.max(y, y0 + 0.01)) * eps; pts.push([r, y, r]); }
  if (y1 - y0 > 0.05 || w.R < 1) for (const k of [1, 0.9, 0.78, 0.55, 0.28, 0]) pts.push([r1 * k, y1 + rise * Math.exp(-(1 - k) * r1 / 0.16), r1]); else pts.push([0, y1, r1]);
  return carry(pts, [n + 2]);
}
/** The whole cavity, for a vessel that is tipped: what shows of it is cut off at the level of the liquid. */
export const cavity = w => { const pts = dense(w.inner, 0.7).map(([r, y]) => [r * 0.985, y, r * 0.985]); pts.push([0, w.h * 0.999, pts[pts.length - 1][0]]); return carry(pts, []); };
/** A lathe that keeps the vessel's radius at every point, with a hard crease at the rows named. */
function carry(pts, creases) { const cut = []; pts.forEach((p, i) => { cut.push(p); if (creases.includes(i)) cut.push(p); }); const g = lathe(pts.map(p => [p[0], p[1]])); const rad = new Float32Array(g.attributes.position.count); for (let i = 0; i < rad.length; i++) rad[i] = pts[i % pts.length][2]; g.setAttribute('rad', new THREE.BufferAttribute(rad, 1)); return g; }

export { tippedLevel } from './ware.js';

/** The marks fired into the glass, and the numbers beside them as [text, angle, y, size]. */
export function marks(w) {
  const p = []; const idx = []; const band = (y, a0, a1, h) => { const r = outerAt(w, y) + 0.012; const n = Math.max(2, Math.ceil((a1 - a0) / 0.12)); const from = p.length / 3; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; for (const q of [-h / 2, h / 2]) p.push(Math.sin(a) * r, y + q, Math.cos(a) * r); } for (let i = 0; i < n; i++) { const k = from + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } };
  const words = []; const thin = w.R < 2; const t = thin ? 0.022 : 0.045; for (const m of w.marks) { if (m.y > w.h - 0.4) continue; const long = thin ? (m.big ? 1.25 : m.mid ? 0.85 : 0.55) : (m.big ? 0.42 : 0.24); const a0 = thin ? -1.15 : -0.5; band(m.y, a0, a0 + long, m.big ? t * 1.4 : t); if (m.label) words.push([m.label, a0 + long + (thin ? 0.5 : 0.17), m.y, thin ? 0.42 : 0.62]); }
  if (w.ring) band(w.ring, -Math.PI, Math.PI, 0.05); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return { lines: p.length ? g : null, words };
}
export function outerAt(w, y) { const o = w.outer; for (let i = 1; i < o.length; i++) if (y <= o[i][1] && o[i][1] > o[i - 1][1]) return o[i - 1][0] + (o[i][0] - o[i - 1][0]) * (y - o[i - 1][1]) / (o[i][1] - o[i - 1][1]); return o[o.length - 1][0]; }

/** One sheet of digits every vessel's numbers are cut from. */
const DIGITS = '0123456789'; let sheet = null;
export function digitSheet() { if (sheet) return sheet; const c = document.createElement('canvas'); c.width = 640; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = '600 84px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...DIGITS].forEach((d, i) => g.fillText(d, i * 64 + 32, 52)); sheet = new THREE.CanvasTexture(c); sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.anisotropy = 4; return sheet; }
export function numbers(w, words) {
  const p = []; const uv = []; const idx = []; for (const [text, a, y, size] of words) { const r = outerAt(w, y) + 0.014; const wide = size * 0.62 / r; [...text].forEach((ch, i) => { const d = DIGITS.indexOf(ch); if (d < 0) return; const a0 = a + (i - text.length / 2) * wide; const from = p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = a0 + u * wide; p.push(Math.sin(q) * r, y + (v - 0.5) * size, Math.cos(q) * r); uv.push((d + 0.08 + u * 0.84) / 10, v); } idx.push(from, from + 1, from + 2, from + 2, from + 1, from + 3); }); }
  if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Paper pasted round the front of a bottle. */
export function wrap(R, y, h, arc) { const g = new THREE.CylinderGeometry(R + 0.025, R + 0.025, h, 24, 1, true, -arc / 2, arc); g.translate(0, y + h / 2, 0); return g; }

/** A heap of powder or crystals on a floor of this radius. */
export function heap(r, h, seed = 1) { const n = 9; const pts = []; for (let i = 0; i <= n; i++) { const t = 1 - i / n; pts.push([r * t, h * (1 - t ** 1.7)]); } const g = lathe(pts, 36); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); const k = Math.min(1, (1 - Math.hypot(x, z) / r) * 4); const f = (Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 + seed * 2) + Math.sin(x * 11 + z * 9 + seed)) * 0.06 * Math.min(1, h) * k; p.setY(i, Math.max(0, p.getY(i) + f)); } g.computeVertexNormals(); return g; }

export const block = (w, h, d, c = 0.35) => chamferBoxGeometry(w, h, d, c);
export const rod = (r, h, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg);
export function tubeAlong(pts, r, seg = 40) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 12, false); }
export const moved = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
