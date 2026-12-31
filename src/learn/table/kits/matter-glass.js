/**
 * kits/matter-glass.js — the measuring bench of Mirrowen (`q11-measure`): glassware with scales to read, and solutions made in it.
 *
 *   gauges      close views of a graduated cylinder, a buret and a thermometer, to be read between their marks
 *   fillings    one piece of glassware filled five times, and where each filling landed
 *   makeup      a volumetric flask made up by the step cards in its slots, or by a volume taken from concentrated stock
 *   faulty      the solution a careful hand makes beside the same one made with one mistake
 *   acidpour    acid into water, and water into acid
 *   lastdigit   a result worked again with the last digit of each measurement one lower and one higher
 *   cuvette     light through a colored sample, and the line that turns absorbance into concentration
 *
 * Every figure is `engine/labdata.js`'s. The glass is one outline (`glass-shapes.js`) for the flat picture and the solid at `3D On`; the
 * scales, the graph and the digits stay flat, since they are flat.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './matter-registry.js';
import { frameOf, say } from './matter-draw.js';
import { dialAt, seatedIn } from './heat-read.js';
import { rigOf, still } from './rig3d.js';
import { box, poly, glassFlat, radiusAt, fillProfile, PROFILES, MARK } from './glass-shapes.js';
import { GLASS, fillings, carryOut, madeWith, shiftDigits, acidPour, absorbance } from '../../engine/labdata.js';
import { h01 } from './matter-motion.js';

const { amber: AMBER, dust: DUST, steel: STEEL } = PLATE_COLORS;
/** The small labels beside a reading: `PLATE_COLORS.dim` is too dark to read at this size. */
const DIM = '#8f8778';
const WATER = '#4b6072';
const labelsDial = (label, labels, value = 1) => ({ min: 1, max: labels.length, step: 1, value, label, labels });
const ranLabel = (state, label) => state.recorder.rows.some(r => r.label === label);
const oneDial = { grab: { pick: 3.4 }, dialIndent: 5 };

/* ------------------------------------------------------------------
   THE THREE SCALES
   ------------------------------------------------------------------ */

const GAUGE = { w: 44, h: 48 };
/**
 * `list`: `{ kind: 'cylinder'|'buret'|'thermometer', title, lo, hi, minor, major, level, unit }`. The view shows `lo` to `hi`, a mark every
 * `minor`, a number every `major`; a buret's numbers run downward.
 */
export function gaugesFixture(id, at, list, { gap = 5 } = {}) {
  const w = list.length * GAUGE.w + (list.length - 1) * gap;
  return { id, kind: 'gauges', label: 'Scales, seen close', at: { ...at }, size: { w, h: GAUGE.h }, dials: {}, noRun: true, props: { backdrop: true, hideLabel: true, list, gap } };
}
function paintGauges(ctx, f, state, b) {
  const F = frameOf(b);
  f.props.list.forEach((g, i) => {
    const x = i * (GAUGE.w + f.props.gap); const top = 9; const H = GAUGE.h - top - 3;
    box(ctx, F, x, 0, GAUGE.w, GAUGE.h, '#0f0e0b', STEEL);
    say(ctx, g.title, F.x(x + GAUGE.w / 2), F.y(4.2), F.size(2.6, 6.8), { align: 'center', color: DUST, weight: 700, maxW: F.len(GAUGE.w - 4) });
    const down = g.kind === 'buret'; const k = v => (down ? (v - g.lo) / (g.hi - g.lo) : 1 - (v - g.lo) / (g.hi - g.lo)); const Y = v => top + H * k(v);
    const gx = x + 17; const gw = g.kind === 'thermometer' ? 3.2 : 17;
    if (g.kind === 'thermometer') { box(ctx, F, gx - 2.4, top - 1, gw + 4.8, H + 2, '#1b1a17', STEEL); box(ctx, F, gx, top, gw, H, '#0c0b09', null); box(ctx, F, gx, Y(g.level), gw, top + H - Y(g.level), '#b0432c', null); }
    else {
      const y = Y(g.level); const lift = 1.1; const pts = [];
      for (let q = 0; q <= 12; q++) { const u = q / 12; pts.push([gx + gw * u, y - lift * (2 * u - 1) ** 2]); }
      poly(ctx, F, [...pts, [gx + gw, top + H], [gx, top + H]], WATER, null); poly(ctx, F, pts, null, DUST, true);
      for (const wx of [gx - 0.5, gx + gw]) box(ctx, F, wx, top - 1, 0.5, H + 2, STEEL, null);
    }
    const n = Math.round((g.hi - g.lo) / g.minor); const long = gw > 5 ? 6 : 4.4;
    for (let q = 0; q <= n; q++) {
      const v = g.lo + q * g.minor; const big = Math.abs(v / g.major - Math.round(v / g.major)) < 1e-6; const half = Math.abs((2 * v) / g.major - Math.round((2 * v) / g.major)) < 1e-6;
      const len = big ? long : half ? long * 0.75 : long * 0.5; const mx = gw > 5 ? gx : gx - 2.4 - len;
      box(ctx, F, mx, Y(v) - 0.11, len, 0.22, '#dcd6cc', null);
      if (big) say(ctx, String(Math.round(v)), F.x(gx - (gw > 5 ? 2 : 8.4)), F.y(Y(v)), F.size(2.8, 7), { align: 'right', color: DUST, weight: 700 });
    }
    say(ctx, g.unit, F.x(x + GAUGE.w - 2.6), F.y(GAUGE.h - 4), F.size(2.4, 6.5), { align: 'right', color: DIM });
  });
}
registerFixture('gauges', { paint: paintGauges });

