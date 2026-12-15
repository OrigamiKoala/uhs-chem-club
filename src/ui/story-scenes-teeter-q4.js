/**
 * story-scenes-teeter-q4.js — the story painter of Teeter's bench 4 (`q4-properties`), spread into `TEETER_SCENES` (`story-scenes-teeter.js`).
 * A 960-wide plate, a pure function of `t`. Repeats the mathematical animations from the quest:
 *   Beat 1 (0 to 0.30): inverting a reaction inverts the K expression and its value (1 / K)
 *   Beat 2 (0.30 to 0.58): doubling every coefficient squares every term in K (K²)
 *   Beat 3 (0.58 to 1.00): adding two reactions cancels the shared intermediate and multiplies K₁ × K₂
 */

import { C, text, ground, win, ease } from './story-kit.js';

const A_INK = '#c0652b';
const B_INK = '#4c9be8';
const lerp = (a, b, v) => a + (b - a) * v;

function kRewrite(ctx, w, h, t) {
  ground(ctx, w, h);
  if (t <= 0.30) {
    // Beat 1: K expression and value smoothly invert
    const u = ease(win(t, 0.06, 0.24));
    const numY = lerp(h * 0.38, h * 0.62, u);
    const denY = lerp(h * 0.62, h * 0.38, u);
    text(ctx, u < 0.5 ? 'N₂O₄ ⇌ 2 NO₂' : '2 NO₂ ⇌ N₂O₄', w * 0.5, h * 0.14, { size: 32, color: C.dust, weight: 700 });
    text(ctx, u < 0.5 ? 'K  =' : 'K′ =', w * 0.18, h * 0.50, { size: 36, color: C.amber, weight: 700 });
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w * 0.26, h * 0.50); ctx.lineTo(w * 0.44, h * 0.50); ctx.stroke(); ctx.lineWidth = 1;
    text(ctx, '[NO₂]²', w * 0.35, numY, { size: 34, color: B_INK, weight: 700 });
    text(ctx, '[N₂O₄]', w * 0.35, denY, { size: 34, color: A_INK, weight: 700 });

    text(ctx, '=', w * 0.52, h * 0.50, { size: 36, color: C.dust, weight: 700 });
    if (u < 0.5) {
      ctx.globalAlpha = 1 - u * 2;
      text(ctx, '0.15', w * 0.66, h * 0.50, { size: 42, color: C.amber, weight: 700 });
      ctx.globalAlpha = 1;
    } else {
      const a = (u - 0.5) * 2;
      ctx.globalAlpha = a;
      ctx.strokeStyle = C.text; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w * 0.58, h * 0.50); ctx.lineTo(w * 0.70, h * 0.50); ctx.stroke(); ctx.lineWidth = 1;
      text(ctx, '1', w * 0.64, h * 0.40, { size: 34, color: C.text, weight: 700 });
      text(ctx, '0.15', w * 0.64, h * 0.60, { size: 34, color: C.amber, weight: 700 });
      text(ctx, '= 6.7', w * 0.80, h * 0.50, { size: 40, color: C.amber, weight: 700 });
      ctx.globalAlpha = 1;
    }
  } else if (t <= 0.58) {
    // Beat 2: doubling A + B ⇌ C + D squares every term -> K²
    const uEq = ease(win(t, 0.32, 0.42));
    const uSq = ease(win(t, 0.42, 0.52));
    const uEnd = ease(win(t, 0.50, 0.56));
    text(ctx, uEq < 0.5 ? 'A + B ⇌ C + D' : '2A + 2B ⇌ 2C + 2D', w * 0.5, h * 0.16, { size: 34, color: uEq < 0.5 ? C.text : C.amber, weight: 700 });
    text(ctx, uSq < 0.5 ? 'K =' : 'K′ =', w * 0.24, h * 0.50, { size: 38, color: C.amber, weight: 700 });
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w * 0.33, h * 0.50); ctx.lineTo(w * 0.60, h * 0.50); ctx.stroke(); ctx.lineWidth = 1;
    const sup = uSq > 0.4 ? '²' : '';
    text(ctx, `[C]${sup} [D]${sup}`, w * 0.465, h * 0.39, { size: 36, color: B_INK, weight: 700 });
    text(ctx, `[A]${sup} [B]${sup}`, w * 0.465, h * 0.61, { size: 36, color: A_INK, weight: 700 });
    ctx.globalAlpha = uEnd;
    text(ctx, '= K²', w * 0.72, h * 0.50, { size: 44, color: C.amber, weight: 700 });
    ctx.globalAlpha = 1;
  } else {
    // Beat 3: adding two reactions multiplies K1 × K2 and cancels [NO]²
    const uMul = ease(win(t, 0.62, 0.78));
    const uCancel = ease(win(t, 0.78, 0.90));
    text(ctx, 'K₁ × K₂ = K', w * 0.5, h * 0.14, { size: 34, color: C.amber, weight: 700 });
    // Left fraction K1 = [NO]² / ([N₂][O₂])
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w * 0.10, h * 0.50); ctx.lineTo(w * 0.32, h * 0.50); ctx.stroke();
    text(ctx, '[NO]²', w * 0.21, h * 0.39, { size: 30, color: uCancel > 0.5 ? C.dim : C.amber, weight: 700 });
    text(ctx, '[N₂][O₂]', w * 0.21, h * 0.61, { size: 30, color: A_INK, weight: 700 });
    // Multiply sign
    text(ctx, '×', w * 0.37, h * 0.50, { size: 34, color: C.dust, weight: 700 });
    // Right fraction K2 = [NO₂]² / ([NO]²[O₂])
    ctx.beginPath(); ctx.moveTo(w * 0.42, h * 0.50); ctx.lineTo(w * 0.64, h * 0.50); ctx.stroke();
    text(ctx, '[NO₂]²', w * 0.53, h * 0.39, { size: 30, color: B_INK, weight: 700 });
    text(ctx, '[NO]²[O₂]', w * 0.53, h * 0.61, { size: 30, color: uCancel > 0.5 ? C.dim : C.amber, weight: 700 });
    // Strike-through lines when cancelling [NO]²
    if (uCancel > 0.05) {
      ctx.strokeStyle = C.amber; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.42); ctx.lineTo(w * 0.16 + w * 0.10 * uCancel, h * 0.36);
      ctx.moveTo(w * 0.44, h * 0.64); ctx.lineTo(w * 0.44 + w * 0.10 * uCancel, h * 0.58);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    // Result = [NO₂]² / ([N₂][O₂]²)
    ctx.globalAlpha = uMul;
    text(ctx, '=', w * 0.69, h * 0.50, { size: 34, color: C.dust, weight: 700 });
    ctx.strokeStyle = C.text; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w * 0.74, h * 0.50); ctx.lineTo(w * 0.94, h * 0.50); ctx.stroke(); ctx.lineWidth = 1;
    text(ctx, '[NO₂]²', w * 0.84, h * 0.39, { size: 30, color: B_INK, weight: 700 });
    text(ctx, '[N₂][O₂]²', w * 0.84, h * 0.61, { size: 30, color: A_INK, weight: 700 });
    ctx.globalAlpha = 1;
  }
}

export const TEETER_Q4_SCENES = { 'k-rewrite': kRewrite };
