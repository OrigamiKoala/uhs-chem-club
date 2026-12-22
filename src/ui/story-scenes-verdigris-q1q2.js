/**
 * story-scenes-verdigris-q1q2.js — the story painters of Verdigris benches 1 and 2 (`q1-handover`, `q2-scale`), spread into `SCENES`
 * (`story-scenes.js`) through `legacy()`: a 960-wide plate, a pure function of `t`, every number on screen counted from what is drawn or
 * read from the bench's own planners (`engine/phdata.js`, `table/kits/ph-read.js`).
 *
 * `handover` (q1), text-free ball-and-stick: beat one moves the hydrogen of each of four HCl onto a water molecule; beat two has water
 * hand one to ammonia in as many of four pairs as the bench's planner says; beat three lifts a proton off three acids to leave their
 * conjugate bases; beat four has one water hand a proton to another and back, under the one line $K_w = [\ce{H3O+}][\ce{OH-}]$.
 */

import { fmt, scaleSolution, ACIDS, BASES } from '../learn/engine/phdata.js';
import { windowOf, ionizedCells } from '../learn/table/kits/ph-read.js';
import { C, text, ground, win, ease, disc, lerp } from './story-kit.js';


/** Scientific notation formatted for LaTeX canvas math (`$1.0 \times 10^{-14}$`). */
function texSci(x, sig = 2) {
  if (!Number.isFinite(x) || x === 0) return '0';
  const [m, e] = x.toExponential(Math.max(0, sig - 1)).split('e');
  const exp = Number(e);
  return exp === 0 ? m : `${m} \\times 10^{${exp}}`;
}

/** A shaded 3D-looking sphere (radial gradient highlight + rim shade). */
function ball3d(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient ? ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r) : null;
  if (g) {
    g.addColorStop(0, '#fff7e6');
    g.addColorStop(0.28, color);
    g.addColorStop(1, '#181511');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = color;
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A shaded 3D-looking ball-and-stick molecule (`h3o` or `h2o`) at `(x, y)`. */
function mol3d(ctx, kind, x, y, r) {
  const hPos = kind === 'h3o'
    ? [[-0.95, -0.78], [0.95, -0.78], [0, 1.02]]
    : [[-0.95, -0.72], [0.95, -0.72]];
  ctx.strokeStyle = '#9a9184';
  ctx.lineWidth = Math.max(1.5, r * 0.28);
  for (const [dx, dy] of hPos) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx * r, y + dy * r);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  ball3d(ctx, x, y, r, kind === 'h3o' ? '#d99423' : '#6c8ea8');
  for (const [dx, dy] of hPos) {
    ball3d(ctx, x + dx * r, y + dy * r, r * 0.52, '#ebe4d6');
  }
}

/* ---- handover: ball-and-stick molecules with the element on each atom, as on the bench's particle window ---- */

const INK = { Cl: '#9a948a', ClIon: '#78a142', O: '#7d8b97', H3O: '#d99423', OH: '#6f8fb0', N: '#78a142', NH4: '#9a948a', NO3: '#9a948a' };
const RAD = Math.PI / 180;
const at = (x, y, d, deg) => [x + Math.cos(deg * RAD) * d, y + Math.sin(deg * RAD) * d];

/** One atom: a lit sphere with its element letter. */
function atom(ctx, x, y, r, fill, el, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  disc(ctx, x, y, r, fill);
  if (el) text(ctx, el, x, y + 1, { size: Math.max(11, r * (el.length > 1 ? 0.8 : 1.0)), color: '#16130f', weight: 700 });
  ctx.restore();
}

/** A molecule: a core atom and hydrogens at the given angles (degrees, 0 = right, 90 = down); `marked` hydrogens are white. */
function molecule(ctx, x, y, R, fill, el, hs, { marked = [], a = 1 } = {}) {
  const d = R * 1.45;
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = '#8f877a'; ctx.lineWidth = Math.max(2, R * 0.2);
  for (const deg of hs) { const [hx, hy] = at(x, y, d, deg); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(hx, hy); ctx.stroke(); }
  ctx.lineWidth = 1; ctx.restore();
  atom(ctx, x, y, R, fill, el, a);
  hs.forEach((deg, k) => { const [hx, hy] = at(x, y, d, deg); atom(ctx, hx, hy, R * 0.5, marked[k] ? '#f4f0e6' : '#9b9384', 'H', a); });
}

