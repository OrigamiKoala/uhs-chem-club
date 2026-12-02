/**
 * kits/pot-reactor.js — Kettle's reaction pot, its jars and its balance (bench `q6-stoich`, and the pot every later bench reuses).
 *
 * THE JAR (piece `jar`): a labelled jar of one species. A reagent jar prints what it holds and how much (the amount fed is the
 * experiment's setting, so it is printed). A CATCH jar starts empty; the pot's key fills it, and a filled jar prints only its name:
 * how much it holds is read by the BALANCE, never printed, so a product's mass is something you measure.
 *
 * THE REACTOR (fixture `reactor`): seats for up to two reagent jars (or a dial that pours a set amount of one reagent), reagents it
 * supplies in plenty (printed on the pot), a seat for the catch jar, a key, and a window of particles (one disc per `unitMol` moles)
 * showing what is in the pot before the key and what is in it after. The pot's chemistry is `reactdata.js` `reactPlan` and nothing
 * else: the smallest ratio of moles fed to coefficient sets how far the reaction goes. A furnace may lose some product
 * (`yieldFrac`), and a gas product may be shown filling a syringe (`gas`).
 *
 * THE BALANCE (fixture `weigh`): a pan (a seat) and a reading in grams. The jar's own weight is left out.
 *
 * A THIN WRAPPER over `engine/reactdata.js`; it authors nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { frameOf, topOf, say, slab } from './pot-draw.js';
import { reactorRead, weighRead, nameOfSpecies, inkOfSpecies } from './pot-read.js';
import { pretty, molarMass } from '../../engine/reactdata.js';
import { contentTop } from './heat-draw.js';
import { vesselDress } from './vessel-dress.js';
import { roomPhase } from '../../engine/molecules3d.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;

/* ------------------------------------------------------------------
   THE JAR
   ------------------------------------------------------------------ */

export const JAR_RECT = Object.freeze({ hw: 8.5, hh: 6.6 });

/**
 * A jar. `species` is a formula (`H2`, `Fe2O3`); give its `grams` or its `mol` (`pure`: the share of the grams that is that species, for a sample that is not pure); `shown` is the amount line printed on it (a reagent's
 * setting). A catch jar is `jar(id, '', at, { catchFor: 'H2O' })`: empty until the pot's key fills it.
 */
export const jar = (id, label, at, { species = null, grams = null, mol = null, pure = null, shown = null, catchFor = null } = {}, extra = {}) => ({
  id, kind: 'jar', label, at, props: { ...(species ? { species } : {}), ...(grams != null ? { grams } : {}), ...(mol != null ? { mol } : {}), ...(pure != null ? { pure } : {}), ...(shown ? { shown } : {}), ...(catchFor ? { catchFor, empty: true } : {}) }, ...extra
});

function paintJar(ctx, p, state, o) {
  const box = slab(ctx, o, JAR_RECT, '#1d1a16');
  const sc = o.sc;
  const pr = p.props;
  const empty = pr.empty && !pr.filled;
  const f = pr.species;
  // The body: a glass with a lid band; filled to a level in the species' ink, or left bare.
  const bx = o.x - 3.4 * sc; const by = box.y0 + 1.6 * sc; const bw = 6.8 * sc; const bh = 4.4 * sc;
  ctx.strokeStyle = DUST; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(bx) + 0.5, Math.round(by) + 0.5, Math.round(bw), Math.round(bh));
  if (!empty && f) { ctx.fillStyle = inkOfSpecies(f); ctx.globalAlpha = 0.65; ctx.fillRect(bx + 1, by + bh * 0.35, bw - 2, bh * 0.65 - 1); ctx.globalAlpha = 1; }
  ctx.fillStyle = STEEL; ctx.fillRect(bx - 0.4 * sc, by - 0.9 * sc, bw + 0.8 * sc, 0.9 * sc);
  const size = Math.max(6.2, 1.95 * sc);
  const name = p.label || (f ? nameOfSpecies(f) : '');
  let y = box.y0 + box.h - 5.1 * sc;
  if (name) say(ctx, name, o.x, y, size, { align: 'center', weight: 700, maxW: box.w - 1.4 * sc });
  y += 2.5 * sc;
  const line = pr.shown ?? (f && !empty ? pretty(f) : '');
  if (line) say(ctx, line, o.x, y, Math.max(5.8, 1.8 * sc), { align: 'center', color: pr.shown ? AMBER : DUST, weight: pr.shown ? 700 : 500, maxW: box.w - 1.4 * sc });
}

