/**
 * Section 4, Carbocations and Two-Step Substitution. Energy to pull a hydride off, in kJ/mol: a carbon with one carbon group 1140, two 1035,
 * three 970; with a ring next door 1000 (one group) and 955 (two) (Clayden, Organic Chemistry, ch. 15; NIST WebBook). 3-bromo-
 * 2,2-dimethylbutane and 2,2-dimethyl-3-butanol give rearranged products (Whitmore, 1932), and 1-cyclobutylethyl ions give five-membered
 * rings (Clayden, ch. 36). Water attacking a carbocation gives close to equal amounts of the two mirror forms, with a little more turned over.
 */
const swap = (nu, c, lg) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${lg}`, to: lg }];
const go = (c, lg) => [{ from: `${c}-${lg}`, to: lg }];
const shift = (from, group, to) => [{ from: `${from}-${group}`, to, via: group }];

export default {
  id: 'sn1',
  stages: [
    {
      idea: 'twostep', title: 'Leave First', kind: 'arrows',
      lead: [
        { text: 'When a carbon is too crowded to be attacked, the leaving group can go first, by itself. The carbon left behind has three bonds and a positive charge. It is a **carbocation**.', mols: { s: 'CCC(C)(C)Cl' }, play: [go('s.C3', 's.Cl1')] },
        { text: 'A nucleophile then takes this open place. A substitution that runs this way is called **$\\mathrm{S_N1}$**. Its slow step is the first one, in which the nucleophile takes no part.', mols: { s: 'CC[C+](C)C' } }
      ],
      mols: { a: 'CC(C)(C)Br', w: 'O', v: 'O' }, place: { w: { atom: 'w.O1', to: 'a.C2', away: 'a.Br1' }, v: { atom: 'v.O1', to: 'w.O1h1' } },
      prompt: 'Draw the three steps in water: bromide leaves, water attacks, and a second water takes a proton.',
      answer: { steps: [go('a.C2', 'a.Br1'), [{ from: 'w.O1:lp', to: 'a.C2' }], [{ from: 'v.O1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'w.O1' }]] },
      misses: [
        { when: { step: 0, to: 'a.C2' }, msg: 'Three carbon groups block the way to that carbon. Nothing can attack it until bromine has gone.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'w.O1h1', msg: 'Hydrogen would now have two bonds, and it can hold only one.' }
      ],
      hints: ['Look at the bond to bromine first.', 'Compare the bonds on the middle carbon before and after bromine leaves.', 'First a pair leaves with bromine, then a pair comes in from oxygen, and last a base takes the extra proton.'],
      reward: { text: 'Bromide left, water took its place, and a second water took the extra proton. The product is an alcohol.' },
      slips: [{ payload: { arrows: [{ from: 'w.O1:lp', to: 'a.C2' }, { from: 'a.C2-a.Br1', to: 'a.Br1' }] } }, { step: 2, payload: { arrows: [{ from: 'v.O1:lp', to: 'w.O1h1' }] } }]
    },
    {
      idea: 'stable', title: 'Three Ions, One Formula', kind: 'rank', touch: ['molecule'], stack: true,
      lead: [{ text: 'The bonds on the carbons next to a positive carbon can share some of their electrons with it. That spreads the charge and lowers the energy of the ion.', mols: { m: 'C[CH+]C' } }],
      mols: { a: 'CC[CH+]C', b: 'C[C+](C)C', c: 'CCC[CH2+]' },
      prompt: 'Tap these carbocations in order, from the lowest energy to the highest.',
      answer: { sites: ['b.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has only one carbon next to the positive carbon, so little of the charge is spread.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has two carbons next to the positive carbon. Another ion has more.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, count the carbons next to the positive one.' }
      ],
      hints: ['Look for the positive carbon in each ion.', 'Compare how many carbons are joined to it.', 'Each neighboring carbon spreads a little of the charge, and a spread charge has lower energy.'],
      reward: { text: 'More carbon neighbors spread the charge more. That is why crowded carbons can lose their leaving group first.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.C1'] } }]
    },
    {
      idea: 'twostep', title: 'Twice as Much Iodide', kind: 'pick', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'CCC(CC)(CC)Br', b: 'CCCCBr', c: 'CC1(Br)CCCCC1' },
      prompt: 'Iodide replaces bromine in each. Its amount is doubled. Tap every molecule whose reaction does not speed up.',
      answer: { sites: ['a.C1', 'c.C1'] },
      misses: [
        { when: { site: 'b.C1' }, msg: 'You marked the molecule whose carbon is open. There iodide attacks in the only step, so more of it means more attacks.' },
        { when: p => p.sites.length < 2, msg: 'That one is right, but it is not the only one. Check the other molecules in the same way.' }
      ],
      hints: ['Look at how crowded the carbon with bromine is.', 'Compare which reactions need iodide in their slow step.', 'If the group leaves by itself first, the number of ions waiting makes no difference.'],
      reward: { text: 'In the two crowded molecules the slow step is bromide leaving. Iodide only joins later, so adding more changes nothing.' },
      slips: [{ payload: { sites: ['b.C1'] } }, { payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }]
    },
    {
      idea: 'twostep', title: 'One Form Goes In', kind: 'choice', view: 'drawing',
      mols: { a: 'CCC[C@](C)(Br)CC' },
      prompt: 'Only this form goes into warm water, and $\\ce{OH}$ takes the place of bromine. What does the flask hold afterward?',
      options: [{ id: 'over', mols: { m: 'CCC[C@@](C)(O)CC' } }, { id: 'same', mols: { m: 'CCC[C@](C)(O)CC' } }, { id: 'both', mols: { m: 'CCC[C@@](C)(O)CC', o: 'CCC[C@](C)(O)CC' } }],
      answer: { choice: 'both' },
      after: { view: 'model', mols: { a: 'CCC[C+](C)CC' }, lobes: false },
      misses: [
        { when: { choice: 'over' }, msg: 'That is what an attack from behind would give, but this carbon is too crowded for that. Think about the ion that forms first.' },
        { when: { choice: 'same' }, msg: 'Once bromide has gone, nothing keeps the water on the side where bromide was.' }
      ],
      hints: ['Look at how many carbon groups surround the carbon with bromine.', 'Compare the shape of that carbon before and after bromide leaves.', 'A carbon with three groups and no lone pair is flat, so both of its faces are open.'],
      reward: { text: 'The carbocation is flat, so water attacks either face. Close to half of the molecules end up in each form.' },
      slips: [{ payload: { choice: 'over' } }, { payload: { choice: 'same' } }]
    },
    {
      idea: 'stable', title: 'Beside a Ring', kind: 'rank', touch: ['molecule'], stack: true,
      mols: { a: 'C[CH+]C1CCCCC1', b: '[CH2+]CC1CCCCC1', c: 'C[CH+]C1=CC=CC=C1' },
      prompt: 'Tap these carbocations in order, from the lowest energy to the highest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has its charge at the end of the chain, with one carbon beside it.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has two carbons beside the positive one. Another ion has that too, and pi bonds as well.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. In the other two, count the carbons next to the positive one.' }
      ],
      hints: ['Look for pi bonds next to a positive carbon.', 'Compare how many atoms can carry a part of the charge in each ion.', 'Resonance spreads a charge over several atoms, which does more than neighboring carbons alone.'],
      reward: { text: 'Next to the ring with pi bonds, resonance spreads the charge over four carbons. After that, the number of neighbors decides.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'shifts', title: 'A Hydrogen Moves Over', kind: 'arrows', cloud: false,
      lead: [{ text: 'A hydrogen on the carbon next door can move to the positive carbon and take its bond\'s pair along. This is a **rearrangement**, and it happens when the new ion has lower energy.', mols: { m: 'CCC(CC)[CH+]C' }, cloud: false, play: [shift('m.C3', 'm.C3h1', 'm.C6')] }],
      mols: { a: 'CC(C)[CH+]C' },
      prompt: 'One hydrogen moves with its pair, and the ion ends up at lower energy. Draw the arrow.',
      answer: { steps: [shift('a.C2', 'a.C2h1', 'a.C4')] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C5-a\.C5h/.test(a.from)), msg: 'That would leave the charge at the end of the chain, with only one carbon beside it.' },
        { when: p => p.arrows.some(a => /^a\.C[13]-a\.C[13]h/.test(a.from)), msg: 'That hydrogen is not on a carbon next to the positive one, so it is too far away to move over.' },
        { when: p => p.arrows.some(a => !/h\d+/.test(a.from)), msg: 'That arrow does not start at a bond to hydrogen. The hydrogen moves together with the pair of its own bond.' }
      ],
      hints: ['Look at the two carbons next to the positive one.', 'Compare how many carbons each of them is joined to.', 'The carbon that loses the hydrogen takes the charge, so it should have more neighbors than the old one.'],
      reward: { text: 'The hydrogen moved with its pair. The charge is now on a carbon with three carbon neighbors, which has lower energy.' },
      slips: [{ payload: { arrows: [{ from: 'a.C5-a.C5h1', to: 'a.C4' }] } }, { payload: { arrows: [{ from: 'a.C1-a.C1h1', to: 'a.C4' }] } }]
    },
    {
      idea: 'madegood', title: 'Crowded, With an OH', kind: 'arrows',
      mols: { a: 'CCC(C)(C)O', h: 'Br[H]' }, place: { h: { atom: 'h.H1', to: 'a.O1' } },
      prompt: 'This alcohol becomes a bromide in strong acid. Draw all three steps.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'h.H1' }, { from: 'h.Br1-h.H1', to: 'h.Br1' }], go('a.C3', 'a.O1'), [{ from: 'h.Br1:lp', to: 'a.C3' }]] },
      misses: [
        { when: { step: 0, from: 'a.C3-a.O1' }, msg: 'That would send out $\\ce{OH-}$, a poor leaving group. Use the acid first.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'h.H1', msg: 'Hydrogen would now have two bonds, and it can hold only one.' },
        { when: { step: 1, to: 'a.C3' }, msg: 'Three carbon groups block the way to that carbon. Something has to leave before anything can attack.' }
      ],
      hints: ['Look at the group on the crowded carbon, and ask how it could leave.', 'Compare this carbon with one at the end of a chain, where the ion can attack directly.', 'The proton goes on, then water leaves, and only then does the bromide ion come in.'],
      reward: { text: 'The acid made water the leaving group. The carbon was too crowded for an attack, so water left before bromide came in.' },
      slips: [{ payload: { arrows: [{ from: 'a.C3-a.O1', to: 'a.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'h.Br1:lp', to: 'a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'twostep', title: 'Two Chlorines', kind: 'arrows', cloud: false,
      mols: { a: 'ClCCC(C)(Cl)C1=CC=CC=C1', n: '[N-]=[N+]=[N-]' }, place: { n: { atom: 'n.N1', to: 'a.C3', dir: [0.43, -0.5, -0.75], gap: 4.2 } },
      prompt: 'One chlorine leaves by itself, and then the ion takes its place. Draw both steps.',
      answer: { steps: [go('a.C3', 'a.Cl2'), [{ from: 'n.N1:lp', to: 'a.C3' }]] },
      misses: [
        { when: { step: 0, to: 'a.Cl1' }, msg: 'That would leave a positive charge at the end of the chain, with one carbon beside it. Look at the other chlorine.' },
        { when: { step: 0, to: 'a.C3' }, msg: 'Three carbon groups block the way to that carbon. Let the chlorine leave first.' },
        { when: p => p.arrows.some(a => /^n\.N2/.test(a.from) || a.from === 'n.N1-n.N2'), msg: 'Start from a lone pair at the end of the ion that faces the carbon.' }
      ],
      hints: ['Look at what each chlorine\'s carbon is joined to.', 'Compare the two carbocations that could form.', 'The chlorine that leaves first is the one whose carbon can best spread a positive charge.'],
      reward: { text: 'This carbocation has three carbon neighbors, and one of them is a ring that shares its charge. The other chlorine stayed.' },
      slips: [{ payload: { arrows: [{ from: 'a.C1-a.Cl1', to: 'a.Cl1' }] } }, { payload: { arrows: [{ from: 'n.N1:lp', to: 'a.C3' }, { from: 'a.C3-a.Cl2', to: 'a.Cl2' }] } }]
    },
    {
      idea: 'shifts', title: 'No Hydrogen Next Door', kind: 'arrows', cloud: false,
      mols: { a: 'CC(C)(C)C(C)Br' },
      prompt: 'Bromide leaves, and the ion rearranges to one of lower energy. Draw both steps.',
      answer: { steps: [go('a.C5', 'a.Br1'), shift('a.C2', 'a.C1', 'a.C5')] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C6-a\.C6h/.test(a.from)), msg: 'That would leave the charge at the end of the chain, with only one carbon beside it.' },
        { when: p => p.arrows.some(a => /^a\.C[134]-a\.C[134]h/.test(a.from)), msg: 'That hydrogen is not on a carbon next to the positive one, so it is too far away to move over.' }
      ],
      hints: ['Look at the crowded carbon beside the positive one.', 'Compare the groups on that carbon with a hydrogen that could move.', 'With no hydrogen there, a whole carbon group can move with the pair of its bond.'],
      reward: { text: 'The crowded carbon had no hydrogen, so a $\\ce{CH3}$ group moved with its pair. The charge now has three carbon neighbors.' },
      slips: [{ step: 1, payload: { arrows: [{ from: 'a.C6-a.C6h1', to: 'a.C5' }] } }, { step: 1, payload: { arrows: [{ from: 'a.C1-a.C1h1', to: 'a.C5' }] } }]
    },
    {
      idea: 'shifts', title: 'The Ring Grows', kind: 'arrows', cloud: false,
      mols: { a: 'C[CH+]C1CCC1' },
      prompt: 'Angles near 90° give this ring high energy. It grows by one carbon, then a hydrogen moves. Draw both steps.',
      answer: { steps: [shift('a.C3', 'a.C4', 'a.C2'), shift('a.C2', 'a.C2h1', 'a.C3')] },
      misses: [
        { when: { step: 0, from: 'a.C3-a.C3h1' }, msg: 'Moving that hydrogen would leave the ring as it is. The first step has to bring one more carbon into the ring.' },
        { when: p => p.arrows.some(a => /^a\.C4-a\.C4h|^a\.C6-a\.C6h/.test(a.from)), msg: 'That would leave the charge on a carbon with two carbon neighbors, so nothing is gained.' },
        { when: p => p.arrows.some(a => a.from === 'a.C1-a.C2'), msg: 'That carbon is outside the ring, so moving it would not make the ring larger.' },
        { when: p => p.arrows.some(a => a.from === 'a.C4-a.C5' || a.from === 'a.C5-a.C6'), msg: 'That bond is too far from the positive carbon. Only a group on the carbon next door can move over.' }
      ],
      hints: ['Look at the ring carbon next to the positive one, and at the bonds it has.', 'Compare a ring of four atoms with the ring you would get if one of its bonds moved to the outside carbon.', 'A ring bond moves over with its pair, and then a hydrogen moves so that the charge has three carbon neighbors.'],
      reward: { text: 'The bond of the ring moved over, and five atoms now make up the ring. Then a hydrogen moved, and the charge gained a third neighbor.' },
      slips: [{ payload: { arrows: [{ from: 'a.C3-a.C3h1', to: 'a.C2' }] } }, { payload: { arrows: [{ from: 'a.C1-a.C2', to: 'a.C2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.C4-a.C4h1', to: 'a.C3' }] } }]
    }
  ]
};
