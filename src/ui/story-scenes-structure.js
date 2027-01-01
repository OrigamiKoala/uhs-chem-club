/**
 * story-scenes-structure.js — the story painters of the optional benches past AP on structure: two in Lanternfall, five in Ligar, one in
 * Lodestone. Spread into their worlds' scene lists.
 *
 * A 960-wide plate, a pure function of `t`. Every level, angle, count and printed number comes from the planners the benches read
 * (`engine/structdata-*.js`, `crystal-cells.js`), every solid from the painter the benches use at 3D Off (`solid-model.js`). `TOS` are the
 * beats' `to` values in `quest-story.js`.
 */

import { paintGraph, sample } from '../learn/table/kits/graph-draw.js';
import { mol, lone, boxes, spread, levels, lewis, bars, tx } from '../learn/table/kits/form-draw.js';
import { paintModel } from '../learn/engine/solid-model.js';
import { levelE, E52, nmOf, LAMP, DE_BROGLIE } from '../learn/engine/structdata-hydrogen.js';
import { chanceAt, PEAK_2S, PEAK_2S_IN, METALS, Z_GA, Z_AL, IE_ROW, LEAD_IE } from '../learn/engine/structdata-exceptions.js';
import { ANGLE, B2H6, AL2CL6 } from '../learn/engine/structdata-shapes.js';
import { tripod, pairOf, tetra, octa, trigonal, unit } from '../learn/engine/structdata-solids.js';
import { fillMO, orderOf, E2P, BO_CO, NO } from '../learn/engine/structdata-mo.js';
import { cellModel, contentsOf, neighbours } from '../learn/engine/crystal-cells.js';
import { CU, R_CU, FE, D_FE, LINES } from '../learn/engine/structdata-cells.js';
import { rowLevels, GAP, NM_SI } from '../learn/engine/structdata-bands.js';
import { C, text, ground, win, ease, lerp } from './story-kit.js';

export const TOS = Object.freeze({
  'one-electron': [0.32, 0.64, 0.95],
  'trend-breaks': [0.32, 0.64, 0.95],
  'hidden-ions': [0.3, 0.6, 0.95],
  'shared-by-three': [0.3, 0.64, 0.95],
  'whose-pair': [0.32, 0.64, 0.95],
  'cell-count': [0.32, 0.64, 0.95],
  'holes-filled': [0.32, 0.64, 0.95],
  'band-gap': [0.32, 0.64, 0.95]
});

const U = 9.6;
const F = { x: v => v * U, y: v => v * U, len: v => v * U, size: a => Math.max(17, a * U * 1.12) };
const RUST = '#c0652b'; const COOL = '#6f8fb0'; const LEAF = '#78a142'; const EMPTY = '#4a4f57';
const G = { x: 14, y: 10, w: 72, h: 32 };

/** Which beat is on, and how far through it (0 to 1). */
function beat(id, t) {
  const tos = TOS[id]; let i = tos.findIndex(to => t <= to + 1e-6); if (i < 0) i = tos.length - 1;
  const from = i ? tos[i - 1] : 0;
  return [i, ease(win(t, from, from + (tos[i] - from) * 0.8))];
}
const title = (ctx, s) => text(ctx, s, 480, 46, { size: 26, color: C.text, weight: 700, align: 'center' });
const foot = (ctx, s, color = C.amber) => text(ctx, s, 480, 505, { size: 25, color, weight: 700, align: 'center' });
const upTo = (pts, p) => pts.slice(0, Math.max(2, Math.ceil(pts.length * p)));
/** A model with its name under it, in the square of `w` units centred on (x, y). */
function solid(ctx, model, x, y, w, name = null, color = C.text, yaw = 0.42) {
  paintModel(ctx, model, F.x(x), F.y(y), F.len(w), yaw); if (name) tx(ctx, F, name, x, y + w / 2 + 2.6, 2.5, color);
}
const star = (hub, el, dirs, o) => mol([[hub, [0, 0, 0]], ...dirs.map(d => [el, d])], dirs.map((_, i) => [0, i + 1]), o);

