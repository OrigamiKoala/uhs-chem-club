/**
 * story-scenes-kettle-q8.js — the debrief cutscene painter for Kettle's q8-kinds (`furnace-log`).
 * 960 x 540 plate, pure function of `t` (0..1), zero text inside the animation:
 *   0.00 - 0.20  Synthesis:       2 H2 + O2 joining into 2 H2O
 *   0.20 - 0.40  Decomposition:   CaCO3 splitting apart into CaO + CO2
 *   0.40 - 0.60  Combustion:      CH4 + 2 O2 igniting with a flame into CO2 + 2 H2O
 *   0.60 - 0.80  Acid-base:       HCl transferring an amber H+ proton to OH- to form Cl- + H2O
 *   0.80 - 1.00  Redox:           Zn transferring two glowing amber electrons to Cu2+ to form Zn2+ + Cu
 */

import { C, disc, line, ground, win, ease, lerp } from './story-kit.js';

const INK = {
  H: '#e2dcd0',
  O: '#b55233',
  C: '#4a4640',
  Ca: '#cfc8b8',
  Cl: '#c9b66a',
  Zn: '#8a9aa6',
  Cu: '#b87338'
};

const atom = (ctx, x, y, r, color) => disc(ctx, x, y, r, color);

function drawSynthesis(ctx, w, h, p) {
  const u = h * 0.068;
  const k = ease(win(p, 0.15, 0.78));
  const cy = h * 0.5;
  // Two H2 on left, O2 on right -> two H2O molecules centered
  const h1a = { x: lerp(w * 0.22, w * 0.36 - u * 0.9, k), y: lerp(cy - u * 1.4, cy - u * 0.35, k) };
  const h1b = { x: lerp(w * 0.22 + u * 1.1, w * 0.36 + u * 0.9, k), y: lerp(cy - u * 1.4, cy - u * 0.35, k) };
  const h2a = { x: lerp(w * 0.22, w * 0.64 - u * 0.9, k), y: lerp(cy + u * 1.4, cy + u * 0.85, k) };
  const h2b = { x: lerp(w * 0.22 + u * 1.1, w * 0.64 + u * 0.9, k), y: lerp(cy + u * 1.4, cy + u * 0.85, k) };
  const o1 = { x: lerp(w * 0.74 - u * 0.7, w * 0.36, k), y: lerp(cy, cy - u * 1.1, k) };
  const o2 = { x: lerp(w * 0.74 + u * 0.7, w * 0.64, k), y: lerp(cy, cy + u * 0.1, k) };

  if (k < 0.35) {
    line(ctx, h1a.x, h1a.y, h1b.x, h1b.y, C.dust, 3);
    line(ctx, h2a.x, h2a.y, h2b.x, h2b.y, C.dust, 3);
    line(ctx, o1.x, o1.y, o2.x, o2.y, C.dust, 4);
  }
  if (k > 0.65) {
    line(ctx, o1.x, o1.y, h1a.x, h1a.y, C.dust, 3);
    line(ctx, o1.x, o1.y, h1b.x, h1b.y, C.dust, 3);
    line(ctx, o2.x, o2.y, h2a.x, h2a.y, C.dust, 3);
    line(ctx, o2.x, o2.y, h2b.x, h2b.y, C.dust, 3);
  }
  atom(ctx, o1.x, o1.y, u * 0.72, INK.O);
  atom(ctx, o2.x, o2.y, u * 0.72, INK.O);
  [h1a, h1b, h2a, h2b].forEach(a => atom(ctx, a.x, a.y, u * 0.48, INK.H));
}

