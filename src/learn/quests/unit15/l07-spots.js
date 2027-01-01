/** L7 — Which dyes are in this drink? Three known dyes and the drink on one paper strip. A step list, with the solvent left open. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { mountLab } from '../../lab/mount.js';
import { DYES_ON_PAPER, depthIn } from '../../lab/plates.js';

export const BUILDS_ON = ['unit06/q7-separate'];
const PAIRS = { ry: ['red40', 'yellow5'], rb: ['red40', 'blue1'], yb: ['yellow5', 'blue1'] }; const dyes = ['red40', 'yellow5', 'blue1']; const COLOR = { red40: [0.85, 0.12, 0.16], yellow5: [0.95, 0.8, 0.1], blue1: [0.08, 0.35, 0.8] };
const lane = (s, id) => s.items.strip.lanes?.find(l => l.of === id);
const moved = (s, of, n) => { const q = lane(s, of); const t = s.items.strip; if (!q || !t.line || (t.front || 0) < t.line + 1) return null; const list = [...q.dyes].sort((a, b) => a.at - b.at); return Math.round(((list[n] ?? list[0]).at - t.line) * 100) / 100; };
const front = s => { const t = s.items.strip; return t.line && t.front > t.line ? Math.round((t.front - t.line) * 100) / 100 : null; };
const spot = (id, label, of, n = 0) => ({ id, label, unit: '\\mathrm{cm}', dp: 1, value: s => moved(s, of, n), tol: 0.11, again: 'Measure from the pencil line to the middle of the spot, along the ruler in the close-up.' });
const rf = (r, k) => r[k] / r.front; const close = (r, k) => ['red', 'yellow', 'blue'].map(q => [q, Math.abs(rf(r, q) - rf(r, k))]).sort((a, b) => a[1] - b[1])[0][0];
const named = r => { const s = [close(r, 'd1'), close(r, 'd2')]; return s.includes('red') ? (s.includes('yellow') ? 'ry' : 'rb') : 'yb'; };

export const LAB = {
  id: 'l07-spots', guide: 'list', sample: seed => ({ pair: new Draw(seed).from(['ry', 'rb', 'yb']) }),
  bench: p => { const mix = PAIRS[p.pair]; const hue = mix.map(d => COLOR[d]); return {
    tools: ['watch'],
    shelf: [...dyes.map(d => ({ id: d, label: DYES_ON_PAPER[d].name, short: DYES_ON_PAPER[d].name, kind: 'bottle', color: COLOR[d], dyes: { [d]: 0.8 }, perMl: perMl({}) })), { id: 'drink', label: 'The drink', short: 'Drink', kind: 'bottle', color: hue[0].map((v, n) => Math.sqrt(v * hue[1][n])), dyes: Object.fromEntries(mix.map(d => [d, 0.7])), perMl: perMl({}) },
      { id: 'salt', label: 'Salt water, $0.1\\%$', kind: 'bottle', developer: 'salt', perMl: perMl({ 'Na+': 0.017, 'Cl-': 0.017 }) }, { id: 'pure', label: 'Pure water', kind: 'bottle', developer: 'water', perMl: perMl({}) }, { id: 'propanol', label: '2-Propanol', kind: 'bottle', developer: 'propanol', perMl: perMl({}) }],
    glass: [{ id: 'strip', ware: 'plate', label: 'Paper strip', lanes: [], line: null, front: 0 }, { id: 'jar', ware: 'developing-jar', label: 'Developing jar' }]
  }; },
  rows: [
    { id: 'front', label: 'Line to the solvent front', unit: '\\mathrm{cm}', dp: 1, value: front, tol: 0.11, again: 'Measure from the pencil line to the highest place the solvent has reached.' },
    spot('red', 'Red 40', 'red40'), spot('yellow', 'Yellow 5', 'yellow5'), spot('blue', 'Blue 1', 'blue1'), spot('d1', 'Drink: lower spot', 'drink', 0), spot('d2', 'Drink: upper spot', 'drink', 1),
    { id: 'dark', label: 'Drink\'s spots, percent of their color left', unit: '\\%', dp: 0, auto: s => { const q = lane(s, 'drink'); return q && s.items.strip.in ? Math.round(q.dyes.reduce((t, d) => t + d.amount, 0) / 1.4 * 100) : null; } }
  ],
  steps: [
    { say: 'Pencil a line across the strip, $1.0\\ \\mathrm{cm}$ from its foot.', done: s => Boolean(s.items.strip.line) },
    { say: 'Touch a spot of each known dye and of the drink on the line.', done: s => s.items.strip.lanes.length === 4 },
    { say: 'Pour about $0.5\\ \\mathrm{cm}$ of your solvent into the jar: a little over $20\\ \\mathrm{mL}$.', done: s => depthIn(s.items.jar) > 0.2 },
    { say: 'Stand the strip in the jar and wait until the solvent is near the top, about $25$ minutes.', done: s => s.items.strip.front > 7 },
    { say: 'Take the strip out. Measure from the pencil line to the front and to each spot.', done: (s, r) => r.front > 0 && r.d2 !== undefined }
  ],
  derived: [['red', 'Red 40'], ['yellow', 'Yellow 5'], ['blue', 'Blue 1']].map(([k, n]) => ({ label: `$R_f$ of ${n}`, show: r => (r.front && r[k] !== undefined ? rf(r, k).toFixed(2) : '') })),
  quality: r => { const a = [rf(r, 'red'), rf(r, 'yellow'), rf(r, 'blue')].sort((x, y) => x - y); return r.dark < 60 ? 'The solvent stood above the line and washed color off into the jar. Take a new strip, and keep the solvent below the line.' : a[2] < 0.35 ? 'The dyes have hardly left the line in this solvent, so nothing has come apart. Take a new strip and another solvent.' : a[1] - a[0] < 0.1 ? 'All of the dyes ran with the front in this solvent, so two of them cannot be told apart. Take a new strip and another solvent.' : null; },
  calc: [
    { id: 'rf1', label: '$R_f$ of the drink\'s lower spot', answer: r => rf(r, 'd1'), tol: 0.03, abs: 0.012, slips: (v, want) => (Math.abs(v * want - 1) < 0.05 ? 'That is the front divided by the spot. A spot cannot pass the front, so $R_f$ is never above 1.' : null) },
    { id: 'rf2', label: '$R_f$ of the drink\'s upper spot', answer: r => rf(r, 'd2'), tol: 0.03, abs: 0.012 },
    { id: 'pair', label: 'The dyes in the drink', options: [{ id: 'ry', label: 'Red 40 and Yellow 5' }, { id: 'rb', label: 'Red 40 and Blue 1' }, { id: 'yb', label: 'Yellow 5 and Blue 1' }], answer: r => named(r), miss: 'Set each of the drink\'s two $R_f$ values beside the three known ones, and see which it falls on.' }
  ],
  result: r => rf(r, 'd1'), truth: p => DYES_ON_PAPER[PAIRS[p.pair][0]].rf.salt, resultLabel: '$R_f$ of the drink\'s lower spot', resultUnit: '', dp: 2, shown: r => r.dark, shownLabel: 'Color left in the drink\'s spots, percent',
  /** `fault`: the line drawn at 0.5 cm, so the spots stand in the solvent. */
  *run(h, { fault = false, solvent = 'salt' } = {}) {
    h.key('line', 'strip', null, { v: fault ? 0.5 : 1 }); yield; for (const d of [...dyes, 'drink']) { h.key('spot', d, 'strip'); yield; } yield* h.fillTo(solvent, 'jar', fault ? 30 : 22); h.key('stand', 'strip', 'jar'); yield; yield* h.wait(1500); h.key('unstand', 'strip'); yield; h.s.items.strip.in = 'jar'; for (const r of ['front', 'red', 'yellow', 'blue', 'd1', 'd2', 'dark']) h.record(r); h.s.items.strip.in = null;
  }
};
export const STAGES = [
  {
    kind: 'predict', title: 'The question', prompt: 'Predict: on wet paper, which dye is carried farther, one that holds to paper or one that holds to the solvent?', facts: 'The question for this lab is which two of three food dyes color a drink. Paper is **polar**, and solvent creeps up it. A dye moves only while it is dissolved.',
    options: [{ id: 'paper', label: 'The one that holds to the paper' }, { id: 'solvent', label: 'The one that holds to the solvent' }, { id: 'same', label: 'They go equally far' }],
    hints: ['Look at what moves and what stays still.', 'Compare how much of its time each dye spends in the moving solvent.', 'If a dye spends more time dissolved, it is carried for more of the way.'], reward: { text: 'Your guess is kept. The strip will show how far each one goes.' }
  },
  {
    kind: 'do', title: 'Run the strip', prompt: 'How far does each dye travel, and how far do the drink\'s two spots travel?', open: { ask: '**Your choice:** which solvent to use: salt water, pure water, or 2-propanol. The one you want moves the dyes, and moves them by different amounts.' },
    hints: ['Look at where the three known dyes end up in the solvent you chose.', 'Compare the spots with the line and with the front: a good solvent leaves them in between, and apart.', 'If every spot sits at the top or at the line, the solvent holds all of the dyes too well or too badly.'],
    reward: { text: 'Each dye settled at its own share of the distance. The drink made two spots, so two dyes are in it.' }
  },
  {
    kind: 'calc', title: 'Calculate', prompt: 'What are the $R_f$ values of the drink\'s spots, and which dyes are they?', facts: '$R_f = \\dfrac{\\text{distance of the spot}}{\\text{distance of the front}}$, both measured from the pencil line.',
    hints: ['Look at the two distances each ratio needs, both from the line.', 'Compare each of the drink\'s ratios with the ratios of the known dyes on the same strip.', 'If a spot and a known dye have the same ratio and the same color, they are very likely the same dye.'],
    reward: { text: 'The ratios match two of the known dyes. Because $R_f$ is a ratio, it does not matter how long you let the strip run.', math: r => ({ find: 'the $R_f$ of each spot from the drink', steps: [
      { tex: `R_f = \\frac{${r.d1.toFixed(1)}\\ \\mathrm{cm}}{${r.front.toFixed(1)}\\ \\mathrm{cm}} = \\hl{${rf(r, 'd1').toFixed(2)}}`, say: 'The lower spot went this share of the way the solvent went.' },
      { tex: `R_f = \\frac{${r.d2.toFixed(1)}\\ \\mathrm{cm}}{${r.front.toFixed(1)}\\ \\mathrm{cm}} = \\hl{${rf(r, 'd2').toFixed(2)}}`, say: 'The upper one holds to the solvent more and to the paper less.' }] }) }
  },
  {
    kind: 'fault', title: 'One mistake', answer: 'fade', prompt: 'If the spots start below the surface of the solvent, what happens to them?', options: [{ id: 'far', label: 'They climb farther and stay dark' }, { id: 'fade', label: 'They lose color into the jar' }, { id: 'none', label: 'Nothing changes' }], miss: 'The run says otherwise. Watch the liquid in the jar as the strip goes in.',
    hints: ['Look at the color left in the spots in the two runs.', 'Compare dissolving into solvent that creeps up the paper with dissolving into a whole jar of it.', 'If the dye can dissolve straight into the jar, it does not have to climb.'],
    reward: { text: 'The dyes dissolved into the jar before the solvent could carry them up. That is why the line is drawn above the liquid, and in pencil, which does not dissolve.' }
  },
  {
    kind: 'report', title: 'Report', prompt: 'How far is your $R_f$ of the lower spot from the accepted value, as a percent of it?',
    hints: ['Look at the two ratios in the table above.', 'Compare their difference with the accepted value.', 'Divide the difference by the accepted value, then multiply by 100.'], reward: { text: 'A ruler on a spot is good to about a millimeter. That is why a known dye is always run on the same strip.' }
  }
];
export const DEBRIEF = 'You chose a solvent that pulled three dyes apart, measured how far each went, and named the two in a drink by matching ratios.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
