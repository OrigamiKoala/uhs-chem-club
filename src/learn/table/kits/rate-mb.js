/**
 * kits/rate-mb.js — Maxwell-Boltzmann kinetic energy histogram (`mbhist`) with Ea threshold bar
 * for Quicklight (unit11, q4-collide).
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { planMB, mbQuantiles } from '../../engine/ratedata.js';
import { registerFixture, shapesOff } from './rate-registry.js';
import { printsTitle } from '../layout.js';
import { say, frameOf } from './matter-draw.js';

const DIM = PLATE_COLORS.dim;
const DUST = PLATE_COLORS.dust;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;
const BELOW_COL = '#48586b';
const ABOVE_COL = '#d89236';
const SLOW_COL = '#7898b8';
const BOX_COL = '#121720';
const N_PARTS = 60;
const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function mbhistFixture(id, at, {
  title = 'Particle energy spread',
  Ts = [300, 330, 360],
  Ea = 12,
  eMax = 24,
  showParticles = true,
  showGhost = false,
  w = 84,
  h = 44
} = {}) {
  return {
    id,
    kind: 'mbhist',
    label: title,
    at: { ...at },
    size: { w, h },
    noRun: true,
    // Temperature is a quantity to slide through and watch: the bars and the particles change at every step, not only at the ends.
    dials: {
      T: {
        min: Ts[0],
        max: Ts[Ts.length - 1],
        step: 5,
        value: Ts[0],
        label: 'Temperature _ K'
      }
    },
    props: { title, Ts, Ea, eMax, showParticles, showGhost, top: 8.2 }
  };
}

function paintMB(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const T0 = p.Ts[0]; const T1 = p.Ts[p.Ts.length - 1];
  const T = Math.max(T0, Math.min(T1, Math.round(f.dials.T?.value ?? T0)));
  const warmer = T > T0;
  const mb = planMB({ T, Ea: p.Ea, eMax: p.eMax, nBins: 36 });

  if (printsTitle(f, { own: true })) say(ctx, p.title, F.x(2), F.y(2.6), F.size(2.1, 5.6), { color: TEXT, weight: 700, maxW: F.len(f.size.w * 0.5) });
  say(ctx, `Past $E_a$: ${mb.percentAbove.toFixed(2)}%`, F.x(f.size.w - 2), F.y(2.6), F.size(2.3, 6.0), { align: 'right', color: AMBER, weight: 700 });

  // Below the dial, with room for the particle box's glass to stand up at 3D On without reaching the dial's words.
  const gy = 18.4;
  const gh = f.size.h - gy - 5.2;

  // A box of 60 particles from the same spread: each keeps its place in the line-up, so warming speeds every one of them up, and the
  // ones at or past Ea (amber) are the fastest few. Each moves at a speed set by its own energy (speed ∝ √E) and bounces off the walls.
  let gx = 6;
  if (p.showParticles) {
    const W = b.bodies ? shapesOff(ctx) : ctx;
    const px0 = 2.5;
    const pw = 16;
    W.fillStyle = BOX_COL;
    W.fillRect(F.x(px0), F.y(gy), F.len(pw), F.len(gh));
    ctx.strokeStyle = DUST;
    ctx.strokeRect(F.x(px0), F.y(gy), F.len(pw), F.len(gh));
    const es = mbQuantiles({ T, n: N_PARTS, eMax: p.eMax });
    const r = 0.5;
    const iw = pw - 2 * r - 0.4; const ih = gh - 2 * r - 0.4;
    const tri = (v, L) => { const m = ((v % (2 * L)) + 2 * L) % (2 * L); return m <= L ? m : 2 * L - m; };
    if (!b.bodies) es.forEach((e, i) => {
      const ang = hash(i * 7 + 1) * Math.PI * 2;
      const v = 3.2 * Math.sqrt(e);
      const x = tri(hash(i * 7 + 2) * iw * 2 + Math.cos(ang) * v * b.clock, iw);
      const y = tri(hash(i * 7 + 3) * ih * 2 + Math.sin(ang) * v * b.clock, ih);
      W.fillStyle = e >= p.Ea ? ABOVE_COL : SLOW_COL;
      W.beginPath();
      W.arc(F.x(px0 + 0.2 + r + x), F.y(gy + 0.2 + r + y), Math.max(1.8, F.len(r)), 0, Math.PI * 2);
      W.fill();
    });
    gx = px0 + pw + 4.5;
  }

  const gw = f.size.w - gx - 3;

  // Graph backdrop
  ctx.fillStyle = '#141922';
  ctx.fillRect(F.x(gx), F.y(gy), F.len(gw), F.len(gh));

  const baseMb = planMB({ T: p.Ts[0], Ea: p.Ea, eMax: p.eMax, nBins: 36 });
  const maxD = Math.max(...baseMb.bins.map(bin => bin.density), ...mb.bins.map(bin => bin.density), 0.1);
  const bw = gw / mb.bins.length;

  // Optional 300 K ghost bars when comparing two temperatures
  if (p.showGhost && warmer) {
    ctx.fillStyle = 'rgba(130, 155, 185, 0.22)';
    baseMb.bins.forEach((bin, i) => {
      const bh = (bin.density / maxD) * gh * 0.88;
      ctx.fillRect(F.x(gx + i * bw), F.y(gy + gh - bh), Math.max(1, F.len(bw - 0.3)), F.len(bh));
    });
    say(ctx, `Past $E_a$ at ${p.Ts[0]} K: ${baseMb.percentAbove.toFixed(2)}%`, F.x(gx + gw - 1), F.y(gy + 5.6), F.size(1.85, 4.8), { align: 'right', color: TEXT });
  }

  mb.bins.forEach((bin, i) => {
    const bh = (bin.density / maxD) * gh * 0.88;
    const x = gx + i * bw;
    const y = gy + gh - bh;
    ctx.fillStyle = bin.above ? ABOVE_COL : BELOW_COL;
    ctx.fillRect(F.x(x), F.y(y), Math.max(1, F.len(bw - 0.3)), F.len(bh));
  });

  // Ea threshold line — label clearly inside right top of plot, well below Temperature dial
  const eaX = gx + (p.Ea / p.eMax) * gw;
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(2, F.len(0.35));
  ctx.beginPath();
  ctx.moveTo(F.x(eaX), F.y(gy));
  ctx.lineTo(F.x(eaX), F.y(gy + gh));
  ctx.stroke();
  ctx.lineWidth = 1;
  say(ctx, `$E_a = ${p.Ea}$ $\\frac{\\text{kJ}}{\\text{mol}}$`, F.x(eaX + 1.2), F.y(gy + 2.6), F.size(1.85, 4.8), { color: AMBER, weight: 700 });

  ctx.strokeStyle = '#8a96a6';
  ctx.beginPath();
  ctx.moveTo(F.x(gx), F.y(gy));
  ctx.lineTo(F.x(gx), F.y(gy + gh));
  ctx.lineTo(F.x(gx + gw), F.y(gy + gh));
  ctx.stroke();

  say(ctx, '0', F.x(gx), F.y(gy + gh + 2.8), F.size(1.6, 4.4), { color: DIM });
  say(ctx, 'Kinetic energy, $\\frac{\\text{kJ}}{\\text{mol}}$', F.x(gx + gw / 2), F.y(gy + gh + 2.8), F.size(1.75, 4.6), { align: 'center', color: TEXT });
  say(ctx, `${p.eMax}`, F.x(gx + gw), F.y(gy + gh + 2.8), F.size(1.6, 4.4), { align: 'right', color: DIM });
}

registerFixture('mbhist', { paint: paintMB, live: f => Boolean(f.props.showParticles) });
export { BOX_COL as MB_BOX_COL };