function drawDecomposition(ctx, w, h, p) {
  const u = h * 0.068;
  const k = ease(win(p, 0.18, 0.8));
  const cy = h * 0.5;
  // CaCO3 cluster at center -> splits into CaO (left) + CO2 (right)
  const ca = { x: lerp(w * 0.44, w * 0.27, k), y: cy };
  const o1 = { x: lerp(w * 0.50, w * 0.35, k), y: cy };
  const c = { x: lerp(w * 0.55, w * 0.67, k), y: cy };
  const o2 = { x: lerp(w * 0.55, w * 0.67 - u * 1.35, k), y: lerp(cy - u * 1.15, cy, k) };
  const o3 = { x: lerp(w * 0.55, w * 0.67 + u * 1.35, k), y: lerp(cy + u * 1.15, cy, k) };

  if (k > 0.55) {
    line(ctx, ca.x, ca.y, o1.x, o1.y, C.dust, 3);
    line(ctx, o2.x, o2.y - 3, c.x, c.y - 3, C.dust, 2.5);
    line(ctx, o2.x, o2.y + 3, c.x, c.y + 3, C.dust, 2.5);
    line(ctx, c.x, c.y - 3, o3.x, o3.y - 3, C.dust, 2.5);
    line(ctx, c.x, c.y + 3, o3.x, o3.y + 3, C.dust, 2.5);
  }
  atom(ctx, ca.x, ca.y, u * 0.85, INK.Ca);
  atom(ctx, c.x, c.y, u * 0.72, INK.C);
  [o1, o2, o3].forEach(a => atom(ctx, a.x, a.y, u * 0.65, INK.O));
}

