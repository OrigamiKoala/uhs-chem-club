/** L2 — How much copper is in the brass? A calibration line at the best wavelength, then the brass thinned until the instrument can read it. Guided. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';
import { line, plots } from '../../lab/plot.js';
import { wareOf } from '../../lab/bench.js';

export const BUILDS_ON = ['unit15/l01-standard', 'unit02/q9-absorb'];
const STD = { s1: 0.005, s2: 0.01, s3: 0.015 }; const blue = (c, zn = 0) => perMl({ 'Cu(NH3)4+2': c, 'SO4-2': c + zn, 'Zn(NH3)4+2': zn, NH3: 0.5 });
const points = r => Object.entries(STD).filter(([k]) => r[k] !== undefined).map(([k, c]) => [c, r[k]]); const slope = r => line(points(r), true).m; const inCell = r => r.brass / slope(r); const percent = r => inCell(r) * 5 * 0.1 * 63.546 / 0.5 * 100;
const holds = (id, name) => s => { const q = s.items.cell; return q.on !== 'spectro' ? 'The cuvette is not in the instrument.' : q.last !== id ? `The cuvette does not hold ${name}.` : !s.tools.spectro.blank ? 'Set the zero with the blank first.' : null; };

export const LAB = {
  id: 'l02-color', guide: 'guided',
  sample: seed => ({ part: new Draw(seed).between(0.6, 0.72, 4) }),
  bench: p => { const c = 0.5 * p.part / 63.546 / 0.1; const z = 0.5 * (1 - p.part) / 65.38 / 0.1; return {
    tools: [{ kind: 'spectro', nm: 500 }],
    shelf: [{ id: 'blank', label: '$\\ce{NH3}$, no copper', kind: 'bottle', perMl: perMl({ NH3: 0.5 }) }, ...Object.entries(STD).map(([id, m]) => ({ id, label: `Copper, $${m.toFixed(4)}\\ \\mathrm{M}$`, kind: 'bottle', color: [1 - m * 20, 1 - m * 10, 0.98], perMl: blue(m) })), { id: 'brass', label: 'Dissolved brass', kind: 'bottle', color: [0.25, 0.5, 0.92], perMl: blue(c, z) }],
    glass: [{ id: 'cell', ware: 'cuvette', label: 'Cuvette' }, { id: 'pipet', ware: 'pipet-10', label: '$10.00\\ \\mathrm{mL}$ pipet' }, { id: 'flask', ware: 'volumetric-50', label: '$50.00\\ \\mathrm{mL}$ flask' }]
  }; },
  rows: [
    { id: 'nm', label: 'Wavelength', unit: '\\mathrm{nm}', dp: 0, get: s => s.tools.spectro.nm, check: (s, v) => (!s.tools.spectro.blank ? 'Set the zero with the blank first.' : s.items.cell.on !== 'spectro' || !s.items.cell.last?.startsWith('s') ? 'Put a copper standard in first, then look for the wavelength it absorbs most.' : Math.abs(v - 610) > 15 ? 'The absorbance still climbs if you move from here. Find the wavelength where it is largest.' : null) },
    ...Object.entries(STD).map(([id, m]) => ({ id, label: `Absorbance, $${m.toFixed(4)}\\ \\mathrm{M}$`, dp: 3, from: 'spectro', check: holds(id, `the $${m.toFixed(4)}\\ \\mathrm{M}$ standard`) })),
    { id: 'brass', label: 'Absorbance, brass thinned 5 times', dp: 3, from: 'spectro', check: holds('brass', 'the brass') }
  ],
  steps: [
    { say: 'Fill the cuvette with the ammonia that has no copper, wipe it, and put it in the instrument.', why: 'This is the **blank**: everything in the cell except the copper.', point: ['blank', 'cell', 'spectro'], done: s => (s.items.cell.on === 'spectro' && s.items.cell.last === 'blank') || Boolean(s.tools.spectro.blank) },
    { say: 'Press the zero key on the front of the instrument.', why: 'The glass and the ammonia now count as nothing, so what is left is copper.', point: ['spectro'], done: s => Boolean(s.tools.spectro.blank) },
    { say: 'Put the $0.0100\\ \\mathrm{M}$ standard in the cuvette and move the wavelength until the absorbance is largest. Then press **Record**.', why: 'At the top of the peak a small change in copper makes the largest change in the reading.', point: ['s2', 'cell', 'spectro'], rows: ['nm'], done: (s, r) => r.nm > 0 },
    { say: 'Record the absorbance of all three standards, washing the cuvette between them.', why: 'Wipe the sides each time. A fingerprint stops light as well as copper does.', point: ['s1', 's2', 's3', 'cell'], rows: ['s1', 's2', 's3'], done: (s, r) => points(r).length === 3 },
    { say: 'Try the brass as it is.', why: 'Almost no light gets through, and the instrument cannot tell one dark sample from another.', point: ['brass', 'cell', 'spectro'], done: (s, r) => s.items.cell.last === 'brass' || copperIn(s.items.flask) > 1e-4 || r.brass > 0 },
    { say: 'Pipet $10.00\\ \\mathrm{mL}$ of the brass into the flask and fill to the ring with the copper-free ammonia.', why: 'That is five times thinner, which puts it between your standards. Stopper and invert it.', point: ['brass', 'pipet', 'flask', 'blank'], done: (s, r) => (copperIn(s.items.flask) > 1e-4 && Boolean(s.items.flask.mixed) && Math.abs(s.items.flask.c.ml - wareOf(s.items.flask).volumeTo(wareOf(s.items.flask).ring)) < 0.3) || r.brass > 0 },
    { say: 'Record the absorbance of the thinned brass, in a clean cuvette with its sides wiped.', why: 'Its point on your line gives the copper in the cell.', point: ['flask', 'cell', 'spectro'], rows: ['brass'], done: (s, r) => r.brass > 0 }
  ],
  quality: r => (r.brass > r.s3 * 1.12 ? 'The brass reads above your highest standard. Was it the thinned one?' : r.brass < r.s1 ? 'The brass reads below your lowest standard. Check how it was thinned.' : line(points(r), true).r2 < 0.99 ? 'The standards do not fall on one line. Take the one that sits off it again, with a wiped cuvette.' : null),
  plots: (host, r) => plots(host, [{ name: 'Absorbance against concentration', x: '$c$ in $\\mathrm{M}$', y: 'Absorbance', from0: true, sets: [{ points: points(r), fit: points(r).length > 1, origin: true }, ...(r.brass && points(r).length === 3 ? [{ points: [[inCell(r), r.brass]], color: '#5aa9cf' }] : [])] }]),
  calc: [
    { id: 'slope', label: 'Slope of the line, absorbance for each $\\mathrm{M}$', unit: '\\mathrm{M^{-1}}', answer: r => slope(r), tol: 0.03 },
    { id: 'cell', label: 'Copper in the thinned brass', unit: '\\mathrm{M}', answer: r => inCell(r), tol: 0.03 },
    { id: 'percent', label: 'Copper in the brass, by mass', unit: '\\%', answer: r => percent(r), tol: 0.03, slips: (v, want) => (Math.abs(v * 5 / want - 1) < 0.04 ? 'The brass was thinned five times before you read it. Undo that first.' : null) }
  ],
  result: r => percent(r), truth: p => p.part * 100, resultLabel: 'Copper in the brass', resultUnit: '\\%', dp: 1,
  /** `fault`: fingerprints left on the cuvette for the brass alone. */
  *run(h, { fault = false } = {}) {
    const load = function* (from, clean = true) { if (h.item('cell').on) yield* h.home('cell'); h.key('rinse', 'cell'); h.key('pour', from, 'cell', { n: 3.5 }); yield; h.key('pour', from, 'cell', { n: 0.5 }); if (clean) h.key('wipe', 'cell'); yield* h.put('cell', 'spectro'); };
    yield* load('blank'); h.key('blank', 'spectro'); yield; yield* load('s2'); for (let k = 0; k < 11; k++) { h.key('nm', 'spectro', null, { n: 10 }); yield; } h.record('nm'); h.record('s2'); yield* load('s1'); h.record('s1'); yield* load('s3'); h.record('s3'); yield* load('brass');
    h.key('rinse-with', 'pipet', 'brass'); h.key('draw', 'pipet', 'brass'); yield; h.key('drain', 'pipet', 'flask'); yield; yield* h.toRing('blank', 'flask'); h.key('invert', 'flask'); yield; yield* load('flask', !fault); h.record('brass');
  }
};
const copperIn = i => Object.entries(i.c.aq).reduce((t, [id, n]) => t + (/^Cu/.test(id) ? n : 0), 0);
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: if one copper solution is twice as concentrated as another, how do their absorbances compare?', facts: 'The question for this lab is what percent of a brass fitting is copper. $0.500\\ \\mathrm{g}$ of it was dissolved and made up to $100.0\\ \\mathrm{mL}$ with ammonia, which turns copper deep blue.',
    options: [{ id: 'same', label: 'They are the same' }, { id: 'twice', label: 'Twice as large' }, { id: 'four', label: 'Four times as large' }],
    hints: ['Look at what stops the light: the copper ions in its path.', 'Compare how many ions the beam meets in each cell.', 'If each ion stops its own share, twice the ions give twice the absorbance.'],
    reward: { text: 'Your guess is kept. Three standards will test it.' }
  },
  {
    kind: 'do', title: 'Build the line', prompt: 'What absorbance do the standards and the brass give at the best wavelength?',
    hints: ['Look at the step on this card: the things it needs are marked in green.', 'Compare the absorbance before and after each $10\\ \\mathrm{nm}$ step to find the top.', 'If a point sits off the line, wash and wipe the cuvette and read that one again.'],
    reward: { text: 'The three standards fall on one straight line through zero. That is **Beer\'s law**, and the thinned brass lands between them.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What percent of the brass is copper, from your own line?', facts: '$0.500\\ \\mathrm{g}$ of brass made $100.0\\ \\mathrm{mL}$, and you thinned it from $10.00$ to $50.00\\ \\mathrm{mL}$. Copper is $63.55\\ \\mathrm{g/mol}$.',
    hints: ['Start with the slope: absorbance divided by concentration.', 'Compare the brass\'s absorbance with the slope to get what was in the cell.', 'Multiply by five for the dilution, turn that into moles in $100.0\\ \\mathrm{mL}$, then into grams.'],
    reward: { text: 'The line turned a color into a concentration, and the dilution and the mass turned that into a percent.', math: r => { const c = inCell(r); return { find: 'the percent of copper in the brass', steps: [
      { tex: `\\text{slope} = \\hl{${slope(r).toFixed(1)}\\ \\mathrm{M^{-1}}}`, say: 'The best line through zero and the three standards rises by this much for each mole per liter.' },
      { tex: `c_{\\text{cell}} = \\frac{${r.brass.toFixed(3)}}{${slope(r).toFixed(1)}\\ \\mathrm{M^{-1}}} = \\hl{${c.toFixed(5)}\\ \\mathrm{M}}`, say: 'Divide the absorbance of the brass by the slope to read the line backward.' },
      { tex: `c_{\\text{flask}} = ${c.toFixed(5)}\\ \\mathrm{M}\\times\\frac{50.00}{10.00} = \\hl{${(c * 5).toFixed(5)}\\ \\mathrm{M}}`, say: 'Undo the dilution, because the copper came from the solution before it was thinned.' },
      { tex: `m = ${(c * 5).toFixed(5)}\\ \\mathrm{M}\\times0.1000\\ \\mathrm{L}\\times63.55\\ \\mathrm{g/mol} = \\hl{${(c * 5 * 6.3546).toFixed(4)}\\ \\mathrm{g}}`, say: 'Moles in the whole flask, times the molar mass, give grams of copper.' },
      { tex: `\\frac{${(c * 5 * 6.3546).toFixed(4)}\\ \\mathrm{g}}{0.500\\ \\mathrm{g}}\\times100 = \\hl{${percent(r).toFixed(1)}\\%}`, say: 'Compare that with the brass that was dissolved.' }] }; } }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'high', prompt: 'If the cuvette holding the brass has fingerprints on its sides, how does the percent of copper come out?',
    miss: 'The run says otherwise. A fingerprint stops some light too, and the instrument cannot tell why light is missing.',
    hints: ['Look at the absorbance of the brass in the two runs.', 'Compare how much light reaches the detector through a clean side and a smudged one.', 'If less light gets through, the reading rises, and the line turns that into more copper.'],
    reward: { text: 'The smudge took some light, the reading rose, and the line called all of it copper.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your result from the true value, as a percent of the true value?',
    hints: ['Look at the two percents in the table above.', 'Compare their difference with the true value.', 'Divide the difference by the true value, then multiply by 100.'],
    reward: { text: 'A line through three standards holds a careful reading to a few percent. More standards near the sample would pull it closer.' }
  }
];
export const DEBRIEF = 'You set the zero on a blank, chose the wavelength, and read a brass fitting off a line you made yourself.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
/** What the chart checks its stage count against. */
export const meta = { stageCount: STAGES.length };
