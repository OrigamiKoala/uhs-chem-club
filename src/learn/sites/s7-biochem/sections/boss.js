/**
 * Boss, the Weaver: one stage from every part of the site. pKa values of a chain's ends and of lysine in a chain, 3.3, 7.7 and 10.5: Grimsley, Scholtz
 * and Pace, Protein Sci. 2009, 18, 247. The enzyme that takes chlorine off a carbon: Verschueren and others, Nature 1993, 363, 693. Mirror forms were
 * checked in RDKit.
 */
import { chairOf } from '../../../chamber/ring.js';

const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const flat = smiles => ({ smiles, fischer: Array.from({ length: smiles.replace(/[^C]/g, '').length }, (_, k) => `C${k + 1}`) }); const D = 'drawing'; const HIS = 'CC1=CN=CN1';
const THREE = chairOf('OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@@H](O[C@H]3[C@H](O)[C@@H](O)[C@H](O)O[C@@H]3CO)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O', { equatorial: ['C1', 'O14', 'O15', 'O16', 'O4', 'O5', 'C13', 'O7', 'O8', 'O9', 'C15'] });

export default {
  id: 'boss',
  stages: [
    {
      idea: 'ph', title: 'No Net Charge', kind: 'ph', view: D,
      mols: { a: '[NH3+]CC(=O)N[C@@H](CCCC[NH3+])C(=O)O' }, ph: { groups: [{ atom: 'a.O3', pka: 3.3 }, { atom: 'a.N1', pka: 7.7 }, { atom: 'a.N3', pka: 10.5 }], start: 5 },
      prompt: 'Two amino acids are joined here. Set the pH to the isoelectric point of the pair.',
      answer: { average: 0, tol: 0.25, ph: 9.1 },
      misses: [{ when: p => p.ph > 5 && p.ph < 6.2, msg: 'That is halfway between the first two marks, and the drawing there still has a positive charge left over.' }],
      hints: ['Look for the part of the scale where the charges in the drawing add up to zero.', 'Compare the two marks that this part lies between.', 'The amide has no charge to add, so only the three marked groups count.'],
      reward: { text: 'Between 7.7 and 10.5 one positive and one negative charge are left, so the charges average to zero at 9.1.' },
      slips: [{ payload: { ph: 5.5 } }, { payload: { ph: 7 } }, { payload: { ph: 11 } }]
    },
    {
      idea: 'cross', title: 'Two Ends Made Alike', kind: 'pick', touch: ['molecule'], view: D, stack: 'fit', cloud: false,
      mols: { a: flat('O=C[C@H](O)[C@H](O)[C@H](O)CO'), b: flat('O=C[C@@H](O)[C@H](O)[C@H](O)CO'), c: flat('O=C[C@H](O)[C@@H](O)[C@H](O)CO'), d: flat('O=C[C@@H](O)[C@@H](O)[C@H](O)CO') },
      prompt: 'Strong acid and an oxidant turn both ends of a sugar into $\\ce{COOH}$. Mark every sugar whose product matches its own mirror image.',
      answer: { sites: ['a.O1', 'c.O1'], exact: true },
      misses: [
        { when: p => p.sites.length === 1 && has(['a.O1', 'c.O1'])(p), msg: 'That one does. Look at the others in the same way, with a mirror through the middle crossing.' },
        { when: has(['b.O1', 'd.O1']), msg: 'In one you marked, the top and bottom $\\ce{OH}$ groups are on opposite sides, so a mirror across the middle does not carry one on to the other.' }
      ],
      hints: ['Draw each sugar with the same group at its top and at its bottom.', 'Now lay a mirror across the middle of the chain, and compare the top half with the bottom half.', 'The middle crossing lies in the mirror, so its side does not matter.'],
      reward: { text: 'With both ends alike, these two have a mirror plane through the middle and do not turn polarized light. Emil Fischer used this to work out which sugar is which.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['a.O1', 'b.O1'] } }, { payload: { sites: ['a.O1', 'c.O1', 'd.O1'] } }]
    },
    {
      idea: 'link', title: 'One Bend in the Chain', kind: 'pick', touch: ['bond'], one: true, trim: true, cloud: false, hide: ['pairs'],
      mols: { a: THREE },
      prompt: 'Three sugars are joined by two glycosidic bonds. Mark the one that bends the chain.',
      answer: { sites: ['a.C7-a.O6'], exact: true },
      misses: [
        { when: has(['a.C3-a.O3']), msg: 'That glycosidic bond is equatorial on its ring, so the chain runs on straight there.' },
        { when: has(['a.O3-a.C4', 'a.O6-a.C8']), msg: 'That bond is on the far side of the oxygen. The carbon there holds only one oxygen.' }
      ],
      hints: ['Look for the two oxygens that stand between rings.', 'For each, find the neighbor that holds a second oxygen, and see that ring from its edge.', 'Equatorial goes straight on, and axial makes the bend.'],
      reward: { text: 'One link is equatorial and one is axial. An enzyme that cuts only one kind can tell them apart, which is why people digest starch but not wood.' },
      slips: [{ payload: { sites: ['a.C3-a.O3'] } }, { payload: { sites: ['a.O6-a.C8'] } }]
    },
    {
      idea: 'chain', title: 'Cutting the Thread', kind: 'arrows', cloud: false,
      mols: { p: 'CCOP(=O)([O-])OC', w: 'O', h: HIS }, place: { w: { atom: 'w.O1', to: 'p.P1', away: 'p.O4' }, h: { atom: 'h.N1', to: 'w.O1h1' } },
      prompt: 'An enzyme cuts DNA with water and a base. The oxygen opposite the water leaves. Draw the step.',
      answer: {
        steps: [[{ from: 'h.N1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'p.P1', via: 'w.O1' }, { from: 'p.P1-p.O4', to: 'p.O4' }]],
        also: [[[{ from: 'h.N1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'w.O1' }, { from: 'w.O1:lp', to: 'p.P1' }, { from: 'p.P1-p.O4', to: 'p.O4' }]]]
      },
      misses: [
        { when: p => from(p, /p\.O1-p\.P1/), msg: 'That oxygen stands at the side of the water, not opposite it.' },
        { when: p => from(p, /w\.O1:lp/) && !to(p, /w\.O1h/), msg: 'Water would keep both protons and end with a positive charge. The base beside it can take one.' },
        { when: p => from(p, /h\.N1:lp/) && to(p, /^p\.P1$/), msg: 'The base is turned toward the water, not toward phosphorus.' }
      ],
      hints: ['Look for the hydrogen that the free pair of the base points at.', 'Compare this with the first attack of an enzyme on an amide, with phosphorus in place of carbon.', 'As the new bond forms, the bond on the far side of phosphorus breaks.'],
      reward: { text: 'The base made water a strong nucleophile, and it displaced the oxygen on the far side. The thread is cut.' },
      slips: [{ payload: { arrows: [{ from: 'w.O1:lp', to: 'p.P1' }, { from: 'p.P1-p.O4', to: 'p.O4' }] } }, { payload: { arrows: [{ from: 'h.N1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'p.P1' }, { from: 'p.O1-p.P1', to: 'p.O1' }] } }]
    },
    {
      idea: 'known', title: 'The Enzyme That Cleans Soil', kind: 'arrows', cloud: false,
      mols: { e: 'CCC(=O)[O-]', c: 'ClCCCl', w: '[OH-]' }, place: { c: { atom: 'c.C1', to: 'e.O2', gap: 3 }, w: { aside: true } },
      prompt: 'A side chain of this enzyme takes a poison apart, and hydroxide then frees the enzyme. Draw all three steps.',
      answer: { steps: [[{ from: 'e.O2:lp', to: 'c.C1' }, { from: 'c.C1-c.Cl1', to: 'c.Cl1' }], [{ from: 'w.O1:lp', to: 'e.C3' }, { from: 'e.C3-e.O1', to: 'e.O1' }], [{ from: 'e.O1:lp', to: 'e.C3-e.O1' }, { from: 'e.C3-e.O2', to: 'e.O2' }]] },
      misses: [
        { when: p => from(p, /w\.O1:lp/) && to(p, /^c\.C/), msg: 'Hydroxide could do that in a flask. In the active site the negative oxygen of the enzyme is already behind that carbon.' },
        { when: { step: 1, to: 'c.C1' }, msg: 'That would put $\\ce{OH}$ on the carbon and free the enzyme too, but the carbonyl carbon is far more electron-poor.' },
        { when: { step: 2, from: 'w.O1-e.C3' }, msg: 'Then hydroxide leaves again and the piece stays on the enzyme.' }
      ],
      hints: ['Look for the negative oxygen that stands behind a carbon with a leaving group.', 'After the first step an ester holds the piece, so think of how hydroxide opens an ester.', 'Attack, collapse, and the oxygen that joined the piece to the enzyme leaves with it.'],
      reward: { text: 'A substitution, then an ester taken apart: two reactions you know from a flask, run one after the other in one active site.' },
      slips: [{ payload: { arrows: [{ from: 'w.O1:lp', to: 'c.C1' }, { from: 'c.C1-c.Cl1', to: 'c.Cl1' }] } }, { step: 2, payload: { arrows: [{ from: 'e.O1:lp', to: 'e.C3-e.O1' }, { from: 'w.O1-e.C3', to: 'w.O1' }] } }]
    }
  ]
};