/* ------------------------------------------------------------------
   FIVE FILLINGS
   ------------------------------------------------------------------ */

export function fillingsFixture(id, at, ids, { w = 96, h = 62, gate = null, gateMsg = '' } = {}) {
  return {
    id, kind: 'fillings', label: 'Fill it five times', at: { ...at }, size: { w, h }, runLabel: 'Fill',
    dials: { pick: labelsDial('Glassware', ids.map(g => GLASS[g].name)) },
    props: { backdrop: true, live: true, ids, ctop: 18, ...oneDial, ...(gate ? { gate, gateMsg } : {}) }
  };
}
const fillLabel = (fid, g) => `${fid}|${g}`;
export const fillingsRead = (state, fid) => { const f = state.fixtures[fid]; const g = f.props.ids[dialAt(state, fid, 'pick') - 1]; return { f, g, ran: ranLabel(state, fillLabel(fid, g)), tried: f.props.ids.filter(q => ranLabel(state, fillLabel(fid, q))) }; };
const FILL_LEVEL = { beaker: 0.32, cylinder: 0.52, pipet: MARK.pipet, buret: 0.55, volflask: MARK.volflask };
const offText = v => `±${v < 0.1 ? v.toFixed(2) : v < 1 ? String(v) : v.toFixed(1)} mL`;
registerFixture('fillings', {
  run(state, fid) { const r = fillingsRead(state, fid); return { x: r.f.props.ids.indexOf(r.g) + 1, y: GLASS[r.g].off, label: fillLabel(fid, r.g) }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const r = fillingsRead(state, f.id); const G = GLASS[r.g]; const top = f.props.ctop; const H = f.size.h - top - 9;
    box(ctx, F, 2.5, top, 30, H);
    if (!b.bodies) glassFlat(ctx, F, r.g, 17.5, top + H - 1.5, H - 3, { level: r.ran ? FILL_LEVEL[r.g] : 0 });
    const x = 35; const w = f.size.w - x - 2.5; box(ctx, F, x, top, w, H);
    say(ctx, G.any, F.x(x + 2), F.y(top + 3.2), F.size(2.2, 6.3), { color: DUST, weight: 700, maxW: F.len(w - 4) });
    // One number line for every piece, so a close one and a loose one can be compared.
    const lx = x + 6; const lw = w - 12; const y = top + 13.5; const X = v => F.x(lx + lw * (v + 3) / 6);
    ctx.strokeStyle = STEEL; ctx.beginPath(); ctx.moveTo(X(-3), F.y(y)); ctx.lineTo(X(3), F.y(y)); for (let v = -3; v <= 3; v++) { ctx.moveTo(X(v), F.y(y)); ctx.lineTo(X(v), F.y(y + 1.3)); } ctx.stroke();
    for (const v of [-2, 0, 2]) say(ctx, v ? `${v > 0 ? '+' : '−'}2` : '0', X(v), F.y(y + 3.4), F.size(2, 5.8), { align: 'center', color: DIM });
    say(ctx, 'mL from the volume wanted', F.x(x + w / 2), F.y(y + 6.6), F.size(1.9, 5.6), { align: 'center', color: DIM, maxW: F.len(w - 4) });
    if (r.ran) fillings(r.g).forEach((v, i) => { ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(X(v), F.y(y - 1.7 - (i % 2) * 2.2), F.len(0.85), 0, Math.PI * 2); ctx.fill(); });
    r.tried.forEach((g, i) => { const yy = y + 10.4 + i * 2.9; if (yy > top + H - 1) return; say(ctx, GLASS[g].name, F.x(x + 2), F.y(yy), F.size(1.9, 5.7), { color: g === r.g ? AMBER : DUST, maxW: F.len(w * 0.6) }); say(ctx, offText(GLASS[g].off), F.x(x + w - 2), F.y(yy), F.size(1.9, 5.7), { align: 'right', color: g === r.g ? AMBER : DUST, weight: 700 }); });
  },
  dress3d: (f, state, c) => glassRig(c, st => { const r = fillingsRead(st, f.id); return [{ shape: r.g, x: 17.5, y: f.props.ctop + (f.size.h - f.props.ctop - 9) * 0.6, h: r.g === 'beaker' ? 17 : 32, level: r.ran ? FILL_LEVEL[r.g] : 0 }]; }, state)
});

