/** L6 — What is the order as crystal violet fades in base? Absorbance logged over time, three plots, then a second run with a base the student chooses. A step list. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';
import { line, plots } from '../../lab/plot.js';

export const BUILDS_ON = ['unit15/l02-color', 'unit11/q3-time'];
const DYE = 1.5e-5; const good = run => (run || []).filter(p => p[1] > 0.03 && p[1] < 1.9); const rate = run => -line(good(run).map(([t, a]) => [t, Math.log(a)])).m;
const r2 = (run, f) => line(good(run).map(([t, a]) => [t, f(a)])).r2; const kOf = r => (rate(r.a) / 0.02 + rate(r.b) / r.strong) / 2;
const mixed = s => { const q = s.items.cell.c; const ml = Math.max(0.1, q.ml); return { dye: ((q.aq['C25H30N3+'] || 0) + (q.aq.C25H31N3O || 0)) / ml * 1000, na: (q.aq['Na+'] || 0) / ml * 1000 }; };
const ready = (s, first) => { const m = mixed(s); return s.tools.spectro.nm !== 590 ? 'This dye absorbs most at $590\\ \\mathrm{nm}$. Turn the instrument there, set the zero again, and log a fresh run.' : Math.abs(m.dye / (DYE / 2) - 1) > 0.12 ? 'The dye should be diluted to half by an equal volume of base. Mix $10.0\\ \\mathrm{mL}$ of each.' : first && Math.abs(m.na / 0.02 - 1) > 0.12 ? 'The first run uses the $0.0400\\ \\mathrm{M}$ base, which the dye dilutes to $0.0200\\ \\mathrm{M}$.' : null; };

export const LAB = {
  id: 'l06-rate', guide: 'list', sample: seed => ({ seed: new Draw(seed).between(0, 1) }),
  bench: () => ({
    quick: 0.5, tools: [{ kind: 'spectro', nm: 590, log: 30, points: 12 }, 'watch'],
    shelf: ['water', { id: 'dye', label: 'Crystal violet, $1.5\\times10^{-5}\\ \\mathrm{M}$', kind: 'bottle', color: [0.42, 0.2, 0.72], perMl: perMl({ 'C25H30N3+': DYE, 'Cl-': DYE }) }, { id: 'base1', label: '$\\ce{NaOH}$, $0.0400\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ 'Na+': 0.04, 'OH-': 0.04 }) }, { id: 'base2', label: '$\\ce{NaOH}$, $0.0800\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ 'Na+': 0.08, 'OH-': 0.08 }) }, { id: 'base3', label: '$\\ce{NaOH}$, $3.00\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ 'Na+': 3, 'OH-': 3 }) }],
    glass: [{ id: 'cyl1', ware: 'cylinder-10', label: 'Cylinder for dye' }, { id: 'cyl2', ware: 'cylinder-10', label: 'Cylinder for base' }, { id: 'beaker', ware: 'beaker-50', label: 'Beaker' }, { id: 'cell', ware: 'cuvette', label: 'Cuvette' }]
  }),
  rows: [
    { id: 'a', label: 'Run 1: absorbance over time', dp: 0, get: s => s.tools.spectro.trace, check: s => ready(s, true) },
    { id: 'b', label: 'Run 2: absorbance over time', dp: 0, get: s => s.tools.spectro.trace, check: (s, v, p, r) => ready(s, false) || (!r.a ? 'Record run 1 first.' : JSON.stringify(r.a) === JSON.stringify(v) ? 'That is run 1 again. Mix a new run first.' : null) },
    { id: 'strong', label: 'Run 2: $[\\ce{OH-}]$ after mixing', unit: '\\mathrm{M}', dp: 4, get: s => Math.round(mixed(s).na * 1e4) / 1e4, check: (s, v) => (v < 0.005 ? 'There is no base in the cuvette.' : null) }
  ],
  steps: [
    { say: 'Fill the cuvette with water, wipe it, put it in the instrument at $590\\ \\mathrm{nm}$ and press its zero key.', done: s => Boolean(s.tools.spectro.blank) },
    { say: 'Measure $10.0\\ \\mathrm{mL}$ of the dye and $10.0\\ \\mathrm{mL}$ of the $0.0400\\ \\mathrm{M}$ base in the two cylinders.', done: (s, r) => s.items.cyl1.c.ml > 9.5 || Boolean(r.a) },
    { say: 'Pour both into the beaker, start the clock at once, and swirl.', done: (s, r) => s.tools.watch.from !== null || Boolean(r.a) },
    { say: 'Fill the washed cuvette from the beaker, wipe it, put it in, and log the run. Record it.', done: (s, r) => Boolean(r.a) },
    { say: 'Wash everything and do it again with the base you choose. Record the run and its $[\\ce{OH-}]$.', done: (s, r) => Boolean(r.b) && r.strong > 0 }
  ],
  quality: r => (r.strong > 1 ? 'At that strength the color is gone before the cuvette is in the instrument, so there is no curve to read. Choose a weaker base for run 2.' : Math.abs(r.strong / 0.02 - 1) < 0.2 ? 'Both runs used the same $[\\ce{OH-}]$, so they cannot show what $\\ce{OH-}$ does. Choose another base for run 2.' : null),
  plots: (host, r, here) => plots(host, here.kind === 'do' ? [{ name: 'Absorbance over time', x: '$t$ in $\\mathrm{s}$', y: '$A$', sets: [{ points: r.a || [] }, { points: r.b || [], color: '#8fb8d8' }] }] : [
    { name: 'Absorbance over time', x: '$t$ in $\\mathrm{s}$', y: '$A$', sets: [{ points: good(r.a), fit: true }] }, { name: 'Log of absorbance over time', x: '$t$ in $\\mathrm{s}$', y: '$\\ln A$', sets: [{ points: good(r.a).map(([t, a]) => [t, Math.log(a)]), fit: true }, { points: good(r.b).map(([t, a]) => [t, Math.log(a)]), fit: true, color: '#8fb8d8' }] }, { name: 'One over absorbance over time', x: '$t$ in $\\mathrm{s}$', y: '$1/A$', sets: [{ points: good(r.a).map(([t, a]) => [t, 1 / a]), fit: true }] }]),
  calc: [
    { id: 'order', label: 'Order in the dye, from the plot that is straight', options: [{ id: 'zero', label: 'Zero' }, { id: 'first', label: 'First' }, { id: 'second', label: 'Second' }], answer: 'first', miss: 'Lay a ruler along the three plots of run 1. Two of them bend away from the line, and one does not.' },
    { id: 'ka', label: 'Size of the slope of $\\ln A$, run 1', unit: '\\mathrm{s^{-1}}', answer: r => rate(r.a), tol: 0.06 }, { id: 'kb', label: 'Size of the slope of $\\ln A$, run 2', unit: '\\mathrm{s^{-1}}', answer: r => rate(r.b), tol: 0.06 },
    { id: 'k', label: 'Rate constant $k$', unit: '\\mathrm{M^{-1}\\,s^{-1}}', answer: kOf, tol: 0.06, slips: (v, want, r) => (Math.abs(v / rate(r.a) - 1) < 0.05 ? 'That slope still has $[\\ce{OH-}]$ folded into it. Divide it out.' : null) }
  ],
  result: kOf, truth: () => 0.141, truthLabel: 'Accepted value in this much salt', resultLabel: 'Rate constant', resultUnit: '\\mathrm{M^{-1}\\,s^{-1}}', dp: 3,
  /** `fault`: the clock started a full minute after mixing. */
  *run(h, { fault = false, base = 'base2' } = {}) {
    h.key('pour', 'water', 'cell', { n: 3.5 }); h.key('wipe', 'cell'); yield* h.put('cell', 'spectro'); h.key('blank', 'spectro'); yield;
    for (const [row, b] of [['a', 'base1'], ['b', base]]) {
      for (const id of ['cyl1', 'cyl2', 'beaker']) h.item(id).c.ml > 0.01 && h.key('rinse', id); for (const id of ['cyl1', 'cyl2', 'beaker']) h.item(id).film = null; yield* h.fillTo('dye', 'cyl1', 10); yield* h.fillTo(b, 'cyl2', 10); h.key('pour', 'cyl1', 'beaker', { n: 1e3 }); h.key('pour', 'cyl2', 'beaker', { n: 1e3 }); yield; if (fault) yield* h.wait(60); h.key('start', 'watch'); h.key('swirl', 'beaker'); yield;
      yield* h.home('cell'); h.key('rinse', 'cell'); h.item('cell').film = null; h.key('pour', 'beaker', 'cell', { n: 3.4 }); h.key('wipe', 'cell'); yield* h.put('cell', 'spectro'); h.key('log', 'spectro'); yield; h.record(row); if (row === 'b') h.record('strong'); yield* h.home('cell');
    }
  }
};
void r2;
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: as the violet fades, does it lose the same amount of color each minute?', facts: 'Crystal violet loses its color when $\\ce{OH-}$ joins it. The question for this lab is the **order** in each of the two, and the rate constant. The $\\ce{OH-}$ is over a thousand times more plentiful, so it hardly changes during a run.',
    options: [{ id: 'same', label: 'The same amount each minute' }, { id: 'less', label: 'Less and less each minute' }, { id: 'more', label: 'More and more each minute' }],
    hints: ['Look at what the reaction needs: a dye ion has to meet an $\\ce{OH-}$.', 'Compare how many dye ions are left early and late in a run.', 'If fewer are left to react, fewer react each minute.'],
    reward: { text: 'Your guess is kept. The first plot will show the shape.' }
  },
  {
    kind: 'do', title: 'Two runs', prompt: 'How does the absorbance fall with time at two strengths of base?', open: { ask: '**Your choice:** which base to use in run 2: $0.0400$, $0.0800$ or $3.00\\ \\mathrm{M}$. Keep the dye the same.' },
    hints: ['Look at what has to differ between the runs, and what must not.', 'Compare how fast the color goes with how long it takes you to fill a cuvette.', 'If only $[\\ce{OH-}]$ changes, any change in the speed is its doing.'],
    reward: { text: 'The same dye faded faster in stronger base. Keeping $\\ce{OH-}$ in such excess holds its concentration steady, so each curve shows the dye alone.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What are the order in the dye and the rate constant, from your own runs?', facts: 'A straight plot of $A$ means zero order, of $\\ln A$ first order, and of $1/A$ second order. With $\\ce{OH-}$ in excess, the slope of $\\ln A$ has the size $k[\\ce{OH-}]$. Average $k$ over both runs. Run 1 had $[\\ce{OH-}] = 0.0200\\ \\mathrm{M}$.',
    hints: ['Look at the three plots of run 1 for the one with no bend.', 'Compare the slopes of the two runs with their $[\\ce{OH-}]$.', 'If twice the base gives twice the slope, divide each slope by its own $[\\ce{OH-}]$ and average.'],
    reward: { text: 'The plot of $\\ln A$ is straight, so the order in dye is one. Doubling $[\\ce{OH-}]$ doubled the slope, so the order in base is one as well.', math: r => ({ find: 'the rate constant of the fading', steps: [
      { tex: `\\ln A = \\ln A_0 - k'\\,t, \\qquad k'_1 = ${rate(r.a).toFixed(5)}\\ \\mathrm{s^{-1}}`, say: 'The straight plot falls by this much each second in run 1.' },
      { tex: `\\frac{k'_2}{k'_1} = \\frac{${rate(r.b).toFixed(5)}}{${rate(r.a).toFixed(5)}} = ${(rate(r.b) / rate(r.a)).toFixed(2)} \\approx \\frac{${r.strong.toFixed(4)}}{0.0200}`, say: 'The slope grew as much as the base did, so the order in base is one.' },
      { tex: `k = \\frac{k'}{[\\ce{OH-}]}:\\quad ${(rate(r.a) / 0.02).toFixed(3)}\\ \\text{and}\\ ${(rate(r.b) / r.strong).toFixed(3)}`, say: 'Dividing out the base leaves the constant, once from each run.' },
      { tex: `k = \\hl{${kOf(r).toFixed(3)}\\ \\mathrm{M^{-1}\\,s^{-1}}}`, say: 'The two agree, and their average is the best value.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'same', prompt: 'If the clock starts one minute after the liquids are mixed, how does the rate constant come out?', miss: 'The run says otherwise. Compare the slopes of the two lines, not where they start.',
    hints: ['Look at the slope, because that is where the constant comes from.', 'Compare a line with the same line moved one minute to the side.', 'If every time is late by the same amount, no difference between two times changes.'],
    reward: { text: 'Every time was wrong by the same minute, so the line moved and its slope did not. Only the starting absorbance would have come out wrong.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your rate constant from the accepted value, as a percent of it?',
    hints: ['Look at the two values in the table above.', 'Compare their difference with the accepted value.', 'Divide the difference by the accepted value, then multiply by 100.'],
    reward: { text: 'Rate constants are harder to pin down than concentrations. A few percent is good work, and a warmer room would have changed it more than that.' }
  }
];
export const DEBRIEF = 'You logged a color as it faded, found which plot of it was straight, and used a second run to learn what the base does.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
