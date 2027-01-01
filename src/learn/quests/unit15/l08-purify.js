/** L8 — How pure can this benzoic acid be made? Recrystallized from hot water, filtered, dried, melted. A step list, with the amount of water left open. */
import { Draw } from '../../lab/samples.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l05-gravimetric', 'unit06/q6-solution'];
const got = r => r.dry - r.paper; const back = r => got(r) / r.crude * 100; const held = s => s.items.paper.c.org?.benzoic || 0;
const pan = s => (s.items.paper.on !== 'balance' ? 'Put the paper on the balance first.' : s.tools.balance.tare ? 'Zero the empty balance first, so it shows the whole mass of the paper.' : null);

export const LAB = {
  id: 'l08-purify', guide: 'list', sample: seed => ({ part: new Draw(seed).between(0.9, 0.95, 3) }),
  bench: p => ({
    tools: ['balance', 'hotplate', 'ice', 'filter', 'oven', 'melt', 'watch'],
    shelf: ['water', { id: 'crude', label: 'Crude benzoic acid', kind: 'jar', scoop: 0.5, organic: 'benzoic', rgb: [0.84, 0.72, 0.52], mix: { benzoic: p.part, tar: 1 - p.part } }, { id: 'ethanol', label: 'Ethanol, flammable', kind: 'bottle', organic: 'ethanol' }],
    glass: [{ id: 'boat', ware: 'boat', label: 'Weighing boat' }, { id: 'cylinder', ware: 'cylinder-100', label: 'Graduated cylinder' }, { id: 'flask', ware: 'flask-250', label: 'Flask', condenser: false }, { id: 'paper', ware: 'sheet', label: 'Filter paper' }]
  }),
  rows: [
    { id: 'crude', label: 'Crude solid', unit: '\\mathrm{g}', dp: 3, from: 'balance', range: [1.5, 2.6], off: 'Aim for about $2\\ \\mathrm{g}$, with the boat zeroed out.' },
    { id: 'vol', label: 'Water used', unit: '\\mathrm{mL}', dp: 0, auto: s => { const c = s.items.flask.c; if (c.org?.benzoic > 0.5 && !s.items.flask.on && c.ml > 5 && s.did.heat === undefined) s.used = Math.round(c.ml); return s.used || null; } },
    { id: 'paper', label: 'Empty filter paper', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: s => pan(s) || (held(s) > 1e-3 ? 'This has to be weighed before anything is on it.' : null) },
    { id: 'dry', label: 'Paper and crystals, dried', unit: '\\mathrm{g}', dp: 3, from: 'balance', check: s => pan(s) || (held(s) < 0.05 ? 'There are no crystals on the paper yet.' : (s.items.paper.damp || 0) > 0.01 ? 'The crystals are still wet. Dry them in the oven for longer.' : null) },
    { id: 'lo', label: 'First melts at', unit: '^\\circ\\mathrm{C}', dp: 0, get: s => s.tools.melt.read?.[0] ?? null }, { id: 'hi', label: 'All melted at', unit: '^\\circ\\mathrm{C}', dp: 0, get: s => s.tools.melt.read?.[1] ?? null }
  ],
  steps: [
    { say: 'Weigh about $2\\ \\mathrm{g}$ of the crude solid, and weigh a clean filter paper.', done: (s, r) => r.crude > 0 && r.paper > 0 }, { say: 'Tip the solid into the flask and add your volume of water.', done: s => s.items.flask.c.ml > 5 || held(s) > 0.05 },
    { say: 'Heat the flask on **Hot** until it boils and the solid is gone.', done: s => s.items.flask.c.T > 365 || held(s) > 0.05 }, { say: 'Take it off the heat and let it cool by itself for half an hour. Then cool it in ice for ten minutes.', done: s => (s.items.flask.c.T < 283 && s.t > 1800) || held(s) > 0.05 },
    { say: 'Pour it through the paper in the vacuum filter, and wash once with a little water.', done: s => held(s) > 0.05 }, { say: 'Dry the crystals in the oven and weigh them.', done: (s, r) => r.dry > 0 }, { say: 'Pack a capillary with the dry crystals and heat the melting block slowly.', done: (s, r) => r.hi > 0 }
  ],
  quality: (r, p) => (back(r) > p.part * 100 + 1 ? 'There is more on the paper than there was benzoic acid in the jar, so something else is being weighed. Is it dry, and did the brown stay in the water?' : r.vol < 34 ? 'In so little water some of the solid never dissolved, and its dirt went with it onto the paper. Start over with more water.' : back(r) < p.part * 100 - 11.5 ? 'A good part of the acid stayed dissolved and ran through the filter. Start over with less water, or cool it in ice before you filter.' : null),
  calc: [
    { id: 'back', label: 'Crystals, as a percent of the crude solid', unit: '\\%', answer: back, tol: 0.012 },
    { id: 'lost', label: 'Benzoic acid left in the cold water, at $0.17\\ \\mathrm{g}$ in $100\\ \\mathrm{mL}$', unit: '\\mathrm{g}', answer: r => r.vol * 0.0017, tol: 0.03, abs: 0.002 },
    { id: 'pure', label: 'How pure the crystals are', options: [{ id: 'yes', label: 'Nearly pure: they melt sharply, close to $122\\ ^\\circ\\mathrm{C}$' }, { id: 'no', label: 'Not pure: they melt low, over a wide range' }], answer: r => (r.hi >= 120 && r.hi - r.lo <= 3 ? 'yes' : 'no'), miss: 'Set your two temperatures beside $122\\ ^\\circ\\mathrm{C}$. Dirt lowers the melting point and spreads it out.' }
  ],
  result: back, truth: p => p.part * 100, truthLabel: 'Benzoic acid in the crude solid', resultLabel: 'Crystals recovered from the crude solid', resultUnit: '\\%', dp: 1,
  /** `fault`: the crystals weighed wet, straight off the filter. */
  *run(h, { fault = false, water = 50 } = {}) {
    yield* h.weigh('crude', 'boat', 2, 0.05); h.record('crude'); yield* h.home('boat'); yield* h.put('paper', 'balance'); h.key('tare', 'balance'); yield* h.home('paper'); h.key('tare', 'balance'); yield* h.put('paper', 'balance'); h.record('paper'); h.key('tip', 'boat', 'flask', { v: 'rinse' }); yield; yield* h.fillTo('water', 'cylinder', water); h.key('pour', 'cylinder', 'flask', { n: 1e3 }); yield; h.record('vol');
    yield* h.put('flask', 'hotplate'); h.key('heat', 'hotplate', null, { v: 2 }); yield; yield* h.wait(600); yield* h.home('flask'); yield* h.wait(1800); yield* h.put('flask', 'ice'); yield* h.wait(600); yield* h.home('flask'); yield* h.put('paper', 'filter'); h.key('swirl', 'flask'); h.key('filter', 'flask', 'filter', { n: 1e3 }); yield; h.key('wash', 'water', 'filter', { n: 8 }); yield; h.key('wash', 'water', 'filter', { n: 8 }); yield;
    if (!fault) { yield* h.put('paper', 'oven'); for (let k = 0; k < 4; k++) { h.key('dry', 'oven', null, { n: 15 }); yield; } } yield* h.put('paper', 'balance'); h.record('dry'); h.key('load', 'paper', 'melt'); yield; h.key('melt', 'melt'); yield; h.record('lo'); h.record('hi');
  }
};
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: when a hot solution of a solid with a little dirt in it cools, where does the dirt mostly end up?', facts: 'The question for this lab is how much of a crude benzoic acid you can get back as pure crystals. In $100\\ \\mathrm{mL}$ of water, $5.6\\ \\mathrm{g}$ of it dissolves at $100\\ ^\\circ\\mathrm{C}$ and $0.17\\ \\mathrm{g}$ at $0\\ ^\\circ\\mathrm{C}$.',
    options: [{ id: 'in', label: 'Inside the crystals' }, { id: 'out', label: 'Still in the water' }, { id: 'air', label: 'In the air' }],
    hints: ['Look at how each molecule joins a growing crystal: it has to fit.', 'Compare how much benzoic acid is in the flask with how little dirt there is.', 'If the cold water can still hold all of the dirt, none of it has to come out.'], reward: { text: 'Your guess is kept. The color of the crystals and their melting point will test it.' }
  },
  {
    kind: 'do', title: 'Recrystallize', prompt: 'What mass of crystals comes back, and at what temperature do they melt?', open: { ask: '**Your choice:** how much water to use for $2\\ \\mathrm{g}$: $20$, $50$ or $150\\ \\mathrm{mL}$.' },
    hints: ['Look at how much benzoic acid water holds at $100\\ ^\\circ\\mathrm{C}$ and at $0\\ ^\\circ\\mathrm{C}$.', 'Compare the least water that dissolves $2\\ \\mathrm{g}$ hot with the amounts you can choose.', 'Every extra milliliter keeps some acid dissolved in the cold, so a little more than the least is best.'],
    reward: { text: 'White crystals grew as the water cooled and the brown stayed behind. This is **recrystallization**. Ethanol would have needed a condenser, because its vapor burns.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What percent came back, how much stayed in the water, and how pure are the crystals?', facts: 'Pure benzoic acid melts at $122\\ ^\\circ\\mathrm{C}$, within a degree or two.',
    hints: ['Start with the crystals alone: the paper comes off.', 'Compare the volume of water you used with the $100\\ \\mathrm{mL}$ the solubility is given for.', 'If a solid melts sharply and at the right temperature, little else can be in it.'],
    reward: { text: 'You gave up a little acid to the cold water, and the dirt went with it.', math: r => ({ find: 'the percent that came back, and where the rest went', steps: [
      { tex: `\\frac{${r.dry.toFixed(3)} - ${r.paper.toFixed(3)}}{${r.crude.toFixed(3)}}\\times100 = \\hl{${back(r).toFixed(1)}\\%}`, say: 'Crystals alone, as a share of the crude solid.' }, { tex: `${r.vol.toFixed(0)}\\ \\mathrm{mL}\\times\\frac{0.17\\ \\mathrm{g}}{100\\ \\mathrm{mL}} = \\hl{${(r.vol * 0.0017).toFixed(3)}\\ \\mathrm{g}}`, say: 'Ice-cold water still holds this much, and it goes through the filter.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'high', prompt: 'If the crystals are weighed while they are still wet, how does the percent that came back come out?', miss: 'The run says otherwise. The balance cannot tell water from crystals.',
    hints: ['Look at the mass of the paper and crystals in the two runs.', 'Compare what is on the pan when the crystals are wet with what is there when they are dry.', 'If water is counted as crystals, more seems to have come back than did.'], reward: { text: 'Water was weighed as crystals. Wet crystals also melt low and over a wide range, so the melting point gives the mistake away.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is what you got back from all the benzoic acid in the crude solid, in percent?',
    hints: ['Look at the two percents in the table above.', 'Compare their difference with the share of benzoic acid in the crude solid.', 'Divide the difference by the true share, then multiply by 100.'], reward: { text: 'You cannot get it all back. Purity is bought with yield, and the skill is to pay as little as you can.' }
  }
];
export const DEBRIEF = 'You dissolved a dirty solid in just enough hot water, let it crystallize slowly, and proved that it was clean by how sharply it melts.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
