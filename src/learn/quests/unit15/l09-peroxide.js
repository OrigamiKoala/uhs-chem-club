/** L9 — How strong is drugstore peroxide? Diluted, then titrated with permanganate, which is its own indicator. A printed procedure. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { pink } from '../../lab/hands.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l03-titrate', 'unit10/q2-activity'];
const avg = r => (r.a1 - r.a0 + r.b1 - r.b0) / 2; const conc = r => avg(r) * 0.02 * 2.5 / 10 * 10; const M = 34.01;

export const LAB = {
  id: 'l09-peroxide', guide: 'procedure', sample: seed => ({ c: new Draw(seed).between(0.76, 0.93, 3) }),
  bench: p => ({
    tools: [], shelf: ['water', { id: 'peroxide', label: '$\\ce{H2O2}$, drugstore', kind: 'bottle-amber', ware: 'bottle-amber', perMl: perMl({ H2O2: p.c }) }, 'h2so4-3', { id: 'kmno4', label: '$\\ce{KMnO4}$, $0.0200\\ \\mathrm{M}$', kind: 'bottle', color: [0.35, 0.02, 0.32], perMl: perMl({ 'K+': 0.02, 'MnO4-': 0.02 }) }],
    glass: [{ id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'flask', ware: 'volumetric-100', label: '$100.0\\ \\mathrm{mL}$ flask' }, { id: 'cylinder', ware: 'cylinder-10', label: 'Graduated cylinder' }, { id: 'erlen', ware: 'flask-250', label: 'Conical flask' }, { id: 'buret', ware: 'buret-50', label: 'Buret', film: { ml: 0.9, perMl: perMl({}) } }]
  }),
  rows: [['a', 1], ['b', 2]].flatMap(([k, n]) => [{ id: `${k}0`, label: `Run ${n}: buret at the start`, unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: `${k}1`, label: `Run ${n}: buret at the end`, unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }]),
  steps: [
    { say: 'Rinse the pipet with the peroxide, then transfer $10.00\\ \\mathrm{mL}$ to the volumetric flask. Fill to the ring with water, stopper and invert.', done: () => true }, { say: 'Rinse the buret with the $\\ce{KMnO4}$ and fill it. Clear the tip. Record the start.', done: () => true },
    { say: 'Wash the pipet, rinse it with the diluted peroxide, and transfer $10.00\\ \\mathrm{mL}$ to the conical flask. Add about $10\\ \\mathrm{mL}$ of $3\\ \\mathrm{M}$ $\\ce{H2SO4}$ and $30\\ \\mathrm{mL}$ of water.', done: () => true },
    { say: 'Titrate until one drop leaves a pale pink that lasts. Record the end.', done: () => true }, { say: 'Wash the conical flask and repeat with a second $10.00\\ \\mathrm{mL}$.', done: () => true }
  ],
  quality: r => (Math.abs((r.a1 - r.a0) - (r.b1 - r.b0)) > 0.3 ? 'The two runs are more than $0.30\\ \\mathrm{mL}$ apart. Clear one and run it again.' : avg(r) < 8 ? 'Far less permanganate was used than this much peroxide needs. Was the acid in the flask, and did the pipet carry the diluted peroxide?' : avg(r) > 30 ? 'That is far too much permanganate for diluted peroxide. Did it go into the flask without being diluted?' : null),
  calc: [
    { id: 'mol', label: 'Moles of $\\ce{H2O2}$ in the conical flask', unit: '\\mathrm{mol}', answer: r => avg(r) * 2e-5 * 2.5, tol: 0.012, slips: (v, want) => (Math.abs(v / (want / 2.5) - 1) < 0.02 ? 'Those are the moles of permanganate. The equation says how many $\\ce{H2O2}$ each one uses up.' : Math.abs(v / (want / 6.25) - 1) < 0.02 ? 'The ratio is upside down: five $\\ce{H2O2}$ for every two $\\ce{MnO4-}$.' : null) },
    { id: 'conc', label: 'Concentration in the bottle', unit: '\\mathrm{M}', answer: conc, tol: 0.015, slips: (v, want) => (Math.abs(v * 10 / want - 1) < 0.02 ? 'That is the diluted peroxide. The bottle was ten times stronger.' : null) }
  ],
  result: conc, truth: p => p.c, resultLabel: '$\\ce{H2O2}$ in the bottle', resultUnit: '\\mathrm{M}', dp: 3,
  /** `fault`: the last reading of each run taken from above, where the curve seems to stand higher on the scale. */
  *run(h, { fault = false } = {}) {
    h.key('rinse-with', 'pipet', 'peroxide'); h.key('draw', 'pipet', 'peroxide'); yield; h.key('drain', 'pipet', 'flask'); yield; yield* h.toRing('water', 'flask'); h.key('invert', 'flask'); yield; yield* h.fillBuret('kmno4', 'buret');
    for (const k of ['a', 'b']) { h.key('rinse', 'erlen'); h.key('rinse-with', 'pipet', 'flask'); h.key('draw', 'pipet', 'flask'); yield; h.key('drain', 'pipet', 'erlen'); yield; yield* h.fillTo('h2so4-3', 'cylinder', 10); h.key('pour', 'cylinder', 'erlen', { n: 1e3 }); yield; yield* h.pour('water', 'erlen', 30); yield* h.put('erlen', 'buret'); h.record(`${k}0`); yield* h.titrate('buret', pink); h.record(`${k}1`, fault ? -0.6 : 0); yield* h.home('erlen'); }
  }
};
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: permanganate is deep purple and its product is colorless, so what will the flask look like when the peroxide runs out?', facts: 'The question for this lab is the concentration of peroxide in a drugstore bottle. The label says $3\\%$, which is about $0.9\\ \\mathrm{M}$, but peroxide slowly breaks down on the shelf.',
    options: [{ id: 'clear', label: 'It turns from purple to colorless' }, { id: 'pink', label: 'It turns from colorless to pale pink' }, { id: 'none', label: 'It needs an indicator to show it' }],
    hints: ['Look at what happens to each drop of purple while there is peroxide left.', 'Compare that with the first drop that has nothing to react with.', 'If that drop keeps its color, it marks the end by itself.'], reward: { text: 'Your guess is kept. The flask will show it.' }
  },
  {
    kind: 'do', title: 'Titrate', prompt: 'What volume of $0.0200\\ \\mathrm{M}$ permanganate uses up $10.00\\ \\mathrm{mL}$ of the diluted peroxide?',
    hints: ['Look at the flask as each drop lands: the purple fades where it falls.', 'Compare how fast the color goes early on with how fast it goes near the end.', 'If the pink stays for half a minute after a swirl, the peroxide is used up.'], reward: { text: 'Purple $\\ce{MnO4-}$ became colorless $\\ce{Mn^2+}$ until the peroxide ran out. The first drop left over colored the whole flask, so no indicator was needed.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'How concentrated is the peroxide in the bottle, from your two runs?', facts: '$\\ce{2MnO4- + 5H2O2 + 6H+ -> 2Mn^2+ + 5O2 + 8H2O}$. You diluted $10.00\\ \\mathrm{mL}$ to $100.0\\ \\mathrm{mL}$, then titrated $10.00\\ \\mathrm{mL}$ of that.',
    hints: ['Start with the average volume of permanganate and its concentration.', 'Compare the two numbers in front of $\\ce{MnO4-}$ and $\\ce{H2O2}$ in the equation.', 'Divide the moles of $\\ce{H2O2}$ by the liters you pipetted, then undo the dilution.'],
    reward: { text: 'Each permanganate took five electrons and each peroxide gave two, and that is where the ratio of two to five comes from.', math: r => ({ find: 'the concentration of peroxide in the bottle', steps: [
      { tex: `n_{\\ce{MnO4-}} = 0.0200\\ \\mathrm{M}\\times${(avg(r) / 1000).toFixed(5)}\\ \\mathrm{L} = ${(avg(r) * 0.02).toFixed(4)}\\times10^{-3}\\ \\mathrm{mol}`, say: 'The average volume gives the moles of permanganate.' },
      { tex: `n_{\\ce{H2O2}} = ${(avg(r) * 0.02).toFixed(4)}\\times10^{-3}\\times\\frac{5}{2} = \\hl{${(avg(r) * 0.05).toFixed(4)}\\times10^{-3}\\ \\mathrm{mol}}`, say: 'Five peroxides react with every two permanganates.' },
      { tex: `c = \\frac{${(avg(r) * 0.05).toFixed(4)}\\times10^{-3}\\ \\mathrm{mol}}{0.01000\\ \\mathrm{L}}\\times\\frac{100.0}{10.00} = \\hl{${conc(r).toFixed(3)}\\ \\mathrm{M}}`, say: 'Divide by the volume titrated, then undo the tenfold dilution.' },
      { tex: `${conc(r).toFixed(3)}\\ \\mathrm{M}\\times${M}\\ \\mathrm{g/mol} = ${(conc(r) * M).toFixed(1)}\\ \\mathrm{g/L} \\approx ${(conc(r) * M / 10).toFixed(2)}\\%`, say: 'In grams for each hundred milliliters, it can be set beside the label.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'low', prompt: 'If each final reading is taken with the eye above the curve, how does the concentration of peroxide come out?', miss: 'The run says otherwise. From above, the line of sight crosses the scale higher up, where the numbers are smaller.',
    hints: ['Look at which way the numbers grow on a buret.', 'Compare where a slanting line of sight crosses the scale with where a level one does.', 'If the last number is read too small, the difference is too small.'], reward: { text: 'The curve seemed to stand higher, where the scale reads less. Less permanganate was counted than was used, so the peroxide came out too weak.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your result from the true value, as a percent of the true value?',
    hints: ['Look at the two concentrations in the table above.', 'Compare their difference with the true value.', 'Divide the difference by the true value, then multiply by 100.'], reward: { text: 'You worked from a printed procedure, with nobody telling you when to stop, and the color told you instead.' }
  }
];
export const DEBRIEF = 'You diluted a drugstore bottle, titrated it with a purple liquid that is its own indicator, and found how much peroxide is left in it.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
