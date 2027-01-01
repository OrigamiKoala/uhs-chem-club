/** L3 — How strong is the vinegar? NaOH standardized against KHP, then two titrations of vinegar. Guided: one instruction at a time. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { pink } from '../../lab/hands.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l01-standard', 'unit09/q9-titrate'];
const KHP = 204.22;
const used = (r, a, b) => r[b] - r[a];
const base = r => r.mass / KHP / used(r, 'k0', 'k1') * 1000;
const vinegar = (r, c = base(r)) => (used(r, 'a0', 'a1') + used(r, 'b0', 'b1')) / 2 * c / 5;
const inFlask = (s, id) => s.items.flask.c.aq[id] || 0;
const pinkNow = s => pink(s.items.flask.look);

export const LAB = {
  id: 'l03-titrate', guide: 'guided',
  sample: seed => { const d = new Draw(seed); return { base: d.between(0.19, 0.21), acid: d.between(0.82, 0.92) }; },
  bench: p => ({
    tools: ['balance'],
    shelf: ['water', { id: 'khp', scoop: 0.24 }, { id: 'naoh', label: '$\\ce{NaOH}$, about $0.2\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ 'Na+': p.base, 'OH-': p.base }) }, { id: 'vinegar', label: 'Vinegar', kind: 'bottle', perMl: perMl({ CH3COOH: p.acid }) }, 'phph'],
    glass: [
      { id: 'flask', ware: 'flask-250', label: 'Flask' }, { id: 'pipet', ware: 'pipet-5', label: '$5.00\\ \\mathrm{mL}$ pipet' },
      { id: 'buret', ware: 'buret-50', label: 'Buret', film: { ml: 0.9, perMl: perMl({}) } }
    ]
  }),
  rows: [
    { id: 'mass', label: 'Mass of KHP', unit: '\\mathrm{g}', dp: 3, from: 'balance', range: [0.4, 1.9] },
    { id: 'k0', label: 'KHP: buret at the start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'k1', label: 'KHP: buret at the end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret', after: 'k0' },
    { id: 'a0', label: 'Vinegar 1: start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'a1', label: 'Vinegar 1: end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret', after: 'a0' },
    { id: 'b0', label: 'Vinegar 2: start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'b1', label: 'Vinegar 2: end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret', after: 'b0' }
  ],
  steps: [
    { say: 'Stand the dry flask on the balance and press its zero key.', why: 'Zeroing takes the flask off every reading after it.', point: ['flask', 'balance'], done: (s, r) => r.mass > 0 || s.items.flask.on === 'balance' && s.tools.balance.tare > 1 },
    { say: 'Tip about $0.8\\ \\mathrm{g}$ of KHP into the flask, then record its mass.', why: 'KHP is a **primary standard**: pure, dry and weighed exactly, so its moles are known.', point: ['khp', 'flask'], rows: ['mass'], done: (s, r) => r.mass > 0 },
    { say: 'Take the flask off the balance and add about $40\\ \\mathrm{mL}$ of water.', why: 'Only the moles of KHP matter here, so the water need not be measured.', point: ['water', 'flask'], done: s => inFlask(s, 'K+') > 1e-3 && s.items.flask.c.ml > 25 },
    { say: 'Let two drops of phenolphthalein fall into the flask.', why: 'It turns pink when the acid has run out.', point: ['phph', 'flask'], done: s => inFlask(s, 'HIn_phph') > 1e-6 },
    { say: 'Pour a little $\\ce{NaOH}$ into the top of the buret, then tap the buret and press Rinse with this and empty.', why: 'It was washed with water, and water left on the walls would dilute the base.', point: ['naoh', 'buret'], done: s => s.items.buret.rinsed === 'naoh' },
    { say: 'Fill the buret past the zero, then run a little to waste.', why: 'Running some out pushes the air bubble from the tip.', point: ['naoh', 'buret'], done: s => s.items.buret.c.ml > 30 && !s.items.buret.bubble && Boolean(s.items.buret.tipFull) },
    { say: 'Stand the flask under the tap. Read the buret and type the number in the data table.', why: 'This is where the buret starts. Read it at the lowest point of the liquid\'s curved surface, in the close-up.', point: ['flask', 'buret'], rows: ['k0'], done: (s, r) => s.items.flask.on === 'buret' && r.k0 !== undefined },
    { say: 'Run base in until one drop turns the flask pale pink and it stays.', why: 'Let it stream at first, then slow it to drops as the pink takes longer to fade.', point: ['buret'], done: (s, r) => pinkNow(s) || r.k1 !== undefined },
    { say: 'Read the buret again and type where it ends.', why: 'The difference is the volume that used up the KHP.', point: ['buret'], rows: ['k1'], done: (s, r) => r.k1 !== undefined },
    { say: 'Empty and wash the flask, then pipet in $5.00\\ \\mathrm{mL}$ of vinegar.', why: 'Drops of water in the flask change nothing, because they hold no acid.', point: ['flask', 'pipet', 'vinegar'], done: (s, r) => inFlask(s, 'CH3COOH') + inFlask(s, 'CH3COO-') > 1e-3 || r.a1 !== undefined },
    { say: 'Add water and two drops of indicator, then titrate to the same pale pink.', why: 'Record the buret before and after.', point: ['water', 'phph', 'buret'], rows: ['a0', 'a1'], done: (s, r) => r.a0 !== undefined && r.a1 !== undefined },
    { say: 'Do the vinegar once more, filling the buret first if it is low.', why: 'Two runs that agree show that neither was an accident.', point: ['flask', 'vinegar', 'buret'], rows: ['b0', 'b1'], done: (s, r) => r.b0 !== undefined && r.b1 !== undefined }
  ],
  quality(r) { const [x, y] = [used(r, 'a0', 'a1'), used(r, 'b0', 'b1')]; return Math.abs(x - y) > 0.25 ? 'The two vinegar runs are more than $0.25\\ \\mathrm{mL}$ apart. Clear the second one and run it again.' : null; },
  calc: [
    { id: 'base', label: 'Concentration of $\\ce{NaOH}$', unit: '\\mathrm{M}', answer: r => base(r), tol: 0.01 },
    { id: 'acid', label: 'Concentration of acetic acid', unit: '\\mathrm{M}', answer: r => vinegar(r), tol: 0.012 }
  ],
  result: r => vinegar(r), truth: p => p.acid, resultLabel: 'Acetic acid in the vinegar', resultUnit: '\\mathrm{M}', dp: 3,
  *run(h, { fault = false } = {}) {
    yield* h.weigh('khp', 'flask', 0.8); h.record('mass'); yield* h.home('flask'); yield* h.pour('water', 'flask', 40); h.key('pour', 'phph', 'flask', { n: 0.05 }); h.key('pour', 'phph', 'flask', { n: 0.05 }); yield;
    yield* h.fillBuret('naoh', 'buret'); yield* h.put('flask', 'buret'); h.record('k0'); yield* h.titrate('buret', pink); h.record('k1');
    for (const k of ['a', 'b']) {
      h.key('rinse', 'flask'); yield; if (fault && k === 'a') { h.key('rinse', 'buret'); yield* h.fillBuret('naoh', 'buret', { clear: false }); } else if (levelOf(h) > 25) yield* h.fillBuret('naoh', 'buret', { rinse: false });
      h.key('rinse-with', 'pipet', 'vinegar'); h.key('draw', 'pipet', 'vinegar'); yield; h.key('drain', 'pipet', 'flask'); yield; yield* h.pour('water', 'flask', 30); h.key('pour', 'phph', 'flask', { n: 0.05 }); h.key('pour', 'phph', 'flask', { n: 0.05 }); yield; if (!h.item('flask').on) yield* h.put('flask', 'buret');
      if (fault && k === 'b') { h.key('rinse', 'buret'); yield* h.home('flask'); yield* h.fillBuret('naoh', 'buret', { clear: false }); yield* h.put('flask', 'buret'); }
      h.record(`${k}0`); yield* h.titrate('buret', pink); h.record(`${k}1`);
    }
  }
};
import { levelRead } from '../../lab/bench.js';
const levelOf = h => levelRead(h.item('buret'));

export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
export const STAGES = [
  {
    kind: 'predict', title: 'The question',
    prompt: 'Predict: how much $0.2\\ \\mathrm{M}$ base will it take to use up the acid in $5.00\\ \\mathrm{mL}$ of this vinegar?',
    facts: 'The question for this lab is the concentration of acetic acid in the vinegar. Most vinegar holds a little under $1\\ \\mathrm{M}$.',
    options: [{ id: 'five', label: 'About $5\\ \\mathrm{mL}$' }, { id: 'twenty', label: 'About $20\\ \\mathrm{mL}$' }, { id: 'hundred', label: 'About $100\\ \\mathrm{mL}$' }],
    hints: ['Look at the two concentrations.', 'Compare how many moles one milliliter of each liquid holds.', 'If the vinegar holds more per milliliter, it takes more milliliters of base to match it.'],
    reward: { text: 'Your guess is kept. The buret will show how close it was.' }
  },
  {
    kind: 'do', title: 'Titrate',
    prompt: 'What volume of base does it take to use up the KHP, and then the vinegar?',
    hints: ['Look at the step on this card: the things it needs are marked in green.', 'Compare the color in the flask before and after each drop.', 'If the whole flask holds a pale pink for good, the acid is used up and the drop that did it is the end.'],
    reward: { text: 'The pink stays when the base has used up all the acid. That is the **end point**, and the two vinegar runs reached it at nearly the same volume.' }
  },
  {
    kind: 'calc', title: 'Calculate',
    prompt: 'What are the concentrations of the base and of the acid, from your own readings?',
    facts: 'One mole of $\\ce{NaOH}$ uses up one mole of KHP or of acetic acid. KHP is $204.22\\ \\mathrm{g/mol}$.',
    hints: ['Start with the KHP rows: they are the only ones with a mass.', 'Compare moles of KHP with the liters of base that used it up.', 'The base\'s concentration times the liters used on the vinegar gives moles of acid, and those came from $5.00\\ \\mathrm{mL}$.'],
    reward: {
      text: 'The KHP fixed the strength of the base, and the base then fixed the strength of the vinegar.',
      math: r => { const v = used(r, 'k0', 'k1'); const a = (used(r, 'a0', 'a1') + used(r, 'b0', 'b1')) / 2; const c = base(r); return { find: 'the concentration of acetic acid in the vinegar', key: [['V_{\\text{KHP}}', 'base used on the KHP'], ['V_{\\text{acid}}', 'average base used on the vinegar']], steps: [
        { tex: `n_{\\text{KHP}} = \\frac{${r.mass.toFixed(3)}\\ \\mathrm{g}}{204.22\\ \\mathrm{g/mol}} = ${(r.mass / KHP * 1000).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}`, say: 'Turn the mass of KHP into moles, because acid and base react mole for mole.' },
        { tex: `c_{\\ce{NaOH}} = \\frac{${(r.mass / KHP * 1000).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}}{${(v / 1000).toFixed(5)}\\ \\mathrm{L}} = \\hl{${c.toFixed(4)}\\ \\mathrm{M}}`, say: 'The same number of moles of base came out of the buret, so divide by its volume in liters.' },
        { tex: `n_{\\text{acid}} = ${c.toFixed(4)}\\ \\mathrm{M} \\times ${(a / 1000).toFixed(5)}\\ \\mathrm{L} = \\hl{${(c * a).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}}`, say: 'Now the base is known, its average volume gives the moles of acid in the vinegar.' },
        { tex: `c_{\\text{acid}} = \\frac{${(c * a).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}}{0.00500\\ \\mathrm{L}} = \\hl{${vinegar(r).toFixed(3)}\\ \\mathrm{M}}`, say: 'Those moles came from the pipet, so divide by the volume it holds.' }] }; }
    }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'high',
    prompt: 'If an air bubble sits in the buret tip and escapes during each vinegar run, how does the acid\'s concentration come out?',
    miss: 'The run says otherwise. The bubble left the tip and base took its place, so ask whether the buret then reads more or less than what fell in the flask.',
    hints: ['Watch the buret tip during the run.', 'Compare what left the buret\'s scale with what reached the flask.', 'If the scale counts base that only filled the tip, the volume is larger than what reacted.'],
    reward: { text: 'The scale counted base that only filled the space the bubble left. A volume that is too large gives a concentration that is too high.' }
  },
  {
    kind: 'report', title: 'Report',
    prompt: 'How far is your result from the true value, as a percent of the true value?',
    hints: ['Look at the two concentrations in the table above.', 'Compare their difference with the true value.', 'Divide the difference by the true value, then multiply by 100.'],
    reward: { text: 'A careful titration lands within about 1%. Water left in the flask would not have changed that, but water left in the buret would.' }
  }
];
export const DEBRIEF = 'You titrated a known mass of KHP to learn the base, then used the base to learn the vinegar. Two runs agreed, so the number can be trusted.';
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
