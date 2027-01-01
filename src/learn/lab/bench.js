/**
 * lab/bench.js — The laboratory bench as plain data, and the one function that changes it.
 *
 * `createBench(spec, seed)` sets out a lab's glass, bottles and instruments. `act(state, action)` does one thing with the hands and returns the new state; a hand
 * view, the faulty trial's replay and `verify:labs` all go through it, so a script does exactly what fingers do.
 *
 *   state { t (s), seed, n, items { id: Item }, tools { id: Tool }, note, stop, log [] }
 *   Item  { id, ware, label, c: contents|null, look, on: toolId|null, film: { ml, perMl }|null, cap, ... }   glass, or a bottle with `bottle: true`
 *   Tool  { id, kind, label, ... }   balance, hotplate, ice, bath, oven, spectro, probe, ph, paper, watch, filter, syringe, melt
 *
 * ACTIONS { do, a?, b?, n?, v? }. What the hands may do with one thing, or with one thing held over another, is asked of `keysOn` and `keysFor`; every key IS an action.
 * Nothing here knows which lab it is. An act that would hurt somebody does not happen: `state.stop` says why.
 */
import { react, emptyContents, isEmpty, absorbanceAt, ROOM } from './engine.js';
import { REAGENTS, MASS, SALTS } from './reagents.js';
import { ware } from './ware.js';
import { ORGANIC, settle, organicMass, sep } from './organics.js';
import { PLATE } from './plates.js';

export const DROP = 0.05;
const ICE = 273.15;
const clone = s => structuredClone(s);
const round = (v, d) => { const k = 10 ** d; return Math.round(v * k) / k; };

/* ------------------------------------------------------------------ chance */

/** Small honest scatter, the same for the same seed and the same hands. */
function chance(s) { let a = (s.seed + 0x6d2b79f5 * ++s.n) | 0; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
const wobble = (s, k) => 1 + (chance(s) * 2 - 1) * k;

/* ------------------------------------------------------------------ setting out */

export const TOOL_NAMES = { balance: 'Balance', hotplate: 'Hot plate', ice: 'Ice bath', bath: 'Warm bath', oven: 'Drying oven', spectro: 'Spectrophotometer', probe: 'Thermometer', ph: 'pH meter', paper: 'pH paper', watch: 'Clock', filter: 'Vacuum filter', syringe: 'Gas syringe', melt: 'Melting block' };
const TOOL_START = { balance: { tare: 0 }, hotplate: { level: 0 }, spectro: { nm: 450, blank: null, trace: [] }, probe: { in: null }, ph: { in: null }, paper: { read: null }, watch: { from: null }, syringe: { vial: null, ml: 0 }, melt: { read: null }, filter: { passed: 0 }, oven: {}, ice: {}, bath: { T: 308.15 } };
/** Tools that are dipped into a vessel, not stood on. */
const DIPS = new Set(['probe', 'ph', 'paper']);

/**
 * spec { tools: [kind | {id, kind, ...}], shelf: [reagent id | {id, label, kind, perMl|solid|organic}], glass: [{ id, ware, label, c?, film?, ... }], quick? }
 * `quick`: seconds of reaction in a pour, for labs that are about how fast something goes.
 */
export function createBench(spec, seed = 1) {
  const s = { v: 1, t: 0, seed, n: 0, quick: spec.quick ?? 1, items: {}, tools: {}, note: '', stop: null, log: [], did: {} };
  for (const t of spec.tools || []) { const o = typeof t === 'string' ? { id: t, kind: t } : { id: t.kind, ...t }; s.tools[o.id] = { label: TOOL_NAMES[o.kind], ...structuredClone(TOOL_START[o.kind] || {}), ...structuredClone(o) }; }
  for (const r of spec.shelf || []) {
    const own = typeof r === 'string' ? { id: r, ...REAGENTS[r] } : { ...(REAGENTS[r.id] || {}), ...r };
    if (!own.label) throw new Error(`no reagent ${own.id}`);
    s.items[own.id] = { bottle: true, on: null, ware: { wash: 'wash', dropper: 'dropper', jar: 'jar', acid: 'bottle', base: 'bottle' }[own.kind] || own.ware || 'bottle', ...structuredClone(own) };
  }
  for (const g of spec.glass || []) { const i = { on: null, c: null, look: null, film: null, cap: false, ...structuredClone(g) }; if (!i.c) i.c = emptyContents(); s.items[i.id] = i; if (!isEmpty(i.c)) look(s, i, 0.001); if (i.on) seat(s, i, i.on); }
  return s;
}

const W = i => (i.ware === 'cuvette' ? CUVETTE : i.ware === 'sheet' || i.ware === 'plate' ? FLAT : ware(i.ware));
const CUVETTE = { kind: 'cuvette', cap: 3.6, nominal: 3.5, mass: 6.2, h: 4.5, R: 0.7 };
const FLAT = { kind: 'sheet', cap: 0, nominal: 0, mass: 0.82, h: 0.05, R: 3.4 };
export const wareOf = W;
export const isVessel = i => Boolean(i && !i.bottle && W(i).cap > 0);
const sumSolid = c => Object.entries(c.solid || {}).reduce((t, [id, n]) => t + n * (MASS[id] || SALTS[id]?.M || 100), 0);
/** Grams of liquid: water and everything in it. */
const MOLE = { H2O: 18.015 };
const liquidMass = c => { if (c.ml < 1e-6 && !c.org) return 0; let g = 0; for (const [id, n] of Object.entries(c.aq || {})) g += n * (MOLE[id] || ionMass(id)); return g; };
const ATOM = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.99, Mg: 24.305, S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078, Mn: 54.938, Cu: 63.546, Ag: 107.868, I: 126.904, Ba: 137.327, Li: 6.94, Fe: 55.845, P: 30.974, Zn: 65.38 };
const masses = new Map();
function ionMass(id) { if (!masses.has(id)) { const f = id.replace(/\((aq|s|g|l)\)$/, '').replace(/[+-]\d*$/, ''); let g = 0; const open = f.replace(/\(([^()]+)\)(\d*)/g, (_, a, n) => a.repeat(Number(n) || 1)); for (const [, el, n] of open.matchAll(/([A-Z][a-z]?)(\d*)/g)) g += (ATOM[el] || 0) * (Number(n) || 1); masses.set(id, g); } return masses.get(id); }
/** What an item weighs on the pan, glass and all. */
export function massOf(i) { return (i.glass ?? W(i).mass) + sumSolid(i.c || emptyContents()) + liquidMass(i.c || emptyContents()) + organicMass(i.c) + (i.damp || 0) + (i.salt || 0) + (i.film?.ml || 0); }

