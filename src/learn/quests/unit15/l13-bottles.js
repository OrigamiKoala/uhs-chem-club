/** L13 — Six bottles have lost their labels. Nothing but the bottles, test tubes and pH paper. Own procedure: six names to report. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit07/q14-tests'];
const SIX = { hcl: { label: '$\\ce{HCl}$', ions: { 'H+': 1, 'Cl-': 1 } }, nh3: { label: '$\\ce{NH3}$', ions: { NH3: 1 } }, na2co3: { label: '$\\ce{Na2CO3}$', ions: { 'Na+': 1, 'CO3-2': 0.5 } }, bacl2: { label: '$\\ce{BaCl2}$', ions: { 'Ba+2': 0.1, 'Cl-': 0.2 } }, agno3: { label: '$\\ce{AgNO3}$', ions: { 'Ag+': 0.1, 'NO3-': 0.1 } }, na2so4: { label: '$\\ce{Na2SO4}$', ions: { 'Na+': 0.2, 'SO4-2': 0.1 } } };
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const LAB = {
  id: 'l13-bottles', guide: 'own', sample: seed => ({ order: new Draw(seed).shuffle(Object.keys(SIX)) }),
  bench: p => ({ tools: ['paper'], shelf: [...p.order.map((id, n) => ({ id: LETTERS[n], label: `Bottle ${LETTERS[n]}`, short: LETTERS[n], kind: 'dropper-bottle', ware: 'bottle', perMl: perMl(SIX[id].ions) }))], glass: [1, 2, 3].map(n => ({ id: `t${n}`, ware: 'tube', label: 'Test tube' })) }),
  ready: (s, book) => book.notes.length >= 3, notReady: 'Write down what you saw first: three notes at least.',
  model: ['Touch a drop of each bottle to the pH paper. One is strongly acidic, two are basic, and three are near $7$.', 'Add the acid to each of the two basic ones. The one that fizzes is $\\ce{Na2CO3}$, and the other is $\\ce{NH3}$.', 'Add the acid to each of the three that are near $7$. Only $\\ce{AgNO3}$ goes cloudy, with $\\ce{AgCl}$.', 'Two are left. Add $\\ce{Na2CO3}$ to each. The one that goes cloudy is $\\ce{BaCl2}$, with $\\ce{BaCO3}$, and the last is $\\ce{Na2SO4}$.'],
  rows: [], steps: [],
  answer: {
    slots: () => LETTERS.map(l => ({ id: l, label: `Bottle ${l}` })), options: () => Object.entries(SIX).map(([id, q]) => ({ id, label: q.label })),
    grade(got, p) { const wrong = LETTERS.filter((l, n) => got[l] !== p.order[n]); const twice = new Set(Object.values(got)).size < 6; return wrong.length ? { ok: false, text: twice ? 'Two bottles have the same name, and no two hold the same thing.' : `${6 - wrong.length} of the six are right. Ask which two of your names would fit the same things you saw.` } : { ok: true, text: 'All six are right.' }; }
  },
  result: null, truth: p => p.order, dp: 0,
  /** Names worked out from what is seen, never from the sample. `fault`: the carbonate is tried on the three neutral ones and the acid is not, so silver and barium both go cloudy and are named in the order they came. */
  *run(h, { fault = false } = {}) {
    const paper = {}; for (const l of LETTERS) { h.key('dip', 'paper', l); yield; paper[l] = h.s.tools.paper.read; } const acid = LETTERS.find(l => paper[l] <= 2); const basic = LETTERS.filter(l => paper[l] >= 9); const rest = LETTERS.filter(l => l !== acid && !basic.includes(l)); let n = 0;
    const mix = function* (a, b) { const t = `t${(n++ % 3) + 1}`; if (h.item(t).c.ml) { h.key('rinse', t); h.item(t).film = null; } h.key('pour', a, t, { n: 2 }); yield; h.key('pour', b, t, { n: 2 }); yield; const k = h.item(t); return { fizz: Boolean(k.fizz || k.look.gas > 1e-7 || (k.c.aq['CO2(aq)'] || 0) / k.c.ml > 2e-5), solid: (k.look.solids || []).reduce((a, q) => a + q.g, 0) > 0.002 }; };
    const named = { [acid]: 'hcl' }; let soda = basic[0]; for (const l of basic) { const seen = yield* mix(l, acid); if (seen.fizz) soda = l; } for (const l of basic) named[l] = l === soda ? 'na2co3' : 'nh3';
    if (fault) { const cloudy = ['agno3', 'bacl2']; for (const l of rest) { const seen = yield* mix(l, soda); named[l] = seen.solid ? cloudy.shift() : 'na2so4'; } h.rows = { ...h.rows, ...named }; return; }
    const left = []; for (const l of rest) { const seen = yield* mix(l, acid); if (seen.solid) named[l] = 'agno3'; else left.push(l); } for (const l of left) { const seen = yield* mix(l, soda); named[l] = seen.solid ? 'bacl2' : 'na2so4'; } h.rows = { ...h.rows, ...named };
  }
};
const facts = 'In the bottles, in no order: $\\ce{HCl}$, $\\ce{NH3}$, $\\ce{Na2CO3}$, $\\ce{BaCl2}$, $\\ce{AgNO3}$ and $\\ce{Na2SO4}$, all dissolved in water. All six are colorless.';
export const STAGES = [
  {
    kind: 'write', title: 'Write a procedure', prompt: 'How would you tell six colorless liquids apart with only each other, test tubes and pH paper?', facts,
    hints: ['Look at which of the six are not near pH $7$.', 'Compare what a strong acid does to each of the other five.', 'A table with the six along both sides shows which pairs fizz, which go cloudy, and which do nothing.'], reward: { text: 'Your procedure stays beside you at the bench. You can change your mind there.' }
  },
  {
    kind: 'do', title: 'Do the lab', prompt: 'What does each mixture show you?', facts,
    hints: ['Look for bubbles and for a cloudy white, and write down which pair gave it.', 'Compare the two basic bottles with each other by mixing each with the acid.', 'As soon as you can name one bottle, it becomes a test for the others.'], reward: { text: 'Your notes hold what you saw. The names come from them alone.' }
  },
  {
    kind: 'answer', title: 'Name them', prompt: 'What is in each of the six bottles?', facts,
    hints: ['Start with the bottle that turned the paper red.', 'Compare the bottles by which of the others they went cloudy with.', 'If two bottles could trade names and your notes would still fit, one more mixture is needed.'], reward: { text: 'Every name came from something you saw happen. Chemists call this **qualitative analysis**.' }
  },
  {
    kind: 'model', title: 'Another way', prompt: 'Where does this procedure differ from yours?',
    hints: ['Count the mixtures it needs.', 'Compare which bottle each one names first.', 'Other orders work too, as long as every pair of names is told apart somewhere.'], reward: { text: 'It needs seven mixtures. Mixing every pair would take fifteen, and each bottle you name saves you some of them.' }
  }
];
export const DEBRIEF = 'You named six colorless liquids with no reagent but each other, using an acid you had found yourself to find the rest.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