/** A hydrogen in flight from one point to another along a low arc. */
function flyingH(ctx, from, to, u, R) {
  const k = ease(clamp(u));
  atom(ctx, lerp(from[0], to[0], k), lerp(from[1], to[1], k) - Math.sin(k * Math.PI) * R * 1.2, R * 0.5, '#f4f0e6', 'H');
}
const clamp = v => Math.max(0, Math.min(1, v));

/** Four pairs in a 2 × 2 grid. Acid: HCl hands its hydrogen to water. Base: water hands one to ammonia. `moved` cells react, one after another. */
function pairGrid(ctx, w, scene, p) {
  const units = 4;
  const wo = windowOf({ solute: scene === 'acid' ? { id: 'hcl', c: 0.10 } : { id: 'nh3', c: 0.00010 }, units });
  const n = scene === 'acid' ? wo.ionized : Math.max(1, wo.ionized);
  const gone = [...ionizedCells(units, n, 11)];
  const R = 26;
  for (let i = 0; i < units; i++) {
    const cx = w / 2 + (i % 2 ? 1 : -1) * 220; const cy = 150 + Math.floor(i / 2) * 170;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(cx - 190, cy - 75, 380, 150);
    ctx.strokeStyle = C.steel; ctx.strokeRect(cx - 189.5, cy - 74.5, 379, 149);
    const lx = cx - 80; const rx = cx + 80;
    const order = gone.indexOf(i);
    const u = order < 0 ? 0 : clamp((p - order * 0.18) / 0.4);
    const done = u >= 1; const flying = u > 0 && u < 1;
    if (scene === 'acid') {
      molecule(ctx, lx, cy, R, done ? INK.ClIon : INK.Cl, 'Cl', u > 0 ? [] : [-36], { marked: [true] });
      molecule(ctx, rx, cy, R, done ? INK.H3O : INK.O, 'O', done ? [-142, -38, 150] : [-142, -38], { marked: [false, false, true] });
      if (flying) flyingH(ctx, at(lx, cy, R * 1.45, -36), at(rx, cy, R * 1.45, 150), u, R);
    } else {
      molecule(ctx, lx, cy, R, done ? INK.NH4 : INK.N, 'N', done ? [-90, 30, 150, -40] : [-90, 30, 150], { marked: [false, false, false, true] });
      molecule(ctx, rx, cy, R, done ? INK.OH : INK.O, 'O', u > 0 ? [-38] : [-142, -38], { marked: u > 0 ? [true] : [true, true] });
      if (flying) flyingH(ctx, at(rx, cy, R * 1.45, -142), at(lx, cy, R * 1.45, -40), u, R);
    }
  }
}

/** Nitric acid, drawn atom by atom: N in the middle, three O around it, the hydrogen on one O. */
function nitric(ctx, x, y, R, a = 1) {
  const os = [-150, -30, 90];
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#8f877a'; ctx.lineWidth = 4;
  for (const deg of os) { const [ox, oy] = at(x, y, R * 1.5, deg); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ox, oy); ctx.stroke(); }
  ctx.lineWidth = 1; ctx.restore();
  atom(ctx, x, y, R * 0.85, '#6f7fa8', 'N', a);
  os.forEach(deg => { const [ox, oy] = at(x, y, R * 1.5, deg); atom(ctx, ox, oy, R * 0.75, '#b0523e', 'O', a); });
  return at(x, y, R * 1.5, -150);
}

