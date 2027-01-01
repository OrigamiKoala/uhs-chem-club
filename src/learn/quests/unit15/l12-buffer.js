/** L12 — Make a buffer at a stated pH and prove that it holds. Own procedure, and what is handed in is the beaker itself. */
import { Draw } from '../../lab/samples.js';
import { perMl } from '../../lab/reagents.js';
import { react } from '../../lab/engine.js';
import { mountLab } from '../../lab/mount.js';

export const BUILDS_ON = ['unit15/l03-titrate', 'unit09/q8-capacity'];
/** The three pairs on the shelf: the pKa in the table, and `acts`, the pH at which equal shares read in a solution this strong (ions hold each other back, the doubly charged one most). */
const PAIRS = { acetic: { acid: 'hoac', base: 'oac', p: 4.76, acts: 4.68 }, phosphate: { acid: 'h2po4', base: 'hpo4', p: 7.2, acts: 6.72 }, ammonia: { acid: 'nh4', base: 'nh3', p: 9.25, acts: 9.4 } };
const pH = (c, more) => react({ T: 298.15, ml: c.ml + 1, aq: Object.fromEntries([...new Set([...Object.keys(c.aq), ...Object.keys(more)])].map(k => [k, (c.aq[k] || 0) + (more[k] || 0)])), solid: {} }, 0.01).look.pH;
/** The beaker tested the way the prompt says: 1.0 mL of strong acid in one half, 1.0 mL of strong base in the other. */
export function tested(c) { const half = { ...c, ml: c.ml / 2, aq: Object.fromEntries(Object.entries(c.aq).map(([k, v]) => [k, v / 2])) }; return { now: react({ ...half, solid: {} }, 0.01).look.pH, acid: pH(half, perMl({ 'H+': 1, 'Cl-': 1 })), base: pH(half, perMl({ 'Na+': 1, 'OH-': 1 })) }; }