/* ------------------------------------------------------------------
   A FLASK MADE UP
   ------------------------------------------------------------------ */

/**
 * `ops`: what each step card does, by card id; `slots`: the slots read in order. Or `take`: `{ steps: [mL...], conc }`, a dial for the volume of
 * stock carried over by pipet, everything else done with care. `quiet` keeps the result unread (a sealed stage).
 */
export function makeupFixture(id, at, { flaskMl, ops = null, slots = null, take = null, quiet = false, tint = WATER, runLabel = 'Make It', title = 'Volumetric flask', w = 62, h = 72, gate = null, gateMsg = '' } = {}) {
  return {
    id, kind: 'makeup', label: title, at: { ...at }, size: { w, h }, runLabel,
    dials: take ? { pick: labelsDial(take.label, take.steps.map(v => `${v} mL`)) } : {},
    props: { backdrop: true, live: true, flaskMl, ops, slots, take, quiet, tint, ctop: take ? 18 : 9, ...(take ? oneDial : {}), ...(gate ? { gate, gateMsg } : {}) }
  };
}
/** The steps on the table now, as `carryOut` takes them. */
export const stepsOf = (state, p) => p.slots.map(s => seatedIn(state, s)).filter(Boolean).map(card => p.ops[card.id]);
export function makeupRead(state, fid) {
  const f = state.fixtures[fid]; const p = f.props;
  const ml = p.take ? p.take.steps[dialAt(state, fid, 'pick') - 1] : null;
  const steps = p.take ? [{ op: 'rinse' }, { op: 'stock', mL: ml, conc: p.take.conc }, { op: 'half' }, { op: 'mark' }, { op: 'invert' }] : stepsOf(state, p);
  const sig = `${fid}|${p.take ? ml : p.slots.map(s => seatedIn(state, s)?.id || '-').join('>')}`;
  return { f, ml, steps, sig, ran: ranLabel(state, sig), made: carryOut(steps, p.flaskMl) };
}
/** The liquid's height in a flask holding `mL` when its mark is at `full`. */
const flaskLevel = (mL, full) => { const m = MARK.volflask; const neck = 0.4; return mL <= 0 ? 0 : mL < full * 0.93 ? Math.max(0.05, neck * (mL / (full * 0.93)) ** 0.8) : Math.min(0.97, m + ((mL - full) / full) * ((m - neck) / 0.07)); };
registerFixture('makeup', {
  run(state, fid) { const r = makeupRead(state, fid); return { x: r.ml ?? r.steps.length, y: round4(r.made.conc || 0), label: r.sig }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = makeupRead(state, f.id); const top = p.ctop; const H = f.size.h - top - 9; const m = r.made; const on = r.ran;
    const fw = Math.min(30, f.size.w * 0.5); const fh = Math.min(H - 3, (fw - 2.4) / 0.61); box(ctx, F, 2.5, top, fw, H);
    if (!b.bodies) glassFlat(ctx, F, 'volflask', 2.5 + fw / 2, top + H - 1.5, fh, { level: on ? flaskLevel(m.mL, p.flaskMl) : 0, tint: p.tint });
    if (on && m.mol > 0 && !b.bodies) soluteDots(ctx, F, 2.5 + fw / 2, top + H - 1.5, fh, m, b.clock || 0);
    const x = 4.5 + fw; const w = f.size.w - x - 2.5; box(ctx, F, x, top, w, H);
    const rows = [['Volume', on ? `${m.mL.toFixed(1)} mL` : ''], ['Mark', `${p.flaskMl.toFixed(1)} mL`]];
    if (!p.quiet) rows.push(['Solute', on ? `${m.mol.toFixed(4)} mol` : ''], ['Molarity', on ? (m.conc ? `${m.conc.toFixed(3)} M` : m.dissolved ? 'Not mixed' : 'Not dissolved') : '']);
    rows.forEach(([k, v], i) => { const y = top + 3 + i * Math.min(10, (H - 4) / rows.length); say(ctx, k, F.x(x + 1.8), F.y(y), F.size(2, 5.8), { color: DIM, maxW: F.len(w - 3) }); if (v) say(ctx, v, F.x(x + 1.8), F.y(y + 3.6), F.size(2.7, 6.8), { color: k === 'Mark' ? DUST : AMBER, weight: 700, maxW: F.len(w - 3) }); });
  },
  dress3d: (f, state, c) => glassRig(c, st => { const r = makeupRead(st, f.id); const p = f.props; const fw = Math.min(30, f.size.w * 0.5); return [{ shape: 'volflask', x: 2.5 + fw / 2, y: p.ctop + (f.size.h - p.ctop - 9) * 0.62, h: 32, level: r.ran ? flaskLevel(r.made.mL, p.flaskMl) : 0, tint: p.tint, heap: r.ran && !r.made.dissolved }]; }, state)
});
const round4 = v => Math.round(v * 1e4) / 1e4;
/** Dissolved particles through the liquid: even when mixed, crowded low when the water was only run in on top, a heap when undissolved. */
function soluteDots(ctx, F, x, y, h, m, t) {
  ctx.fillStyle = '#e6dfd0'; const top = Math.min(0.38, 0.38);
  for (let i = 0; i < 26; i++) {
    const a = h01(i, 1); const q = h01(i, 2); const wob = still() ? 0 : Math.sin(t * 1.3 + i * 2.1) * 0.006;
    const k = !m.dissolved ? 0.02 + 0.05 * a * a : m.mixed ? 0.03 + (top - 0.05) * a + wob : 0.03 + (top - 0.05) * a ** 3 + wob;
    ctx.beginPath(); ctx.arc(F.x(x + (q - 0.5) * 1.8 * (radiusAt('volflask', k) - 0.02) * h), F.y(y - k * h), F.len(0.5), 0, Math.PI * 2); ctx.fill();
  }
}

