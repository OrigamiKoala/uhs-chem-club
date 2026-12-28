/**
 * concepts/scenes-energy.js — pictures of heat, energy and equilibrium (Ember Reach, Teeter).
 */

import { C, ground, label, arrow, panel, readout, thermometer, line, disc, text, tag, alpha, ph, lerp } from './draw.js';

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
  }
};

const heatCapacity = {
  dur: 5,
  alt: 'The same heat goes into a small beaker of 50 g of water and a large beaker of 200 g. The small beaker\'s thermometer climbs four times as far: it has the smaller heat capacity.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const q = ph(p, 0.15, 0.8);
    panel(ctx, 60, 40, 220, 220, '50 g of water');
    panel(ctx, 360, 40, 220, 220, '200 g of water');
    [170, 470].forEach(x => { ctx.fillStyle = '#3c3833'; ctx.fillRect(x - 50, 220, 100, 14); disc(ctx, x, 248, 10, q > 0 ? C.amber : C.dim); });
    readout(ctx, 320, 296, `heat added to each: ${Math.round(q * 1680)} J`, { size: 17 });
    thermometer(ctx, 170, 70, 120, 0.1 + q * 0.8, `+${(q * 8).toFixed(1)} °C`);
    thermometer(ctx, 470, 70, 120, 0.1 + q * 0.2, `+${(q * 2).toFixed(1)} °C`);
  }
};

const exoEndo = {
  dur: 6,
  alt: 'A reaction inside a dashed line (the system) sits in a water bath (the surroundings). When heat leaves the system the bath warms: exothermic. When heat goes in, the bath cools: endothermic.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const draw = (cx, out, k) => {
      ctx.fillStyle = 'rgba(60,72,80,0.45)'; ctx.fillRect(cx - 105, 70, 210, 190);
      ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(cx - 105, 70, 210, 190);
      line(ctx, cx - 50, 120, cx + 50, 120, C.pale, 1.5, [5, 5]); line(ctx, cx + 50, 120, cx + 50, 210, C.pale, 1.5, [5, 5]);
      line(ctx, cx + 50, 210, cx - 50, 210, C.pale, 1.5, [5, 5]); line(ctx, cx - 50, 210, cx - 50, 120, C.pale, 1.5, [5, 5]);
      label(ctx, 'system', cx, 165, { size: 17 });
      label(ctx, 'surroundings', cx, 246, { size: 15, color: C.dim });
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([ux, uy]) => {
        const a0 = out ? 56 : 96; const a1 = out ? 96 : 60;
        if (k > 0.05 && k < 0.98) arrow(ctx, cx + ux * a0, 165 + uy * a0 * 0.8, cx + ux * a1, 165 + uy * a1 * 0.8, out ? C.amber : '#7fa6c0', 2.5, 9);
      });
      thermometer(ctx, cx + 138, 80, 110, out ? 0.4 + 0.45 * k : 0.4 - 0.3 * k, out ? 'warms' : 'cools', out ? C.amber : '#7fa6c0');
      label(ctx, out ? 'exothermic' : 'endothermic', cx, 50, { size: 18, color: out ? C.amber : '#a9c4d6' });
    };
    draw(150, true, ph(p, 0.1, 0.45));
    draw(465, false, ph(p, 0.5, 0.85));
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
    readout(ctx, 290, 96, goes ? 'spontaneous' : 'not spontaneous', { size: 17, color: goes ? C.amber : C.pale, edge: goes ? C.amber : C.steel });
  }
};

