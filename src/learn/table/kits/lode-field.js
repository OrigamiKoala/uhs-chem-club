/**
 * kits/lode-field.js — the instruments of Lodestone's q8-field (Reading the Field), on the lode kit.
 *
 *   FOUR LIGANDS (`shades`)     chromium(III) with one ligand after another: the solution and the light it absorbs
 *   LOST LABELS (`burned`)      three cobalt(III) solutions
 *   FOUR LIGANDS, ONE ORBITAL (`fourcorner`) a d orbital among four ligands, at the corners of a tetrahedron or a flat square
 *   EIGHT ELECTRONS (`deight`)  the levels of each shape
 *   DOWN A GROUP (`groupgap`)   the gap for three metals of one group, and three chlorides
 *   EIGHTEEN (`eighteen`)       metals and the CO molecules they hold
 *   SHRINKING (`shrink`)        the lanthanide ions, one element at a time
 *
 * Every figure is `engine/lodedata-field.js`'s. The orbital stands up in its real directions at 3D On.
 */

import * as THREE from 'three';
import { registerFixture } from './lode-registry.js';
import { INKS, dialAt } from './graph-draw.js';
import { say } from './matter-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { rigOf } from './rig3d.js';
import { projectDir, shadedBall, drawMetal, bondLine, TET_DIRS } from './lode-cplx.js';
import { OCT_DIRS } from '../../engine/lodedata.js';
import { CR, CO, ORB, FRAMES, nearest, LEVELS, fill, unpairedIn, GROUP9, kJOf, CHLORIDES, CARBONYLS, LN, GROUP4 } from '../../engine/lodedata-field.js';

/** The visible spectrum with one dark band where light is taken out. */
function strip(ctx, F, nm, { x, y, w, h, lo = 300, hi = 720 }) {
  const X = v => x + ((v - lo) / (hi - lo)) * w; const HUES = [[300, '#26242c'], [390, '#2f2745'], [420, '#4a3a8c'], [470, '#3f66b0'], [500, '#3f8f7d'], [530, '#4f9a4a'], [575, '#c9b13a'], [605, '#cc7a2c'], [650, '#b0372a'], [720, '#5c1f1a']];
  const g = ctx.createLinearGradient(F.x(x), 0, F.x(x + w), 0); for (const [v, c] of HUES) g.addColorStop((v - lo) / (hi - lo), c);
  ctx.fillStyle = g; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  const mid = X(nm); const d = ctx.createLinearGradient(F.x(mid - 7), 0, F.x(mid + 7), 0); d.addColorStop(0, 'rgba(10,10,10,0)'); d.addColorStop(0.35, 'rgba(10,10,10,0.92)'); d.addColorStop(0.65, 'rgba(10,10,10,0.92)'); d.addColorStop(1, 'rgba(10,10,10,0)');
  const x0 = Math.max(x, mid - 7); const x1 = Math.min(x + w, mid + 7); ctx.fillStyle = d; ctx.fillRect(F.x(x0), F.y(y), F.len(x1 - x0), F.len(h));
  ctx.strokeStyle = INKS.axis; ctx.strokeRect(F.x(x), F.y(y), F.len(w), F.len(h));
  for (const v of [300, 400, 500, 600, 700]) say(ctx, String(v), F.x(X(v)), F.y(y + h + 2.4), F.size(1.7, 4.8), { align: 'center', color: INKS.text });
}
const flask = (key, name, tint, sp, win, sig) => ({ key, name, win, shape: 'flask', h: 20, level: 0.72, tint, sig, contents: [{ f: sp, phase: 'aq', n: 5, color: tint, r: 2 }] });

/* ------------------------------------------------------------------ shades */

export const shadesFixture = (id, at, { title = 'Chromium(III), four ligands', w = 120, h = 46 } = {}) =>
  panelFixture('shades', id, at, { clear: 34, title, w, h, cells: [{ dial: 'l', name: 'Ligand', labels: CR.map(c => c.tex), plain: ['F-', 'H2O', 'NH3', 'CN-'], x0: 3, x1: 72, y: 2, h: 6.8 }] });
