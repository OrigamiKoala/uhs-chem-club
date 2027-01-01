/**
 * lab/introduce.js — Each instrument shown once, the first time a student meets it: its name, what it is for, and a pair of hands using it. After that it carries no name.
 *
 * INTROS has one entry a `kindOf` (bench.js): { name, use, bench(), set(h)?, run(h), covers? [other kinds it shows], room? cm over the tallest thing }. `run` works a bench of
 * its own through the same acts as the student's, with the motion between them, so what is shown is what the instrument really does. `Show` plays one; `mount.js` draws it.
 */
import { createBench, act, wareOf } from './bench.js';
import { places, standing, poised, boxes } from './layout.js';
import { onsetTilt } from './gesture.js';
import { perMl } from './reagents.js';

const BLUE = { id: 'i-blue', label: '$\\ce{CuSO4}$', kind: 'bottle', color: [0.3, 0.62, 0.95], perMl: perMl({ 'Cu+2': 0.15, 'SO4-2': 0.15 }) };
const SALT = { id: 'i-salt', label: '$\\ce{NaCl}$', kind: 'jar', scoop: 0.6, solid: 'NaCl(s)' };
const WATER = { id: 'i-water', label: 'Distilled water', kind: 'wash', perMl: perMl({}) };
const glass = (id, ware, x = {}) => ({ id: `i-${id}`, ware, label: '', ...x });
const fill = (h, id, ml, from = 'i-blue') => h.do({ do: 'pour', a: from, b: id, n: ml });

