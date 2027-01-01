/**
 * kits/form-hydrogen.js — the instruments of Lanternfall's q11-hydrogen.
 *
 *   LAMP AND LEVELS (`fhlevel`)   a hydrogen discharge lamp and the atom's energy levels: 'energy', 'photon', 'ionize'
 *   SERIES (`fhjump`)             the same levels with a jump the player sets
 *   TWO LADDERS (`fhtwin`)        hydrogen's levels beside those of He+, to one scale
 *   ELECTRON TUBE (`fhwave`)      electrons through a thin crystal on to a screen: rings, as light would make
 *   SLIT (`fhslit`)               a slit three widths across and how far the electrons spread past it
 *   UNKNOWN LAMP (`fhlamp`)       a lamp and its three lines
 */

import { defineForm, levels, tx } from './form-parts.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt } from './graph-draw.js';
import { levelE, SERIES, SLITS, spreadOf, LAMP, SPEED } from '../../engine/structdata-hydrogen.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const CM = 100;
const J = v => `$${sciTex(v, 3)}\\text{ J}$`;

/* ------------------------------------------------------------------ the lamp */

export const LAMP_X = 15;
/** A capillary discharge tube on its oak foot, a brass cup at each end, the gas lit in its narrow middle. */
export const lampRig = (x, y, glow, halo) => ({ L, M, piece, std }) => {
  const lit = std({ color: glow, emissive: glow, emissiveIntensity: 1.5, roughness: 0.5 }); const faint = std({ color: halo, emissive: halo, emissiveIntensity: 0.45, roughness: 0.6, transparent: true, opacity: 0.42, depthWrite: false });
  piece(x, 0, y, CM, () => {
    L.lathe(M.oak, L.soft([[0, 0], [0.052, 0], [0.052, 0.008], [0.047, 0.013], [0.044, 0.02], [0, 0.02]], 0.0016), 0, 0, 0, { n: 40 }); L.rod(M.brass, [0, 0.02, -0.034], [0, 0.318, -0.034], 0.0036, 12); L.lathe(M.brass, L.soft([[0, 0], [0.0058, 0], [0.0058, 0.007], [0, 0.01]], 0.001), 0, 0.316, -0.034, { n: 16 });
    for (const h of [0.046, 0.292]) { L.slab(M.brass, 0.009, 0.007, 0.03, 0, h, -0.019, 0.001); L.lathe(M.brass, L.soft([[0, -0.012], [0.0105, -0.012], [0.0105, 0.012], [0, 0.012]], 0.0015), 0, h, 0, { n: 24 }); L.screw(M.nickel, 0.0024, 0, h, -0.0045); }
    L.lathe(M.glass, L.soft([[0.0085, 0.052], [0.0125, 0.066], [0.0125, 0.104], [0.0042, 0.122], [0.0036, 0.132], [0.0036, 0.206], [0.0042, 0.216], [0.0125, 0.234], [0.0125, 0.272], [0.0085, 0.286]], 0.003), 0, 0, 0, { n: 32 });
    L.lathe(lit, L.soft([[0, 0.12], [0.0019, 0.123], [0.0019, 0.215], [0, 0.218]], 0.0005), 0, 0, 0, { n: 14 }); for (const [a, b] of [[0.064, 0.116], [0.222, 0.274]]) L.lathe(faint, L.soft([[0, a], [0.0098, a + 0.006], [0.0098, b - 0.014], [0, b]], 0.003), 0, 0, 0, { n: 22 });
    for (const [a, b] of [[0.056, 0.078], [0.26, 0.282]]) { L.rod(M.nickel, [0, a, 0], [0, b, 0], 0.0007, 6); L.slab(M.nickel, 0.011, 0.012, 0.0006, 0, a < 0.1 ? b : a, 0, 0.0001); }
    for (const [h, s] of [[0.046, 1], [0.292, -1]]) L.bent(M.rubber, [[0, h, 0.006], [0.02 * s, h - 0.004, 0.004], [0.04 * s, h * 0.55, -0.026], [0.05 * s, 0.01, -0.05], [0.062 * s, 0.003, -0.085]], 0.0017, 8, 40);
  });
  return { sync() {} };
};
export function flatLamp(ctx, F, x, glow, halo) {
  ctx.fillStyle = '#6b4c33'; ctx.fillRect(F.x(x - 6), F.y(49), F.len(12), F.len(2.4)); ctx.fillStyle = '#9d7a3a'; for (const y of [12, 43]) ctx.fillRect(F.x(x - 1.6), F.y(y), F.len(3.2), F.len(4)); ctx.fillRect(F.x(x - 6), F.y(10), F.len(0.8), F.len(39));
  ctx.globalAlpha = 0.5; ctx.fillStyle = halo; for (const y of [16, 35]) ctx.fillRect(F.x(x - 1.8), F.y(y), F.len(3.6), F.len(8)); ctx.globalAlpha = 1; ctx.fillStyle = glow; ctx.fillRect(F.x(x - 0.5), F.y(24), F.len(1), F.len(11));
  ctx.strokeStyle = '#c9ccd0'; ctx.lineWidth = 1.2; for (const y of [16, 35]) ctx.strokeRect(F.x(x - 1.8), F.y(y), F.len(3.6), F.len(8)); ctx.strokeRect(F.x(x - 0.8), F.y(24), F.len(1.6), F.len(11)); ctx.lineWidth = 1;
}
const H_GLOW = ['#e0788f', '#8f4a78'];