registerFixture('shades', panelHandler(f => {
  const c = CR[dialAt(f, 'l') - 1];
  return { glass: [flask('flask', null, c.tint, c.sp, { x: 7, y: 13, w: 28, h: 29 }, c.id)], lines: [[`Light absorbed, nm: darkest at ${c.nm}`, 79, 17, 2.3, INKS.text, { maxW: 70 }]] };
}, { draw(ctx, F, f) { strip(ctx, F, CR[dialAt(f, 'l') - 1].nm, { x: 44, y: 22, w: 70, h: 12 }); } }));

/* ------------------------------------------------------------------ burned */

export const burnedFixture = (id, at, { title = 'Three cobalt(III) solutions' } = {}) => panelFixture('burned', id, at, { title });
registerFixture('burned', panelHandler(() => ({
  glass: CO.map((c, i) => flask(c.id, `Sample ${c.id}`, c.tint, c.sp, { x: 7 + i * 38, y: 8, w: 30, h: 28 }, c.id)),
  lines: [...CO.map((c, i) => [`absorbs ${c.nm} nm`, 22 + i * 38, 40.5, 2.3]), ['One holds $\\ce{H2O}$, one $\\ce{NH3}$ and one $\\ce{CN-}$', 60, 47.6, 2.3, INKS.text], [`On chromium(III): $\\ce{H2O}$ ${CR[1].nm} nm, $\\ce{NH3}$ ${CR[2].nm} nm, $\\ce{CN-}$ ${CR[3].nm} nm`, 60, 57, 2.2, INKS.dust, { maxW: 112 }]]
})));

/* ------------------------------------------------------------------ fourcorner */

const LOBE = '#6f8fb0'; const LP = '#e6dcc4';
export const fourCornerFixture = (id, at, { frame = 'tet', title = frame === 'tet' ? 'Four ligands at the corners' : 'Four ligands in a flat square' } = {}) =>
  panelFixture('fourcorner', id, at, { clear: 48, title, frame, cells: [{ dial: 'o', name: 'Orbital', labels: ORB.map(o => o.tex), plain: ORB.map(o => o.id), x0: 3, x1: 100, y: 2, h: 7 }] });
