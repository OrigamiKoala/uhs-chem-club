/**
 * concepts/scenes-react.js — pictures of reactions in water: precipitates, limiting reactants, acids, redox (Kettle, Verdigris, Brinewire, Lodestone).
 */

import { C, ground, label, arrow, panel, readout, line, disc, ring, text, alpha, ph, lerp, jig, atom, electron } from './draw.js';

/** A small hydrated ion: a disc with its charge printed on it. */
function ion(ctx, x, y, r, sym, charge, color) {
  disc(ctx, x, y, r, color);
  text(ctx, sym, x, y - 1, { size: Math.max(11, r * 0.7), color: '#14120f', weight: 700 });
  text(ctx, charge, x + r * 0.9, y - r * 0.8, { size: 13, color: C.text, weight: 700 });
}

const precipitate = {
  dur: 6,
  alt: 'Two clear solutions are mixed together. Calcium ions meet carbonate ions and form a solid that settles out: a precipitate. Lithium and chloride ions stay dissolved, unchanged: spectator ions.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const mix = ph(p, 0.1, 0.45); const fall = ph(p, 0.45, 0.85);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2;
    ctx.strokeRect(170, 50, 300, 230);
    ctx.fillStyle = 'rgba(60,72,80,0.35)'; ctx.fillRect(171, 80, 298, 199);
    const pairs = [[220, 130], [300, 160], [380, 120], [250, 210], [410, 200]];
    pairs.forEach(([x, y], i) => {
      const [jx, jy] = jig(i, clock, 3);
      // Ca²⁺ and CO₃²⁻ close until they touch, then settle side by side on the floor (pairs 57 apart, so none overlap).
      const ax = lerp(x - 30, x - 13, mix); const bx = lerp(x + 30, x + 13, mix);
      const fx = 205 + [0, 2, 4, 1, 3][i] * 57;
      const ag = [lerp(ax, fx - 13, fall) + jx * (1 - fall), lerp(y, 264, fall) + jy * (1 - fall)];
      const br = [lerp(bx, fx + 13, fall) + jx * (1 - fall), lerp(y, 264, fall) + jy * (1 - fall)];
      ion(ctx, ag[0], ag[1], 12, 'Ca', '2+', '#b8b2a4');
      ion(ctx, br[0], br[1], 14, 'CO₃', '2−', '#9a6a3a');
    });
    [[200, 100], [450, 150], [330, 100], [205, 195]].forEach(([x, y], i) => { const [jx, jy] = jig(i + 9, clock, 4); ion(ctx, x + jx, y + jy, 10, 'Li', '+', '#d9cfb8'); });
    [[440, 100], [270, 120], [350, 190], [440, 205]].forEach(([x, y], i) => { const [jx, jy] = jig(i + 19, clock, 4); ion(ctx, x + jx, y + jy, 13, 'Cl', '−', '#7d8a96'); });
    alpha(ctx, fall, () => { label(ctx, 'precipitate (solid CaCO₃)', 320, 318, { size: 16, color: C.amber }); arrow(ctx, 320, 304, 320, 284, C.amber, 2, 9); });
    alpha(ctx, fall, () => label(ctx, 'spectator ions', 320, 34, { size: 16, color: C.pale }));
  }
};

const limitingReactant = {
  dur: 6,
  alt: 'Each product needs one bolt and two nuts. Five bolts and six nuts make only three products: the nuts run out first, so nuts are the limiting reactant, and two bolts are left over in excess.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const made = Math.min(3, Math.floor(ph(p, 0.1, 0.8) * 3.999));
    label(ctx, 'ratio: 1 bolt + 2 nuts → 1 product', 320, 40, { size: 18 });
    panel(ctx, 30, 70, 260, 200, 'Start');
    panel(ctx, 350, 70, 260, 200, `Made: ${made}`);
    const bolt = (x, y) => { ctx.fillStyle = '#8f887b'; ctx.fillRect(x - 4, y - 16, 8, 32); ctx.fillRect(x - 10, y - 18, 20, 6); };
    const nut = (x, y) => ring(ctx, x, y, 8, C.amber, 4);
    for (let i = made; i < 5; i++) bolt(60 + i * 46, 130);
    for (let i = made * 2; i < 6; i++) nut(60 + i * 38, 210);
    for (let i = 0; i < made; i++) { const x = 400 + i * 70; bolt(x, 150); nut(x - 14, 190); nut(x + 14, 190); }
    alpha(ctx, ph(p, 0.8, 0.9), () => {
      label(ctx, 'limiting', 160, 250, { size: 15, color: C.amber });
      label(ctx, 'in excess', 221, 172, { size: 15, color: C.pale });
    });
  }
};