const isomerFlip = {
  dur: 6,
  alt: 'A single four-carbon butane chain bends and rearranges one carbon into a branched isobutane shape, then flips back into butane.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    // Smooth back-and-forth between butane (u=0) and isobutane (u=1)
    const u = ph(p, 0.12, 0.44) * (1 - ph(p, 0.56, 0.88));
    // Four carbon centers: linear zig-zag (u=0) -> branched T/Y shape (u=1)
    const lin = [[175, 195], [265, 155], [355, 195], [445, 155]];
    const bra = [[220, 215], [320, 170], [420, 215], [320, 95]];
    const pts = lin.map((a, i) => [lerp(a[0], bra[i][0], u), lerp(a[1], bra[i][1], u)]);
    const ink = u > 0.5 ? '#4c9be8' : '#c0652b';
    // Bonds: C0-C1 and C1-C2 stay; C2-C3 fades out as C1-C3 fades in
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.steel; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.moveTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.stroke();
    ctx.globalAlpha = Math.max(0.08, 1 - u);
    ctx.beginPath(); ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.stroke();
    ctx.globalAlpha = Math.max(0.08, u);
    ctx.beginPath(); ctx.moveTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 1;
    // Carbon atoms
    for (const [x, y] of pts) {
      disc(ctx, x, y, 22, ink);
      label(ctx, 'C', x, y, { size: 16, color: '#100f0c' });
    }
    label(ctx, u > 0.5 ? 'isobutane' : 'butane', 320, 305, { size: 22, color: ink });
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
      const x = 80 + (i % 8) * 46; const y = 100 + Math.floor(i / 8) * 70;
      disc(ctx, x, y, 14, isB ? '#4c9be8' : '#c0652b');
    }
    label(ctx, 'A', 60, 270, { size: 20, color: '#c0652b' }); label(ctx, '⇌', 90, 270, { size: 20 }); label(ctx, 'B', 120, 270, { size: 20, color: '#4c9be8' });
    readout(ctx, 540, 90, `A: ${16 - nB}  B: ${nB}`, { size: 17 });
    alpha(ctx, ph(p, 0.65, 0.8), () => { readout(ctx, 540, 140, 'A → B: 3 / s', { size: 15 }); readout(ctx, 540, 180, 'B → A: 3 / s', { size: 15 }); });
  }
};

const kExpression = {
  dur: 6.5,
  alt: 'The equation H2 + I2 ⇌ 2 HI rearranges into the equilibrium constant expression: HI moves to the numerator, the coefficient 2 floats up to become an exponent, and H2 and I2 move underneath the fraction bar.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    // Phase 1 (0..0.18): show equation on left.
    // Phase 2 (0.18..0.46): HI moves to right numerator, 2 floats up to exponent.
    // Phase 3 (0.46..0.58): fraction bar draws.
    // Phase 4 (0.58..0.88): H2 and I2 move under fraction bar.
    const uHI = ph(p, 0.16, 0.44);
    const u2 = ph(p, 0.24, 0.50);
    const uBar = ph(p, 0.44, 0.58);
    const uReact = ph(p, 0.56, 0.86);

    // Ghost equation kept faintly on the left as reference
    ctx.globalAlpha = 0.28;
    label(ctx, 'H₂ + I₂ ⇌ 2 HI', 165, 180, { size: 26, color: C.dust });
    ctx.globalAlpha = 1;

    // Moving HI -> [HI] at (465, 138)
    const hiX = lerp(246, 465, uHI);
    const hiY = lerp(180, 138, uHI);
    label(ctx, uHI > 0.5 ? '[HI]' : 'HI', hiX, hiY, { size: 30, color: '#4c9be8' });

    // Moving coefficient 2 -> exponent 2 at (503, 118)
    const twoX = lerp(218, 503, u2);
    const twoY = lerp(180, 118, u2);
    const twoSz = lerp(28, 20, u2);
    label(ctx, '2', twoX, twoY, { size: twoSz, color: C.amber });

    // Fraction bar & "K ="
    if (uBar > 0.01) {
      const bw = 170 * uBar;
      ctx.strokeStyle = C.text; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(475 - bw / 2, 174); ctx.lineTo(475 + bw / 2, 174); ctx.stroke(); ctx.lineWidth = 1;
      alpha(ctx, uBar, () => label(ctx, 'K =', 352, 174, { size: 30, color: C.amber }));
    }

    // Moving H2 and I2 -> [H2][I2] underneath fraction bar
    const h2X = lerp(90, 434, uReact);
    const h2Y = lerp(180, 212, uReact);
    const i2X = lerp(146, 514, uReact);
    const i2Y = lerp(180, 212, uReact);
    label(ctx, uReact > 0.5 ? '[H₂]' : 'H₂', h2X, h2Y, { size: 28, color: '#c0652b' });
    label(ctx, uReact > 0.5 ? '[I₂]' : 'I₂', i2X, i2Y, { size: 28, color: '#c0652b' });
  }
};

