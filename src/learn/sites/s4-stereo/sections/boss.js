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
      idea: 'proton', title: 'Two Double Bonds, One Proton', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'C=CCCC=C(C)C' }, after: { mols: { a: 'C=CCCCC(C)(C)Br' }, view: D },
      prompt: 'One hydrogen bromide adds to this molecule. Which carbon takes the proton?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: has(['a.C1']), msg: 'That leaves a charge with two carbons beside it. The other double bond can leave one with three.' },
        { when: has(['a.C6']), msg: 'That is where the charge can lie at its lowest energy. The proton joins the other end of that double bond.' },
        { when: has(['a.C2']), msg: 'That would leave the charge on an end carbon, with one carbon beside it.' },
        { when: has(['a.C3', 'a.C4', 'a.C7', 'a.C8']), msg: 'That carbon is in no double bond, so it has no pi pair to give.' }
      ],
      hints: ['Work out the four carbocations that a proton could leave.', 'Compare how many carbons stand beside the charge in each.', 'The best of them forms fastest, and the proton sits next to its charge.'],
      reward: { text: 'The proton joined here because that leaves a charge with three carbons beside it, the most any of the four could have.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C6'] } }]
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
      hints: ['Decide which carbon of the double bond boron joins.', 'Then compare the two faces of the ring, with the large group on one of them.', 'Boron and hydrogen come to the open face together, which pushes the $\\ce{CH3}$ group to the other one.'],
      reward: { text: 'Boron took the carbon with more room, on the face away from the large group, with hydrogen beside it on the same face. The end, the face and the form are all settled in one step.' },
      slips: [{ payload: { choice: 'a' } }, { payload: { choice: 'b' } }, { payload: { choice: 'd' } }]
    }
  ]
};
