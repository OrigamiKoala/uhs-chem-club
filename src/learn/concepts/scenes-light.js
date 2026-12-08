/**
 * concepts/scenes-light.js — pictures of waves, photons, orbitals and the number notation they need (Lanternfall, Quicklight).
 */

import { C, ground, label, caption, electron, arrow, panel, readout, ring, line, disc, text, tag, alpha, ph, lerp } from './draw.js';

/** A sine wave from x0 to x1 about y, with wavelength `lam` (logical units), scrolled by `shift`. */
function wave(ctx, x0, x1, y, amp, lam, shift, color = C.amber, width = 3) {
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 3) {
    const yy = y - amp * Math.sin(((x - x0 - shift) / lam) * Math.PI * 2);
    if (x === x0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}

const waveFreq = {
  dur: 6,
  alt: 'Two waves move right at the same speed past a post. The one with crests closer together (shorter wavelength) sends more crests past the post each second (higher frequency).',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const t = p * 6;
    const speed = 60;
    const rows = [{ y: 110, lam: 120, name: 'long wavelength' }, { y: 230, lam: 60, name: 'short wavelength' }];
    line(ctx, 470, 50, 470, 290, C.steel, 2, [5, 5]);
    label(ctx, 'post', 470, 36, { size: 16, color: C.dim });
    rows.forEach(r => {
      wave(ctx, 40, 600, r.y, 32, r.lam, speed * t, C.amber);
      // Bracket one wavelength.
      const a = 60; line(ctx, a, r.y - 50, a + r.lam, r.y - 50, C.pale, 1.5);
      line(ctx, a, r.y - 56, a, r.y - 44, C.pale, 1.5); line(ctx, a + r.lam, r.y - 56, a + r.lam, r.y - 44, C.pale, 1.5);
      label(ctx, r.name, a + r.lam / 2 + (r.lam < 100 ? 70 : 0), r.y - 68, { size: 16 });
      const crests = Math.floor((speed * t) / r.lam);
      readout(ctx, 560, r.y, `crests past: ${crests}`, { size: 16 });
    });
    caption(ctx, 'Frequency: how many crests pass a point each second', ph(p, 0.8, 1));
  }
};

const photonPackets = {
  dur: 5,
  alt: 'Light reaches a metal as separate packets of energy called photons. Each photon that has enough energy frees at most one electron.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    ctx.fillStyle = '#6b625a'; ctx.fillRect(470, 60, 40, 220);
    label(ctx, 'metal', 490, 300, { size: 18 });
    for (let k = 0; k < 4; k++) {
      const s = ph(p, 0.05 + k * 0.18, 0.3 + k * 0.18);
      if (s <= 0) continue;
      const y = 90 + k * 50;
      if (s < 0.98) {
        const x = lerp(40, 466, s);
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) { const xx = x - 60 + i * 2; const yy = y - 10 * Math.sin(i * 0.9) * Math.sin((i / 30) * Math.PI); if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
        ctx.strokeStyle = '#9b7ed6'; ctx.lineWidth = 3; ctx.stroke();
      } else {
        const e = ph(p, 0.3 + k * 0.18, 0.5 + k * 0.18);
        electron(ctx, lerp(462, 420 - k * 10, e), y - 30 * e, 6);
      }
    }
    alpha(ctx, ph(p, 0.2, 0.35), () => tag(ctx, 'one photon', 120, 60, { size: 17, color: '#cdbff0', edge: '#6b5a8f' }));
    readout(ctx, 300, 300, 'one photon frees at most one electron', { size: 16 });
    caption(ctx, 'Light arrives in packets of energy called photons', ph(p, 0.8, 1));
  }
};

const standingRing = {
  dur: 5,
  alt: 'A wave wrapped round a ring. When a whole number of wavelengths fits, the crests meet crests after each lap and the wave holds; otherwise it meets itself out of step and cancels.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const draw = (cx, n, ok) => {
      ring(ctx, cx, 160, 90, C.dim, 1.5, [4, 4]);
      ctx.beginPath();
      const steps = 240; const laps = ok ? 1 : 1;
      const fade = ok ? 1 : 1 - ph(p, 0.5, 0.95);
      for (let i = 0; i <= steps * laps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const r = 90 + 18 * fade * Math.sin(a * n + clock * 2);
        const x = cx + Math.cos(a) * r; const y = 160 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ok ? C.amber : C.pale; ctx.lineWidth = 3; ctx.stroke();
      label(ctx, ok ? `${n} whole waves: it holds` : `${n} waves: it cancels`, cx, 284, { size: 18, color: ok ? C.amber : C.pale });
    };
    draw(170, 5, true);
    draw(470, 4.5, false);
    caption(ctx, 'Only waves that fit the ring a whole number of times last', ph(p, 0.8, 1));
  }
};

