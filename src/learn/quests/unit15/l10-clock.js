/** L10 — The orders and the activation energy of the iodine clock. Four runs that differ in one thing at a time. A printed procedure. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l06-rate', 'unit11/q7-orders'];
const R = 8.314; const order = (r, k) => Math.log(r[k] / r.ta) / Math.log(2); const ea = r => R * Math.log(r.ta / r.td) / (1 / (r.Ta + 273.15) - 1 / (r.Td + 273.15)) / 1000;
const total = (c, re) => Object.entries(c.aq).reduce((t, [k, v]) => t + (re.test(k) ? v * (k === 'I3-' || k === 'starch_I3' ? 3 : k === 'I2(aq)' ? 2 : 1) : 0), 0); const persulfate = c => (c.aq['S2O8-2'] || 0);
const blue = s => { const k = s.items.mix.look; return Boolean(k) && k.rgb[1] < 0.35; };
const should = (iodide, per) => s => { const c = s.items.mix.c; const i = total(c, /^(I-|I3-|I2\(aq\)|starch_I3)$/) * 1000; const p = persulfate(c) * 1000; return !blue(s) ? 'The flask has not changed yet.' : s.tools.watch.from === null ? 'The clock was not running.' : Math.abs(i / iodide - 1) > 0.1 ? 'The amount of iodide is not the one this run calls for. Look at the table in the procedure and mix it again.' : p < per * 0.9 - 0.12 || p > per * 1.1 ? 'The amount of persulfate is not the one this run calls for. Look at the table in the procedure and mix it again.' : Math.abs(c.ml - 51) > 2.5 ? 'The runs must all have the same total volume, about $51\\ \\mathrm{mL}$. Make up what you leave out with the salt solution.' : null; };
const clock = s => (s.tools.watch.from === null ? null : Math.round(s.t - s.tools.watch.from));
const row = (id, label, i, p) => ({ id, label, unit: '\\mathrm{s}', dp: 0, from: 'watch', check: should(i, p) });

export const LAB = {
  id: 'l10-clock', guide: 'procedure', sample: seed => ({ T: new Draw(seed).between(38, 42, 1) }),
  bench: p => ({
    quick: 0.05, tools: [{ kind: 'watch', watch: 'Wait for the change', of: 'mix' }, { kind: 'bath', T: p.T + 273.15 }, 'probe'],
    shelf: ['water', { id: 'ki', kind: 'bottle', solid: undefined, label: '$\\ce{KI}$, $0.200\\ \\mathrm{M}$', perMl: perMl({ 'K+': 0.2, 'I-': 0.2 }) }, { id: 'thio', label: '$\\ce{Na2S2O3}$, $0.0200\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'Na+': 0.04, 'S2O3-2': 0.02 }) }, { id: 'per', label: '$\\ce{(NH4)2S2O8}$, $0.100\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'NH4+': 0.2, 'S2O8-2': 0.1 }) }, { id: 'salt', label: '$\\ce{KNO3}$, $0.20\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'K+': 0.2, 'NO3-': 0.2 }) }, { id: 'starch', label: 'Starch', kind: 'bottle', ware: 'bottle', perMl: { ...perMl({}), starch: 1e-4 } }],
    glass: [{ id: 'cyl', ware: 'cylinder-50', label: 'Large cylinder' }, { id: 'small', ware: 'cylinder-10', label: 'Small cylinder' }, { id: 'mix', ware: 'flask-125', label: 'Flask' }, { id: 'beaker', ware: 'beaker-50', label: 'Beaker' }]
  }),
  rows: [row('ta', 'Run A: time to blue', 4, 2), { id: 'Ta', label: 'Run A: temperature', unit: '^\\circ\\mathrm{C}', dp: 1, from: 'probe', check: s => (s.tools.probe.in !== 'mix' ? 'Put the thermometer in the flask.' : null) }, row('tb', 'Run B: time to blue', 2, 2), row('tc', 'Run C: time to blue', 4, 1),
    { ...row('td', 'Run D: time to blue', 4, 2) }, { id: 'Td', label: 'Run D: temperature', unit: '^\\circ\\mathrm{C}', dp: 1, from: 'probe', check: (s, v) => (s.tools.probe.in !== 'mix' ? 'Put the thermometer in the flask.' : v < 30 ? 'Run D has to happen in the warm bath. Warm both liquids in it before you mix them.' : null) }],
  steps: [
    { say: 'In the flask, mix the iodide, $10.0\\ \\mathrm{mL}$ of $\\ce{Na2S2O3}$ and $1\\ \\mathrm{mL}$ of starch. Measure the persulfate into the beaker. Make up each missing volume with $\\ce{KNO3}$ so that every run has the same total. Runs **A** and **D**: $20.0\\ \\mathrm{mL}$ $\\ce{KI}$, $20.0\\ \\mathrm{mL}$ $\\ce{(NH4)2S2O8}$. Run **B**: $10.0$ and $20.0$. Run **C**: $20.0$ and $10.0$.', done: () => true },
    { say: 'Pour the beaker into the flask, start the clock at once and swirl.', done: () => true }, { say: 'Wait for the change. Record the time, and the temperature for runs A and D.', done: () => true }, { say: 'Wash the flask and the beaker between runs.', done: () => true },
    { say: 'For run D, stand the flask and the beaker in the warm bath for ten minutes before you mix them, and leave the flask in the bath.', done: () => true }
  ],
  quality: r => (r.tb / r.ta < 1.6 || r.tc / r.ta < 1.6 ? 'Halving a reactant should have slowed the clock by more than that. Was the same total volume kept, and was the clock started at the mixing?' : r.td >= r.ta * 0.8 ? 'Run D was warm, and yet no faster. Warm both liquids before you mix them.' : null),
  derived: [['ta', 'A'], ['tb', 'B'], ['tc', 'C'], ['td', 'D']].map(([k, n]) => ({ label: `Rate, run ${n}, M/s`, show: r => (r[k] ? (2e-4 / 0.102 / r[k]).toExponential(2) : '') })),
  calc: [
    { id: 'm', label: 'Order in $\\ce{I-}$', options: [{ id: '0', label: 'Zero' }, { id: '1', label: 'One' }, { id: '2', label: 'Two' }], answer: r => String(Math.round(order(r, 'tb'))), miss: 'Set run B beside run A: iodide was halved. See what that did to the rate, which is one over the time.' },
    { id: 'n', label: 'Rate of run A divided by rate of run C', answer: r => r.tc / r.ta, tol: 0.03, slips: (v, want) => (Math.abs(v * want - 1) < 0.04 ? 'That is the other way up. The rate is largest where the time is shortest.' : null) },
    { id: 'ea', label: 'Activation energy', unit: '\\mathrm{kJ/mol}', answer: ea, tol: 0.03, slips: (v, want) => (Math.abs(v / -want - 1) < 0.05 ? 'The size is right and the sign is not. An activation energy is never negative here.' : null) }
  ],
  result: ea, truth: () => 52, truthLabel: 'Accepted value', resultLabel: 'Activation energy', resultUnit: '\\mathrm{kJ/mol}', dp: 1,
  /** `fault`: the clock of the warm run started ten seconds after the mixing. */
  *run(h, { fault = false } = {}) {
    for (const [k, ki, per] of [['a', 20, 20], ['b', 10, 20], ['c', 20, 10], ['d', 20, 20]]) {
      for (const id of ['mix', 'beaker', 'cyl', 'small']) { if (h.item(id).on) h.key('home', id); if (h.item(id).c.ml > 0.01) h.key('rinse', id); h.item(id).film = null; } yield;
      yield* h.fillTo('ki', 'cyl', ki); if (ki < 20) yield* h.fillTo('salt', 'cyl', 20); h.key('pour', 'cyl', 'mix', { n: 1e3 }); yield; yield* h.fillTo('thio', 'small', 10); h.key('pour', 'small', 'mix', { n: 1e3 }); yield; h.item('cyl').film = null; yield* h.pour('starch', 'mix', 1); yield* h.fillTo('per', 'cyl', per); if (per < 20) yield* h.fillTo('salt', 'cyl', 20); h.key('pour', 'cyl', 'beaker', { n: 1e3 }); yield;
      if (k === 'd') { yield* h.put('mix', 'bath'); yield* h.put('beaker', 'bath'); yield* h.wait(900); } h.key('pour', 'beaker', 'mix', { n: 1e3 }); if (fault && k === 'd') yield* h.wait(10); h.key('start', 'watch'); h.key('swirl', 'mix'); yield; h.key('watch', 'watch'); yield; h.record(`t${k}`); if (k === 'a' || k === 'd') { if (h.s.tools.probe.in !== 'mix') h.key('dip', 'probe', 'mix'); h.record(k === 'a' ? 'Ta' : 'Td'); }
    }
  }
};
void clock;
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: two clear liquids are mixed and stay clear, then turn blue all at once, so what was happening while they were clear?', facts: '$\\ce{S2O8^2- + 2I- -> 2SO4^2- + I2}$ is slow. $\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$ is very fast. Starch turns blue with $\\ce{I2}$. The question for this lab is the order in each reactant of the slow step, and its activation energy.',
    options: [{ id: 'nothing', label: 'Nothing was reacting yet' }, { id: 'used', label: 'Iodine was made and used up at once' }, { id: 'slow', label: 'The starch was slow to dissolve' }],
    hints: ['Look at what the thiosulfate does to iodine.', 'Compare how fast iodine is made with how fast it is taken away.', 'If thiosulfate runs out, the next iodine has nothing to meet but starch.'], reward: { text: 'Your guess is kept. The time to blue is the time it takes to use up the thiosulfate.' }
  },
  {
    kind: 'do', title: 'Four runs', prompt: 'How long does each of the four mixtures take to turn blue?',
    hints: ['Look at what is halved in runs B and C, and at what fills its place.', 'Compare each run with run A, where nothing was halved.', 'If the total volume stays the same, halving a volume halves that one concentration and no other.'], reward: { text: 'The blue came when the same small amount of thiosulfate ran out, so each time measures a rate: the shorter the time, the faster the reaction.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What are the order in iodide, the effect of persulfate, and the activation energy?', facts: 'Every run made the same amount of iodine before it turned blue, so rate $\\propto 1/t$. For the energy, $\\ln\\dfrac{k_D}{k_A} = \\dfrac{E_a}{R}\\left(\\dfrac{1}{T_A} - \\dfrac{1}{T_D}\\right)$ with $R = 8.314\\ \\mathrm{J/(mol\\cdot K)}$ and $T$ in kelvins.',
    hints: ['Look at runs A and B for iodide, and at A and C for persulfate.', 'Compare the ratio of the rates with the ratio of the concentrations.', 'The concentrations in A and D are the same, so the ratio of their rates is the ratio of their constants.'],
    reward: { text: 'Halving either reactant halved the rate, so the slow step is first order in each. Warming by about fifteen degrees more than doubled it.', math: r => ({ find: 'the activation energy from runs A and D', steps: [
      { tex: `\\frac{\\text{rate}_A}{\\text{rate}_B} = \\frac{t_B}{t_A} = \\frac{${r.tb.toFixed(0)}}{${r.ta.toFixed(0)}} = ${(r.tb / r.ta).toFixed(2)} \\approx 2^1`, say: 'Halving iodide halved the rate, so the order is one, and persulfate behaves the same.' },
      { tex: `\\ln\\frac{k_D}{k_A} = \\ln\\frac{${r.ta.toFixed(0)}}{${r.td.toFixed(0)}} = ${Math.log(r.ta / r.td).toFixed(3)}`, say: 'The rates differ only through the constants, and the rate is one over the time.' },
      { tex: `\\frac{1}{${(r.Ta + 273.15).toFixed(1)}} - \\frac{1}{${(r.Td + 273.15).toFixed(1)}} = ${((1 / (r.Ta + 273.15) - 1 / (r.Td + 273.15)) * 1e4).toFixed(3)}\\times10^{-4}\\ \\mathrm{K^{-1}}`, say: 'Both temperatures go in as kelvins.' },
      { tex: `E_a = \\frac{8.314\\times${Math.log(r.ta / r.td).toFixed(3)}}{${((1 / (r.Ta + 273.15) - 1 / (r.Td + 273.15)) * 1e4).toFixed(3)}\\times10^{-4}} = \\hl{${ea(r).toFixed(1)}\\ \\mathrm{kJ/mol}}`, say: 'Rearranged for the energy, and turned from joules to kilojoules.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'high', prompt: 'If the clock of the warm run starts ten seconds late, how does the activation energy come out?', miss: 'The run says otherwise. Ask what a time that is too short says about the warm rate, and what that does to the gap between the two rates.',
    hints: ['Look at the warm time in the two runs.', 'Compare the ratio of the rates with and without the ten seconds.', 'If warming seems to speed the reaction more than it did, the barrier seems higher.'], reward: { text: 'A time that is too short makes the warm run look faster than it was. Temperature then seems to matter more, and the energy comes out too high.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your activation energy from the accepted value, as a percent of it?',
    hints: ['Look at the two energies in the table above.', 'Compare their difference with the accepted value.', 'Divide the difference by the accepted value, then multiply by 100.'], reward: { text: 'Two temperatures give a fair estimate. Five or six, and a line through $\\ln k$ against $1/T$, would give a better one.' }
  }
];
export const DEBRIEF = 'You timed four mixtures that differed in one thing at a time, and read two orders and an activation energy from how long each stayed clear.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
