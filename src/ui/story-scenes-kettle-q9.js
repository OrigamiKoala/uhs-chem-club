/**
 * story-scenes-kettle-q9.js — the story painters of Kettle's q9 bench, spread into `KETTLE_SCENES` (`story-scenes-kettle.js`).
 * Follow `story-scenes-kettle.js`: 960 x 540 plate, a pure function of `t`, every number counted from what is drawn.
 *
 * `hsab-vat`: The separation of hard and soft metals in the foundry refining vat.
 * Hard calcium locks to hard fluoride into an ionic lattice; soft silver overlaps with soft sulfide into insoluble Ag2S.
 */

import { C, disc, line, legacyText as text, ground, win, ease, lerp } from './story-kit.js';

const INK = {
  Ca: '#c8c0a0',
  Ag: '#aeb4ba',
  F: '#8fc0b0',
  S: '#d6c24a'
};

function hsabVat(ctx, w, h, t) {
  ground(ctx, w, h);
  const u = h * 0.07;

  // Vat frame
  ctx.strokeStyle = C.steel;
  ctx.lineWidth = 2;
  const vx = w * 0.12, vy = h * 0.18, vw = w * 0.76, vh = h * 0.68;
  ctx.strokeRect(vx, vy, vw, vh);

  // Divider down center
  line(ctx, w * 0.5, vy, w * 0.5, vy + vh, C.dim, 1.5);

  // Panel headers (using options object so font size and color are respected)
  const hdrSize = Math.max(13, Math.round(h * 0.036));
  text(ctx, 'HARD PAIR: CaF₂ (IONIC)', vx + vw * 0.25, vy - u * 0.55, { size: hdrSize, color: C.dust, align: 'center', weight: 700 });
  text(ctx, 'SOFT PAIR: Ag₂S (COVALENT)', vx + vw * 0.75, vy - u * 0.55, { size: hdrSize, color: C.dust, align: 'center', weight: 700 });

  // Hard side (left): Ca2+ and F- compact hard spheres that lock into separate touching ionic triplets
  const mHard = ease(win(t, 0.08, 0.45));
  const rCa = u * 0.64;
  const rF = u * 0.50;
  const gapHard = rCa + rF + 3; // touching cleanly with zero label overlap

  const ca1x = vx + vw * 0.25, ca1y = vy + vh * 0.34;
  const ca2x = vx + vw * 0.25, ca2y = vy + vh * 0.64;

  const caPoints = [
    { x0: vx + vw * 0.15, y0: vy + vh * 0.22, x1: ca1x, y1: ca1y },
    { x0: vx + vw * 0.34, y0: vy + vh * 0.28, x1: ca2x, y1: ca2y }
  ];
  const fPoints = [
    { x0: vx + vw * 0.14, y0: vy + vh * 0.56, x1: ca1x - gapHard, y1: ca1y },
    { x0: vx + vw * 0.36, y0: vy + vh * 0.60, x1: ca1x + gapHard, y1: ca1y },
    { x0: vx + vw * 0.16, y0: vy + vh * 0.78, x1: ca2x - gapHard, y1: ca2y },
    { x0: vx + vw * 0.38, y0: vy + vh * 0.80, x1: ca2x + gapHard, y1: ca2y }
  ];

  const caFont = Math.max(11, Math.round(rCa * 0.56));
  const fFont = Math.max(11, Math.round(rF * 0.68));

  for (const p of caPoints) {
    const x = lerp(p.x0, p.x1, mHard);
    const y = lerp(p.y0, p.y1, mHard);
    disc(ctx, x, y, rCa, INK.Ca, '#2a2620');
    text(ctx, 'Ca²⁺', x, y + 1, { size: caFont, color: '#14120e', align: 'center', weight: 700 });
  }

  for (const p of fPoints) {
    const x = lerp(p.x0, p.x1, mHard);
    const y = lerp(p.y0, p.y1, mHard);
    disc(ctx, x, y, rF, INK.F, '#2a2620');
    text(ctx, 'F⁻', x, y + 1, { size: fFont, color: '#14120e', align: 'center', weight: 700 });
  }

  // Soft side (right): Ag+ and S2- with diffuse outer clouds that stretch & overlap + solid labeled cores
  const mSoft = ease(win(t, 0.48, 0.88));
  const rCoreS = u * 0.54;
  const rCoreAg = u * 0.52;
  const softCenterX = vx + vw * 0.75;
  const softCenterY = vy + vh * 0.48;
  const agOffset = u * 1.45; // cores stay distinct while outer soft clouds visibly overlap in the middle

  const agPoints = [
    { x0: vx + vw * 0.60, y0: vy + vh * 0.24, x1: softCenterX - agOffset, y1: softCenterY, dir: 1 },
    { x0: vx + vw * 0.88, y0: vy + vh * 0.28, x1: softCenterX + agOffset, y1: softCenterY, dir: -1 }
  ];
  const sPoint = { x0: softCenterX, y0: vy + vh * 0.74, x1: softCenterX, y1: softCenterY };

  const sx = lerp(sPoint.x0, sPoint.x1, mSoft);
  const sy = lerp(sPoint.y0, sPoint.y1, mSoft);

  // Outer translucent electron clouds first, so overlap is clearly visible behind cores
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(sx, sy, u * (0.95 + mSoft * 0.35), u * (0.88 - mSoft * 0.12), 0, 0, Math.PI * 2);
  ctx.fillStyle = INK.S;
  ctx.globalAlpha = 0.32;
  ctx.fill();
  ctx.restore();

  for (const p of agPoints) {
    const x = lerp(p.x0, p.x1, mSoft);
    const y = lerp(p.y0, p.y1, mSoft);
    const shift = p.dir * mSoft * u * 0.28;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + shift, y, u * (0.85 + mSoft * 0.32), u * (0.78 - mSoft * 0.10), 0, 0, Math.PI * 2);
    ctx.fillStyle = INK.Ag;
    ctx.globalAlpha = 0.32;
    ctx.fill();
    ctx.restore();
  }

  // Solid cores with crisp centered labels that fit cleanly inside each atom
  const coreFont = Math.max(11, Math.round(rCoreAg * 0.62));
  disc(ctx, sx, sy, rCoreS, INK.S, '#2a2620');
  text(ctx, 'S²⁻', sx, sy + 1, { size: coreFont, color: '#14120e', align: 'center', weight: 700 });

  for (const p of agPoints) {
    const x = lerp(p.x0, p.x1, mSoft);
    const y = lerp(p.y0, p.y1, mSoft);
    disc(ctx, x, y, rCoreAg, INK.Ag, '#2a2620');
    text(ctx, 'Ag⁺', x, y + 1, { size: coreFont, color: '#14120e', align: 'center', weight: 700 });
  }

  // Caption at bottom
  if (t > 0.85) {
    text(ctx, 'Like pairs with like: hard locks hard, soft overlaps soft.', w * 0.5, vy + vh - u * 0.55, {
      size: Math.max(12, Math.round(h * 0.032)),
      color: C.amber,
      align: 'center',
      weight: 700
    });
  }
}

export const Q9_SCENES = {
  'hsab-vat': hsabVat
};
