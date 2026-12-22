/**
 * kits/nuke-choice.js — Cinder Halo's answer list (`nchoice`: statements to tap, a hidden dial with a blank start) and the clip a predict
 * stage plays first (`nlead`: a neighbouring case, looping, with nothing to run).
 */

import { printsTitle } from '../layout.js';
import { registerFixture } from './nuke-registry.js';
import { C, frameOf, say, box, clamp, lerp } from './nuke-draw.js';

export function nchoiceFixture(id, label, at, { options, w = 60 } = {}) {
  const h = 7 + options.length * 7.4;
  const taps = options.map((_, i) => ({ x0: 1, x1: w - 1, y0: 5.6 + i * 7.4, y1: 12 + i * 7.4, dial: 'value', value: i + 1 }));
  return {
    id, kind: 'nchoice', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { value: { min: 0, max: options.length, step: 1, value: 0, label: 'Chosen' } },
    props: { options, hidden: ['value'], taps }
  };
}
/** The 1-based number of the statement tapped (0 while none is). */
export const chosenIndex = (state, id) => Math.round(state.fixtures[id]?.dials?.value?.value ?? 0);

function paintChoice(ctx, f, state, b) {
  const F = frameOf(b);
  const pick = chosenIndex(state, f.id);
  say(ctx, f.label, F.x(2), F.y(3), F.size(2.1, 7.5), { color: C.text, weight: 600, maxW: F.len(f.size.w - 4) });
  f.props.options.forEach((o, i) => {
    const on = pick === i + 1;
    ctx.strokeStyle = on ? C.amber : C.steel; ctx.lineWidth = on ? 2 : 1;
    ctx.strokeRect(Math.round(F.x(1.2)) + 0.5, Math.round(F.y(5.8 + i * 7.4)) + 0.5, Math.round(F.len(f.size.w - 2.4)), Math.round(F.len(6)));
    ctx.lineWidth = 1;
    say(ctx, o, F.x(3.2), F.y(8.8 + i * 7.4), F.size(2.1, 7.5), { color: on ? C.amber : C.text, weight: on ? 700 : 500, maxW: F.len(f.size.w - 6) });
  });
}
registerFixture('nchoice', { paint: paintChoice });

/* ------------------------------------------------------------------ lead clips */

const SCENES = {};
export const addNukeLead = (name, paint) => { SCENES[name] = paint; };

export function nleadFixture(id, at, { scene, caption = '', w = 66, h = 30, title: ttl = 'Clip' } = {}) {
  if (!SCENES[scene]) throw new Error(`nlead ${id}: no scene "${scene}"`);
  return { id, kind: 'nlead', label: ttl, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { scene, caption } };
}
function paintLead(ctx, f, state, b) {
  const F = frameOf(b);
  if (printsTitle(f, { own: true })) say(ctx, f.label, F.x(2.2), F.y(3.2), F.size(2.2, 7), { color: C.dust, weight: 600 });
  SCENES[f.props.scene](ctx, f, F, b.clock || 0);
  if (f.props.caption) say(ctx, f.props.caption, F.x(2.2), F.y(f.size.h - 2.6), F.size(1.75, 6), { color: C.text, maxW: F.len(f.size.w - 4) });
}
registerFixture('nlead', { paint: paintLead, live: () => true });