/* ---- q11-hydrogen: a jump between two levels; the same fall with three protons; electrons as waves ---- */
function oneElectron(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('one-electron', t);
  // The first level of hydrogen is at the foot, zero near the top; the higher levels would touch, so the scale is its square root.
  const high = E => 1 - 0.97 * Math.sqrt(Math.max(0, E / levelE(1)));
  if (i === 0) {
    title(ctx, 'Hydrogen, one electron falling');
    const at = n => high(levelE(n)); const box = { x: 30, y: 13, w: 44, h: 33 };
    levels(ctx, F, box, [1, 2, 3, 4, 5].map(n => ({ E: at(n), label: n < 5 ? `n = ${n}` : '', color: n === 5 || n === 2 ? C.amber : C.text, x0: 11 })));
    const E = lerp(at(5), at(2), ease(win(p, 0.15, 0.7))); ctx.fillStyle = COOL; ctx.beginPath(); ctx.arc(F.x(60), F.y(box.y + box.h * (1 - E)) - 9, 9, 0, 7); ctx.fill();
    if (p > 0.7) { ctx.strokeStyle = '#7a5ad0'; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k <= 60; k++) { const x = 64 + k * 0.38 * win(p, 0.7, 1); const y = box.y + box.h * (1 - at(2)) - 4 + Math.sin(k * 0.62) * 1.3; if (k) ctx.lineTo(F.x(x), F.y(y)); else ctx.moveTo(F.x(x), F.y(y)); } ctx.stroke(); ctx.lineWidth = 1; }
    foot(ctx, p > 0.7 ? `The gap leaves as light, ${Math.round(nmOf(E52))} nm` : 'From level 5 to level 2', p > 0.7 ? C.amber : C.dust);
  } else if (i === 1) {
    title(ctx, 'The same fall, from level 2 to level 1');
    const top = nmOf(levelE(2) - levelE(1)); const shown = win(p, 0, 0.5);
    bars(ctx, F, { x: 8, y: 20, w: 50, step: 15, h: 7, max: 9, lead: 22 }, [['Hydrogen, Z = 1', shown, `${top.toFixed(1)} nm`, COOL], ['The lamp, Z = ?', 9 * shown, `${LAMP[0].toFixed(1)} nm`, C.amber]]);
    tx(ctx, F, 'Energy of the photon', 55, 11, 2.4, C.dust); if (p > 0.55) foot(ctx, 'Nine times the energy is 3 squared: three protons');
  } else {
    title(ctx, 'Electrons through a crystal');
    for (let k = 0; k < 7; k++) { ctx.fillStyle = '#8a8274'; ctx.beginPath(); ctx.arc(F.x(38), F.y(12 + k * 5), F.len(1), 0, 7); ctx.fill(); }
    ctx.strokeStyle = COOL; ctx.lineWidth = 3; for (let k = 0; k < 8; k++) { const x = 8 + ((k * 3.6 + p * 20) % 28.8); ctx.beginPath(); ctx.moveTo(F.x(x), F.y(12)); ctx.lineTo(F.x(x), F.y(42)); ctx.stroke(); }
    ctx.fillStyle = '#1a2118'; ctx.beginPath(); ctx.arc(F.x(72), F.y(27), F.len(16), 0, 7); ctx.fill(); ctx.strokeStyle = '#9fd08a'; for (const [r, b] of [[4, 1], [8, 0.75], [12, 0.45]]) { ctx.globalAlpha = b * p; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(F.x(72), F.y(27), F.len(r), 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; ctx.lineWidth = 1;
    foot(ctx, `A wavelength of ${Math.round(DE_BROGLIE)} pm, about the gap between atoms`);
  }
}

/* ---- q12-exceptions: where a 2s electron is; oxygen's shared box; lead's inner pair ---- */
function trendBreaks(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('trend-breaks', t);
  if (i === 0) {
    title(ctx, 'A 2s electron, and how far out it is');
    paintGraph(ctx, F, { ...G, xr: [0, 600], yr: [0, 0.21], xTicks: [0, 100, 200, 300, 400, 500, 600], yTicks: [], xLabel: 'Distance from the nucleus (pm)', yLabel: 'Chance', curves: [{ pts: upTo(sample(r => chanceAt(2, 0, r), 0, 600, 150), p), color: C.amber, lw: 0.5 }], vlines: p > PEAK_2S / 600 ? [{ x: PEAK_2S_IN, color: COOL, label: 'close in' }, { x: PEAK_2S, color: C.dust, label: `${Math.round(PEAK_2S)} pm`, align: 'right' }] : [] });
    foot(ctx, 'Now and then it is inside the inner shell');
  } else if (i === 1) {
    title(ctx, 'Filling the 2p boxes');
    [['Nitrogen', 3, 17], ['Oxygen', 4, 36]].forEach(([name, n, y], k) => { tx(ctx, F, name, 10, y, 2.9, k ? C.amber : C.text, 'left'); boxes(ctx, F, 42, y, spread(n, 3), { s: 8, lit: k && p > 0.4 ? 0 : -1 }); tx(ctx, F, `${IE_ROW[k + 1][1]} kJ/mol`, 76, y, 2.8, k ? C.amber : C.text); });
    tx(ctx, F, 'To remove one electron', 76, 9.6, 2.2, C.dust); foot(ctx, 'Two in one box repel, so oxygen gives one up sooner');
  } else if (p < 0.5) {
    title(ctx, 'Ten more electrons, and ten more protons');
    const r = v => v / 122 * 9; [['Al', 'Aluminum', 28, '#a9adb0', Z_AL], ['Ga', 'Gallium', 68, '#8fa0b4', Z_GA]].forEach(([el, name, x, color, z]) => { paintModel(ctx, { balls: [{ p: [0, 0, 0], r: 1, color }], rods: [], lobes: [], box: null, reach: 1 }, F.x(x), F.y(24), F.len(2 * r(METALS[el].r)), 0); tx(ctx, F, name, x, 38, 2.9); tx(ctx, F, `feels ${z.toFixed(2)}+, ${METALS[el].r} pm`, x, 43, 2.5, C.amber); });
    foot(ctx, 'Gallium holds its outer electron tighter');
  } else {
    title(ctx, 'Lead, one electron after another');
    bars(ctx, F, { x: 8, y: 15, w: 54, step: 8.4, h: 5, max: 4500, lead: 14 }, LEAD_IE.map((v, k) => [`${k + 1}${['st', 'nd', 'rd', 'th'][k]}`, v * win(p, 0.5, 0.75), `${v} kJ/mol`, k < 2 ? COOL : C.amber]));
    foot(ctx, 'The last two cost so much that lead often keeps them');
  }
}

/* ---- q10-angles: what nitrogen keeps; the pairs fluorine pulls out; two ions in one formula ---- */
const DOWN2 = angle => pairOf(angle);
function hiddenIons(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('hidden-ions', t);
  if (i === 0) {
    title(ctx, 'What nitrogen keeps to itself');
    [['$\\ce{NO2+}$', 0, ANGLE.plus], ['$\\ce{NO2}$', 1, ANGLE.none], ['$\\ce{NO2-}$', 2, ANGLE.minus]].forEach(([name, n, a], k) => {
      if (p < k * 0.3) return; const x = 19 + k * 31; const lobes = n ? [lone([0, 0, 0], [0, 1, 0], n === 2 ? { long: 0.42, wide: 0.3 } : { long: 0.36, wide: 0.15 })] : [];
      solid(ctx, mol([['N', [0, 0, 0]], ...DOWN2(a).map(d => ['O', d])], [[0, 1, 1], [0, 2, 1]], { reach: 1.3, lobes }), x, 23, 27, null, C.text, 0); tx(ctx, F, name, x, 11, 3.2); tx(ctx, F, `${a}°`, x, 40, 3.6, C.amber);
    });
    foot(ctx, 'More left on nitrogen, a narrower angle');
  } else if (i === 1) {
    title(ctx, 'Whose end the bonding pairs lie at');
    [['$\\ce{NH3}$', 'H', ANGLE.NH3, 0.36], ['$\\ce{NF3}$', 'F', ANGLE.NF3, 0.68]].forEach(([name, el, a, near], k) => {
      if (p < k * 0.4) return; const x = 28 + k * 42; const dirs = tripod(a); const m = star('N', el, dirs, { reach: 1.28, lobes: [lone([0, 0, 0], [0, 1, 0], { long: 0.4, wide: 0.27 })] });
      m.balls.push(...dirs.map(d => ({ p: d.map(v => v * near), r: 0.13, color: '#c98a34' }))); solid(ctx, m, x, 24, 30); tx(ctx, F, `${name}  ${a}°`, x, 42, 3.2, k ? C.amber : C.text);
    });
    foot(ctx, 'Held far out, the pairs crowd less and the angle closes');
  } else {
    title(ctx, 'Two units of the solid');
    const gap = ease(win(p, 0.25, 0.8));
    solid(ctx, star('P', 'Cl', tetra, { reach: 1.36 }), lerp(33, 27, gap), 25, 28); solid(ctx, star('P', 'Cl', octa, { reach: 1.36 }), lerp(65, 71, gap), 25, 28);
    if (p > 0.8) { tx(ctx, F, '$\\ce{PCl4+}$', 27, 43, 3.4, C.amber); tx(ctx, F, '$\\ce{PCl6-}$', 71, 43, 3.4, C.amber); }
    foot(ctx, 'One chlorine has crossed over and taken a pair with it');
  }
}

/* ---- q11-deficient: a lone pair fills boron's gap; a pair across three atoms; a bridge of whole bonds ---- */
const EMPTY_P = (p = [0, 0, 0], o = {}) => [[0, 1, 0], [0, -1, 0]].map(d => ({ p: p.map((v, i) => v + d[i] * 0.35), d, long: 0.34, wide: 0.2, color: '#8e9aa5', ...o }));
/** Two metal atoms `L` apart with two atoms bridging them, above and below, and two outer atoms on each. */
function bridged(hub, el, L, rise, out, o) {
  const atoms = [[hub, [-L / 2, 0, 0]], [hub, [L / 2, 0, 0]], [el, [0, rise, 0]], [el, [0, -rise, 0]]]; const bonds = [[0, 2], [0, 3], [1, 2], [1, 3]];
  for (const s of [-1, 1]) for (const q of [-1, 1]) { atoms.push([el, [s * (L / 2 + out * 0.5), 0, q * out * 0.86]]); bonds.push([s < 0 ? 0 : 1, atoms.length - 1]); }
  return mol(atoms, bonds, o);
}
function sharedByThree(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('shared-by-three', t);
  if (i === 0) {
    title(ctx, 'Two gases meet'); const near = ease(win(p, 0.1, 0.75)); const gap = lerp(30, 15.5, near);
    const joined = near > 0.98; solid(ctx, star('B', 'F', trigonal.map(d => [d[1] * 0.25 - (joined ? 0.3 : 0), d[2], d[0]]).map(unit), { reach: 1.5, lobes: joined ? [] : [[1, 0, 0], [-1, 0, 0]].map(d => ({ p: d.map(v => v * 0.35), d, long: 0.34, wide: 0.2, color: '#8e9aa5' })) }), 50 - gap / 2, 25, 27, null, C.text, 0.3);
    solid(ctx, star('N', 'H', tripod(107).map(d => [-d[1], d[0], d[2]]), { reach: 1.5, lobes: [lone([0, 0, 0], [-1, 0, 0], { long: 0.42, wide: 0.24 })] }), 50 + gap / 2, 25, 27, null, C.text, 0.3);
    tx(ctx, F, '$\\ce{BF3}$', 50 - gap / 2 - 6, 42, 3.2); tx(ctx, F, '$\\ce{NH3}$', 50 + gap / 2 + 6, 42, 3.2); foot(ctx, joined ? 'Nitrogen\'s pair fills boron\'s empty orbital' : 'Boron is one pair short', joined ? C.amber : C.dust);
  } else if (i === 1) {
    title(ctx, 'Diborane'); const pair = { long: 0.62, wide: 0.17, color: '#c98a34' };
    solid(ctx, bridged('B', 'H', 1.5, 0.82, 1, { reach: 1.7, lobes: p > 0.5 ? [[0, 0.68, 0], [0, -0.68, 0]].map(q => ({ p: q, d: [1, 0, 0], ...pair })) : [] }), 32, 26, 42);
    tx(ctx, F, `${B2H6.electrons} electrons in all`, 76, 14, 2.5); tx(ctx, F, `${B2H6.touching * 2} in the outer bonds`, 76, 21, 2.5); if (p > 0.35) tx(ctx, F, `${B2H6.left} for two bridges`, 76, 28, 2.5, C.amber); if (p > 0.6) { tx(ctx, F, `outer ${B2H6.end} pm`, 76, 37, 2.4, C.dust); tx(ctx, F, `bridge ${B2H6.bridge} pm`, 76, 42, 2.4, C.dust); }
    foot(ctx, 'One pair over three atoms: each link is half a bond');
  } else {
    title(ctx, 'Aluminum chloride as a vapor');
    const near = ease(win(p, 0.1, 0.7));
    if (near < 0.98) for (const s of [-1, 1]) solid(ctx, star('Al', 'Cl', trigonal, { reach: 1.38 }), 50 + s * lerp(24, 12, near), 25, 27);
    else solid(ctx, bridged('Al', 'Cl', 1.55, 0.78, 1, { reach: 2.05, lobes: [] }), 50, 25, 46);
    foot(ctx, near < 0.98 ? 'Six electrons round each aluminum' : `Each bridge is two whole bonds: ${AL2CL6.electrons} electrons round each`, near < 0.98 ? C.dust : C.amber);
  }
}

/* ---- q12-unlike: where the pair lies; filling the levels; which end bonds ---- */
function whosePair(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('whose-pair', t);
  if (i === 0) {
    title(ctx, 'Levels of carbon, oxygen and the bond'); const Y = E => 44 - (E + 20) * 2.1; const line = (x, E, wide, color) => { ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(F.x(x - wide / 2), F.y(Y(E))); ctx.lineTo(F.x(x + wide / 2), F.y(Y(E))); ctx.stroke(); ctx.lineWidth = 1; };
    const low = E2P.O - 2.2; const top = E2P.C + 3.4; ctx.setLineDash([5, 6]); ctx.strokeStyle = C.dust; for (const [x0, E0, x1] of [[24, E2P.C, 43], [76, E2P.O, 57]]) for (const E1 of [low, top]) { ctx.globalAlpha = win(p, 0.3, 0.6) * 0.8; ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(Y(E0))); ctx.lineTo(F.x(x1), F.y(Y(E1))); ctx.stroke(); } ctx.setLineDash([]); ctx.globalAlpha = 1;
    line(18, E2P.C, 12, '#9a938a'); line(82, E2P.O, 12, RUST); tx(ctx, F, 'C 2p', 18, Y(E2P.C) - 3.4, 2.8); tx(ctx, F, 'O 2p', 82, Y(E2P.O) - 3.4, 2.8); if (p > 0.45) { line(50, low, 14, C.amber); line(50, top, 14, C.dust); tx(ctx, F, 'bonding', 50, Y(low) + 3.6, 2.5, C.amber); tx(ctx, F, 'antibonding', 50, Y(top) - 3.2, 2.5, C.dust); }
    foot(ctx, 'The bonding level lies near oxygen\'s, so its pair does too');
  } else if (i === 1) {
    title(ctx, 'Count what bonds, less what does not');
    const rows = fillMO(Math.round(lerp(0, 10, win(p, 0, 0.7)))); rows.slice(0, 5).forEach((r, k) => { const y = 42 - k * 7.2; tx(ctx, F, r.label || r.id, 30, y, 2.4, r.anti ? C.dust : C.text, 'right'); boxes(ctx, F, 44, y, spread(r.n, r.boxes), { s: 6, color: r.anti ? COOL : undefined }); });
    if (p > 0.7) { tx(ctx, F, '$\\ce{CO}$', 76, 16, 3.6); tx(ctx, F, `bond order ${BO_CO}`, 76, 22, 2.8, C.amber); tx(ctx, F, '$\\ce{NO}$ to $\\ce{NO+}$', 76, 33, 3); tx(ctx, F, `${NO.order} to ${NO.ion}`, 76, 39, 2.8, C.amber); }
    foot(ctx, 'Take away an antibonding electron and the bond gets stronger', p > 0.7 ? C.amber : C.dust);
  } else {
    title(ctx, 'Carbon\'s end faces the metal');
    const gold = '#c98a34'; const near = ease(win(p, 0.1, 0.8));
    solid(ctx, mol([['O', [-0.55, 0, 0]], ['C', [0.55, 0, 0]]], [[0, 1, 3]], { reach: 1.8, lobes: [{ p: [1.12, 0, 0], d: [1, 0, 0], long: 0.62, wide: 0.44, color: gold }, { p: [-0.99, 0, 0], d: [-1, 0, 0], long: 0.26, wide: 0.2, color: gold }] }), lerp(28, 36, near), 26, 38, null, C.text, 0.15);
    solid(ctx, { balls: [{ p: [0, 0, 0], r: 0.9, color: '#8ba07f' }], rods: [], lobes: [], box: null, reach: 1 }, lerp(82, 63, near), 26, 17); tx(ctx, F, 'Ni', lerp(82, 63, near), 38, 3);
    foot(ctx, 'The highest filled orbital is mostly carbon\'s');
  }
}