const capTemp = i => (i.ware === 'cup' ? 3 : Math.min(90, W(i).mass * 0.6));
/** Lets the contents of a vessel react for `seconds`, in whatever it stands in. */
function look(s, i, seconds) {
  if (i.c.org) { settle(i, s); return; }
  const where = i.on && s.tools[i.on]; const cup = i.ware === 'cup';
  const bath = where?.kind === 'hotplate' ? [null, 333.15, 378.15][where.level] : where?.kind === 'ice' ? ICE : where?.kind === 'bath' ? where.T : null;
  const before = i.c.T; const r = react(i.c, seconds, { cap: W(i).cap, glass: capTemp(i), room: cup ? before : ROOM, bath: bath && seconds > 2 ? bath : null });
  i.c = r.contents; i.look = r.look;
  if (i.ware === 'cuvette') { i.c.T = before + (ROOM - before) * (1 - Math.exp(-seconds / 90)); if (i.look) i.look.T = i.c.T; } // the instrument's holder keeps a cuvette at room temperature
  if (cup && seconds >= 1) { const k = i.lid ? 0.00018 : 0.0022; i.c.T = ROOM + (i.c.T - ROOM) * Math.exp(-k * seconds); if (i.look) i.look.T = i.c.T; }
  if (where?.kind === 'hotplate' && where.level === 2 && i.c.T > 371) { i.boiled = (i.boiled || 0) + seconds; }
}

/* ------------------------------------------------------------------ moving liquids */

function take(from, ml) {
  const c = from.c; const k = Math.min(1, ml / Math.max(1e-9, c.ml)); const out = { T: c.T, ml: c.ml * k, aq: {}, solid: {} };
  for (const [id, n] of Object.entries(c.aq)) { out.aq[id] = n * k; c.aq[id] = n * (1 - k); }
  // Settled solid stays behind unless the glass was swirled as it was poured out to the last drop.
  const all = k > 0.985; for (const [id, n] of Object.entries(c.solid)) { const q = all ? 1 : from.stirred ? k : 0; if (q) { out.solid[id] = n * q; c.solid[id] = n * (1 - q); } }
  c.ml -= out.ml; if (all) { from.c = emptyContents(); from.look = null; } return out;
}
const portion = (r, ml, T = ROOM) => ({ T, ml, aq: Object.fromEntries(Object.entries(r.perMl).map(([k, v]) => [k, v * ml])), solid: {} });
/** Water and glass have heat of their own: two portions meet at the temperature between. */
function add(to, p) {
  const c = to.c; if (to.film && !to.filmed) { const f = to.film; for (const [k, v] of Object.entries(f.perMl)) c.aq[k] = (c.aq[k] || 0) + v * f.ml; c.ml += f.ml; to.film = null; }
  const m = c.ml + 0.001 + sumSolid(c) * 0.2; c.T = (c.T * m + p.T * p.ml) / (m + p.ml); c.ml += p.ml;
  for (const k of ['aq', 'solid']) for (const [id, n] of Object.entries(p[k] || {})) c[k][id] = (c[k][id] || 0) + n;
  for (const k of ['org']) if (p[k]) { c[k] = c[k] || {}; for (const [id, n] of Object.entries(p[k])) c[k][id] = (c[k][id] || 0) + n; }
}
const filmOf = i => { const c = i.c; if (!c || c.ml < 0.01) return null; return { ml: FILM[W(i).kind] ?? 0.25, perMl: Object.fromEntries(Object.entries(c.aq).map(([k, v]) => [k, v / c.ml])) }; };
const FILM = { buret: 0.9, pipet: 0.12, cuvette: 0.05, volumetric: 0.4 };
const WATER_FILM = i => ({ ml: FILM[W(i).kind] ?? 0.25, perMl: { ...REAGENTS.water.perMl } });
const roomIn = i => W(i).cap * (W(i).kind === 'volumetric' ? 0.99 : 0.95) - i.c.ml - sep.solventMl(i.c);

/* ------------------------------------------------------------------ what the hands may do */

const hold = (id, label, n) => ({ id, label, hold: true, n });
const AMOUNTS = b => { const k = W(b).kind; const big = { volumetric: [8, 1], buret: [6, 0.5], cylinder: [Math.max(1, W(b).nominal / 12), 0.5], tube: [1, 0.3], cuvette: [3.5, 1] }[k] || [Math.max(2, Math.min(10, W(b).nominal / 20)), 1]; return big; };
const pourKeys = b => { const [x, y] = AMOUNTS(b); return [hold('pour', 'Stream', x), hold('pour', 'Slow', y), hold('pour', 'Drop', DROP)]; };

