/**
 * concepts/scenes-physical.js — pictures of particle speed, reaction rate, phase maps and d-orbital splitting
 * (Bellows, Quicklight, Mirrowen, Lodestone).
 *
 * Each one shows a neighbouring case, never the stage's own answer:
 *   speed-sqrt     H₂ against H₂O (9 times the mass); the bench's unknown is 4 times helium's.
 *   rate-count     one vessel making product at a steady pace; the bench compares two vessels and asks for a different rate.
 *   phase-map      a generic substance swept at two pressures above its triple point, so the map is drawn only where the sweeps went,
 *                  as on the bench; the low-pressure route the stage asks for is never drawn.
 *   crystal-field  six ligands closing in and five equal levels parting into two sets; no level is named, so which orbitals rise
 *                  is left to the bench.
 *
 * No sentence is printed on a picture: only symbols, axis names and readouts. The briefing beside it carries the words.
 */

import { C, ground, label, arrow, readout, line, disc, ring, text, tag, alpha, ph, lerp, jig, atom, electron } from './draw.js';

/** A position bouncing between 0 and 1: `d` is the distance travelled in widths. */
const tri = d => { const m = ((d % 2) + 2) % 2; return m <= 1 ? m : 2 - m; };

const speedSqrt = {
  dur: 6,
  alt: 'A hydrogen molecule (2 g/mol) and a water molecule (18 g/mol), both at 300 K, cross the same box. Water is 9 times heavier and crosses 3 times less often: its speed is the square root of 9 times lower.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const x0 = 160; const x1 = 520;
    const lanes = [
      { y: 110, sym: 'H₂', mass: '2 g/mol', v: 3, draw: (x, y) => { atom(ctx, x - 9, y, 12, 'H'); atom(ctx, x + 9, y, 12, 'H'); }, half: 21 },
      { y: 240, sym: 'H₂O', mass: '18 g/mol', v: 1, draw: (x, y) => { atom(ctx, x - 17, y + 12, 11, 'H'); atom(ctx, x + 17, y + 12, 11, 'H'); atom(ctx, x, y - 2, 20, 'O'); }, half: 28 }
    ];
    label(ctx, 'crossings', 580, 40, { size: 15, color: C.dim });
    for (const L of lanes) {
      ctx.strokeStyle = C.steel; ctx.lineWidth = 2;
      ctx.strokeRect(x0, L.y - 44, x1 - x0, 88);
      label(ctx, L.sym, 82, L.y - 14, { size: 26, color: C.text, weight: 700 });
      label(ctx, L.mass, 82, L.y + 16, { size: 16 });
      label(ctx, '300 K', 82, L.y + 38, { size: 14, color: C.dim });
      const d = L.v * 2 * p;
      const x = lerp(x0 + L.half + 4, x1 - L.half - 4, tri(d));
      L.draw(x, L.y);
      readout(ctx, 580, L.y, String(Math.floor(d + 1e-6)), { size: 24, color: L.v > 1 ? C.amber : C.text });
    }
  }
};

const rateCount = {
  dur: 8,
  alt: 'A 1 litre vessel turns reactant into product at a steady pace: 0.05 mol of product appears in each second, so after 8 s there is 0.40 mol/L. A rate of 0.05 mol/(L·s) means 0.05 moles per litre, each second.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const bx = 90; const by = 66; const bw = 250; const bh = 230;
    ctx.fillStyle = 'rgba(60,72,80,0.22)'; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
    tag(ctx, '1 L', bx + bw / 2, by - 2, { size: 17 });
    const tSec = 8 * p;
    const made = Math.min(40, Math.floor(tSec * 5 + 1e-6));
    // A fixed shuffle, so product appears all over the vessel rather than row by row.
    const order = Array.from({ length: 40 }, (_, i) => (i * 17 + 5) % 40);
    const rank = new Array(40); order.forEach((k, i) => { rank[k] = i; });
    for (let k = 0; k < 40; k++) {
      const col = k % 8; const row = Math.floor(k / 8);
      const [jx, jy] = jig(k, clock, 3);
      const x = bx + 26 + col * 28.5 + jx; const y = by + 34 + row * 41 + jy;
      if (rank[k] < made) disc(ctx, x, y, 8.5, '#e59b24');
      else disc(ctx, x, y, 8.5, '#6b625a');
    }
    disc(ctx, bx + 18, by + bh + 26, 7, '#e59b24');
    label(ctx, '= 0.01 mol of product', bx + 32, by + bh + 27, { size: 15, align: 'left' });
    readout(ctx, 490, 96, `t = ${tSec.toFixed(1)} s`, { size: 22 });
    readout(ctx, 490, 156, `${(made * 0.01).toFixed(2)} mol/L`, { size: 22, color: C.amber, edge: C.amber });
    // One cell per second, lit as each second's 0.05 mol/L arrives.
    for (let s = 0; s < 8; s++) {
      const x = 398 + s * 24; const done = tSec >= s + 1 - 1e-6;
      ctx.fillStyle = done ? 'rgba(229,155,36,0.55)' : '#100f0c'; ctx.fillRect(x, 200, 20, 20);
      ctx.strokeStyle = C.steel; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, 200.5, 19, 19);
    }
    label(ctx, '+0.05 mol/L each second', 490, 238, { size: 15 });
    alpha(ctx, ph(p, 0.9, 1), () => readout(ctx, 490, 280, '0.05 mol/(L·s)', { size: 22, color: C.amber, edge: C.amber }));
  }
};