/* ------------------------------------------------------------------ energy levels */

const LADDER = { x: 42, y: 10, w: 44, h: 46 };
/** Energy as height: 0 at the top, the lowest level at the foot; the crowd near the top is opened out a little so that it can be read. */
const high = (E, E1) => 1 - Math.pow(E / E1, 0.62);
function jump(ctx, F, x, a, b, color) {
  const y0 = LADDER.y + LADDER.h * (1 - a); const y1 = LADDER.y + LADDER.h * (1 - b); const s = Math.sign(y1 - y0); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = Math.max(1.8, F.len(0.5));
  ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y0)); ctx.lineTo(F.x(x), F.y(y1 - s * 1.4)); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y1)); ctx.lineTo(F.x(x - 1.1), F.y(y1 - s * 2.1)); ctx.lineTo(F.x(x + 1.1), F.y(y1 - s * 2.1)); ctx.closePath(); ctx.fill();
}
export const fhlevelFixture = (id, at, mode, title = 'Hydrogen lamp') => instrumentFixture('fhlevel', id, at, { title, mode });
defineForm('fhlevel', {
  rig: lampRig(LAMP_X, 40, ...H_GLOW),
  draw(ctx, F, f, b) {
    const m = f.props.mode; if (!b.bodies) flatLamp(ctx, F, LAMP_X, ...H_GLOW); tx(ctx, F, 'Hydrogen', LAMP_X, 57, 2.3); const E1 = levelE(1); const ns = m === 'ionize' ? [1, 2, 3] : m === 'photon' ? [1, 2, 3, 5] : [1, 2, 3, 4];
    levels(ctx, F, LADDER, [...ns.map(n => ({ E: high(levelE(n), E1), x0: 10, x1: 36, label: `n = ${n}`, right: m === 'energy' && n === 3 ? '?' : m === 'photon' && n === 3 ? '' : J(levelE(n)), color: (m === 'energy' && n === 3) || (m === 'photon' && n !== 1 && n !== 3) || (m === 'ionize' && n === 2) ? INKS.amber : INKS.text })), { E: 1, x0: 10, x1: 36, label: '0', right: m === 'ionize' ? 'electron free' : '', color: INKS.steel }]);
    if (m === 'photon') jump(ctx, F, 66, high(levelE(5), E1), high(levelE(2), E1), INKS.amber); if (m === 'ionize') jump(ctx, F, 66, high(levelE(2), E1), 1, INKS.amber);
    if (m === 'ionize') { tx(ctx, F, '$h = 6.626 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$', 102, 47, 2); tx(ctx, F, '$c = 3.00 \\times 10^{8}\\,\\frac{\\text{m}}{\\text{s}}$', 102, 39, 2); }
    if (m === 'energy') tx(ctx, F, '$E_n = \\frac{E_1}{n^2}$', 102, 46, 3.7);
  }
});

/* ------------------------------------------------------------------ a jump to set */

