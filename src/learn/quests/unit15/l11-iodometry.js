/** L11 — How much copper is in this salt? Copper frees iodine from iodide, and thiosulfate, set against iodate, counts it. A printed procedure. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l09-peroxide', 'unit10/q7-agents'];
const CU = 63.546; const thio = r => 10 * 0.01 * 6 / (r.k1 - r.k0); const copper = r => (r.c1 - r.c0) * thio(r) / 1000 * CU / r.mass * 100;
const gone = k => Boolean(k) && k.rgb[0] > 0.86 && k.rgb[1] > 0.84 && k.rgb[2] > 0.78; const straw = k => Boolean(k) && k.rgb[2] > 0.28;

export const LAB = {
  id: 'l11-iodometry', guide: 'procedure', sample: seed => { const d = new Draw(seed); return { part: d.between(0.68, 0.94, 3), thio: d.between(0.047, 0.053, 4) }; },
  bench: p => ({
    quick: 3, tools: ['balance', 'watch'],
    shelf: ['water', { id: 'salt', label: 'Copper salt', kind: 'jar', scoop: 0.15, solid: 'CuSO4.5H2O(s)', rgb: [0.2, 0.45, 0.75], mix: { 'CuSO4.5H2O(s)': p.part, 'NaCl(s)': 1 - p.part } }, { id: 'iodate', label: '$\\ce{KIO3}$, $0.01000\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'K+': 0.01, 'IO3-': 0.01 }) }, { id: 'ki', label: '$\\ce{KI}$', kind: 'jar', scoop: 0.6, solid: 'KI(s)' }, { id: 'hcl', label: '$\\ce{HCl}$, $1\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ 'H+': 1, 'Cl-': 1 }) }, { id: 'acetic', label: 'Acetic acid, $1\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ CH3COOH: 1 }) }, { id: 'thio', label: '$\\ce{Na2S2O3}$, about $0.05\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'Na+': p.thio * 2, 'S2O3-2': p.thio }) }, { id: 'starch', label: 'Starch', kind: 'bottle', ware: 'bottle', perMl: { ...perMl({}), starch: 1e-4 } }],
    glass: [{ id: 'boat', ware: 'boat', label: 'Weighing boat' }, { id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'flask', ware: 'flask-250', label: 'Flask' }, { id: 'buret', ware: 'buret-50', label: 'Buret', film: { ml: 0.9, perMl: perMl({}) } }]
  }),
  rows: [{ id: 'k0', label: 'Iodate: buret at the start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'k1', label: 'Iodate: buret at the end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'mass', label: 'Mass of copper salt', unit: '\\mathrm{g}', dp: 3, from: 'balance', range: [0.2, 0.7], off: 'Aim for about $0.4\\ \\mathrm{g}$, with the boat zeroed out.' }, { id: 'c0', label: 'Copper: buret at the start', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }, { id: 'c1', label: 'Copper: buret at the end', unit: '\\mathrm{mL}', dp: 2, eye: 'buret' }],
  steps: [
    { say: 'Rinse the buret with the $\\ce{Na2S2O3}$ and fill it. Clear the tip.', done: () => true }, { say: 'Pipet $10.00\\ \\mathrm{mL}$ of $\\ce{KIO3}$ into the flask. Add about $30\\ \\mathrm{mL}$ of water, $1\\ \\mathrm{g}$ of $\\ce{KI}$ and $10\\ \\mathrm{mL}$ of $1\\ \\mathrm{M}$ $\\ce{HCl}$. Titrate at once.', done: () => true },
    { say: 'When the brown has faded to pale yellow, add $1\\ \\mathrm{mL}$ of starch. Go on by drops until the blue is gone.', done: () => true }, { say: 'Wash the flask. Weigh about $0.4\\ \\mathrm{g}$ of the copper salt into it and dissolve it in $30\\ \\mathrm{mL}$ of water and $10\\ \\mathrm{mL}$ of acetic acid.', done: () => true },
    { say: 'Add about $2\\ \\mathrm{g}$ of $\\ce{KI}$, swirl for a minute, and titrate the iodine as before. The white solid that stays is $\\ce{CuI}$.', done: () => true }
  ],
  quality: r => (thio(r) < 0.043 || thio(r) > 0.058 ? 'The thiosulfate should come out near $0.05\\ \\mathrm{M}$. Something went wrong in the iodate run: check the pipet, and that there was iodide and acid in the flask.' : copper(r) > 27 || copper(r) < 12 ? 'That is not a likely share of copper for this salt. Was all of the brown gone at the end, and had the iodide been given a minute?' : null),
  calc: [
    { id: 'thio', label: 'Concentration of $\\ce{S2O3^2-}$', unit: '\\mathrm{M}', answer: thio, tol: 0.012, slips: (v, want) => (Math.abs(v * 2 / want - 1) < 0.02 ? 'That counts one thiosulfate for each iodine. Each $\\ce{I2}$ takes two.' : Math.abs(v * 6 / want - 1) < 0.02 ? 'That counts one thiosulfate for each iodate. Each $\\ce{IO3-}$ makes three $\\ce{I2}$, and each of those takes two.' : null) },
    { id: 'cu', label: 'Copper in the salt, by mass', unit: '\\%', answer: copper, tol: 0.015, slips: (v, want) => (Math.abs(v * 2 / want - 1) < 0.02 ? 'Two copper ions make one $\\ce{I2}$, and one $\\ce{I2}$ takes two thiosulfate. Put those together.' : null) }
  ],
  result: copper, truth: p => p.part * CU / 249.69 * 100, resultLabel: 'Copper in the salt', resultUnit: '\\%', dp: 2,
  /** `fault`: the acidified iodide left in the open air for twenty minutes before the copper is titrated. */
  *run(h, { fault = false } = {}) {
    const finish = function* () { yield* runTo(h, straw, [1, 0.2]); yield* h.pour('starch', 'flask', 1); yield* runTo(h, gone, [0.2, 0.05]); };
    yield* h.fillBuret('thio', 'buret'); h.key('rinse-with', 'pipet', 'iodate'); h.key('draw', 'pipet', 'iodate'); yield; h.key('drain', 'pipet', 'flask'); yield; yield* h.pour('water', 'flask', 30); h.key('scoop', 'ki', 'flask', { n: 1 }); yield; yield* h.pour('hcl', 'flask', 10); h.key('swirl', 'flask'); yield* h.put('flask', 'buret'); h.record('k0'); yield* finish(); h.record('k1');
    yield* h.home('flask'); h.key('rinse', 'flask'); yield* h.weigh('salt', 'boat', 0.4, 0.02); h.record('mass'); yield* h.home('boat'); h.key('tip', 'boat', 'flask', { v: 'rinse' }); yield; yield* h.pour('water', 'flask', 30); yield* h.pour('acetic', 'flask', 10); h.key('scoop', 'ki', 'flask', { n: 2 }); yield; if (fault) { yield* h.pour('hcl', 'flask', 10); yield* h.wait(1200); } for (let k = 0; k < 14; k++) { h.key('swirl', 'flask'); yield; }
    yield* h.fillBuret('thio', 'buret', { rinse: false }); yield* h.put('flask', 'buret'); h.record('c0'); yield* finish(); h.record('c1');
  }
};
/** Runs the buret in until the color is what is looked for, slower as it nears. */
function* runTo(h, seen, sizes) { for (const n of sizes) for (let k = 0; k < 160; k++) { const next = h.try({ do: 'tap', a: 'buret', n }); if (/run out|full/.test(next.note || '')) throw new Error(next.note); const hit = seen(next.items.flask.look); if (hit && n !== sizes.at(-1)) break; h.do({ do: 'tap', a: 'buret', n }); yield; if (n === 0.05) { h.key('swirl', 'flask'); yield; if (seen(h.item('flask').look)) return; } else if (hit) return; } }
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: blue copper ions meet colorless iodide and the flask turns brown with a white solid, so what did the copper do?', facts: 'The question for this lab is what percent of a copper salt is copper. $\\ce{2Cu^2+ + 4I- -> 2CuI(s) + I2}$, and the iodine is then counted with $\\ce{I2 + 2S2O3^2- -> 2I- + S4O6^2-}$.',
    options: [{ id: 'took', label: 'It took electrons from iodide' }, { id: 'gave', label: 'It gave electrons to iodide' }, { id: 'mixed', label: 'It only changed partners' }],
    hints: ['Look at the charge on copper before and after.', 'Compare the charge on iodide with the charge on iodine.', 'If copper goes from $2+$ to $1+$, it gained an electron, and something lost one.'], reward: { text: 'Your guess is kept. The iodine it frees is what you will count.' }
  },
  {
    kind: 'do', title: 'Two titrations', prompt: 'How much thiosulfate takes up the iodine from the iodate, and from the copper?',
    hints: ['Look at the color in the flask: brown, then yellow, then nothing.', 'Compare how easily you can see the last trace of yellow with how easily you can see blue.', 'If starch goes in while there is much iodine, it holds some of it and lets go slowly, so add it near the end.'], reward: { text: 'The blue vanished when the last iodine was used up. The iodate run gave the strength of the thiosulfate, and the second run counted the copper.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What percent of the salt is copper, from your own two titrations?', facts: '$\\ce{IO3- + 5I- + 6H+ -> 3I2 + 3H2O}$. You used $10.00\\ \\mathrm{mL}$ of $0.01000\\ \\mathrm{M}$ $\\ce{KIO3}$. Copper is $63.55\\ \\mathrm{g/mol}$.',
    hints: ['Start with the iodate, the one thing whose amount you know exactly.', 'Compare one iodate with the iodine it frees, and each iodine with the thiosulfate it takes.', 'Two copper ions free one iodine and that takes two thiosulfates, so copper and thiosulfate match one to one.'],
    reward: { text: 'Iodine carried the count from a salt you could weigh exactly to one you could not.', math: r => ({ find: 'the percent of copper in the salt', steps: [
      { tex: '\\ce{IO3-} \\to 3\\,\\ce{I2} \\to 6\\,\\ce{S2O3^2-}', say: 'One iodate ends up using six thiosulfates.' },
      { tex: `c = \\frac{6\\times0.1000\\times10^{-3}\\ \\mathrm{mol}}{${((r.k1 - r.k0) / 1000).toFixed(5)}\\ \\mathrm{L}} = \\hl{${thio(r).toFixed(4)}\\ \\mathrm{M}}`, say: 'The known iodate gives the strength of the thiosulfate.' },
      { tex: `n_{\\ce{Cu}} = ${thio(r).toFixed(4)}\\ \\mathrm{M}\\times${((r.c1 - r.c0) / 1000).toFixed(5)}\\ \\mathrm{L} = ${(thio(r) * (r.c1 - r.c0)).toFixed(3)}\\times10^{-3}\\ \\mathrm{mol}`, say: 'Two copper, one iodine, two thiosulfate: copper and thiosulfate are equal in moles.' },
      { tex: `\\frac{${(thio(r) * (r.c1 - r.c0)).toFixed(3)}\\times10^{-3}\\times63.55\\ \\mathrm{g}}{${r.mass.toFixed(3)}\\ \\mathrm{g}}\\times100 = \\hl{${copper(r).toFixed(1)}\\%}`, say: 'In grams, as a share of the salt you weighed.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'high', prompt: 'If the flask with iodide and acid stands in the open air before it is titrated, how does the copper come out?', miss: 'The run says otherwise. Oxygen in the air takes electrons from iodide too, and that makes more of what you are counting.',
    hints: ['Look at how much thiosulfate the second titration took in each run.', 'Compare the iodine that copper frees with the iodine that air frees.', 'If air adds iodine, the thiosulfate counts it as copper.'], reward: { text: 'Air turned some of the iodide into iodine, and the thiosulfate could not tell it from the iodine that copper made.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your result from the true value, as a percent of the true value?',
    hints: ['Look at the two percents in the table above.', 'Compare their difference with the true value.', 'Divide the difference by the true value, then multiply by 100.'], reward: { text: 'Counting something by way of what it frees is called an indirect titration. It works when nothing else frees the same thing.' }
  }
];
export const DEBRIEF = 'You set thiosulfate against iodate, let copper free iodine from iodide, and counted the copper by the iodine.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
