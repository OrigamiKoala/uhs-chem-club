/**
 * Section 2, One-Step Substitution. Average relative rates of one-step attack: ethyl 1, propyl 0.4, 2-methylpropyl 0.03, 1-methylethyl 0.025,
 * 2,2-dimethylpropyl 0.00001; a carbon with three carbon groups gives none that can be measured (Streitwieser, Solvolytic Displacement
 * Reactions, 1962). Nucleophiles toward iodomethane in methanol, n scale: a thiolate about 9, an alkoxide 6.3, phenoxide 5.8, an alcohol 0
 * (Pearson, Sobel and Songstad, J. Am. Chem. Soc. 1968, 90, 319).
 */
const swap = (nu, c, lg) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${lg}`, to: lg }];

export default {
  id: 'sn2',
  stages: [
    {
      idea: 'behind', title: 'In From Behind', kind: 'arrows',
      lead: [
        { text: 'Carbon can hold only four bonds. To take a new pair, it has to lose a group. The group that goes, taking the pair of its bond along, is the **leaving group**. Here it is iodine.', mols: { s: 'CI' } },
        { text: 'The nucleophile comes in on the side opposite the leaving group, and one bond forms as the other breaks. This one-step substitution is called **$\\mathrm{S_N2}$**.', mols: { n: '[OH-]', s: 'CI' }, place: { n: { atom: 'n.O1', to: 's.C1', away: 's.I1' } }, play: [swap('n.O1', 's.C1', 's.I1')] }
      ],
      mols: { n: '[C-]#N', s: 'CCBr' }, place: { n: { atom: 'n.C1', to: 's.C2', away: 's.Br1' } },
      prompt: 'The ion replaces bromine in one step. Draw the arrows.',
      answer: { steps: [swap('n.C1', 's.C2', 's.Br1')] },
      misses: [
        { when: p => p.arrows.some(a => /^n\.N1/.test(a.from)), msg: 'Nitrogen has a lone pair too, but the negative charge is on the other atom of this ion.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 's.C2', msg: 'That carbon would now have five bonds. A second pair has to leave in the same step.' }
      ],
      hints: ['Look for the negative charge and for the carbon that bromine pulls on.', 'Compare the number of bonds on that carbon before and after your first arrow.', 'One pair comes in to the carbon, and the pair of the old bond goes out with the group that leaves.'],
      reward: { text: 'The new pair came in from behind as bromine left with the old one. Carbon had four bonds before and has four now.' },
      slips: [{ payload: { arrows: [{ from: 'n.C1:lp', to: 's.C2' }] } }, { payload: { arrows: [{ from: 'n.N1:lp', to: 's.C2' }, { from: 's.C2-s.Br1', to: 's.Br1' }] } }]
    },
    {
      idea: 'behind', title: 'Sulfur or Oxygen', kind: 'arrows',
      mols: { n: 'CSCCO', s: 'CI' }, place: { n: { atom: 'n.S1', to: 's.C1', away: 's.I1' } },
      prompt: 'The longer molecule attacks with its stronger nucleophile. Draw the arrows for the substitution.',
      answer: { steps: [swap('n.S1', 's.C1', 's.I1')] },
      misses: [
        { when: p => p.arrows.some(a => /^n\.O1/.test(a.from)), msg: 'Both atoms have lone pairs and no charge, so compare their sizes. Oxygen holds its pairs more tightly.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 's.C1', msg: 'That carbon would now have five bonds. A second pair has to leave in the same step.' }
      ],
      hints: ['Look for the two atoms with lone pairs in the longer molecule.', 'Compare the sizes of those two atoms.', 'The pair comes from the atom that holds it more loosely, and the old bond gives its pair to the leaving group.'],
      reward: { text: 'Sulfur attacked and is left with three bonds and a positive charge. Iodine left with the pair of the old bond.' },
      slips: [{ payload: { arrows: [{ from: 'n.O1:lp', to: 's.C1' }, { from: 's.C1-s.I1', to: 's.I1' }] } }, { payload: { arrows: [{ from: 'n.S1:lp', to: 's.C1' }] } }]
    },
    {
      idea: 'crowding', title: 'Room to Attack', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      lead: [{ text: 'The nucleophile has to reach the carbon from behind. Every carbon group on that carbon takes up room there and slows the attack.', mols: { n: '[SH-]', s: 'CC(C)I' }, place: { n: { atom: 'n.S1', to: 's.C2', away: 's.I1' } }, cloud: false }],
      mols: { a: 'CC(C)Br', b: 'CC(C)(C)Br', c: 'CCCBr' }, tagsAfter: { a: '16 times slower', b: 'too slow to measure', c: 'fastest' },
      prompt: 'An ion attacks each molecule in one step. Tap them from the fastest to the slowest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has three carbon groups around the carbon with bromine. Look at how much room is left behind it.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has two carbon groups on the carbon with bromine. One of the others has fewer.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. In the other two, count the carbon groups on the carbon with bromine.' }
      ],
      hints: ['Look at the carbon that holds bromine in each molecule.', 'Compare how many carbon groups sit on that carbon.', 'The fewer groups there are on that carbon, the more easily an ion gets behind it.'],
      reward: { text: 'Each carbon group on the attacked carbon slows the reaction. With three groups, attack from behind hardly happens at all.' },
      slips: [{ payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'crowding', title: 'Two Bromines', kind: 'pick', touch: ['atom'], one: true,
      mols: { a: 'CC(Br)CCBr' },
      prompt: 'One ion attacks this molecule in one step. Which carbon does it attack first?',
      answer: { sites: ['a.C4'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'That carbon does hold a bromine, but two carbon groups are in the way. Look for another carbon with a bromine.' },
        { when: p => p.sites.some(s => /^a\.C\d+$/.test(s)), msg: 'That carbon has no leaving group, so it cannot make room for a new pair.' },
        { when: p => p.sites.some(s => /Br/.test(s)), msg: 'Bromine is the group that leaves. Tap the carbon that takes the new pair.' },
        { when: p => p.sites.some(s => /h\d+$/.test(s)), msg: 'With its pair going to a hydrogen, the ion would be acting as a base.' }
      ],
      hints: ['Look for the carbons that hold a bromine.', 'Compare how many carbon groups sit on each of them.', 'The ion gets behind the less crowded carbon more often, so that one reacts first.'],
      reward: { text: 'This carbon has only one carbon group on it. The other has two, so it reacts more slowly.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.Br2'] } }]
    },
    {
      idea: 'strength', title: 'Four on One Carbon', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'CCO', b: 'C1=CC=C([O-])C=C1', c: 'CC[S-]', d: 'CC[O-]' },
      prompt: 'Each of these attacks the same open carbon. Tap them from the fastest to the slowest.',
      answer: { sites: ['c.C1', 'd.C1', 'b.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has no charge, so it gives its pair least readily.' },
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has a charge, but resonance spreads it into the ring.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped has its full charge on oxygen. One of the others has it on a larger atom.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. Put the three that attack through oxygen in order by their charge.' }
      ],
      hints: ['Look at which atom gives the pair in each one, and at its charge.', 'Compare size first, then where the charge can spread.', 'A large atom with a full charge gives its pair most readily, and an atom with no charge least.'],
      reward: { text: 'The larger atom comes first. Of the three oxygens, a full charge beats a charge shared with the ring, and that beats none.' },
      slips: [{ payload: { sites: ['d.C1', 'c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'd.C1', 'a.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'd.C1', 'a.C1'] } }]
    },
    {
      idea: 'turnover', title: 'Which Way Round?', kind: 'choice', view: 'drawing',
      lead: [
        { text: 'A drawing is flat, so it marks bonds that are not. A solid wedge comes toward you, and a striped one goes away from you.', mols: { m: 'C[C@H](O)CC' }, view: 'drawing' },
        { text: 'As the new bond forms, the other three bonds swing over to the far side, like an umbrella in the wind. This is **inversion**.', mols: { n: '[OH-]', s: 'CC(C)I' }, place: { n: { atom: 'n.O1', to: 's.C2', away: 's.I1' } }, play: [swap('n.O1', 's.C2', 's.I1')] }
      ],
      mols: { n: '[SH-]', s: 'C[C@H](Br)CC' },
      prompt: 'This ion replaces bromine in one step. Which drawing shows the product?',
      options: [{ id: 'same', mols: { m: 'C[C@H](S)CC' } }, { id: 'over', mols: { m: 'C[C@@H](S)CC' } }, { id: 'end', mols: { m: 'C[C@H](Br)CCS' } }],
      answer: { choice: 'over' },
      after: { view: 'model', mols: { n: '[SH-]', s: { smiles: 'C[C@H](Br)CC', folds: [['Br1', 'C2', 'C3', 'C4', 60]] } }, place: { n: { atom: 'n.S1', to: 's.C2', away: 's.Br1' } }, play: [swap('n.S1', 's.C2', 's.Br1')] },
      misses: [
        { when: { choice: 'same' }, msg: 'There the new group sits exactly where bromine was. Think about which side the ion comes in from.' },
        { when: { choice: 'end' }, msg: 'There bromine is still on the molecule. In a substitution the new group takes its carbon.' }
      ],
      hints: ['Look at whether bromine is drawn coming toward you or going away.', 'Compare the side bromine leaves from with the side the ion comes in on.', 'The new bond points to the side opposite the old one.'],
      reward: { text: 'The ion came in opposite bromine, so its bond points the other way. The other three bonds swung over.' },
      slips: [{ payload: { choice: 'same' } }, { payload: { choice: 'end' } }]
    },
    {
      idea: 'behind', title: 'Two Ends Meet', kind: 'arrows',
      mols: { a: '[O-]CCCCBr' },
      prompt: 'This ion reacts with itself in one step. Draw the arrows.',
      answer: { steps: [swap('a.O1', 'a.C4', 'a.Br1')] },
      misses: [
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'a.C4', msg: 'That carbon would now have five bonds. A second pair has to leave in the same step.' },
        { when: p => p.arrows.some(a => /^a\.C[123]$/.test(a.to)), msg: 'That carbon has no leaving group on it. Look for the carbon that can lose a group.' }
      ],
      hints: ['Look for the nucleophile at one end and the leaving group at the other.', 'Compare this with a substitution between two particles, where one gives a pair and one takes it.', 'The pair on oxygen goes to the carbon that holds bromine, and bromine takes its own pair along.'],
      reward: { text: 'The chain bent round and its two ends joined, which made a ring of five atoms. It is the same reaction, inside one ion.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C4' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C3' }] } }]
    },
    {
      idea: 'crowding', title: 'Crowded Next Door', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'CC(C)CCl', b: 'CCCCl', c: 'CC(C)(C)CCl' }, tagsAfter: { a: '13 times slower', b: 'fastest', c: '40,000 times slower' },
      prompt: 'An ion attacks each molecule in one step. Tap them from the fastest to the slowest.',
      answer: { sites: ['b.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has a neighboring carbon with three more groups. Look at where they reach.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has a branch on the carbon next door. Another one has none there.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, count the groups on the carbon next to the one with chlorine.' }
      ],
      hints: ['Look past the carbon with chlorine to the carbon beside it.', 'Compare how many groups sit on that neighboring carbon.', 'Groups next door also reach into the space the ion has to come through.'],
      reward: { text: 'The attacked carbon has one carbon group each time. The more branches that group has, the more it blocks the way in.' },
      slips: [{ payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.C1'] } }]
    },
    {
      idea: 'turnover', title: 'A Second Group to Compare', kind: 'choice', view: 'drawing',
      mols: { n: 'C[S-]', s: 'C[C@H]1CC[C@@H](Br)C1' },
      prompt: 'The ion replaces bromine in one step. Which drawing shows the product?',
      options: [{ id: 'both', mols: { m: 'C[C@@H]1CC[C@H](SC)C1' } }, { id: 'none', mols: { m: 'C[C@H]1CC[C@@H](SC)C1' } }, { id: 'one', mols: { m: 'C[C@H]1CC[C@H](SC)C1' } }],
      answer: { choice: 'one' },
      after: { view: 'model', mols: { n: 'C[S-]', s: { smiles: 'C[C@H]1CC[C@@H](Br)C1', folds: [['Br1', 'C5', 'C4', 'C3', 80]] } }, place: { n: { atom: 'n.S1', to: 's.C5', away: 's.Br1' } }, play: [swap('n.S1', 's.C5', 's.Br1')] },
      misses: [
        { when: { choice: 'none' }, msg: 'There the new group is on the face of the ring that bromine was on. The ion could not come in from that side.' },
        { when: { choice: 'both' }, msg: 'There the other carbon group has changed sides too. No bond to its carbon was broken.' }
      ],
      hints: ['Look at which face of the ring each group is on before the reaction.', 'Compare the two carbons, and see which one has a bond that breaks.', 'Only the carbon that is attacked turns over.'],
      reward: { text: 'The two groups began on the same face of the ring. Only the attacked carbon turned over, so they are now on opposite faces.' },
      slips: [{ payload: { choice: 'none' } }, { payload: { choice: 'both' } }]
    }
  ]
};