/** The keys for holding `a` over `b` (an item or a tool): each is an action in waiting. */
export function keysFor(s, aId, bId) {
  const a = s.items[aId]; const ta = s.tools[aId]; const b = s.items[bId]; const tb = s.tools[bId]; if (aId === bId) return [];
  if (ta) { // an instrument dipped into a vessel
    if (ta.kind === 'paper' && b && (b.perMl || isVessel(b))) return [{ id: 'dip', label: 'Touch a drop' }];
    if (DIPS.has(ta.kind) && isVessel(b)) return [{ id: 'dip', label: ta.in === bId ? 'Take it out' : 'Put it in' }];
    return [];
  }
  if (!a) return [];
  if (tb) {
    if (tb.kind === 'syringe' && (a.perMl || W(a).kind === 'cylinder' || W(a).kind === 'pipet') && !a.conc) return [{ id: 'vial', label: 'Fill the side tube' }];
    if (tb.kind === 'filter' && a.id === 'agno3-dropper') return [{ id: 'chloride', label: 'Test what drips through' }];
    if (tb.kind === 'filter' && a.kind === 'wash') return [hold('wash', 'Wash', 8)];
    if (a.bottle || DIPS.has(tb.kind) || tb.kind === 'watch') return [];
    if (tb.kind === 'melt') return sumCrystals(a) > 0.02 ? [{ id: 'load', label: 'Pack a capillary' }] : [];
    if (tb.kind === 'spectro') return a.ware === 'cuvette' ? [{ id: 'put', label: 'Put it in' }] : [];
    if (tb.kind === 'filter') return a.ware === 'sheet' ? [{ id: 'put', label: 'Lay the paper' }] : isVessel(a) && !isEmpty(a.c) ? [hold('filter', 'Pour', 10), { id: 'filter', label: 'Pour it all', n: 1e3 }] : [];
    if (['buret', 'sep'].includes(W(a).kind)) return [];
    return [{ id: 'put', label: 'Put it there' }];
  }
  if (!b) return [];
  const kb = W(b).kind; const ka = a.bottle ? null : W(a).kind;
  if (a.ware === 'plate' || b.ware === 'plate') return PLATE.keys(s, a, b);
  if (ka === 'lid') return [];
  if (!a.bottle && ['buret', 'sep'].includes(kb) && isVessel(a) && !['pipet', 'buret', 'sep', 'cylinder'].includes(ka)) { const under = { id: 'put', label: 'Stand it under the tap' }; return isEmpty(a.c) || a.on === bId ? [under] : [under, ...pourKeys(b)]; }
  if (ka === 'pipet') {
    if (a.c.ml > 0.01) return b.bottle ? [] : [{ id: 'drain', label: 'Let it drain' }];
    return b.perMl || isVessel(b) ? [{ id: 'draw', label: 'Draw to the mark' }, { id: 'rinse-with', label: 'Rinse the pipet' }] : [];
  }
  if (kb === 'pipet') return [];
  if (b.bottle) return a.solidFrom === bId && a.c.ml < 0.01 ? [hold('back', 'Take some back', 0.05)] : [];
  if (b.ware === 'sheet') return a.bottle && a.kind === 'jar' ? [hold('scoop', 'Scoop', a.scoop || 0.5), hold('scoop', 'Tap', (a.scoop || 0.5) / 12)] : [];
  if (a.kind === 'jar') return [hold('scoop', 'Scoop', a.scoop || 0.5), hold('scoop', 'Tap', (a.scoop || 0.5) / 12), ...(b.solidFrom === aId && b.c.ml < 0.01 ? [hold('back', 'Take some back', 0.05)] : [])];
  if (a.kind === 'dropper') return [hold('pour', 'Drop', DROP)];
  if (a.ware === 'boat' || a.ware === 'sheet') return sumSolid(a.c) > 1e-5 || a.c.org ? [{ id: 'tip', label: 'Tip it in' }, { id: 'tip', label: 'Rinse it in', v: 'rinse' }] : [];
  if (a.bottle) return [...pourKeys(b), ...(['buret', 'volumetric'].includes(kb) ? [{ id: 'rinse-with', label: 'Rinse it with this' }] : [])];
  if (isEmpty(a.c)) return [];
  return [...pourKeys(b), { id: 'pour', label: 'Pour it all', n: 1e3 }];
}

/** On a bench with no clock, whatever is warming, cooling, fizzing or soaking up solvent can be given five minutes. */
const REST = s => (Object.values(s.tools).some(t => t.kind === 'watch') ? [] : [{ id: 'wait', label: 'Wait 5 min', n: 300 }]);
const sumCrystals = i => (i.c ? sumSolid(i.c) + (i.c.org ? Object.entries(i.c.org).reduce((t, [k, v]) => t + (ORGANIC[k]?.solid ? v : 0), 0) : 0) : 0);