export const INTROS = {
  balance: {
    name: 'Balance', use: 'Shows the mass of whatever stands on it, to $0.001\\ \\mathrm{g}$. Press ZERO with the empty vessel on the pan, and only what you add after that is counted.',
    bench: () => ({ tools: ['balance'], shelf: [SALT], glass: [glass('beaker', 'beaker-100')] }),
    *run(h) { yield* h.put('i-beaker', 'balance'); yield* h.press('balance', 0, { do: 'tare' }); yield* h.pour('i-salt', 'i-beaker', 2.4, 2.2, 'scoop'); }
  },
  boat: {
    name: 'Weighing boat', use: 'A small dish that holds a solid while you weigh it. Then you tip it over a flask, and everything slides in.',
    bench: () => ({ tools: ['balance'], shelf: [SALT], glass: [glass('boat', 'boat'), glass('flask', 'flask-250')] }),
    *run(h) { yield* h.put('i-boat', 'balance'); yield* h.press('balance', 0, { do: 'tare' }); yield* h.pour('i-salt', 'i-boat', 2, 1.8, 'scoop'); yield* h.tip('i-boat', 'i-flask'); }
  },
  pipet: {
    name: 'Pipet', use: 'A glass tube that takes up one exact volume. Dip its tip in a liquid and drag up to fill it to the ring, then carry it over and drag down to let it out.',
    bench: () => ({ shelf: [BLUE], glass: [glass('beaker', 'beaker-100'), glass('pipet', 'pipet-10'), glass('flask', 'flask-250')] }),
    set(h) { fill(h, 'i-beaker', 60); h.lose('i-blue'); },
    *run(h) { yield* h.draw('i-pipet', 'i-beaker', 2); yield* h.rest(0.4); yield* h.drain('i-pipet', 'i-flask', 1.8); yield* h.back('i-pipet'); }
  },
  volumetric: {
    name: 'Volumetric flask', use: 'A flask with one ring on its neck. It holds one exact volume when the lowest point of the liquid\'s curved surface is at the ring. Fill it to there, stopper it and turn it over to mix.',
    bench: () => ({ shelf: [WATER, BLUE], glass: [glass('flask', 'volumetric-100')] }), set(h) { fill(h, 'i-flask', 30); h.lose('i-blue'); },
    *run(h) { const w = wareOf(h.s.items['i-flask']); yield* h.pour('i-water', 'i-flask', w.volumeTo(w.ring) - 30, 2.6); yield* h.turnOver('i-flask'); }
  },
  cylinder: {
    name: 'Graduated cylinder', use: 'Measures a volume to about half a milliliter. Read the scale at the lowest point of the liquid\'s curved surface.',
    bench: () => ({ shelf: [BLUE], glass: [glass('cyl', 'cylinder-50'), glass('beaker', 'beaker-100')] }),
    *run(h) { yield* h.pour('i-blue', 'i-cyl', 30, 2.2); yield* h.rest(0.9); yield* h.pour('i-cyl', 'i-beaker', 30, 1.6); }
  },
  buret: {
    name: 'Buret', use: 'A tall glass tube with a scale down its side and a tap at the bottom. It lets liquid out and shows how much has gone. Drag the tap up for a stream, or click it for one drop.',
    bench: () => ({ shelf: [BLUE], glass: [glass('buret', 'buret-50'), glass('flask', 'flask-250')] }), set(h) { fill(h, 'i-buret', 48); h.lose('i-blue'); }, room: 2,
    *run(h) { yield* h.put('i-flask', 'i-buret'); yield* h.tap('i-buret', 12, 2.6, 0.75); yield* h.rest(0.5); for (let k = 0; k < 3; k++) yield* h.press('i-buret', 'lever', { do: 'tap', n: 0.05 }); }
  },
  conical: {
    name: 'Flask', use: 'Its sloping sides let you swirl hard without losing a drop. Shake it from side to side as you carry it.',
    bench: () => ({ shelf: [BLUE], glass: [glass('flask', 'flask-250')] }),
    *run(h) { yield* h.pour('i-blue', 'i-flask', 70, 1.8); yield* h.swirl('i-flask'); }
  },
  beaker: {
    name: 'Beaker', use: 'For holding, mixing and pouring. Its marks are a rough guide and never a measurement.',
    bench: () => ({ shelf: [BLUE], glass: [glass('beaker', 'beaker-100'), glass('two', 'beaker-100')] }),
    *run(h) { yield* h.pour('i-blue', 'i-beaker', 60, 1.8); yield* h.pour('i-beaker', 'i-two', 30, 1.4); }
  },
  cup: {
    name: 'Foam cup calorimeter', use: 'Foam lets hardly any heat through, so a change in temperature inside comes from the reaction. Keep the lid on.',
    bench: () => ({ shelf: [WATER], glass: [glass('cup', 'cup')] }),
    *run(h) { yield* h.pour('i-water', 'i-cup', 90, 1.8); yield* h.does('lid', 'i-cup'); }
  },
  cuvette: {
    name: 'Cuvette', use: 'A small square tube that light passes straight through. Fill it, then wipe it, because a fingerprint blocks light too.',
    bench: () => ({ shelf: [BLUE], glass: [glass('cell', 'cuvette')] }), room: 20,
    *run(h) { yield* h.pour('i-blue', 'i-cell', 3.5, 1.4); yield* h.rest(0.5); yield* h.does('wipe', 'i-cell'); }
  },
  tube: {
    name: 'Test tube', use: 'For mixing a few milliliters of two liquids and looking at what happens.',
    bench: () => ({ shelf: [BLUE, { id: 'i-base', label: '$\\ce{NaOH}$', kind: 'base', perMl: perMl({ 'Na+': 1, 'OH-': 1 }) }], glass: [glass('tube', 'tube')] }),
    *run(h) { yield* h.pour('i-blue', 'i-tube', 5, 1.4); yield* h.pour('i-base', 'i-tube', 4, 1.4); yield* h.rest(0.8); }
  },
  sep: {
    name: 'Separatory funnel', use: 'Two liquids that do not mix settle into layers here. Open the tap to run off the lower one, and close it where they meet.',
    bench: () => ({ shelf: [BLUE, { id: 'i-ether', label: 'Ether', kind: 'bottle', organic: 'ether' }], glass: [glass('sep', 'sep-125'), glass('beaker', 'beaker-100')] }),
    set(h) { fill(h, 'i-sep', 40); fill(h, 'i-sep', 30, 'i-ether'); h.lose('i-blue'); h.lose('i-ether'); }, room: 2,
    *run(h) { yield* h.put('i-beaker', 'i-sep'); yield* h.tap('i-sep', 38.5, 3.2, 0.8); }
  },
  plate: {
    name: 'Paper strip', use: 'Spots of dye go on a pencil line, and the strip stands in a little solvent. The solvent climbs and carries each dye its own distance.',
    bench: () => ({ shelf: [{ id: 'i-red', label: 'Red 40', kind: 'bottle', color: [0.8, 0.1, 0.15], dyes: { red40: 0.8 }, perMl: perMl({}) }, { id: 'i-water', label: 'Salt water', kind: 'bottle', developer: 'salt', perMl: perMl({ 'Na+': 0.017, 'Cl-': 0.017 }) }], glass: [glass('strip', 'plate', { lanes: [], line: null, front: 0 }), glass('jar', 'developing-jar')] }),
    set(h) { fill(h, 'i-jar', 22, 'i-water'); h.lose('i-water'); h.do({ do: 'line', a: 'i-strip', v: 1 }); },
    *run(h) { yield* h.touch('i-red', 'i-strip', 'spot'); yield* h.put('i-strip', 'i-jar', 'stand'); yield* h.wait(1500, 3); }
  },
  hotplate: {
    name: 'Hot plate', use: 'Heats whatever stands on it. Click the knob for Warm, again for Hot, and once more for Off.',
    bench: () => ({ tools: ['hotplate'], shelf: [WATER], glass: [glass('beaker', 'beaker-250')] }), set(h) { fill(h, 'i-beaker', 90, 'i-water'); h.lose('i-water'); },
    *run(h) { yield* h.put('i-beaker', 'hotplate'); yield* h.press('hotplate', 0, { do: 'heat', v: 1 }); yield* h.press('hotplate', 0, { do: 'heat', v: 2 }); yield* h.wait(900, 2.4); yield* h.press('hotplate', 0, { do: 'heat', v: 0 }); }
  },
  ice: {
    name: 'Ice bath', use: 'Cools what stands in it to near $0\\ ^\\circ\\mathrm{C}$. Give it five minutes.',
    bench: () => ({ tools: ['ice'], shelf: [BLUE], glass: [glass('flask', 'flask-125')] }), set(h) { fill(h, 'i-flask', 50); h.lose('i-blue'); },
    *run(h) { yield* h.put('i-flask', 'ice'); yield* h.wait(300, 1.4); }
  },
  bath: {
    name: 'Warm bath', use: 'Brings what stands in it to one steady temperature and keeps it there.',
    bench: () => ({ tools: ['bath'], shelf: [BLUE], glass: [glass('flask', 'flask-125')] }), set(h) { fill(h, 'i-flask', 50); h.lose('i-blue'); },
    *run(h) { yield* h.put('i-flask', 'bath'); yield* h.wait(300, 1.4); }
  },
  probe: {
    name: 'Thermometer', use: 'Reads to $0.1\\ ^\\circ\\mathrm{C}$. Drag it into a liquid, and drag it out again when you are done.',
    bench: () => ({ tools: ['probe'], shelf: [WATER], glass: [glass('beaker', 'beaker-100')] }), set(h) { fill(h, 'i-beaker', 70, 'i-water'); h.lose('i-water'); h.s.items['i-beaker'].c.T = 318.15; },
    *run(h) { yield* h.dip('probe', 'i-beaker'); yield* h.rest(1); }
  },
  ph: {
    name: 'pH meter', use: 'Reads the pH of a liquid to $0.01$. Drag its probe into the liquid.',
    bench: () => ({ tools: ['ph'], shelf: [{ id: 'i-acid', label: 'Acetic acid', kind: 'acid', perMl: perMl({ CH3COOH: 0.1 }) }], glass: [glass('beaker', 'beaker-100')] }), set(h) { fill(h, 'i-beaker', 70, 'i-acid'); h.lose('i-acid'); },
    *run(h) { yield* h.dip('ph', 'i-beaker'); yield* h.rest(1); }
  },
  paper: {
    name: 'pH paper', use: 'Turns a color that stands for a pH, to the nearest whole number. Touch it to a bottle or a tube.',
    bench: () => ({ tools: ['paper'], shelf: [{ id: 'i-acid', label: '$\\ce{HCl}$', kind: 'acid', perMl: perMl({ 'H+': 0.1, 'Cl-': 0.1 }) }], glass: [] }),
    *run(h) { yield* h.touch('paper', 'i-acid', 'dip'); yield* h.rest(1); }
  },
  watch: {
    name: 'Clock', use: 'Counts seconds. Press the button on top as you mix, and time runs on by itself or by the keys beside it.',
    bench: () => ({ tools: ['watch'], shelf: [], glass: [] }),
    *run(h) { yield* h.press('watch', 0, { do: 'start' }); yield* h.wait(10, 2.5); }
  },
  filter: {
    name: 'Vacuum filter', covers: ['sheet'], use: 'Lay a filter paper in the funnel, then pour. Suction pulls the liquid through, and the paper keeps the solid.',
    bench: () => ({ tools: ['filter'], shelf: [WATER, { id: 'i-chalk', label: '$\\ce{CaCO3}$', kind: 'jar', scoop: 0.5, solid: 'CaCO3(s)', rgb: [0.95, 0.95, 0.93] }], glass: [glass('sheet', 'sheet'), glass('beaker', 'beaker-100')] }),
    set(h) { fill(h, 'i-beaker', 50, 'i-water'); h.do({ do: 'scoop', a: 'i-chalk', b: 'i-beaker', n: 1.5 }); h.do({ do: 'swirl', a: 'i-beaker' }); h.lose('i-water'); h.lose('i-chalk'); },
    *run(h) { yield* h.put('i-sheet', 'filter'); yield* h.pour('i-beaker', 'filter', 50, 2.4, 'filter'); }
  },
  oven: {
    name: 'Drying oven', use: 'Drives water off a solid. Dry it, weigh it, and dry it again until the mass stops changing.',
    bench: () => ({ tools: ['oven'], shelf: [{ id: 'i-chalk', label: '$\\ce{CaCO3}$', kind: 'jar', scoop: 0.5, solid: 'CaCO3(s)', rgb: [0.95, 0.95, 0.93] }], glass: [glass('sheet', 'sheet')] }),
    set(h) { h.do({ do: 'scoop', a: 'i-chalk', b: 'i-sheet', n: 1.2 }); h.s.items['i-sheet'].damp = 0.4; h.lose('i-chalk'); },
    *run(h) { yield* h.put('i-sheet', 'oven'); yield* h.does('dry', 'oven', { n: 15 }); yield* h.rest(0.8); yield* h.back('i-sheet'); }
  },
  syringe: {
    name: 'Gas syringe', use: 'Catches the gas from a stoppered flask and shows its volume. The side tube tips the acid in once everything is sealed.',
    bench: () => ({ tools: ['syringe'], shelf: [{ id: 'i-acid', label: '$\\ce{HCl}$', kind: 'acid', perMl: perMl({ 'H+': 1, 'Cl-': 1 }) }, { id: 'i-soda', label: '$\\ce{Na2CO3}$', kind: 'jar', solid: 'Na2CO3(s)', scoop: 0.1 }], glass: [glass('flask', 'flask-125')] }),
    set(h) { h.do({ do: 'scoop', a: 'i-soda', b: 'i-flask', n: 0.25 }); h.do({ do: 'vial', a: 'i-acid', b: 'syringe' }); h.lose('i-acid'); h.lose('i-soda'); },
    *run(h) { yield* h.put('i-flask', 'syringe'); yield* h.does('tipvial', 'syringe'); yield* h.rest(1); }
  },
  melt: {
    name: 'Melting block', use: 'Heats a few dry crystals slowly and shows where melting starts and ends. A pure solid melts over a narrow range.',
    bench: () => ({ tools: ['melt'], shelf: [{ id: 'i-acid', label: 'Benzoic acid', kind: 'jar', scoop: 0.5, organic: 'benzoic', rgb: [0.95, 0.95, 0.94] }], glass: [glass('sheet', 'sheet')] }),
    set(h) { h.do({ do: 'scoop', a: 'i-acid', b: 'i-sheet', n: 0.6 }); h.lose('i-acid'); },
    *run(h) { yield* h.touch('i-sheet', 'melt', 'load'); yield* h.does('melt', 'melt'); yield* h.rest(1); }
  },
  spectro: {
    name: 'Spectrophotometer', use: 'Sends one color of light through a cuvette and reads how much is absorbed. Zero it with the blank first, then put in your sample.',
    bench: () => ({ tools: [{ kind: 'spectro', nm: 590 }], shelf: [WATER, { ...BLUE, perMl: perMl({ 'Cu+2': 0.15, 'SO4-2': 0.15 }) }], glass: [glass('blank', 'cuvette'), glass('cell', 'cuvette')] }),
    set(h) { fill(h, 'i-blank', 3.5, 'i-water'); fill(h, 'i-cell', 3.5); for (const q of ['i-blank', 'i-cell']) h.do({ do: 'wipe', a: q }); h.lose('i-water'); h.lose('i-blue'); },
    *run(h) { yield* h.put('i-blank', 'spectro'); yield* h.press('spectro', 0, { do: 'blank' }); yield* h.back('i-blank'); yield* h.put('i-cell', 'spectro'); yield* h.rest(0.5); for (let k = 0; k < 3; k++) yield* h.press('spectro', 2, { do: 'nm', n: 10 }); }
  }
};

