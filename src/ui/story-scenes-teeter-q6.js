/**
 * story-scenes-teeter-q6.js — the story painter of Teeter's bench 6 (`q6-lean`), spread into `TEETER_SCENES` (`story-scenes-teeter.js`).
 * Purely visual, text-free animations showing how disturbances to equilibrium cause nature to compensate:
 *   Beat 1 (0..0.25): Add orange reactant -> beam tips left -> forward arrow surges -> orange converts to blue -> balance returns
 *   Beat 2 (0.25..0.48): Piston compresses cylinder -> crowded orange particles pair up into fewer blue molecules
 *   Beat 3 (0.48..0.68): Grey inert particles enter fixed cylinder -> forward/reverse arrows stay equal -> no shift
 *   Beat 4 (0.68..1.00): Drain valve removes blue product -> orange particles keep converting to blue to replace it
 */

import { C, ground, win, ease } from './story-kit.js';

const A_INK = '#c0652b';
const B_INK = '#4c9be8';
const GREY = '#7a756c';

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function arrow(ctx, x0, y, x1, color, lw) {
  const dir = x1 >= x0 ? 1 : -1;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1 - dir * 14, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 - dir * 18, y - 9); ctx.lineTo(x1 - dir * 18, y + 9); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1;
}

function leanPush(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t <= 0.25) {
    // Beat 1: Add reactant -> balance tips -> shifts forward -> levels back out
    const uAdd = ease(win(t, 0.02, 0.11));
    const uShift = ease(win(t, 0.11, 0.23));
    const tilt = -0.16 * uAdd * (1 - uShift);
    ctx.fillStyle = C.steel;
    ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.64); ctx.lineTo(w * 0.46, h * 0.84); ctx.lineTo(w * 0.54, h * 0.84); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(w * 0.5, h * 0.64);
    ctx.rotate(tilt);
    ctx.fillStyle = '#5c5548'; ctx.fillRect(-w * 0.34, -7, w * 0.68, 14);
    const drawPan = (cx, n, ink) => {
      ctx.strokeStyle = C.dust; ctx.lineWidth = 2; ctx.strokeRect(cx - 110, -130, 220, 120); ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) dot(ctx, cx - 80 + (i % 5) * 40, -28 - Math.floor(i / 5) * 34, 13, ink);
    };
    drawPan(-w * 0.22, 6 + Math.round(6 * uAdd) - Math.round(3 * uShift), A_INK);
    drawPan(w * 0.22, 6 + Math.round(3 * uShift), B_INK);
    ctx.restore();
    arrow(ctx, w * 0.42, h * 0.24, w * 0.58, A_INK, 4 + 10 * uAdd * (1 - uShift));
    arrow(ctx, w * 0.58, h * 0.34, w * 0.42, B_INK, 4);
  } else if (t <= 0.48) {
    // Beat 2: Piston compresses cylinder -> 4 reactants combine into 2 products
    const uComp = ease(win(t, 0.26, 0.35));
    const uReact = ease(win(t, 0.35, 0.46));
    const cx = w * 0.24; const cw = w * 0.52; const cy = h * 0.14; const ch = h * 0.72;
    const pistY = cy + uComp * ch * 0.44;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, ch); ctx.lineWidth = 1;
    // Piston head
    ctx.fillStyle = C.amber; ctx.fillRect(cx + 2, pistY - 12, cw - 4, 14);
    ctx.fillStyle = C.steel; ctx.fillRect(cx + cw / 2 - 10, cy - 30, 20, pistY - cy + 18);
    // Particles below piston: orange pairs shrink into fewer blue molecules
    const nOrange = 16 - Math.round(8 * uReact);
    const nBlue = 4 + Math.round(4 * uReact);
    const availH = cy + ch - pistY - 26;
    for (let i = 0; i < nOrange; i++) {
      const px = cx + 36 + ((i * 73) % (cw - 72));
      const py = pistY + 20 + (((i * 47) % 100) / 100) * Math.max(20, availH);
      dot(ctx, px, py, 10, A_INK);
    }
    for (let i = 0; i < nBlue; i++) {
      const px = cx + 46 + (((i + 5) * 97) % (cw - 92));
      const py = pistY + 20 + ((((i + 3) * 61) % 100) / 100) * Math.max(20, availH);
      dot(ctx, px, py, 14, B_INK);
    }
  } else if (t <= 0.68) {
    // Beat 3: Grey inert gas enters fixed cylinder -> arrows stay equal, no shift
    const uInert = ease(win(t, 0.50, 0.64));
    const cx = w * 0.24; const cw = w * 0.52; const cy = h * 0.14; const ch = h * 0.66;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, ch); ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) dot(ctx, cx + 44 + ((i * 67) % (cw - 88)), cy + 36 + ((i * 53) % (ch - 72)), 11, A_INK);
    for (let i = 0; i < 8; i++) dot(ctx, cx + 54 + (((i + 4) * 79) % (cw - 108)), cy + 44 + (((i + 2) * 61) % (ch - 88)), 12, B_INK);
    const nGrey = Math.round(12 * uInert);
    for (let i = 0; i < nGrey; i++) dot(ctx, cx + 36 + (((i + 7) * 89) % (cw - 72)), cy + 30 + (((i + 5) * 43) % (ch - 60)), 9, GREY);
    arrow(ctx, w * 0.40, h * 0.87, w * 0.60, A_INK, 5);
    arrow(ctx, w * 0.60, h * 0.93, w * 0.40, B_INK, 5);
  } else {
    // Beat 4: Drain pipe pulls blue product out on right -> orange keeps turning blue
    const uDrain = ease(win(t, 0.70, 0.96));
    const cx = w * 0.16; const cw = w * 0.52; const cy = h * 0.18; const ch = h * 0.62;
    ctx.fillStyle = '#100f0c'; ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, ch); ctx.lineWidth = 1;
    // Drain pipe on right
    ctx.fillStyle = '#2e2a25'; ctx.fillRect(cx + cw, cy + ch * 0.42, w * 0.22, 34);
    ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.strokeRect(cx + cw, cy + ch * 0.42, w * 0.22, 34); ctx.lineWidth = 1;
    // Particles inside tank shifting orange -> blue
    const shifted = Math.round(6 * uDrain);
    for (let i = 0; i < 12; i++) {
      const isBlue = i < 4 + shifted;
      dot(ctx, cx + 44 + (i % 4) * 110, cy + 56 + Math.floor(i / 4) * 90, 14, isBlue ? B_INK : A_INK);
    }
    // Blue particles flowing out through drain pipe
    for (let k = 0; k < 4; k++) {
      const px = cx + cw + 20 + ((uDrain * 300 + k * 55) % (w * 0.20));
      dot(ctx, px, cy + ch * 0.42 + 17, 10, B_INK);
    }
    arrow(ctx, w * 0.34, h * 0.88, w * 0.52, A_INK, 10);
  }
}

export const TEETER_Q6_SCENES = { 'lean-push': leanPush };