const orbNow = f => ORB[dialAt(f, 'o') - 1];
const VIEW = { tilt: 20, yaw: 24 }; const C0 = { x: 32, y: 36, R: 18 };
registerFixture('fourcorner', panelHandler(f => {
  const o = orbNow(f); const a = nearest(o, f.props.frame);
  return { rows: { x: 64, y: 24, w: 52, step: 11, size: 2.7, split: 0.7, list: [['Orbital', o.tex, INKS.text], ['From lobe to nearest ligand', `$${a < 1 ? 0 : a.toFixed(0)}^\\circ$`]] }, lines: [['Blue: where the electrons are', 90, 50, 2.1, INKS.dust], ['Pale: the lone pair of each ligand', 90, 55, 2.1, INKS.dust]] };
}, {
  draw(ctx, F, f, b) {
    if (b.bodies || b.scope === '3d-live') return;
    const o = orbNow(f); const X = F.x(C0.x); const Y = F.y(C0.y); const R = F.len(C0.R); const p = d => projectDir(d, VIEW.tilt, VIEW.yaw);
    ctx.strokeStyle = 'rgba(138,150,166,0.5)'; for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const q = p(d); ctx.beginPath(); ctx.moveTo(X - q.x * R * 1.15, Y - q.y * R * 1.15); ctx.lineTo(X + q.x * R * 1.15, Y + q.y * R * 1.15); ctx.stroke(); }
    const items = [...o.dirs.map(d => ({ d, q: p(d), lobe: true })), ...FRAMES[f.props.frame].map(d => ({ d, q: p(d) }))].sort((u, v) => u.q.depth - v.q.depth);
    for (const { q, lobe } of items) {
      if (lobe) { const len = Math.max(0.24, Math.hypot(q.x, q.y)); ctx.save(); ctx.translate(X, Y); ctx.rotate(Math.atan2(q.y, q.x)); ctx.fillStyle = 'rgba(111,143,176,0.62)'; ctx.strokeStyle = LOBE; ctx.beginPath(); ctx.ellipse(len * R * 0.36, 0, len * R * 0.36, R * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
      else shadedBall(ctx, X + q.x * R, Y + q.y * R, F.len(2), LP);
    }
    if (o.id === 'z2') { const e = p([1, 0, 0]); ctx.strokeStyle = LOBE; ctx.lineWidth = Math.max(3, F.len(1.4)); ctx.beginPath(); ctx.ellipse(X, Y, R * 0.36, R * 0.36 * Math.sin((VIEW.tilt * Math.PI) / 180), 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1; void e; }
    shadedBall(ctx, X, Y, F.len(1.5), '#b88a5a');
  },
  build: (f, state, c) => rigOf(c, ({ L, piece, drop, std }) => {
    const lobe = std({ color: LOBE, emissive: LOBE, emissiveIntensity: 0.22, roughness: 0.42, transparent: true, opacity: 0.74, depthWrite: false }); const pair = std({ color: LP, roughness: 0.32 }); const core = std({ color: '#b88a5a', roughness: 0.36, metalness: 0.5 }); const rod = std({ color: '#8a8174', roughness: 0.6 });
    // Across the table is x, into it y, and up z, as the letters say.
    const W = d => new THREE.Vector3(d[0], d[2], -d[1]); const R = 0.105; const K = 170; const H = 0.125;
    piece(C0.x, 0, C0.y, K, () => { L.at(0, H, 0, () => { L.ball(core, 0.0105, 0, 0, 0); for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const v = W(d).multiplyScalar(R * 1.12); L.rod(rod, [-v.x, -v.y, -v.z], [v.x, v.y, v.z], 0.0009, 8); } for (const d of FRAMES[f.props.frame]) { const v = W(d).multiplyScalar(R); L.ball(pair, 0.0125, v.x, v.y, v.z); } }); });
    const cloud = o => piece(C0.x, 0, C0.y, K, () => L.at(0, H, 0, () => {
      for (const d of o.dirs) { const g = new THREE.SphereGeometry(1, 40, 28); const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); const taper = 0.62 + 0.38 * x; pos.setXYZ(i, (x + 1) * R * 0.37, pos.getY(i) * R * 0.2 * taper, pos.getZ(i) * R * 0.2 * taper); } g.computeVertexNormals(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), W(d).normalize())); L.add(lobe, g, 0, 0, 0); }
      if (o.id === 'z2') L.add(lobe, new THREE.TorusGeometry(R * 0.32, R * 0.075, 20, 60).rotateX(Math.PI / 2), 0, 0, 0);
    }));
    let was = orbNow(f).id; let g = cloud(orbNow(f));
    return { sync(fx) { const o = orbNow(fx); if (o.id === was) return; was = o.id; drop(g); g = cloud(o); } };
  })
}));

/* ------------------------------------------------------------------ deight */

export const dEightFixture = (id, at, { title = 'Eight d electrons, two shapes' } = {}) =>
  panelFixture('deight', id, at, { title, cells: [{ dial: 's', name: 'Complex', labels: ['$\\ce{[Ni(CN)4]^{2-}}$', '$\\ce{[NiCl4]^{2-}}$'], plain: ['Ni(CN)4', 'NiCl4'], x0: 3, x1: 58, y: 2, h: 7 }] });
