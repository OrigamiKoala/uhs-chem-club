/**
 * One stage of each kind: pick, rank, choice, a choice between drawings, number, one-step arrows, two-step arrows, and arrows on a skeletal
 * drawing. Two show what a scene can be told: hide something until it is answered, and mark whole molecules, stacked, with tags. The last four
 * turn a bond, read an energy graph, set a flask's temperature, and compare a molecule with its image in a mirror, each turned by itself.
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
      hints: ['Look at the colors of the charge map around each atom.', 'Compare how red the map is at each one.', 'The atom that pulls hardest gathers the most electrons around it.'],
      reward: { text: 'Oxygen pulls shared electrons hardest, then bromine, then carbon. The map is reddest where the pull is strongest.' },
      slips: [{ payload: { sites: ['a.Br1', 'a.O1', 'a.C2'] } }, { payload: { sites: ['a.C2', 'a.Br1', 'a.O1'] } }]
    },
    {
      idea: 'attack', title: 'Say Where It Goes', kind: 'choice', predict: true,
      mols: { nu: HYDROXIDE, sub: 'CBr' }, place: { nu: { atom: 'nu.O1', to: 'sub.C1', away: 'sub.Br1' } },
      prompt: 'Predict: Hydroxide meets this molecule. Which atom do you think its lone pair will go to?',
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
      idea: 'attack', title: 'Displace the Bromide', kind: 'arrows',
      lead: [{ text: 'A **curved arrow** shows where a pair of electrons goes. It starts at the pair and ends where the pair is going.', mols: { h: '[H+]', w: 'O' }, place: { h: { atom: 'h.H1', to: 'w.O1', gap: 2.6 } }, play: [[{ from: 'w.O1:lp', to: 'h.H1' }]] }],
      mols: { nu: HYDROXIDE, sub: 'CBr' }, place: { nu: { atom: 'nu.O1', to: 'sub.C1', away: 'sub.Br1' } },
      prompt: 'Draw the arrows that join hydroxide to the carbon and displace bromide.',
      answer: { steps: [[{ from: 'nu.O1:lp', to: 'sub.C1' }, { from: 'sub.C1-sub.Br1', to: 'sub.Br1' }]] },
      hints: ['Look for the reddest pair and the bluest atom.', 'Compare how many bonds the carbon would have after one arrow with how many it can hold.', 'When one pair joins an atom that is already full, another pair has to leave it.'],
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
    },
    {
      idea: 'attack', title: 'Turn a Bond', kind: 'twist', cloud: false, aim: { down: ['a.C2', 'a.C3'], up: 'a.C1', off: [14, -8] },
      mols: { a: 'CCCC' }, twist: { bond: ['a.C2', 'a.C3'], ends: ['a.C1', 'a.C4'], start: 20, curve: [[0, 19], [60, 3.8], [120, 16], [180, 0], [240, 16], [300, 3.8], [360, 19]] },
      prompt: 'Turn the middle bond until the two ends of the chain are as far apart as they can be.',
      answer: { angles: [180] },
      misses: [{ when: p => p.angle < 40 || p.angle > 320, msg: 'One end stands in front of the other there, which is as near as they get.' }, { when: p => p.angle < 100 || p.angle > 260, msg: 'The ends are still on one side of the bond. They can stand further apart.' }],
      hints: ['Look along the middle bond.', 'Compare where the two end carbons point.', 'Two groups are furthest apart when they point opposite ways.'],
      reward: { text: 'The two ends point opposite ways, and the energy is at its lowest.' },
      slips: [{ payload: { angle: 0 } }, { payload: { angle: 60 } }]
    },
    {
      idea: 'attack', title: 'Read the Graph', kind: 'energy',
      energy: { ask: 'mark', kinds: ['well', 'peak'], start: { mols: { s: 'C=C[CH+]C' } }, paths: [{ id: 'A', barrier: 58, product: -28, mols: { a: 'C=CC(C)Br' } }, { id: 'B', barrier: 64, product: -38, mols: { b: 'CC=CCBr' } }] },
      prompt: 'Mark the top of the lower barrier, then the lower product.',
      answer: { marks: ['peak:A', 'B'] },
      misses: [{ when: p => p.marks[0] !== 'peak:A', msg: 'The first place you marked is not the top of the lower barrier.' }, { when: p => p.marks[1] !== 'B', msg: 'The second place you marked is not the lowest level on the graph.' }],
      hints: ['Look at the two high points and the two low ones.', 'Compare their heights on the scale.', 'Read each height straight across to the numbers.'],
      reward: { text: 'The barrier to A is lower, and B lies at the lower energy.' },
      slips: [{ payload: { marks: ['peak:B', 'B'] } }, { payload: { marks: ['peak:A', 'A'] } }]
    },
    {
      idea: 'attack', title: 'Set the Flask', kind: 'energy',
      energy: { ask: 'set', temp: 20, start: { mols: { s: 'C=C[CH+]C' } }, paths: [{ id: 'A', barrier: 58, product: -28, mols: { a: 'C=CC(C)Br' } }, { id: 'B', barrier: 64, product: -38, mols: { b: 'CC=CCBr' } }] },
      prompt: 'Find a temperature at which at least 80% of the molecules are B after one hour.',
      answer: { most: 'B', share: 0.8, temp: 50 },
      hints: ['Look at which way the dots cross.', 'Compare a cold flask with a warm one.', 'A molecule can come back only if it can cross the barrier behind it.'],
      reward: { text: 'Molecules crossed both ways, and most ended at the lower level.' },
      slips: [{ payload: { temp: -40, ran: true } }, { payload: { temp: 10, ran: true } }]
    },
    {
      idea: 'poles', title: 'Before a Mirror', kind: 'pick', touch: ['molecule'], cloud: false, one: true, loose: true,
      lead: [{ text: 'A mirror shows this molecule the other way round. Drag either one to turn it.', mols: { a: 'C[C@H](Cl)Br' }, mirror: 'b', loose: true, cloud: false }],
      mols: { a: 'CCBr', b: 'C[C@H](Cl)F' },
      prompt: 'Which of these molecules has a carbon that holds four different groups?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'Each carbon there holds at least two hydrogens, so two of its groups are alike.' }, { when: p => p.sites.length > 1, msg: 'Only one of them does.' }],
      hints: ['Look at the groups on each carbon.', 'Compare them two at a time.', 'Four different groups means that no two are alike.'],
      reward: { text: 'One carbon holds hydrogen, carbon, fluorine and chlorine.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1'] } }]
    }
  ]
};
