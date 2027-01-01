/**
 * lab/ware.js — The laboratory's glassware: true catalogue sizes in centimeters, and the volume every height holds.
 *
 * A shape is a profile turned round its axis: `outer` and `inner` are [radius, height] pairs from the base up. Marks are set where the liquid really stands, from the volume
 * of the cavity, so what the 2D drawing, the 3D glass and the close-up show is one scale. Dimensions follow the owner's `reaction-chamber` catalogue. Pure data, no THREE.
 *
 *   ware(id) -> { id, kind, outer, inner, wall, h, R, cap, nominal, lift, mass, marks, ring?, down?, tip?, material, levelOf(ml), volumeTo(y), radiusAt(y) }
 */

const STEP = 0.02;

function radiusIn(pts, y) {
  if (y <= pts[0][1]) { let r = pts[0][0]; for (const p of pts) if (Math.abs(p[1] - y) < 1e-4) r = Math.max(r, p[0]); return r; }
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i]; const b = pts[i + 1]; if (b[1] - a[1] < 1e-6) continue; if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); }
  return pts[pts.length - 1][0];
}

class Wall {
  constructor(r, y) { this.p = [[r, y]]; }
  get r() { return this.p[this.p.length - 1][0]; }
  get y() { return this.p[this.p.length - 1][1]; }
  line(r, y, n = 1) { const [a, b] = [this.r, this.y]; for (let i = 1; i <= n; i++) this.p.push([a + (r - a) * i / n, b + (y - b) * i / n]); return this; }
  ease(r, y, n = 10) { const [a, b] = [this.r, this.y]; for (let i = 1; i <= n; i++) { const t = i / n; this.p.push([a + (r - a) * t * t * (3 - 2 * t), b + (y - b) * t]); } return this; }
  arc(cx, cy, R, a0, a1, n) { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const q = [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; const l = this.p[this.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-4) this.p.push(q); } return this; }
  curve(y, r, n = 20) { const b = this.y; for (let i = 1; i <= n; i++) { const t = i / n; this.p.push([Math.max(0, r(t)), b + (y - b) * t]); } return this; }
}

/** The inside of a wall: every point moved in along its own normal. */
function inside(pts, d, floor) {
  const out = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(pts.length - 1, i + 1)]; const tx = b[0] - a[0]; const ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; return [Math.max(0, p[0] - ty / l * d), Math.max(floor, p[1] + tx / l * d)]; });
  const asc = [[0, out[0][1]]]; for (const p of out) if (p[1] >= asc[asc.length - 1][1] - 1e-6) asc.push(p); return asc;
}

function build(id, kind, wallPts, wall, o = {}) {
  const base = wallPts[0][1]; const inner = o.inner || inside(wallPts, wall, o.floor ?? base + wall); const y0 = inner[0][1]; const top = inner[inner.length - 1][1];
  const n = Math.max(2, Math.ceil((top - y0) / STEP) + 1); const table = new Float64Array(n); let sum = 0; let was = radiusIn(inner, y0);
  for (let i = 1; i < n; i++) { const r = radiusIn(inner, y0 + i * STEP); sum += Math.PI * STEP * (was * was + was * r + r * r) / 3; table[i] = sum; was = r; }
  const W = {
    id, kind, outer: [[0, base], ...wallPts], inner, wall, h: wallPts[wallPts.length - 1][1], R: Math.max(...wallPts.map(p => p[0]), o.foot || 0), rim: wallPts[wallPts.length - 1][0], cap: table[n - 1], lift: 0, material: 'glass', mass: 50, marks: [], floor: y0, ...o,
    radiusAt: y => radiusIn(inner, y),
    volumeTo(y) { const f = (y - y0) / STEP; if (f <= 0) return 0; if (f >= n - 1) return table[n - 1]; const i = Math.floor(f); return table[i] + (table[i + 1] - table[i]) * (f - i); },
    levelOf(ml) { if (ml <= 0) return y0; if (ml >= table[n - 1]) return top; let lo = 0; let hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (table[m] < ml) lo = m; else hi = m; } return y0 + (lo + (ml - table[lo]) / Math.max(1e-9, table[hi] - table[lo])) * STEP; }
  };
  return W;
}
/** Printed marks at every `minor`, longer at `major`, numbered there. */
const scale = (W, to, minor, major, from = minor) => { for (let k = Math.round(from / minor); k * minor <= to + 1e-9; k++) { const ml = Math.round(k * minor * 1e6) / 1e6; const big = Math.abs(ml / major - Math.round(ml / major)) < 1e-6; W.marks.push({ ml, y: W.levelOf(ml), big, label: big ? String(ml) : '' }); } return W; };
/** A body widened until it holds `ml` up to `ring`. */
function fitted(make, ml, lo, hi) { for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; const W = make(m); if (W.volumeTo(W.ring) < ml) lo = m; else hi = m; } return make((lo + hi) / 2); }

