/**
 * kits/matter-osmosis.js — the instruments of Mirrowen's q9-particles (Counting Particles), on the matter kit.
 *
 *   COLD BATH (`coolbath`)   sugar water frozen at four strengths, and one bottle whose strength was never written down
 *   ICE BESIDE IT (`watchice`) the vapor pressure of ice and of a solution, at three temperatures
 *   PARTICLES (`ioncount`)   four beakers and what they were made from; or one acid, only partly apart, with its freezing point measured
 *   COOLING (`supercool`)    a thermometer in a solution as it cools, with the slow stretch run back
 *   U-TUBE (`utube`)         water and a solution on two sides of a membrane: the levels, and how much water crosses each way
 *
 * Every figure is `engine/matterdata-osmosis.js`'s. The U-tube is built of glass and steel at 3D On (`engine/utube3d.js`).
 */

import { registerFixture } from './matter-registry.js';
import { INKS, dialAt, sample } from './graph-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { buildUTube } from '../../engine/utube3d.js';
import { BATH, freezeAt, BRINE_TEMPS, brineAt, iceP, coldWaterP, BRINE_X, FOUR, ACID, ACID_FALL, SALTS, UNKNOWN, COOL, coolAt, runBack, MEET_MIN, MEET_T, TUBE, TUBE_H, PROTEIN, PROTEIN_P, heightOf } from '../../engine/matterdata-osmosis.js';

const WATER = '#6f9cc0'; const SUGAR = '#e59b24'; const ICE = '#d5e3ea';
const WIN = { x: 5, y: 15, w: 34, h: 36 };
const neg = v => String(v).replace('-', '−');
const deg = (v, d = 2) => `$${neg(v.toFixed(d))}\\,^\\circ\\text{C}$`;
const MOLAL = '\\frac{\\text{mol}}{\\text{kg}}';

/* ------------------------------------------------------------------ coolbath */

export const coolbathFixture = (id, at, { title = 'Glucose water, frozen' } = {}) =>
  panelFixture('coolbath', id, at, { clear: 42, title, cells: [{ dial: 'm', name: 'Glucose, mol per kg of water', label: `$${MOLAL}$`, lead: 9, labels: [...BATH.kg.map(v => v.toFixed(2)), 'unmarked'], x0: 3, x1: 86, y: 2, h: 6.8 }] });
registerFixture('coolbath', panelHandler(f => {
  const i = dialAt(f, 'm') - 1; const known = BATH.kg[i]; const m = known ?? BATH.unknown; const T = freezeAt(m);
  return {
    glass: [{ key: 'bath', win: WIN, shape: 'beaker', h: 24, level: 0.8, tint: '#a9c4d4', sig: `m${i}`, tempC: T, contents: [...(m ? [{ f: 'C6H12O6', phase: 'aq', n: Math.round(m * 8), color: SUGAR, r: 1.7 }] : []), { f: 'H2O', phase: 'aq', n: 14, color: WATER, r: 1.1 }, { f: 'H2O', phase: 's', n: 14, color: ICE, r: 1.1 }] }],
    key: { list: [{ color: SUGAR, f: 'C6H12O6', label: 'glucose' }, { color: ICE, f: 'H2O', label: 'ice' }], x: 6, y: 55.4, w: 32 },
    graph: {
      x: 58, y: 17, w: 56, h: 28, xr: [0, 1.1], yr: [-2.2, 0.2], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0, [-1, '−1'], [-2, '−2']], xLabel: `Glucose, $${MOLAL}$ of water`, yLabel: 'Freezing point, $^\\circ\\text{C}$', yLabelY: 13.6,
      curves: [], points: BATH.kg.map((v, k) => ({ x: v, y: freezeAt(v), color: k === i ? INKS.amber : INKS.text, r: k === i ? 1.3 : 0.9 })), hlines: known == null ? [{ y: T, color: INKS.amber }] : []
    },
    lines: [[`Freezes at ${deg(T)}`, 86, 58.4, 2.9, INKS.amber]]
  };
}));

/* ------------------------------------------------------------------ watchice */