registerFixture('deight', panelHandler(f => {
  const sq = dialAt(f, 's') === 1;
  return { rows: { x: 74, y: 22, w: 42, step: 11, size: 2.6, split: 0.62, list: [['Shape', sq ? 'flat square' : 'tetrahedron', INKS.text], ['d electrons', '8', INKS.text], ['Unpaired', sq ? String(unpairedIn(fill(LEVELS.sq, 8))) : '?']] } };
}, {
  live: false,
  draw(ctx, F, f) {
    const sq = dialAt(f, 's') === 1; const L = LEVELS[sq ? 'sq' : 'tet']; const occ = fill(L, sq ? 8 : 0); const Y = v => 57 - v * 40;
    ctx.strokeStyle = INKS.axis; ctx.beginPath(); ctx.moveTo(F.x(6), F.y(59)); ctx.lineTo(F.x(6), F.y(14)); ctx.lineTo(F.x(5), F.y(16)); ctx.moveTo(F.x(6), F.y(14)); ctx.lineTo(F.x(7), F.y(16)); ctx.stroke();
    L.forEach((l, k) => {
      const y = Y(l.y); const x0 = 24 - l.n * 4.6;
      for (let i = 0; i < l.n; i++) {
        const x = x0 + i * 9.2; ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(2, F.len(0.4)); ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y)); ctx.lineTo(F.x(x + 7.6), F.y(y)); ctx.stroke(); ctx.lineWidth = 1;
        for (let e = 0; e < occ[k][i]; e++) { const ex = x + 2.5 + e * 2.6; const up = e === 0; ctx.strokeStyle = INKS.amber; ctx.lineWidth = Math.max(1.5, F.len(0.32)); const [a, z] = up ? [y - 0.8, y - 5.2] : [y - 5.2, y - 0.8]; ctx.beginPath(); ctx.moveTo(F.x(ex), F.y(a)); ctx.lineTo(F.x(ex), F.y(z)); ctx.moveTo(F.x(ex - 0.8), F.y(z + (up ? 1.3 : -1.3))); ctx.lineTo(F.x(ex), F.y(z)); ctx.lineTo(F.x(ex + 0.8), F.y(z + (up ? 1.3 : -1.3))); ctx.stroke(); ctx.lineWidth = 1; }
      }
      say(ctx, l.name, F.x(42), F.y(y - 1), F.size(2.2, 5.4), { color: INKS.dust });
    });
  }
}));

/* ------------------------------------------------------------------ groupgap */

export const groupGapFixture = (id, at, { title = 'Down one group' } = {}) => panelFixture('groupgap', id, at, { title });
registerFixture('groupgap', panelHandler(() => ({
  bars: { list: GROUP9.map((g, i) => ({ v: kJOf(g.cm), name: `$\\ce{${g.el}^{3+}}$`, figure: kJOf(g.cm).toFixed(0), color: [INKS.blue, INKS.blue, INKS.blue][i] })), x: 6, y: 13, w: 46, h: 38, max: 520, size: 2.4 },
  lines: [['Gap with six $\\ce{NH3}$, $\\frac{\\text{kJ}}{\\text{mol}}$', 29, 8, 2.3, INKS.dust], ['Complex', 66, 16, 2.1, INKS.dust], ['Shape', 87, 16, 2.1, INKS.dust], ['Unpaired', 109, 16, 2.1, INKS.dust],
    ...CHLORIDES.flatMap((c, i) => { const y = 26 + i * 10; return [[`$\\ce{[${c.el}Cl4]^{2-}}$`, 66, y, 2.7, INKS.text], [c.shape, 87, y, 2.3, INKS.amber, { maxW: 24 }], [c.un == null ? '?' : String(c.un), 109, y, 2.6]]; }), ['All three metal ions have eight d electrons', 88, 56.5, 2.1, INKS.dust, { maxW: 60 }]]
}), { live: false }));

/* ------------------------------------------------------------------ eighteen */

export const eighteenFixture = (id, at, { title = 'Metals that hold $\\ce{CO}$' } = {}) =>
  panelFixture('eighteen', id, at, { clear: 56, title, cells: [{ dial: 'm', name: 'Metal', labels: ['Chromium', 'Nickel', 'Iron'], x0: 3, x1: 74, y: 2, h: 6.6 }] });