function drawCombustion(ctx, w, h, p) {
  const u = h * 0.064;
  const k = ease(win(p, 0.2, 0.82));
  const flame = Math.sin(win(p, 0.15, 0.6) * Math.PI);
  const cy = h * 0.5;

  // Warm flame glow in center during ignition
  if (flame > 0.02) {
    ctx.save();
    ctx.globalAlpha = flame * 0.68;
    ctx.fillStyle = '#e57c24';
    ctx.beginPath();
    ctx.moveTo(w * 0.42, cy + u * 2.4);
    ctx.quadraticCurveTo(w * 0.5, cy - u * 3.8 * flame, w * 0.58, cy + u * 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(w * 0.46, cy + u * 2.1);
    ctx.quadraticCurveTo(w * 0.5, cy - u * 2.2 * flame, w * 0.54, cy + u * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // CH4 (left) + 2 O2 (right) -> CO2 (top-center) + 2 H2O (bottom-left & bottom-right)
  const c = { x: lerp(w * 0.28, w * 0.5, k), y: lerp(cy, cy - u * 1.4, k) };
  const hs = [
    { x: lerp(w * 0.28 - u, w * 0.30 - u * 0.8, k), y: lerp(cy - u, cy + u * 1.7, k) },
    { x: lerp(w * 0.28 + u, w * 0.30 + u * 0.8, k), y: lerp(cy - u, cy + u * 1.7, k) },
    { x: lerp(w * 0.28 - u, w * 0.70 - u * 0.8, k), y: lerp(cy + u, cy + u * 1.7, k) },
    { x: lerp(w * 0.28 + u, w * 0.70 + u * 0.8, k), y: lerp(cy + u, cy + u * 1.7, k) }
  ];
  const os = [
    { x: lerp(w * 0.72 - u * 0.6, w * 0.5 - u * 1.35, k), y: lerp(cy - u * 1.2, cy - u * 1.4, k) },
    { x: lerp(w * 0.72 + u * 0.6, w * 0.5 + u * 1.35, k), y: lerp(cy - u * 1.2, cy - u * 1.4, k) },
    { x: lerp(w * 0.72 - u * 0.6, w * 0.30, k), y: lerp(cy + u * 1.2, cy + u * 1.0, k) },
    { x: lerp(w * 0.72 + u * 0.6, w * 0.70, k), y: lerp(cy + u * 1.2, cy + u * 1.0, k) }
  ];

  if (k > 0.65) {
    line(ctx, os[0].x, os[0].y, c.x, c.y, C.dust, 3);
    line(ctx, c.x, c.y, os[1].x, os[1].y, C.dust, 3);
    line(ctx, os[2].x, os[2].y, hs[0].x, hs[0].y, C.dust, 2.5);
    line(ctx, os[2].x, os[2].y, hs[1].x, hs[1].y, C.dust, 2.5);
    line(ctx, os[3].x, os[3].y, hs[2].x, hs[2].y, C.dust, 2.5);
    line(ctx, os[3].x, os[3].y, hs[3].x, hs[3].y, C.dust, 2.5);
  }
  atom(ctx, c.x, c.y, u * 0.72, INK.C);
  os.forEach(a => atom(ctx, a.x, a.y, u * 0.64, INK.O));
  hs.forEach(a => atom(ctx, a.x, a.y, u * 0.44, INK.H));
}

function drawAcidBase(ctx, w, h, p) {
  const u = h * 0.072;
  const k = ease(win(p, 0.16, 0.8));
  const cy = h * 0.5;
  // HCl on left, OH- on right -> amber H+ hops from Cl to O, forming Cl- and H2O
  const cl = { x: w * 0.30, y: cy };
  const o = { x: w * 0.68, y: cy };
  const hStay = { x: o.x + u * 1.05, y: cy + u * 0.55 };
  const hMove = {
    x: lerp(cl.x + u * 1.15, o.x - u * 1.05, k),
    y: lerp(cy, cy + u * 0.55, k) - Math.sin(Math.PI * k) * u * 1.5
  };

  if (k < 0.3) line(ctx, cl.x, cl.y, hMove.x, hMove.y, C.dust, 3);
  line(ctx, o.x, o.y, hStay.x, hStay.y, C.dust, 3);
  if (k > 0.7) line(ctx, o.x, o.y, hMove.x, hMove.y, C.dust, 3);

  atom(ctx, cl.x, cl.y, u * 0.86, INK.Cl);
  atom(ctx, o.x, o.y, u * 0.74, INK.O);
  atom(ctx, hStay.x, hStay.y, u * 0.48, INK.H);
  // Highlighted amber proton (H+)
  atom(ctx, hMove.x, hMove.y, u * 0.52, C.amber);
}

function drawRedox(ctx, w, h, p) {
  const u = h * 0.075;
  const k = ease(win(p, 0.14, 0.82));
  const cy = h * 0.5;
  const zn = { x: w * 0.32, y: cy };
  const cu = { x: w * 0.68, y: cy };

  atom(ctx, zn.x, zn.y, u * 0.95, INK.Zn);
  atom(ctx, cu.x, cu.y, u * 0.95, INK.Cu);

  // Two glowing amber electrons arcing from Zn to Cu2+
  for (let i = 0; i < 2; i++) {
    const dir = i === 0 ? -1 : 1;
    const sx = zn.x + u * 1.25 * (i === 0 ? 0.2 : -0.2);
    const sy = zn.y + dir * u * 1.35;
    const ex = cu.x + u * 1.25 * (i === 0 ? -0.2 : 0.2);
    const ey = cu.y + dir * u * 1.35;
    const x = lerp(sx, ex, k);
    const y = lerp(sy, ey, k) + dir * Math.sin(Math.PI * k) * u * 1.1;
    atom(ctx, x, y, u * 0.24, C.amber);
  }
}

function furnaceLog(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t < 0.20) drawSynthesis(ctx, w, h, t / 0.20);
  else if (t < 0.40) drawDecomposition(ctx, w, h, (t - 0.20) / 0.20);
  else if (t < 0.60) drawCombustion(ctx, w, h, (t - 0.40) / 0.20);
  else if (t < 0.80) drawAcidBase(ctx, w, h, (t - 0.60) / 0.20);
  else drawRedox(ctx, w, h, (t - 0.80) / 0.20);
}

export const Q8_SCENES = { 'furnace-log': furnaceLog };