const LOWS = [1, 2, 3, 4]; const HIGHS = [2, 3, 4, 5, 6];
export const fhjumpFixture = (id, at, title = 'Hydrogen\'s series') => instrumentFixture('fhjump', id, at, { title, cells: { hi: ['From n', HIGHS.map(String), 1], lo: ['To n', LOWS.map(String), 1] } });
export const jumpOf = f => ({ hi: HIGHS[dialAt(f, 'hi') - 1], lo: LOWS[dialAt(f, 'lo') - 1] });
defineForm('fhjump', {
  rows: () => [{ dial: 'hi', label: 'From n', lead: 13, labels: HIGHS.map(String), x0: 72, x1: 118, y: 6, h: 7 }, { dial: 'lo', label: 'To n', lead: 13, labels: LOWS.map(String), x0: 72, x1: 118, y: 16, h: 7 }],
  draw(ctx, F, f) {
    const { hi, lo } = jumpOf(f); const E1 = levelE(1); const at = n => high(levelE(n), E1);
    levels(ctx, F, { x: 8, y: 10, w: 50, h: 46 }, [1, 2, 3, 4, 5, 6].map(n => ({ E: at(n), x0: 12, x1: 54, label: n < 5 ? `n = ${n}` : '', right: n === 6 ? 'n = 5, 6' : '', color: n === hi || n === lo ? INKS.amber : INKS.text })));
    if (hi !== lo) jump(ctx, F, 42, at(hi), at(lo), INKS.amber);
    tx(ctx, F, 'Each series ends at one level', 95, 32, 2.2, INKS.dust); SERIES.forEach(([name, n], i) => { tx(ctx, F, name, 80, 40 + i * 7.4, 2.5, INKS.text, 'left'); tx(ctx, F, `ends at n = ${n}`, 97, 40 + i * 7.4, 2.5, INKS.text, 'left'); });
  }
});

/* ------------------------------------------------------------------ two ladders */

const HE = [1, 2, 3, 4, 5, 6];
export const fhtwinFixture = (id, at, title = 'Hydrogen and the helium ion') => instrumentFixture('fhtwin', id, at, { title, cells: { hi: ['He⁺ from n', HE.map(String), 3], lo: ['He⁺ to n', HE.map(String), 1] } });
export const twinOf = f => ({ hi: dialAt(f, 'hi'), lo: dialAt(f, 'lo') });
defineForm('fhtwin', {
  rows: () => [{ dial: 'hi', label: 'From n', lead: 12, labels: HE.map(String), x0: 74, x1: 118, y: 8, h: 7 }, { dial: 'lo', label: 'To n', lead: 12, labels: HE.map(String), x0: 74, x1: 118, y: 18, h: 7 }],
  draw(ctx, F, f) {
    const { hi, lo } = twinOf(f); const E1 = levelE(1, 2); const h = (n, Z) => high(levelE(n, Z), E1); const H = [1, 2, 3]; const big = [1, 2, 3, 4, 6];
    levels(ctx, F, { x: 6, y: 10, w: 30, h: 46 }, H.map(n => ({ E: h(n, 1), x0: 10, x1: 26, label: `${n}`, color: n < 3 ? INKS.amber : INKS.text })));
    levels(ctx, F, { x: 40, y: 10, w: 30, h: 46 }, big.map(n => ({ E: h(n, 2), x0: 10, x1: 27, label: n === 6 ? '' : `${n}`, color: n === hi || n === lo ? INKS.amber : INKS.text })), { axis: '' });
    jump(ctx, F, 25, h(2, 1), h(1, 1), INKS.amber); if (hi !== lo) jump(ctx, F, 60, h(hi, 2), h(lo, 2), INKS.amber);
    tx(ctx, F, 'H', 24, 59.6, 2.8); tx(ctx, F, '$\\ce{He+}$', 59, 59.6, 2.8); tx(ctx, F, 'The jump in $\\ce{He+}$', 96, 4, 2.2, INKS.dust);
    column(ctx, F, 96, 46, [['$E_n = -2.18 \\times 10^{-18}\\text{ J}\\;\\frac{Z^2}{n^2}$', 36, INKS.text, 2.4], ['H: $Z = 1$', 47, INKS.text, 2.5], ['$\\ce{He+}$: $Z = 2$', 54, INKS.text, 2.5]]);
  }
});

/* ------------------------------------------------------------------ electrons as waves */