/* ---- phase map ---- */

/** Twelve particles in a window, drawn as a solid (on their sites), a liquid (touching, sliding) or a gas (spread, flying). */
function stateWindow(ctx, x, y, w, h, state, clock) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.steel; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  for (let k = 0; k < 12; k++) {
    const col = k % 4; const row = Math.floor(k / 4);
    let px; let py;
    if (state === 'solid') {
      const [jx, jy] = jig(k, clock, 1.5);
      px = x + w / 2 - 33 + col * 22 + jx; py = y + h - 20 - row * 21 + jy;
    } else if (state === 'liquid') {
      const a = clock * 0.9 + k * 2.1;
      px = x + w / 2 - 33 + col * 22 + Math.sin(a) * 2 + (row % 2) * 8; py = y + h - 18 - row * 19 + Math.cos(a * 1.3) * 1;
    } else {
      px = x + 12 + tri(clock * (0.5 + (k % 5) * 0.13) + k * 0.37) * (w - 24);
      py = y + 12 + tri(clock * (0.42 + (k % 3) * 0.17) + k * 0.61) * (h - 24);
    }
    disc(ctx, px, py, state === 'gas' ? 7 : 8.5, '#8f887b');
  }
}

const phaseMap = {
  dur: 8,
  alt: 'A solid is warmed at one pressure: it melts, then boils, and each change is marked on a pressure–temperature map. At a higher pressure the substance boils at a higher temperature. Joining the marks draws the borders between the solid, liquid and gas regions.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const X0 = 80; const X1 = 440; const Y0 = 50; const Y1 = 300;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 1.5; ctx.strokeRect(X0 + 0.5, Y0 + 0.5, X1 - X0, Y1 - Y0);
    label(ctx, 'pressure', X0, Y0 - 16, { size: 15, align: 'left', color: C.dim });
    label(ctx, 'temperature', X1, Y1 + 18, { size: 15, align: 'right', color: C.dim });
    const sweeps = [{ y: 220, melt: 182, boil: 290, a: 0.04, b: 0.42 }, { y: 120, melt: 190, boil: 378, a: 0.46, b: 0.84 }];
    let marker = null;
    for (const s of sweeps) {
      const k = ph(p, s.a, s.b);
      if (k <= 0) continue;
      const xs = X0 + 14; const xe = X1 - 14; const x = lerp(xs, xe, k);
      line(ctx, xs, s.y, x, s.y, C.amber, 3);
      for (const bx of [s.melt, s.boil]) if (x >= bx) { line(ctx, bx, s.y - 10, bx, s.y + 10, C.text, 3); }
      if (k < 1) marker = { x, y: s.y, state: x < s.melt ? 'solid' : x < s.boil ? 'liquid' : 'gas' };
    }
    const join = ph(p, 0.86, 0.96);
    alpha(ctx, join, () => {
      const [a, b] = sweeps;
      const ext = (x0, y0, x1, y1, t) => [lerp(x0, x1, t), lerp(y0, y1, t)];
      for (const key of ['melt', 'boil']) {
        const s0 = ext(a[key], a.y, b[key], b.y, -0.35); const s1 = ext(a[key], a.y, b[key], b.y, 1.35);
        line(ctx, s0[0], s0[1], s1[0], s1[1], C.pale, 2);
      }
      label(ctx, 'solid', 128, 170, { size: 18, color: C.pale });
      label(ctx, 'liquid', 262, 170, { size: 18, color: C.pale });
      label(ctx, 'gas', 404, 170, { size: 18, color: C.pale });
    });
    if (marker) { disc(ctx, marker.x, marker.y, 7, '#e59b24'); ring(ctx, marker.x, marker.y, 12, C.amber, 1.5); }
    const st = marker ? marker.state : 'gas';
    stateWindow(ctx, 472, 112, 140, 120, st, clock);
    label(ctx, st, 542, 252, { size: 18, color: C.text });
  }
};