/** Three conjugate pairs: each acid's hydrogen lifts away, leaving its conjugate base beside it. */
function conjugates(ctx, w, p) {
  const R = 24;
  const rows = [
    { acid: 'HNO3', base: 'NO3-' },
    { acid: 'H2O', base: 'OH-' },
    { acid: 'NH4+', base: 'NH3' }
  ];
  rows.forEach((r, i) => {
    const y = 95 + i * 125; const ax = w / 2 - 200; const bx = w / 2 + 200;
    const u = clamp((p - i * 0.25) / 0.45);
    if (r.acid === 'HNO3') {
      const [ox, oy] = nitric(ctx, ax, y, R);
      const [hx, hy] = at(ox, oy, R * 1.2, -150);
      ctx.strokeStyle = '#8f877a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineWidth = 1;
      atom(ctx, hx, hy, R * 0.5, '#f4f0e6', 'H');
      if (u > 0) nitric(ctx, bx, y, R, u);
    } else if (r.acid === 'H2O') {
      molecule(ctx, ax, y, R, INK.O, 'O', [-142, -38], { marked: [true, false] });
      if (u > 0) molecule(ctx, bx, y, R, INK.OH, 'O', [-38], { a: u });
    } else {
      molecule(ctx, ax, y, R, INK.NH4, 'N', [-90, 30, 150, -40], { marked: [false, false, false, true] });
      if (u > 0) molecule(ctx, bx, y, R, INK.N, 'N', [-90, 30, 150], { a: u });
    }
    if (u > 0) {
      ctx.save(); ctx.globalAlpha = u; ctx.strokeStyle = C.dust; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w / 2 - 90, y); ctx.lineTo(w / 2 + 80, y); ctx.lineTo(w / 2 + 66, y - 9); ctx.moveTo(w / 2 + 80, y); ctx.lineTo(w / 2 + 66, y + 9); ctx.stroke();
      ctx.restore();
      // The proton that leaves: it rises off the arrow and fades.
      atom(ctx, w / 2 - 5, y - 18 - u * 26, R * 0.5, '#f4f0e6', 'H', 1 - u * 0.6);
    }
  });
}

/** Two waters: one hands a proton to the other (an OH⁻ and an H₃O⁺ at once), then it goes back; then the ion product. */
function selfIonize(ctx, w, t) {
  const R = 30; const y = 170;
  const lx = w / 2 - 110; const rx = w / 2 + 110;
  const cyc = (t * 6) % 1;
  const out = clamp((cyc - 0.1) / 0.25); const back = clamp((cyc - 0.65) / 0.25);
  const ions = out >= 1 && back <= 0;
  molecule(ctx, lx, y, R, ions ? INK.OH : INK.O, 'O', out > 0 && back < 1 ? [-142] : [-142, -38], { marked: [false, true] });
  molecule(ctx, rx, y, R, ions ? INK.H3O : INK.O, 'O', ions ? [-142, -38, 150] : [-142, -38]);
  if (out > 0 && out < 1) flyingH(ctx, at(lx, y, R * 1.45, -38), at(rx, y, R * 1.45, 150), out, R);
  if (back > 0 && back < 1) flyingH(ctx, at(rx, y, R * 1.45, 150), at(lx, y, R * 1.45, -38), back, R);
  text(ctx, '$K_w = [\\ce{H3O+}][\\ce{OH-}] = 1.0 \\times 10^{-14}$', w / 2, 350, { size: 28, color: C.amber, weight: 700 });
}

function handover(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t <= 0.26) { pairGrid(ctx, w, 'acid', win(t, 0.03, 0.22)); return; }
  if (t <= 0.52) { pairGrid(ctx, w, 'base', win(t, 0.29, 0.48)); return; }
  if (t <= 0.78) { conjugates(ctx, w, win(t, 0.54, 0.74)); return; }
  selfIonize(ctx, w, t);
}

/**
 * `scale` (q2), with no captions. Beat one: the same fixed sample of three dilutions of HCl, its $\ce{H3O+}$ drawn as balls counted in
 * tenfold steps (200, 20, 2, the bench's sample in miniature), each under its pH. Beat two: for three NaOH flasks a bar 14 long split
 * into the pH and the pOH the meters read. Beat three: the dilution chain levelling onto the pH 7 line. Beat four: water at 25 and
 * 50 °C, pH and pOH equal in both.
 */