registerPiece('jar', {
  kind: { r: 7, rect: JAR_RECT, nojoin: true },
  paint: paintJar,
  faceKey: p => `jar|${p.label}|${p.props.species ?? ''}|${p.props.shown ?? ''}|${p.props.filled ? 1 : 0}|${p.props.empty ? 1 : 0}`,
  printed: p => String(p.label || p.props.species || '')
});

/* ------------------------------------------------------------------
   THE REACTOR
   ------------------------------------------------------------------ */

const SEAT = { w: 18, h: 13 };

/**
 * The pot. `eq` is the balanced equation (`'2 H2 + O2 -> 2 H2O'`). `seats` is how many reagent seats it has (0 to 2); `pour` is
 * `{ species, unit: 'g'|'mol', list }` for a dial that pours a set amount of one reagent instead; `plenty` lists reagents it supplies
 * without limit (printed on the pot); `out` is the formula the catch jar collects (omit for no catch jar); `unitMol` is the moles one
 * disc stands for; `window` false leaves the particles off; `yieldFrac` the share of the product the furnace keeps; `gas` draws a
 * syringe `{ species, tC, atm, maxL }`. Returns the fixture, its seat slots and its size (stand the slots where it says).
 */
export function reactorFixture(id, at, o = {}) {
  const { eq, seats = 0, pour = null, plenty = [], out = null, unitMol = 1, window = true, yieldFrac = 1, gas = null, title = 'Pot', runLabel = 'Run', w = 84, pourLabel = 'Fed' } = o;
  const dials = {};
  if (pour) dials.pour = { min: 1, max: pour.list.length, step: 1, value: pour.start ?? 1, label: pourLabel, labels: pour.list.map(v => `${v} ${pour.unit}`) };
  const nd = Object.keys(dials).length;
  const top = nd ? contentTop(nd) + 3.4 : contentTop(0);
  const seatH = seats || out ? 16.4 : 2.4;
  const h = Math.round((top + seatH + (window || gas ? (seats || out ? 19 : 25) : 10.6) + 7) * 10) / 10;
  const x0 = at.x - w / 2;
  const y0 = at.y - h / 2;
  const slotY = y0 + top + 7.5;
  const slots = [];
  const ins = [];
  for (let i = 0; i < seats; i++) {
    const sid = `${id}.in${i + 1}`;
    ins.push(sid);
    slots.push({ id: sid, label: ' ', at: { x: x0 + 11 + i * (SEAT.w + 3), y: slotY }, size: { ...SEAT } });
  }
  let outId = null;
  if (out) {
    outId = `${id}.out`;
    slots.push({ id: outId, label: ' ', at: { x: x0 + w - 11, y: slotY }, size: { ...SEAT } });
  }
  return {
    fixture: {
      id, kind: 'reactor', label: title, at: { ...at }, size: { w, h }, dials, runLabel,
      props: { backdrop: true, eq, ins, out: outId, outSpecies: out, pour: pour ? { ...pour, label: pourLabel } : null, plenty, unitMol, window, yieldFrac, gas, top, panelTop: Math.round((top + seatH) * 10) / 10, ...(nd ? { grab: { pour: 3.4 }, dialIndent: 5 } : {}) }
    },
    slots, ins, outSlot: outId, size: { w, h }
  };
}

const DISC_MAX = 12;

/** One row of discs: a species' name and as many discs as it has `unitMol` units of moles. */
function row(ctx, F, label, mol, unitMol, ink, x0, x1, y, size) {
  say(ctx, label, F.x(x0), F.y(y), size, { color: DUST, weight: 700 });
  const n = Math.round(mol / unitMol);
  const r = F.len(0.95);
  const step = F.len(Math.min(2.6, (x1 - x0 - 9.5) / DISC_MAX));
  ctx.fillStyle = ink;
  for (let i = 0; i < Math.min(n, DISC_MAX); i++) {
    ctx.beginPath(); ctx.arc(F.x(x0 + 9.4) + i * step + r, F.y(y), r, 0, Math.PI * 2); ctx.fill();
  }
  if (n > DISC_MAX) say(ctx, `+${n - DISC_MAX}`, F.x(x1), F.y(y), size, { align: 'right', color: DIM });
}

