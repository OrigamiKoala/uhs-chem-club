/**
 * kits/matter-bubble.js — a cut-away of water being heated, with one vapour bubble forming inside it (Mirrowen, `q3-boil` 6).
 *
 * Two dials: the air pressure outside (sea level, 101 kPa, or a mountain, 65 kPa) and the water's temperature. Inside the water a small
 * pocket of vapour opens: water molecules leave the liquid into it and fly about, pushing its wall out as hard as the water's vapour
 * pressure at that temperature (`vaporPressure`). Air molecules above the surface strike it, and the water passes that push on to the
 * bubble's wall. When the push out at least matches the push in, the bubble grows and rises to the surface; when it falls short, the
 * pocket is crushed shut and opens again. Two bars, read from the same planner, compare the pushes.
 *
 * Nothing names the reason: the student watches which settings let a bubble live. The water molecules are the same at every setting.
 *
 * The positions are pure functions of the clock (`bubbleAt`), drawn flat here and stood up as solids by `engine/bubble-3d.js`.
 */

import { registerFixture } from './matter-registry.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { say, frameOf, topOf } from './matter-draw.js';
import { gasAt, slideAt, h01 } from './matter-motion.js';
import { vaporPressure } from '../../engine/matterdata.js';
import { addTourText } from '../tour.js';
import { dressBubble } from '../../engine/bubble-3d.js';
import { fixtureLayout } from '../layout.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const AMBER = PLATE_COLORS.amber;
const STEEL = PLATE_COLORS.steel;
export const WATER_INK = '#c9c2b4';
export const AIR_INK = '#b07a52';

export const BUBBLE_AIRS = Object.freeze([101.3, 65]);
export const BUBBLE_TS = Object.freeze([70, 80, 88, 95, 100]);
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

export function bubbleRead(f) {
  const P = BUBBLE_AIRS[Math.round(f.dials.air?.value ?? 1) - 1] ?? BUBBLE_AIRS[0];
  const T = BUBBLE_TS[Math.round(f.dials.temp?.value ?? 1) - 1] ?? BUBBLE_TS[0];
  const vp = vaporPressure('H2O', T);
  // Within 2 % the two pushes are drawn as matched (the dial's 88 °C is water's boiling point at 65 kPa to the nearest degree).
  return { P, T, vp, lives: vp >= P * 0.98 };
}

/** The cut-away, in units from the fixture's top-left: the air above, the water below, and the bubble's centre and largest radius. */
export function bubbleLayout(f, top) {
  const x0 = 3; const x1 = Math.round(f.size.w * 0.55); const y0 = top + 1; const y1 = f.size.h - 4;
  const surf = y0 + (y1 - y0) * 0.3;
  return { x0, x1, y0, y1, surf, cx: (x0 + x1) / 2, cy: y1 - (y1 - surf) * 0.35, rMax: Math.min(x1 - x0, y1 - surf) * 0.24 };
}

const PERIOD = 4;
/**
 * The bubble at clock `t`: its radius and how far it has risen (0 at its start, 1 at the surface), from the read. A bubble that lives
 * grows, rises and breaks at the surface; one that does not opens a little and is crushed shut.
 */
export function bubbleAt(r, t) {
  const u = ((t % PERIOD) + PERIOD) % PERIOD / PERIOD;
  if (r.lives) {
    const grow = ease(u / 0.35);
    const rise = ease((u - 0.3) / 0.55);
    const pop = u > 0.88 ? 1 - ease((u - 0.88) / 0.1) : 1;
    return { k: grow * pop * (0.75 + 0.25 * rise), rise };
  }
  const q = Math.min(0.95, r.vp / r.P);
  return { k: q * 0.45 * (u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.22)), rise: 0 };
}

export const BUBBLE_WATER = 34;
export const BUBBLE_VAPOUR = 6;
/** How many air molecules stand above the surface: as many as the air pressure, 12 at sea level. */
export const airCount = P => Math.round(12 * P / 101.3);

/** Every molecule's place at `t`, in fixture units: water (skipping those the bubble has pushed aside), vapour in the bubble, air above. */
export function bubbleScene(f, top, t) {
  const L = bubbleLayout(f, top);
  const r = bubbleRead(f);
  const b = bubbleAt(r, t);
  const rad = b.k * L.rMax;
  const by = L.cy - b.rise * (L.cy - L.surf);
  const water = [];
  const cols = 8; const rows = Math.ceil(BUBBLE_WATER / cols);
  const pw = (L.x1 - L.x0) / cols; const ph = (L.y1 - L.surf) / rows;
  for (let i = 0; i < BUBBLE_WATER; i++) {
    const [dx, dy] = slideAt(i, t, Math.min(pw, ph) * 0.35, 1.2);
    let x = L.x0 + (i % cols + 0.5) * pw + dx;
    let y = L.surf + (Math.floor(i / cols) + 0.5) * ph + dy;
    // The bubble pushes the liquid aside: a molecule inside its wall is moved out to it.
    const ex = x - L.cx; const ey = y - by; const d = Math.hypot(ex, ey);
    if (rad > 0.3 && d < rad + 0.8) { const s = (rad + 0.8) / Math.max(0.01, d); x = L.cx + ex * s; y = by + ey * s; }
    water.push([Math.max(L.x0 + 0.6, Math.min(L.x1 - 0.6, x)), Math.max(L.surf + 0.5, Math.min(L.y1 - 0.6, y))]);
  }
  const vapour = rad > 0.6 ? Array.from({ length: BUBBLE_VAPOUR }, (_, i) => {
    const [u, v] = gasAt(i + 40, t, 2.2);
    const a = u * Math.PI * 2; const m = Math.sqrt(v) * (rad - 0.5);
    return [L.cx + Math.cos(a + t * 0.6) * m, by + Math.sin(a + t * 0.6) * m];
  }) : [];
  const air = Array.from({ length: airCount(r.P) }, (_, i) => {
    const [u, v] = gasAt(i + 80, t, 1.6);
    return [L.x0 + 0.8 + u * (L.x1 - L.x0 - 1.6), L.y0 + 0.8 + v * (L.surf - L.y0 - 1.6)];
  });
  return { L, r, rad, by, water, vapour, air };
}

