/** L14 — What fraction of an eggshell is calcium carbonate? Own procedure: a shelf of materials and a number to report. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { pink } from '../../lab/hands.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l03-titrate'];

export const LAB = {
  id: 'l14-shell', guide: 'own',
  sample: seed => { const d = new Draw(seed); return { part: d.between(0.9, 0.965, 3), base: 0.2 }; },
  bench: p => ({
    tools: ['balance', 'hotplate', 'watch'],
    shelf: ['water', { id: 'shell', label: 'Ground eggshell', kind: 'jar', solid: 'CaCO3(s)', scoop: 0.12, mix: { 'CaCO3(s)': p.part, 'shell(s)': 1 - p.part } }, 'hcl-1', { id: 'naoh', label: '$\\ce{NaOH}$, $0.2000\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ 'Na+': p.base, 'OH-': p.base }) }, 'phph', 'methyl-orange'],
    glass: [
      { id: 'boat', ware: 'boat', label: 'Weighing boat' }, { id: 'flask', ware: 'flask-250', label: 'Flask' }, { id: 'beaker', ware: 'beaker-250', label: 'Beaker' }, { id: 'cylinder', ware: 'cylinder-50', label: 'Graduated cylinder' },
      { id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'buret', ware: 'buret-50', label: 'Buret', film: { ml: 0.9, perMl: perMl({}) } }
    ]
  }),
  ready: (s, book) => book.notes.length >= 3, notReady: 'Your notebook needs the numbers your answer will come from. Record them first.',
  model: [
    'Weigh about $0.25\\ \\mathrm{g}$ of ground shell and record the mass.', 'Pipet $10.00\\ \\mathrm{mL}$ of the $\\ce{HCl}$ onto it. This is more acid than the shell can use, so all of the $\\ce{CaCO3}$ dissolves.',
    'Heat the flask gently until the bubbling stops, so the $\\ce{CO2}$ leaves, then let it cool.', 'Add phenolphthalein and titrate the acid that is left with the $\\ce{NaOH}$.',
    'Acid used by the shell $=$ acid added $-$ acid left. Two moles of acid dissolve one mole of $\\ce{CaCO3}$, which is $100.09\\ \\mathrm{g/mol}$.'
  ],
  rows: [{ id: 'mass', label: 'Mass of shell', unit: '\\mathrm{g}', dp: 3, from: 'balance' }, { id: 'k0', label: 'Buret at the start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'k1', label: 'Buret at the end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }],
  steps: [],
  answer: { label: 'Calcium carbonate in the shell', unit: '\\%\\text{ by mass}', tol: 0.025 },
  result: (r, p) => (10 * 1 - (r.k1 - r.k0) * p.base) / 2 * 100.09 / 1000 / r.mass * 100, truth: p => p.part * 100, dp: 1,
  /** `fault`: the shell titrated straight away, while the shell is still fizzing. */
  *run(h, { fault = false } = {}) {
    yield* h.weigh('shell', 'boat', 0.25, 0.01); h.record('mass'); h.key('tip', 'boat', 'flask', { v: 'rinse' }); yield; yield* h.pour('water', 'flask', 20);
    h.key('rinse-with', 'pipet', 'hcl-1'); h.key('draw', 'pipet', 'hcl-1'); yield; h.key('drain', 'pipet', 'flask'); yield;
    if (!fault) yield* h.wait(300);
    if (!fault) { yield* h.put('flask', 'hotplate'); h.key('heat', 'hotplate', null, { v: 2 }); yield; yield* h.wait(600); yield* h.home('flask'); h.key('heat', 'hotplate', null, { v: 0 }); yield* h.wait(600); }
    h.key('pour', 'phph', 'flask', { n: 0.05 }); h.key('pour', 'phph', 'flask', { n: 0.05 }); yield; yield* h.fillBuret('naoh', 'buret'); yield* h.put('flask', 'buret'); h.record('k0'); yield* h.titrate('buret', pink); h.record('k1');
  }
};
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
export const STAGES = [
  {
    kind: 'write', title: 'Write a procedure',
    prompt: 'How would you find what percent of this eggshell is calcium carbonate?',
    hints: ['Look at which liquid on the shelf reacts with $\\ce{CaCO3}$.', 'Compare how fast a solid dissolves with how fast a titration runs.', 'If the solid is too slow to titrate, you could dissolve it in a known amount of something and measure what is left over.'],
    reward: { text: 'Your procedure stays beside you at the bench. You can change your mind there.' }
  },
  {
    kind: 'do', title: 'Do the lab',
    prompt: 'What does your own procedure measure?',
    hints: ['Look at what your answer needs: a mass, and an amount of something that reacted.', 'Compare the moles of acid you add with the moles $0.25\\ \\mathrm{g}$ of pure $\\ce{CaCO3}$ could use.', 'If acid is left over at the end, a base of known strength can count it.'],
    reward: { text: 'You have your readings. The answer comes from them alone.' }
  },
  {
    kind: 'answer', title: 'Report',
    prompt: 'What percent of the shell, by mass, is calcium carbonate?',
    facts: '',
    hints: ['Start from the acid you put in and the acid that was left.', 'Compare moles of acid used with moles of $\\ce{CaCO3}$: it takes two to dissolve one.', 'The moles of $\\ce{CaCO3}$ times its molar mass gives grams, and those are part of the mass you weighed.'],
    reward: { text: 'The shell dissolves too slowly to titrate, so you measured the acid it did not use. That is a **back titration**.' }
  },
  {
    kind: 'model', title: 'Another way',
    prompt: 'Where does this procedure differ from yours?',
    hints: ['Look at the amounts first.', 'Compare how each one makes sure that the solid is all gone.', 'Any other order that gives the acid used and the mass weighed is just as good.'],
    reward: { text: 'Any procedure that counts the acid used by a weighed piece of shell answers the question.' }
  }
];
export const DEBRIEF = 'You dissolved a weighed piece of shell in more acid than it needed, then counted what was left. The difference was the calcium carbonate.';