const hardSoft = {
  dur: 5,
  alt: 'A small, highly charged ion holds its electron cloud tightly (hard). A large ion with a low charge has a loose cloud that a neighbour can easily distort (soft).',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.2, 0.7);
    panel(ctx, 40, 40, 260, 240, 'Hard');
    panel(ctx, 340, 40, 260, 240, 'Soft');
    // hard: small ion, cloud barely moves toward the neighbour
    ctx.fillStyle = 'rgba(207,200,184,0.18)'; ctx.beginPath(); ctx.ellipse(150 + k * 3, 165, 34 + k * 2, 34, 0, 0, Math.PI * 2); ctx.fill();
    disc(ctx, 150, 165, 16, '#b8b2a4'); text(ctx, '3+', 150, 165, { size: 14, color: '#14120f', weight: 700 });
    // soft: large ion, cloud stretched toward neighbour
    ctx.fillStyle = 'rgba(207,200,184,0.18)'; ctx.beginPath(); ctx.ellipse(450 + k * 22, 165, 62 + k * 22, 62 - k * 8, 0, 0, Math.PI * 2); ctx.fill();
    disc(ctx, 450, 165, 30, '#8f887b'); text(ctx, '1+', 450, 165, { size: 15, color: '#14120f', weight: 700 });
    [[250, 165], [570, 165]].forEach(([x, y]) => { disc(ctx, x, y, 12, '#9a6a3a'); text(ctx, '−', x, y, { size: 15, color: C.text, weight: 700 }); });
  }
};

const hydronium = {
  dur: 5,
  alt: 'An acid molecule hands a hydrogen ion (a bare proton) to a water molecule. The water becomes hydronium, H₃O⁺, and the acid becomes its conjugate base.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.2, 0.75);
    // acid H–A on the left, water on the right; the H moves across
    atom(ctx, 170, 170, 34, 'A', 'Cl');
    atom(ctx, 400, 170, 32, 'O');
    atom(ctx, 430, 130, 18, 'H'); atom(ctx, 430, 210, 18, 'H');
    const hx = lerp(218, 352, k);
    atom(ctx, hx, 170, 18, 'H');
    if (k < 0.5) line(ctx, 200, 170, hx - 16, 170, '#8a8274', 6);
    else line(ctx, hx + 16, 170, 370, 170, '#8a8274', 6);
    alpha(ctx, k, () => {
      text(ctx, '−', 205, 130, { size: 26, color: C.text, weight: 700 });
      text(ctx, '+', 470, 115, { size: 26, color: C.amber, weight: 700 });
      label(ctx, 'H₃O⁺ (hydronium)', 410, 270, { size: 18, color: C.amber });
      label(ctx, 'A⁻ (conjugate base)', 170, 270, { size: 18 });
    });
    alpha(ctx, 1 - k, () => { label(ctx, 'acid HA', 190, 270, { size: 18 }); label(ctx, 'water', 410, 270, { size: 18 }); });
    arrow(ctx, 250, 100, 340, 100, C.amber, 2.5, 10);
    label(ctx, 'H⁺ moves', 295, 80, { size: 16, color: C.amber });
  }
};