/* ---- crystal field ---- */

const LIGAND = '#5b7a8a';

const crystalField = {
  dur: 6,
  alt: 'Six ligands close in on a metal ion along the x, y and z axes, each pointing a lone pair at it. The five d-orbital energy levels, equal while the ligands are far away, part into a higher set of two and a lower set of three, leaving a gap.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.08, 0.6);
    const split = ph(p, 0.3, 0.78);
    const cx = 170; const cy = 180;
    // Axes: x across, y up, z toward the viewer (drawn down-left).
    const dirs = [
      { u: [1, 0], s: 1, name: 'x' }, { u: [-1, 0], s: 1 },
      { u: [0, -1], s: 1, name: 'y' }, { u: [0, 1], s: 1 },
      { u: [-0.62, 0.5], s: 1.18, name: 'z' }, { u: [0.62, -0.5], s: 0.82 }
    ];
    for (const d of dirs) {
      line(ctx, cx, cy, cx + d.u[0] * 150, cy + d.u[1] * 150, C.dim, 1, [4, 6]);
      if (d.name) label(ctx, d.name, cx + d.u[0] * 160, cy + d.u[1] * 160, { size: 16, color: C.dim });
    }
    const far = 138; const near = 70;
    const ligand = (d, behind) => {
      if ((d.s < 1) !== behind) return;
      const r = lerp(far, near, k) * (d.u[0] && d.u[1] ? 0.9 : 1);
      const x = cx + d.u[0] * r; const y = cy + d.u[1] * r;
      const [jx, jy] = jig(d.u[0] * 7 + d.u[1] * 3, clock, 1.2);
      disc(ctx, x + jx, y + jy, 15 * d.s, LIGAND);
      // The lone pair on the side facing the metal.
      const lx = x - d.u[0] * 19 * d.s + jx; const ly = y - d.u[1] * 19 * d.s + jy;
      const nx = -d.u[1]; const ny = d.u[0];
      electron(ctx, lx + nx * 5, ly + ny * 5, 3.6 * d.s);
      electron(ctx, lx - nx * 5, ly - ny * 5, 3.6 * d.s);
    };
    dirs.forEach(d => ligand(d, true));
    disc(ctx, cx, cy, 24, '#b06a3a');
    dirs.forEach(d => ligand(d, false));
    alpha(ctx, 1 - ph(p, 0.5, 0.62), () => {
      tag(ctx, 'metal ion', cx + 48, cy + 46, { size: 15 });
      tag(ctx, 'ligand', cx + 138, cy - 30, { size: 15 });
    });
    // Energy levels.
    const ex = 360;
    arrow(ctx, ex, 300, ex, 60, C.steel, 2, 10);
    label(ctx, 'energy', ex + 8, 52, { size: 15, align: 'left', color: C.dim });
    const y0 = 190; const up = 124; const down = 234;
    line(ctx, ex + 14, y0, 600, y0, C.faint, 1, [4, 6]);
    const start = [418, 462, 506, 550, 594].map(x => x - 18);
    const goes = [down, down, down, up, up];
    const endX = [426, 476, 526, 451, 501];
    for (let i = 0; i < 5; i++) {
      const x = lerp(start[i], endX[i], split);
      const y = lerp(y0, goes[i], split);
      line(ctx, x, y, x + 38, y, C.text, 4);
    }
    alpha(ctx, ph(p, 0.8, 0.9), () => {
      line(ctx, 584, up, 584, down, C.amber, 2);
      line(ctx, 578, up, 590, up, C.amber, 2); line(ctx, 578, down, 590, down, C.amber, 2);
      label(ctx, 'gap', 596, (up + down) / 2, { size: 16, color: C.amber, align: 'left' });
    });
    alpha(ctx, 1 - ph(p, 0.2, 0.3), () => label(ctx, 'five d orbitals', 486, y0 + 26, { size: 15, color: C.dust }));
  }
};

export const SCENES_PHYSICAL = {
  'speed-sqrt': speedSqrt,
  'rate-count': rateCount,
  'phase-map': phaseMap,
  'crystal-field': crystalField
};