const kInvert = {
  dur: 6,
  alt: 'The equilibrium expression K = [NO2] squared over [N2O4] equals 0.15; then both the fraction and the number flip upside down to give K prime = [N2O4] over [NO2] squared equals 1 over 0.15 = 6.7.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const u = ph(p, 0.22, 0.72);
    // Expression side (left)
    const numY = lerp(136, 214, u);
    const denY = lerp(214, 136, u);
    label(ctx, u < 0.5 ? 'K  =' : 'K′ =', 96, 175, { size: 30, color: C.amber });
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(155, 175); ctx.lineTo(285, 175); ctx.stroke(); ctx.lineWidth = 1;
    label(ctx, '[NO₂]²', 220, numY, { size: 28, color: '#4c9be8' });
    label(ctx, '[N₂O₄]', 220, denY, { size: 28, color: '#c0652b' });

    // Value side (right)
    label(ctx, '=', 340, 175, { size: 30, color: C.dust });
    if (u < 0.45) {
      alpha(ctx, 1 - ph(p, 0.22, 0.45), () => label(ctx, '0.15', 450, 175, { size: 34, color: C.amber }));
    }
    if (u > 0.35) {
      const a = ph(p, 0.35, 0.65);
      alpha(ctx, a, () => {
        ctx.strokeStyle = C.text; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(395, 175); ctx.lineTo(485, 175); ctx.stroke(); ctx.lineWidth = 1;
        label(ctx, '1', 440, 140, { size: 28, color: C.text });
        label(ctx, '0.15', 440, 210, { size: 28, color: C.amber });
      });
    }
    alpha(ctx, ph(p, 0.68, 0.88), () => label(ctx, '= 6.7', 555, 175, { size: 32, color: C.amber }));
  }
};

const kDouble = {
  dur: 6.5,
  alt: 'Doubling every coefficient in A + B ⇌ C + D to 2A + 2B ⇌ 2C + 2D squares every concentration in the K expression, so the entire equilibrium constant is squared to K squared.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const uEq = ph(p, 0.14, 0.40);
    const uSq = ph(p, 0.42, 0.68);
    const uEnd = ph(p, 0.70, 0.88);
    // Top equation
    label(ctx, uEq < 0.5 ? 'A + B ⇌ C + D' : '2A + 2B ⇌ 2C + 2D', 320, 62, { size: 28, color: uEq < 0.5 ? C.text : C.amber });
    // Center fraction
    label(ctx, uSq < 0.5 ? 'K =' : 'K′ =', 145, 185, { size: 30, color: C.amber });
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(205, 185); ctx.lineTo(395, 185); ctx.stroke(); ctx.lineWidth = 1;
    const sup = uSq > 0.4 ? '²' : '';
    label(ctx, `[C]${sup} [D]${sup}`, 300, 148, { size: 28, color: '#4c9be8' });
    label(ctx, `[A]${sup} [B]${sup}`, 300, 222, { size: 28, color: '#c0652b' });
    // Final "= K²"
    alpha(ctx, uEnd, () => label(ctx, '= K²', 485, 185, { size: 36, color: C.amber }));
  }
};

