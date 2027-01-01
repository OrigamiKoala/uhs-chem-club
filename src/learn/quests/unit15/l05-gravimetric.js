/** L5 — How much sulfate is in this water? Precipitated as BaSO4, filtered, washed, dried to constant mass. A step list, with the amount of BaCl2 left open. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit07/q6-stoich', 'unit15/l01-standard'];
const SO4 = 96.06; const BASO4 = 233.39; const solid = r => r.dry2 - r.paper; const result = r => solid(r) / BASO4 * SO4 / 0.1;
const caught = s => s.items.paper.c.solid['BaSO4(s)'] || 0; const onPan = s => (s.items.paper.on === 'balance' ? null : 'Put the paper on the balance first.'); const zeroed = s => (s.tools.balance.tare ? 'Zero the empty balance first, so it shows the whole mass of the paper.' : null);

export const LAB = {
  id: 'l05-gravimetric', guide: 'list',
  sample: seed => ({ so4: new Draw(seed).between(0.0165, 0.0225, 5) }),
  bench: p => ({
    tools: ['balance', 'hotplate', 'filter', 'oven'],
    shelf: ['water', { id: 'sample', label: 'Water sample', kind: 'bottle', perMl: perMl({ 'SO4-2': p.so4, 'Na+': p.so4 * 2 + 0.01, 'Cl-': 0.01 }) }, { id: 'bacl2', label: '$\\ce{BaCl2}$, $0.100\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'Ba+2': 0.1, 'Cl-': 0.2 }) }, { id: 'hcl', label: '$\\ce{HCl}$, $1\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ 'H+': 1, 'Cl-': 1 }) }, 'agno3-dropper'],
    glass: [{ id: 'cylinder', ware: 'cylinder-100', label: 'Graduated cylinder' }, { id: 'beaker', ware: 'beaker-250', label: 'Beaker' }, { id: 'paper', ware: 'sheet', label: 'Filter paper' }]
  }),
  rows: [
    { id: 'paper', label: 'Empty filter paper', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: s => onPan(s) || zeroed(s) || (caught(s) > 1e-6 ? 'This has to be weighed before anything is on it. Start over with a clean paper.' : null) },
    { id: 'vol', label: '$\\ce{BaCl2}$ added', unit: '\\mathrm{mL}', dp: 0, auto: s => { const c = s.items.beaker; const n = caught(s) + Object.entries(c.c.aq).reduce((t, [k, v]) => t + (/^Ba/.test(k) ? v : 0), 0) + (c.c.solid['BaSO4(s)'] || 0); if (n > (s.vol || 0)) s.vol = n; return s.vol ? Math.round(s.vol * 1e4) : null; } },
    { id: 'dry1', label: 'Paper and solid, dried', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: s => onPan(s) || zeroed(s) || (caught(s) < 1e-4 ? 'There is no solid on the paper yet.' : !s.items.paper.dried ? 'The paper is still wet. Dry it in the oven first.' : null) },
    { id: 'dry2', label: 'Dried again', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: (s, v, p, r) => onPan(s) || zeroed(s) || (r.dry1 === undefined ? 'Record the first drying, then dry it again.' : (s.items.paper.dried || 0) < 30 ? 'Dry it once more in the oven before you weigh it again.' : Math.abs(v - r.dry1) > 0.0021 ? 'It is still losing mass, so there is still water in it. Dry it again, then record both dryings.' : null) }
  ],
  steps: [
    { say: 'Weigh a clean filter paper.', done: (s, r) => r.paper > 0 },
    { say: 'Measure $100.0\\ \\mathrm{mL}$ of the sample into the beaker and add about $5\\ \\mathrm{mL}$ of $\\ce{HCl}$.', done: s => s.items.beaker.c.ml > 95 },
    { say: 'Warm the beaker on the hot plate. Wash the cylinder, and use it to add your volume of $\\ce{BaCl2}$.', done: s => (s.items.beaker.c.solid['BaSO4(s)'] || 0) + caught(s) > 1e-4 },
    { say: 'Keep it warm for ten minutes, so the grains grow.', done: s => s.t > 560 },
    { say: 'Lay the paper in the filter and pour the beaker through it.', done: s => caught(s) > 1e-4 },
    { say: 'Wash the solid with water until a drop of $\\ce{AgNO3}$ stays clear in what drips through.', done: s => s.tools.filter.tested === 'clear' },
    { say: 'Dry the paper in the oven and weigh it.', done: (s, r) => r.dry1 > 0 },
    { say: 'Dry it again and weigh it again. Stop when two masses agree.', done: (s, r) => r.dry2 > 0 }
  ],
  derived: [{ label: 'Mass of $\\ce{BaSO4}$', show: r => (r.dry2 ? `${solid(r).toFixed(3)} g` : '') }],
  quality: (r, p, s) => (result(r) < p.so4 * SO4 * 0.93 ? 'Add a little more $\\ce{BaCl2}$ to what ran through the filter and it clouds again: some sulfate was still there. Start over with a larger volume.' : s.tools.filter.tested !== 'clear' ? 'Other salts may still be on the solid. Start over, and wash until the silver test stays clear.' : null),
  calc: [
    { id: 'mol', label: 'Moles of $\\ce{BaSO4}$', unit: '\\mathrm{mol}', answer: r => solid(r) / BASO4, tol: 0.012 },
    { id: 'conc', label: 'Sulfate in the water', unit: '\\mathrm{g/L}', answer: r => result(r), tol: 0.015, slips: (v, want) => (Math.abs(v / (want * BASO4 / SO4) - 1) < 0.02 ? 'That is grams of $\\ce{BaSO4}$ in a liter. Only part of that mass is sulfate.' : null) }
  ],
  result, truth: p => p.so4 * SO4, resultLabel: 'Sulfate in the water', resultUnit: '\\mathrm{g/L}', dp: 2,
  /** `fault`: weighed straight off the filter, not dried. */
  *run(h, { fault = false, volume = 30 } = {}) {
    yield* h.put('paper', 'balance'); h.record('paper'); yield* h.fillTo('sample', 'cylinder', 100); h.key('pour', 'cylinder', 'beaker', { n: 1e3 }); yield; yield* h.pour('hcl', 'beaker', 5); yield* h.put('beaker', 'hotplate'); h.key('heat', 'hotplate', null, { v: 1 }); yield; yield* h.wait(300);
    h.key('rinse', 'cylinder'); h.item('cylinder').film = null; yield* h.fillTo('bacl2', 'cylinder', volume); h.key('pour', 'cylinder', 'beaker', { n: 1e3 }); yield; h.key('swirl', 'beaker'); yield* h.wait(600); h.record('vol'); yield* h.home('beaker'); yield* h.put('paper', 'filter'); for (let k = 0; k < 40 && h.item('beaker').c.ml > 0.5; k++) { h.key('filter', 'beaker', 'filter', { n: 15 }); yield; } if (h.item('beaker').c.ml > 0.01) h.key('filter', 'beaker', 'filter', { n: 1e3 });
    for (let k = 0; k < 12; k++) { h.key('wash', 'water', 'filter', { n: 8 }); yield; if (k % 3 === 2) { h.key('chloride', 'agno3-dropper', 'filter'); yield; if (h.s.tools.filter.tested === 'clear') break; } }
    if (fault) { yield* h.put('paper', 'balance'); h.record('dry1'); h.record('dry2'); return; }
    yield* h.put('paper', 'oven'); for (let k = 0; k < 4; k++) { h.key('dry', 'oven', null, { n: 15 }); yield; } yield* h.put('paper', 'balance'); h.record('dry1'); yield* h.put('paper', 'oven'); for (let k = 0; k < 2; k++) { h.key('dry', 'oven', null, { n: 15 }); yield; } yield* h.put('paper', 'balance'); h.record('dry2');
  }
};
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: what is the best way to be sure that every sulfate ion ends up in the solid?', facts: 'The question for this lab is how many grams of sulfate are in a liter of this water. $\\ce{Ba^2+ + SO4^2- -> BaSO4(s)}$ makes a solid that hardly dissolves, and a solid can be weighed.',
    options: [{ id: 'less', label: 'Add less $\\ce{Ba^2+}$ than sulfate' }, { id: 'same', label: 'Add exactly as much $\\ce{Ba^2+}$ as sulfate' }, { id: 'more', label: 'Add more $\\ce{Ba^2+}$ than sulfate' }],
    hints: ['Look at which ion you want none of left in the water.', 'Compare what is left over in each of the three cases.', 'If barium is the one left over, every sulfate has found a partner.'],
    reward: { text: 'Your guess is kept. You will choose the amount yourself at the bench.' }
  },
  {
    kind: 'do', title: 'Catch the sulfate', prompt: 'What mass of barium sulfate comes out of $100.0\\ \\mathrm{mL}$ of the water?', open: { ask: '**Your choice:** how much $0.100\\ \\mathrm{M}$ $\\ce{BaCl2}$ to add: $10$, $30$ or $50\\ \\mathrm{mL}$. Water like this holds about $0.02\\ \\mathrm{M}$ sulfate.' },
    hints: ['Look at the moles of sulfate that $100\\ \\mathrm{mL}$ of this kind of water holds.', 'Compare them with the moles of barium in each volume you could add.', 'If two weighings after drying agree, the water is gone and what is left is the solid.'],
    reward: { text: 'Barium was left over, so the sulfate ran out. Drying until two masses agree is called drying **to constant mass**, and it shows that only solid is being weighed.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'How many grams of sulfate are in one liter of the water?', facts: '$\\ce{BaSO4}$ is $233.39\\ \\mathrm{g/mol}$ and $\\ce{SO4^2-}$ is $96.06\\ \\mathrm{g/mol}$. The sample was $100.0\\ \\mathrm{mL}$.',
    hints: ['Start with the mass of the solid alone: the paper comes off.', 'Compare moles of $\\ce{BaSO4}$ with moles of sulfate in it.', 'Turn the moles of sulfate into grams, then ask how many would be in ten times as much water.'],
    reward: { text: 'One mole of the solid holds one mole of sulfate, so the balance counted ions you could not see.', math: r => ({ find: 'the sulfate in one liter of the water', steps: [
      { tex: `m = ${r.dry2.toFixed(3)} - ${r.paper.toFixed(3)} = ${solid(r).toFixed(3)}\\ \\mathrm{g}`, say: 'Take the paper off to leave the solid.' },
      { tex: `n = \\frac{${solid(r).toFixed(3)}\\ \\mathrm{g}}{233.39\\ \\mathrm{g/mol}} = \\hl{${(solid(r) / BASO4 * 1000).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}}`, say: 'Turn it into moles, because the formula pairs ions one to one.' },
      { tex: `m_{\\ce{SO4^2-}} = ${(solid(r) / BASO4 * 1000).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}\\times96.06\\ \\mathrm{g/mol} = \\hl{${(solid(r) / BASO4 * SO4).toFixed(4)}\\ \\mathrm{g}}`, say: 'The same moles of sulfate, as grams.' },
      { tex: `\\frac{${(solid(r) / BASO4 * SO4).toFixed(4)}\\ \\mathrm{g}}{0.1000\\ \\mathrm{L}} = \\hl{${result(r).toFixed(2)}\\ \\mathrm{g/L}}`, say: 'Divide by the liters of water it came from.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'high', prompt: 'If the solid is weighed before it is dry, how does the sulfate come out?', miss: 'The run says otherwise. The balance weighs whatever is on the pan, and water is on it too.',
    hints: ['Look at the last mass in the two runs.', 'Compare what is on the paper when it is wet and when it is dry.', 'If water is weighed as though it were $\\ce{BaSO4}$, the mass of solid is too large.'],
    reward: { text: 'The water in the paper was counted as solid. Losing some solid on the way to the paper would have done the opposite.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your result from the true value, as a percent of the true value?',
    hints: ['Look at the two values in the table above.', 'Compare their difference with the true value.', 'Divide the difference by the true value, then multiply by 100.'],
    reward: { text: 'Weighing a solid is slow and very exact. A good balance and a patient oven do most of the work.' }
  }
];
export const DEBRIEF = 'You turned dissolved sulfate into a solid with more barium than it needed, washed and dried it until its mass stopped changing, and weighed the answer.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
