/**
 * Section 6, Acids and Bases. pKa values in water: HF 3.2, HI -10, HCl -7, CH3NH3+ 10.6, phenol 10.0, acetic acid 4.76, 2-chlorobutanoic
 * acid 2.86, 4-chlorobutanoic acid 4.52, butanoic acid 4.83 (CRC Handbook; Clayden, Organic Chemistry, ch. 8). A terminal alkyne is about 25,
 * water 15.7 and ammonia 38 on the scale organic textbooks use.
 */
const PK = '$\\mathrm{p}K_a$'; const pk = v => `$\\mathrm{p}K_a = ${v}$`;
const ch = p => p.sites.some(s => /\.C\d+h\d+$/.test(s));
const notH = p => p.sites.some(s => !/h\d+$/.test(s));

export default {
  id: 'acids',
  stages: [
    {
      idea: 'protonmove', title: 'Move a Proton', kind: 'arrows',
      lead: [
        { text: 'An acid gives up a proton, $\\ce{H+}$. A base takes it, and it needs a lone pair to do so.', mols: { w: 'O', h: 'Cl[H]' }, place: { h: { atom: 'h.H1', to: 'w.O1' } } },
        { text: 'It takes two arrows. The lone pair of the base goes to the hydrogen. Hydrogen can hold only one bond, so the pair of its old bond goes to the atom it leaves.', mols: { w: 'O', h: 'Cl[H]' }, place: { h: { atom: 'h.H1', to: 'w.O1' } }, play: [[{ from: 'w.O1:lp', to: 'h.H1' }, { from: 'h.Cl1-h.H1', to: 'h.Cl1' }]] }
      ],
      mols: { b: 'CCN', a: 'Br[H]' }, place: { a: { atom: 'a.H1', to: 'b.N1' } },
      prompt: 'Draw the arrows that move the proton from bromine to nitrogen.',
      answer: { steps: [[{ from: 'b.N1:lp', to: 'a.H1' }, { from: 'a.Br1-a.H1', to: 'a.Br1' }]] },
      hints: ['Look for the lone pair on nitrogen.', 'Compare how many bonds hydrogen would have after your first arrow with how many it can hold.', 'One pair makes the new bond, and the pair of the old one stays with bromine.'],
      reward: { text: 'Nitrogen gave a pair to the proton and became positive. Bromine kept the pair of the broken bond and became negative.' },
      slips: [{ payload: { arrows: [{ from: 'b.N1:lp', to: 'a.H1' }] } }, { payload: { arrows: [{ from: 'a.H1', to: 'b.N1' }] } }]
    },
    {
      idea: 'protonmove', title: 'Which Hydrogen Goes?', kind: 'arrows',
      lead: [
        { text: 'A carbonyl with an $\\ce{OH}$ on the same carbon makes a **carboxylic acid**. It gives up a proton much more readily than an alcohol does.', mols: { m: 'OC=O' } },
        { text: 'What is left of an acid without its proton is its **conjugate base**. It keeps the pair of the broken bond, so its charge is one lower.', mols: { m: '[O-]C=O' } }
      ],
      mols: { a: 'CC(=O)O', b: 'CN(C)C' }, place: { b: { atom: 'b.N1', to: 'a.O2h1' } },
      prompt: 'Draw the arrows for the amine taking a proton from this carboxylic acid.',
      answer: { steps: [[{ from: 'b.N1:lp', to: 'a.O2h1' }, { from: 'a.O2-a.O2h1', to: 'a.O2' }]] },
      misses: [{ when: p => p.arrows.some(a => /a\.C1h/.test(a.to)), msg: 'That hydrogen is on carbon, which pulls on the shared pair far less than oxygen does. Look for a bluer hydrogen.' }],
      hints: ['Look for the bluest hydrogen on the acid.', 'Compare the hydrogens on carbon with the one on oxygen.', 'The base brings the pair for the new bond, and the old bond leaves its pair behind.'],
      reward: { text: 'The proton on oxygen moved to nitrogen. The conjugate base has its charge on two oxygens, by resonance.' },
      slips: [{ payload: { arrows: [{ from: 'b.N1:lp', to: 'a.O2h1' }] } }, { payload: { arrows: [{ from: 'b.N1:lp', to: 'a.C1h1' }, { from: 'a.C1-a.C1h1', to: 'a.C1' }] } }]
    },
    {
      idea: 'steady', title: 'Which Leaves Most Readily?', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'To compare two acids, compare their conjugate bases. The lower the energy of the conjugate base, the more readily the acid gives up its proton.', mols: { a: '[F-]', b: '[I-]' }, stack: true, cloud: false },
        { text: 'A charge has lower energy when it is spread out. Iodine is a much larger atom than fluorine, so $\\ce{I-}$ spreads its charge over more space, and $\\ce{HI}$ is a far stronger acid than $\\ce{HF}$.', mols: { a: 'F[H]', b: 'I[H]' }, stack: true, cloud: false }
      ],
      mols: { a: 'OCCS' },
      prompt: 'A base takes one proton from this molecule. Which hydrogen leaves most readily?',
      answer: { sites: ['a.S1h1'] },
      misses: [
        { when: { site: 'a.O1h1' }, msg: 'That would leave the charge on oxygen. Compare the size of oxygen with the atom at the other end.' },
        { when: ch, msg: 'That would leave the charge on a carbon, which is small and pulls weakly. Two hydrogens here are on other atoms.' },
        { when: notH, msg: 'That is not a hydrogen. Tap the hydrogen that leaves.' }
      ],
      hints: ['Look at which atom would be left with the charge.', 'Compare the sizes of the atoms at the two ends.', 'The charge has lower energy on the atom that spreads it over more space.'],
      reward: { text: 'Sulfur is larger than oxygen and spreads the charge over more space. That matters more here than oxygen pulling harder.' },
      slips: [{ payload: { sites: ['a.O1h1'] } }, { payload: { sites: ['a.C1h1'] } }]
    },
    {
      idea: 'steady', title: 'Two OH Groups', kind: 'pick', touch: ['atom'], one: true,
      lead: [{ text: 'Resonance spreads a charge too. Each atom that can carry the charge in one of the drawings takes a part of it.', mols: { m: '[CH2-]C=C' } }],
      mols: { a: 'OCC(=O)O' },
      prompt: 'A base takes one proton from this molecule. Which hydrogen leaves most readily?',
      answer: { sites: ['a.O3h1'] },
      misses: [
        { when: { site: 'a.O1h1' }, msg: 'That would leave the charge on an oxygen beside a carbon with only single bonds. It could not spread any further.' },
        { when: ch, msg: 'That would leave the charge on a carbon. Two hydrogens here are on oxygen, which pulls harder.' },
        { when: notH, msg: 'That is not a hydrogen. Tap the hydrogen that leaves.' }
      ],
      hints: ['Look at which atom would be left with the charge.', 'Compare what sits next to each oxygen.', 'Try to draw arrows that move the charge from each oxygen to another atom.'],
      reward: { text: 'Without this proton the charge is shared by two oxygens. The other $\\ce{OH}$ would leave all of it on one.' },
      slips: [{ payload: { sites: ['a.O1h1'] } }, { payload: { sites: ['a.C1h1'] } }]
    },
    {
      idea: 'protonmove', title: 'Choose, Then Draw', kind: 'arrows',
      mols: { a: 'OCC1=CC=C(O)C=C1', b: '[OH-]' }, place: { b: { atom: 'b.O1', to: 'a.O2h1' } },
      prompt: 'Hydroxide takes the proton that leaves most readily. Draw the arrows.',
      answer: { steps: [[{ from: 'b.O1:lp', to: 'a.O2h1' }, { from: 'a.O2-a.O2h1', to: 'a.O2' }]] },
      misses: [{ when: p => p.arrows.some(a => a.to === 'a.O1h1'), msg: 'That would leave the charge on an oxygen beside a carbon with only single bonds. Look at what the other oxygen is joined to.' }],
      hints: ['Look at what each $\\ce{OH}$ is joined to.', 'Compare how far the charge could spread from each oxygen.', 'Once you have the hydrogen, draw one arrow to it and one away from its old bond.'],
      reward: { text: 'The charge left on this oxygen spreads into the ring. On the other oxygen, it could not.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'a.O1h1' }, { from: 'a.O1-a.O1h1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.O2h1' }] } }]
    },
    {
      idea: 'steady', title: 'Near, Far or Absent', kind: 'rank', touch: ['molecule'], stack: true,
      lead: [{ text: 'An atom that pulls hard can also draw electrons away from the charge through the bonds between them. That spreads the charge a little and lowers its energy.', mols: { m: 'O=C([O-])CF' } }],
      mols: { a: 'CCCC(=O)O', b: 'CCC(Cl)C(=O)O', c: 'ClCCCC(=O)O' }, tagsAfter: { a: pk('4.83'), b: pk('2.86'), c: pk('4.52') },
      prompt: 'Tap these carboxylic acids in order, from the strongest acid to the weakest.',
      answer: { sites: ['b.C1', 'c.Cl1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has no chlorine, so nothing draws electrons away from the charge.' },
        { when: { first: 'c.Cl1' }, msg: 'The chlorine in the first one you tapped is at the far end. A pull gets weaker with every bond it passes through.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, see which one still has an atom that pulls.' }
      ],
      hints: ['Look for chlorine in each molecule.', 'Compare how many bonds lie between chlorine and the $\\ce{OH}$.', 'The stronger the pull on the charge that is left behind, the stronger the acid.'],
      reward: { text: `Chlorine draws electrons away best when it is near. The number below each molecule, its ${PK}, is lower for a stronger acid.` },
      slips: [{ payload: { sites: ['a.C1', 'c.Cl1', 'b.C1'] } }, { payload: { sites: ['c.Cl1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.Cl1'] } }]
    },
    {
      idea: 'pka', title: 'Where the Proton Ends Up', kind: 'choice',
      lead: [
        { text: 'The **pKa** of an acid is a number for how readily it gives up a proton. The lower the number, the stronger the acid. One step on this scale is a factor of 10.', mols: { a: 'F[H]', b: 'I[H]' }, stack: true, tags: { a: pk('3.2'), b: pk('-10') }, cloud: false },
        { text: 'A proton can move back again. So compare the acid before the transfer with the acid after it. Most of the protons end up on the side of the weaker acid, the one with the higher pKa.', mols: { a: 'O', b: '[F-]', h: '[OH3+]' }, stack: true, cloud: false }
      ],
      mols: { b: 'CN', a: 'Cl[H]' }, place: { a: { atom: 'a.H1', to: 'b.N1' } },
      prompt: 'This acid has a pKa of $-7$. With the proton on nitrogen, the new acid has 10.6. What is there once the reaction settles?',
      options: [{ id: 'half', label: 'About half of the protons on each side' }, { id: 'left', label: 'Almost all of the protons still on chlorine' }, { id: 'right', label: 'Almost all of the protons on nitrogen' }],
      answer: { choice: 'right' }, after: { play: [[{ from: 'b.N1:lp', to: 'a.H1' }, { from: 'a.Cl1-a.H1', to: 'a.Cl1' }]] },
      misses: [
        { when: { choice: 'half' }, msg: 'Half on each side would need two acids of equal strength. These two numbers are more than 17 apart.' },
        { when: { choice: 'left' }, msg: 'The acid with $-7$ gives up its proton far more readily than the one with 10.6.' }
      ],
      hints: ['Look at the two numbers, one for the acid before and one for the acid after.', 'Compare which of the two acids gives up its proton more readily.', 'Protons collect where they are given up least readily.'],
      reward: {
        text: 'The new acid is far weaker, so it hardly gives the proton back.',
        math: { find: 'how strongly the reaction goes one way', key: undefined, steps: [{ tex: '10.6 - (-7) = 17.6', say: 'Subtract the number of the acid before from the number of the acid after.' }, { tex: 'K = \\hl{10^{17.6}}', say: 'Each step is a factor of 10. This is the equilibrium constant, and it lies far on the side of the products.' }] }
      },
      slips: [{ payload: { choice: 'half' } }, { payload: { choice: 'left' } }]
    },
    {
      idea: 'pka', title: 'Two Weak Acids', kind: 'choice',
      mols: { a: 'OC1=CC=CC=C1', b: 'CC(=O)[O-]' }, place: { b: { atom: 'b.O2', to: 'a.O1h1' } },
      prompt: 'The acid on the ring has a pKa of 10.0. If the ion took its proton, that new acid would have 4.8. What happens?',
      options: [{ id: 'most', label: 'Nearly all of the ions take a proton' }, { id: 'few', label: 'Very few of the ions take a proton' }, { id: 'half', label: 'About half of the ions take a proton' }],
      answer: { choice: 'few' },
      misses: [
        { when: { choice: 'most' }, msg: 'The new acid would have the lower number, so it would give the proton straight back.' },
        { when: { choice: 'half' }, msg: 'The two numbers differ by about 5, and each step is a factor of 10.' }
      ],
      hints: ['Look at which acid has the lower number.', 'Compare how readily each of the two would give up the proton.', 'Protons collect on the side of the weaker acid.'],
      reward: {
        text: 'The acid on the ring is the weaker of the two, so nearly every proton stays on it.',
        math: { find: 'how far this reaction goes', steps: [{ tex: '4.8 - 10.0 = -5.2', say: 'Subtract the number of the acid before from the number of the acid after.' }, { tex: 'K = 10^{-5.2} \\approx \\hl{6 \\times 10^{-6}}', say: 'A constant this far below 1 means that almost everything stays as it was.' }] }
      },
      slips: [{ payload: { choice: 'most' } }, { payload: { choice: 'half' } }]
    },
    {
      idea: 'arrows', title: 'Five Atoms Long', kind: 'arrows', view: 'drawing',
      mols: { a: 'CC([O-])=CC(C)=O' },
      prompt: 'This ion is a conjugate base. Draw all the arrows that move its charge from one oxygen to the other.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'a.C2-a.O1' }, { from: 'a.C2-a.C3', to: 'a.C3-a.C4' }, { from: 'a.C4-a.O2', to: 'a.O2' }]] },
      hints: ['Start at the charge, with a lone pair on that oxygen.', 'After each arrow, compare the bonds at every carbon with four.', 'Each new bond pushes one pair along, until a pair settles on the other oxygen.'],
      reward: { text: 'Three pairs moved along the chain, and the charge went from one end to the other. A charge spread this widely has low energy.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'a.O2' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }, { from: 'a.C2-a.C3', to: 'a.C3-a.C4' }] } }]
    },
    {
      idea: 'pka', title: 'Pick a Base', kind: 'choice',
      mols: { a: 'CC#C' },
      prompt: 'The hydrogen on the triple bond has a pKa of about 25. Which base takes it from almost every molecule?',
      options: [
        { id: 'oh', label: '$\\ce{OH-}$, whose acid $\\ce{H2O}$ has 15.7' },
        { id: 'nh2', label: '$\\ce{NH2-}$, whose acid $\\ce{NH3}$ has 38' },
        { id: 'f', label: '$\\ce{F-}$, whose acid $\\ce{HF}$ has 3.2' }
      ],
      answer: { choice: 'nh2' },
      after: { mols: { a: 'CC#C', b: '[NH2-]' }, place: { b: { atom: 'b.N1', to: 'a.C3h1' } }, play: [[{ from: 'b.N1:lp', to: 'a.C3h1' }, { from: 'a.C3-a.C3h1', to: 'a.C3' }]] },
      misses: [
        { when: { choice: 'oh' }, msg: 'The new acid would have 15.7. That is lower than 25, so it would give the proton back.' },
        { when: { choice: 'f' }, msg: 'The new acid would have 3.2, which gives up its proton far more readily than this molecule does.' }
      ],
      hints: ['Look at the number of the acid that each base turns into.', 'Compare each of those numbers with 25.', 'The proton stays on the base only if the new acid is the weaker one.'],
      reward: { text: 'The new acid has 38, far above 25, so it hardly ever gives the proton back. The other two bases are too weak.' },
      slips: [{ payload: { choice: 'oh' } }, { payload: { choice: 'f' } }]
    }
  ]
};