/** The keys for one thing by itself. */
export function keysOn(s, id) {
  const t = s.tools[id]; const i = s.items[id]; const out = [];
  if (t) {
    if (t.kind === 'balance') return [{ id: 'tare', label: 'Zero' }];
    if (t.kind === 'hotplate') return [{ id: 'heat', label: 'Off', v: 0 }, { id: 'heat', label: 'Warm', v: 1 }, { id: 'heat', label: 'Hot', v: 2 }].map(k => ({ ...k, on: t.level === k.v })).concat(onTool(s, id) ? REST(s) : []);
    if (t.kind === 'ice') return onTool(s, id) ? REST(s) : [];
    if (t.kind === 'spectro') return [hold('nm', '- 10 nm', -10), hold('nm', '+ 10 nm', 10), { id: 'blank', label: 'Set to zero' }, ...(t.log ? [{ id: 'log', label: `Log every ${t.log} s for ${Math.round(t.log * t.points / 60)} min` }] : [])];
    if (t.kind === 'watch') return [{ id: 'start', label: t.from === null ? 'Start the clock' : 'Start again' }, { id: 'wait', label: 'Wait 10 s', n: 10 }, { id: 'wait', label: 'Wait 1 min', n: 60 }, { id: 'wait', label: 'Wait 5 min', n: 300 }, ...(t.watch ? [{ id: 'watch', label: t.watch }] : [])];
    if (t.kind === 'oven') return [{ id: 'dry', label: 'Dry 15 min', n: 15 }];
    if (t.kind === 'syringe') return [{ id: 'tipvial', label: 'Tip the side tube in' }, { id: 'reset', label: 'Push it back to zero' }];
    if (t.kind === 'melt') return [{ id: 'melt', label: 'Heat slowly' }];
    return [];
  }
  if (!i || i.bottle) return [];
  const k = W(i).kind;
  if (i.ware === 'plate') return [...(i.in ? REST(s) : []), ...PLATE.keysOn(s, i)];
  if (i.on) out.push({ id: 'home', label: 'Take it back' });
  if (i.ware === 'sheet') return out;
  if (k === 'buret') { const u = under(s, id); return [hold('tap', 'Stream', 1), hold('tap', 'Slow', 0.2), hold('tap', 'Drop', DROP), ...(u ? [{ id: 'swirl', label: 'Swirl the flask', b: u.id }] : []), ...(i.c.ml > 0.3 ? [{ id: 'coat', label: 'Rinse with this and empty' }] : []), { id: 'rinse', label: 'Wash with water' }].map(x => (x.id === 'tap' && !u ? { ...x, label: `${x.label} to waste` } : x)); }
  if (k === 'sep') return [{ id: 'shake', label: 'Stopper and shake' }, { id: 'vent', label: 'Open the tap to vent' }, hold('tap', 'Run off', 4), hold('tap', 'Slow', 0.5), hold('tap', 'Drop', DROP), { id: 'rinse', label: 'Empty and wash' }];
  if (i.ware === 'cup') out.push({ id: 'lid', label: i.lid ? 'Lift the lid' : 'Put the lid on' });
  if (i.condenser !== undefined) out.push({ id: 'fit', label: i.condenser ? 'Take the condenser off' : 'Fit the condenser' });
  if (k === 'volumetric') out.push({ id: 'invert', label: 'Stopper and invert' });
  if (k === 'pipet' && i.c.ml > 0.3) out.push({ id: 'coat', label: 'Rinse with this and empty' });
  if (i.ware === 'cuvette') out.push({ id: 'wipe', label: 'Wipe the sides' });
  if (!isEmpty(i.c) && !['pipet', 'volumetric', 'cuvette', 'boat'].includes(k)) out.push({ id: 'swirl', label: 'Swirl' });
  if (!isEmpty(i.c) && !['pipet', 'cuvette', 'boat'].includes(k) && i.ware !== 'cup' && (Math.abs(i.c.T - ROOM) > 1.5 || i.fizz || ['ice', 'hotplate'].includes(s.tools[i.on]?.kind))) out.push(...REST(s));
  if (!isEmpty(i.c) || i.film) out.push({ id: 'rinse', label: 'Empty and wash' });
  return out;
}
/** The vessel under a tap. */
export const under = (s, id) => Object.values(s.items).find(i => i.on === id) || null;
/** Where a vessel may be drawn, in the order the hands look: what stands on a tool. */
export const onTool = under;

/* ------------------------------------------------------------------ doing it */

/** One thing to a place, but a bath is wide enough for two. */
function seat(s, i, to) { const there = Object.values(s.items).filter(x => x.on === to && x.id !== i.id); if (there.length >= (s.tools[to]?.kind === 'bath' ? 2 : 1)) there[0].on = null; i.on = to; }
const say = (s, t) => { s.note = t; return s; };
const halt = (s, t) => { s.stop = t; s.note = t; return s; };
const FLAMMABLE = ['C2H5OH', 'ether'];

/** One act of the hands. Returns a new state; `note` says what came of it when there is something to say. */
export function act(state, action) {
  const s = clone(state); s.note = ''; s.stop = null; s.moved = null;
  const { do: verb, a: aId, b: bId, n, v } = action; const a = s.items[aId] || s.tools[aId]; const b = s.items[bId] || s.tools[bId]; const f = DO[verb];
  if (!f || (aId && !a) || (bId && !b)) throw new Error(`lab: cannot do ${JSON.stringify(action)}`);
  f(s, a, b, n, v, action); s.did[verb] = (s.did[verb] || 0) + 1; remember(s, verb, a, b); return s;
}
/** What has gone into each vessel, by the bottles it came from, for the label on it. Indicator drops are left out. */
function remember(s, verb, a, b) {
  const from = verb === 'draw' ? b : s.moved ? s.items[s.moved.a] : null; let to = verb === 'draw' ? a : s.moved ? s.items[s.moved.b] || Object.values(s.items).find(i => i.on === s.moved.b && !i.bottle) : null;
  if (from && to && !to.bottle) { const more = from.bottle ? (from.kind === 'dropper' ? [] : [from.id]) : from.of || []; to.of = [...new Set([...(to.of || []), ...more])]; }
  for (const i of Object.values(s.items)) if (i.of?.length && (i.c?.ml || 0) < 0.02 && !Object.values(i.c?.solid || {}).some(x => x > 1e-9) && !Object.values(i.c?.org || {}).some(x => x > 1e-4)) i.of = [];
}
/** What a vessel holds, in the words on the bottles; nothing for one that is empty. */
export function holds(s, i) {
  if (i.bottle || !i.of?.length) return i.mark || ''; const names = i.of.map(id => s.items[id]).filter(Boolean); const real = names.length > 1 ? names.filter(q => q.id !== 'water') : names; const word = q => (real.length > 1 ? (q.short || q.label).split(/,\s/)[0] : q.short || q.label);
  const text = real.slice(0, 3).map(word).join(' + ') + (real.length > 3 ? ' + more' : ''); return i.mark ? `${i.mark}: ${text}` : text;
}
/** The sort of thing it is, which a student learns the name of once: 'beaker', 'buret', 'balance'. */
export const kindOf = q => (q.ware ? (['plate', 'sheet'].includes(q.ware) ? q.ware : wareOf(q).kind) : q.kind);