export const LAB = {
  id: 'l12-buffer', guide: 'own', sample: seed => { const d = new Draw(seed); const pair = d.from(['acetic', 'phosphate', 'ammonia']); return { pair, want: Math.round((PAIRS[pair].acts + d.from([-0.3, -0.2, 0.2, 0.3])) * 10) / 10 }; },
  bench: () => ({
    quick: 0.5, tools: ['ph', 'balance', 'watch'],
    shelf: ['water', { id: 'hoac', label: '$\\ce{CH3COOH}$, $0.500\\ \\mathrm{M}$', kind: 'acid', perMl: perMl({ CH3COOH: 0.5 }) }, { id: 'oac', label: '$\\ce{CH3COONa}$, $0.500\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'Na+': 0.5, 'CH3COO-': 0.5 }) }, { id: 'h2po4', label: '$\\ce{NaH2PO4}$, $0.500\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'Na+': 0.5, 'H2PO4-': 0.5 }) }, { id: 'hpo4', label: '$\\ce{Na2HPO4}$, $0.500\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'Na+': 1, 'HPO4-2': 0.5 }) },
      { id: 'nh4', label: '$\\ce{NH4Cl}$, $0.500\\ \\mathrm{M}$', kind: 'bottle', perMl: perMl({ 'NH4+': 0.5, 'Cl-': 0.5 }) }, { id: 'nh3', label: '$\\ce{NH3}$, $0.500\\ \\mathrm{M}$', kind: 'base', perMl: perMl({ NH3: 0.5 }) }, 'hcl-1', 'naoh-1'],
    glass: [{ id: 'beaker', ware: 'beaker-250', label: 'Hand-in beaker', mark: 'Hand in' }, { id: 'trial', ware: 'beaker-100', label: 'Trial beaker', mark: 'Trial' }, { id: 'cylinder', ware: 'cylinder-100', label: 'Large cylinder' }, { id: 'small', ware: 'cylinder-10', label: 'Small cylinder' }]
  }),
  ready: s => s.items.beaker.c.ml >= 5, notReady: 'The hand-in beaker is empty. Your buffer has to be in it.',
  model: p => { const q = PAIRS[p.pair]; const ratio = 10 ** (p.want - q.p); const base = 100 * ratio / (1 + ratio); const name = { hoac: '\\ce{CH3COOH}', oac: '\\ce{CH3COONa}', h2po4: '\\ce{NaH2PO4}', hpo4: '\\ce{Na2HPO4}', nh4: '\\ce{NH4Cl}', nh3: '\\ce{NH3}' }; return [
    `Choose the pair whose $\\mathrm{p}K_a$ is nearest to $${p.want.toFixed(1)}$. That is $${name[q.acid]}$ with $${name[q.base]}$, near $${q.p.toFixed(2)}$.`,
    `Find the ratio: $\\dfrac{[\\text{base}]}{[\\text{acid}]} = 10^{\\,\\mathrm{pH} - \\mathrm{p}K_a} = 10^{\\,${(p.want - q.p).toFixed(2)}} = ${ratio.toFixed(2)}$.`,
    `Measure about $${(100 - base).toFixed(0)}\\ \\mathrm{mL}$ of the acid and $${base.toFixed(0)}\\ \\mathrm{mL}$ of the base into the hand-in beaker. Do not add water: the more there is of both, the better it holds.`, q.p - q.acts > 0.2 ? 'Read the meter. It is lower than the equation says, because in a solution this strong the ions hold each other back, and $\\ce{HPO4^2-}$ most of all. Bring the pH in with more of the base.' : 'Read the meter and bring the pH in with small additions of one or the other.',
    'Pour some into the trial beaker, add $1\\ \\mathrm{mL}$ of $\\ce{HCl}$, and read the meter. Do the same with $\\ce{NaOH}$.'
  ]; },
  rows: [{ id: 'ph0', label: 'pH of the buffer', unit: '', dp: 2, from: 'ph', check: s => (s.tools.ph.in !== 'beaker' ? 'Dip the meter in the hand-in beaker.' : null) }, { id: 'pha', label: 'Trial, with acid added', unit: '', dp: 2, from: 'ph' }, { id: 'phb', label: 'Trial, with base added', unit: '', dp: 2, from: 'ph' }],
  steps: [],
  answer: {
    vessel: b => b.items.beaker,
    grade(bench, p) {
      const c = bench.items.beaker.c; if (c.ml < 80 || c.ml > 130) return { ok: false, soft: true, text: `The beaker holds $${c.ml.toFixed(0)}\\ \\mathrm{mL}$. Hand in about $100\\ \\mathrm{mL}$.` };
      const t = tested(c); const a = t.acid - t.now; const b = t.base - t.now; const told = `It reads $${t.now.toFixed(2)}$. With $1\\ \\mathrm{mL}$ of $1\\ \\mathrm{M}$ acid in half of it the pH went to $${t.acid.toFixed(2)}$, and with $1\\ \\mathrm{mL}$ of $1\\ \\mathrm{M}$ base in the other half, to $${t.base.toFixed(2)}$.`;
      if (Math.abs(t.now - p.want) > 0.1) return { ok: false, text: `${told} It was to be $${p.want.toFixed(1)}$, within $0.1$.` };
      return Math.abs(a) > 0.2 || b > 0.2 ? { ok: false, text: `${told} That moves by more than $0.2$. There is too little of one of the two to take it up.` } : { ok: true, text: `${told} It held within $0.2$ both ways.` };
    }
  },
  result: r => r.ph0, truth: p => p.want, resultLabel: 'pH of the buffer', resultUnit: '', dp: 2,
  /** `fault`: the right pH, reached with a pair whose pKa is far from it. */
  *run(h, { sample: p, fault = false } = {}) {
    const q = fault ? (p.pair === 'phosphate' ? PAIRS.acetic : PAIRS.phosphate) : PAIRS[p.pair]; h.key('dip', 'ph', 'beaker');
    const ratio = 10 ** (p.want - q.acts); const base = Math.round(100 * Math.min(0.99, Math.max(0.01, ratio / (1 + ratio)))); yield* h.fillTo(q.acid, 'cylinder', 100 - base); h.key('pour', 'cylinder', 'beaker', { n: 1e3 }); yield; h.item('cylinder').film = null; yield* h.fillTo(q.base, 'cylinder', base); h.key('pour', 'cylinder', 'beaker', { n: 1e3 }); yield;
    const now = () => h.item('beaker').look.pH; for (let k = 0; k < 60 && Math.abs(now() - p.want) > 0.03; k++) { h.key('pour', now() < p.want ? q.base : q.acid, 'beaker', { n: Math.abs(now() - p.want) > 0.08 ? 1 : 0.2 }); yield; } if (fault && Math.abs(now() - p.want) > 0.05) for (let k = 0; k < 80 && Math.abs(now() - p.want) > 0.05; k++) { h.key('pour', now() < p.want ? 'naoh-1' : 'hcl-1', 'beaker', { n: 0.05 }); yield; }
    h.record('ph0'); for (const [row, more] of [['pha', 'hcl-1'], ['phb', 'naoh-1']]) { h.key('rinse', 'trial'); h.item('trial').film = null; h.key('pour', 'beaker', 'trial', { n: 8 }); yield; if (h.s.tools.ph.in !== 'trial') h.key('dip', 'ph', 'trial'); h.key('pour', more, 'trial', { n: 0.15 }); yield; h.record(row); } h.key('dip', 'ph', 'beaker');
  }
};
const facts = p => `Your pH is $${p.want.toFixed(1)}$. Hand in about $100\\ \\mathrm{mL}$ that reads within $0.1$ of it. It will be split in two, $1.0\\ \\mathrm{mL}$ of $1\\ \\mathrm{M}$ strong acid will go in one half and $1.0\\ \\mathrm{mL}$ of $1\\ \\mathrm{M}$ strong base in the other, and neither may move the pH by more than $0.2$. The $\\mathrm{p}K_a$ values: $\\ce{CH3COOH}$ $4.76$, $\\ce{H2PO4-}$ $7.20$, $\\ce{NH4+}$ $9.25$.`;
export const STAGES = [
  {
    kind: 'write', title: 'Write a procedure', prompt: 'How would you make a buffer at the pH you were given?', facts,
    hints: ['Look at the three $\\mathrm{p}K_a$ values and at your pH.', 'Compare the ratio of base to acid that each pair would need to reach it.', 'If the ratio is near one, there is plenty of both, and that is what lets a buffer hold.'], reward: { text: 'Your procedure stays beside you at the bench. You can change your mind there.' }
  },
  {
    kind: 'do', title: 'Do the lab', prompt: 'Does your buffer read the right pH, and does it stay there?', facts,
    hints: ['Look at the meter after each addition.', 'Compare what $1\\ \\mathrm{mL}$ of acid does to your buffer with what it does to water.', 'If the pH moves too far, there is too little acid or base in the beaker to take up what you added.'], reward: { text: 'The beaker is ready to be handed in.' }
  },
  {
    kind: 'answer', title: 'Hand it in', prompt: 'Does the beaker read the pH you were given, and hold it?', facts,
    hints: ['Look at the reading first: it has to be within $0.1$.', 'Compare how much of the acid and of the base is left in the beaker.', 'If one of the two is scarce, strong acid or base soon uses it up.'], reward: { text: 'The base took up the added acid and the acid took up the added base. Having plenty of both is called **buffer capacity**.' }
  },
  {
    kind: 'model', title: 'Another way', prompt: 'Where does this procedure differ from yours?',
    hints: ['Look at the pair first.', 'Compare the two volumes with yours.', 'A weak acid with about half as much strong base makes the same buffer.'], reward: { text: 'Adding $\\ce{NaOH}$ to the weak acid, or $\\ce{HCl}$ to the weak base, would have made the same pair in the beaker.' }
  }
];
export const DEBRIEF = 'You picked the pair whose strength was nearest to the pH you were given, mixed it in the right ratio, and it held when acid and base went in.';
export const mount = (el, ctx) => mountLab(el, ctx, { LAB, STAGES, DEBRIEF });