const redoxTransfer = {
  dur: 6,
  alt: 'Two electrons leave a zinc atom and travel to a copper ion. Zinc loses electrons: it is oxidized. The copper ion gains them: it is reduced.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.15, 0.75);
    disc(ctx, 170, 160, 40, '#8b8576'); text(ctx, 'Zn', 170, 160, { size: 22, color: '#14120f', weight: 700 });
    disc(ctx, 470, 160, 36, '#b06a3a'); text(ctx, 'Cu', 470, 160, { size: 22, color: '#14120f', weight: 700 });
    text(ctx, k > 0.9 ? '2+' : '', 215, 120, { size: 18, color: C.amber, weight: 700 });
    text(ctx, k > 0.9 ? '' : '2+', 512, 122, { size: 18, color: C.amber, weight: 700 });
    [0, 1].forEach(i => {
      const t = Math.max(0, Math.min(1, k * 1.2 - i * 0.2));
      const x = lerp(210, 430, t); const y = 160 - Math.sin(t * Math.PI) * 70 + i * 14;
      electron(ctx, x, y, 8);
    });
    if (k > 0.05 && k < 0.95) arrow(ctx, 260, 70, 380, 70, C.amber, 2.5, 10);
    alpha(ctx, ph(p, 0.75, 0.85), () => {
      label(ctx, 'oxidized', 170, 240, { size: 17, color: C.amber });
      label(ctx, 'reduced', 470, 240, { size: 17, color: C.pale });
    });
  }
};

/** Six acid molecules in water; `apart` of them let go of their hydrogen ion. The water itself is not drawn. */
const acidInWater = (apart, kind, alt) => ({
  dur: 6, alt,
  paint(ctx, p, clock) {
    ground(ctx, clock);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(120, 40, 400, 240);
    ctx.fillStyle = 'rgba(60,72,80,0.35)'; ctx.fillRect(121, 62, 398, 217);
    const k = ph(p, 0.2, 0.7);
    [[180, 110], [310, 100], [440, 115], [190, 220], [320, 225], [445, 215]].forEach(([x, y], i) => {
      const [jx, jy] = jig(i, clock, 3); const q = i < apart ? k : 0;
      disc(ctx, x + jx, y + jy, 24, kind === 'Cl' ? '#c9b66a' : '#8f9a5a');
      text(ctx, kind + (q > 0.9 ? '⁻' : ''), x + jx, y + jy, { size: 17, color: '#14120f', weight: 700 });
      const hx = lerp(x + 27, x + 58, q) + jx; const hy = lerp(y - 12, y - 36, q) + jy;
      disc(ctx, hx, hy, 13, '#d8d2c4'); text(ctx, q > 0.9 ? 'H⁺' : 'H', hx, hy, { size: 13, color: '#14120f', weight: 700 });
    });
  }
});

const activitySeries = {
  dur: 6,
  alt: 'Metals in order of how readily they lose electrons: magnesium, zinc, iron, copper, silver. Electrons pass from zinc to copper ions further down the list.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const M = [['Mg', '#a7a294'], ['Zn', '#8a9aa6'], ['Fe', '#7d766b'], ['Cu', '#b0703a'], ['Ag', '#b0b6bc']]; const X = i => 90 + i * 115;
    M.forEach(([m, ink], i) => { disc(ctx, X(i), 190, 34, ink); text(ctx, m, X(i), 190, { size: 21, color: '#14120f', weight: 700 }); });
    const k = ph(p, 0.2, 0.8);
    text(ctx, '2+', k > 0.95 ? X(1) + 38 : X(3) + 38, 152, { size: 18, color: C.amber, weight: 700 });
    [0, 1].forEach(i => { const t = Math.max(0, Math.min(1, k * 1.2 - i * 0.2)); electron(ctx, lerp(X(1), X(3), t), 150 - Math.sin(t * Math.PI) * 80 + i * 13, 8); });
    label(ctx, 'loses electrons most readily', 175, 268, { size: 16 }); label(ctx, 'least readily', X(4) - 10, 268, { size: 16 });
  }
};

export const SCENES_REACT = {
  'strong-acid': acidInWater(6, 'Cl', 'Six hydrogen chloride molecules in water. Every one comes apart into a hydrogen ion and a chloride ion: a strong acid.'),
  'weak-acid': acidInWater(1, 'F', 'Six hydrogen fluoride molecules in water. One comes apart into ions and five stay whole: a weak acid.'),
  'activity-series': activitySeries,
  precipitate,
  'limiting-reactant': limitingReactant,
  'hard-soft': hardSoft,
  hydronium,
  'redox-transfer': redoxTransfer
};