/* ---- q13-cells: what one cell owns; the line along which copper touches; a density from X-rays ---- */
function cellCount(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('cell-count', t);
  if (i === 0) {
    title(ctx, 'What belongs to one cell of copper');
    const cut = p > 0.45; solid(ctx, cellModel('fcc', cut ? 'cut' : 'whole'), 30, 26, cut ? 32 : 40, null, C.text, 0.5);
    tx(ctx, F, '8 corners, an eighth of each', 74, 17, 2.4, cut ? C.text : C.dust); tx(ctx, F, '6 faces, half of each', 74, 25, 2.4, cut ? C.text : C.dust); if (p > 0.7) tx(ctx, F, `${contentsOf('fcc').Cu} atoms`, 74, 35, 3.6, C.amber);
    foot(ctx, 'Cut at the faces, the pieces add up');
  } else if (i === 1) {
    title(ctx, 'One face of the cell'); const s = 30; const x0 = 20; const y0 = 11; const r = s * Math.SQRT2 / 4; const pts = [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]];
    ctx.save(); ctx.beginPath(); ctx.rect(F.x(x0), F.y(y0), F.len(s), F.len(s)); ctx.clip(); ctx.fillStyle = '#b8703a'; for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(F.x(x0 + x), F.y(y0 + y), F.len(r), 0, 7); ctx.fill(); ctx.strokeStyle = '#6b3d1e'; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(F.x(x0), F.y(y0), F.len(s), F.len(s)); const q = win(p, 0.1, 0.6); ctx.strokeStyle = C.text; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y0 + s)); ctx.lineTo(F.x(x0 + s * q), F.y(y0 + s - s * q)); ctx.stroke(); ctx.lineWidth = 1;
    tx(ctx, F, `edge ${CU.a} pm`, 74, 17, 2.7); if (p > 0.5) tx(ctx, F, 'diagonal = 4 radii', 74, 25, 2.7); if (p > 0.75) tx(ctx, F, `radius ${Math.round(R_CU)} pm`, 74, 35, 3.2, C.amber);
    foot(ctx, 'The atoms touch along the diagonal');
  } else {
    title(ctx, 'A bar with no label'); solid(ctx, cellModel('bcc', 'cut'), 27, 26, 30, null, C.text, 0.5);
    tx(ctx, F, `edge ${FE.a} pm, from X-rays`, 72, 15, 2.5); tx(ctx, F, `${contentsOf('bcc').Fe} atoms in a cell`, 72, 23, 2.5); if (p > 0.5) tx(ctx, F, `$${D_FE.toFixed(2)}\\,\\frac{\\text{g}}{\\text{cm}^3}$`, 72, 34, 4, C.amber);
    foot(ctx, p > 0.5 ? 'A density worked out, to check against the balance' : 'Two figures are enough', p > 0.5 ? C.amber : C.dust);
  }
}

