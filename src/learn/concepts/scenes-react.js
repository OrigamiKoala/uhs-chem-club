/**
 * concepts/scenes-react.js — pictures of reactions in water: precipitates, limiting reactants, acids, redox (Kettle, Verdigris, Brinewire, Lodestone).
 */

import { C, ground, label, caption, arrow, panel, readout, line, disc, ring, text, alpha, ph, lerp, jig, atom, electron } from './draw.js';

/** A small hydrated ion: a disc with its charge printed on it. */
function ion(ctx, x, y, r, sym, charge, color) {
  disc(ctx, x, y, r, color);
  text(ctx, sym, x, y - 1, { size: Math.max(11, r * 0.7), color: '#14120f', weight: 700 });
  text(ctx, charge, x + r * 0.9, y - r * 0.8, { size: 13, color: C.text, weight: 700 });
}

const precipitate = {
  dur: 6,
  alt: 'Two clear solutions are poured together. Calcium ions meet carbonate ions and lock into a solid that sinks: a precipitate. Lithium and chloride ions stay dissolved, unchanged: spectator ions.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const mix = ph(p, 0.1, 0.45); const fall = ph(p, 0.45, 0.85);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2;
    ctx.strokeRect(170, 50, 300, 230);
    ctx.fillStyle = 'rgba(60,72,80,0.35)'; ctx.fillRect(171, 80, 298, 199);
    const pairs = [[220, 130], [300, 160], [380, 120], [250, 210], [410, 200]];
    pairs.forEach(([x, y], i) => {
      const [jx, jy] = jig(i, clock, 3);
      const ax = lerp(x - 30, x - 8, mix); const bx = lerp(x + 30, x + 8, mix);
      const dropY = lerp(y, 262 - (i % 2) * 10, fall);
      const ag = [ax + jx * (1 - fall), lerp(y, dropY, fall) + jy * (1 - fall)];
      const br = [bx + jx * (1 - fall), lerp(y, dropY, fall) + jy * (1 - fall)];
      ion(ctx, ag[0], ag[1], 12, 'Ca', '2+', '#b8b2a4');
      ion(ctx, br[0], br[1], 14, 'CO₃', '2−', '#9a6a3a');
    });
    [[200, 100], [450, 150], [330, 100], [200, 250]].forEach(([x, y], i) => { const [jx, jy] = jig(i + 9, clock, 4); ion(ctx, x + jx, y + jy, 10, 'Li', '+', '#d9cfb8'); });
    [[440, 100], [270, 120], [350, 230], [430, 250]].forEach(([x, y], i) => { const [jx, jy] = jig(i + 19, clock, 4); ion(ctx, x + jx, y + jy, 13, 'Cl', '−', '#7d8a96'); });
    alpha(ctx, fall, () => { label(ctx, 'precipitate (solid CaCO₃)', 560, 262, { size: 16, color: C.amber }); arrow(ctx, 500, 262, 470, 262, C.amber, 2, 9); });
    alpha(ctx, fall, () => label(ctx, 'spectator ions: still dissolved', 320, 34, { size: 16, color: C.pale }));
    caption(ctx, 'Ions that form an insoluble solid leave the solution', ph(p, 0.85, 1));
  }
};

const limitingReactant = {
  dur: 6,
  alt: 'Each product needs one bolt and two nuts. Five bolts and six nuts make only three products: the nuts run out first, so nuts are the limiting reactant, and two bolts are left over in excess.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const made = Math.min(3, Math.floor(ph(p, 0.1, 0.8) * 3.999));
    label(ctx, 'recipe: 1 bolt + 2 nuts → 1 product', 320, 40, { size: 18 });
    panel(ctx, 30, 70, 260, 200, 'Start');
    panel(ctx, 350, 70, 260, 200, `Made: ${made}`);
    const bolt = (x, y) => { ctx.fillStyle = '#8f887b'; ctx.fillRect(x - 4, y - 16, 8, 32); ctx.fillRect(x - 10, y - 18, 20, 6); };
    const nut = (x, y) => ring(ctx, x, y, 8, C.amber, 4);
    for (let i = made; i < 5; i++) bolt(60 + i * 46, 130);
    for (let i = made * 2; i < 6; i++) nut(60 + i * 38, 210);
    for (let i = 0; i < made; i++) { const x = 400 + i * 70; bolt(x, 150); nut(x - 14, 190); nut(x + 14, 190); }
    alpha(ctx, ph(p, 0.8, 0.9), () => {
      label(ctx, 'nuts ran out: limiting', 160, 250, { size: 15, color: C.amber });
      label(ctx, 'bolts left: in excess', 160, 96 + 6, { size: 15, color: C.pale });
    });
    caption(ctx, 'The reactant that runs out first sets how much product forms', ph(p, 0.85, 1));
  }
};

const hardSoft = {
  dur: 5,
  alt: 'A small, highly charged ion holds its electron cloud tightly (hard). A large ion with a low charge has a loose cloud that a neighbour can easily distort (soft).',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.2, 0.7);
    panel(ctx, 40, 40, 260, 240, 'Hard: small, tight cloud');
    panel(ctx, 340, 40, 260, 240, 'Soft: large, loose cloud');
    // hard: small ion, cloud barely moves toward the neighbour
    ctx.fillStyle = 'rgba(207,200,184,0.18)'; ctx.beginPath(); ctx.ellipse(150 + k * 3, 165, 34 + k * 2, 34, 0, 0, Math.PI * 2); ctx.fill();
    disc(ctx, 150, 165, 16, '#b8b2a4'); text(ctx, '3+', 150, 165, { size: 14, color: '#14120f', weight: 700 });
    // soft: large ion, cloud stretched toward neighbour
    ctx.fillStyle = 'rgba(207,200,184,0.18)'; ctx.beginPath(); ctx.ellipse(450 + k * 22, 165, 62 + k * 22, 62 - k * 8, 0, 0, Math.PI * 2); ctx.fill();
    disc(ctx, 450, 165, 30, '#8f887b'); text(ctx, '1+', 450, 165, { size: 15, color: '#14120f', weight: 700 });
    [[250, 165], [570, 165]].forEach(([x, y]) => { disc(ctx, x, y, 12, '#9a6a3a'); text(ctx, '−', x, y, { size: 15, color: C.text, weight: 700 }); });
    alpha(ctx, k, () => label(ctx, 'cloud pulled out of shape', 470, 250, { size: 15, color: C.amber }));
    caption(ctx, 'Polarizability: how easily an electron cloud is distorted', ph(p, 0.8, 1));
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
    caption(ctx, 'An acid donates H⁺; water accepts it and becomes H₃O⁺', ph(p, 0.8, 1));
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
      label(ctx, 'loses e⁻: oxidized', 170, 240, { size: 17, color: C.amber });
      label(ctx, 'gains e⁻: reduced', 470, 240, { size: 17, color: C.pale });
    });
    caption(ctx, 'Oxidation is loss of electrons; reduction is gain', ph(p, 0.85, 1));
  }
};

export const SCENES_REACT = {
  precipitate,
  'limiting-reactant': limitingReactant,
  'hard-soft': hardSoft,
  hydronium,
  'redox-transfer': redoxTransfer
};