const leChatelierBounce = {
  dur: 6.5,
  alt: 'A balanced beam of reactant and product particles tips when extra orange reactant is added on the left; forward arrows surge as orange particles convert into blue product until the beam settles back to level.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    // Phase 1 (0..0.22): balanced beam (6 orange left, 6 blue right)
    // Phase 2 (0.22..0.44): 6 extra orange drop onto left pan, beam tips left
    // Phase 3 (0.44..0.88): 3 orange convert to blue across the center, beam bounces back level
    const uDrop = ph(p, 0.20, 0.42);
    const uShift = ph(p, 0.44, 0.86);
    const tilt = -0.18 * uDrop * (1 - uShift);

    // Fulcrum triangle
    ctx.fillStyle = C.steel;
    ctx.beginPath(); ctx.moveTo(320, 225); ctx.lineTo(295, 290); ctx.lineTo(345, 290); ctx.closePath(); ctx.fill();

    // Tilting beam
    ctx.save();
    ctx.translate(320, 225);
    ctx.rotate(tilt);
    ctx.fillStyle = '#5c5548';
    ctx.fillRect(-220, -6, 440, 12);
    // Left pan (orange reactants) & Right pan (blue products)
    const drawTray = (cx, count, ink) => {
      ctx.strokeStyle = C.dust; ctx.lineWidth = 2;
      ctx.strokeRect(cx - 78, -90, 156, 82); ctx.lineWidth = 1;
      for (let i = 0; i < count; i++) {
        const px = cx - 58 + (i % 5) * 29;
        const py = -22 - Math.floor(i / 5) * 26;
        disc(ctx, px, py, 10, ink);
      }
    };
    const leftCount = 6 + Math.round(6 * uDrop) - Math.round(3 * uShift);
    const rightCount = 6 + Math.round(3 * uShift);
    drawTray(-135, leftCount, '#c0652b');
    drawTray(135, rightCount, '#4c9be8');
    ctx.restore();

    // Forward/reverse arrows above center showing why it bounces back
    const fwdW = 4 + 10 * uDrop * (1 - uShift);
    const revW = 4;
    ctx.strokeStyle = '#c0652b'; ctx.lineWidth = fwdW;
    ctx.beginPath(); ctx.moveTo(265, 92); ctx.lineTo(375, 92); ctx.stroke();
    ctx.fillStyle = '#c0652b';
    ctx.beginPath(); ctx.moveTo(390, 92); ctx.lineTo(368, 80); ctx.lineTo(368, 104); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = '#4c9be8'; ctx.lineWidth = revW;
    ctx.beginPath(); ctx.moveTo(375, 128); ctx.lineTo(265, 128); ctx.stroke();
    ctx.fillStyle = '#4c9be8';
    ctx.beginPath(); ctx.moveTo(250, 128); ctx.lineTo(272, 118); ctx.lineTo(272, 138); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1;
  }
};

const commonIonShift = {
  dur: 6,
  alt: 'Extra blue ions enter a saturated beaker of orange and blue ions above a solid crystal; the extra blue ions pair with orange ions and precipitate onto the bottom, visibly growing the solid crystal.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const uPour = ph(p, 0.16, 0.46);
    const uPrecip = ph(p, 0.44, 0.88);
    // Beaker frame
    const bx = 180; const bw = 280; const by = 70; const bh = 240;
    ctx.fillStyle = '#1b2227'; ctx.fillRect(bx, by + 26, bw, bh - 26);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by); ctx.stroke(); ctx.lineWidth = 1;
    // Solid crystal at bottom: grows from 1 row to 3 rows as precipitate forms
    const cols = 10; const rows = 1 + Math.round(2 * uPrecip);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      disc(ctx, bx + 20 + c * 26, by + bh - 14 - r * 20, 8, (r + c) % 2 === 0 ? '#c0652b' : '#4c9be8');
    }
    // Pouring extra blue ions from top right
    if (uPour > 0.05 && uPour < 0.95) {
      for (let i = 0; i < 4; i++) {
        const y = lerp(24, by + 90, ((uPour * 2 + i * 0.25) % 1));
        disc(ctx, bx + bw * 0.72 + (i % 2) * 18, y, 8, '#4c9be8');
      }
    }
    // Dissolved ions in water (orange drops as solid grows; blue stays high)
    const nOrange = 6 - Math.round(4 * uPrecip);
    const nBlue = 6 + Math.round(6 * uPour) - Math.round(4 * uPrecip);
    for (let i = 0; i < nOrange; i++) disc(ctx, bx + 36 + ((i * 59) % (bw - 72)), by + 56 + ((i * 37) % 100), 8, '#c0652b');
    for (let i = 0; i < nBlue; i++) disc(ctx, bx + 28 + (((i + 3) * 67) % (bw - 56)), by + 48 + (((i + 2) * 43) % 110), 8, '#4c9be8');
    // Leftward shift arrow below beaker
    if (uPrecip > 0.1) {
      ctx.strokeStyle = C.amber; ctx.fillStyle = C.amber; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(390, 336); ctx.lineTo(258, 336); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(240, 336); ctx.lineTo(264, 326); ctx.lineTo(264, 346); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 1;
    }
  }
};

export const SCENES_ENERGY = {
  'heat-flow': heatFlow,
  'heat-capacity': heatCapacity,
  'exo-endo': exoEndo,
  'energy-rungs': energyRungs,
  'spontaneous-bars': spontaneousBars,
  'isomer-flip': isomerFlip,
  'k-expression': kExpression,
  'k-invert': kInvert,
  'k-double': kDouble,
  'le-chatelier-bounce': leChatelierBounce,
  'common-ion-shift': commonIonShift,
  'dynamic-eq': dynamicEq
};
