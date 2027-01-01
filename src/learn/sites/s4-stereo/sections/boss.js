/** The Twin: one stage each from five earlier sections, on molecules met nowhere else in the site. The energies of stage 3 are a model, as in section 5. */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));

export default {
  id: 'boss',
  stages: [
    {
      idea: 'diast', title: 'Two of Four', kind: 'pick', touch: ['molecule'], view: D, stack: true, cloud: false,
      mols: { a: 'C[C@H](O)[C@@H](C)Cl', b: 'C[C@@H](O)[C@H](C)Cl', c: { smiles: 'C[C@H](O)[C@@H](C)Cl', tilt: 180 }, d: 'C[C@H](O)[C@H](C)Cl' },
      prompt: 'Two of these four drawings show one and the same molecule. Mark both.',
      answer: { sites: ['a.C1', 'c.C1'], exact: true },
      misses: [
        { when: p => p.sites.length === 1, msg: 'Mark two drawings.' },
        { when: has(['b.C1']), msg: 'One you marked is the mirror image of two others: both of its centers are reversed.' },
        { when: has(['d.C1']), msg: 'One you marked agrees with two others at one center only, so it is a diastereomer of them.' }
      ],
      hints: ['Name each stereocenter R or S, one drawing at a time.', 'Compare the pairs of letters, always in the same order from the $\\ce{OH}$ end.', 'Two drawings show one molecule only if both letters agree.'],
      reward: { text: 'Both centers agree in these two, and one drawing is simply turned round. Of the others, one is their enantiomer and one is a diastereomer.' },
      slips: [{ payload: { sites: ['a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1', 'd.C1'] } }]
    },
    {
      idea: 'triple', title: 'One Form, From a Short Chain', kind: 'choice', view: D, stack: true, cloud: false,
      mols: { a: 'CCCC#C', b: 'CCC/C=C\\CC' }, tags: { a: 'start', b: 'product' },
      prompt: 'Which plan turns the first molecule into the second, with little of any other form?',
      options: [
        { id: 'late', label: '$\\ce{H2}$ on a poisoned metal, then $\\ce{NH2-}$, then $\\smiles{CCBr}$' },
        { id: 'right', label: '$\\ce{NH2-}$, then $\\smiles{CCBr}$, then $\\ce{H2}$ on a poisoned metal' },
        { id: 'na', label: '$\\ce{NH2-}$, then $\\smiles{CCBr}$, then sodium in liquid ammonia' },
        { id: 'full', label: '$\\ce{NH2-}$, then $\\smiles{CCBr}$, then $\\ce{H2}$ on a plain metal' }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'late' }, msg: 'Once the triple bond has become a double bond, its end hydrogen is no longer acidic enough for that base.' },
        { when: { choice: 'na' }, msg: 'The chain is right. But that last reagent puts the two hydrogens on opposite sides. Check the sides in the product.' },
        { when: { choice: 'full' }, msg: 'The chain is right. But a plain metal goes on adding hydrogen until no pi bond is left.' }
      ],
      hints: ['Count the carbons of the two molecules, and find where the new ones were joined.', 'Compare the two sides of the double bond in the product.', 'Ask which step needs the hydrogen of the triple bond, and do that one first.'],
      reward: { text: 'The chain grew while the triple bond still had its acidic hydrogen. Then hydrogen was added to one side only, which gave the Z form.' },
      slips: [{ payload: { choice: 'late' } }, { payload: { choice: 'na' } }, { payload: { choice: 'full' } }]
    },
    {
      idea: 'runback', title: 'Hold It Back', kind: 'energy',
      energy: { start: { mols: { s: 'C=C(C)[C+](C)C' } }, paths: [{ id: 'A', barrier: 69, product: -37, mols: { a: 'CC(C)=C(C)CBr' } }, { id: 'B', barrier: 62, product: -25, mols: { b: 'C=C(C)C(C)(C)Br' } }], ask: 'set', temp: 40 },
      prompt: 'Find a temperature at which at least 80% of the molecules are the kinetic product after one hour.',
      answer: { most: 'B', share: 0.8, temp: -30 },
      misses: [
        { when: p => p.temp > -30, msg: 'Molecules are climbing back out of the product that formed first, and they gather in the lower one.' },
        { when: p => p.temp <= -30, msg: 'Too few molecules have crossed any barrier in the hour.' }
      ],
      hints: ['Read the graph for the product behind the lower barrier.', 'Compare runs at different temperatures, and watch whether any dots come back.', 'The flask has to be warm enough to cross once and too cold to climb back.'],
      reward: { text: 'The flask was warm enough for the lower barrier and too cold for the way back, so the product that formed first stayed.' },
      slips: [{ payload: { temp: 40, ran: true } }, { payload: { temp: -80, ran: true } }]
    },
    {
      idea: 'sides', title: 'The One Without a Twin', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true, cloud: false,
      mols: { a: 'C/C=C\\C', b: 'C/C=C/CC', c: 'C/C=C/C' }, after: { mols: { a: 'C[C@H](Br)[C@@H](C)Br' }, view: D },
      prompt: 'Bromine adds to each of these. Which alkene gives a single product that matches its own mirror image?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['a.C1']), msg: 'Anti addition to that one gives two stereocenters with the same letter, so the product is a mirror pair.' },
        { when: has(['b.C1']), msg: 'The two ends of that chain are different, so no plane can carry one half of the product onto the other.' }
      ],
      hints: ['Leave out any alkene whose two ends cannot match.', 'Bromine adds anti, so follow which side of the chain each bromine ends up on.', 'The product matches its image if one center is R, the other is S, and both hold the same groups.'],
      reward: { text: 'The ends match, and anti addition to the E form makes one center R and the other S. The product is a meso compound.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'openface', title: 'Everything in One Reaction', kind: 'choice', view: D, cloud: false,
      mols: { a: 'CC1=C[C@@H](C(C)(C)C)CC1' },
      prompt: 'This alkene goes through hydroboration, then peroxide and base. Which alcohol forms most?',
      options: [{ id: 'a', mols: { a: 'C[C@H]1CC[C@H](C(C)(C)C)[C@H]1O' } }, { id: 'b', mols: { a: 'C[C@H]1CC[C@H](C(C)(C)C)[C@@H]1O' } }, { id: 'c', mols: { a: 'C[C@@H]1CC[C@H](C(C)(C)C)[C@H]1O' } }, { id: 'd', mols: { a: 'C[C@@]1(O)CC[C@H](C(C)(C)C)C1' } }],
      answer: { choice: 'c' },
      misses: [
        { when: { choice: 'a' }, msg: 'There boron and the new hydrogen would have come from opposite faces. Both bonds form in one step.' },
        { when: { choice: 'b' }, msg: 'There boron would have come in on the side of the large group.' },
        { when: { choice: 'd' }, msg: 'That has $\\ce{OH}$ on the more branched carbon. Boron joins the end with more room.' }
      ],
      hints: ['Decide which carbon of the double bond boron joins.', 'Then compare the two faces of the ring, with the large group on one of them.', 'Boron and hydrogen add to the open face together, placing the $\\ce{CH3}$ group on the opposite face.'],
      reward: { text: 'Boron took the carbon with more room, on the face away from the large group, with hydrogen beside it on the same face. The end, the face and the form are all settled in one step.' },
      slips: [{ payload: { choice: 'a' } }, { payload: { choice: 'b' } }, { payload: { choice: 'd' } }]
    }
  ]
};