const GREEN = '#9fc27a';
/** A diffraction tube: a round bulb with its glowing screen to the front, the long neck with the electron gun behind it. */
const tubeRig = ({ L, M, piece, std }) => {
  const lit = std({ color: GREEN, emissive: '#6f9a48', emissiveIntensity: 1.1, roughness: 0.6 }); const screen = std({ color: '#39423a', emissive: '#1d2a1a', emissiveIntensity: 0.5, roughness: 0.85 });
  piece(27, 0, 36, CM, () => {
    L.board(0.17, 0.016, 0.13, 0, 0.012, -0.012, { grain: 'x', mat: M.oak }); for (const a of [-1, 1]) for (const b of [-1, 1]) L.lathe(M.rubber, [[0, 0], [0.007, 0], [0.007, 0.005], [0, 0.005]], a * 0.07, 0, -0.012 + b * 0.05, { n: 12 });
    for (const s of [-1, 1]) { L.rod(M.brass, [s * 0.05, 0.02, -0.03], [s * 0.05, 0.1, -0.03], 0.0036, 12); L.bent(M.brass, [[s * 0.05, 0.1, -0.03], [s * 0.046, 0.108, -0.028], [s * 0.036, 0.112, -0.026]], 0.003, 8, 10); }
    L.at(0, 0.135, -0.012, { rot: [-0.34, 0, 0] }, () => {
      const R = 0.085; const bulb = []; for (let i = 0; i <= 22; i++) { const t = (i / 22) * 2.72; bulb.push([Math.max(0, Math.sin(t) * R), Math.cos(t) * R]); } bulb.push([0.021, -0.1], [0.02, -0.19], [0, -0.194]);
      L.lathe(M.glass, bulb.map(([r, h]) => [r, h]), 0, 0, 0, { n: 48, rot: [Math.PI / 2, 0, 0] });
      const cap = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * 0.82; cap.push([Math.sin(t) * R * 0.965, Math.cos(t) * R * 0.965]); } L.lathe(screen, cap.reverse(), 0, 0, 0, { n: 48, rot: [Math.PI / 2, 0, 0] });
      const on = r => Math.sqrt(R * R * 0.972 * 0.972 - r * r); for (const [r, w] of [[0.021, 0.0019], [0.037, 0.0015], [0.052, 0.0009]]) L.ring(lit, r, w, 0, 0, on(r), [0, 0, 0], Math.PI * 2, 44); L.ball(lit, 0.0042, 0, 0, on(0), 1);
      L.lathe(M.black, L.soft([[0, -0.03], [0.0235, -0.03], [0.0235, 0.012], [0.02, 0.016], [0, 0.016]], 0.002), 0, 0, -0.185, { n: 28, rot: [Math.PI / 2, 0, 0] }); for (const z of [-0.112, -0.13, -0.15]) L.ring(M.nickel, 0.0145, 0.0011, 0, 0, z, [0, 0, 0]);
    });
  });
  return { sync() {} };
};
export const fhwaveFixture = (id, at, title = 'Electron diffraction tube') => instrumentFixture('fhwave', id, at, { title });
defineForm('fhwave', {
  rig: tubeRig,
  draw(ctx, F, f, b) {
    if (!b.bodies) { ctx.fillStyle = '#1a2118'; ctx.beginPath(); ctx.arc(F.x(27), F.y(28), F.len(18), 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#c9ccd0'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = GREEN; for (const [r, w] of [[5, 0.8], [9, 0.6], [13, 0.35]]) { ctx.lineWidth = Math.max(1.4, F.len(w)); ctx.beginPath(); ctx.arc(F.x(27), F.y(28), F.len(r), 0, Math.PI * 2); ctx.stroke(); } ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(F.x(27), F.y(28), F.len(1.2), 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 1; }
    tx(ctx, F, 'Electrons through a thin crystal', 28, 57.6, 2.2);
    column(ctx, F, 88, 60, [['$\\lambda = \\frac{h}{mv}$', 12, INKS.text, 3.2], [`Speed: $${sciTex(SPEED, 2)}\\,\\frac{\\text{m}}{\\text{s}}$`, 27, INKS.amber, 2.7], ['Mass: $9.109 \\times 10^{-31}\\text{ kg}$', 38, INKS.text, 2.5], ['$h = 6.626 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$', 47, INKS.text, 2.5], ['$1\\text{ pm} = 10^{-12}\\text{ m}$', 57, INKS.text, 2.3]]);
  }
});

/* ------------------------------------------------------------------ a slit */

export const fhslitFixture = (id, at, title = 'Electrons through a slit') => instrumentFixture('fhslit', id, at, { title, cells: { w: ['Slit', SLITS.map(s => `${s} pm`)] } });
defineForm('fhslit', {
  rows: () => [{ dial: 'w', label: 'Slit', lead: 9, labels: SLITS.map(s => `${s} pm`), x0: 4, x1: 58, y: 3, h: 7 }],
  draw(ctx, F, f) {
    const pm = SLITS[dialAt(f, 'w') - 1]; const gap = pm / 200 * 7; const wide = 7 * (200 / pm); const y0 = 32; const cx = 28; const end = 52;
    ctx.fillStyle = '#14130f'; ctx.fillRect(F.x(4), F.y(14), F.len(54), F.len(37)); ctx.fillStyle = 'rgba(159,194,122,0.35)'; ctx.fillRect(F.x(5), F.y(y0 - gap / 2), F.len(cx - 5), F.len(gap));
    ctx.fillStyle = 'rgba(159,194,122,0.16)'; ctx.beginPath(); ctx.moveTo(F.x(cx), F.y(y0 - gap / 2)); ctx.lineTo(F.x(end), F.y(y0 - wide / 2)); ctx.lineTo(F.x(end), F.y(y0 + wide / 2)); ctx.lineTo(F.x(cx), F.y(y0 + gap / 2)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INKS.steel; ctx.fillRect(F.x(cx - 0.8), F.y(15), F.len(1.6), F.len(y0 - gap / 2 - 15)); ctx.fillRect(F.x(cx - 0.8), F.y(y0 + gap / 2), F.len(1.6), F.len(50 - y0 - gap / 2)); ctx.fillRect(F.x(end), F.y(15), F.len(1), F.len(35)); ctx.fillStyle = GREEN; ctx.fillRect(F.x(end - 0.7), F.y(y0 - wide / 2), F.len(0.9), F.len(wide));
    tx(ctx, F, 'Slit', cx, 54.4, 2.1); tx(ctx, F, 'Screen', end, 54.4, 2.1); tx(ctx, F, 'Electrons', 13, 54.4, 2.1);
    tx(ctx, F, pm === 50 ? 'Widest spread of the three' : `$\\Delta v \\ge ${sciTex(spreadOf(pm), 3)}\\,\\frac{\\text{m}}{\\text{s}}$`, 31, 60.4, 2.2, INKS.amber);
    column(ctx, F, 90, 56, [['$\\Delta x \\cdot m\\,\\Delta v \\ge \\frac{h}{4\\pi}$', 12, INKS.text, 3], ['Slit asked about: 50 pm', 27, INKS.amber, 2.6], ['Mass: $9.109 \\times 10^{-31}\\text{ kg}$', 38, INKS.text, 2.5], ['$h = 6.626 \\times 10^{-34}\\text{ J}\\cdot\\text{s}$', 47, INKS.text, 2.5], ['$1\\text{ pm} = 10^{-12}\\text{ m}$', 57, INKS.text, 2.3]]);
  }
});

/* ------------------------------------------------------------------ the unknown lamp */

export const fhlampFixture = (id, at, title = 'Unknown lamp') => instrumentFixture('fhlamp', id, at, { title });
defineForm('fhlamp', {
  rig: lampRig(LAMP_X, 40, '#c9b6e0', '#6f6a96'),
  draw(ctx, F, f, b) {
    if (!b.bodies) flatLamp(ctx, F, LAMP_X, '#c9b6e0', '#6f6a96'); tx(ctx, F, 'One-electron ion', LAMP_X + 2, 57, 2.1);
    const x0 = 36; const w = 80; const nm = v => x0 + ((v - 10) / 4.5) * w; ctx.fillStyle = '#0d0c0a'; ctx.fillRect(F.x(x0), F.y(13), F.len(w), F.len(14)); ctx.strokeStyle = INKS.steel; ctx.strokeRect(F.x(x0), F.y(13), F.len(w), F.len(14));
    for (const v of LAMP) { ctx.fillStyle = '#d8d2c4'; ctx.fillRect(F.x(nm(v) - 0.35), F.y(13.4), F.len(0.7), F.len(13.2)); tx(ctx, F, `${v.toFixed(1)} nm`, nm(v), 9, 2.3, INKS.amber, v < 11 ? 'right' : v < 12 ? 'left' : 'center'); }
    for (let v = 10; v <= 14; v++) tx(ctx, F, String(v), nm(v), 30, 1.9, INKS.dust);
    column(ctx, F, 76, 80, [['Wavelength, nm. All three lines end at n = 1', 36, INKS.text, 2.1], ['$E_n = -2.18 \\times 10^{-18}\\text{ J}\\;\\frac{Z^2}{n^2}$', 46, INKS.text, 2.6], ['H, $2 \\to 1$: 121.6 nm', 57, INKS.text, 2.4]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fhlevel': T('Hydrogen lamp', 'The lamp, and the energy levels its light comes from. Higher on the ladder is a higher energy.'),
  'form:fhjump': T('Hydrogen\'s series', 'Tap the level an electron leaves and the level it reaches.'),
  'form:fhtwin': T('Hydrogen and the helium ion', 'Both ladders are to one scale. Tap the two levels of a jump in the helium ion.'),
  'form:fhwave': T('Electron diffraction tube', 'Electrons pass through a thin crystal and light the screen in rings.'),
  'form:fhslit': T('Electrons through a slit', 'Tap a width and compare how far the electrons spread past the slit.'),
  'form:fhlamp': T('Unknown lamp', 'A lamp and the wavelengths of its three lines.')
});