function beaker(id, nominal, Ri, H, minor, major, mass) {
  const t = 0.16; const R = Ri + t; const c = Math.min(0.55, R * 0.18);
  const w = new Wall(R - c, 0).arc(R - c, c, c, -Math.PI / 2, 0, 6).line(R, H * 0.5).line(R, H - 0.35).ease(R + 0.16, H, 4);
  return scale(build(id, 'beaker', w.p, t, { nominal, mass, spout: 0.5 }), nominal * 0.9, minor, major);
}
function conical(id, nominal, Rb, H, neck, shoulder, neckY, minor, major, mass, extra = {}) {
  const t = extra.t || 0.17; const c = Math.min(0.6, Rb * 0.14);
  const w = new Wall(Rb - c, 0).arc(Rb - c, c, c, -Math.PI / 2, 0.2, 7).line(neck + 0.45, shoulder, 6).ease(neck, neckY, 6).line(neck, H - 0.6).ease(neck + 0.2, H - 0.3, 3).line(neck + 0.16, H);
  return scale(build(id, 'conical', w.p, t, { nominal, mass, ...extra }), nominal * 0.8, minor, major, major);
}
function cylinder(id, nominal, Ri, minor, major, mass) {
  const t = 0.13; const R = Ri + t; const foot = 0.7; const H = foot + t + nominal / (Math.PI * Ri * Ri) + Math.max(2, nominal / (Math.PI * Ri * Ri) * 0.14);
  const w = new Wall(R - 0.2, foot).arc(R - 0.2, foot + 0.2, 0.2, -Math.PI / 2, 0, 4).line(R, H * 0.5).line(R, H - 0.3).ease(R + 0.14, H, 4);
  return scale(build(id, 'cylinder', w.p, t, { nominal, mass, foot: R * 2 + 0.5, spout: 0.35 }), nominal, minor, major);
}
function volumetric(id, nominal, ri, bodyH, neck, mass) {
  const t = 0.15; const rn = ri + t; const ring = bodyH + neck * 0.55; const H = bodyH + neck;
  return fitted(Rb => { const c = Math.min(0.9, Rb * 0.3); const w = new Wall(Rb - c, 0).arc(Rb - c, c, c, -Math.PI / 2, 0, 6).line(Rb, bodyH * 0.2, 2).ease(rn, bodyH, 22).line(rn, H - 0.4).ease(rn + 0.16, H, 3); return build(id, 'volumetric', w.p, t, { nominal, mass, ring }); }, nominal, rn + 0.4, 9);
}
function pipet(id, nominal, ri, deliv, bulb, mass) {
  const t = 0.12; const Ro = ri + t; const top1 = deliv + bulb; const ring = top1 + 5; const H = ring + 6;
  return fitted(Rb => { const w = new Wall(0.13, 0).line(Ro, 3, 4).line(Ro, deliv, 2).curve(top1, u => Ro + (Rb - Ro) * Math.sin(Math.PI * u) ** 1.1, 24).line(Ro, H); return build(id, 'pipet', w.p, t, { nominal, mass, ring, tip: true, floor: 0.02, rack: true }); }, nominal, Ro + 0.1, 3.5);
}
function buret(id, nominal = 50, ri = 0.55) {
  const t = 0.12; const Ro = ri + t; const end = 12.5; const zero = end + nominal / (Math.PI * ri * ri); const H = zero + 4.5;
  const w = new Wall(0.17, 0).line(0.3, 3.4, 4).line(0.3, 8, 2).ease(Ro, 10.4, 10).line(Ro, H - 0.5).ease(Ro + 0.14, H, 3);
  const W = build(id, 'buret', w.p, t, { nominal, mass: 120, down: true, zero, end, tip: true, lift: 13.2, stand: true, floor: 0.02 });
  // Graduated downward: the number beside a mark is what has been let out since the zero.
  for (let k = 0; k <= nominal * 10; k++) { const v = k / 10; W.marks.push({ read: v, y: zero - v / (Math.PI * ri * ri), big: k % 10 === 0, mid: k % 5 === 0, label: k % 10 === 0 ? String(k / 10) : '' }); }
  W.readAt = ml => (zero - W.levelOf(ml)) * Math.PI * ri * ri; W.fullTo = read => W.volumeTo(zero - read / (Math.PI * ri * ri)); return W;
}
function bottle(id, R, H, neck, extra = {}) {
  const t = 0.25; const sh = H * 0.68;
  const w = new Wall(R - 0.4, 0).arc(R - 0.4, 0.4, 0.4, -Math.PI / 2, 0, 5).line(R, sh, 2).ease(neck, H * 0.84, 12).line(neck, H - 0.5).ease(neck + 0.2, H - 0.35, 3).line(neck + 0.2, H);
  return build(id, 'bottle', w.p, t, { nominal: 250, mass: 200, ...extra });
}
function tube(id, R, H, mass) { const t = 0.11; const w = new Wall(0.02, 0).arc(0, R, R, -Math.PI / 2 + 0.05, 0, 10).line(R, H - 0.3).ease(R + 0.12, H, 3); return build(id, 'tube', w.p, t, { nominal: 20, mass, rack: true }); }
function cup() { const w = new Wall(2.6, 0).line(2.75, 0.3).line(4.1, 9.2, 4).ease(4.3, 9.5, 3); return build('cup', 'cup', w.p, 0.3, { nominal: 200, mass: 3, material: 'foam' }); }
function boat() { const w = new Wall(2.6, 0).line(3, 0.15).line(3.9, 1.3, 3); return build('boat', 'boat', w.p, 0.05, { nominal: 20, mass: 1.5, material: 'plastic' }); }
function dish(id, R, H, mass) { const w = new Wall(R * 0.5, 0).ease(R, H, 8); return build(id, 'dish', w.p, 0.16, { nominal: 20, mass }); }
function separatory() {
  const H = 21; const ri = 0.9;
  const W = (Rb => { const w = new Wall(0.25, 0).line(0.35, 4.6, 2).ease(0.55, 6, 4).curve(16.8, u => 0.55 + (Rb - 0.55) * Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.02)) ** 0.72 * (0.62 + 0.38 * u), 30).ease(ri + 0.15, 18, 4).line(ri + 0.15, H - 0.4).ease(ri + 0.35, H, 3); return build('sep-125', 'sep', w.p, 0.15, { nominal: 125, mass: 90, tip: true, lift: 11, stand: true, floor: 5.4, ring: 15.5 }); });
  return fitted(W, 125, 1, 6);
}
function buchner() { const w = new Wall(0.55, 0).line(0.6, 4.4, 2).ease(3.6, 6.2, 8).line(3.75, 9.6).ease(3.9, 9.9, 2); return build('buchner', 'buchner', w.p, 0.3, { nominal: 60, mass: 110, material: 'china', floor: 6.3, inner: [[0, 6.3], [3.3, 6.3], [3.45, 9.9]] }); }
function roundBottom() { const Ro = 3.1; const w = new Wall(0.05, 0).arc(0, Ro, Ro, -Math.PI / 2 + 0.05, 1.1, 24).ease(1.15, 6.9, 6).line(1.15, 9.6).ease(1.3, 10, 3); return build('round-100', 'round', w.p, 0.16, { nominal: 100, mass: 60, lift: 1.3, ringStand: true }); }

