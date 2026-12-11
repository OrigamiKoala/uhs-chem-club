/**
 * kits/nuke-split.js — one uranium-235 nucleus splitting, as it happens (N9 of `docs/teaching-pass/cinderhalo-why-audit.md`), for the
 * chain chamber's `split` mode (`nuke-scale.js`).
 *
 * Before "Fire Neutron": the nucleus, packed in 3D, and a slow neutron waiting at the left. After it, from the press:
 *   0.0–0.9 s  the neutron flies in;
 *   0.9–1.8 s  taken in, the nucleus wobbles and stretches;
 *   1.8–2.4 s  it pinches into two lobes, with push lines between the protons of one lobe and the other;
 *   2.4–3.6 s  the lobes fly apart, faster as they go (the push), the lighter krypton faster than the barium (equal and opposite
 *              momentum), and three neutrons leave;
 *   3.6 s on   the fragments plough into the fuel's atoms at the window's ends and stop; those atoms shake harder: the fragments'
 *              speed has become heat.
 * Every nucleon of uranium is a nucleon of one of the pieces: it moves from its place in the uranium packing to its place in its piece,
 * so the count of protons and neutrons is kept throughout. Pure, from the time since the press.
 */

import { packNucleus } from './nuke-pack.js';
import { protonSlots, C, clamp, lerp, ease } from './nuke-draw.js';

const BA = { Z: 56, N: 85 }; const KR = { Z: 36, N: 56 };
export const SPLIT_DONE = 4.6;

export const splitWindow = f => ({ x0: 2, y0: 7.5, x1: f.size.w - 2, y1: f.size.h - 8 });

/** Fixed geometry: where each nucleon starts and ends, the fuel atoms, the nucleus centre. */
function geom(f) {
  const W = splitWindow(f);
  const wh = W.y1 - W.y0; const ww = W.x1 - W.x0;
  const U = packNucleus(236);
  const RU = Math.max(...U.map(p => Math.hypot(p.x, p.y, p.z))) + 0.5;
  const sc = (wh * 0.42) / RU;
  const ba = packNucleus(141); const kr = packNucleus(92);
  const Rb = (Math.max(...ba.map(p => Math.hypot(p.x, p.y, p.z))) + 0.5) * sc;
  const Rk = (Math.max(...kr.map(p => Math.hypot(p.x, p.y, p.z))) + 0.5) * sc;
  const fuelW = Math.min(8, ww * 0.12);
  const fuelR = Math.min(1.1, wh / 4 * 0.3);
  // Barium stops against the inner column of the left fuel atoms, krypton against the right; the centre sits so krypton travels 141/92 as far.
  const endL = W.x0 + fuelW * 0.7 + fuelR + 0.25; const endR = W.x1 - fuelW * 0.7 - fuelR - 0.25;
  const cx = endL + (endR - endL) * (92 / 233);
  const cy = (W.y0 + W.y1) / 2;
  // Uranium's places, sorted left to right: the leftmost 141 become barium, the rightmost 92 krypton, three from the neck leave free.
  const order = U.map((p, i) => i).sort((a, b) => U[a].x - U[b].x || a - b);
  const neck = new Set([order[140], order[141], order[142]]);
  const left = order.filter(i => !neck.has(i)).slice(0, 141); const right = order.filter(i => !neck.has(i)).slice(141);
  const baP = protonSlots(BA.Z, BA.N, 'split-ba'); const krP = protonSlots(KR.Z, KR.N, 'split-kr');
  const target = new Map();
  const bySideL = [...ba.keys()].sort((a, b) => ba[a].x - ba[b].x || a - b);
  const bySideR = [...kr.keys()].sort((a, b) => kr[a].x - kr[b].x || a - b);
  left.forEach((u, k) => target.set(u, { side: -1, p: ba[bySideL[k]], isP: baP[bySideL[k]] }));
  right.forEach((u, k) => target.set(u, { side: 1, p: kr[bySideR[k]], isP: krP[bySideR[k]] }));
  [...neck].forEach((u, k) => target.set(u, { side: 0, k, isP: false }));
  const fuel = [];
  const rows = 4;
  for (const side of [-1, 1]) for (let c = 0; c < 2; c++) for (let r = 0; r < rows; r++) {
    const x = side < 0 ? W.x0 + fuelW * (0.25 + c * 0.45) : W.x1 - fuelW * (0.25 + c * 0.45);
    fuel.push({ x, y: W.y0 + (r + 0.5) * (wh / rows), side });
  }
  return { W, U, sc, Rb, Rk, cx, cy, endL, endR, target, fuel, r: Math.max(0.18, 0.42 * sc), fuelR };
}
const CACHE = new WeakMap();
const geomOf = f => { let g = CACHE.get(f.size); if (!g || g.w !== f.size.w || g.h !== f.size.h) { g = { w: f.size.w, h: f.size.h, G: geom(f) }; CACHE.set(f.size, g); } return g.G; };