function paintReactor(ctx, f, state, b) {
  const F = frameOf(b);
  const r = reactorRead(state, f.id);
  const p = f.props;
  const top = topOf(f, b.lay);
  const px = 2.5; const pw = f.size.w - 5; const py = p.panelTop - 1.4 + 1.4; const ph = f.size.h - py - 7;
  // The pot's glass.
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(px), F.y(py), F.len(pw), F.len(ph));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(px)) + 0.5, Math.round(F.y(py)) + 0.5, Math.round(F.len(pw)), Math.round(F.len(ph)));
  const size = F.size(2.3, 6.5);
  // What it supplies on its own.
  const supplied = p.plenty.length ? `SUPPLIED: ${p.plenty.map(pretty).join(', ')}` : '';
  if (supplied) say(ctx, supplied, F.x(px + 1.5), F.y(py + ph - 1.8), F.size(1.9, 5.8), { color: DIM });
  if (p.gas) {
    // A gas syringe: barrel with plunger and rising gas bubbles.
    const gx = px + 3; const gw = pw - 10; const gy = py + ph * 0.5 - 2.6; const gh = 5.2;
    ctx.strokeStyle = DUST; ctx.strokeRect(Math.round(F.x(gx)) + 0.5, Math.round(F.y(gy)) + 0.5, Math.round(F.len(gw)), Math.round(F.len(gh)));
    const L = r.ran && r.gas ? r.gas.L : 0;
    const fillW = Math.max(0, F.len(gw * Math.min(1, L / p.gas.maxL)) - 2);
    ctx.fillStyle = inkOfSpecies(p.gas.species); ctx.globalAlpha = 0.65;
    ctx.fillRect(F.x(gx) + 1, F.y(gy) + 1, fillW, F.len(gh) - 2); ctx.globalAlpha = 1;
    // Plunger head + rod
    const pxEnd = F.x(gx) + 1 + fillW;
    ctx.fillStyle = AMBER;
    ctx.fillRect(pxEnd, F.y(gy) + 1, Math.max(3, F.len(1.1)), F.len(gh) - 2);
    ctx.strokeStyle = STEEL; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pxEnd + Math.max(3, F.len(1.1)), F.y(gy + gh / 2)); ctx.lineTo(F.x(gx + gw + 4), F.y(gy + gh / 2)); ctx.stroke();
    ctx.lineWidth = 1;
    for (let t = 0; t <= p.gas.maxL; t += 1) {
      const tx = F.x(gx + gw * (t / p.gas.maxL));
      ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(tx, F.y(gy + gh)); ctx.lineTo(tx, F.y(gy + gh + 1.1)); ctx.stroke();
      say(ctx, `${t} L`, tx, F.y(gy + gh + 3.2), F.size(2.0, 6.2), { align: 'center', color: DUST });
    }
    say(ctx, 'Gas volume', F.x(gx + gw), F.y(gy - 2.2), F.size(2.0, 6.2), { align: 'right', color: DUST });
    say(ctx, r.ran && r.gas ? `${r.gas.L.toFixed(2)} L` : 'not run', F.x(gx), F.y(gy - 2.2), F.size(2.8, 7), { color: r.ran ? AMBER : DIM, weight: 700 });
    say(ctx, `${pretty(p.gas.species)} collected at ${p.gas.tC} °C, ${p.gas.atm.toFixed(2)} atm`, F.x(px + 1.5), F.y(py + ph - 1.8), F.size(1.9, 5.8), { color: DIM, maxW: F.len(pw - 3) });
    return;
  }
  if (!p.window) {
    if (r.ran) {
      // Visual reaction particles + any leftover reactant (at 3D On the glass on this panel shows the particles instead).
      const prodInk = p.outSpecies ? inkOfSpecies(p.outSpecies) : AMBER;
      ctx.fillStyle = prodInk; ctx.globalAlpha = 0.75;
      for (let i = 0; i < (b.bodies ? 0 : 6); i++) {
        ctx.beginPath();
        ctx.arc(F.x(px + 8 + i * 5), F.y(py + ph * 0.55 + (i % 2 ? -1.1 : 1.1)), Math.max(2, F.len(0.9)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const leftovers = Object.entries(r.plan?.left || {}).filter(([, m]) => m > 1e-4).map(([sp]) => pretty(sp));
      const status = leftovers.length ? `DONE · leftover ${leftovers.join(', ')}` : `DONE · ${p.outSpecies ? pretty(p.outSpecies) + ' collected' : 'reacted'}`;
      say(ctx, status, F.x(px + pw / 2), F.y(py + ph / 2 - 1.4), F.size(2.5, 6.8), { align: 'center', color: AMBER, weight: 700, maxW: F.len(pw - 4) });
    } else {
      say(ctx, r.fed ? 'READY' : 'EMPTY', F.x(px + pw / 2), F.y(py + ph / 2 - 1.2), F.size(3, 7.5), { align: 'center', color: DIM, weight: 700 });
    }
    return;
  }
  // Before on the left, after on the right.
  const midx = px + pw / 2;
  ctx.strokeStyle = STEEL; ctx.beginPath(); ctx.moveTo(F.x(midx), F.y(py + 1)); ctx.lineTo(F.x(midx), F.y(py + ph - 1)); ctx.stroke();
  say(ctx, 'BEFORE', F.x(px + 1.5), F.y(py + 2.1), F.size(2.1, 6), { color: DIM });
  say(ctx, 'AFTER', F.x(midx + 1.5), F.y(py + 2.1), F.size(2.1, 6), { color: DIM });
  const left = Object.entries(r.feeds);
  left.forEach(([sp, mol], i) => row(ctx, F, pretty(sp), mol, p.unitMol, inkOfSpecies(sp), px + 1.5, midx - 1.5, py + 6.4 + i * 6, size));
  if (r.ran && r.plan) {
    const right = [
      ...Object.entries(r.plan.left).filter(([, mol]) => mol > 1e-9),
      ...Object.entries(r.plan.made)
    ];
    right.forEach(([sp, mol], i) => row(ctx, F, pretty(sp), mol, p.unitMol, inkOfSpecies(sp), midx + 1.5, px + pw - 1.5, py + 6.4 + i * 6, size));
  } else if (!r.ran) {
    say(ctx, r.fed ? 'press Run' : 'nothing fed', F.x(midx + pw / 4), F.y(py + ph / 2), F.size(2.1, 6), { align: 'center', color: DIM });
  }
  say(ctx, `one disc is ${p.unitMol} mol`, F.x(px + pw - 1.5), F.y(py + ph - 1.8), F.size(1.8, 5.6), { align: 'right', color: DIM });
}

/** The key: a catch jar (if the pot has one) is filled; every run is filed under its set-up so the pot knows it has been run. */
function runReactor(state, fid) {
  const r = reactorRead(state, fid);
  const p = r.f.props;
  if (!r.fed) return { noop: 'Nothing is fed to the vessel yet.' };
  if (p.out && !r.outJar) return { noop: 'Put an empty jar under the vessel to catch what is made.' };
  const row = { x: Math.round(Object.values(r.feeds).reduce((a, b) => a + b, 0) * 1e6) / 1e6, y: Math.round(r.outMol * 1e6) / 1e6, label: r.sig };
  if (p.out) {
    return { ...row, stamp: { [r.outJar.id]: { species: r.outSpecies, grams: r.outGrams, filled: true, empty: false } } };
  }
  return row;
}

/**
 * The glass at 3D On (the 3D reaction kit, `vessel-dress.js`), for a pot with no particle window and no gas syringe: what is fed, and
 * after the key the reaction played. The counts are whole particles that obey the balanced equation: `E` runs of the equation for the
 * part that reacts, and a reactant left over keeps particles in proportion to what is left. Phases are the equation's, or the species'
 * own at room conditions.
 */
function reactorVessels(f, state) {
  const p = f.props;
  if (p.window || p.gas) return [];
  const r = reactorRead(state, f.id);
  const py = p.panelTop; const ph = f.size.h - py - 7; const pw = f.size.w - 5;
  const glass = { key: 'pot', shape: 'tank', x: 2.5 + pw / 2, y: py + (ph - 2.6) / 2, w: Math.min(46, pw - 8), d: Math.max(6, ph - 4.4), h: 12 };
  if (!r.fed || !r.plan) return [{ ...glass, contents: [], sig: `${r.sig}|empty` }];
  const phase = s => (s.state || roomPhase(s.f));
  const maxCoef = Math.max(...[...r.eq.lhs, ...r.eq.rhs].map(s => s.n));
  const E = Math.max(1, Math.min(4, Math.floor(10 / maxCoef)));
  const extent = r.plan.extent || 0;
  const before = r.eq.lhs.map(s => {
    const left = r.plan.left[s.f];
    const extra = left == null ? 2 : left > 1e-9 && extent > 0 ? Math.max(1, Math.round((left / extent) * E)) : 0;
    return { f: s.f, phase: phase(s), n: s.n * E + extra, extra };
  });
  if (!r.ran) return [{ ...glass, contents: before.map(({ f: ff, phase: ph2, n }) => ({ f: ff, phase: ph2, n })), sig: `${r.sig}|0` }];
  const after = [
    ...before.filter(b => b.extra > 0).map(b => ({ f: b.f, phase: b.phase, n: b.extra })),
    ...r.eq.rhs.map(s => ({ f: s.f, phase: phase(s), n: s.n * E }))
  ];
  return [{ ...glass, play: true, sig: `${r.sig}|1`, before: before.map(({ f: ff, phase: ph2, n }) => ({ f: ff, phase: ph2, n })), contents: after }];
}

registerFixture('reactor', { paint: paintReactor, run: runReactor, dress3d: vesselDress(reactorVessels) });

/* ------------------------------------------------------------------
   THE BALANCE
   ------------------------------------------------------------------ */

/** A balance with a pan (a seat). Returns the fixture, its slot and its size. */
export function weighFixture(id, at, { title = 'Balance', w = 34, digits = 1 } = {}) {
  const top = 12.5;
  const h = Math.round((top + 24.5) * 10) / 10;
  const slotId = `${id}.pan`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  return {
    fixture: { id, kind: 'weigh', label: title, at: { ...at }, size: { w, h }, dials: {}, noRun: true, props: { backdrop: true, slot: slotId, digits } },
    slot: { id: slotId, label: ' ', at: { x: x0 + w / 2, y: y0 + top + 12.5 }, size: { ...SEAT } },
    slotId, size: { w, h }
  };
}

function paintWeigh(ctx, f, state, b) {
  const F = frameOf(b);
  const r = weighRead(state, f.id);
  const w = f.size.w;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(3), F.y(4.6), F.len(w - 6), F.len(6.2));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(3)) + 0.5, Math.round(F.y(4.6)) + 0.5, Math.round(F.len(w - 6)), Math.round(F.len(6.2)));
  say(ctx, r.item ? `${r.grams.toFixed(f.props.digits ?? 1)} g` : '— g', F.x(w - 4.5), F.y(7.8), F.size(3.4, 8), { align: 'right', color: r.item ? AMBER : DIM, weight: 700 });
  say(ctx, 'jar mass left out', F.x(w / 2), F.y(f.size.h - 1.9), F.size(1.8, 5.6), { align: 'center', color: DIM });
}

registerFixture('weigh', { paint: paintWeigh });

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const REACTOR_TEXT = f => {
  const p = f.props;
  const btn = f.runLabel || 'Run';
  return p.ins?.length ? `Put the jars in the vessel and press "${btn}" to react them.`
    : `Set the dial and press "${btn}" to run the reaction.`;
};

addTourText({
  'pot:reactor': { title: 'Reaction vessel', dials: false, text: REACTOR_TEXT },
  'pot:weigh': { title: 'Balance', text: 'Drag a jar onto the balance to weigh its contents.' }
}, {
  jar: ['Jars', 'Drag a jar onto a seat to use or weigh it.']
});

export { molarMass };