const orbitalBoxes = {
  dur: 5,
  alt: 'An orbital diagram: each square is one orbital. Rows are shells (n = 1, 2) split by shape: one s square, three p squares. The squares of one row are told apart by ml.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const box = (x, y, lit) => { ctx.fillStyle = lit ? 'rgba(229,155,36,0.25)' : '#100f0c'; ctx.fillRect(x, y, 46, 40); ctx.strokeStyle = lit ? C.amber : C.steel; ctx.lineWidth = 2; ctx.strokeRect(x, y, 46, 40); };
    const a = ph(p, 0.05, 0.3); const b = ph(p, 0.3, 0.6); const c = ph(p, 0.6, 0.85);
    alpha(ctx, a, () => { box(150, 230, false); label(ctx, '1s', 110, 250, { size: 20 }); label(ctx, 'n = 1', 40, 250, { size: 18, color: C.amber, align: 'left' }); });
    alpha(ctx, b, () => {
      box(150, 150, false); label(ctx, '2s', 110, 170, { size: 20 });
      [0, 1, 2].forEach(k => box(260 + k * 56, 110, c > 0.5 && k === 2));
      label(ctx, '2p', 230, 130, { size: 20 });
      label(ctx, 'n = 2', 40, 150, { size: 18, color: C.amber, align: 'left' });
    });
    alpha(ctx, ph(p, 0.4, 0.6), () => { label(ctx, 'l = 0 (s)', 173, 210, { size: 15, color: C.dim }); label(ctx, 'l = 1 (p)', 344, 90, { size: 15, color: C.dim }); });
    alpha(ctx, c, () => { ['−1', '0', '+1'].forEach((m, k) => label(ctx, `ml ${m}`, 283 + k * 56, 172, { size: 14 })); });
    alpha(ctx, ph(p, 0.75, 0.9), () => tag(ctx, 'n = 2, l = 1, ml = +1', 520, 230, { size: 17, color: C.amber, edge: C.amber }));
    caption(ctx, 'Three numbers pick out one orbital: shell, shape, direction', ph(p, 0.85, 1));
  }
};

const sciNotation = {
  dur: 6,
  alt: '3.00 × 10⁸ means 3.00 with the decimal point moved 8 places right: 300 000 000. 470 nm is 470 billionths of a metre, written 4.70 × 10⁻⁷ m: the point moves left.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = Math.round(ph(p, 0.05, 0.4) * 8);
    const big = ('3' + '00000000'.slice(0, k)).replace(/(\d)(?=(\d{3})+$)/g, '$1 ');
    text(ctx, '3.00 × 10⁸', 150, 80, { size: 34, color: C.amber, weight: 700 });
    arrow(ctx, 260, 80, 330, 80, C.steel, 2, 10);
    text(ctx, k ? big : '3', 470, 80, { size: 30, color: C.text });
    label(ctx, `point moved ${k} place${k === 1 ? '' : 's'} right`, 470, 118, { size: 16, color: C.dim });
    const m = Math.round(ph(p, 0.5, 0.85) * 7);
    alpha(ctx, ph(p, 0.45, 0.55), () => {
      text(ctx, '1 nm = 10⁻⁹ m', 150, 190, { size: 24, color: C.pale });
      text(ctx, '470 nm', 150, 236, { size: 30, color: C.amber, weight: 700 });
      arrow(ctx, 240, 236, 310, 236, C.steel, 2, 10);
      const small = m >= 7 ? '0.000 000 470 m' : m >= 4 ? '0.000 470 μm' : '470 nm';
      text(ctx, m >= 7 ? '4.70 × 10⁻⁷ m' : small, 470, 236, { size: 28, color: C.text });
      label(ctx, m >= 7 ? '= 0.000 000 470 m' : '', 470, 272, { size: 17, color: C.dim });
    });
    caption(ctx, 'A power of ten says how many places the decimal point moves', ph(p, 0.85, 1));
  }
};

