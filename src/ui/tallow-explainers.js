/**
 * tallow-explainers.js — SCOURED PLATE animated explainers for Tallow (Unit 1) & Lanternfall (Unit 2) reward cards:
 *   - rutherford-beam: closeup particles passing an atom, turned by the repulsion of its nucleus (no text inside).
 *   - charge-plates: closeup proton deflecting toward − plate while neutron flies straight through.
 *   - shell-fill: electrons added to a nucleus in succession, filling shells 2 -> 8 -> 1.
 *   - mg-cation: two valence electrons leaving Mg, with the attraction on each shell drawn (no text inside).
 *   - absorption-ladder: matching photon lifts electron up ladder; non-matching photons pass through.
 */

import { PALETTE, mountCanvasExplainer, paintPlate, shadedSphere, contactShadow, drawLabel } from './explainer-kit.js';

const ELECTRON = PALETTE.bright;
const SHOT = '#d9cba8';
const STEEL = PALETTE.steel;
const AMBER = PALETTE.amber;

/**
 * 1. Rutherford beam close-up, no text inside the canvas.
 */
export function mountRutherfordBeam(view, still) {
  const K = 0.1;
  const SCREEN = 0.07;
  const trace = (b) => {
    let x = -1.35; let y = b; let vx = 1; let vy = 0;
    const pts = [[x, y]];
    const dt = 0.002;
    for (let i = 0; i < 4000; i++) {
      const r = Math.hypot(x, y);
      const f = (K / (r * r)) * Math.exp(-r / SCREEN) * (1 + r / SCREEN);
      vx += (f * x / r) * dt;
      vy += (f * y / r) * dt;
      x += vx * dt;
      y += vy * dt;
      if (i % 6 === 0) pts.push([x, y]);
      if (Math.abs(x) > 1.45 || Math.abs(y) > 1.1) break;
    }
    return pts;
  };
  const shots = [-0.42, 0.31, -0.19, 0.0, 0.055, -0.3, 0.4, 0.36, -0.07, 0.24].map((b, i) => {
    const pts = trace(b === 0 ? 0.0004 : b);
    const last = pts[pts.length - 1];
    const turned = Math.abs(Math.atan2(last[1] - b, last[0] + 1.35)) > 0.25 || last[0] < 0;
    return { pts, phase: i * 0.27, turned };
  });
  const PERIOD = 3.0;

  const mounted = mountCanvasExplainer(view, {
    height: 200,
    still,
    stillTime: 1.85,
    border: false,
    draw: (ctx, w, h, t) => {
      paintPlate(ctx, w, h, t);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const unit = Math.min(w * 0.34, h * 0.44);
      const X = x => cx + x * unit;
      const Y = y => cy + y * unit;

      // Atom boundary ring (outer electrons far from nucleus)
      ctx.strokeStyle = 'rgba(184, 175, 160, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, unit * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dense central nucleus (shaded matte amber sphere)
      shadedSphere(ctx, cx, cy, 4.5, AMBER, { highlightHex: '#ffd98a' });

      for (const s of shots) {
        const n = s.pts.length;
        const u = still ? 0.62 : ((t / PERIOD + s.phase) % 1);
        const k = Math.min(n - 1, Math.floor(u * n));
        ctx.lineWidth = s.turned ? 2 : 1.4;
        for (let j = Math.max(1, k - 40); j <= k; j++) {
          ctx.strokeStyle = s.turned
            ? `rgba(229, 155, 36, ${(0.62 * (1 - (k - j) / 40)).toFixed(3)})`
            : `rgba(217, 203, 168, ${(0.42 * (1 - (k - j) / 40)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(X(s.pts[j - 1][0]), Y(s.pts[j - 1][1]));
          ctx.lineTo(X(s.pts[j][0]), Y(s.pts[j][1]));
          ctx.stroke();
        }
        shadedSphere(ctx, X(s.pts[k][0]), Y(s.pts[k][1]), s.turned ? 3.5 : 3.0, s.turned ? AMBER : SHOT, { rim: false });
      }
    }
  });
  return () => mounted.dispose();
}

/** 2. Charged plates closeup: proton bends toward − plate, neutron flies straight through. */
export function mountChargePlates(view, still) {
  const PERIOD = 3.0;
  const mounted = mountCanvasExplainer(view, {
    height: 200,
    still,
    stillTime: 1.9,
    border: false,
    draw: (ctx, w, h, t) => {
      paintPlate(ctx, w, h, t);
      const px0 = w * 0.26;
      const px1 = w * 0.78;
      const topY = h * 0.18;
      const botY = h * 0.82;
      const midY = h * 0.50;

      // Top (+) beveled metal plate
      const tg = ctx.createLinearGradient(0, topY - 6, 0, topY + 6);
      tg.addColorStop(0, '#f0b858');
      tg.addColorStop(1, '#8c5d14');
      ctx.fillStyle = tg;
      ctx.fillRect(px0, topY - 6, px1 - px0, 12);
      ctx.strokeStyle = '#080708';
      ctx.lineWidth = 1;
      ctx.strokeRect(px0 + 0.5, topY - 5.5, px1 - px0 - 1, 11);

      // Bottom (−) beveled steel plate
      const bg = ctx.createLinearGradient(0, botY - 6, 0, botY + 6);
      bg.addColorStop(0, '#9c9385');
      bg.addColorStop(1, '#4a453e');
      ctx.fillStyle = bg;
      ctx.fillRect(px0, botY - 6, px1 - px0, 12);
      ctx.strokeStyle = '#080708';
      ctx.strokeRect(px0 + 0.5, botY - 5.5, px1 - px0 - 1, 11);

      drawLabel(ctx, '+', px1 + 15, topY, { size: 13, color: AMBER, weight: 700 });
      drawLabel(ctx, '−', px1 + 15, botY, { size: 13, color: STEEL, weight: 700 });

      // Subtle vertical electric field lines
      ctx.strokeStyle = 'rgba(229, 155, 36, 0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const fx = px0 + ((px1 - px0) * i) / 6;
        ctx.beginPath();
        ctx.moveTo(fx, topY + 8);
        ctx.lineTo(fx, botY - 8);
        ctx.stroke();
      }

      const u = (t % PERIOD) / PERIOD;
      const startX = w * 0.06;
      const endX = w * 0.94;
      const x = startX + (endX - startX) * u;

      // Neutron trajectory: straight through
      const nY = midY - 12;
      ctx.strokeStyle = 'rgba(184, 175, 160, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(startX, nY);
      ctx.lineTo(x, nY);
      ctx.stroke();
      ctx.setLineDash([]);
      shadedSphere(ctx, x, nY, 8, '#8c8376');

      // Proton trajectory: curves toward − plate between plates
      const pPos = (px) => {
        if (px <= px0) return midY + 12;
        const k = Math.min(1.25, (px - px0) / (px1 - px0));
        return Math.min(botY - 16, midY + 12 + k * k * (botY - midY - 28));
      };
      ctx.strokeStyle = 'rgba(229, 155, 36, 0.65)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) {
        const sx = startX + ((x - startX) * i) / 32;
        const sy = pPos(sx);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      const py = pPos(x);
      shadedSphere(ctx, x, py, 8.5, AMBER, { highlightHex: '#ffd98a' });
      drawLabel(ctx, '+', x, py + 0.5, { size: 11, color: '#14110b', weight: 700 });
    }
  });
  return () => mounted.dispose();
}

/** 3. Shell-filling animation: electrons added one by one into shells. */
export function mountShellFill(view, spec, still) {
  const shells = spec.shells || [2, 8, 1];
  const total = shells.reduce((a, b) => a + b, 0);
  const STEP = 0.55;
  const HOLD = 1.8;
  const PERIOD = total * STEP + HOLD;
  const slots = [];
  shells.forEach((n, si) => {
    for (let j = 0; j < n; j++) slots.push({ si, j, n });
  });

  const mounted = mountCanvasExplainer(view, {
    height: 210,
    still,
    stillTime: total * STEP,
    border: false,
    draw: (ctx, w, h, t) => {
      paintPlate(ctx, w, h, t);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.42;
      const radii = shells.map((_, i) => maxR * (0.36 + (i / Math.max(1, shells.length - 1)) * 0.60));

      radii.forEach((rr) => {
        ctx.strokeStyle = 'rgba(184, 175, 160, 0.34)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      });

      contactShadow(ctx, cx + 2, cy + 14, 11, 3, 0.42);
      shadedSphere(ctx, cx, cy, 13, AMBER, { highlightHex: '#ffd98a' });

      const localT = still ? total * STEP : (t % PERIOD);
      const spin = t * 0.45;
      for (let idx = 0; idx < slots.length; idx++) {
        const start = idx * STEP;
        if (localT < start) break;
        const p = Math.min(1, (localT - start) / (STEP * 0.85));
        const ease = 1 - Math.pow(1 - p, 3);
        const { si, j, n } = slots[idx];
        const rr = radii[si];
        const ang = -Math.PI / 2 + (j / n) * Math.PI * 2 + spin * (si % 2 === 0 ? 1 : -1) * (1 / (1 + si * 0.35));
        const tx = cx + Math.cos(ang) * rr;
        const ty = cy + Math.sin(ang) * rr;
        const sx = cx + Math.cos(ang) * (maxR * 1.45);
        const sy = cy + Math.sin(ang) * (maxR * 1.45);
        const ex = sx + (tx - sx) * ease;
        const ey = sy + (ty - sy) * ease;
        shadedSphere(ctx, ex, ey, 5.2, p < 1 ? AMBER : ELECTRON, { highlightHex: '#fffaf0' });
      }
    }
  });
  return () => mounted.dispose();
}

/** 4. Magnesium losing its two outer electrons, no text inside the canvas. */
export function mountMgCation(view, still) {
  const PERIOD = 5.2;
  const PULL = 'rgba(120, 161, 66, 0.78)';

  const mounted = mountCanvasExplainer(view, {
    height: 220,
    still,
    stillTime: 4.15,
    border: false,
    draw: (ctx, w, h, t) => {
      paintPlate(ctx, w, h, t);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(1, Math.min(w, h) / 210);
      const radii = [30 * scale, 56 * scale, 84 * scale];
      const counts = [2, 8, 2];
      const felt = [12, 10, 2];
      const u = still ? 0.8 : (t % PERIOD) / PERIOD;
      const leaveP = Math.max(0, Math.min(1, (u - 0.25) / 0.35));
      const easeLeave = 1 - Math.pow(1 - leaveP, 2);
      const spin = t * 0.35;

      radii.forEach((rr, i) => {
        ctx.strokeStyle = i === 2 ? `rgba(184, 175, 160, ${(0.3 * (1 - leaveP)).toFixed(3)})` : 'rgba(184, 175, 160, 0.3)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      });

      radii.forEach((rr, si) => {
        for (let k = 0; k < counts[si]; k++) {
          let a = (k / counts[si]) * Math.PI * 2 + spin * (si % 2 ? -0.7 : 1) + si * 0.4;
          let r = rr;
          if (si === 2) {
            a = k === 0 ? Math.PI * 0.15 : Math.PI * 1.15;
            r = rr + easeLeave * Math.max(w, h) * 0.5;
          }
          const ex = cx + Math.cos(a) * r;
          const ey = cy + Math.sin(a) * r;
          const held = si < 2 || leaveP < 0.5;
          if (held) {
            ctx.strokeStyle = PULL;
            ctx.lineWidth = 0.6 + felt[si] * 0.38 * (si === 2 ? 1 - leaveP * 2 : 1);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
            ctx.lineTo(ex - Math.cos(a) * 5, ey - Math.sin(a) * 5);
            ctx.stroke();
          }
          shadedSphere(ctx, ex, ey, si === 2 ? 5.6 : 4.6, si === 2 ? AMBER : ELECTRON, { highlightHex: '#fffaf0' });
        }
      });

      shadedSphere(ctx, cx, cy, 13, AMBER, { highlightHex: '#ffd98a' });
    }
  });
  return () => mounted.dispose();
}

/** 5. Absorption ladder animation: matching photon lifts electron up ladder; non-matching pass through. */
export function mountAbsorptionLadder(view, still) {
  const CYCLE = 7.2;
  const mounted = mountCanvasExplainer(view, {
    height: 210,
    still,
    stillTime: 4.4,
    border: false,
    draw: (ctx, w, h, t) => {
      paintPlate(ctx, w, h, t);
      const lx0 = w * 0.42;
      const lx1 = w * 0.72;
      const midX = (lx0 + lx1) * 0.5;
      const rungs = [h * 0.80, h * 0.56, h * 0.34, h * 0.16];

      rungs.forEach((ry, idx) => {
        ctx.strokeStyle = 'rgba(184, 175, 160, 0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx0, ry);
        ctx.lineTo(lx1, ry);
        ctx.stroke();
        drawLabel(ctx, `n = ${idx + 1}`, lx1 + 10, ry, { size: 11, color: STEEL, align: 'left' });
      });

      const u = still ? 4.4 : (t % CYCLE);
      let eY = rungs[1];
      let hitGlow = 0;

      if (u < 2.2) {
        const p = u / 2.2;
        drawPhotonWave(ctx, w * 0.06 + (w * 0.88) * p, rungs[1], PALETTE.green);
      } else if (u < 5.0) {
        const p = (u - 2.2) / 2.8;
        const hitAt = 0.42;
        if (p < hitAt) {
          drawPhotonWave(ctx, w * 0.06 + (midX - w * 0.06) * (p / hitAt), rungs[1], PALETTE.danger);
        } else {
          const climbP = Math.min(1, (p - hitAt) / 0.30);
          const ease = 1 - Math.pow(1 - climbP, 3);
          eY = rungs[1] + (rungs[2] - rungs[1]) * ease;
          hitGlow = Math.max(0, 1 - (p - hitAt) / 0.35);
        }
      } else {
        const p = (u - 5.0) / 2.2;
        const backP = Math.min(1, p / 0.25);
        eY = rungs[2] + (rungs[1] - rungs[2]) * backP;
        drawPhotonWave(ctx, w * 0.06 + (w * 0.88) * p, rungs[1], PALETTE.patina);
      }

      if (hitGlow > 0) {
        ctx.strokeStyle = `rgba(184, 56, 44, ${(hitGlow * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(midX, rungs[1], 10 + (1 - hitGlow) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      shadedSphere(ctx, midX, eY, 7, ELECTRON, { highlightHex: '#ffffff' });
    }
  });
  return () => mounted.dispose();
}

function drawPhotonWave(ctx, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = -16; i <= 16; i++) {
    const x = cx + i;
    const y = cy + Math.sin(i * 0.55) * 5;
    if (i === -16) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
  shadedSphere(ctx, cx + 17, cy, 3.6, color, { rim: false });
}