const DO = {
  put(s, a, b) { if (b.kind === 'hotplate' && b.level && unsafeHeat(a)) return halt(s, unsafeHeat(a)); if (b.kind === 'filter') b.passed = 0; seat(s, a, b.id); return s; },
  home(s, a) { a.on = null; return s; },
  pour(s, a, b, n) {
    const ml0 = n > 100 ? a.c?.ml ?? 0 : n * (n > DROP ? wobble(s, 0.12) : wobble(s, 0.06)); const ml = Math.min(ml0, a.bottle ? 1e3 : a.c.ml, Math.max(0, roomIn(b)));
    if (ml <= 1e-6) return say(s, roomIn(b) <= 0.01 ? 'It is full.' : 'Nothing is left to pour.');
    if (b.c.ml < ml * 0.9 && !a.conc && b.c.ml < 5 && hasConc(b)) return halt(s, 'Water poured onto concentrated acid boils where it lands and throws acid out. Start with the water, then add the acid to it slowly.');
    if (a.conc && b.c.ml < 10) return halt(s, 'Concentrated acid needs a good depth of water under it first. Pour the water, then add the acid to it slowly.');
    const p = a.organic ? { T: ROOM, ml: ORGANIC[a.organic].solvent ? 0 : ml, aq: {}, solid: {}, org: { [a.organic]: ml } } : a.perMl ? portion(a, ml) : takeOrganic(a, ml) || take(a, ml);
    const was = b.c.ml; add(b, p); if (a.developer) b.solvent = a.developer; if (a.bottle && a.perMl) b.stirred = false;
    if (W(b).kind === 'buret' && was < 0.01 && !b.tipFull) b.bubble = 0.6;
    if (!a.bottle && isEmpty(a.c)) a.film = a.film || WATER_FILM(a);
    if (!(was > 0.5 && a.kind === 'wash')) b.last = a.bottle ? a.id : a.last || a.id; if (b.ware === 'cuvette') { b.smudge = true; b.c.ml = Math.min(b.c.ml, 3.5); }
    look(s, b, s.quick); s.moved = { a: a.id, b: b.id, ml, verb: 'pour' }; if (b.look?.gas > 1e-7 || b.fizz) b.fizz = (b.look?.gas || 0) > 1e-7; return s;
  },
  scoop(s, a, b, n) {
    const g = n * wobble(s, 0.16); b.solidFrom = a.id; if (!b.c) b.c = emptyContents();
    if (a.organic) { b.c.org = b.c.org || {}; for (const [k, share] of Object.entries(a.mix || { [a.organic]: 1 })) b.c.org[k] = (b.c.org[k] || 0) + g * share; }
    else for (const [id, share] of Object.entries(a.mix || { [a.solid]: 1 })) b.c.solid[id] = (b.c.solid[id] || 0) + g * share / (MASS[id] || SALTS[id]?.M || 100);
    look(s, b, isEmpty(b.c) || b.c.ml < 0.01 ? 0.001 : s.quick); s.moved = { a: a.id, b: b.id, g, verb: 'scoop' }; return s;
  },
  back(s, a, b, n) { const from = a.bottle ? b : a; const have = sumCrystals(from); const k = Math.min(1, n * wobble(s, 0.2) / Math.max(1e-9, have)); for (const pool of [from.c.solid, from.c.org || {}]) for (const id of Object.keys(pool)) pool[id] *= 1 - k; look(s, from, 0.001); return s; },
  tip(s, a, b, n, v) {
    const c = a.c; const k = v === 'rinse' ? 1 : 0.985; const p = { T: b.c.T, ml: 0, aq: {}, solid: {} }; for (const [id, m] of Object.entries(c.solid)) { p.solid[id] = m * k; c.solid[id] = m * (1 - k); }
    if (c.org) { p.org = {}; for (const [id, m] of Object.entries(c.org)) { p.org[id] = m * k; c.org[id] = m * (1 - k); } }
    add(b, p); if (v === 'rinse') { add(b, portion(REAGENTS.water, 3)); a.c = emptyContents(); } look(s, a, 0.001); look(s, b, s.quick); s.moved = { a: a.id, b: b.id, verb: 'tip' }; return s;
  },
  draw(s, a, b, n) { if (a.c.ml < 0.01) a.reach = W(a).nominal * (1 + (chance(s) * 2 - 1) * 0.0015); const had = a.c.ml > 0.01 ? a.c : null; const V = Math.min(n || 1e3, a.reach - a.c.ml); if (V <= 1e-6) return say(s, 'The curve is on the ring.'); if (!b.perMl && b.c.ml < V) return say(s, 'There is not enough left to draw.'); const p = b.perMl ? portion(b, V) : (() => { const keep = b.stirred; b.stirred = false; const q = take(b, V); b.stirred = keep; return q; })(); if (a.film) { const k = a.film.ml / V; for (const id of Object.keys(p.aq)) p.aq[id] *= 1 - k; for (const [id, m] of Object.entries(a.film.perMl)) p.aq[id] = (p.aq[id] || 0) + m * a.film.ml; a.film = null; } if (had) { a.c = had; add(a, p); } else a.c = p; if (a.c.ml >= a.reach - 1e-6) say(s, 'The curve is on the ring.'); a.drawn = b.bottle ? b.id : b.last || b.id; look(s, a, 0.001); if (!b.perMl) look(s, b, 0.001); return s; },
  drain(s, a, b, n) { if (a.c.ml < 1e-6) return say(s, 'It is empty.'); if (roomIn(b) < Math.min(n || 1e3, a.c.ml)) return say(s, 'It would overflow.'); if (n && a.c.ml - n > 0.02) { add(b, take(a, n)); look(s, a, 0.001); b.last = a.drawn || b.last; if (b.ware === 'cuvette') b.smudge = true; look(s, b, s.quick); s.moved = { a: a.id, b: b.id, ml: n, verb: 'drain' }; return s; } const f = filmOf(a); const ml = a.c.ml; add(b, a.c); a.c = emptyContents(); a.look = null; a.film = f; b.last = a.drawn || b.last; if (b.ware === 'cuvette') b.smudge = true; look(s, b, s.quick); s.moved = { a: a.id, b: b.id, ml, verb: 'drain' }; return s; },
  'rinse-with'(s, a, b) { // either way round: the glass rinsed, and what it is rinsed with
    const glass = a.bottle || (b && ['buret', 'pipet'].includes(W(b).kind)) ? b : a; const src = glass === a ? b : a; const perMl = src.perMl || (src.c.ml > 1 ? Object.fromEntries(Object.entries(src.c.aq).map(([k, m]) => [k, m / src.c.ml])) : null); if (!perMl) return say(s, 'There is too little to rinse with.');
    glass.c = emptyContents(); glass.look = null; glass.film = { ml: FILM[W(glass).kind] ?? 0.25, perMl }; glass.rinsed = src.id; if (!src.bottle) take(src, 3); return say(s, 'Rinsed and run to waste. Only this solution wets the glass now.');
  },
  /** Turned on its side with a little of its own liquid in it, then emptied: what wets the glass now is that liquid. */
  coat(s, a) { const f = filmOf(a); if (!f || a.c.ml < 0.3) return say(s, 'Put a little of the liquid in it first.'); const of = W(a).kind === 'pipet' ? a.drawn : a.last; a.c = emptyContents(); a.look = null; a.film = f; a.rinsed = of; a.bubble = 0; a.tipFull = false; a.reach = 0; return say(s, 'Turned, wetted and run to waste. What you poured in now wets the glass.'); },
  rinse(s, a) { a.c = emptyContents(); a.look = null; a.film = WATER_FILM(a); a.rinsed = null; a.bubble = 0; a.tipFull = false; a.smudge = false; a.stirred = false; a.boiled = 0; a.layers = null; a.damp = 0; a.shaken = false; return s; },
  swirl(s, a, b) { const i = b && W(a).kind === 'buret' ? b : a; i.stirred = true; i.swirled = (i.swirled || 0) + 1; if (i.c.org && !i.shaken) i.swirlT = 1; s.t += s.quick < 0.5 ? 0 : 5; look(s, i, s.quick < 0.5 ? 0.05 : 5); return s; },
  invert(s, a) { a.mixed = true; a.stirred = true; look(s, a, 5); return say(s, a.c.ml > W(a).volumeTo(W(a).ring) + 0.15 ? 'The liquid stands above the ring.' : ''); },
  lid(s, a) { a.lid = !a.lid; return s; },
  fit(s, a) { a.condenser = !a.condenser; return s; },
  wipe(s, a) { a.smudge = false; return s; },
  tap(s, a, b, n) {
    const K = W(a).kind; if (K === 'sep') return sep.tap(s, a, under(s, a.id), n, { wobble, look, add });
    const ml = Math.min(a.c.ml - W(a).volumeTo(3), n * (n > DROP ? wobble(s, 0.1) : wobble(s, 0.05))); if (ml <= 0) return say(s, 'The buret has run out. Fill it before you go on.');
    const to = under(s, a.id); const p = take(a, ml); const lost = Math.min(a.bubble || 0, ml); a.bubble = (a.bubble || 0) - lost; if (a.bubble <= 1e-6) { a.bubble = 0; a.tipFull = true; } const k = 1 - lost / ml;
    if (to) { if (roomIn(to) < ml) return say(s, 'The flask is full.'); for (const id of Object.keys(p.aq)) p.aq[id] *= k; p.ml *= k; if (p.ml > 1e-7) { add(to, p); look(s, to, s.quick); } }
    if (a.look) a.look.ml = a.c.ml; s.moved = { a: a.id, b: to?.id || null, ml, verb: 'tap' }; return s;
  },
  shake(s, a) { return sep.shake(s, a, say); }, vent(s, a) { a.pressure = 0; a.vented = (a.vented || 0) + 1; return s; },
  tare(s, a) { const i = under(s, a.id); a.tare = i ? massOf(i) : 0; return s; },
  heat(s, a, b, n, v) { const i = under(s, a.id); if (v && i && unsafeHeat(i)) return halt(s, unsafeHeat(i)); a.level = v; return s; },
  nm(s, a, b, n) { a.nm = Math.max(380, Math.min(780, a.nm + n)); return s; },
  blank(s, a) { const i = under(s, a.id); if (!i) return say(s, 'Put the blank in first.'); a.blank = Object.fromEntries(Array.from({ length: 41 }, (_, k) => [380 + k * 10, rawA(s, i, 380 + k * 10)])); a.blankOf = i.filled || i.id; return say(s, 'Absorbance set to zero for this liquid.'); },
  /** Reads the absorbance again and again while the run goes on: [seconds on the clock, absorbance]. */
  log(s, a) { const i = under(s, a.id); if (!i || !i.look) return say(s, 'Put the cuvette in first.'); if (!a.blank) return say(s, 'Set the zero with a blank first.'); const w = Object.values(s.tools).find(t => t.kind === 'watch'); if (w && w.from === null) return say(s, 'Start the clock first, so each reading has a time.'); a.trace = []; a.traceOf = i.last; for (let k = 0; k <= a.points; k++) { if (k) pass(s, a.log); const v = absorbance(s, a.id); a.trace.push([Math.round(s.t - (w ? w.from : 0)), v === Infinity ? 2 : round(Math.max(0.001, v * wobble(s, 0.004)), 3)]); } return say(s, 'Logged. Record the run in the data table.'); },
  dip(s, a, b) { if (a.kind === 'paper') { const ph = b.perMl ? react({ T: ROOM, ml: 2, aq: portion(b, 2).aq, solid: {} }, 0.01).look.pH : b.look?.pH; if (ph === undefined || ph === null) return say(s, 'The strip needs a liquid.'); a.read = Math.round(Math.max(0, Math.min(14, ph))); a.of = b.id; return say(s, `The strip matches pH ${a.read}.`); } a.in = a.in === b.id ? null : b.id; return s; },
  start(s, a) { a.from = s.t; return s; },
  wait(s, a, b, n) { pass(s, n); return say(s, n >= 60 ? n === 60 ? "A minute went by." : `${n / 60} minutes went by.` : ''); },
  /** Waits by the second until the lab's own sign shows in `a.of`, for at most ten minutes. */
  watch(s, a) { const i = s.items[a.of] || under(s, a.of); if (!i) return say(s, 'There is nothing to watch.'); const seen = () => i.look && i.look.rgb[1] < (a.dark ?? 0.35); if (seen()) return say(s, 'It has already changed.'); for (let k = 0; k < 90 && !seen(); k++) { const was = structuredClone(i); look(s, i, 6); if (seen()) { s.items[i.id] = Object.assign(i, was); for (let j = 0; j < 6 && !seen(); j++) { look(s, i, 1); s.t += 1; } } else s.t += 6; } return say(s, seen() ? 'It changed all at once. Read the clock.' : 'Nothing has changed yet.'); },
  dry(s, a, b, n) { const i = under(s, a.id); if (!i) return say(s, 'The oven is empty.'); i.damp = (i.damp || 0) * Math.exp(-n / 9); if (i.damp < 0.0006) i.damp = 0; i.dried = (i.dried || 0) + n; if (i.c.ml > 0 && i.c.ml < 5) { i.c.ml = 0; i.c.aq = {}; } s.t += n * 60; return s; },
  filter(s, a, b, n) {
    const paper = Object.values(s.items).find(i => i.on === b.id && i.ware === 'sheet'); if (!paper) return say(s, 'Lay a filter paper in the funnel first.');
    const clean = a.c.org ? organicPour(a, n) : (() => { a.stirred = true; return take(a, Math.min(n, a.c.ml)); })(); 
    for (const [id, m] of Object.entries(clean.solid || {})) paper.c.solid[id] = (paper.c.solid[id] || 0) + m; if (clean.crystals) { paper.c.org = paper.c.org || {}; for (const [id, m] of Object.entries(clean.crystals)) paper.c.org[id] = (paper.c.org[id] || 0) + m; if (clean.org?.tar) paper.c.org.tar = (paper.c.org.tar || 0) + clean.org.tar * Math.min(0.5, 0.9 / Math.max(1, clean.ml)) * 2; }
    wet(paper, clean); b.passed += clean.ml; look(s, paper, 0.001); s.moved = { a: a.id, b: b.id, ml: clean.ml, verb: 'pour' }; return s;
  },
  wash(s, a, b, n) { const paper = Object.values(s.items).find(i => i.on === b.id && i.ware === 'sheet'); if (!paper) return say(s, 'Lay a filter paper in the funnel first.'); const p = portion(a, n * wobble(s, 0.1)); wet(paper, p); b.passed += p.ml; if (paper.c.org?.tar) paper.c.org.tar *= 0.45; if (paper.c.org?.benzoic) paper.c.org.benzoic = Math.max(0, paper.c.org.benzoic - p.ml * 0.0017 * 0.6); look(s, paper, 0.001); s.moved = { a: a.id, b: b.id, ml: p.ml, verb: 'pour' }; return s; },
  chloride(s, a, b) { const paper = Object.values(s.items).find(i => i.on === b.id && i.ware === 'sheet'); const c = (paper?.carry?.['Cl-'] || 0) * 1000; b.tested = c < 0.0015 ? 'clear' : 'cloudy'; return say(s, c < 0.0015 ? 'The washings stay clear. No chloride is left.' : 'The washings turn cloudy white. There is still chloride on the solid.'); },
  vial(s, a, b) { b.vial = a.perMl ? portion(a, 10) : a.c.ml > 0.5 ? take(a, 10) : null; return b.vial ? s : say(s, 'There is nothing to fill it with.'); },
  reset(s, a) { a.ml = 0; return s; },
  tipvial(s, a) { const i = under(s, a.id); if (!i) return say(s, 'Stopper the flask onto the syringe first.'); if (!a.vial) return say(s, 'The side tube is empty.'); const co2 = () => ['CO2(aq)', 'HCO3-', 'CO3-2', 'NaCO3-', 'KCO3-', 'H2CO3(aq)', 'NaHCO3(aq)'].reduce((t, k) => t + (i.c.aq[k] || 0), 0) + Object.entries(i.c.solid).reduce((t, [k, m]) => t + (/CO3\(s\)$/.test(k) ? m : 0), 0); const had = co2(); add(i, a.vial); a.vial = null; look(s, i, 120); s.t += 120; i.swirled = 1; const gone = Math.max(0, had - co2()); const held = i.c.aq['CO2(aq)'] || 0; const keep = Math.min(held, 0.00045); a.ml = Math.min(100, a.ml + (gone + held - keep) * 24465 * wobble(s, 0.006)); i.c.aq['CO2(aq)'] = keep; i.fizz = true; return say(s, 'It fizzes, and the plunger slides out.'); },
  load(s, a, b) { b.sample = { org: structuredClone(a.c.org || {}), damp: a.damp || 0 }; b.read = null; return s; },
  melt(s, a) { if (!a.sample) return say(s, 'Pack a capillary with dry crystals first.'); a.read = sep.melting(a.sample); return s; },
  ...PLATE.acts(say)
};