const logScale = {
  dur: 6,
  alt: 'Powers of ten on a ladder: 1000 is 10³, 1 is 10⁰, 0.001 is 10⁻³. The log of a number is its power of ten, so log 0.001 = −3. A number between two rungs has a log between them.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const rungs = [[3, '1000'], [2, '100'], [1, '10'], [0, '1'], [-1, '0.1'], [-2, '0.01'], [-3, '0.001'], [-4, '0.0001']];
    const n = Math.round(ph(p, 0.05, 0.6) * rungs.length);
    rungs.slice(0, n).forEach(([e, v], i) => {
      const y = 40 + i * 36;
      line(ctx, 120, y, 300, y, C.steel, 2);
      text(ctx, v, 110, y, { size: 18, align: 'right', color: C.text });
      text(ctx, `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`, 330, y, { size: 18, align: 'left', color: C.pale });
      text(ctx, `log = ${e}`, 420, y, { size: 18, align: 'left', color: C.amber });
    });
    alpha(ctx, ph(p, 0.65, 0.85), () => {
      const y = 40 + 6.5 * 36;
      arrow(ctx, 560, y, 310, y, C.amber, 2, 10);
      tag(ctx, '0.0003: log ≈ −3.5', 560, y - 30, { size: 16, color: C.amber, edge: C.amber });
    });
    caption(ctx, 'A log is the power of ten that makes the number', ph(p, 0.85, 1));
  }
};

const lnHalving = {
  dur: 5,
  alt: 'A reactant halves again and again: 1, 0.5, 0.25, 0.125. Each halving drops ln of the amount by the same step, 0.693, so a plot of ln against time is a straight line.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    panel(ctx, 30, 30, 280, 260, 'amount left');
    panel(ctx, 330, 30, 280, 260, 'ln of amount');
    const n = Math.round(ph(p, 0.05, 0.75) * 4);
    for (let k = 0; k <= n; k++) {
      const v = 1 / 2 ** k;
      const x = 70 + k * 56;
      disc(ctx, x, 260 - v * 190, 7, C.amber);
      if (k) line(ctx, x - 56, 260 - 2 * v * 190, x, 260 - v * 190, C.dim, 1.5);
      const lx = 370 + k * 56; const ly = 70 + k * 46;
      disc(ctx, lx, ly, 7, C.amber);
      if (k) line(ctx, lx - 56, ly - 46, lx, ly, C.amber, 2);
      text(ctx, v.toString().slice(0, 5), x, 280 - v * 190 + (k ? 0 : 6), { size: 13, color: C.dim });
    }
    alpha(ctx, ph(p, 0.6, 0.8), () => tag(ctx, 'each halving: ln drops 0.693', 470, 260, { size: 15, color: C.amber, edge: C.amber }));
    caption(ctx, 'ln is a logarithm; equal halvings make equal steps down', ph(p, 0.85, 1));
  }
};

const shieldingPull = {
  dur: 5,
  alt: 'A chlorine nucleus of +17 pulls on an outer electron, but ten inner electrons sit in between and cancel ten units of that pull, so the outer electron feels about +7.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    disc(ctx, 220, 165, 26, '#b5731c'); text(ctx, '+17', 220, 166, { size: 16, color: '#1a1815', weight: 700 });
    const inner = Math.round(ph(p, 0.15, 0.6) * 10);
    for (let k = 0; k < inner; k++) { const a = k * Math.PI * 2 / 10 + clock * 0.3; const r = k < 2 ? 46 : 80; electron(ctx, 220 + Math.cos(a) * r, 165 + Math.sin(a) * r, 5); }
    ring(ctx, 220, 165, 46, C.dim, 1); ring(ctx, 220, 165, 80, C.dim, 1); ring(ctx, 220, 165, 124, C.dim, 1);
    electron(ctx, 344, 165, 7);
    const felt = 17 - inner;
    line(ctx, 250, 165, 336, 165, C.amber, Math.max(2, felt * 0.7));
    readout(ctx, 510, 130, `inner electrons: ${inner}`, { size: 17 });
    readout(ctx, 510, 180, `charge felt: +${felt}`, { size: 17, color: C.amber, edge: C.amber });
    caption(ctx, 'Inner electrons shield the outer electron from the nucleus', ph(p, 0.8, 1));
  }
};

export const SCENES_LIGHT = {
  'wave-freq': waveFreq,
  'photon-packets': photonPackets,
  'standing-ring': standingRing,
  'orbital-boxes': orbitalBoxes,
  'sci-notation': sciNotation,
  'log-scale': logScale,
  'ln-halving': lnHalving,
  'shielding-pull': shieldingPull
};