const ease = k => k * k * (3 - 2 * k); const mix = (a, b, k) => a + (b - a) * k;

/** One instrument being shown: a bench, a hand on it, and a script that moves both. */
export class Show {
  /** @param {string} kind @param {{ narrow?: boolean, calm?: boolean }} [how] calm: no gliding, each pose held, played once */
  constructor(kind, { narrow = false, calm = false } = {}) {
    this.kind = kind; this.def = INTROS[kind]; this.calm = calm; this.s = createBench({ tools: [], shelf: [], glass: [], ...this.def.bench() }, 7); this.def.set?.(this); this.start = this.s; this.L = places(this.s, narrow, true); this.plays = 0;
    this.subject = this.s.tools[kind] ? kind : Object.values(this.s.items).find(i => !i.bottle && (wareOf(i).kind === kind || i.ware === kind))?.id; this.again();
  }
  again() { this.s = this.start; this.hand = { held: null, over: null, tilt: 0, at: null, taps: {}, point: [this.subject] }; this.finger = null; this.naming = true; this.over = false; this.flow = null; this.it = this.script(); this.it.next(); }
  /** What the eye has to take in: { x, y, w, h } in centimeters. */
  frame() { const all = boxes(this.s, this.L, {}); const x0 = Math.min(...all.map(b => b.x - b.w)) - 9; const x1 = Math.max(...all.map(b => b.x + b.w)) + 9; const top = Math.max(...all.map(b => b.y + b.h)) + (this.def.room ?? 13); return { x: (x0 + x1) / 2, y: (top - 7) / 2, w: x1 - x0, h: top + 7 }; }
  step(dt) { if (this.over) { if (!this.calm && (this.left -= dt) <= 0) this.again(); return; } if (this.it.next(Math.min(0.1, dt)).done) { this.over = true; this.left = 2.2; this.plays++; this.finger = null; } }
  *script() { yield* this.rest(1.5); this.naming = false; this.hand.point = []; yield* this.def.run(this); this.hand.held = null; this.hand.at = null; yield* this.rest(0.6); }

