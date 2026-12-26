/**
 * Section 1, Amino Acids. pKa values: Lehninger, Principles of Biochemistry, 8th ed., Table 3-1 (alanine 2.34 and 9.69, valine 2.32 and 9.62,
 * glutamate 2.19, 4.25 and 9.67, lysine 2.18, 8.95 and 10.53, aspartate 1.88, 3.65 and 9.60). The shares at a pH and the isoelectric points
 * are worked out from them (`chamber/ph.js`). Seen with the hydrogen toward the eye, acid, side chain and amine run clockwise in every amino
 * acid of a protein.
 */
const M = s => `$\\smiles{${s}}$`; const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const D = 'drawing';

export default {
  id: 'amino',
  stages: [
    {
      idea: 'core', title: 'What Makes Them Different', kind: 'pick', touch: ['atom'], view: D,
      lead: [
        { text: 'Proteins are built from **amino acids**. Each one has an amine and a carboxylic acid on the same carbon.', mols: { a: 'NCC(=O)O' }, view: D, mark: { 'a.N1': 'amine', 'a.C2': 'acid' } },
        { text: 'That carbon also holds a **side chain**: the group that differs from one amino acid to the next. Here it is $\\ce{CH3}$. The amine, the acid and the carbon between them are never part of it.', mols: { a: 'N[C@@H](C)C(=O)O' }, view: D, mark: { 'a.C2': 'side chain' } }
      ],
      mols: { a: 'CC(C)C[C@H](N)C(=O)O' },
      prompt: 'Mark every carbon of this amino acid\'s side chain.',
      answer: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4'] },
      misses: [
        { when: has(['a.C5']), msg: 'One of the carbons you marked holds both the amine and the acid. Every amino acid has that carbon, so it is not in the side chain.' },
        { when: has(['a.C6']), msg: 'The carbon of the carboxylic acid is in every amino acid. The side chain is what differs.' }
      ],
      hints: ['Look for the carbon that holds both the amine and the acid.', 'Compare the four bonds of that carbon and see which one leads to neither nitrogen nor the acid.', 'Every carbon past that bond belongs to the side chain.'],
      reward: { text: 'Four carbons differ from other amino acids. The rest, an amine and an acid on one carbon, is the same in all of them.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4', 'a.C5'] } }, { payload: { sites: ['a.C6'] } }, { payload: { sites: ['a.C1', 'a.C3'] } }]
    },
    {
      idea: 'core', title: 'Side Chains in Water', kind: 'pick', touch: ['molecule'], view: D, stack: 2,
      mols: { a: 'N[C@@H](CO)C(=O)O', b: 'N[C@@H](C(C)C)C(=O)O', c: 'N[C@@H](CC1=CC=CC=C1)C(=O)O', d: 'N[C@@H](CC(N)=O)C(=O)O' },
      prompt: 'Mark each amino acid whose side chain can form hydrogen bonds with water.',
      answer: { sites: ['a.N1', 'd.N1'] },
      misses: [
        { when: has(['b.N1']), msg: 'The side chain with a fork has only carbon and hydrogen. It has no N–H or O–H, and no lone pair to meet one.' },
        { when: has(['c.N1']), msg: 'A ring of carbon and hydrogen has no N–H or O–H, and no lone pair to meet one.' }
      ],
      hints: ['Look only at the side chain of each one, not at the amine and the acid they all have.', 'Compare which side chains have an oxygen or a nitrogen.', 'A hydrogen bond needs a hydrogen on N or O, and a lone pair on N or O.'],
      reward: { text: 'Oxygen or nitrogen in the side chain can hydrogen-bond with water. Side chains of carbon and hydrogen alone cannot.' },
      slips: [{ payload: { sites: ['a.N1', 'b.N1'] } }, { payload: { sites: ['c.N1', 'd.N1'] } }, { payload: { sites: ['a.N1'] } }]
    },
    {
      idea: 'core', title: 'Only One Mirror Form', kind: 'pick', touch: ['molecule'], one: true, stack: true, loose: true, cloud: false, hide: ['pairs'],
      lead: [
        { text: 'Proteins use only one of the two mirror forms. Here the hydrogen of the middle carbon points at you. Acid, side chain and amine then run clockwise.', mols: { a: 'N[C@@H](C)C(=O)O' }, cloud: false, aim: { down: ['a.C1h1', 'a.C1'], up: 'a.C3' }, mark: { 'a.C3': 'acid', 'a.C2': 'side chain', 'a.N1': 'amine' } }
      ],
      mols: { a: 'N[C@@H](CS)C(=O)O', b: 'N[C@H](C(C)C)C(=O)O', c: 'N[C@@H](CCSC)C(=O)O' }, turns: { a: [150, 20], b: [40, -25], c: [-70, 15] },
      prompt: 'Which of these amino acids is the mirror form that proteins do not use?',
      answer: { sites: ['b.N1'] },
      misses: [
        { when: has(['a.N1']), msg: 'Turn that one until the hydrogen on its middle carbon points at you. Acid, side chain and amine run clockwise.' },
        { when: has(['c.N1']), msg: 'A long side chain changes nothing. Turn the hydrogen of its middle carbon toward you and read the other three groups.' }
      ],
      hints: ['Look for the carbon that holds the amine, the acid, the side chain and one hydrogen.', 'Turn each molecule until that hydrogen points straight at you.', 'Go round from the acid to the side chain to the amine, and compare the direction in all three.'],
      reward: { text: 'Its three groups run counterclockwise, so it is the mirror form. The other two match the amino acids of proteins.' },
      slips: [{ payload: { sites: ['a.N1'] } }, { payload: { sites: ['c.N1'] } }]
    },
    {
      idea: 'ph', title: 'Three Forms and a Decoy', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      lead: [
        { text: 'Below its $\\mathrm{p}K_a$ a group mostly holds its proton. Above it, the proton is mostly gone. Move the pH and watch both groups of this amino acid.', mols: { a: 'C[C@H]([NH3+])C(=O)O' }, view: D, panel: 'ph', ph: { groups: [{ atom: 'a.O2', pka: 2.3 }, { atom: 'a.N1', pka: 9.7 }], start: 7 } }
      ],
      mols: { a: 'CC(C)[C@H](N)C(=O)[O-]', b: 'CC(C)[C@H](N)C(=O)O', c: 'CC(C)[C@H]([NH3+])C(=O)O', d: 'CC(C)[C@H]([NH3+])C(=O)[O-]' },
      prompt: 'Three of these are the main form at some pH. Tap those three in order, from low pH to high.',
      answer: { sites: ['c.C1', 'd.C1', 'a.C1'] },
      misses: [
        { when: has(['b.C1']), msg: 'One you tapped has lost no proton from the acid but has lost one from the amine. The acid has the lower $\\mathrm{p}K_a$, so it loses its proton first.' },
        { when: { first: 'a.C1' }, msg: 'You started with the form that has lost both protons. At a low pH there is plenty of $\\ce{H3O+}$.' },
        { when: { first: 'd.C1' }, msg: 'You started with a form that has already lost a proton. One form still holds them all.' }
      ],
      hints: ['Look at which protons each form still holds.', 'Compare the $\\mathrm{p}K_a$ of the acid, near 2, with that of $\\ce{NH3+}$, near 10.', 'As the pH rises, the group with the lower $\\mathrm{p}K_a$ loses its proton first.'],
      reward: { text: 'The acid lost its proton first, then the amine. The form with no charges at all is never the main one.' },
      slips: [{ payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['a.C1', 'd.C1', 'c.C1'] } }, { payload: { sites: ['d.C1', 'c.C1', 'a.C1'] } }]
    },
    {
      idea: 'ph', title: 'A Second Acid', kind: 'ph', view: D,
      mols: { a: 'OC(=O)CC[C@H]([NH3+])C(=O)O' }, ph: { groups: [{ atom: 'a.O4', pka: 2.2 }, { atom: 'a.O1', pka: 4.3 }, { atom: 'a.N1', pka: 9.7 }], start: 1 },
      prompt: 'Set a pH at which at least four in five of these molecules have a net charge of $-1$.',
      answer: { charge: -1, share: 0.8, ph: 7 },
      hints: ['Look at the charges in the drawing and add them up.', 'Compare the net charge just before and just after each mark on the scale.', 'Stay away from the marks, because at a $\\mathrm{p}K_a$ half the molecules are in each form.'],
      reward: { text: 'Both acids have lost their protons and $\\ce{NH3+}$ still holds its own: two negative charges and one positive.' },
      slips: [{ payload: { ph: 3.2 } }, { payload: { ph: 4.4 } }, { payload: { ph: 11 } }]
    },
    {
      idea: 'ph', title: 'The First Proton to Go', kind: 'arrows',
      mols: { a: '[NH3+]CCCC[C@H]([NH3+])C(=O)[O-]', h: '[OH-]' }, place: { h: { aside: true } },
      prompt: 'Hydroxide is added slowly to this amino acid. Draw the arrows for the proton that leaves first.',
      answer: { steps: [[{ from: 'h.O1:lp', to: 'a.N2h1' }, { from: 'a.N2-a.N2h1', to: 'a.N2' }]] },
      misses: [
        { when: { to: 'a.N1h1' }, msg: 'That $\\ce{NH3+}$ is far from any other group. The other one stands beside a carbonyl, which draws electrons away from it.' },
        { when: p => from(p, /a\.O\d:lp/), msg: 'That oxygen is a much weaker base than hydroxide.' },
        { when: p => p.arrows.length === 1 && to(p, /a\.N\dh/), msg: 'That hydrogen would have two bonds. The pair it was held by has to move too.' }
      ],
      hints: ['Look for the hydrogens that stand on a positive nitrogen.', 'Compare what is two bonds away from each of the two nitrogens.', 'A group that draws electrons away makes an acid beside it stronger, and the stronger acid gives up its proton first.'],
      reward: { text: 'The carbonyl draws electrons away from the nitrogen beside it. That one has a $\\mathrm{p}K_a$ of 9.0, and the one at the far end 10.5.' },
      slips: [{ payload: { arrows: [{ from: 'h.O1:lp', to: 'a.N1h1' }, { from: 'a.N1-a.N1h1', to: 'a.N1' }] } }, { payload: { arrows: [{ from: 'h.O1:lp', to: 'a.N2h1' }] } }]
    },
    {
      idea: 'ph', title: 'Where the Charges Cancel', kind: 'ph', view: D,
      lead: [
        { text: 'At its **isoelectric point** the charges of an amino acid\'s molecules average to zero. This one has its main form with no net charge between $\\mathrm{p}K_a$ 2.3 and 9.7, so it is halfway: pH 6.0.', mols: { a: 'C[C@H]([NH3+])C(=O)O' }, view: D, panel: 'ph', ph: { groups: [{ atom: 'a.O2', pka: 2.3 }, { atom: 'a.N1', pka: 9.7 }], start: 6 } }
      ],
      mols: { a: 'OC(=O)C[C@H]([NH3+])C(=O)O' }, ph: { groups: [{ atom: 'a.O4', pka: 1.9 }, { atom: 'a.O1', pka: 3.7 }, { atom: 'a.N1', pka: 9.6 }], start: 7 },
      prompt: 'Set the pH to the isoelectric point of this amino acid.',
      answer: { average: 0, tol: 0.25, ph: 2.8 },
      misses: [{ when: p => p.ph > 5.9 && p.ph < 7.4, msg: 'That is halfway between the two outer marks. Between the last two marks the drawing has a net charge, so look for the form that has none.' }],
      hints: ['Look for the part of the scale where the charges in the drawing add up to zero.', 'Compare the two marks that this part lies between.', 'Halfway between those two marks, as many molecules have a proton too many as a proton too few.'],
      reward: { text: 'The form with no net charge lies between 1.9 and 3.7, so the charges cancel at 2.8. The $\\mathrm{p}K_a$ of the amine does not matter here.' },
      slips: [{ payload: { ph: 6.6 } }, { payload: { ph: 1.2 } }, { payload: { ph: 4.6 } }]
    }
  ]
};