/* ---- q14-ionic: size picks the hole; ions counted like atoms; the floating crystal ---- */
function holesFilled(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('holes-filled', t);
  if (i === 0) {
    title(ctx, 'The wider the cation, the more it touches');
    [['zns', 'Zn', 'S', 'ZnS'], ['nacl', 'Na', 'Cl', 'NaCl'], ['cscl', 'Cs', 'Cl', 'CsCl']].forEach(([id, a, b, f], k) => { if (p < k * 0.3) return; const x = 19 + k * 31; solid(ctx, cellModel(id, 'open'), x, 25, 27, null, C.text, 0.5); tx(ctx, F, `$\\ce{${f}}$`, x, 11.5, 3); tx(ctx, F, `touches ${neighbours(id, a, b)}`, x, 42, 2.8, C.amber); });
    foot(ctx, 'Zinc, sodium, cesium: each larger than the last');
  } else if (i === 1) {
    title(ctx, 'Table salt, one cell'); solid(ctx, cellModel('nacl', p > 0.4 ? 'cut' : 'whole'), 30, 26, p > 0.4 ? 32 : 38, null, C.text, 0.5); const n = contentsOf('nacl');
    if (p > 0.4) { tx(ctx, F, `chloride  ${n.Cl}`, 74, 20, 3); tx(ctx, F, `sodium  ${n.Na}`, 74, 29, 3); }
    foot(ctx, 'The shares give the formula, one to one');
  } else {
    title(ctx, 'The crystal that floats'); solid(ctx, cellModel('mgcni3', p > 0.35 ? 'cut' : 'open'), 30, 26, 34, null, C.text, 0.5); const n = contentsOf('mgcni3');
    [['Mg at the corners', n.Mg], ['C in the middle', n.C], ['Ni on the faces', n.Ni]].forEach(([s, v], k) => { if (p > 0.35 + k * 0.15) tx(ctx, F, `${s}: ${v}`, 74, 16 + k * 7, 2.6); }); if (p > 0.85) tx(ctx, F, '$\\ce{MgCNi3}$', 74, 39, 3.8, C.amber);
    foot(ctx, 'Nobody had to dissolve it to find the formula');
  }
}

