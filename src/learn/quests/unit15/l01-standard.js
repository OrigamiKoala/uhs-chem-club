/** L1 — A standard solution and a dilution of it, and how close each came to its label. Guided: one instruction at a time. */
import { Draw } from '../../lab/samples.js';
import { mountLab } from '../../lab/mount.js';
import { wareOf } from '../../lab/bench.js';

export const BUILDS_ON = ['unit06/q6-solution'];
const M = 249.69;
const stock = r => r.salt / M / 0.1; const thin = r => stock(r) * 10 / 100; const molal = r => r.salt / M / ((r.full - r.empty - r.salt) / 1000);
const copper = c => Object.entries(c.aq).reduce((t, [id, n]) => t + (/^Cu/.test(id) ? n : 0), 0);
const over = i => i.c.ml - wareOf(i).volumeTo(wareOf(i).ring);
const atRing = (i, near = 0.35) => Math.abs(over(i)) < near;

export const LAB = {
  id: 'l01-standard', guide: 'guided',
  sample: seed => ({ goal: new Draw(seed).between(2.4, 2.6, 2) }),
  bench: () => ({
    tools: ['balance'], shelf: [{ id: 'cuso4', scoop: 0.6 }, 'water', 'h2so4-conc'],
    glass: [{ id: 'boat', ware: 'boat', label: 'Weighing boat' }, { id: 'flask', ware: 'volumetric-100', label: 'Flask 1', mark: '1' }, { id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'thin', ware: 'volumetric-100', label: 'Flask 2', mark: '2' }]
  }),
  rows: [
    { id: 'empty', label: 'Flask 1, empty and dry', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: s => (s.items.flask.on !== 'balance' ? 'Stand Flask 1 on the balance first, with the pan zeroed before it goes on.' : s.items.flask.c.ml > 0.01 ? 'Flask 1 already has something in it.' : s.tools.balance.tare !== 0 ? 'Take the flask off, zero the empty pan, then weigh it.' : null) },
    { id: 'salt', label: '$\\ce{CuSO4*5H2O}$', unit: '\\mathrm{g}', dp: 3, from: 'balance', range: [1.2, 3.6] },
    { id: 'full', label: 'Flask 1, filled', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: s => (s.items.flask.on !== 'balance' ? 'Stand Flask 1 on the balance first.' : s.tools.balance.tare !== 0 ? 'The pan was zeroed with something on it. Zero it empty, then weigh the flask.' : !atRing(s.items.flask) ? 'The curve is not at the ring yet.' : null) },
    { id: 'real', label: 'Flask 2, as tested', unit: '\\mathrm{M}', dp: 5, auto: s => { const i = s.items.thin; const n = copper(i.c); return i.mixed && n > 1e-4 && i.c.ml > 60 ? Math.round(n / i.c.ml * 1e8) / 1e5 : null; } }
  ],
  steps: [
    { say: 'Stand the empty Flask 1 on the balance, then press **Record** in the data table.', why: 'The mass of water in the finished solution will come from this, and a flask that is weighed wet would spoil it.', point: ['flask', 'balance'], rows: ['empty'], done: (s, r) => r.empty > 0 },
    { say: 'Stand the boat on the balance and press its zero key.', why: 'Zeroing takes the boat off every reading after it.', point: ['boat', 'balance'], done: (s, r) => (s.items.boat.on === 'balance' && s.tools.balance.tare > 1) || r.salt > 0 },
    { say: 'Tip in about $2.50\\ \\mathrm{g}$ of the blue crystals, then record the mass.', why: 'It need not be $2.500$ exactly. What matters is that you know what it is, to the last digit the balance shows.', point: ['cuso4', 'boat'], rows: ['salt'], done: (s, r) => r.salt > 0 },
    { say: 'Rinse the crystals into Flask 1.', why: 'A rinse carries over the grains that cling to the boat.', point: ['boat', 'flask'], done: s => copper(s.items.flask.c) > 1e-3 || (s.items.flask.c.solid['CuSO4.5H2O(s)'] || 0) > 1e-3 },
    { say: 'Fill Flask 1 about two thirds with water and swirl until no crystals are left.', why: 'Crystals that dissolve after the ring is reached would change the volume.', point: ['water', 'flask'], done: s => s.items.flask.c.ml > 40 && !(s.items.flask.c.solid['CuSO4.5H2O(s)'] > 1e-7) },
    { say: 'Add water to the ring, by drops at the end, then stopper and invert.', why: 'The flask holds $100.0\\ \\mathrm{mL}$ when the bottom of the curve touches the ring.', point: ['water', 'flask'], done: s => atRing(s.items.flask) && Boolean(s.items.flask.mixed) },
    { say: 'Zero the empty balance, then record the mass of the filled flask.', why: 'Molality needs kilograms of water, and a balance is the way to count them.', point: ['balance', 'flask'], rows: ['full'], done: (s, r) => r.full > 0 },
    { say: 'Pour about $50\\ \\mathrm{mL}$ of water into Flask 2, then $1\\ \\mathrm{mL}$ of the concentrated acid.', why: 'The acid keeps copper from turning cloudy. It always goes **into the water**, which soaks up the heat.', point: ['water', 'thin', 'h2so4-conc'], done: s => (s.items.thin.c.aq['HSO4-'] || 0) + (s.items.thin.c.aq['SO4-2'] || 0) > 0.008 },
    { say: 'Rinse the pipet with your solution, draw $10.00\\ \\mathrm{mL}$ and let it drain into Flask 2.', why: 'Water left inside the pipet would thin what it carries.', point: ['pipet', 'flask', 'thin'], done: s => copper(s.items.thin.c) > 5e-4 },
    { say: 'Fill Flask 2 to the ring, then stopper and invert.', why: 'A sample of it is tested as soon as it is mixed, and the answer appears in your table.', point: ['water', 'thin'], rows: ['real'], done: (s, r) => r.real > 0 && atRing(s.items.thin, 0.6) }
  ],
  quality: (r, p, s) => (s && !atRing(s.items.thin, 0.6) ? 'Flask 2 is not at its ring. Below it, add drops and invert again; past it, empty it and make it again.' : null),
  calc: [
    { id: 'stock', label: 'Molarity of Flask 1', unit: '\\mathrm{M}', answer: r => stock(r), tol: 0.006 },
    { id: 'thin', label: 'Molarity of Flask 2', unit: '\\mathrm{M}', answer: r => thin(r), tol: 0.006 },
    { id: 'molal', label: 'Molality of Flask 1', unit: '\\mathrm{mol/kg}', answer: r => molal(r), tol: 0.006, slips: (v, want, r) => (Math.abs(v - stock(r)) < stock(r) * 0.003 ? 'That is the molarity again. Molality divides by kilograms of water alone, not by liters of solution.' : Math.abs(v - r.salt / M / ((r.full - r.empty) / 1000)) < 2e-4 ? 'That divides by the whole solution. Take the mass of the crystals off first.' : null) }
  ],
  result: r => thin(r), truth: (p, s, r) => r.real, resultLabel: 'Flask 2, from your mass and volumes', truthLabel: 'Flask 2, as tested', shown: r => r.real, shownLabel: 'Flask 2, as tested', resultUnit: '\\mathrm{M}', dp: 5,
  /** `fault`: Flask 2 filled past its ring. */
  *run(h, { fault = false } = {}) {
    yield* h.put('flask', 'balance'); h.record('empty'); yield* h.home('flask'); yield* h.weigh('cuso4', 'boat', 2.5, 0.05); h.record('salt'); h.key('tip', 'boat', 'flask', { v: 'rinse' }); yield; yield* h.home('boat'); yield* h.pour('water', 'flask', 60); h.key('swirl', 'flask'); yield; h.key('invert', 'flask'); yield;
    yield* h.toRing('water', 'flask'); h.key('invert', 'flask'); yield; h.key('tare', 'balance'); yield* h.put('flask', 'balance'); h.record('full'); yield* h.home('flask'); yield* h.pour('water', 'thin', 50); h.key('pour', 'h2so4-conc', 'thin', { n: 1 }); yield; h.key('invert', 'thin'); yield;
    h.key('rinse-with', 'pipet', 'flask'); yield; h.key('draw', 'pipet', 'flask'); yield; h.key('drain', 'pipet', 'thin'); yield; yield* h.toRing('water', 'thin'); if (fault) yield* h.pour('water', 'thin', 4); h.key('invert', 'thin'); yield; h.record('real');
  }
};
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: what is the new concentration when $10.00\\ \\mathrm{mL}$ of a $0.100\\ \\mathrm{M}$ solution is filled up to $100.0\\ \\mathrm{mL}$?',
    facts: 'The question for this lab is how close a solution made by hand comes to the number on its label.',
    options: [{ id: 'same', label: '$0.100\\ \\mathrm{M}$' }, { id: 'tenth', label: '$0.0100\\ \\mathrm{M}$' }, { id: 'eleventh', label: '$0.0091\\ \\mathrm{M}$' }],
    hints: ['Look at which amount stays the same when water is added.', 'Compare the two volumes the same moles are spread through.', 'If the moles are the same and the volume is ten times as large, divide the concentration by ten.'],
    reward: { text: 'Your guess is kept. Flask 2 will show whether it holds.' }
  },
  {
    kind: 'do', title: 'Make both flasks', prompt: 'How much copper sulfate goes into each flask, and how much water?',
    hints: ['Look at the step on this card: the things it needs are marked in green.', 'Compare the bottom of the curve with the ring in the close-up as you add the last drops.', 'If you stop the stream early and finish by drops, the curve cannot run past the ring.'],
    reward: { text: 'Both flasks are at their rings, and every number they were made from is in your table. That is what makes a **standard solution**.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What are the two molarities and the molality, from your own readings?', facts: '$\\ce{CuSO4*5H2O}$ is $249.69\\ \\mathrm{g/mol}$. Count the water inside the crystals with the salt.',
    hints: ['Start from the mass of the crystals, which gives moles.', 'Compare what the two units divide by: liters of solution, or kilograms of water.', 'If the filled flask less the empty one is the whole solution, taking off the crystals leaves the water.'],
    reward: { text: 'The molality is a little different from the molarity, because one counts the water by mass and the other counts the whole solution by volume.', math: r => ({ find: 'the molarity of both flasks and the molality of Flask 1', steps: [
      { tex: `n = \\frac{${r.salt.toFixed(3)}\\ \\mathrm{g}}{249.69\\ \\mathrm{g/mol}} = ${(r.salt / M).toFixed(6)}\\ \\mathrm{mol}`, say: 'Turn the mass of crystals into moles, since every concentration counts moles.' },
      { tex: `c_1 = \\frac{${(r.salt / M).toFixed(6)}\\ \\mathrm{mol}}{0.1000\\ \\mathrm{L}} = \\hl{${stock(r).toFixed(4)}\\ \\mathrm{M}}`, say: 'Divide by the liters of solution, which the ring fixes.' },
      { tex: `c_2 = ${stock(r).toFixed(4)}\\ \\mathrm{M}\\times\\frac{10.00\\ \\mathrm{mL}}{100.0\\ \\mathrm{mL}} = \\hl{${thin(r).toFixed(5)}\\ \\mathrm{M}}`, say: 'The pipet carried the same moles into ten times the volume.' },
      { tex: `m_{\\text{water}} = ${r.full.toFixed(3)} - ${r.empty.toFixed(3)} - ${r.salt.toFixed(3)} = \\hl{${(r.full - r.empty - r.salt).toFixed(3)}\\ \\mathrm{g}}`, say: 'Molality needs the water alone, so take off the flask and the crystals.' },
      { tex: `b_1 = \\frac{${(r.salt / M).toFixed(6)}\\ \\mathrm{mol}}{${((r.full - r.empty - r.salt) / 1000).toFixed(6)}\\ \\mathrm{kg}} = \\hl{${molal(r).toFixed(4)}\\ \\mathrm{mol/kg}}`, say: 'Divide the same moles by kilograms of water.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'low', prompt: 'If Flask 2 is filled past its ring, how does its real concentration come out against the label?',
    miss: 'The run says otherwise. The moles of copper did not change, so ask what did.',
    hints: ['Watch the curve and the ring during the run.', 'Compare the volume in the flask with the volume the label assumes.', 'If the same moles are spread through more solution, each milliliter holds fewer.'],
    reward: { text: 'The same copper sat in more than $100.0\\ \\mathrm{mL}$. Taking the extra out would not help, since copper would leave with it. The flask has to be made again.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your label from the tested value, as a percent of the tested value?',
    hints: ['Look at the two concentrations in the table above.', 'Compare their difference with the tested value.', 'Divide the difference by the tested value, then multiply by 100.'],
    reward: { text: 'The balance, the pipet and the two rings are each good to about one part in a thousand, and together they bring a careful solution well inside $1\\%$.' }
  }
];
export const DEBRIEF = 'You weighed a salt, filled it to a ring, and carried a tenth of it into a second flask. Both labels now rest on numbers you recorded.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
