/**
 * Section 5, Elimination. 2-bromo-2-methylbutane with ethoxide gives 70% of the alkene with more groups on its double bond, and with
 * tert-butoxide 72% of the one with fewer (Brown, Moritani and Okamoto, J. Am. Chem. Soc. 1956, 78, 2193). A bromide on a ring reacts when
 * bromine and the hydrogen point straight up and down on neighboring carbons (Clayden, Organic Chemistry, ch. 17). 3,3-dimethyl-2-butanol
 * and 2,2-dimethylcyclohexanol lose water with a shift. 1-bromo-1,2-diphenylpropane gives one alkene from each form (Cram, 1952).
 */
const go = (c, lg) => [{ from: `${c}-${lg}`, to: lg }];
const e2 = (b, h, c, d, lg) => [{ from: `${b}:lp`, to: h }, { from: `${c}-${h}`, to: `${c}-${d}` }, { from: `${d}-${lg}`, to: lg }];
const shift = (from, group, to) => [{ from: `${from}-${group}`, to, via: group }];
const RING = { smiles: 'CC(C)(C)[C@@H]1CC[C@H](Br)CC1', folds: [['Br1', 'C8', 'C7', 'C6', 60], ['C2', 'C5', 'C6', 'C7', 180]] };
const MIRROR = { smiles: 'C[C@H](C1=CC=CC=C1)[C@@H](Br)C1=CC=CC=C1', folds: [['C2h1', 'C2', 'C9', 'Br1', 180]] };