/* ------------------------------------------------------------------
   ONE MISTAKE, BESIDE THE CAREFUL SOLUTION
   ------------------------------------------------------------------ */

/** `spec`: `{ grams, M, mL }`; `faults`: `[{ name, words, fault: { lostG?, extraMl? } }]`. */
export function faultyFixture(id, at, { spec, faults, w = 96, h = 72, gate = null, gateMsg = '' }) {
  return {
    id, kind: 'faulty', label: 'Made with care, and with a mistake', at: { ...at }, size: { w, h }, runLabel: 'Make Both', dials: { pick: labelsDial('Mistake', faults.map(q => q.name)) },
    props: { backdrop: true, live: true, spec, faults, ctop: 23, ...oneDial, ...(gate ? { gate, gateMsg } : {}) }
  };
}
export const faultyRead = (state, fid) => { const f = state.fixtures[fid]; const i = dialAt(state, fid, 'pick') - 1; const p = f.props; return { f, i, q: p.faults[i], ran: ranLabel(state, `${fid}|${i}`), good: madeWith(p.spec), bad: madeWith(p.spec, p.faults[i].fault), all: p.faults.every((_, k) => ranLabel(state, `${fid}|${k}`)) }; };
registerFixture('faulty', {
  run(state, fid) { const r = faultyRead(state, fid); return { x: r.i + 1, y: round4(r.bad.conc), label: `${fid}|${r.i}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = faultyRead(state, f.id); const top = p.ctop; const H = f.size.h - top - 9; const w = (f.size.w - 8) / 2;
    say(ctx, r.q.words, F.x(3), F.y(top - 2.6), F.size(2.3, 6.4), { color: DUST, weight: 700, maxW: F.len(f.size.w - 6) });
    [[r.good, 'With care'], [r.bad, 'With the mistake']].forEach(([m, title], k) => {
      const x = 2.5 + k * (w + 3); box(ctx, F, x, top, w, H); say(ctx, title, F.x(x + 1.8), F.y(top + 3), F.size(2.1, 6), { color: DIM, maxW: F.len(w - 3) });
      if (!b.bodies) glassFlat(ctx, F, 'volflask', x + 11, top + H - 1.5, H - 7, { level: r.ran ? flaskLevel(m.mL, p.spec.mL) : 0 });
      if (!r.ran) return;
      [['Solute', `${m.mol.toFixed(4)} mol`, m.mol !== r.good.mol], ['Volume', `${m.mL.toFixed(1)} mL`, m.mL !== r.good.mL], ['Molarity', `${m.conc.toFixed(3)} M`, true]].forEach(([a, v, hot], i) => { const y = top + 8.4 + i * 9.4; say(ctx, a, F.x(x + 23), F.y(y), F.size(1.9, 5.7), { color: DIM }); say(ctx, v, F.x(x + 23), F.y(y + 3.6), F.size(2.4, 6.4), { color: hot && k ? AMBER : DUST, weight: 700, maxW: F.len(w - 24) }); });
    });
  },
  dress3d: (f, state, c) => glassRig(c, st => { const r = faultyRead(st, f.id); const w = (f.size.w - 8) / 2; const y = f.props.ctop + (f.size.h - f.props.ctop - 9) * 0.68; return [r.good, r.bad].map((m, k) => ({ shape: 'volflask', x: 13.5 + k * (w + 3), y, h: 27, level: r.ran ? flaskLevel(m.mL, f.props.spec.mL) : 0 })); }, state)
});

/* ------------------------------------------------------------------
   ACID AND WATER
   ------------------------------------------------------------------ */

const FIRST = ['water', 'acid'];
export function acidpourFixture(id, at, { w = 84, h = 62 } = {}) {
  return { id, kind: 'acidpour', label: 'Sulfuric acid and water', at: { ...at }, size: { w, h }, runLabel: 'Pour', dials: { pick: labelsDial('Already in the beaker', ['Water', 'Acid']) }, props: { backdrop: true, live: true, ctop: 18, ...oneDial } };
}
export const acidpourRead = (state, fid) => { const first = FIRST[dialAt(state, fid, 'pick') - 1]; const did = q => ranLabel(state, `${fid}|${q}`); return { first, ran: did(first), both: FIRST.every(did), did, ...acidPour(first) }; };
const ACID_TINT = '#8a7f52';
registerFixture('acidpour', {
  run(state, fid) { const r = acidpourRead(state, fid); return { x: FIRST.indexOf(r.first) + 1, y: r.T, label: `${fid}|${r.first}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const r = acidpourRead(state, f.id); const top = f.props.ctop; const H = f.size.h - top - 9; const t = b.clock || 0;
    box(ctx, F, 2.5, top, 40, H); const cx = 22.5; const y = top + H - 1.5; const h = H - 9; const lv = r.first === 'water' ? 0.62 : 0.14;
    if (!b.bodies) glassFlat(ctx, F, 'beaker', cx, y, h, { level: lv, tint: r.first === 'water' ? WATER : ACID_TINT });
    if (r.ran && !b.bodies) {
      for (let i = 0; i < 9; i++) {                                       // boiling where the drops land throws liquid out; a warm beaker only stirs
        const k = still() ? 0.5 : (t * 0.7 + h01(i, 3)) % 1; const side = (h01(i, 4) - 0.5) * 2;
        if (r.boils) { ctx.fillStyle = '#b9b190'; ctx.beginPath(); ctx.arc(F.x(cx + side * 15 * k), F.y(y - lv * h - Math.sin(Math.PI * k) * (h * 0.75) * (0.6 + 0.4 * h01(i, 5))), F.len(0.6), 0, Math.PI * 2); ctx.fill(); }
        else { ctx.fillStyle = ACID_TINT; ctx.globalAlpha = 0.8 * (1 - k); ctx.beginPath(); ctx.arc(F.x(cx + side * 9 * k), F.y(y - lv * h * (1 - 0.85 * k)), F.len(0.9), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      }
    }
    const x = 44.5; const w = f.size.w - x - 2.5; box(ctx, F, x, top, w, H);
    const rows = [['In the beaker', r.there], ['Start', '22 °C'], ['Heat given off', r.ran ? `${r.heatKJ.toFixed(1)} kJ` : ''], ['Taken up by', r.ran ? `${r.grams} g of liquid` : ''], ['Hottest', r.ran ? `${r.T} °C${r.boils ? ', water boils' : ''}` : '']];
    rows.forEach(([k, v], i) => { const yy = top + 2.6 + i * ((H - 2) / rows.length); say(ctx, k, F.x(x + 1.8), F.y(yy), F.size(1.8, 5.6), { color: DIM, maxW: F.len(w - 3) }); if (v) say(ctx, v, F.x(x + 1.8), F.y(yy + 3), F.size(2.2, 6.2), { color: i > 1 ? AMBER : DUST, weight: 700, maxW: F.len(w - 3) }); });
  },
  dress3d: (f, state, c) => glassRig(c, st => { const r = acidpourRead(st, f.id); return [{ shape: 'beaker', x: 22.5, y: f.props.ctop + (f.size.h - f.props.ctop - 9) * 0.6, h: 21, level: r.first === 'water' ? 0.62 : 0.14, tint: r.first === 'water' ? WATER : ACID_TINT, spit: r.ran && r.boils }]; }, state)
});

/* ------------------------------------------------------------------
   THE LAST DIGIT (flat at 3D On too: it is arithmetic)
   ------------------------------------------------------------------ */

const SIGN = { '/': '÷', '*': '×', '-': '−' };
/** `sums`: `[{ name, a, b, op, unitA, unitB, unit, show }]`, `a` and `b` as written on the instrument, `show` the decimals the calculator prints. */
export function lastdigitFixture(id, at, sums, { w = 84, h = 58 } = {}) {
  return { id, kind: 'lastdigit', label: 'Off by one in the last digit', at: { ...at }, size: { w, h }, runLabel: 'Shift Both', dials: { pick: labelsDial('Result', sums.map(s => s.name)) }, props: { backdrop: true, sums, ctop: 18, ...oneDial } };
}
export const lastdigitRead = (state, fid) => { const f = state.fixtures[fid]; const i = dialAt(state, fid, 'pick') - 1; const s = f.props.sums[i]; return { f, i, s, ran: ranLabel(state, `${fid}|${i}`), all: f.props.sums.every((_, k) => ranLabel(state, `${fid}|${k}`)), ...shiftDigits(s.a, s.b, s.op) }; };
registerFixture('lastdigit', {
  run(state, fid) { const r = lastdigitRead(state, fid); return { x: r.i + 1, y: 100 * (r.i + 1), label: `${fid}|${r.i}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const r = lastdigitRead(state, f.id); const top = f.props.ctop; const H = f.size.h - top - 9; const s = r.s; box(ctx, F, 2.5, top, f.size.w - 5, H);
    say(ctx, `${s.a} ${s.unitA} ${SIGN[s.op]} ${s.b} ${s.unitB}`, F.x(5), F.y(top + 4.2), F.size(3, 7.4), { color: DUST, weight: 700, maxW: F.len(f.size.w - 10) });
    const rows = [['Lowest it could be', r.low], ['On the calculator', r.asRead], ['Highest it could be', r.high]].map(([k, v]) => [k, v.toFixed(s.show)]);
    // Digits that are the same in all three hold; the first one that changes is the last worth writing.
    let same = 0; const all = rows.map(q => q[1]); while (same < all[0].length && all.every(q => q[same] === all[0][same])) same++;
    rows.forEach(([k, v], i) => {
      const y = top + 12 + i * ((H - 13) / 3); const mid = i === 1; say(ctx, k, F.x(5), F.y(y), F.size(2.1, 6), { color: DIM, maxW: F.len(33) }); if (!r.ran && !mid) return;
      const size = F.size(3.4, 8); const step = size * 0.64; const x0 = F.x(41);
      [...v].forEach((ch, q) => say(ctx, ch, x0 + q * step, F.y(y), size, { align: 'center', weight: 700, color: !r.ran ? DUST : q < same ? '#f0ebdf' : q === same ? AMBER : DIM }));
    });
  }
});

/* ------------------------------------------------------------------
   LIGHT THROUGH A COLORED SAMPLE
   ------------------------------------------------------------------ */

/** `samples`: `[{ name, conc }]`; `slope` absorbance per mol/L; `standards` the known solutions the line was drawn from; `maxC` the graph's end. */
export function cuvetteFixture(id, at, { samples, slope, standards, maxC, w = 124, h = 62, ink = '#3f7fae' }) {
  return { id, kind: 'cuvette', label: 'Absorbance', at: { ...at }, size: { w, h }, runLabel: 'Read', dials: { pick: labelsDial('Sample', samples.map(s => s.name)) }, props: { backdrop: true, live: true, samples, slope, standards, maxC, ink, ctop: 18, ...oneDial } };
}
export const cuvetteRead = (state, fid) => { const f = state.fixtures[fid]; const i = dialAt(state, fid, 'pick') - 1; const s = f.props.samples[i]; return { f, i, s, ran: ranLabel(state, `${fid}|${i}`), ...absorbance(s.conc, f.props.slope) }; };
registerFixture('cuvette', {
  run(state, fid) { const r = cuvetteRead(state, fid); return { x: r.i + 1, y: r.dark ? 2 : r.A, label: `${fid}|${r.i}` }; },
  paint(ctx, f, state, b) {
    const F = frameOf(b); const p = f.props; const r = cuvetteRead(state, f.id); const top = p.ctop; const H = f.size.h - top - 9;
    box(ctx, F, 2.5, top, 46, H); const y = top + H * 0.42; const strong = Math.min(1, r.s.conc * p.slope / 2);
    if (!b.bodies) { poly(ctx, F, [[19, y - 10], [19, y + 10], [32, y + 10], [32, y - 10]], '#100f0c', STEEL); ctx.globalAlpha = 0.25 + 0.75 * strong; box(ctx, F, 19.4, y - 7, 12.2, 16.7, p.ink, null); ctx.globalAlpha = 1; }
    if (r.ran) { box(ctx, F, 4.5, y - 0.9, 14.3, 1.8, '#ffd98a', null); ctx.globalAlpha = Math.max(0.02, r.through); box(ctx, F, 32.4, y - 0.9, 14, 1.8, '#ffd98a', null); ctx.globalAlpha = 1; }
    say(ctx, r.ran ? (r.dark ? 'Too dark to read' : `Absorbance ${r.A.toFixed(2)}`) : 'Light in, light out', F.x(25.5), F.y(top + H - 4), F.size(2.5, 6.6), { align: 'center', color: r.ran ? AMBER : DIM, weight: 700, maxW: F.len(43) });
    const x0 = 60; const y0 = top + 7; const gw = f.size.w - x0 - 8; const gh = H - 17; const X = v => F.x(x0 + gw * v / p.maxC); const Y = v => F.y(y0 + gh * (1 - v)); box(ctx, F, 50.5, top, f.size.w - 53, H, '#100f0c', STEEL);
    ctx.strokeStyle = '#3a362f'; ctx.beginPath(); for (let i = 0; i <= 5; i++) { ctx.moveTo(X(p.maxC * i / 5), Y(0)); ctx.lineTo(X(p.maxC * i / 5), Y(1)); ctx.moveTo(X(0), Y(i / 5)); ctx.lineTo(X(p.maxC), Y(i / 5)); } ctx.stroke();
    for (let i = 0; i <= 5; i++) { say(ctx, (p.maxC * i / 5).toFixed(3), X(p.maxC * i / 5), F.y(y0 + gh + 2.3), F.size(1.8, 5.4), { align: 'center', color: DIM }); say(ctx, (i / 5).toFixed(1), F.x(x0 - 1.2), Y(i / 5), F.size(1.8, 5.4), { align: 'right', color: DIM }); }
    say(ctx, 'Concentration (mol/L)', F.x(x0 + gw / 2), F.y(y0 + gh + 5.8), F.size(2, 5.8), { align: 'center', color: DUST }); say(ctx, 'Absorbance', F.x(51.8), F.y(y0 - 4), F.size(2, 5.8), { color: DUST });
    ctx.strokeStyle = DUST; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(Math.min(p.maxC, 1 / p.slope)), Y(Math.min(1, p.maxC * p.slope))); ctx.stroke(); ctx.lineWidth = 1;
    for (const c of p.standards) { ctx.fillStyle = DUST; ctx.beginPath(); ctx.arc(X(c), Y(c * p.slope), F.len(0.8), 0, Math.PI * 2); ctx.fill(); }
  },
  dress3d: (f, state, c) => glassRig(c, st => { const r = cuvetteRead(st, f.id); return [{ shape: 'cuvette', x: 25.5, y: f.props.ctop + (f.size.h - f.props.ctop - 9) * 0.42, h: 20, level: 0.86, tint: f.props.ink, alpha: 0.2 + 0.75 * Math.min(1, r.s.conc * f.props.slope / 2), beam: r.ran ? r.through : null }]; }, state)
});

/* ------------------------------------------------------------------
   THE GLASS AT 3D ON
   ------------------------------------------------------------------ */

/**
 * Stand the glass a fixture is showing. `want(state)` lists `{ shape, x, y, h, level, tint, alpha, heap, spit, beam }` in the fixture's units;
 * a piece is rebuilt only when what it shows has changed. One unit is a centimeter of the labware's own measure.
 */
export function glassRig(c, want, state) {
  return rigOf(c, ({ M, L, piece, drop, std }) => {
    const U = 0.01, H2 = Math.PI / 2;
    let key = '', made = [], spray = [], t = 0;
    const mat = new Map(), liquid = (tint, a) => { const k = `${tint}|${a}`; if (!mat.has(k)) mat.set(k, std({ color: tint, transparent: true, opacity: a, roughness: 0.06, depthWrite: false })); return mat.get(k); };
    const drops = std({ color: '#b9b190', roughness: 0.12, transparent: true, opacity: 0.8 }), light = std({ color: '#ffd98a', emissive: '#ffc04d', emissiveIntensity: 0.9, transparent: true, opacity: 0.9, depthWrite: false }), out = std({ color: '#ffd98a', emissive: '#ffc04d', emissiveIntensity: 0.9, transparent: true, opacity: 1, depthWrite: false });
    const build = list => {
      for (const g of made) drop(g); made = []; spray = [];
      for (const g of list) {
        const h = g.h * U, tint = g.tint || '#5f86a0', of = g.shape === 'cuvette' ? null : liquid(tint, 0.66), held = g.shape === 'pipet' || g.shape === 'buret';
        if (g.shape === 'cuvette') { made.push(piece(g.x, 0, g.y, 100, () => cuvette(h, g))); continue; }
        made.push(piece(g.x, held ? 3 : 0.4, g.y, 100, () => {
          if (g.shape === 'cylinder') return L.cylinder(h, { r: h * 0.1, of: g.level > 0 ? of : null, level: (g.level - 0.05) / 0.87, marks: 40 });
          const P = PROFILES[g.shape].map(([r, k]) => [r * h, k * h]), lip = P[P.length - 1];
          if (g.shape === 'beaker') { L.open('beaker', h, { of: g.level > 0 ? of : null, level: g.level }); if (g.heap) salt(h); return; }
          L.lathe(M.glass, L.soft([...(held ? [] : [[0, h * 0.014], [P[0][0] * 0.8, h * 0.008]]), ...P], h * (held ? 0.012 : 0.03)), 0, 0, 0, { n: 34 }); L.ring(M.glass, lip[0], h * 0.005, 0, lip[1], 0, [H2, 0, 0], Math.PI * 2, 30);
          if (g.level > 0) { const f = fillProfile(g.shape, g.level, held ? 0.008 : 0.013).map(([r, k]) => [r * h, k * h + 0.0015]), e = f[f.length - 1]; L.lathe(of, [...L.soft([[0, f[0][1]], ...f], h * (held ? 0.012 : 0.03)), [e[0] * 0.985, e[1] + 0.0004], [e[0] * 0.86, e[1] - 0.0004], [e[0] * 0.55, e[1] - 0.0011], [0, e[1] - 0.0013]], 0, 0, 0, { n: 30 }); }   // it climbs a little where it meets the glass
          if (MARK[g.shape]) L.ring(M.sheet, radiusAt(g.shape, MARK[g.shape]) * h + 0.0002, 0.0006, 0, MARK[g.shape] * h, 0, [H2, 0, 0], Math.PI * 2, 30);
          if (g.shape === 'buret') { const r = radiusAt('buret', 0.5) * h; L.scale(r, h * 0.16, h * 0.94, 40, { t: h * 0.002 }); L.rod(M.china, [-r * 1.5, h * 0.085, 0], [r * 1.5, h * 0.085, 0], r * 0.6, 14); L.slab(M.china, r * 0.5, r * 2.6, r * 1.1, r * 1.8, h * 0.085, 0, r * 0.2); }
          if (g.heap) salt(h);
        }));
        if (held) made.push(piece(g.x, 0, g.y - 8, 100, () => { const reach = 0.08, r = radiusAt(g.shape, 0.62) * h; L.stand(h + 0.05, { w: 0.13, d: 0.17 }); for (const q of g.shape === 'buret' ? [0.42, 0.7] : [0.78]) L.clamp(0.03 + h * q, reach, r); }));   // a clamp stand holds what cannot stand
        if (g.spit) for (let i = 0; i < 16; i++) { const q = piece(g.x, g.h * 0.3, g.y, 100, () => { L.ball(drops, 0.0028 + (i % 4) * 0.0012, 0, 0, 0); }); made.push(q); spray.push({ q, x: q.position.x, y: q.position.y, z: q.position.z, a: i * 2.4, k: h01(i, 6), H: g.h, s: c.scale }); }
      }
    };
    /** Undissolved crystals lying in the foot: a low heap with its grains showing. */
    const salt = h => { L.lathe(M.white, [[0, 0.018], [0.013, 0.0145], [0.03, 0.0075], [0.044, 0.004]], 0, 0, 0, { n: 15 }); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 0.046 * Math.sqrt(h01(i, 3)), e = 0.0012 + h01(i, 5) * 0.0016; L.slab(M.white, e, e, e, Math.cos(a) * d, 0.0175 - d * 0.29, Math.sin(a) * d, 0, [a, i, a * 2]); } };
    /** The cell in its block, two faces ground; at the left the lamp's lens tube, at the right the one its light comes out by. */
    const cuvette = (h, g) => {
      const w = h * 0.62, wall = w * 0.05, y0 = 0.006;
      for (const s of [-1, 1]) { L.slab(M.glass, wall, h, w, s * (w - wall) / 2, y0 + h / 2, 0, 0.0006); L.slab(M.glass, w - wall * 2, h, wall, 0, y0 + h / 2, s * (w - wall) / 2, 0.0006); } L.slab(M.glass, w, wall * 1.6, w, 0, y0 + wall * 0.8, 0, 0.0006);
      L.slab(liquid(g.tint, g.alpha), w - wall * 2.2, h * g.level, w - wall * 2.2, 0, y0 + wall * 1.7 + h * g.level / 2, 0, 0.0008);
      L.slab(M.iron, 0.17, 0.008, 0.16, 0, 0.004, 0, 0.0025); for (const a of [-1, 1]) for (const b of [-1, 1]) { L.slab(M.black, 0.012, 0.03, 0.012, a * (w / 2 + 0.0065), 0.021, b * (w / 2 + 0.0065), 0.002); L.screw(M.nickel, 0.0045, a * 0.074, 0.008, b * 0.068); }
      if (g.beam == null) return;
      const y = h * 0.5 + y0; for (const s of [-1, 1]) { const x = s * 0.2; L.lathe(M.black, L.soft([[0.007, 0], [0.013, 0], [0.014, 0.004], [0.014, 0.03], [0.011, 0.034], [0, 0.034]], 0.0015), x, y, 0, { n: 24, rot: [0, 0, s * H2 * -1] }); L.rod(M.nickel, [x + s * 0.017, 0, 0], [x + s * 0.017, y - 0.012, 0], 0.004, 12); L.lathe(M.iron, L.soft([[0, 0], [0.02, 0], [0.02, 0.005], [0.006, 0.009]], 0.0015), x + s * 0.017, 0, 0, { n: 22 }); }
      L.rod(light, [-0.2, y, 0], [-w / 2, y, 0], 0.0065, 18); out.opacity = Math.max(0.02, g.beam); L.rod(out, [w / 2, y, 0], [0.2, y, 0], 0.0065, 18);
    };
    const set = st => { const list = want(st), k = JSON.stringify(list); if (k !== key) { key = k; build(list); } };
    set(state);
    return { sync: (fx, st) => set(st), tick(dt, quiet) { if (!quiet) t += dt; for (const { q, x, y, z, a, k: k0, H, s } of spray) { const k = (t * 0.7 + k0) % 1; q.position.set(x + Math.cos(a) * 16 * k * s, y + Math.sin(Math.PI * k) * H * 0.85 * s, z + Math.sin(a) * 12 * k * s); } } };
  });
}