function scale(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t <= 0.26) {
    text(ctx, '$\\ce{HCl}$', w / 2, 42, { size: 30, color: C.text, weight: 700 });
    [0.1, 0.01, 0.001].forEach((c, i) => {
      const x0 = 100 + i * 275; const pw = 210; const ph = 240; const y0 = 92;
      ctx.fillStyle = '#1b2228'; ctx.fillRect(x0, y0, pw, ph);
      ctx.strokeStyle = C.steel; ctx.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1);
      const n = Math.round(200 * c / 0.1);
      const appear = ease(win(t, 0.02 + i * 0.06, 0.1 + i * 0.06));
      for (let j = 0; j < Math.round(n * appear); j++) {
        // A fixed shuffle of a 20 by 15 grid, so the balls that stay are the same ones in every panel.
        const site = SITES[j];
        const jx = ((site * 37) % 7) - 3; const jy = ((site * 53) % 7) - 3;
        const mx = x0 + 10 + (site % 20) * 9.8 + jx; const my = y0 + 10 + Math.floor(site / 20) * 15.3 + jy;
        ball3d(ctx, mx, my, 4.2, '#d99423');
      }
      text(ctx, `pH ${fmt(scaleSolution({ id: 'hcl', c }).pH, 2)}`, x0 + pw / 2, 378, { size: 28, color: C.amber, weight: 700 });
    });
    return;
  }
  if (t <= 0.52) {
    const k = ease(win(t, 0.28, 0.46));
    const x0 = 90; const unit = 40; // 14 pH units span 560 px, with room for the pOH label past the end
    [0.1, 0.01, 0.001].forEach((c, i) => {
      const y = 120 + i * 105; const s = scaleSolution({ id: 'naoh', c });
      const grow = clampTo(k * 3 - i, 0, 1);
      const a = s.pH * unit * grow; const b = s.pOH * unit * grow;
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(x0, y - 18, a, 36);
      ctx.fillStyle = '#4a5a68'; ctx.fillRect(x0 + a, y - 18, b, 36);
      if (grow > 0.9) {
        text(ctx, `pH ${fmt(s.pH, 2)}`, x0 + a / 2, y, { size: 22, color: C.text, weight: 700 });
        text(ctx, `pOH ${fmt(s.pOH, 2)}`, x0 + 14 * unit + 18, y, { size: 22, color: '#8fa6b8', weight: 700, align: 'left' });
      }
    });
    if (k > 0.95) {
      ctx.strokeStyle = C.amber; ctx.beginPath(); ctx.moveTo(x0 + 14 * unit + 0.5, 92); ctx.lineTo(x0 + 14 * unit + 0.5, 352); ctx.stroke();
      text(ctx, '14', x0 + 14 * unit, 378, { size: 26, color: C.amber, weight: 700 });
    }
    return;
  }
  if (t <= 0.78) {
    const k = ease(win(t, 0.54, 0.74));
    const cs = [1e-6, 1e-7, 1e-8, 1e-9];
    const y7 = 170;
    ctx.strokeStyle = C.dim; ctx.setLineDash && ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(120, y7); ctx.lineTo(840, y7); ctx.stroke(); ctx.setLineDash && ctx.setLineDash([]);
    text(ctx, 'pH 7', 80, y7, { size: 18, color: C.dim });
    text(ctx, '$\\ce{HCl}$', w / 2, 42, { size: 30, color: C.text, weight: 700 });
    cs.forEach((c, i) => {
      if (k < i / cs.length) return;
      const v = scaleSolution({ id: 'hcl', c }).pH;
      const x = 200 + i * 190; const y = y7 + (7 - v) * 70 + 4;
      disc(ctx, x, y, 12, C.amber);
      text(ctx, `$${texSci(c, 2)}\\text{ M}$`, x, 380, { size: 18, color: C.dust });
      text(ctx, fmt(v, 2), x, y + 36, { size: 22, color: C.text, weight: 700 });
    });
    return;
  }
  const k = ease(win(t, 0.8, 0.9));
  [25, 50].forEach((T, i) => {
    const s = scaleSolution({ id: 'water', T }); const x = 270 + i * 420;
    text(ctx, `${T} °C`, x, 110, { size: 26, color: C.dust, weight: 700 });
    if (k > 0.2 + i * 0.3) {
      text(ctx, `pH ${fmt(s.pH, 2)}`, x, 200, { size: 30, color: C.amber, weight: 700 });
      text(ctx, `pOH ${fmt(s.pOH, 2)}`, x, 260, { size: 30, color: C.amber, weight: 700 });
      text(ctx, `$[\\ce{H3O+}] = [\\ce{OH-}] = ${texSci(s.h, 2)}$`, x, 330, { size: 20, color: C.text });
    }
  });
}

const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));

/** The 300 sites of the sample grid in one fixed random order (a seeded shuffle). */
const SITES = (() => {
  const a = Array.from({ length: 300 }, (_, i) => i);
  let seed = 9;
  for (let i = a.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
})();

export const VERDIGRIS_Q1Q2_SCENES = { handover, scale };
void ACIDS; void BASES;
