/**
 * One stage of each kind: pick, rank, choice, a choice between drawings, number, one-step arrows, two-step arrows, and arrows on a skeletal
 * drawing. The last two show what a scene can be told: hide something until it is answered, and mark whole molecules, stacked, with tags.
 */
const HYDROXIDE = '[OH-]';

export default {
  id: 'donors',
  stages: [
    {
      idea: 'pairs', title: 'Find the Pairs', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'A **lone pair** is two electrons that sit on one atom and are in no bond. Each pair is drawn as two dots.', mols: { w: 'O' } },
        { text: 'A bond is also a pair of electrons, shared by the two atoms it joins.', mols: { m: 'C' } }
      ],
      mols: { a: 'CN' },
      prompt: 'Which atom in this molecule has a lone pair?',
      answer: { sites: ['a.N1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'That carbon has four bonds, so all of its outer electrons are shared. No dots sit on it.' },
        { when: { site: 'a.C1h1' }, msg: 'A hydrogen has one electron, and it is shared in its bond. No dots sit on it.' }
      ],
      hints: ['Look for two dots beside an atom.', 'Compare how many bonds each atom has.', 'An atom whose outer electrons are not all in bonds keeps the rest as pairs.'],
      reward: { text: 'Nitrogen has five outer electrons. Three are shared in its bonds, and the other two stay on it as a lone pair.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1h2'] } }]
    },
    {
      idea: 'poles', title: 'Order the Pull', kind: 'rank', touch: ['atom'],
      mols: { a: 'OCCBr' },
      prompt: 'Tap oxygen, bromine and one carbon in order, from the strongest pull on shared electrons to the weakest.',
      answer: { sites: ['a.O1', 'a.Br1', 'a.C2'], also: [['a.O1', 'a.Br1', 'a.C1']] },
      misses: [
        { when: { first: 'a.Br1' }, msg: 'The charge map is redder round oxygen than round bromine, so oxygen pulls harder.' },
        { when: { first: 'a.C2' }, msg: 'The map is bluer at the carbons. Their electrons are pulled away, not held.' }
      ],
      hints: ['Look at the colors of the charge map round each atom.', 'Compare how red the map is at each one.', 'The atom that pulls hardest gathers the most electrons round it.'],
      reward: { text: 'Oxygen pulls shared electrons hardest, then bromine, then carbon. The map is reddest where the pull is strongest.' },
      slips: [{ payload: { sites: ['a.Br1', 'a.O1', 'a.C2'] } }, { payload: { sites: ['a.C2', 'a.Br1', 'a.O1'] } }]
    },
    {
      idea: 'attack', title: 'Say Where It Goes', kind: 'choice', predict: true,
      mols: { nu: HYDROXIDE, sub: 'CBr' }, place: { nu: { atom: 'nu.O1', to: 'sub.C1', away: 'sub.Br1' } },
      prompt: 'Hydroxide meets this molecule. Which atom do you think its lone pair will go to?',
      options: [{ id: 'c', label: 'The carbon' }, { id: 'br', label: 'The bromine' }, { id: 'h', label: 'A hydrogen' }],
      answer: { choice: 'c' },
      after: { play: [[{ from: 'nu.O1:lp', to: 'sub.C1' }, { from: 'sub.C1-sub.Br1', to: 'sub.Br1' }]] },
      hints: ['Look at which end of the bond to bromine is blue.', 'Compare the charge on hydroxide with the charge map of each atom.', 'A pair is pulled towards the place that is short of electrons.'],
      reward: { text: 'The pair went to the electron-poor carbon, and bromine left with the pair of the bond that broke.' }
    },
    {
      idea: 'poles', title: 'Choose the Drawing', kind: 'choice',
      prompt: 'In which molecule is one carbon short of electrons?',
      options: [{ id: 'a', mols: { a: 'CCCC' } }, { id: 'b', mols: { b: 'CCCF' } }, { id: 'c', mols: { c: 'CC(C)C' } }],
      answer: { choice: 'b' },
      misses: [{ when: { choice: 'a' }, msg: 'Every bond in that chain joins carbon to carbon or hydrogen, which pull almost equally.' }, { when: { choice: 'c' }, msg: 'The $\\smiles{*C}$ branch changes the shape only. Look for an atom that pulls harder than carbon.' }],
      hints: ['Look for an atom that is not carbon.', 'Compare how hard the two atoms of each bond pull.', 'A carbon loses electrons only to an atom that pulls harder.'],
      reward: { text: 'Fluorine pulls the shared pair towards itself, so the carbon it is joined to is short of electrons.' },
      slips: [{ payload: { choice: 'a' } }, { payload: { choice: 'c' } }]
    },
    {
      idea: 'pairs', title: 'Count the Pairs', kind: 'number', unit: 'pairs',
      mols: { a: 'CO' },
      prompt: 'How many lone pairs does the oxygen in this molecule have?',
      answer: { value: 2 },
      misses: [
        { when: { value: 4 }, msg: 'That counts the dots. Two dots make one pair.' },
        { when: { value: 1 }, msg: 'Turn the molecule: another pair sits on the far side of the oxygen.' }
      ],
      hints: ['Turn the molecule and look at the oxygen from every side.', 'Compare the number of dots with the number in one pair.', 'Two dots are one pair, so halve the number of dots.'],
      reward: {
        text: 'Oxygen has six outer electrons. Two are shared in its bonds, and four stay on it as two lone pairs.',
        math: { find: 'the lone pairs on oxygen', steps: [{ tex: '6 - 2 = 4', say: 'Oxygen has six outer electrons and puts one into each of its two bonds.' }, { tex: '\\frac{4}{2} = \\hl{2}', say: 'Two electrons make a pair, so four left over make two pairs.' }] }
      },
      slips: [{ payload: { value: 4 } }, { payload: { value: 1 } }]
    },
    {
      idea: 'attack', title: 'Push the Bromide Out', kind: 'arrows',
      lead: [{ text: 'A **curved arrow** shows where a pair of electrons goes. It starts at the pair and ends where the pair is going.', mols: { h: '[H+]', w: 'O' }, place: { h: { atom: 'h.H1', to: 'w.O1', gap: 2.6 } }, play: [[{ from: 'w.O1:lp', to: 'h.H1' }]] }],
      mols: { nu: HYDROXIDE, sub: 'CBr' }, place: { nu: { atom: 'nu.O1', to: 'sub.C1', away: 'sub.Br1' } },
      prompt: 'Draw the arrows that join hydroxide to the carbon and send bromide away.',
      answer: { steps: [[{ from: 'nu.O1:lp', to: 'sub.C1' }, { from: 'sub.C1-sub.Br1', to: 'sub.Br1' }]] },
      hints: ['Look for the reddest pair and the bluest atom.', 'Compare how many bonds the carbon would have after one arrow with how many it has room for.', 'When one pair joins an atom that is already full, another pair has to leave it.'],
      reward: { text: 'Hydroxide joined from the side opposite bromine. As one bond formed the other broke, and the other three groups turned over.' },
      slips: [
        { payload: { arrows: [{ from: 'nu.O1:lp', to: 'sub.C1' }] } }, { payload: { arrows: [{ from: 'sub.C1', to: 'nu.O1' }] } },
        { payload: { arrows: [{ from: 'nu.O1:lp', to: 'sub.Br1' }] } }, { payload: { arrows: [{ from: 'sub.C1-sub.Br1', to: 'sub.Br1' }] } }
      ]
    },
    {
      idea: 'attack', title: 'Two Steps', kind: 'arrows',
      mols: { ene: 'C=C', acid: 'Br[H]' }, place: { acid: { atom: 'acid.H1', to: 'ene.C1-ene.C2' } },
      prompt: 'Draw the arrows, one step at a time, that add hydrogen bromide across this double bond.',
      answer: { steps: [[{ from: 'ene.C1-ene.C2', to: 'acid.H1', via: 'ene.C1' }, { from: 'acid.H1-acid.Br1', to: 'acid.Br1' }], [{ from: 'acid.Br1:lp', to: 'ene.C2' }]] },
      hints: ['Look at which place is electron-rich and which atom is electron-poor.', 'Compare the double bond with a single bond: which has a pair to spare?', 'After a step, look for the new charges, because opposite charges attract.'],
      reward: { text: 'The double bond took the hydrogen, which left one carbon with a positive charge. Bromide then gave that carbon a pair.' },
      slips: [
        { payload: { arrows: [{ from: 'ene.C1-ene.C2', to: 'acid.H1' }] } }, { payload: { arrows: [{ from: 'acid.Br1:lp', to: 'ene.C1' }] } },
        { step: 1, payload: { arrows: [{ from: 'acid.Br1:lp', to: 'ene.C1' }] } }
      ]
    },
    {
      idea: 'pairs', title: 'One Ion, Two Drawings', kind: 'arrows', view: 'drawing',
      mols: { a: 'CC(=O)[O-]' },
      prompt: 'Draw the arrows that move the charge from one oxygen to the other.',
      answer: { steps: [[{ from: 'a.O2:lp', to: 'a.C2-a.O2' }, { from: 'a.C2-a.O1', to: 'a.O1' }]] },
      hints: ['Look at the oxygen that carries the charge.', 'Compare the bonds to the two oxygens.', 'If a pair on one oxygen becomes a bond, the carbon has to give up a pair on its other side.'],
      reward: { text: 'Only electrons moved, and every atom stayed where it was. The real ion is between the two drawings, with the charge shared equally.' },
      slips: [{ payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C2-a.O2' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.O1' }] } }]
    },
    {
      idea: 'pairs', title: 'Pairs Out of Sight', kind: 'pick', touch: ['atom'], hide: ['hydrogens', 'pairs', 'charges', 'map'], lobes: true,
      mols: { a: 'NC=O' },
      prompt: 'Mark both atoms that hold lone pairs.',
      answer: { sites: ['a.N1', 'a.O1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'All four of that carbon\'s outer electrons are in its bonds.' }],
      hints: ['Look at the atoms that are not carbon.', 'Compare how many outer electrons each brings with how many it shares.', 'Electrons an atom brings and does not share stay on it in pairs.'],
      reward: { text: 'Nitrogen keeps one pair and oxygen keeps two. Carbon has none left.' },
      slips: [{ payload: { sites: ['a.C1', 'a.O1'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'poles', title: 'Order the Molecules', kind: 'rank', touch: ['molecule'], stack: true, tags: { a: 'A', b: 'B', c: 'C' }, tagsAfter: { a: '$\\mathrm{p}K_\\mathrm{a}$ 1', b: '2', c: '3' }, cloud: false,
      mols: { a: 'CCC', b: 'CCO', c: 'OCCO' },
      prompt: 'Tap the molecules in order, from the fewest oxygen atoms to the most.',
      answer: { sites: ['a.C1', 'b.C1', 'c.O1'] },
      misses: [{ when: { first: 'c.O1' }, msg: 'That molecule has an oxygen at both ends.' }, { when: { first: 'b.C1' }, msg: 'That molecule has one oxygen. Another has none.' }],
      hints: ['Look for the letter O.', 'Compare how many each molecule has.', 'Start from the molecule with none.'],
      reward: { text: 'Each molecule holds one more oxygen than the last.' },
      slips: [{ payload: { sites: ['c.O1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.O1'] } }]
    }
  ]
};
