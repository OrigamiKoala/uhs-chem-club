/** L4 — Which salt makes the cheapest hand warmer? Three salts in a foam cup with a lid. Guided. */
import { Draw } from '../../lab/samples.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit05/q2-calorimetry'];
const KINDS = { ca: { salt: 'cacl2', solid: 'CaCl2(s)', ions: 'Ca+2', tex: '\\ce{CaCl2}' }, mg: { salt: 'mgso4', solid: 'MgSO4(s)', ions: 'Mg+2', tex: '\\ce{MgSO4}' }, am: { salt: 'nh4no3', solid: 'NH4NO3(s)', ions: 'NH4+', tex: '\\ce{NH4NO3}' } };
const WATER = 50; const C = 4.18;
const heat = (r, k) => (WATER + r[`${k}m`]) * C * (r[`${k}1`] - r[`${k}0`]) / 1000; const perGram = (r, k) => heat(r, k) / r[`${k}m`]; const cost = (r, p, k) => p[k] / perGram(r, k);
const inCup = (s, k) => { const c = s.items.cup.c; const q = KINDS[k]; return Object.entries(c.aq).reduce((t, [id, n]) => t + (id === q.ions || (k === 'mg' && id === 'MgSO4(aq)') || (k === 'am' && id === 'NH3') ? n : 0), 0) + (c.solid[q.solid] || 0); };
const others = (s, k) => Object.keys(KINDS).some(q => q !== k && inCup(s, q) > 1e-4);
const before = k => s => (s.tools.probe.in !== 'cup' ? 'Put the thermometer in the cup first.' : Math.abs(s.items.cup.c.ml - WATER) > 1.5 ? 'The cup should hold $50.0\\ \\mathrm{mL}$ of fresh water. Measure it with the cylinder.' : ['ca', 'mg', 'am'].some(q => inCup(s, q) > 1e-4) ? `There is already salt in the cup. Empty it, wash it, and start again with water for $${KINDS[k].tex}$.` : null);
const after = k => s => { const n = inCup(s, k); return s.tools.probe.in !== 'cup' ? 'Put the thermometer in the cup first.' : n < 1e-3 ? `The cup holds no $${KINDS[k].tex}$ yet.` : others(s, k) ? 'Two salts are in the cup. Empty it, wash it, and run this one again.' : (s.items.cup.c.solid[KINDS[k].solid] || 0) > n * 0.02 ? 'Some of the salt is still solid. Swirl until it is gone.' : null; };
const one = (k, n) => [
  { id: `${k}m`, label: `$${KINDS[k].tex}$: mass`, unit: '\\mathrm{g}', dp: 3, from: 'balance', range: [3.5, 7], off: 'Aim for about $5\\ \\mathrm{g}$ of salt, with the boat zeroed out.' },
  { id: `${k}0`, label: `$${KINDS[k].tex}$: water before`, unit: '^\\circ\\mathrm{C}', dp: 1, from: 'probe', check: before(k) }, { id: `${k}1`, label: `$${KINDS[k].tex}$: ${n}`, unit: '^\\circ\\mathrm{C}', dp: 1, from: 'probe', check: after(k) }
];