function wet(paper, p) { const g = Object.values(paper.c.solid).length || paper.c.org ? 0.55 : 0.35; const salt = Object.entries(p.aq || {}).reduce((t, [id, m]) => t + (id === 'H2O' ? 0 : m * ionMass(id)), 0) / Math.max(1, p.ml); paper.damp = g; paper.salt = (paper.salt ?? 0) * Math.exp(-p.ml / 9) + salt * 0.55 * (1 - Math.exp(-p.ml / 9)); paper.carry = Object.fromEntries(Object.keys(paper.carry || {}).concat(Object.keys(p.aq || {})).map(id => [id, (paper.carry?.[id] || 0) * Math.exp(-p.ml / 9) + ((p.aq?.[id] || 0) / Math.max(1, p.ml)) * (1 - Math.exp(-p.ml / 9))])); }
function takeOrganic(a, ml) { if (!a.c.org) return null; const q = organicPour(a, ml); return { T: q.T, ml: q.ml, aq: q.aq, solid: q.solid, org: { ...q.org, ...(q.crystals || {}) } }; }
function organicPour(a, n) { const k = Math.min(1, n / Math.max(0.01, a.c.ml + sep.solventMl(a.c))); const out = { T: a.c.T, ml: a.c.ml * k, aq: {}, solid: {}, org: {}, crystals: {} }; for (const pool of ['aq', 'solid']) for (const [id, m] of Object.entries(a.c[pool])) { out[pool][id] = m * k; a.c[pool][id] = m * (1 - k); } for (const [id, m] of Object.entries(a.c.org)) { out[a.crystals?.[id] !== undefined ? 'org' : 'org'][id] = m * k; a.c.org[id] = m * (1 - k); } a.c.ml *= 1 - k; const cr = a.crystals || {}; for (const [id, g] of Object.entries(cr)) { const x = Math.min(out.org[id] || 0, g * k); out.crystals[id] = x; out.org[id] -= x; } if (k > 0.99) { a.c = emptyContents(); a.crystals = null; a.look = null; } else if (a.crystals) for (const id of Object.keys(cr)) cr[id] *= 1 - k; return out; }
const hasConc = i => i.look && i.c.ml > 0.2 && (i.c.aq['HSO4-'] || 0) / i.c.ml > 0.012;
const unsafeHeat = i => (i.cap ? 'A stoppered flask on the heat turns into a bomb: the gas in it has nowhere to go. Take the stopper out first.' : W(i).kind === 'volumetric' ? 'A volumetric flask is never heated: the glass swells and its ring stops meaning its volume.' : FLAMMABLE.some(k => (i.c.aq?.[k] || 0) > 0.05 || (i.c.org?.[k] || 0) > 1) && !i.condenser ? 'This vapor burns, and an open flask on the heat lets it out. Fit the condenser, which turns the vapor back to liquid.' : null);