export const watchiceFixture = (id, at, { title = 'Ice and a solution' } = {}) =>
  panelFixture('watchice', id, at, { clear: 50, title, cells: [{ dial: 't', name: 'Temperature', label: '$^\\circ\\text{C}$', lead: 8, labels: BRINE_TEMPS.map(t => neg(t.toFixed(1))), x0: 3, x1: 62, y: 2, h: 6.6 }] });
registerFixture('watchice', panelHandler(f => {
  const r = brineAt(BRINE_TEMPS[dialAt(f, 't') - 1]); const n = v => Math.round(v / 55);
  const vap = v => ({ f: 'H2O', phase: 'g', n: n(v), color: '#b9d0e2', r: 1 });
  return {
    glass: [
      { key: 'ice', name: 'Ice', win: { x: 4, y: 15, w: 20, h: 32 }, shape: 'beaker', h: 22, sealed: true, sig: `i${r.t}`, tempC: r.t, contents: [{ f: 'H2O', phase: 's', n: 24, color: ICE, r: 1.2 }, vap(r.ice)] },
      { key: 'sol', name: 'Solution', win: { x: 29, y: 15, w: 20, h: 32 }, shape: 'beaker', h: 22, sealed: true, sig: `s${r.t}`, tempC: r.t, level: 0.36, tint: '#8fb0c9', contents: [{ f: 'C6H12O6', phase: 'aq', n: 2, color: SUGAR, r: 1.7 }, { f: 'H2O', phase: 'aq', n: 10, color: WATER, r: 1.1 }, vap(r.brine)] }
    ],
    lines: [[`${r.ice.toFixed(0)} Pa`, 14, 51.6, 2.9, INKS.amber], [`${r.brine.toFixed(0)} Pa`, 39, 51.6, 2.9, INKS.amber], ['Vapor pressure', 26.5, 58, 2.1, INKS.dust]],
    graph: {
      x: 66, y: 15, w: 50, h: 34, xr: [-7, 1], yr: [340, 660], xTicks: [[-6, '−6'], [-4, '−4'], [-2, '−2'], 0], yTicks: [400, 500, 600], xLabel: 'Temperature, $^\\circ\\text{C}$', yLabel: 'Vapor pressure, Pa', yLabelY: 12.6,
      curves: [{ pts: sample(iceP, -7, 0, 40), color: ICE, lw: 0.5 }, { pts: sample(t => BRINE_X * coldWaterP(t), -7, 1, 40), color: SUGAR, lw: 0.5 }],
      vlines: [{ x: r.t, color: INKS.axis }], points: [{ x: r.t, y: r.ice, color: ICE, r: 1.1 }, { x: r.t, y: r.brine, color: SUGAR, r: 1.1 }]
    }
  };
}, {
  draw: (ctx, F) => { for (const [x, ink, t] of [[72, ICE, 'ice'], [90, SUGAR, 'solution']]) { ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(57.4), F.len(4), Math.max(2, F.len(0.5))); ctx.fillStyle = INKS.text; ctx.font = `700 ${F.size(2, 5)}px "Quantico", monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, F.x(x + 5), F.y(57.7)); } }
}));

/* ------------------------------------------------------------------ ioncount */

const ION_INK = { 'C6H12O6': SUGAR, 'C2H5OH': '#b5694a', 'Na+': '#a78bc0', 'Cl-': '#8a9a5a', 'Ca2+': '#c8bfae' };
const ION_TEXT = { 'C6H12O6': 'glucose', 'C2H5OH': 'ethanol', 'Na+': '$\\ce{Na+}$', 'Cl-': '$\\ce{Cl-}$', 'Ca2+': '$\\ce{Ca^{2+}}$' };
/** `mode` 'four': four solutions, none frozen yet. 'acid': one weak acid whose freezing point is known. 'salt': an unnamed chloride and four names. */
export const ioncountFixture = (id, at, { title = 'Four solutions', mode = 'four' } = {}) =>
  panelFixture('ioncount', id, at, { clear: 32, title, mode, cells: mode === 'four' ? [{ dial: 's', name: 'Solution', labels: FOUR.map(s => s.name), plain: ['glucose', 'NaCl', 'CaCl2', 'ethanol'], x0: 3, x1: 92, y: 2, h: 6.8 }] : [] });
registerFixture('ioncount', panelHandler(f => {
  if (f.props.mode === 'acid') {
    return {
      glass: [{ key: 'acid', win: WIN, shape: 'beaker', h: 24, level: 0.8, tint: '#a9c4d4', contents: [{ f: 'HF', phase: 'aq', n: 10, color: SUGAR, r: 1.4 }, { f: 'F-', phase: 'aq', n: 3, color: '#8a9a5a', r: 1.2 }, { f: 'H3O+', phase: 'aq', n: 3, color: '#d44d3d', r: 1.4 }] }],
      key: { list: [{ color: SUGAR, f: 'HF', label: '$\\ce{HF}$' }, { color: '#8a9a5a', f: 'F-', label: '$\\ce{F-}$' }, { color: '#d44d3d', f: 'H3O+', label: '$\\ce{H3O+}$' }], x: 3, y: 55.4, w: 40 },
      rows: { x: 52, y: 19, w: 63, step: 9.4, size: 2.7, split: 0.56, list: [['$\\ce{HF}$ added', `$${ACID.m.toFixed(4)}\\,${MOLAL}$`], ['Freezes at', `$${neg((-ACID_FALL).toFixed(4))}\\,^\\circ\\text{C}$`], ['$K_f$ of water', '$1.86\\,\\frac{^\\circ\\text{C}\\cdot\\text{kg}}{\\text{mol}}$', INKS.text], ['Reaction', '$\\ce{HF + H2O <=> H3O+ + F-}$', INKS.text]] }
    };
  }
  if (f.props.mode === 'salt') {
    return {
      glass: [{ key: 'salt', win: { ...WIN, w: 26 }, shape: 'beaker', h: 24, level: 0.7, tint: '#a9c4d4', tempC: -UNKNOWN.fall, solid: false, contents: [{ f: 'Cl-', phase: 'aq', n: 12, color: '#8a9a5a', r: 1.5 }, { f: null, phase: 'aq', n: 6, color: '#c8bfae', r: 1.25 }] }],
      key: { list: [{ color: '#c8bfae', label: '$\\ce{X^{2+}}$' }, { color: '#8a9a5a', f: 'Cl-', label: '$\\ce{Cl-}$' }], x: 4, y: 55.4, w: 28 },
      rows: { x: 37, y: 19, w: 37, step: 9.6, size: 2.5, split: 0.42, list: [['Salt', `${UNKNOWN.g.toFixed(2)} g`], ['Water', `${UNKNOWN.water.toFixed(1)} g`], ['Freezes at', `$${neg((-UNKNOWN.fall).toFixed(2))}\\,^\\circ\\text{C}$`], ['$K_f$', '$1.86\\,\\frac{^\\circ\\text{C}\\cdot\\text{kg}}{\\text{mol}}$', INKS.text]] },
      lines: [['Molar mass, $\\frac{\\text{g}}{\\text{mol}}$', 99, 12.6, 2.2, INKS.dust], ...SALTS.flatMap(([, sp, M], i) => [[`$\\ce{${sp}}$`, 86, 21 + i * 9.6, 2.7, INKS.text, { align: 'left' }], [M.toFixed(1), 115, 21 + i * 9.6, 2.7, INKS.amber, { align: 'right' }]])]
    };
  }
  const s = FOUR[dialAt(f, 's') - 1]; const units = Math.round(s.m * 20);
  return {
    glass: [{ key: 'four', win: WIN, shape: 'beaker', h: 24, level: 0.8, tint: '#a9c4d4', sig: s.id, contents: [...s.ions.map(([sp, k]) => ({ f: sp, phase: 'aq', n: units * k, color: ION_INK[sp], r: sp === 'Cl-' ? 1.5 : sp === 'C6H12O6' ? 1.8 : 1.25 })), { f: 'H2O', phase: 'aq', n: 8, color: '#40596b', r: 0.9 }] }],
    key: { list: s.ions.map(([sp]) => ({ color: ION_INK[sp], f: sp, label: ION_TEXT[sp] })), x: 8, y: 55.4, w: 14 * s.ions.length },
    rows: { x: 52, y: 20, w: 62, step: 10, size: 2.8, split: 0.55, list: FOUR.map((q, i) => [q.name, `$${q.m.toFixed(2)}\\,${MOLAL}$`, i === dialAt(f, 's') - 1 ? INKS.amber : INKS.text]) }
  };
}));

/* ------------------------------------------------------------------ supercool */

export const supercoolFixture = (id, at, { title = 'A solution, cooling' } = {}) =>
  panelFixture('supercool', id, at, { title, cells: [{ dial: 'v', name: 'View', labels: ['Measured', 'Slow stretch run back'], x0: 26, x1: 94, y: 2, h: 6.6 }] });
registerFixture('supercool', panelHandler(f => {
  const back = dialAt(f, 'v') === 2; const drop = (COOL.T0 - COOL.low) / COOL.rate;
  return {
    graph: {
      x: 14, y: 14, w: 102, h: 38, xr: [0, COOL.end], yr: [-5.4, 6.6], xTicks: [0, 5, 10, 15, 20, 25], yTicks: [[-4, '−4'], [-2, '−2'], 0, 2, 4, 6], xLabel: 'Time, minutes', yLabel: 'Temperature, $^\\circ\\text{C}$', yLabelY: 11.6,
      curves: [{ pts: sample(coolAt, 0, COOL.end, 200), color: INKS.blue, lw: 0.55 }, ...(back ? [{ pts: [[MEET_MIN - 1.5, runBack(MEET_MIN - 1.5)], [drop + 2, runBack(drop + 2)]], color: INKS.amber, dash: true }] : [])],
      points: [
        { x: drop, y: COOL.low, color: INKS.text, r: 1, label: `lowest, ${neg(COOL.low.toFixed(1))}`, dx: -2, dy: 2.6, align: 'right' },
        { x: drop + 1.6, y: COOL.top, color: INKS.text, r: 1, label: `after the jump, ${neg(COOL.top.toFixed(1))}`, dx: 2, dy: -2.6 },
        ...(back ? [{ x: MEET_MIN, y: MEET_T, color: INKS.amber, r: 1.2, label: `lines meet, ${neg(MEET_T.toFixed(1))}`, dx: -2, dy: 2.4, align: 'right' }] : [])
      ]
    }
  };
}));

/* ------------------------------------------------------------------ utube */

/** `mode` 'rise': one tube at three times, with the water crossing each way. 'protein': the levels at rest, and the pressure they stand for. */
export const utubeFixture = (id, at, { title = 'Water and a solution', mode = 'rise' } = {}) =>
  panelFixture('utube', id, at, { clear: 52, title, mode, cells: mode === 'rise' ? [{ dial: 't', name: 'Time', labels: TUBE.times, x0: 3, x1: 92, y: 2, h: 6.6 }] : [] });
export function utubeRead(f) {
  if (f.props.mode === 'protein') return { cm: heightOf(PROTEIN_P), share: 1, into: 40, out: 40, full: heightOf(PROTEIN_P) };
  const share = TUBE.share[dialAt(f, 't') - 1];
  return { cm: TUBE_H * share, share, into: 40, out: Math.round(24 + 16 * share), full: TUBE_H };
}
const U = { x: 6, y: 12, w: 44, h: 46, arm: 9 };
function drawTube(ctx, F, f, b) {
  if (b.bodies) return;
  const r = utubeRead(f); const { x, y, w, h, arm } = U; const mid = y + h * 0.42; const d = (h * 0.24) * r.share; const L = mid + d; const Rt = mid - d;
  const bottom = y + h - 2; const cx = x + w / 2;
  const half = (x0, x1, top, ink) => { ctx.fillStyle = ink; ctx.fillRect(F.x(x0), F.y(top), F.len(arm), F.len(bottom - top)); ctx.fillRect(F.x(Math.min(x0, x1)), F.y(bottom - arm), F.len(Math.abs(x1 - x0) + (x1 < x0 ? arm : 0)), F.len(arm)); };
  half(x, cx, L, 'rgba(111,156,192,0.45)');
  ctx.fillStyle = 'rgba(200,150,90,0.4)'; ctx.fillRect(F.x(x + w - arm), F.y(Rt), F.len(arm), F.len(bottom - Rt)); ctx.fillRect(F.x(cx), F.y(bottom - arm), F.len(w / 2 - arm), F.len(arm));
  ctx.strokeStyle = '#a9b4b8'; ctx.lineWidth = Math.max(2, F.len(0.45));
  ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y)); ctx.lineTo(F.x(x), F.y(bottom)); ctx.lineTo(F.x(x + w), F.y(bottom)); ctx.lineTo(F.x(x + w), F.y(y));
  ctx.moveTo(F.x(x + arm), F.y(y)); ctx.lineTo(F.x(x + arm), F.y(bottom - arm)); ctx.lineTo(F.x(x + w - arm), F.y(bottom - arm)); ctx.lineTo(F.x(x + w - arm), F.y(y)); ctx.stroke();
  ctx.setLineDash([4, 3]); ctx.strokeStyle = '#d9cfb4'; ctx.beginPath(); ctx.moveTo(F.x(cx), F.y(bottom - arm)); ctx.lineTo(F.x(cx), F.y(bottom)); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  // Dissolved particles stay on their side; water is the liquid itself.
  for (let i = 0; i < 12; i++) {
    const inArm = i < 7; const t = b.clock * 0.6 + i * 2.1;
    const px = inArm ? x + w - arm / 2 + Math.sin(t) * (arm / 2 - 1.4) : cx + 2 + ((i - 7) / 5) * (w / 2 - arm - 1) + Math.sin(t);
    const py = inArm ? Rt + 2 + (i / 7) * (bottom - Rt - 4) + Math.cos(t * 0.8) : bottom - arm / 2 + Math.cos(t) * (arm / 2 - 1.6);
    ctx.fillStyle = SUGAR; ctx.beginPath(); ctx.arc(F.x(px), F.y(py), Math.max(2, F.len(0.95)), 0, Math.PI * 2); ctx.fill();
  }
}
const tubeHandler = panelHandler(f => {
  const r = utubeRead(f); const protein = f.props.mode === 'protein';
  return {
    key: null,
    rows: protein
      ? { x: 60, y: 18, w: 55, step: 9, size: 2.8, list: [['Protein', `${PROTEIN.g.toFixed(2)} g`], ['Solution', `${PROTEIN.mL.toFixed(1)} mL`], ['Temperature', `${PROTEIN.T} K`], ['Difference in height', `${r.cm.toFixed(1)} cm`, INKS.text], ['Osmotic pressure', `${PROTEIN_P.toFixed(2)} kPa`]] }
      : { x: 58, y: 20, w: 58, step: 10, size: 2.8, split: 0.7, list: [['Difference in height', `${r.cm.toFixed(1)} cm`], ['Water crossing to the right', String(r.into)], ['Water crossing to the left', String(r.out)]] },
    lines: [['water', U.x + 13, U.y + 2, 2.1, '#9fc0d8', { align: 'left' }], ['solution', U.x + U.w - 10.4, U.y + 6.4, 2.1, SUGAR, { align: 'right' }], ...(protein ? [] : [['Crossings: thousandths of the water, each hour', 87, 55, 2, INKS.dust, { maxW: 58 }]])]
  };
}, { draw: drawTube });
registerFixture('utube', {
  ...tubeHandler, live: () => true,
  dress3d(f, state, c) {
    const { THREE, scale: s, toPlate, own, box, ground } = c; const g = new THREE.Group();
    const tube = buildUTube(THREE, { w: U.w * 0.62 * s, h: 30 * s, r: 3.1 * s, own });
    const at = toPlate({ x: box.x0 + U.x + U.w / 2, y: box.y0 + U.y + U.h * 0.62 }); tube.position.set(at.x, ground + 0.001, at.z); g.add(tube);
    const now = { v: utubeRead(f).share }; let want = now.v;
    const show = () => tube.userData.set({ left: 0.52 - 0.34 * now.v, right: 0.52 + 0.34 * now.v });
    show();
    g.userData.update = fx => { want = utubeRead(fx).share; }; g.userData.sync = g.userData.update;
    g.userData.tick = (dt, still) => { if (Math.abs(want - now.v) < 1e-4) return; now.v = still ? want : now.v + (want - now.v) * Math.min(1, dt * 2.4); show(); };
    return g;
  }
});
