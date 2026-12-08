/**
 * concepts/scenes-energy.js — pictures of heat, energy and equilibrium (Ember Reach, Teeter).
 */

import { C, ground, label, caption, arrow, panel, readout, thermometer, line, disc, text, tag, alpha, ph, lerp } from './draw.js';

/** Particles jiggling inside a box at a speed set by `temp` (0..1): faster particles get longer motion streaks. */
function jiggleBox(ctx, x, y, w, h, n, temp, clock, color = '#8f887b', seed = 0) {
  for (let k = 0; k < n; k++) {
    const cols = Math.ceil(Math.sqrt(n * w / h));
    const px = x + 16 + (k % cols) * ((w - 32) / Math.max(1, cols - 1));
    const py = y + 16 + Math.floor(k / cols) * ((h - 32) / Math.max(1, Math.ceil(n / cols) - 1));
    const amp = 2 + temp * 9;
    const a = clock * (3 + temp * 9) + (k + seed) * 1.7;
    const dx = Math.sin(a) * amp; const dy = Math.cos(a * 1.3) * amp;
    if (temp > 0.4) line(ctx, px + dx, py + dy, px + dx - Math.cos(a) * amp * 1.4, py + dy + Math.sin(a * 1.3) * amp * 1.4, 'rgba(229,155,36,0.35)', 2);
    disc(ctx, px + dx, py + dy, 7, color);
  }
}

const heatFlow = {
  dur: 6,
  alt: 'A hot block with fast-moving particles touches a cold block with slow ones. Energy passes from hot to cold as heat until both blocks\' particles move at the same average speed and both thermometers read the same.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.15, 0.85);
    const hot = lerp(0.95, 0.5, k); const cold = lerp(0.05, 0.5, k);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2;
    ctx.strokeRect(90, 80, 200, 160); ctx.strokeRect(290, 80, 200, 160);
    jiggleBox(ctx, 90, 80, 200, 160, 12, hot, clock, '#9a4a2e');
    jiggleBox(ctx, 290, 80, 200, 160, 12, cold, clock, '#5b7a8a', 3);
    if (k < 0.95) arrow(ctx, 250, 60, 330, 60, C.amber, 3, 12);
    alpha(ctx, k < 0.95 ? 1 : 0, () => label(ctx, 'heat', 290, 40, { size: 18, color: C.amber }));
    thermometer(ctx, 50, 90, 120, hot, `${Math.round(lerp(80, 50, k))} °C`);
    thermometer(ctx, 540, 90, 120, cold, `${Math.round(lerp(20, 50, k))} °C`);
    caption(ctx, k > 0.95 ? 'Same temperature: thermal equilibrium' : 'Heat flows from the hotter block to the colder one');
  }
};

const heatCapacity = {
  dur: 5,
  alt: 'The same heat goes into a small pot of 50 g of water and a large pot of 200 g. The small pot\'s thermometer climbs four times as far: it has the smaller heat capacity.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const q = ph(p, 0.15, 0.8);
    panel(ctx, 60, 40, 220, 220, '50 g of water');
    panel(ctx, 360, 40, 220, 220, '200 g of water');
    [170, 470].forEach(x => { ctx.fillStyle = '#3c3833'; ctx.fillRect(x - 50, 220, 100, 14); disc(ctx, x, 248, 10, q > 0 ? C.amber : C.dim); });
    readout(ctx, 320, 296, `heat added to each: ${Math.round(q * 1680)} J`, { size: 17 });
    thermometer(ctx, 170, 70, 120, 0.1 + q * 0.8, `+${(q * 8).toFixed(1)} °C`);
    thermometer(ctx, 470, 70, 120, 0.1 + q * 0.2, `+${(q * 2).toFixed(1)} °C`);
    caption(ctx, 'Heat capacity: the heat needed to raise the temperature by 1 °C', ph(p, 0.8, 1));
  }
};

const exoEndo = {
  dur: 6,
  alt: 'A reaction inside a dashed line (the system) sits in a water bath (the surroundings). When heat leaves the system the bath warms: exothermic. When heat goes in, the bath cools: endothermic.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const draw = (cx, out, k) => {
      ctx.fillStyle = 'rgba(60,72,80,0.45)'; ctx.fillRect(cx - 130, 70, 260, 190);
      ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(cx - 130, 70, 260, 190);
      line(ctx, cx - 50, 120, cx + 50, 120, C.pale, 1.5, [5, 5]); line(ctx, cx + 50, 120, cx + 50, 210, C.pale, 1.5, [5, 5]);
      line(ctx, cx + 50, 210, cx - 50, 210, C.pale, 1.5, [5, 5]); line(ctx, cx - 50, 210, cx - 50, 120, C.pale, 1.5, [5, 5]);
      label(ctx, 'system', cx, 165, { size: 17 });
      label(ctx, 'surroundings', cx, 246, { size: 15, color: C.dim });
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([ux, uy]) => {
        const a0 = out ? 56 : 104; const a1 = out ? 104 : 60;
        if (k > 0.05 && k < 0.98) arrow(ctx, cx + ux * a0, 165 + uy * a0 * 0.8, cx + ux * a1, 165 + uy * a1 * 0.8, out ? C.amber : '#7fa6c0', 2.5, 9);
      });
      thermometer(ctx, cx + 150, 80, 110, out ? 0.4 + 0.45 * k : 0.4 - 0.3 * k, out ? 'warms' : 'cools', out ? C.amber : '#7fa6c0');
      label(ctx, out ? 'exothermic: releases heat' : 'endothermic: absorbs heat', cx, 50, { size: 18, color: out ? C.amber : '#a9c4d6' });
    };
    draw(160, true, ph(p, 0.1, 0.45));
    draw(470, false, ph(p, 0.5, 0.85));
  }
};

