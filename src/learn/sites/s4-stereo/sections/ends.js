/** Section 4, Which End Reacts: the proton, bromine's bridge and boron on double bonds with two different ends. */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));
const draws = (from, to) => p => p.arrows.some(a => a.from === from && a.to === to);

export default {
  id: 'ends',
  stages: [
    {
      idea: 'proton', title: 'Two Ends to Choose From', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      lead: [
        { text: 'The pi pair of a double bond is easy to reach and can take a proton. One carbon gets the proton, and the other is left as a carbocation. Bromide then gives that one a pair.', mols: { ene: 'C=C', acid: 'Br[H]' }, place: { acid: { atom: 'acid.H1', to: 'ene.C1-ene.C2' } }, play: [[{ from: 'ene.C1-ene.C2', to: 'acid.H1', via: 'ene.C1' }, { from: 'acid.H1-acid.Br1', to: 'acid.Br1' }], [{ from: 'acid.Br1:lp', to: 'ene.C2' }]] },
        { text: 'If the two ends differ, two carbocations are possible, and the one at lower energy forms much faster. How strongly a reaction favors one end over the other is its **regioselectivity**.', mols: { a: 'CC=C' }, view: D }
      ],
      mols: { a: 'CCC=C' },
      after: { mols: { ene: 'CCC=C', acid: 'Br[H]' }, place: { acid: { atom: 'acid.H1', to: 'ene.C3-ene.C4' } }, play: [[{ from: 'ene.C3-ene.C4', to: 'acid.H1', via: 'ene.C4' }, { from: 'acid.H1-acid.Br1', to: 'acid.Br1' }], [{ from: 'acid.Br1:lp', to: 'ene.C3' }]] },
      prompt: 'Hydrogen bromide adds to this molecule. Which carbon takes the proton?',
      answer: { sites: ['a.C4'] },
      misses: [
        { when: has(['a.C3']), msg: 'Then the charge would be on the end carbon, which has only one carbon beside it. Compare that with the other carbocation.' },
        { when: has(['a.C1', 'a.C2']), msg: 'That carbon has four single bonds, so it has no pi pair to give.' },
        { when: p => /h\d+$/.test(p.sites[0]), msg: 'That is a hydrogen. Mark the carbon that gains one.' }
      ],
      hints: ['Look at the two carbons of the double bond.', 'Compare the two carbocations: how many carbons does each charged carbon have beside it?', 'The proton joins one end, and the charge is left on the other.'],
      reward: { text: 'The proton joined the end carbon. That left the charge on a carbon with two carbon neighbors, where the energy is lower, and bromide joined there.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C2'] } }]
    },
    {
      idea: 'proton', title: 'Water Joins an Alkene', kind: 'arrows',
      lead: [{ text: 'The result has a name. By **Markovnikov\'s rule**, hydrogen joins the end of the double bond that already holds more hydrogens. The reason is the carbocation: the charge stays where more carbon groups are.', mols: { a: 'CCC(C)Br' }, view: D }],
      mols: { ene: 'CC(C)=C', acid: '[OH3+]', w: 'O' }, place: { acid: { atom: 'acid.O1h1', to: 'ene.C2-ene.C4' }, w: { atom: 'w.O1', to: 'ene.C2-ene.C4', side: -1, gap: 3.4 } },
      prompt: 'Draw the arrows, one step at a time, that turn this alkene into an alcohol in acid.',
      answer: { steps: [
        [{ from: 'ene.C2-ene.C4', to: 'acid.O1h1', via: 'ene.C4' }, { from: 'acid.O1-acid.O1h1', to: 'acid.O1' }],
        [{ from: 'w.O1:lp', to: 'ene.C2' }],
        [{ from: 'acid.O1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'w.O1' }]
      ], also: [[
        [{ from: 'ene.C2-ene.C4', to: 'acid.O1h1', via: 'ene.C4' }, { from: 'acid.O1-acid.O1h1', to: 'acid.O1' }],
        [{ from: 'acid.O1:lp', to: 'ene.C2' }],
        [{ from: 'w.O1:lp', to: 'acid.O1h2' }, { from: 'acid.O1-acid.O1h2', to: 'acid.O1' }]
      ]] },
      misses: [
        { when: { step: 0, from: 'w.O1:lp' }, msg: 'Water is a weak nucleophile, and this double bond is not short of electrons. Something has to happen to the alkene first.' }
      ],
      hints: ['Look for the pair that can take a proton, and for the ion that gives one.', 'After each step, look for the new charge.', 'A water that has joined carbon holds three bonds, and it can lose a proton.'],
      reward: { text: 'The proton joined the $\\ce{CH2}$ end, water gave a pair to the carbocation, and another water took the extra proton away. The acid is given back.' },
      slips: [
        { payload: { arrows: [{ from: 'ene.C2-ene.C4', to: 'acid.O1h1' }] } }, { payload: { arrows: [{ from: 'w.O1:lp', to: 'ene.C2' }] } },
        { step: 2, payload: { arrows: [{ from: 'acid.O1:lp', to: 'w.O1h1' }] } }
      ]
    },
    {
      idea: 'proton', title: 'Beside a Ring', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'C/C=C/C1=CC=CC=C1' }, after: { mols: { a: 'CCC(Br)C1=CC=CC=C1' }, view: D },
      prompt: 'Hydrogen bromide adds to the double bond outside the ring. Which carbon holds the bromine in the end?',
      answer: { sites: ['a.C3'] },
      misses: [
        { when: has(['a.C2']), msg: 'A charge there would have two carbons beside it and nothing else. Look at what the other end of the double bond is joined to.' },
        { when: has(['a.C1']), msg: 'That carbon is not in the double bond.' },
        { when: has(['a.C4', 'a.C5', 'a.C6', 'a.C7', 'a.C8', 'a.C9']), msg: 'That carbon is in the ring. The question is about the double bond outside it.' }
      ],
      hints: ['Look at both carbocations that a proton could leave.', 'Each charged carbon has two carbons beside it, so compare what those neighbors are.', 'A charge next to a pi bond can spread by resonance.'],
      reward: { text: 'Both ends hold one hydrogen, so counting hydrogens settles nothing. The charge forms beside the ring, where resonance spreads it, and bromide joins there.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'bromine', title: 'Build the Bridge', kind: 'arrows',
      lead: [
        { text: 'A bromine molecule has no charge. As it nears a double bond, the pi pair pushes the shared pair of $\\ce{Br2}$ toward the far atom, and the near atom becomes short of electrons.', mols: { ene: 'C=C', x: 'BrBr' }, place: { x: { atom: 'x.Br1', to: 'ene.C1-ene.C2' } } },
        { text: 'The near bromine also has lone pairs. It takes the pi pair from the alkene and gives one of its own pairs to the other carbon in the same step. It ends up bonded to both carbons, as a bridge with a positive charge.', mols: { ene: 'C=C', x: 'BrBr' }, place: { x: { atom: 'x.Br1', to: 'ene.C1-ene.C2' } }, play: [[{ from: 'ene.C1-ene.C2', to: 'x.Br1', via: 'ene.C1' }, { from: 'x.Br1:lp', to: 'ene.C2' }, { from: 'x.Br1-x.Br2', to: 'x.Br2' }]] }
      ],
      mols: { ene: 'C1=CCCC1', x: 'BrBr' }, place: { x: { atom: 'x.Br1', to: 'ene.C1-ene.C2' } },
      prompt: 'Draw the arrows that join one bromine to both carbons of the double bond in this ring.',
      answer: { steps: [[{ from: 'ene.C1-ene.C2', to: 'x.Br1', via: 'ene.C1' }, { from: 'x.Br1:lp', to: 'ene.C2' }, { from: 'x.Br1-x.Br2', to: 'x.Br2' }]] },
      misses: [
        { when: p => p.arrows.length === 2 && draws('x.Br1-x.Br2', 'x.Br2')(p) && !p.arrows.some(a => a.from === 'x.Br1:lp'), msg: 'That leaves one carbon of the ring with a positive charge. A lone pair right beside it can close the bridge in the same step.' }
      ],
      hints: ['Three pairs move in this step: one of the ring and two of the bromine.', 'Compare the electrons that each carbon has before and after your arrows.', 'Each new bond to bromine needs a pair of its own.'],
      reward: { text: 'The pi pair made one bond, a lone pair of bromine made the other, and bromide left. The bridge lies on one side of the ring.' },
      slips: [
        { payload: { arrows: [{ from: 'ene.C1-ene.C2', to: 'x.Br1' }, { from: 'x.Br1-x.Br2', to: 'x.Br2' }] } }, { payload: { arrows: [{ from: 'ene.C1-ene.C2', to: 'x.Br1' }] } },
        { payload: { arrows: [{ from: 'x.Br1:lp', to: 'ene.C1' }] } }
      ]
    },
    {
      idea: 'bromine', title: 'Water Opens the Bridge', kind: 'arrows',
      lead: [{ text: 'In a bridge with unlike ends, the more branched carbon holds more of the positive charge, and its bond to bromine is longer and weaker. A nucleophile joins that carbon from the side opposite bromine.', mols: { a: 'C[C@@H]1C[Br+]1' } }],
      mols: { sub: 'CC1(C)C[Br+]1', w: 'O', w2: 'O' }, place: { w: { atom: 'w.O1', to: 'sub.C2-sub.C4', away: 'sub.Br1', gap: 3.4 }, w2: { atom: 'w2.O1', to: 'w.O1h1', gap: 2.4 } },
      prompt: 'Water opens this bridge, and then a second water takes a proton. Draw the arrows for each step.',
      answer: { steps: [
        [{ from: 'w.O1:lp', to: 'sub.C2' }, { from: 'sub.C2-sub.Br1', to: 'sub.Br1' }],
        [{ from: 'w2.O1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'w.O1' }]
      ], also: [[
        [{ from: 'w2.O1:lp', to: 'sub.C2' }, { from: 'sub.C2-sub.Br1', to: 'sub.Br1' }],
        [{ from: 'w.O1:lp', to: 'w2.O1h1' }, { from: 'w2.O1-w2.O1h1', to: 'w2.O1' }]
      ]] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'sub.C4'), msg: 'That end is less crowded, but compare how the positive charge is shared between the two carbons of the bridge.' },
        { when: p => p.arrows.some(a => a.to === 'sub.Br1' && /^w/.test(a.from)), msg: 'Bromine carries the charge in the drawing, but it already has all the pairs it can hold. The carbons beside it are short of electrons.' }
      ],
      hints: ['Look at the two carbons that hold the bridge.', 'Compare how many carbon groups each of them holds.', 'As one pair joins the carbon, the bond from that same carbon to bromine has to break.'],
      reward: { text: 'Water joined the more branched carbon from the side away from bromine, and lost a proton. The product holds $\\ce{OH}$ there and bromine at the other end.' },
      slips: [
        { payload: { arrows: [{ from: 'w.O1:lp', to: 'sub.C4' }, { from: 'sub.C4-sub.Br1', to: 'sub.Br1' }] } }, { payload: { arrows: [{ from: 'w.O1:lp', to: 'sub.Br1' }] } },
        { step: 1, payload: { arrows: [{ from: 'w2.O1:lp', to: 'w.O1h1' }] } }
      ]
    },
    {
      idea: 'boron', title: 'Boron and Hydrogen Together', kind: 'arrows',
      lead: [
        { text: 'Boron in $\\ce{BH3}$ has three bonds and no lone pair, so its shell has room for one more pair. It is an electrophile that needs no charge.', mols: { b: 'B' } },
        { text: 'Boron takes the pi pair, and in the same step one of its hydrogens moves with its pair to the other carbon. Boron joins the end with more room. This is **hydroboration**.', mols: { ene: 'CC=C', b: 'B' }, place: { b: { atom: 'b.B1', to: 'ene.C2-ene.C3' } }, play: [[{ from: 'ene.C2-ene.C3', to: 'b.B1', via: 'ene.C3' }, { from: 'b.B1-b.B1h1', to: 'ene.C2', via: 'b.B1h1' }]] }
      ],
      mols: { ene: 'CCCC=C', b: 'B' }, place: { b: { atom: 'b.B1', to: 'ene.C4-ene.C5' } },
      prompt: 'Draw the arrows that add boron to one carbon of the double bond and hydrogen to the other.',
      answer: { steps: [[{ from: 'ene.C4-ene.C5', to: 'b.B1', via: 'ene.C5' }, { from: 'b.B1-b.B1h1', to: 'ene.C4', via: 'b.B1h1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'ene.C5'), msg: 'That gives the end carbon the hydrogen, so boron would have to join the carbon that already holds the chain. Look at which end has more room.' }
      ],
      hints: ['Two pairs move: one leaves the double bond and one leaves a bond of boron.', 'Compare the two carbons by how much room there is around each.', 'Your second arrow says which carbon gets the hydrogen, and boron takes the other.'],
      reward: { text: 'Boron joined the end carbon and hydrogen joined the next one, both in one step. Nothing was left with a full charge on the way.' },
      slips: [
        { payload: { arrows: [{ from: 'ene.C4-ene.C5', to: 'b.B1' }, { from: 'b.B1-b.B1h1', to: 'ene.C5' }] } }, { payload: { arrows: [{ from: 'ene.C4-ene.C5', to: 'b.B1' }] } }
      ]
    },
    {
      idea: 'boron', title: 'Boron Gives Way to Oxygen', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      lead: [{ text: 'After the hydroboration, hydrogen peroxide and base are added. They put an $\\ce{OH}$ group exactly where boron was.', mols: { a: 'CCCB', b: 'CCCO' }, view: D, stack: true }],
      mols: { a: 'CC=C(C)C' }, after: { mols: { a: 'CC(O)C(C)C' }, view: D },
      prompt: 'This molecule goes through hydroboration, then peroxide and base. Which carbon holds the $\\ce{OH}$ group?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: has(['a.C3']), msg: 'That is where acid and water would put it. Boron is larger than a proton, and this carbon already holds two other groups.' },
        { when: has(['a.C1', 'a.C4', 'a.C5']), msg: 'That carbon is not in the double bond. Boron and hydrogen join the two carbons that are.' }
      ],
      hints: ['Look at the two carbons of the double bond.', 'Compare how many carbon groups each one holds.', 'The $\\ce{OH}$ ends up where boron was, and boron joined the end with more room.'],
      reward: { text: 'Boron joined the carbon with one carbon group, and $\\ce{OH}$ took its place. Water in acid would have put the $\\ce{OH}$ on the other carbon.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'ez', title: 'One Alkene From One Form', kind: 'choice', cloud: false,
      mols: { a: { smiles: 'C[C@H](C1=CC=CC=C1)[C@@H](C)Br', folds: [['C2h1', 'C2', 'C9', 'Br1', 60]] } },
      prompt: 'A strong base takes the hydrogen next to the ring as bromide leaves. Which alkene forms from this one mirror form?',
      options: [{ id: 'e', mols: { a: 'C/C=C(\\C)C1=CC=CC=C1' } }, { id: 'z', mols: { a: 'C/C=C(/C)C1=CC=CC=C1' } }, { id: 'end', mols: { a: 'C=CC(C)C1=CC=CC=C1' } }],
      answer: { choice: 'e' },
      misses: [
        { when: { choice: 'z' }, msg: 'Turn the bond until hydrogen and bromine point opposite ways. The two $\\ce{CH3}$ groups of the chain then stand on one side, and that drawing has them on opposite sides.' },
        { when: { choice: 'end' }, msg: 'There the hydrogen came off the end carbon. The question says which hydrogen the base takes.' }
      ],
      hints: ['Turn the molecule in your mind until the hydrogen next to the ring and the bromine point opposite ways.', 'Compare which side of the new double bond each of the other four groups lies on.', 'Groups that stand on one side when those two leave stay on that side.'],
      reward: { text: 'With hydrogen and bromine pointing opposite ways, the two $\\ce{CH3}$ groups stand on one side. The new double bond keeps them there. The ring and the $\\ce{CH3}$ across from it rank highest, so this is E.' },
      slips: [{ payload: { choice: 'z' } }, { payload: { choice: 'end' } }]
    },
    {
      idea: 'bromine', title: 'Bromine in an Alcohol', kind: 'choice', view: D, cloud: false,
      mols: { a: 'CC1=CCCC1' }, after: { mols: { a: 'COC1(C)CCCC1Br' }, view: D },
      prompt: 'Bromine makes a bridge on this double bond, and $\\ce{CH3OH}$ opens it and then loses a proton. Which product forms?',
      options: [{ id: 'sec', mols: { a: 'CC1(Br)CCCC1OC' } }, { id: 'tert', mols: { a: 'COC1(C)CCCC1Br' } }, { id: 'both', mols: { a: 'COC1(C)CCCC1OC' } }, { id: 'side', mols: { a: 'CC1=CCCC1OC' } }],
      answer: { choice: 'tert' },
      misses: [
        { when: { choice: 'sec' }, msg: 'There the alcohol joined the end with fewer carbon groups. Compare how the two ends of the bridge share the positive charge.' },
        { when: { choice: 'both' }, msg: 'Only one bond of the bridge breaks when it is opened, so bromine stays on the other carbon.' },
        { when: { choice: 'side' }, msg: 'That molecule still has its double bond. The pi pair was used to make the bridge.' }
      ],
      hints: ['Draw the bridge in your mind: bromine is joined to both carbons that had the double bond.', 'Compare the carbon groups at its two ends.', 'The oxygen joins the end that holds more of the positive charge, and bromine keeps the other.'],
      reward: { text: 'The bridge opened at the carbon with more carbon groups. Oxygen joined there, and bromine stayed on the next carbon.' },
      slips: [{ payload: { choice: 'sec' } }, { payload: { choice: 'both' } }]
    },
    {
      idea: 'proton', title: 'Oxygen on the Double Bond', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'C/C=C/OC' },
      after: { mols: { a: 'C/C=C/OC', acid: '[OH3+]' }, place: { acid: { atom: 'acid.O1h1', to: 'a.C2-a.C3' } }, play: [[{ from: 'a.C2-a.C3', to: 'acid.O1h1', via: 'a.C2' }, { from: 'acid.O1-acid.O1h1', to: 'acid.O1' }], [{ from: 'a.O1:lp', to: 'a.C3-a.O1' }]] },
      prompt: 'Acid adds a proton to the double bond of this molecule. Which carbon takes it?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: has(['a.C3']), msg: 'Then the charge would be on the other carbon, two bonds away from oxygen, where no lone pair can reach it.' },
        { when: has(['a.O1']), msg: 'That is the oxygen. The question is which carbon of the double bond takes the proton.' },
        { when: has(['a.C1', 'a.C4']), msg: 'That carbon has four single bonds, so it has no pi pair to give.' }
      ],
      hints: ['Look at the two carbocations that a proton could leave.', 'Oxygen pulls electrons through its bond, but compare that with what its lone pairs can do for a charge beside it.', 'A charge is lowest in energy where a neighbor can give it a pair.'],
      reward: { text: 'The charge forms on the carbon beside oxygen. A lone pair of oxygen becomes a second bond, and then every carbon and the oxygen have full shells.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.O1'] } }]
    }
  ]
};