/* ---- q9-bands: levels run together; heat and the gap; which light counts ---- */
function bandGap(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('band-gap', t);
  if (i === 0) {
    title(ctx, 'Sodium, atom by atom'); const base = 41; const tall = 29;
    [[2, '2 atoms'], [4, '4'], [8, '8'], [60, 'a crystal']].forEach(([n, name], k) => {
      if (p < k * 0.22) return; const x = 17 + k * 22; rowLevels(n).forEach((e, q) => { ctx.strokeStyle = q < n / 2 ? '#c98a34' : EMPTY; ctx.lineWidth = n > 20 ? 6 : 4; ctx.beginPath(); ctx.moveTo(F.x(x - 6), F.y(base - e * tall)); ctx.lineTo(F.x(x + 6), F.y(base - e * tall)); ctx.stroke(); }); ctx.lineWidth = 1; tx(ctx, F, name, x, 45.6, 2.5);
    });
    foot(ctx, 'Half the band is filled, so the metal conducts');
  } else if (i === 1) {
    title(ctx, 'Two solids with a gap'); const k = 4.1;
    [['diamond', GAP.C, 30], ['silicon', GAP.Si, 70]].forEach(([name, g, x]) => { const y1 = 38.6; ctx.fillStyle = '#c98a34'; ctx.fillRect(F.x(x - 9), F.y(y1 - 4), F.len(18), F.len(7)); ctx.fillStyle = EMPTY; ctx.fillRect(F.x(x - 9), F.y(y1 - 4 - g * k - 6), F.len(18), F.len(6)); tx(ctx, F, `${g} eV`, x + 15, y1 - 4 - g * k / 2, 2.8, C.text); tx(ctx, F, name, x, 44.9, 2.7); if (g < 2) for (let q = 0; q < 5; q++) { const u = win(p, 0.2 + q * 0.08, 0.6 + q * 0.08); ctx.fillStyle = COOL; ctx.beginPath(); ctx.arc(F.x(x - 6 + q * 3), F.y(lerp(y1 - 2.6, y1 - 4 - g * k - 1.6, u)), 7, 0, 7); ctx.fill(); } });
    foot(ctx, 'Heat lifts a few electrons over silicon\'s gap');
  } else {
    title(ctx, 'Light on the silicon panel'); const X = v => 12 + ((v - 400) / 1600) * 76;
    ctx.fillStyle = '#25211a'; ctx.fillRect(F.x(12), F.y(18), F.len(76), F.len(14)); ctx.fillStyle = '#c98a34'; ctx.fillRect(F.x(12), F.y(18), F.len((X(NM_SI) - 12) * win(p, 0, 0.5)), F.len(14));
    for (const v of [400, 800, 1200, 1600, 2000]) tx(ctx, F, String(v), X(v), 35.5, 2.3, C.dust); tx(ctx, F, 'Wavelength (nm)', 50, 40.5, 2.4, C.dust); tx(ctx, F, 'Sunlight and white lamps', 28, 14.6, 2.3); if (p > 0.5) { tx(ctx, F, 'Heat lamps', 74, 14.6, 2.3); tx(ctx, F, 'goes through', 67, 25, 2.8, C.dust); } tx(ctx, F, 'works', 27, 25, 2.8, '#14130f');
    foot(ctx, `Past ${Math.round(NM_SI / 10) * 10} nm no photon can cross the gap`);
  }
}

export const LANTERNFALL_STRUCTURE_SCENES = { 'one-electron': oneElectron, 'trend-breaks': trendBreaks };
export const LIGAR_STRUCTURE_SCENES = { 'hidden-ions': hiddenIons, 'shared-by-three': sharedByThree, 'whose-pair': whosePair, 'cell-count': cellCount, 'holes-filled': holesFilled };
export const LODESTONE_STRUCTURE_SCENES = { 'band-gap': bandGap };
