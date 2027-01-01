/**
 * chamber/look.js — The colours and sizes both renderers draw with, and the sticks a bond is made of. Pure.
 */
import { neighbours } from './chem.js';

/** Ball colour by element (the usual model-kit colours, knocked back) and ball radius in angstroms. */
export const BALL = {
  H: ['#e4e0d8', 0.25], D: ['#c8cfd6', 0.25], C: ['#4b4a4f', 0.37], N: ['#4a66b0', 0.36], O: ['#b5413a', 0.35], F: ['#8fae5a', 0.33], Cl: ['#5f9a4e', 0.44],
  Br: ['#8a4a34', 0.47], I: ['#6d4a86', 0.52], S: ['#c9a63c', 0.44], P: ['#c8783a', 0.44], B: ['#c99a8a', 0.37], Si: ['#a89a80', 0.46]
};
const METAL = ['#8d8a96', 0.5];
export const ballOf = el => BALL[el] || METAL;
/** The ink an element's letter is drawn in over its own ball. */
export const inkOn = el => (['H', 'D', 'F', 'S', 'P', 'B', 'Si'].includes(el) ? '#161519' : '#fbf9f5');
export const STICK = '#8f8b84';
export const PAIR = '#f2ead6';
export const STICK_R = 0.085;
/** A pi bond's electrons: neither red nor blue, which mean charge. */
export const LOBE = '#d8c08a'; export const LOBE_ALPHA = 0.5;

const NEG = [214, 62, 58]; const MID = [176, 170, 160]; const POS = [58, 128, 196];
/** The bar of the charge key, in the map's own three colors. */
export const KEY_BAR = `linear-gradient(90deg, ${[NEG, MID, POS].map(c => `rgb(${c.join(', ')})`).join(', ')})`;
/** Charge map colour at a charge: red where electrons crowd, blue where they are thin, grey between. The key in the corner uses these. */
export function chargeRgb(q) {
  const t = Math.max(-1, Math.min(1, q / 0.62)); const to = t < 0 ? NEG : POS; const k = Math.abs(t) ** 0.8;
  return MID.map((m, i) => m + (to[i] - m) * k);
}
export const chargeCss = (q, a = 1) => `rgba(${chargeRgb(q).map(Math.round).join(',')},${a})`;

const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
/**
 * The sticks of one bond at a frame: [{ from, to, r }] in angstroms. A bond part-way to being made or broken has a stick part-way thick.
 * A double bond's two sticks lie in the plane of the groups round it, which is where a flat drawing puts them.
 */
export function sticksOf(graph, p, bond) {
  const at = n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]];
  const a = at(bond.a); const b = at(bond.b); const o = bond.order;
  if (o <= 0.02) return [];
  const d = b.map((v, k) => v - a[k]); const L = Math.hypot(...d) || 1; const u = d.map(v => v / L);
  let side = [0, 0, 0];
  if (o > 1) {
    const k = neighbours(graph, bond.a).find(n => n !== bond.b); const j = neighbours(graph, bond.b).find(n => n !== bond.a);
    const other = k !== undefined ? at(k).map((v, i) => v - a[i]) : j !== undefined ? at(j).map((v, i) => v - b[i]) : [0, 1, 0];
    side = cross(cross(u, other), u); let m = Math.hypot(...side);
    // Nothing bends off a straight end, so its lines are spread across the opening view and not behind one another.
    if (m < 0.15) { side = cross(u, Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); m = Math.hypot(...side); }
    side = side.map(v => v / m);
  }
  const open = Math.min(1, Math.max(0, o - 1)); const gap = 0.2;
  const spots = o <= 1 ? [[0, o]] : o <= 2 ? [[-gap * open / 2 * 1.25, 1], [gap * open / 2 * 1.25, open]] : [[-gap * 1.05, 1], [0, 1], [gap * 1.05, o - 2]];
  return spots.filter(([, w]) => w > 0.02).map(([s, w]) => ({
    from: a.map((v, k) => v + side[k] * s), to: b.map((v, k) => v + side[k] * s), r: STICK_R * (o > 1 ? 0.8 : 1) * Math.sqrt(Math.min(1, w))
  }));
}
/** A lone pair's two dots at its atom, or the one dot of a single electron: places in the scene. */
export function dotsOf(p, lone, out) {
  const c = [0, 1, 2].map(k => p[lone.a * 3 + k] + lone.dir[k] * out);
  if (lone.one) return [c];
  let s = cross(lone.dir, Math.abs(lone.dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); const m = Math.hypot(...s) || 1; s = s.map(v => v / m);
  return [-0.13, 0.13].map(t => c.map((v, k) => v + s[k] * t));
}