const energyRungs = {
  dur: 5,
  alt: 'Particles on an energy ladder. Cold, they crowd the bottom rungs and can be arranged few ways. Warmed, they spread over many rungs and can be arranged many more ways: higher entropy.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const w = ph(p, 0.2, 0.75);
    panel(ctx, 40, 30, 260, 260, 'Cold');
    panel(ctx, 340, 30, 260, 260, w > 0.5 ? 'Warmed' : 'Warming');
    const ladder = (x0, fill) => {
      for (let r = 0; r < 7; r++) line(ctx, x0 + 30, 260 - r * 32, x0 + 230, 260 - r * 32, C.steel, 1.5);
      fill.forEach((n, r) => { for (let k = 0; k < n; k++) disc(ctx, x0 + 50 + k * 24, 250 - r * 32, 8, C.amber); });
    };
    ladder(40, [5, 2, 1]);
    const mix = (a, b) => a.map((v, i) => Math.round(lerp(v, b[i] || 0, w)));
    ladder(340, mix([5, 2, 1, 0, 0, 0], [2, 2, 1, 1, 1, 1]));
    caption(ctx, 'More rungs within reach: more ways to share the energy', ph(p, 0.8, 1));
  }
};

const spontaneousBars = {
  dur: 6,
  alt: 'Two bars compete: the heat released (ΔH) and the entropy drive (TΔS). As temperature rises, the entropy bar grows; where it passes the heat bar, the change starts to happen on its own.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const T = lerp(150, 450, ph(p, 0.1, 0.85));
    const dH = 120; const tds = T * 0.4;
    const base = 260;
    ctx.fillStyle = '#9a4a2e'; ctx.fillRect(170, base - dH, 90, dH);
    ctx.fillStyle = C.amber; ctx.fillRect(380, base - tds, 90, tds);
    label(ctx, 'heat to absorb (ΔH)', 215, base + 24, { size: 16 });
    label(ctx, 'entropy drive (TΔS)', 425, base + 24, { size: 16 });
    readout(ctx, 320, 50, `temperature ${Math.round(T)} K`, { size: 18 });
    const goes = tds > dH;
    readout(ctx, 320, 96, goes ? 'happens on its own' : 'does not happen on its own', { size: 17, color: goes ? C.amber : C.pale, edge: goes ? C.amber : C.steel });
    caption(ctx, 'A spontaneous change happens without being driven from outside', ph(p, 0.85, 1));
  }
};

const dynamicEq = {
  dur: 6,
  alt: 'Particles of A turn into B and B turns back into A. The counts level off, but changes keep happening both ways at the same rate: a dynamic equilibrium.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.05, 0.6);
    const nB = Math.round(lerp(0, 8, k));
    for (let i = 0; i < 16; i++) {
      const isB = i < nB || (k > 0.95 && ((i + Math.floor(clock * 1.5)) % 16 === 0));
      const flip = k > 0.95 && ((i + Math.floor(clock * 1.5)) % 16 === 0 || (i + Math.floor(clock * 1.5) + 8) % 16 === 0);
      const x = 80 + (i % 8) * 46; const y = 100 + Math.floor(i / 8) * 70;
      disc(ctx, x, y, 14, isB ? '#78a142' : C.amber);
      if (flip) { ctx.strokeStyle = C.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke(); }
    }
    label(ctx, 'A', 60, 270, { size: 20, color: C.amber }); label(ctx, '⇌', 90, 270, { size: 20 }); label(ctx, 'B', 120, 270, { size: 20, color: '#a9c86a' });
    readout(ctx, 540, 90, `A: ${16 - nB}  B: ${nB}`, { size: 17 });
    alpha(ctx, ph(p, 0.65, 0.8), () => { readout(ctx, 540, 140, 'A → B: 3 each second', { size: 15 }); readout(ctx, 540, 180, 'B → A: 3 each second', { size: 15 }); });
    alpha(ctx, ph(p, 0.65, 0.8), () => label(ctx, 'ringed: changing right now', 300, 250, { size: 15, color: C.dim }));
    caption(ctx, 'Counts steady, changes still running both ways: dynamic equilibrium', ph(p, 0.8, 1));
  }
};

export const SCENES_ENERGY = {
  'heat-flow': heatFlow,
  'heat-capacity': heatCapacity,
  'exo-endo': exoEndo,
  'energy-rungs': energyRungs,
  'spontaneous-bars': spontaneousBars,
  'dynamic-eq': dynamicEq
};