/** A neighbouring case for the cold-drum prediction: the same fizzing tablet in warm water and in ice-cold water (a chemical reaction). */
addNukeLead('fizz', (ctx, f, F, t) => {
  const period = 6; const tt = t > 1e5 ? period * 0.7 : t % period;
  const glasses = [{ x: 5, label: 'Warm water, 40 °C', rate: 14 }, { x: f.size.w / 2 + 2, label: 'Ice-cold water, 2 °C', rate: 1.2 }];
  for (const g of glasses) {
    const gw = f.size.w / 2 - 8; const gy = 6.2; const gh = f.size.h - 14.5;
    box(ctx, F, g.x, gy + 1.5, gw, gh - 1.5, '#1c2429', '#cfd8de');
    // The fizzing tablet, labelled and shrinking as it reacts.
    const left = clamp(1 - (tt * g.rate) / 55, 0.2, 1);
    box(ctx, F, g.x + gw / 2 - 3.6 * left, gy + gh - 2.6, 7.2 * left, 2.2, '#e2dac9');
    // Bubbles of gas rising, many in warm water, almost none in cold.
    const n = Math.floor(tt * g.rate);
    for (let i = Math.max(0, n - 22); i < n; i++) {
      const born = i / g.rate; const age = tt - born; if (age < 0 || age > 1.5) continue;
      const bx = g.x + gw / 2 + Math.sin(i * 2.7) * gw * 0.34; const by = lerp(gy + gh - 3.0, gy + 2.6, age / 1.5);
      ctx.strokeStyle = '#cfe0ea'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(F.x(bx), F.y(by), Math.max(1.8, F.len(0.75)), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.lineWidth = 1;
    say(ctx, g.label, F.x(g.x + gw / 2), F.y(gy + gh + 2.2), F.size(2.1, 8), { align: 'center', color: C.text });
  }
});

/** Day 8 snapshot of 256 iodine-131 nuclei (half decayed), for the two-half-lives prediction stage. */
addNukeLead('half', (ctx, f, F) => {
  const pad = 4;
  const gW = Math.min(f.size.h - 11, f.size.w * 0.44);
  const gx = (f.size.w - gW) / 2; const gy = 3.5;
  box(ctx, F, gx - 0.4, gy - 0.4, gW + 0.8, gW + 0.8, '#100f0c', C.steel);
  const side = 16; const cell = gW / side; const r = Math.max(1.3, F.len(cell * 0.38));
  for (let i = 0; i < 256; i++) {
    const x = gx + (i % side + 0.5) * cell; const y = gy + (Math.floor(i / side) + 0.5) * cell;
    // Deterministic 128 parent / 128 daughter checkerboard-like scatter.
    const gone = ((i * 73 + Math.floor(i / side) * 19) % 256) < 128;
    ctx.fillStyle = gone ? '#7d8aa0' : C.alpha;
    ctx.beginPath(); ctx.arc(F.x(x), F.y(y), r, 0, Math.PI * 2); ctx.fill();
  }
  say(ctx, 'Day 8: 128 of 256 left', F.x(f.size.w / 2), F.y(gy + gW + pad), F.size(1.9, 7), { align: 'center', color: C.text, weight: 600 });
});

/** Paper and aluminum barriers for the shielding prediction stage (shows barriers without giving away penetration). */
addNukeLead('shields', (ctx, f, F) => {
  const cy = f.size.h * 0.48;
  // Source emitter on the left
  ctx.fillStyle = C.amber;
  ctx.beginPath(); ctx.arc(F.x(14), F.y(cy), Math.max(4, F.len(2.4)), 0, Math.PI * 2); ctx.fill();
  say(ctx, 'Source', F.x(14), F.y(cy + 6), F.size(1.8, 6.8), { align: 'center', color: C.dust, weight: 600 });
  // Dashed direction arrow toward barriers
  ctx.strokeStyle = C.dust; ctx.lineWidth = 1.6; ctx.setLineDash?.([4, 4]);
  ctx.beginPath(); ctx.moveTo(F.x(18), F.y(cy)); ctx.lineTo(F.x(38), F.y(cy)); ctx.stroke();
  ctx.setLineDash?.([]); ctx.lineWidth = 1;
  // Paper sheet (thin)
  const py = 7; const ph = f.size.h - 17;
  box(ctx, F, 44, py, 1.4, ph, '#d8cfb8', C.steel);
  say(ctx, 'Paper', F.x(44.7), F.y(py + ph + 3.2), F.size(1.9, 7), { align: 'center', color: C.text, weight: 700 });
  say(ctx, '0.1 mm', F.x(44.7), F.y(py + ph + 6.4), F.size(1.6, 6.2), { align: 'center', color: C.dust });
  // Aluminum sheet (thicker)
  box(ctx, F, 72, py, 4.6, ph, '#9aa3ab', C.steel);
  say(ctx, 'Aluminum', F.x(74.3), F.y(py + ph + 3.2), F.size(1.9, 7), { align: 'center', color: C.text, weight: 700 });
  say(ctx, '5 mm', F.x(74.3), F.y(py + ph + 6.4), F.size(1.6, 6.2), { align: 'center', color: C.dust });
});