/** Air slowly turns iodide in acid into iodine: 4 I- + 4 H+ + O2 -> 2 I2 + 2 H2O. About a hundredth of it in ten minutes where the acid is 0.1 M. */
function air(i, seconds) { const a = i.c.aq; const acid = (a['H+'] || 0) / Math.max(0.1, i.c.ml) * 1000; if (!(a['I-'] > 1e-5) || acid < 0.01 || i.cap) return; const n = Math.min(a['H+'] * 0.9, a['I-'] * (1 - Math.exp(-seconds * 1.6e-4 * Math.min(0.3, acid)))); a['I-'] -= n; a['H+'] -= n; a['I2(aq)'] = (a['I2(aq)'] || 0) + n / 2; }

/** Time goes by for everything on the bench. */
function pass(s, seconds) {
  s.t += seconds;
  for (const i of Object.values(s.items)) { if (i.bottle || isEmpty(i.c) || ['buret', 'pipet', 'sheet', 'boat', 'plate'].includes(i.ware.split('-')[0]) || i.ware === 'plate') { if (i.ware === 'plate') PLATE.pass(s, i, seconds); continue; } const warm = Math.abs(i.c.T - ROOM) > 0.05 || i.on || s.quick < 0.5 || i.c.ml > 0.0005; if (warm) { if (i.c.org) sep.heat(s, i, seconds); air(i, seconds); look(s, i, seconds); } }
}