/** How far the two pieces' centres have moved from the middle, 0 to 1, at `u` seconds after the press: accelerating, then coasting. */
export function apartAt(u) {
  if (u < 2.4) return 0;
  const s = u - 2.4;
  if (s < 1.2) return Math.min(1, 0.55 * (s / 1.2) ** 2 + 0.0);
  return Math.min(1, 0.55 + (s - 1.2) * 0.9);
}

/** The scene at `u` seconds after the press (`u < 0`: not fired). */
export function splitShapes(f, u, t) {
  const G = geomOf(f);
  const out = [];
  const fired = u >= 0;
  // The fuel's atoms, shaking harder once the fragments have stopped among them.
  const arrive = fired ? clamp((u - 3.6) / 0.4, 0, 1) : 0;
  const cool = fired && u > 4 ? Math.exp(-(u - 4) / 6) : 1;
  G.fuel.forEach((a, k) => {
    const amp = 0.12 + 0.75 * arrive * cool;
    const fq = 9 + 25 * arrive * cool;
    out.push({ t: 'ball', x: a.x + Math.sin(t * fq + k * 1.7) * amp, y: a.y + Math.cos(t * fq * 0.9 + k * 2.3) * amp, r: G.fuelR, c: '#7b7468', z: 0 });
  });
  // The neutron that comes in.
  if (!fired || u < 0.9) {
    const k = fired ? ease(u / 0.9) : 0;
    out.push({ t: 'ball', x: lerp(G.W.x0 + 9.5, G.cx - G.Rb * 0.95, k), y: G.cy - 0.5, r: G.r * 1.1, c: C.neutron, z: G.Rb });
  }
  const stage1 = fired ? clamp((u - 0.9) / 0.9, 0, 1) : 0;
  const pinch = fired ? clamp((u - 1.8) / 0.6, 0, 1) : 0;
  const apart = fired ? apartAt(u) : 0;
  const wob = stage1 * (1 - pinch) * 0.12 * Math.sin(u * 14);
  const stretch = 1 + 0.35 * ease(stage1) + wob;
  const lobeL = { x: lerp(G.cx - G.Rb * 0.9, G.endL + G.Rb, apart), y: G.cy };
  const lobeR = { x: lerp(G.cx + G.Rk * 0.9, G.endR - G.Rk, apart), y: G.cy };
  const P = [];
  G.U.forEach((p, i) => {
    const T = G.target.get(i);
    // In the uranium: stretched along the split's line.
    const ux = G.cx + p.x * G.sc * stretch; const uy = G.cy + (p.y * G.sc) / Math.sqrt(stretch); const uz = (p.z * G.sc) / Math.sqrt(stretch);
    let x; let y; let z;
    if (T.side === 0 && u > 3.9) return;
    if (T.side === 0) {
      // A neutron of the neck: it leaves once the lobes part.
      const go = clamp((u - 2.5) / 1.4, 0, 1);
      const ang = [-1.2, 1.25, -1.95][T.k];
      const D = go * (G.W.y1 - G.W.y0) * 0.9;
      x = clamp(ux + Math.cos(ang) * D, G.W.x0 + 0.6, G.W.x1 - 0.6); y = clamp(uy + Math.sin(ang) * D, G.W.y0 + 0.6, G.W.y1 - 0.6); z = uz;
    } else {
      const L = T.side < 0 ? lobeL : lobeR;
      const lx = L.x + T.p.x * G.sc; const ly = L.y + T.p.y * G.sc; const lz = T.p.z * G.sc;
      const m = ease(pinch);
      x = lerp(ux, lx, m); y = lerp(uy, ly, m); z = lerp(uz, lz, m);
    }
    P.push({ x, y, z: z + G.Rb, isP: T.isP, side: T.side });
  });
  // The push between the lobes: lines from a few protons of one to a few of the other, while they part.
  if (pinch > 0.4 && apart < 0.9) {
    const L = P.filter(q => q.side < 0 && q.isP).sort((a, b) => b.x - a.x).slice(0, 5);
    const R = P.filter(q => q.side > 0 && q.isP).sort((a, b) => a.x - b.x).slice(0, 5);
    L.forEach((a, k) => { const b = R[k]; if (b) out.push({ t: 'seg', x0: a.x, y0: a.y, x1: b.x, y1: b.y, c: C.protonRim, w: 0.16, z: (a.z + b.z) / 2 }); });
  }
  P.forEach(q => out.push({ t: 'ball', x: q.x, y: q.y, r: q.side === 0 && pinch > 0 ? G.r * 1.1 : G.r, c: q.isP ? C.proton : C.neutron, z: q.z }));
  const balls = out.filter(s => s.t === 'ball').sort((a, b) => (a.z || 0) - (b.z || 0));
  return [...out.filter(s => s.t !== 'ball'), ...balls];
}

/** Where the two pieces have come to rest (for their names), in fixture units. */
export function splitRest(f) { const G = geomOf(f); return { ba: { x: G.endL + G.Rb, y: G.cy }, kr: { x: G.endR - G.Rk, y: G.cy }, Rb: G.Rb, Rk: G.Rk }; }
