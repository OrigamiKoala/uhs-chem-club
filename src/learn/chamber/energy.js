/**
 * chamber/energy.js — One starting mixture, two products, and the temperature that decides which is there. Pure.
 *
 * ENERGY  { hold: hours, range: [low, high] in degrees C, at: opening temperature, paths: [{ id, label, barrier, depth }, { ... }] }
 *   barrier  height of the hill from the start to this product, kJ/mol (a free energy, held the same at every temperature)
 *   depth    how far this product lies below the start, kJ/mol
 *
 * Put `energy: {...}` on a stage of any kind, or on a lead card, to stand the graph beside the molecule (`energy-panel.js`). A stage of kind
 * `energy` is answered with the temperature itself: `answer: { most: id, temp }` takes any temperature that leaves at least `atLeast` (0.8)
 * of the mixture as that product. `temp` is one that does. Nothing is scripted: the mixture is worked out from the graph the student sees.
 */
import { addKind } from './grade.js';

const R = 0.0083145; const KB_H = 2.083662e10;
/** How often a molecule gets over a hill, per second (Eyring). */
export const rate = (hill, celsius) => { const T = celsius + 273.15; return KB_H * T * Math.exp(-hill / (R * T)); };

/** The mixture through the time it is held: `steps + 1` moments, each { start, parts: { id: share } }. */
export function history(E, celsius, steps = 240) {
  const on = E.paths.map(p => rate(p.barrier, celsius)); const off = E.paths.map(p => rate(p.barrier + p.depth, celsius)); const dt = E.hold * 3600 / steps;
  let s = 1; let x = E.paths.map(() => 0); const now = () => ({ start: s, parts: Object.fromEntries(E.paths.map((p, k) => [p.id, x[k]])) }); const out = [now()];
  // Each product after a step is (x + on dt s) / (1 + off dt); the shares add to one, which fixes s. Never overshoots, however fast.
  for (let i = 0; i < steps; i++) { const a = x.map((v, k) => v / (1 + off[k] * dt)); const b = on.map((v, k) => v * dt / (1 + off[k] * dt)); s = (1 - a.reduce((m, v) => m + v, 0)) / (1 + b.reduce((m, v) => m + v, 0)); x = a.map((v, k) => v + b[k] * s); out.push(now()); }
  return out;
}
export const mixAt = (E, celsius) => { const h = history(E, celsius); return h[h.length - 1]; };

const nameIn = (E, id) => (E.paths.find(p => p.id === id)?.label || id).toLowerCase();
addKind('energy', {
  ask: 'Set a temperature first.',
  blank: p => !Number.isFinite(p?.temp),
  solution: stage => ({ temp: stage.answer.temp }),
  grade(stage, scene, payload) {
    const { most, atLeast = 0.8 } = stage.answer; const m = mixAt(stage.energy, payload.temp); if (m.parts[most] >= atLeast) return { ok: true };
    if (m.start > 0.4) return { ok: false, msg: 'Much of the starting mixture is still there. At this temperature few molecules get over either hill in the time given.' };
    const other = stage.energy.paths.find(p => p.id !== most); if (m.parts[other.id] > m.parts[most]) return { ok: false, msg: `Most of this mixture is ${nameIn(stage.energy, other.id)}. Compare which hills the molecules cross at this temperature, and in which directions.` };
    return { ok: false, msg: 'This is close, but the mixture still holds too much of something else.' };
  }
});