export const LAB = {
  id: 'l04-heat', guide: 'guided',
  sample: seed => { const d = new Draw(seed); const near = d.next() < 0.5; return { ca: d.between(near ? 1.1 : 2.4, near ? 1.5 : 3, 1), mg: d.between(near ? 2.3 : 1, near ? 3 : 1.4, 1), am: d.between(0.8, 1.2, 1) }; },
  bench: () => ({
    tools: ['balance', 'probe'], shelf: ['water', { id: 'cacl2', scoop: 1.4 }, { id: 'mgso4', scoop: 1.4 }, { id: 'nh4no3', scoop: 1.4 }],
    glass: [{ id: 'cylinder', ware: 'cylinder-50', label: 'Graduated cylinder' }, { id: 'cup', ware: 'cup', label: 'Foam cup' }, { id: 'boat', ware: 'boat', label: 'Weighing boat' }]
  }),
  rows: [...one('ca', 'highest'), ...one('mg', 'highest'), ...one('am', 'lowest')],
  steps: [
    { say: 'Measure $50.0\\ \\mathrm{mL}$ of water in the cylinder and pour it into the foam cup.', why: 'The water is what the heat goes into, so its mass has to be known. Foam lets very little heat out.', point: ['water', 'cylinder', 'cup'], done: s => Math.abs(s.items.cup.c.ml - WATER) < 1.5 || s.items.cup.c.ml > 30 },
    { say: 'Put the thermometer in the cup and record the temperature for $\\ce{CaCl2}$.', why: 'Only the change matters, so the start has to be written down.', point: ['probe', 'cup'], rows: ['ca0'], done: (s, r) => r.ca0 !== undefined },
    { say: 'Zero the boat on the balance, tip in about $5\\ \\mathrm{g}$ of $\\ce{CaCl2}$, and record the mass.', why: 'Near $5\\ \\mathrm{g}$ is close enough, as long as you know what it is.', point: ['cacl2', 'boat', 'balance'], rows: ['cam'], done: (s, r) => r.cam > 0 },
    { say: 'Tip the salt into the cup and put the lid on.', why: 'Most of the heat that gets away leaves through the top.', point: ['boat', 'cup'], done: (s, r) => (inCup(s, 'ca') > 1e-3 && Boolean(s.items.cup.lid)) || r.ca1 !== undefined },
    { say: 'Swirl until the salt is gone, then record the highest temperature.', why: 'After that the cup only cools.', point: ['cup', 'probe'], rows: ['ca1'], done: (s, r) => r.ca1 !== undefined },
    { say: 'Empty and wash the cup, then do the same with $\\ce{MgSO4}$.', why: 'The same water, the same mass and the same lid make it a fair comparison.', point: ['cup', 'cylinder', 'mgso4'], rows: ['mg0', 'mgm', 'mg1'], done: (s, r) => r.mg1 !== undefined },
    { say: 'Empty and wash the cup, then do the same with $\\ce{NH4NO3}$.', why: 'Watch which way the temperature goes.', point: ['cup', 'cylinder', 'nh4no3'], rows: ['am0', 'amm', 'am1'], done: (s, r) => r.am1 !== undefined }
  ],
  derived: [{ label: 'Change, $\\ce{CaCl2}$', show: r => (r.ca1 === undefined ? '' : `${(r.ca1 - r.ca0).toFixed(1)} °C`) }, { label: 'Change, $\\ce{MgSO4}$', show: r => (r.mg1 === undefined ? '' : `${(r.mg1 - r.mg0).toFixed(1)} °C`) }, { label: 'Change, $\\ce{NH4NO3}$', show: r => (r.am1 === undefined ? '' : `${(r.am1 - r.am0).toFixed(1)} °C`) }],
  quality: r => (r.ca1 - r.ca0 < 8 || r.mg1 - r.mg0 < 8 ? 'One of the warm runs warmed very little. Was the lid on, and was all the salt tipped in? Run it again.' : null),
  calc: [
    { id: 'cg', label: 'Heat from each gram of $\\ce{CaCl2}$', unit: '\\mathrm{kJ/g}', answer: r => perGram(r, 'ca'), tol: 0.02, slips: (v, want, r) => (Math.abs(v / (want * WATER / (WATER + r.cam)) - 1) < 0.01 ? 'The salt is part of what warmed up. Add its mass to the water\'s.' : null) },
    { id: 'mg', label: 'Heat from each gram of $\\ce{MgSO4}$', unit: '\\mathrm{kJ/g}', answer: r => perGram(r, 'mg'), tol: 0.02 },
    { id: 'cc', label: 'Cost of $1\\ \\mathrm{kJ}$ from $\\ce{CaCl2}$', unit: '\\text{cents}', answer: (r, p) => cost(r, p, 'ca'), tol: 0.03, slips: (v, want, r, p) => (Math.abs(v / (p.ca * perGram(r, 'ca')) - 1) < 0.03 ? 'That is cents times kilojoules. You need cents for one kilojoule, so divide.' : null) },
    { id: 'mc', label: 'Cost of $1\\ \\mathrm{kJ}$ from $\\ce{MgSO4}$', unit: '\\text{cents}', answer: (r, p) => cost(r, p, 'mg'), tol: 0.03 }
  ],
  result: r => perGram(r, 'ca'), truth: () => 81.3 / 110.98, resultLabel: 'Heat from each gram of $\\ce{CaCl2}$', resultUnit: '\\mathrm{kJ/g}', dp: 3,
  /** `fault`: the lid left off for every run. */
  *run(h, { fault = false } = {}) {
    for (const k of Object.keys(KINDS)) {
      if (h.item('cup').c.ml > 1) { h.key('rinse', 'cup'); yield; } if (h.item('cup').lid) h.key('lid', 'cup'); h.item('cup').film = null; yield* h.fillTo('water', 'cylinder', 50); h.key('pour', 'cylinder', 'cup', { n: 1e3 }); yield; if (h.s.tools.probe.in !== 'cup') { h.key('dip', 'probe', 'cup'); yield; } h.record(`${k}0`);
      yield* h.weigh(KINDS[k].salt, 'boat', 5, 0.05); h.record(`${k}m`); yield* h.home('boat'); h.key('tip', 'boat', 'cup', { v: 'rinse' }); if (!fault) h.key('lid', 'cup'); yield; for (let n = 0; n < (fault ? 14 : 6); n++) { h.key('swirl', 'cup'); yield; } h.record(`${k}1`);
    }
  }
};
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: when a salt dissolves in water, which way does the temperature go?',
    facts: p => `A hand warmer holds a salt and a pouch of water. The question for this lab is which salt gives heat for the least money. Calcium chloride costs $${p.ca.toFixed(1)}$ cents a gram, magnesium sulfate $${p.mg.toFixed(1)}$, and ammonium nitrate $${p.am.toFixed(1)}$.`,
    options: [{ id: 'up', label: 'Always up' }, { id: 'down', label: 'Always down' }, { id: 'either', label: 'It depends on the salt' }],
    hints: ['Look at the two things that happen: ions leave the crystal, and water gathers around them.', 'Compare which of the two takes energy in and which gives it out.', 'If the two differ from salt to salt, their sum can fall on either side of zero.'],
    reward: { text: 'Your guess is kept. Three salts will test it.' }
  },
  {
    kind: 'do', title: 'Three salts, one cup', prompt: 'How far does each salt change the temperature of the same $50.0\\ \\mathrm{mL}$ of water?',
    hints: ['Look at the step on this card: the things it needs are marked in green.', 'Compare the thermometer before the salt goes in with the farthest it gets after.', 'If the change is smaller than it was for a friend, ask where heat could have left the cup.'],
    reward: { text: 'Two salts warmed the water and one cooled it. Dissolving $\\ce{NH4NO3}$ takes in more energy than it gives out, so it belongs in a cold pack.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'How much heat does each gram give, and what does one kilojoule cost?',
    facts: p => `Use $q = mc\\,\\Delta T$ with the mass of water **and** salt, and $c = 4.18\\ \\mathrm{J/(g\\cdot{}^\\circ C)}$. Prices for a gram: $\\ce{CaCl2}$ $${p.ca.toFixed(1)}$ cents, $\\ce{MgSO4}$ $${p.mg.toFixed(1)}$ cents.`,
    hints: ['Start with the mass that warmed up: $50.0\\ \\mathrm{g}$ of water and the salt in it.', 'Compare joules with kilojoules before you divide by grams of salt.', 'If a gram costs so many cents and gives so many kilojoules, cents divided by kilojoules is the cost of one.'],
    reward: {
      text: (book, p) => `${cost(book.rows, p, 'ca') < cost(book.rows, p, 'mg') ? 'Calcium chloride' : 'Magnesium sulfate'} gives heat for less. The two salts give nearly the same heat for each gram, so the price decides.`,
      math: (r, p) => ({ find: 'the cost of one kilojoule from calcium chloride', steps: [
        { tex: `q = (50.0 + ${r.cam.toFixed(3)})\\ \\mathrm{g}\\times4.18\\times${(r.ca1 - r.ca0).toFixed(1)} = \\hl{${heat(r, 'ca').toFixed(3)}\\ \\mathrm{kJ}}`, say: 'Everything in the cup warmed up, so the salt counts with the water.' },
        { tex: `\\frac{${heat(r, 'ca').toFixed(3)}\\ \\mathrm{kJ}}{${r.cam.toFixed(3)}\\ \\mathrm{g}} = \\hl{${perGram(r, 'ca').toFixed(3)}\\ \\mathrm{kJ/g}}`, say: 'Dividing by grams of salt makes runs of different sizes comparable.' },
        { tex: `\\frac{${p.ca.toFixed(1)}\\ \\text{cents/g}}{${perGram(r, 'ca').toFixed(3)}\\ \\mathrm{kJ/g}} = \\hl{${cost(r, p, 'ca').toFixed(2)}\\ \\text{cents/kJ}}`, say: 'Grams cancel and leave the price of one kilojoule.' }] })
    }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'low', prompt: 'If the lid stays off the cup, how does the heat from each gram of calcium chloride come out?',
    miss: 'The run says otherwise. Ask where some of the heat went while the salt was dissolving.',
    hints: ['Look at the highest temperature in the two runs.', 'Compare how much heat the salt gives out with how much the thermometer can see.', 'If heat leaves before you read the top, the change is smaller than the salt could make it.'],
    reward: { text: 'The salt gave out the same heat, but some left through the top before the thermometer could show it. Less warming was read as less heat.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your heat from each gram of calcium chloride from the accepted value, in percent?',
    hints: ['Look at the two values in the table above.', 'Compare their difference with the accepted value.', 'Divide the difference by the accepted value, then multiply by 100.'],
    reward: { text: 'A foam cup usually reads a few percent low. Some heat warms the cup and the thermometer, and some leaves, even with a lid.' }
  }
];
export const DEBRIEF = 'You measured the heat three salts trade with water, turned two of them into cents for a kilojoule, and saw what a missing lid costs.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