const dot = (ctx, F, x, y, rr, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.2, F.len(rr)), 0, Math.PI * 2); ctx.fill(); };

function paintBubble(ctx, f, state, b) {
  const F = frameOf(b);
  const top = topOf(f, b.lay) + 1;
  const t = b.clock > 0 ? b.clock : 0;
  const S = bubbleScene(f, top, t);
  const { L, r } = S;
  if (!b.bodies) {
    ctx.fillStyle = '#100f0c';
    ctx.fillRect(F.x(L.x0), F.y(L.y0), F.len(L.x1 - L.x0), F.len(L.y1 - L.y0));
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(F.x(L.x0), F.y(L.surf), F.len(L.x1 - L.x0), F.len(L.y1 - L.surf));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(F.x(L.x0)) + 0.5, Math.round(F.y(L.y0)) + 0.5, Math.round(F.len(L.x1 - L.x0)), Math.round(F.len(L.y1 - L.y0)));
    for (const [x, y] of S.water) dot(ctx, F, x, y, 0.55, WATER_INK);
    if (S.rad > 0.3) {
      ctx.fillStyle = '#0c0b09'; ctx.beginPath(); ctx.arc(F.x(L.cx), F.y(S.by), F.len(S.rad), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = DUST; ctx.beginPath(); ctx.arc(F.x(L.cx), F.y(S.by), F.len(S.rad), 0, Math.PI * 2); ctx.stroke();
    }
    for (const [x, y] of S.vapour) dot(ctx, F, x, y, 0.5, WATER_INK);
    for (const [x, y] of S.air) dot(ctx, F, x, y, 0.55, AIR_INK);
  }
  ctx.strokeStyle = DUST; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(F.x(L.x0), F.y(L.surf)); ctx.lineTo(F.x(L.x1), F.y(L.surf)); ctx.stroke();
  say(ctx, 'AIR', F.x(L.x1 - 1), F.y(L.y0 + 1.8), F.size(1.45, 5.2), { color: AIR_INK, align: 'right' });
  say(ctx, 'WATER', F.x(L.x1 - 1), F.y(L.y1 - 1.6), F.size(1.45, 5.2), { color: DIM, align: 'right' });

  // The two pushes on the bubble's wall, as bars on one scale (101 kPa fills the track).
  const wx = L.x1 + 4; const ww = f.size.w - wx - 3;
  say(ctx, `WATER AT ${r.T} °C`, F.x(wx), F.y(top + 1.6), F.size(1.9, 6), { color: AMBER, weight: 700, maxW: F.len(ww) });
  const bar = (y, label, kPa, color) => {
    say(ctx, label, F.x(wx), F.y(y), F.size(1.45, 5.2), { color: DUST, maxW: F.len(ww - 9) });
    say(ctx, `${Math.round(kPa)} kPa`, F.x(wx + ww), F.y(y), F.size(1.45, 5.2), { color: DUST, align: 'right' });
    ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(wx)) + 0.5, Math.round(F.y(y + 1.8)) + 0.5, Math.round(F.len(ww)), Math.round(F.len(2.4)));
    ctx.fillStyle = color; ctx.fillRect(F.x(wx), F.y(y + 1.8), F.len(ww * Math.min(1, kPa / 101.3)), F.len(2.4));
  };
  bar(top + 6, 'PUSH OUT: VAPOUR', r.vp, WATER_INK);
  bar(top + 13, 'PUSH IN: AIR, VIA WATER', r.P, AIR_INK);
  say(ctx, 'Both pushes act on the bubble wall.', F.x(wx), F.y(top + 20), F.size(1.35, 5), { color: DIM, maxW: F.len(ww) });
  say(ctx, r.lives ? 'THE BUBBLE GROWS AND RISES' : 'THE BUBBLE IS CRUSHED SHUT', F.x(wx), F.y(f.size.h - 4.2), F.size(1.5, 5.4), { color: DUST, weight: 700, maxW: F.len(ww) });
}

/** The cut-away and its two dials. */
export function bubbleFixture(id, at, { w = 64, h = 46, title = 'Inside the heated water' } = {}) {
  return {
    id, kind: 'bubble', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: {
      air: { min: 1, max: BUBBLE_AIRS.length, step: 1, value: 1, label: 'Outside air', labels: ['101 kPa (sea level)', '65 kPa (mountain)'] },
      // (tick words are switched off below: the titles carry the settings)
      temp: { min: 1, max: BUBBLE_TS.length, step: 1, value: 1, label: 'Water', labels: BUBBLE_TS.map(T => `${T} °C`) }
    },
    props: { noTickLabels: true }
  };
}

registerFixture('bubble', { paint: paintBubble, dress3d: (f, state, c) => dressBubble(f, state, c) });

addTourText({ 'matter:bubble': { title: 'Heated water, cut away', dials: false, text: 'Set the air and water dials. Watch whether the vapour bubble lives.' } }, {});
void h01;
/** The cut-away's top edge, in fixture units, as the flat painter places it (for the solids). */
export const bubbleTop = f => { const lay = fixtureLayout(f); return topOf(f, lay) + 1; };