/* ------------------------------------------------------------------ reading */

const rawA = (s, i, nm) => absorbanceAt(i.look, nm) + (i.smudge ? 0.06 : 0) + 0.021;
/** What the spectrophotometer shows; over 2 it cannot tell. */
export function absorbance(s, id = 'spectro') { const t = s.tools[id]; const i = under(s, id); if (!i || !i.look) return null; const a = rawA(s, i, t.nm) - (t.blank ? t.blank[t.nm] : 0); return a > 2 ? Infinity : round(a, 3); }
/** The number a buret's or a cylinder's liquid stands at, as an eye level with it reads it. */
export function levelRead(i) { const w = W(i); if (w.down) return round(w.readAt(i.c.ml), 2); if (w.ring && w.kind !== 'sep') return null; return round(i.c.ml, w.nominal <= 10 ? 2 : 1); }
/** Everything a dial or a window shows now: { id, of, label, value, unit, dp }. */
export function displays(s) {
  const out = [];
  for (const t of Object.values(s.tools)) {
    const i = under(s, t.id);
    if (t.kind === 'balance') out.push({ id: t.id, of: i?.id || null, label: 'Balance', value: round((i ? massOf(i) : 0) - t.tare, 3), unit: 'g', dp: 3 });
    if (t.kind === 'spectro') { const a = absorbance(s, t.id); out.push({ id: t.id, of: i?.id || null, label: `Absorbance at ${t.nm} nm`, value: a, unit: '', dp: 3, text: a === null ? '----' : a === Infinity ? 'OVER' : null }); }
    if (t.kind === 'probe') { const q = s.items[t.in]; out.push({ id: t.id, of: t.in, label: 'Thermometer', value: round((q && !isEmpty(q.c) ? q.c.T : ROOM) - 273.15, 1), unit: '°C', dp: 1 }); }
    if (t.kind === 'ph') { const q = s.items[t.in]; out.push({ id: t.id, of: t.in, label: 'pH meter', value: q?.look?.pH !== undefined && q?.look?.pH !== null ? round(q.look.pH, 2) : null, unit: '', dp: 2, text: q?.look?.pH ? null : '----' }); }
    if (t.kind === 'watch') out.push({ id: t.id, of: null, label: 'Clock', value: t.from === null ? 0 : Math.round(s.t - t.from), unit: 's', dp: 0 });
    if (t.kind === 'syringe') out.push({ id: t.id, of: i?.id || null, label: 'Gas syringe', value: round(t.ml, 1), unit: 'mL', dp: 1 });
    if (t.kind === 'paper' && t.read !== null) out.push({ id: t.id, of: t.of, label: 'pH paper', value: t.read, unit: '', dp: 0 });
    if (t.kind === 'melt') out.push({ id: t.id, of: null, label: 'Melting block', value: t.read ? t.read[0] : null, unit: '°C', dp: 0, text: t.read ? `${t.read[0]} to ${t.read[1]}` : '----' });
  }
  return out;
}
export const show = d => (d.text ?? (d.value === null ? '----' : d.value.toFixed(d.dp)));
