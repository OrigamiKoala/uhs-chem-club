/** L15 — What fraction of this mixture is benzoic acid? Parted with ether and base in a separatory funnel. Own procedure: a number to report. */
import { Draw } from '../../lab/samples.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l08-purify'];
const pan = s => (s.items.sheet.on !== 'balance' ? 'Put the paper on the balance first.' : null);

export const LAB = {
  id: 'l15-mixture', guide: 'own', sample: seed => ({ part: new Draw(seed).between(0.38, 0.64, 3) }),
  bench: p => ({
    tools: ['balance', 'ice', 'filter', 'oven', 'paper'],
    shelf: ['water', { id: 'mix', label: 'The mixture', kind: 'jar', scoop: 0.5, organic: 'benzoic', rgb: [0.95, 0.95, 0.94], mix: { benzoic: p.part, naphthalene: 1 - p.part } }, { id: 'ether', label: 'Ether, flammable', kind: 'bottle', organic: 'ether' }, 'naoh-1', 'hcl-3'],
    glass: [{ id: 'boat', ware: 'boat', label: 'Weighing boat' }, { id: 'sep', ware: 'sep-125', label: 'Separatory funnel' }, { id: 'beaker', ware: 'beaker-250', label: 'Beaker' }, { id: 'cylinder', ware: 'cylinder-50', label: 'Graduated cylinder' }, { id: 'sheet', ware: 'sheet', label: 'Filter paper' }]
  }),
  ready: (s, book) => book.notes.length >= 3, notReady: 'Your notebook needs the masses your answer will come from. Record them first.',
  model: ['Weigh about $2\\ \\mathrm{g}$ of the mixture. Dissolve it in $30\\ \\mathrm{mL}$ of ether in the separatory funnel.', 'Add $20\\ \\mathrm{mL}$ of $1\\ \\mathrm{M}$ $\\ce{NaOH}$, stopper, shake, and vent. Only the acid becomes an ion, and the ion goes to the water.', 'Run the lower layer, the water, into a beaker. Do it once more with $10\\ \\mathrm{mL}$ of $\\ce{NaOH}$.', 'Add $3\\ \\mathrm{M}$ $\\ce{HCl}$ to the beaker until the pH paper reads $2$ or below. The acid is neutral again and comes out as white crystals.', 'Cool it in ice, filter it onto a weighed paper, dry it, and weigh it.'],
  rows: [{ id: 'mass', label: 'Mass of the mixture', unit: '\\mathrm{g}', dp: 3, from: 'balance' }, { id: 'paper', label: 'Empty filter paper', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: pan }, { id: 'dry', label: 'Paper and dry solid', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: pan }],
  steps: [], answer: { label: 'Benzoic acid in the mixture', unit: '\\%\\text{ by mass}', tol: 0.12 },
  result: r => (r.dry - r.paper) / r.mass * 100, truth: p => p.part * 100, dp: 1,
  /** `fault`: too little acid added at the end, so much of the benzoic acid stays in the water as its ion. */
  *run(h, { fault = false } = {}) {
    yield* h.weigh('mix', 'boat', 2, 0.05); h.record('mass'); yield* h.home('boat'); yield* h.put('sheet', 'balance'); h.key('tare', 'balance'); h.s.tools.balance.tare = 0; h.record('paper'); yield* h.home('sheet');
    h.key('tip', 'boat', 'sep', { v: 'dry' }); yield; yield* pourAll(h, 'ether', 'cylinder', 30); h.key('pour', 'cylinder', 'sep', { n: 1e3 }); yield; yield* h.put('beaker', 'sep');
    for (const ml of [20, 10]) { h.key('pour', 'naoh-1', 'sep', { n: ml }); yield; for (let k = 0; k < 2; k++) { h.key('shake', 'sep'); yield; h.key('vent', 'sep'); yield; } const low = () => h.item('sep').c.ml; for (let k = 0; k < 80 && low() > 0.06; k++) { h.key('tap', 'sep', null, { n: Math.min(low() * 0.7 + 0.03, 5) }); yield; } }
    yield* h.home('beaker'); if (fault) { h.key('pour', 'hcl-3', 'beaker', { n: 7.5 }); yield; } else for (let k = 0; k < 40 && h.item('beaker').look.pH > 2; k++) { h.key('pour', 'hcl-3', 'beaker', { n: 1 }); yield; }
    yield* h.put('beaker', 'ice'); yield* h.wait(600); yield* h.home('beaker'); yield* h.put('sheet', 'filter'); h.key('swirl', 'beaker'); h.key('filter', 'beaker', 'filter', { n: 1e3 }); yield; h.key('wash', 'water', 'filter', { n: 5 }); yield; yield* h.put('sheet', 'oven'); for (let k = 0; k < 4; k++) { h.key('dry', 'oven', null, { n: 15 }); yield; } yield* h.put('sheet', 'balance'); h.record('dry');
  }
};

function* pourAll(h, a, b, n) { h.key('pour', a, b, { n }); yield; }
const facts = 'The solid is benzoic acid, $\\ce{C6H5COOH}$, mixed with naphthalene, $\\ce{C10H8}$. Neither dissolves much in cold water and both dissolve in ether. Ether floats on water and does not mix with it. In the **separatory funnel** two such layers are shaken together and then run off one at a time through the tap, the lower one first. Shaking ether builds up pressure, so open the tap to vent it.';
export const STAGES = [
  {
    kind: 'write', title: 'Write a procedure', prompt: 'How would you part these two solids and find what percent is benzoic acid?', facts,
    hints: ['Look at what each molecule can do that the other cannot.', 'Compare how well a neutral molecule and an ion dissolve in water and in ether.', 'If one of the two can be turned into an ion and back, it can be moved from one layer to the other.'], reward: { text: 'Your procedure stays beside you at the bench. You can change your mind there.' }
  },
  {
    kind: 'do', title: 'Do the lab', prompt: 'What mass of benzoic acid can you get out of the mixture?', facts,
    hints: ['Look at which layer is which before you open the tap.', 'Compare the moles of base you add with the moles of acid that $2\\ \\mathrm{g}$ could hold.', 'If the ion is made neutral again in cold water, it cannot stay dissolved.'], reward: { text: 'You have your masses. The answer comes from them alone.' }
  },
  {
    kind: 'answer', title: 'Report', prompt: 'What percent of the mixture, by mass, is benzoic acid?',
    hints: ['Start with the dry solid alone: the paper comes off.', 'Compare it with the mass of the mixture you began with.', 'A little stays in the cold water, so an answer slightly low is to be expected.'], reward: { text: 'Base turned the acid into an ion that water could hold, and acid turned it back. Moving one substance between two liquids is called an **extraction**.' }
  },
  {
    kind: 'model', title: 'Another way', prompt: 'Where does this procedure differ from yours?',
    hints: ['Look at how many times the base goes in.', 'Compare one large portion of base with two smaller ones.', 'Boiling off the ether and weighing the naphthalene would answer the question from the other side.'], reward: { text: 'Two small portions move more than one large one, because each shares out what the last one left.' }
  }
];
export const DEBRIEF = 'You gave an acid a charge, and it left the ether for the water. You took the charge away, and it came out as crystals you could weigh.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