const MAKERS = {
  'beaker-50': () => beaker('beaker-50', 50, 1.95, 5.9, 10, 20, 28), 'beaker-100': () => beaker('beaker-100', 100, 2.35, 7.2, 10, 20, 48), 'beaker-250': () => beaker('beaker-250', 250, 3.35, 9.5, 25, 50, 95), 'beaker-400': () => beaker('beaker-400', 400, 3.8, 11.2, 25, 100, 140),
  'flask-125': () => conical('flask-125', 125, 3.3, 11.2, 1.5, 6.7, 7.7, 25, 50, 65), 'flask-250': () => conical('flask-250', 250, 4.25, 13.5, 1.7, 9.2, 10.2, 25, 50, 105),
  'filter-flask': () => conical('filter-flask', 250, 4.4, 14.2, 2, 8.6, 10.4, 25, 50, 210, { t: 0.3, arm: true }),
  'cylinder-10': () => cylinder('cylinder-10', 10, 0.62, 0.2, 1, 30), 'cylinder-50': () => cylinder('cylinder-50', 50, 1.12, 1, 10, 85), 'cylinder-100': () => cylinder('cylinder-100', 100, 1.35, 1, 10, 130),
  'volumetric-50': () => volumetric('volumetric-50', 50, 0.6, 6, 7.5, 45), 'volumetric-100': () => volumetric('volumetric-100', 100, 0.68, 7.5, 9, 65), 'volumetric-250': () => volumetric('volumetric-250', 250, 0.9, 9.5, 10.5, 110),
  'pipet-5': () => pipet('pipet-5', 5, 0.17, 13, 4.5, 18), 'pipet-10': () => pipet('pipet-10', 10, 0.19, 14, 6, 25), 'pipet-25': () => pipet('pipet-25', 25, 0.24, 15, 8, 38),
  'buret-50': () => buret('buret-50'), tube: () => tube('tube', 0.9, 12, 12), cup, boat, 'watch-glass': () => dish('watch-glass', 3.8, 1, 30),
  'sep-125': separatory, buchner, 'round-100': roundBottom,
  bottle: () => bottle('bottle', 3.3, 13.5, 1.35), 'bottle-amber': () => bottle('bottle-amber', 3.3, 13.5, 1.35, { material: 'amber' }), dropper: () => bottle('dropper', 1.75, 7, 0.8, { nominal: 30, mass: 40, bulb: true, material: 'amber' }),
  jar: () => bottle('jar', 3.2, 9.5, 2.3, { wide: true }), wash: () => bottle('wash', 3.5, 16, 1.5, { material: 'poly', spoutTube: true }),
  'developing-jar': () => beaker('developing-jar', 300, 3.6, 11.5, 300, 300, 150)
};
const made = new Map();
/** The same shape g times as large in every direction, asked for as 'bottle@1.5'. */
function larger(w, g) { const at = list => list.map(([r, y]) => [r * g, y * g]); return { ...w, outer: at(w.outer), inner: at(w.inner), h: w.h * g, R: w.R * g, rim: w.rim * g, floor: w.floor * g, cap: w.cap * g ** 3, grow: g, radiusAt: y => w.radiusAt(y / g) * g, volumeTo: y => w.volumeTo(y / g) * g ** 3, levelOf: ml => w.levelOf(ml / g ** 3) * g }; }
export function ware(id) { if (!made.has(id) && id.includes('@')) { const [of, g] = id.split('@'); made.set(id, larger(ware(of), Number(g))); } if (!made.has(id)) { const m = MAKERS[id]; if (!m) throw new Error(`no ware ${id}`); made.set(id, m()); } return made.get(id); }
export const WARES = Object.keys(MAKERS);

/** The height above the vessel's foot, in the world, that a tipped vessel's liquid stands at. Mouth tipped by `tilt`. */
export function tippedLevel(w, ml, tilt) {
  const s = Math.sin(tilt); const c = Math.cos(tilt); const top = w.h; const n = 40; const vol = h => { let v = 0; for (let i = 0; i < n; i++) { const y = (i + 0.5) / n * top; const r = w.radiusAt(y); if (y < w.inner[0][1]) continue; const u = s < 1e-3 ? (y < h ? r : -r) : Math.max(-r, Math.min(r, (h - y * c) / s)); v += (r * r * (Math.acos(-u / r)) + u * Math.sqrt(Math.max(0, r * r - u * u))) * top / n; } return v; };
  let lo = -w.R * s - 1; let hi = top * c + w.R * s + 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (vol(m) < ml) lo = m; else hi = m; } return (lo + hi) / 2;
}

