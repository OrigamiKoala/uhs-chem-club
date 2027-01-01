/** L16 — Which carbonate is it, shown two ways that share no step? The gas it gives, and the acid it uses. Own procedure: a name to report. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l05-gravimetric', 'unit15/l03-titrate', 'unit04/q3-ideal'];
const THREE = { li: { label: '$\\ce{Li2CO3}$', solid: 'Li2CO3(s)', M: 73.89 }, na: { label: '$\\ce{Na2CO3}$', solid: 'Na2CO3(s)', M: 105.99 }, k: { label: '$\\ce{K2CO3}$', solid: 'K2CO3(s)', M: 138.21 } };
const byGas = r => r.m1 / (r.v / 24465); const byAcid = r => r.m2 / ((r.k1 - r.k0) * 0.1 / 2000); const orange = k => Boolean(k) && k.pH < 4.0;
const near = M => Object.entries(THREE).sort((a, b) => Math.abs(a[1].M - M) - Math.abs(b[1].M - M))[0][0];

export const LAB = {
  id: 'l16-two-ways', guide: 'own', sample: seed => ({ which: new Draw(seed).from(['li', 'na', 'k']) }),
  bench: p => ({
    tools: ['balance', 'syringe', 'watch'],
    shelf: ['water', { id: 'solid', label: 'The carbonate', kind: 'jar', solid: THREE[p.which].solid, scoop: 0.1 }, 'hcl-1', { id: 'hcl-01', label: '$\\ce{HCl}$, $0.1000\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ 'H+': 0.1, 'Cl-': 0.1 }) }, 'phph', 'methyl-orange'],
    glass: [{ id: 'boat', ware: 'boat', label: 'Weighing boat' }, { id: 'gas', ware: 'flask-125', label: 'Gas flask' }, { id: 'erlen', ware: 'flask-250', label: 'Conical flask' }, { id: 'cylinder', ware: 'cylinder-50', label: 'Graduated cylinder' }, { id: 'buret', ware: 'buret-50', label: 'Buret', film: { ml: 0.9, perMl: perMl({}) } }]
  }),
  ready: (s, book) => book.notes.length >= 4, notReady: 'Two ways need two masses and two amounts. Record them all first.',
  model: ['**By the gas.** Weigh about $0.2\\ \\mathrm{g}$ into the gas flask, fill the side tube with $1\\ \\mathrm{M}$ $\\ce{HCl}$, stopper it onto the syringe, and tip the acid in. Read the volume of $\\ce{CO2}$.', 'At $25\\ ^\\circ\\mathrm{C}$ and $1\\ \\mathrm{atm}$, $n = PV/RT$ gives its moles, and there is one $\\ce{CO2}$ for each carbonate.', '**By the acid.** Weigh about $0.15\\ \\mathrm{g}$ into the conical flask, dissolve it in water, add methyl orange, and titrate with the $0.1000\\ \\mathrm{M}$ $\\ce{HCl}$ until yellow turns orange.', 'Two moles of acid react with one of carbonate. Mass divided by moles is the molar mass, and both ways should give the same one.'],
  rows: [{ id: 'm1', label: 'Mass for the gas', unit: '\\mathrm{g}', dp: 3, from: 'balance' }, { id: 'v', label: 'Volume of gas', unit: '\\mathrm{mL}', dp: 1, from: 'syringe' }, { id: 'm2', label: 'Mass for the titration', unit: '\\mathrm{g}', dp: 3, from: 'balance' }, { id: 'k0', label: 'Buret at the start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'k1', label: 'Buret at the end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }],
  steps: [],
  answer: { options: () => Object.entries(THREE).map(([id, q]) => ({ id, label: q.label })), grade: (pick, p) => (pick === p.which ? { ok: true, text: `It is ${THREE[pick].label}, $${THREE[pick].M.toFixed(2)}\\ \\mathrm{g/mol}$.` } : { ok: false, text: 'The jar holds another one. Work out the molar mass from each of your two ways, and see whether they agree with each other first.' }) },
  result: byAcid, truth: p => THREE[p.which].M, resultLabel: 'Molar mass from the titration', resultUnit: '\\mathrm{g/mol}', dp: 1,
  /** `fault`: the titration stopped where phenolphthalein fades, which is halfway. */
  *run(h, { fault = false } = {}) {
    yield* h.weigh('solid', 'boat', 0.2, 0.01); h.record('m1'); h.key('tip', 'boat', 'gas', { v: 'dry' }); yield; h.key('vial', 'hcl-1', 'syringe'); yield; yield* h.put('gas', 'syringe'); h.key('tipvial', 'syringe'); yield; h.record('v');
    yield* h.home('boat'); h.key('rinse', 'boat'); h.item('boat').film = null; yield* h.weigh('solid', 'boat', 0.15, 0.01); h.record('m2'); h.key('tip', 'boat', 'erlen', { v: 'rinse' }); yield; yield* h.pour('water', 'erlen', 30); h.key('pour', fault ? 'phph' : 'methyl-orange', 'erlen', { n: fault ? 0.1 : 0.15 }); yield; for (let k = 0; k < 12; k++) { h.key('swirl', 'erlen'); yield; }
    yield* h.fillBuret('hcl-01', 'buret'); yield* h.put('erlen', 'buret'); h.record('k0'); yield* h.titrate('buret', fault ? k => k.pH < 8.3 : orange); h.record('k1');
    h.named = near(byAcid(h.rows)); h.other = near(byGas(h.rows));
  }
};
const facts = 'The jar holds one of three dry white solids: $\\ce{Li2CO3}$, $73.89\\ \\mathrm{g/mol}$; $\\ce{Na2CO3}$, $105.99\\ \\mathrm{g/mol}$; or $\\ce{K2CO3}$, $138.21\\ \\mathrm{g/mol}$. The room is at $25\\ ^\\circ\\mathrm{C}$ and $1.00\\ \\mathrm{atm}$, and the syringe holds $100\\ \\mathrm{mL}$. Phenolphthalein fades at the first half of the reaction, $\\ce{CO3^2- -> HCO3-}$, and methyl orange turns at the end of the second, $\\ce{HCO3- -> CO2}$.';
export const STAGES = [
  {
    kind: 'write', title: 'Write a procedure', prompt: 'How would you show which carbonate this is, in two ways that do not share a step?', facts,
    hints: ['Look at what acid does to any carbonate.', 'Compare what you could count: the gas that leaves and the acid that is used.', 'If you know a mass and a number of moles, you know a molar mass.'], reward: { text: 'Your procedure stays beside you at the bench. You can change your mind there.' }
  },
  {
    kind: 'do', title: 'Do the lab', prompt: 'What do your two ways measure?', facts,
    hints: ['Look at how much gas the syringe can hold before you weigh anything.', 'Compare the largest volume your mass could give with $100\\ \\mathrm{mL}$.', 'Each way needs a mass of its own and an amount of its own.'], reward: { text: 'You have two sets of readings, and neither of them leans on the other.' }
  },
  {
    kind: 'answer', title: 'Name it', prompt: 'Which carbonate is in the jar?', facts,
    hints: ['Look at the moles each of your two ways gives.', 'Compare the two molar masses with each other, then with the three in the list.', 'If the two ways disagree, one of them went wrong, and the list cannot tell you which.'], reward: { text: 'Two ways that share no step are unlikely to be wrong by the same amount. When they agree, you can believe the answer.' }
  },
  {
    kind: 'model', title: 'Another way', prompt: 'Where does this procedure differ from yours?',
    hints: ['Look at what each way counts.', 'Compare the indicator with the one you used.', 'Weighing the precipitate that the carbonate makes with a metal ion would be a third way, if the shelf had one.'], reward: { text: 'The gas way is quicker and the titration is closer. Each one checks the other.' }
  }
];
export const DEBRIEF = 'You found one molar mass from the gas a carbonate gave off and again from the acid it used, and the two pointed to the same name.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