registerFixture('eighteen', panelHandler(f => {
  const c = CARBONYLS[dialAt(f, 'm') - 1]; const known = c.el !== 'Fe';
  return { rows: { x: 62, y: 20, w: 54, step: 10, size: 2.6, split: 0.7, list: [['Electrons of the metal atom', String(c.own), INKS.text], ['Electrons from each $\\ce{CO}$', '2', INKS.text], ['$\\ce{CO}$ held', known ? String(c.co) : '?'], ['Electrons in all', '18']] } };
}, {
  live: false,
  draw(ctx, F, f) {
    const c = CARBONYLS[dialAt(f, 'm') - 1]; const cx = 29; const cy = 35; const R = 12; const dirs = c.el === 'Cr' ? OCT_DIRS : c.el === 'Ni' ? TET_DIRS : []; const X = F.x(cx); const Y = F.y(cy);
    const items = dirs.map(d => projectDir(d, 20, 26)).sort((a, b) => a.depth - b.depth);
    const put = q => { const a = { x: X + q.x * F.len(R), y: Y + q.y * F.len(R) }; const o = { x: X + q.x * F.len(R * 1.62), y: Y + q.y * F.len(R * 1.62) }; const k = q.depth >= 0 ? (F.len(3.6) * 0.86) / (F.len(R) * Math.max(0.3, Math.hypot(q.x, q.y))) : 0; bondLine(ctx, { x: X + (a.x - X) * k, y: Y + (a.y - Y) * k }, a, Math.max(2, F.len(0.5))); bondLine(ctx, a, o, Math.max(3, F.len(0.9))); const near = Math.hypot(q.x, q.y); if (near < 0.3) return; const two = [[a, '#77736a', 'C'], [o, '#b5573a', 'O']]; for (const [p, ink, name] of q.depth < 0 ? two.reverse() : two) { shadedBall(ctx, p.x, p.y, F.len(2.3), ink); say(ctx, name, p.x, p.y, F.size(1.8, 5), { align: 'center', color: '#100f0c', weight: 800 }); } };
    items.filter(q => q.depth < 0).forEach(put); drawMetal(ctx, X, Y, F.len(3.6), c.el, F.size(2.3, 5.8)); items.filter(q => q.depth >= 0).forEach(put);
  }
}));

/* ------------------------------------------------------------------ shrink */

const STOPS = [57, 60, 64, 68, 71];
export const shrinkFixture = (id, at, { title = 'Fourteen elements in a row' } = {}) =>
  panelFixture('shrink', id, at, { title, cells: [{ dial: 'z', name: 'Element', labels: STOPS.map(z => LN.find(l => l[0] === z)[2]), x0: 3, x1: 66, y: 2, h: 6.6 }] });
registerFixture('shrink', panelHandler(f => {
  const [z, r] = LN.find(l => l[0] === STOPS[dialAt(f, 'z') - 1]);
  return {
    graph: { x: 14, y: 17, w: 48, h: 32, xr: [56, 72], yr: [82, 106], xTicks: [57, 60, 64, 68, 71], yTicks: [85, 90, 95, 100, 105], xLabel: 'Protons', yLabel: 'Radius of the 3+ ion, pm', yLabelY: 14, curves: [{ pts: LN.map(l => [l[0], l[1]]), color: INKS.blue, lw: 0.5 }], points: [{ x: z, y: r, color: INKS.amber, r: 1.2 }] },
    rows: { x: 72, y: 15, w: 44, step: 7.4, size: 2.4, split: 0.68, list: [['Protons', String(z)], ['4f electrons in the ion', String(z - 57)], ['Radius of the ion', `${r.toFixed(0)} pm`]] },
    lines: [['Atoms of group 4', 94, 39.6, 2.1, INKS.dust], ...GROUP4.flatMap(([el, pm], i) => [[`$\\ce{${el}}$`, 78 + i * 16, 46, 2.8, INKS.text], [`${pm} pm`, 78 + i * 16, 52, 2.4]])]
  };
}, { live: false }));