  do(action) { this.s = act(this.s, action); if (this.s.moved) this.flow = this.s.moved; return this.s; }
  lose(id) { const s = structuredClone(this.s); delete s.items[id]; this.s = s; }
  /** Runs `f` with how far along it is, 0 to 1, for so many seconds. */
  *span(seconds, f) { let t = 0; if (this.calm) { f(1); while (t < 0.7) t += yield; return; } while (t < seconds) { t += yield; f(Math.min(1, t / seconds)); } }
  *rest(seconds) { yield* this.span(seconds, () => {}); }
  *to(want, seconds = 0.9, lift = 5) { const from = { ...this.hand.at }; yield* this.span(seconds, k => { const e = ease(k); for (const q of ['x', 'y', 'z', 'tilt']) this.hand.at[q] = mix(from[q] || 0, want[q] || 0, e); this.hand.at.y += Math.sin(Math.PI * e) * lift; this.grasp(true); }); }
  take(a) { const home = this.s.items[a] ? standing(this.s, this.L, a, {}) : { ...this.L.ids[a] }; this.hand.held = a; this.hand.at = { x: home.x, y: home.y, z: home.z, tilt: 0 }; }
  /** The finger on what is carried; `up` centimeters over its middle, for a drag up or down. */
  grasp(down, up = 0) { const p = this.hand.at; const i = this.s.items[this.hand.held]; const h = (i ? wareOf(i).h : 14) * 0.5; this.finger = { x: p.x - Math.sin(p.tilt || 0) * h, y: p.y + Math.cos(p.tilt || 0) * h + up, z: p.z + 2, down }; }
  *hover(a, b) { if (this.hand.held !== a) this.take(a); yield* this.to({ ...poised(this.s, this.L, a, b, 0), tilt: 0 }); this.hand.over = b; }
  *pour(a, b, amount, seconds, verb = 'pour') {
    yield* this.hover(a, b); const pose = t => { this.hand.tilt = t; this.hand.at = { ...poised(this.s, this.L, a, b, t), tilt: t }; this.grasp(true, t * 4); }; const A = () => this.s.items[a]; const dry = ['scoop'].includes(verb); const on = () => (dry ? 0.85 : A().kind === 'wash' ? 0.55 : onsetTilt(A()) + 0.05);
    const first = on(); let was = 0; let now = first; yield* this.span(0.6, k => pose(first * ease(k))); yield* this.span(seconds, k => { if ((k - was) * amount > (dry ? 0.08 : 0.25) || k === 1) { const all = k === 1 && !A().bottle && verb !== 'pour'; this.do({ do: verb, a, b, n: all ? 1e3 : (k - was) * amount }); was = k; } now += (on() - now) * 0.2; pose(now); });
    const last = now; yield* this.span(0.45, k => pose(last * (1 - ease(k)))); this.hand.over = null; yield* this.back(a);
  }
  *tip(a, b) { yield* this.home(a); yield* this.hover(a, b); const pose = t => { this.hand.tilt = t; this.hand.at = { ...poised(this.s, this.L, a, b, t), tilt: t }; this.grasp(true, t * 4); }; yield* this.span(0.8, k => pose(1.15 * ease(k))); this.do({ do: 'tip', a, b }); yield* this.rest(0.6); yield* this.span(0.5, k => pose(1.15 * (1 - ease(k)))); this.hand.over = null; yield* this.back(a); }
  /** Lifted off whatever it stands on, and still in the hand. */
  *home(a) { this.take(a); if (this.s.items[a]?.on) { const at = { ...this.hand.at }; this.do({ do: 'home', a }); this.hand.at = at; } }
  *put(a, b, verb = 'put') { if (this.hand.held !== a) this.take(a); const next = act(this.s, { do: verb, a, b }); yield* this.to({ ...standing(next, this.L, a, {}), tilt: 0 }, 1, 8); this.s = next; this.let(); yield* this.rest(0.35); }
  let() { this.hand = { ...this.hand, held: null, over: null, at: null, tilt: 0 }; if (this.finger) this.finger.down = false; }
  *back(a) { const i = this.s.items[a]; if (this.hand.held !== a) yield* this.home(a); const p = i ? { ...this.L.ids[a] } : this.L.ids[a]; yield* this.to({ x: p.x, y: p.y, z: p.z, tilt: 0 }, 0.8, 3); this.let(); }
  *draw(a, b, seconds) { yield* this.hover(a, b); const v = wareOf(this.s.items[a]).nominal; let was = 0; yield* this.span(seconds, k => { if (k - was > 0.04 || k === 1) { this.do({ do: 'draw', a, b, n: k === 1 ? 1e3 : (k - was) * v }); was = k; } const w = poised(this.s, this.L, a, b, 0); this.hand.at.y = mix(this.hand.at.y, w.y, 0.2); this.grasp(true, k * 7); }); this.hand.over = null; }
  *drain(a, b, seconds) { yield* this.hover(a, b); const v = this.s.items[a].c.ml; let was = 0; yield* this.span(seconds, k => { if (k - was > 0.04 || k === 1) { this.do({ do: 'drain', a, b, n: k === 1 ? 1e3 : (k - was) * v }); was = k; } const w = poised(this.s, this.L, a, b, 0); this.hand.at.y = mix(this.hand.at.y, w.y, 0.12); this.grasp(true, -k * 7); }); this.hand.over = null; }
  *dip(tool, b) { this.take(tool); const p = standing(this.s, this.L, b, {}); yield* this.to({ x: p.x, y: p.y + 1.5, z: p.z, tilt: 0 }, 1.1, 12); this.do({ do: 'dip', a: tool, b }); this.let(); yield* this.rest(0.5); }
  /** Carried to a thing, touched to it, and brought back. */
  *touch(a, b, verb) { const B = this.s.items[b]; const p = this.L.ids[b]; if (B && this.s.items[a]) yield* this.hover(a, b); else { this.take(a); yield* this.to({ x: p.x + (B ? 0 : 3), y: p.y + (B ? wareOf(B).h + 1 : 8), z: p.z + 3, tilt: 0 }, 1, 6); } this.do({ do: verb, a, b }); yield* this.rest(0.5); this.hand.over = null; yield* this.back(a); }
  *swirl(a) { this.take(a); const p = { ...this.hand.at }; yield* this.to({ ...p, y: p.y + 4 }, 0.5, 0); let n = 0; yield* this.span(1.6, k => { this.hand.at.x = p.x + Math.sin(k * Math.PI * 8) * 2.6 * (1 - k * 0.3); this.grasp(true); if (k > 0.3 * (n + 1)) { n++; this.do({ do: 'swirl', a }); } }); yield* this.back(a); }
  *turnOver(a) { this.take(a); const p = { ...this.hand.at }; const h = wareOf(this.s.items[a]).h; yield* this.to({ ...p, y: p.y + 6 }, 0.5, 0); yield* this.span(2.2, k => { const t = (1 - Math.cos(k * Math.PI * 2)) / 2 * Math.PI; this.hand.at = { x: p.x + Math.sin(t) * h / 2, y: p.y + 6 + (1 - Math.cos(t)) * h / 2, z: p.z, tilt: t }; this.grasp(true); }); this.do({ do: 'invert', a }); yield* this.back(a); }
  /** A key, a knob or a lever on the thing itself. */
  *press(id, n, action) { this.hand.held = null; this.finger = { on: id, control: n, down: false }; yield* this.rest(0.5); this.finger.down = true; yield* this.rest(0.14); this.do({ ...action, a: id }); yield* this.rest(0.22); if (this.finger) this.finger.down = false; yield* this.rest(0.35); }
  *tap(a, ml, seconds, open) { this.finger = { on: a, control: 'lever', down: false, up: 0 }; yield* this.rest(0.5); this.finger.down = true; const turn = v => { this.hand.taps = { [a]: v }; this.finger.up = v * 6; }; yield* this.span(0.5, k => turn(open * k)); let was = 0; yield* this.span(seconds, k => { if (k - was > 0.03 || k === 1) { this.do({ do: 'tap', a, n: (k - was) * ml }); was = k; } }); yield* this.span(0.3, k => turn(open * (1 - k))); this.hand.taps = {}; this.finger.down = false; yield* this.rest(0.3); }
  /** An act that has a key of its own beside the thing. */
  *does(verb, a, x = {}) { const q = this.L.ids[a]; this.hand.point = [a]; this.finger = { x: q.x + q.half + 2, y: q.y + q.h * 0.5, z: q.z + 3, down: false }; yield* this.rest(0.5); this.finger.down = true; yield* this.rest(0.2); this.do({ do: verb, a, ...x }); this.finger.down = false; yield* this.rest(0.7); this.hand.point = []; }
  *wait(seconds, shown) { const n = 20; let did = 0; this.finger = null; yield* this.span(shown, k => { while (did < Math.floor(k * n)) { did++; this.do({ do: 'wait', n: seconds / n }); } }); }
}

/** The kinds on a bench that have not been shown yet, in the order they stand, each with what it covers taken out. */
export function unseen(list, met) { const kinds = [...new Set(list)].filter(k => INTROS[k] && !met.has(k)); return kinds; }
export const nameOfKind = k => INTROS[k]?.name || '';