export default {
  id: 'elimination',
  stages: [
    {
      idea: 'opposite', title: 'Take the Hydrogen', kind: 'arrows', cloud: false,
      lead: [
        { text: 'A base can take a hydrogen from the carbon next to the leaving group. The pair of that bond makes a double bond, and the group leaves. This is an **elimination**.', mols: { b: '[OH-]', a: 'CCI' }, place: { b: { atom: 'b.O1', to: 'a.C1h1' } }, cloud: false },
        { text: 'When all of this happens in one step, it is called **$\\mathrm{E2}$**. The hydrogen has to lie on the side opposite the leaving group, so that its pair can push the group out.', mols: { b: '[OH-]', a: 'CCI' }, place: { b: { atom: 'b.O1', to: 'a.C1h1' } }, cloud: false, play: [e2('b.O1', 'a.C1h1', 'a.C1', 'a.C2', 'a.I1')] }
      ],
      mols: { b: 'C[O-]', a: 'CC(C)Br' }, place: { b: { atom: 'b.O1', to: 'a.C1h1' } },
      prompt: 'The ion acts as a base, and an alkene forms in one step. Draw the three arrows.',
      answer: { steps: [e2('b.O1', 'a.C1h1', 'a.C1', 'a.C2', 'a.Br1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C2'), msg: 'That would be a substitution. As a base, the ion gives its pair to a hydrogen.' },
        { when: p => p.arrows.some(a => a.to === 'a.C2h1'), msg: 'That hydrogen is on the same carbon as bromine. Take one from the carbon next door.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'More pairs have to move. Check the bonds on the hydrogen, and then on the two carbons.' }
      ],
      hints: ['Look for a hydrogen on a carbon next to the one with bromine.', 'After each arrow, compare the bonds on hydrogen with one and the bonds on carbon with four.', 'One pair takes the hydrogen, the next makes the double bond, and the last leaves with bromine.'],
      reward: { text: 'Three pairs moved in one step. The base took the hydrogen, a double bond formed, and bromide left.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2' }, { from: 'a.C2-a.Br1', to: 'a.Br1' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C1h1' }] } }]
    },
    {
      idea: 'opposite', title: 'Which Carbons Count?', kind: 'pick', touch: ['atom'], cloud: false,
      mols: { a: 'CCCC(C)(Br)C(C)(C)C' },
      prompt: 'A base takes a hydrogen, and bromine leaves in the same step. Tap every carbon that could lose the hydrogen.',
      answer: { sites: ['a.C3', 'a.C5'] },
      misses: [
        { when: { site: 'a.C6' }, msg: 'That carbon is next to the one with bromine, but look at what it is joined to. It has nothing to lose.' },
        { when: { site: 'a.C4' }, msg: 'That is the carbon with bromine. The hydrogen comes from a carbon next to it.' },
        { when: p => p.sites.some(s => /^a\.C([12789])$/.test(s)), msg: 'One carbon you marked is not next to the carbon with bromine. The double bond forms between neighbors.' },
        { when: p => p.sites.some(s => !/^a\.C\d+$/.test(s)), msg: 'Tap the carbons that hold the hydrogens, not the other atoms.' },
        { when: p => p.sites.length < 2, msg: 'That carbon is right, but it is not the only one.' }
      ],
      hints: ['Look for the carbons joined to the one with bromine.', 'Compare how many hydrogens each of those carbons holds.', 'A carbon counts if it is next to the leaving group and has a hydrogen to give up.'],
      reward: { text: 'Both are next to the carbon with bromine and hold a hydrogen. The third neighbor is joined only to carbons.' },
      slips: [{ payload: { sites: ['a.C3', 'a.C5', 'a.C6'] } }, { payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C2', 'a.C3'] } }]
    },
    {
      idea: 'whichalkene', title: 'Two Kinds of Hydrogen', kind: 'arrows', cloud: false,
      lead: [
        { text: 'An alkene has lower energy when more carbon groups sit on its double bond. A small base can reach any hydrogen, so mostly this alkene forms.', mols: { a: 'CC(C)=C(C)C', b: 'CCCCC=C' }, stack: true, cloud: false },
        { text: 'A bulky base cannot reach into the middle of a molecule. It takes a hydrogen from the outside, even though that alkene has higher energy.', mols: { b: 'CC(C)(C)[O-]' }, cloud: false }
      ],
      mols: { b: 'CC[O-]', a: 'CCC(C)(C)Br' }, place: { b: { atom: 'b.O1', to: 'a.C2h1' } },
      prompt: 'This base is small. Draw the arrows that give the main alkene.',
      answer: { steps: [e2('b.O1', 'a.C2h1', 'a.C2', 'a.C3', 'a.Br1')] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C[45]h/.test(a.to)), msg: 'That hydrogen gives a double bond with two carbon groups on it. Another choice gives one with three.' },
        { when: p => p.arrows.some(a => /^a\.C1h/.test(a.to)), msg: 'That hydrogen is not on a carbon next to the one with bromine.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'More pairs have to move. Check the bonds on the hydrogen, and then on the two carbons.' }
      ],
      hints: ['Look for the two kinds of hydrogen next to the carbon with bromine.', 'Compare how many carbon groups would sit on each possible double bond.', 'A small base gives mostly the alkene of lowest energy.'],
      reward: { text: 'Three carbon groups sit on this double bond. The base gives about 70% of this alkene and 30% of the other.' },
      slips: [{ payload: { arrows: e2('b.O1', 'a.C4h1', 'a.C4', 'a.C3', 'a.Br1') } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2h1' }] } }]
    },
    {
      idea: 'opposite', title: 'A Ring Held in Shape', kind: 'pick', touch: ['atom'], cloud: false,
      mols: { a: RING },
      prompt: 'Its large group keeps this ring from flipping over. Which two hydrogens could a base take as bromine leaves in the same step?',
      answer: { sites: ['a.C7h1', 'a.C9h1'], exact: true },
      misses: [
        { when: p => p.sites.some(s => /^a\.C[79]h2$/.test(s)), msg: 'One you marked is on the right carbon, but it points out to the side. Compare its direction with that of the bond to bromine.' },
        { when: p => p.sites.some(s => !/h\d+$/.test(s)), msg: 'Tap hydrogens only.' },
        { when: p => p.sites.some(s => !/^a\.C[79]h/.test(s)), msg: 'One you marked is not on a carbon next to the one with bromine.' },
        { when: p => p.sites.length < 2, msg: 'That one is right. There is another on the other side of the ring.' }
      ],
      hints: ['Turn the ring until the bond to bromine points straight up or down.', 'Compare the two hydrogens on each carbon next to the one with bromine.', 'The hydrogen has to point the opposite way from bromine.'],
      reward: { text: 'Bromine points one way along the ring\'s axis, and these two hydrogens point the other way. The hydrogens at the side cannot help it leave.' },
      slips: [{ payload: { sites: ['a.C7h2', 'a.C9h2'] } }, { payload: { sites: ['a.C7h1'] } }, { payload: { sites: ['a.C6h1', 'a.C10h1'] } }]
    },
    {
      idea: 'whichalkene', title: 'A Bulky Base', kind: 'arrows', cloud: false,
      mols: { b: 'CC(C)(C)[O-]', a: 'CCCC(C)(C)Br' }, place: { b: { atom: 'b.O1', to: 'a.C5h1' } },
      prompt: 'Draw the arrows that give the main alkene with this base.',
      answer: { steps: [e2('b.O1', 'a.C5h1', 'a.C5', 'a.C4', 'a.Br1')] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C3h/.test(a.to)), msg: 'That alkene has the lower energy, but its hydrogen lies between two crowded parts. Look at the size of this base.' },
        { when: p => p.arrows.some(a => a.to === 'a.C4'), msg: 'That carbon is far too crowded for this ion. It can act only as a base here.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'More pairs have to move. Check the bonds on the hydrogen, and then on the two carbons.' }
      ],
      hints: ['Look at the groups around the oxygen of the base.', 'Compare how open the way is to each kind of hydrogen.', 'A wide base takes the hydrogen that is easiest to reach.'],
      reward: { text: 'The bulky base took a hydrogen from the outside. Most of the product is the alkene with fewer groups on its double bond.' },
      slips: [{ payload: { arrows: e2('b.O1', 'a.C3h1', 'a.C3', 'a.C4', 'a.Br1') } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C5h1' }] } }]
    },
    {
      idea: 'e1', title: 'Water Leaves First', kind: 'arrows',
      lead: [{ text: 'A crowded molecule can also lose its leaving group first. If a weak base then takes a proton from a carbon next to the positive one, an alkene forms. This path is called **$\\mathrm{E1}$**.', mols: { w: 'O', a: 'CC[C+](C)C' }, place: { w: { atom: 'w.O1', to: 'a.C2h1' } }, play: [[{ from: 'w.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2-a.C3' }]] }],
      mols: { a: 'CC(C)(C)O', h: '[OH3+]' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' } },
      prompt: 'In warm acid this alcohol loses water and becomes an alkene. Draw all three steps.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }], go('a.C2', 'a.O1'), [{ from: 'h.O1:lp', to: 'a.C1h1' }, { from: 'a.C1-a.C1h1', to: 'a.C1-a.C2' }]] },
      misses: [
        { when: { step: 0, from: 'a.C2-a.O1' }, msg: 'That would send out $\\ce{OH-}$, a poor leaving group. Use the acid first.' },
        { when: { step: 2, to: 'a.C2' }, msg: 'That gives the alcohol back. For an alkene, the water has to act as a base.' },
        { when: p => p.arrows.length === 1 && /h\d+$/.test(p.arrows[0].to), msg: 'Hydrogen would now have two bonds, and it can hold only one.' }
      ],
      hints: ['Look at how the $\\ce{OH}$ group can become a good leaving group.', 'Compare the positive carbon with the carbons beside it.', 'The proton goes on, water leaves, and then a proton comes off a carbon next to the positive one.'],
      reward: { text: 'Water left first, and then a proton came off the carbon next door. Its pair filled the empty place and made a double bond.' },
      slips: [{ payload: { arrows: [{ from: 'a.C2-a.O1', to: 'a.O1' }] } }, { step: 2, payload: { arrows: [{ from: 'h.O1:lp', to: 'a.C2' }] } }, { step: 2, payload: { arrows: [{ from: 'h.O1:lp', to: 'a.C1h1' }] } }]
    },
    {
      idea: 'whichalkene', title: 'Three From One', kind: 'rank', touch: ['molecule'], stack: true, cloud: false, view: 'drawing',
      mols: { a: 'CC=C(C)C(C)C', b: 'CCC(C)=C(C)C', c: 'CCC(=C)C(C)C' },
      prompt: 'One bromide can lose a hydrogen in three ways. Tap the alkenes from the lowest energy to the highest.',
      answer: { sites: ['b.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has two carbon groups on its double bond. The others have more.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has three carbon groups on its double bond. Another one has four.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, count the carbon groups on the double bond.' }
      ],
      hints: ['Look for the double bond in each drawing.', 'Compare how many carbon groups are joined to its two carbons.', 'The more carbon groups a double bond holds, the lower its energy.'],
      reward: { text: 'Four, three and two carbon groups sit on the double bonds. A small base would give mostly the first of these.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.C1'] } }]
    },
    {
      idea: 'e1', title: 'Inside or Outside the Ring', kind: 'arrows',
      mols: { a: 'CC1(O)CCCCC1', h: '[OH3+]' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' } },
      prompt: 'Warm acid turns this alcohol into its lowest-energy alkene. Draw all three steps.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }], go('a.C2', 'a.O1'), [{ from: 'h.O1:lp', to: 'a.C3h1' }, { from: 'a.C3-a.C3h1', to: 'a.C2-a.C3' }]] },
      misses: [
        { when: { step: 0, from: 'a.C2-a.O1' }, msg: 'That would send out $\\ce{OH-}$, a poor leaving group. Use the acid first.' },
        { when: p => p.arrows.some(a => /^a\.C1h/.test(a.to)), msg: 'That gives a double bond outside the ring with two carbon groups on it. Count the groups for the other choice.' },
        { when: p => p.arrows.some(a => /^a\.C[456]h/.test(a.to)), msg: 'That hydrogen is not on a carbon next to the positive one.' },
        { when: { step: 2, to: 'a.C2' }, msg: 'That gives the alcohol back. For an alkene, the water has to act as a base.' }
      ],
      hints: ['Look at the three carbons next to the positive one.', 'Compare the double bonds that could form, and count the carbon groups on each.', 'After water has left, the proton that goes is the one that puts most carbon groups on the double bond.'],
      reward: { text: 'The proton came off the ring, so three carbon groups sit on the double bond. From the $\\ce{CH3}$ group, only two would.' },
      slips: [{ payload: { arrows: [{ from: 'a.C2-a.O1', to: 'a.O1' }] } }, { step: 2, payload: { arrows: [{ from: 'h.O1:lp', to: 'a.C1h1' }, { from: 'a.C1-a.C1h1', to: 'a.C1-a.C2' }] } }, { step: 2, payload: { arrows: [{ from: 'h.O1:lp', to: 'a.C4h1' }] } }]
    },
    {
      idea: 'shifts', title: 'Rearrange, Then Lose', kind: 'arrows', cloud: false,
      mols: { a: 'CC1(C)CCCC[CH+]1', w: 'O' }, place: { w: { atom: 'w.O1', to: 'a.C8', gap: 4.2 } },
      prompt: 'This ion rearranges first, and then water takes a proton to give the lowest-energy alkene. Draw both steps.',
      answer: { steps: [shift('a.C2', 'a.C1', 'a.C8'), [{ from: 'w.O1:lp', to: 'a.C8h1' }, { from: 'a.C8-a.C8h1', to: 'a.C2-a.C8' }]] },
      misses: [
        { when: { step: 0, from: 'a.C7-a.C7h1' }, msg: 'That would leave the charge on a carbon with two carbon neighbors, so nothing is gained.' },
        { when: { step: 0, to: 'a.C7h1' }, msg: 'That gives an alkene without a rearrangement. First move the charge to a carbon with more neighbors.' },
        { when: p => p.arrows.some(a => /^a\.C(3|4)h|^a\.C1h/.test(a.to)), msg: 'That hydrogen would give a double bond with fewer carbon groups on it.' }
      ],
      hints: ['Look at the carbon next to the positive one that has no hydrogen.', 'Compare the number of carbon neighbors before and after a group moves.', 'After the shift, take the hydrogen that puts four carbon groups on the double bond.'],
      reward: { text: 'A $\\ce{CH3}$ group moved, and then a proton came off. Four carbon groups now sit on the double bond.' },
      slips: [{ payload: { arrows: [{ from: 'a.C7-a.C7h1', to: 'a.C8' }] } }, { step: 1, payload: { arrows: [{ from: 'w.O1:lp', to: 'a.C3h1' }, { from: 'a.C3-a.C3h1', to: 'a.C2-a.C3' }] } }]
    },
    {
      idea: 'opposite', title: 'One Form, One Alkene', kind: 'choice', cloud: false,
      mols: { a: MIRROR },
      prompt: 'A strong base removes the hydrogen opposite bromine, in one step. Which drawing shows the alkene that forms?',
      options: [{ id: 'z', mols: { m: 'C/C(C1=CC=CC=C1)=C\\C1=CC=CC=C1' } }, { id: 'e', mols: { m: 'C/C(C1=CC=CC=C1)=C/C1=CC=CC=C1' } }, { id: 'mix', mols: { m: 'C/C(C1=CC=CC=C1)=C\\C1=CC=CC=C1', o: 'C/C(C1=CC=CC=C1)=C/C1=CC=CC=C1' } }],
      answer: { choice: 'e' },
      misses: [
        { when: { choice: 'z' }, msg: 'There the two rings are on opposite sides of the double bond. Look along the bond between the two middle carbons and see where the rings are.' },
        { when: { choice: 'mix' }, msg: 'The hydrogen and bromine must be opposite each other. Only one way of standing does that, so only one alkene can form.' }
      ],
      hints: ['Turn the molecule until you look straight along the bond that becomes double.', 'Compare which side of that bond each ring is on.', 'The groups that lie on one side now stay on that side when the four bonds become flat.'],
      reward: { text: 'With hydrogen and bromine opposite, both rings lie on one side, and they stay there. If one of the two carbons were its mirror form, the other alkene would form.' },
      slips: [{ payload: { choice: 'z' } }, { payload: { choice: 'mix' } }]
    }
  ]
};
