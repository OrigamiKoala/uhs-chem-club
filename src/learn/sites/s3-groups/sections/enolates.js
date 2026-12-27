/**
 * Section 5, Enolates. pKa: hydrogen on a plain chain about 50, beside one ketone 19 to 20, on an alcohol 16, between two ketones 9 (Clayden,
 * Organic Chemistry, ch. 8, 20 and 25). The product of two acetone molecules loses water in warm base (ch. 26). Benzaldehyde with
 * 3,3-dimethyl-2-butanone gives one product (Org. Synth. 1932, 12, 2, for the like reaction with acetophenone; Clayden, ch. 26).
 */
const D = 'drawing';
const proton = (b, h, x) => [{ from: `${b}:lp`, to: h }, { from: `${x}-${h}`, to: x }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
/** A base takes a hydrogen beside a carbonyl: h from ca, next to the carbonyl c=o. */
const enol = (b, h, ca, c, o) => [{ from: `${b}:lp`, to: h }, { from: `${ca}-${h}`, to: `${ca}-${c}` }, { from: `${c}-${o}`, to: o }];
/** An enolate (o-c=ca) attacks a carbonyl (t=to) with its carbon. */
const attack = (o, c, ca, t, to) => [{ from: `${o}:lp`, to: `${c}-${o}` }, { from: `${c}-${ca}`, to: t, via: ca }, { from: `${t}-${to}`, to }];
const lonely = re => p => p.arrows.length === 1 && re.test(p.arrows[0].to);
const TWOH = 'Hydrogen would now have two bonds, and it can hold only one.';
const BYO = 'The oxygen of the enolate has pairs too, but it holds them tightly. The new bond here is from carbon to carbon.';
const MORE = 'That is only part of the step. After the arrows you drew, count the bonds on each carbon.';

export default {
  id: 'enolates',
  stages: [
    {
      idea: 'alpha', title: 'Four Kinds of Hydrogen', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      lead: [
        { text: 'A hydrogen on a plain chain has a $\\mathrm{p}K_a$ near 50. When it is taken, the pair is left on one carbon, with nothing to share the charge.', mols: { m: 'CC[CH2-]' } },
        { text: 'If the charged carbon stands beside a carbonyl, resonance shares the charge with oxygen. This ion is an **enolate**. Its energy is far lower, and its $\\mathrm{p}K_a$ is near 20.', mols: { m: '[CH2-]C=O' }, view: D, play: [[{ from: 'm.C1:lp', to: 'm.C1-m.C2' }, { from: 'm.C2-m.O1', to: 'm.O1' }]] }
      ],
      mols: { a: 'CC1CCC(=O)CC1' },
      prompt: 'A base takes one proton from this ketone and leaves an enolate. Tap a hydrogen it can take.',
      answer: { sites: ['a.C4h1'] },
      misses: [
        { when: p => /^a\.C[37]h/.test(p.sites[0]), msg: 'That hydrogen is two carbons away from the carbonyl. The charge left there could not reach oxygen.' },
        { when: p => /^a\.C[12]h/.test(p.sites[0]), msg: 'That hydrogen is far from the carbonyl, so the charge would stay on one carbon.' },
        { when: { site: 'a.C5' }, msg: 'That is the carbonyl carbon, and it holds no hydrogen.' },
        { when: p => !/h\d+$/.test(p.sites[0]), msg: 'The question asks for a hydrogen. Tap one that sits on the carbon you mean.' }
      ],
      hints: ['Look at the carbonyl, and at the carbons around it.', 'Compare where the pair would be left after each hydrogen is taken.', 'The charge can be shared only if the carbon that holds it is joined to the carbonyl carbon.'],
      reward: { text: 'This hydrogen sits on the carbon beside the carbonyl, so the ion left behind shares its charge with oxygen. The carbon on the other side would do as well.' },
      slips: [{ payload: { sites: ['a.C3h1'] } }, { payload: { sites: ['a.C1h1'] } }, { payload: { sites: ['a.C5'] } }]
    },
    {
      idea: 'alpha', title: 'Charge on Oxygen', kind: 'arrows',
      mols: { a: 'O=C1CCCC1', b: '[OH-]' }, place: { b: { atom: 'b.O1', to: 'a.C2h1' } },
      prompt: 'Draw the arrows that turn this ketone into its enolate, with the charge on oxygen.',
      answer: { steps: [enol('b.O1', 'a.C2h1', 'a.C2', 'a.C1', 'a.O1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C1'), msg: 'Hydroxide can add there, but that does not make an enolate. Here it acts as a base.' },
        { when: p => p.arrows.some(a => /^a\.C[34]h/.test(a.to)), msg: 'That hydrogen is two carbons away from the carbonyl, so its pair cannot reach it.' },
        { when: p => p.arrows.length === 2 && p.arrows.some(a => /^a\.C[25]$/.test(a.to)), msg: 'That leaves the charge on carbon. It is a drawing of the same ion, but the question asks for the one with the charge on oxygen.' },
        { when: lonely(/h\d+$/), msg: TWOH },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: MORE }
      ],
      hints: ['Look at a hydrogen beside the carbonyl, and at the pair in its bond.', 'Compare how many bonds the carbonyl carbon has after that pair moves next to it with how many it can hold.', 'The base takes the proton, the pair becomes a double bond, and the pair it displaces settles on oxygen.'],
      reward: { text: 'The enolate has a double bond between two carbons and a charge on oxygen. In the real ion the carbon beside it carries part of the charge as well.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C1' }, { from: 'a.C1-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2h1' }] } }]
    },
    {
      idea: 'alpha', title: 'Three Hydrogens in Order', kind: 'rank', touch: ['atom'], cloud: false,
      mols: { a: 'OCCCC(=O)CC(C)=O' },
      prompt: 'Order three hydrogens, most acidic first: one on oxygen, one beside a single carbonyl, and one between the two carbonyls.',
      answer: { sites: ['a.C5h1', 'a.O1h1', 'a.C7h1'], also: [['a.C5h1', 'a.O1h1', 'a.C3h1']] },
      misses: [
        { when: p => p.sites.some(s => !/h\d+$/.test(s)), msg: 'One of the places you tapped is not a hydrogen.' },
        { when: p => p.sites.some(s => /^a\.C[12]h/.test(s)), msg: 'One hydrogen you tapped is on a carbon that is not next to a carbonyl.' },
        { when: { first: 'a.O1h1' }, msg: 'Taking the first one you tapped leaves the charge on one oxygen. Another choice shares it among more atoms.' },
        { when: p => /^a\.C[37]h/.test(p.sites[0]), msg: 'Taking the first one you tapped shares the charge between one oxygen and one carbon. Another choice does better.' },
        { when: { first: 'a.C5h1' }, msg: 'The first one is right. For the other two, compare a charge that sits wholly on oxygen with one that has to be shared with a carbon.' }
      ],
      hints: ['Look at the atoms that could carry the charge after each hydrogen is taken.', 'Compare how many of them are oxygens, since oxygen holds a charge at lower energy than carbon does.', 'Two oxygens that share a charge are best, then one oxygen by itself, then an oxygen that shares with a carbon.'],
      reward: { text: 'Between two carbonyls, both oxygens share the charge: $\\mathrm{p}K_a$ 9. On oxygen it is 16, and beside one carbonyl, where a carbon holds part of the charge, about 20.' },
      slips: [{ payload: { sites: ['a.O1h1', 'a.C5h1', 'a.C7h1'] } }, { payload: { sites: ['a.C7h1', 'a.C5h1', 'a.O1h1'] } }, { payload: { sites: ['a.C5h1', 'a.C7h1', 'a.O1h1'] } }]
    },
    {
      idea: 'aldol', title: 'Two of the Same', kind: 'arrows', cloud: false,
      lead: [
        { text: 'An enolate can give a pair from its carbon, so it is a nucleophile. The pair on oxygen comes down, and the pair of the double bond goes out to the carbonyl of another molecule.', mols: { e: '[O-]C(C)=C', m: 'CC(C)=O' }, place: { m: { atom: 'm.C2', to: 'e.C3' } }, cloud: false, play: [attack('e.O1', 'e.C1', 'e.C3', 'm.C2', 'm.O1')] },
        { text: 'When this is done and oxygen has taken a proton, the product has a carbonyl, and an $\\ce{OH}$ two carbons away from it. This is the **aldol reaction**.', mols: { m: 'CC(O)CC(C)=O' }, cloud: false }
      ],
      mols: { e: '[O-]C=CC', a: 'CCC=O', w: 'O' }, place: { a: { atom: 'a.C3', to: 'e.C2' }, w: { atom: 'w.O1h1', to: 'a.O1' } },
      prompt: 'This enolate attacks an aldehyde of the kind it was made from. Then water gives a proton. Draw both steps.',
      answer: { steps: [attack('e.O1', 'e.C1', 'e.C2', 'a.C3', 'a.O1'), proton('a.O1', 'w.O1h1', 'w.O1')] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'e.O1:lp' && a.to === 'a.C3'), msg: BYO },
        { when: { step: 0, to: 'w.O1h1' }, msg: 'That gives the proton back to the enolate, and the aldehyde it was made from returns. Let it attack the other molecule first.' },
        { when: p => p.arrows.some(a => a.from === 'e.C2-e.C3'), msg: 'That pair is held evenly by two carbons in a single bond. Look for the pair of the double bond.' },
        { when: lonely(/^w\.O1h1$/), msg: TWOH },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => a.to === 'a.C3' || a.from === 'e.O1:lp'), msg: MORE }
      ],
      hints: ['Look for the charge, and for the double bond next to it.', 'Compare the two carbons of that double bond: which one shares the charge with oxygen?', 'Three pairs move at once: down from oxygen, out from the double bond, and up on to the other oxygen.'],
      reward: { text: 'The two small aldehydes are joined by a new bond between carbons. The product is still an aldehyde, and it has an alcohol two carbons along.' },
      slips: [{ payload: { arrows: [{ from: 'e.O1:lp', to: 'a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'e.C1-e.C2', to: 'a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'w.O1h1' }] } }]
    },
    {
      idea: 'aldol', title: 'Warm It Up', kind: 'arrows', cloud: false,
      lead: [{ text: '$\\ce{OH-}$ is a poor leaving group, and a plain alcohol does not lose it. An enolate can push it out, because its pair is held loosely and the new double bond is steadied by the carbonyl beside it.', mols: { m: 'CC=CC=O' }, view: D, cloud: false }],
      mols: { a: 'CC(=O)CC(C)(C)O', b: '[OH-]' }, place: { b: { atom: 'b.O1', to: 'a.C3h1' } },
      prompt: 'In warm base this aldol product loses water. Base first makes an enolate, and then $\\ce{OH-}$ leaves. Draw both steps.',
      answer: { steps: [enol('b.O1', 'a.C3h1', 'a.C3', 'a.C2', 'a.O1'), [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }, { from: 'a.C2-a.C3', to: 'a.C3-a.C4' }, { from: 'a.C4-a.O2', to: 'a.O2' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.O2h1'), msg: 'Base can take that proton, but the ion it leaves cannot push anything out. The proton simply goes back.' },
        { when: p => p.arrows.some(a => /^a\.C1h/.test(a.to)), msg: 'That gives an enolate too, but its double bond is on the side away from the $\\ce{OH}$, so it cannot push the group out.' },
        { when: { step: 0, to: 'a.O2' }, msg: 'That sends out $\\ce{OH-}$ in the same step that the proton is taken. Make the enolate first, with its charge on oxygen.' },
        { when: p => p.arrows.some(a => /^a\.C[56]h/.test(a.to)), msg: 'The pair left there could not be shared with the carbonyl, so that hydrogen is far less acidic.' },
        { when: lonely(/h\d+$/), msg: TWOH },
        { when: p => p.arrows.length < 3, msg: MORE }
      ],
      hints: ['Look for the carbon that stands between the carbonyl and the carbon with $\\ce{OH}$.', 'Compare the enolate with the product: which bond becomes double in each?', 'In the second step the pair on oxygen comes down, the double bond moves one place along, and $\\ce{OH-}$ leaves with a pair.'],
      reward: { text: 'The enolate pushed $\\ce{OH-}$ out. The new double bond stands next to the carbonyl, and resonance between the two lowers the energy of the product.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C3h1' }, { from: 'a.C3-a.C3h1', to: 'a.C3-a.C4' }, { from: 'a.C4-a.O2', to: 'a.O2' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.O2h1' }, { from: 'a.O2-a.O2h1', to: 'a.O2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }] } }]
    },
    {
      idea: 'reactive', title: 'Where the Enolate Lands', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      mols: { a: 'COC(=O)CCC(=O)Cl', e: '[O-]C(C)=C' }, place: { e: { atom: 'e.C1', aside: true } },
      prompt: 'One enolate ion meets this larger molecule. Which carbon does it attack first?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'That is a carbonyl carbon, but compare the group it could push out with the group on the other one.' },
        { when: p => p.sites[0] === 'a.C1', msg: 'That carbon is joined to oxygen by a single bond only, and it would have to be attacked from behind. A carbonyl is easier to reach.' },
        { when: p => /^e\./.test(p.sites[0]), msg: 'That atom belongs to the enolate, which gives the pair. Look at the other molecule.' },
        { when: p => /^a\./.test(p.sites[0]), msg: 'That atom is not the carbon of a carbonyl, so its electrons cannot move aside for a new pair.' }
      ],
      hints: ['Look at the two carbonyl carbons.', 'Compare the groups that could leave from each, and the lone pairs beside them.', 'The more readily a group leaves, the more readily its carbonyl reacts.'],
      reward: { text: 'The acid chloride reacts first, because chloride is by far the better leaving group. An enolate follows the same order as hydroxide did.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.O3'] } }]
    },
    {
      idea: 'aldol', title: 'Two Different Partners', kind: 'arrows', cloud: false,
      mols: { k: 'CC(C)=O', d: 'O=CC1=CC=CC=C1', b: '[OH-]' }, place: { b: { atom: 'b.O1', to: 'k.C1h1' }, d: { atom: 'd.C1', aside: true } },
      prompt: 'Base is added to these two molecules. Draw three steps: an enolate forms, it attacks the other molecule, and oxygen takes a proton.',
      answer: { steps: [enol('b.O1', 'k.C1h1', 'k.C1', 'k.C2', 'k.O1'), attack('k.O1', 'k.C2', 'k.C1', 'd.C1', 'd.O1'), proton('d.O1', 'b.O1h1', 'b.O1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'd.C1h1'), msg: 'That hydrogen is on the carbonyl carbon itself. The pair left there could not be shared with oxygen.' },
        { when: p => p.arrows.some(a => /^d\.C[2-7]h/.test(a.to)), msg: 'That hydrogen is on the ring. The pair left there lies in the plane of the ring, and nothing can share it.' },
        { when: { step: 0, to: 'd.C1' }, msg: 'Hydroxide can add there, but it soon leaves again. Look for a hydrogen that it can take.' },
        { when: { step: 0, to: 'k.C2' }, msg: 'Hydroxide can add there, but it soon leaves again. Look for a hydrogen that it can take.' },
        { when: p => p.arrows.some(a => a.from === 'k.O1:lp' && a.to === 'd.C1'), msg: BYO },
        { when: { step: 1, to: 'b.O1h1' }, msg: 'That gives the proton back, and the ketone returns. Let the enolate attack the aldehyde.' },
        { when: lonely(/h\d+$/), msg: TWOH },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => a.to === 'd.C1' || a.from === 'k.O1:lp' || /^k\.C1h/.test(a.to)), msg: MORE }
      ],
      hints: ['Look for a hydrogen on a carbon next to a carbonyl.', 'Compare the two molecules: only one of them has such a hydrogen.', 'The molecule that can lose a proton gives the enolate, and the one that cannot is attacked.'],
      reward: { text: 'The aldehyde has no hydrogen beside its carbonyl, so it can only be attacked. Aldehydes also react faster than ketones, so the enolate finds it first.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'd.C1h1' }, { from: 'd.C1-d.C1h1', to: 'd.C1' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'd.C1' }, { from: 'd.C1-d.O1', to: 'd.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'k.O1:lp', to: 'd.C1' }, { from: 'd.C1-d.O1', to: 'd.O1' }] } }]
    },
    {
      idea: 'claisen', title: 'An Ester Meets Its Enolate', kind: 'arrows', cloud: false,
      lead: [
        { text: 'An ester has hydrogens beside its carbonyl too, so it can form an enolate. The base used is the same ion as the group on the ester, so that swapping them changes nothing.', mols: { m: 'CC(=O)OCC', b: 'CC[O-]' }, place: { b: { atom: 'b.O1', to: 'm.C1h1' } }, cloud: false },
        { text: 'When an ester\'s enolate attacks a second ester, there is a group to push out. The product holds a ketone and an ester with one carbon between them. This is the **Claisen condensation**.', mols: { m: 'CC(=O)CC(=O)OCC' }, cloud: false }
      ],
      mols: { e: '[O-]C(OC)=C', a: 'CC(=O)OC' }, place: { a: { atom: 'a.C2', to: 'e.C3' } },
      prompt: 'The enolate of this ester attacks a second molecule of it. Draw both steps, ending when a group has left.',
      answer: { steps: [attack('e.O1', 'e.C1', 'e.C3', 'a.C2', 'a.O1'), push('a.O1', 'a.C2', 'a.O2')] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'e.O1:lp' && a.to === 'a.C2'), msg: BYO },
        { when: { step: 0, to: 'a.O2' }, msg: 'The group leaves in the second step. First the pi pair of the carbonyl moves up on to oxygen.' },
        { when: { step: 0, to: 'e.O2' }, msg: 'That takes the enolate itself apart. Its pair should go to the other molecule.' },
        { when: { step: 1, to: 'e.C3' }, msg: 'That breaks the bond that has just formed. Look for the group on this carbon that leaves better.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => a.to === 'a.C2' || a.from === 'e.O1:lp'), msg: MORE }
      ],
      hints: ['Look for the carbon of the enolate that shares its charge.', 'Compare the second molecule with the aldehyde in an aldol reaction: what does it hold that an aldehyde does not?', 'The first step is the same as in an aldol reaction, and the second is the same as when hydroxide takes an ester apart.'],
      reward: { text: 'The first step was that of an aldol reaction. Then, because an ester holds a group that can leave, the carbonyl closed again and pushed it out.' },
      slips: [{ payload: { arrows: [{ from: 'e.O1:lp', to: 'a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'e.O1:lp', to: 'e.C1-e.O1' }, { from: 'e.C1-e.C3', to: 'a.C2' }, { from: 'a.C2-a.O2', to: 'a.O2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }, { from: 'a.C2-e.C3', to: 'e.C3' }] } }]
    },
    {
      idea: 'claisen', title: 'A Longer Ester', kind: 'choice', view: D, cloud: false,
      mols: { a: 'CCCC(=O)OC' },
      prompt: 'Two molecules of this ester react in a Claisen condensation. What is the product?',
      options: [
        { id: 'end', mols: { m: 'CCCC(=O)CCCC(=O)OC' } },
        { id: 'right', mols: { m: 'CCCC(=O)C(CC)C(=O)OC' } },
        { id: 'kept', mols: { m: 'CCCC(O)(OC)C(CC)C(=O)OC' } },
        { id: 'oxygen', mols: { m: 'CCCC(=O)OC(=CCC)OC' } }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'end' }, msg: 'There the new bond is made by the carbon at the far end of the chain. Would the charge on that carbon be shared?' },
        { when: { choice: 'kept' }, msg: 'There the attacked carbon still holds its $\\ce{OCH3}$ group. In a Claisen condensation it is pushed out.' },
        { when: { choice: 'oxygen' }, msg: 'There the enolate has attacked with its oxygen. Look for the drawing in which the new bond joins two carbons.' }
      ],
      hints: ['Look for the carbon of this ester that can lose a proton and share the charge.', 'Compare which carbon makes the new bond in each drawing.', 'The carbon beside the carbonyl attacks, so the rest of its chain is left hanging as a branch.'],
      reward: { text: 'Only the carbon beside the carbonyl attacks. The two carbons beyond it end up as a branch, between the ketone and the ester.' },
      slips: [{ payload: { choice: 'end' } }, { payload: { choice: 'kept' } }, { payload: { choice: 'oxygen' } }]
    },
    {
      idea: 'aldol', title: 'Only One Product', kind: 'choice', view: D, cloud: false,
      mols: { a: 'COC1=CC=C(C=O)C=C1' },
      prompt: 'Base is added to this aldehyde and one other molecule. Which one allows only one aldol product in any large amount?',
      options: [
        { id: 'itself', mols: { q: 'CCC=O' } },
        { id: 'sides', mols: { q: 'CCC(C)=O' } },
        { id: 'none', mols: { q: 'CC(C)(C)C=O' } },
        { id: 'right', mols: { q: 'CC(=O)C(C)(C)C' } }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'itself' }, msg: 'That one is an aldehyde too, so its enolate can attack another molecule of its own kind as well as the one on the glass.' },
        { when: { choice: 'sides' }, msg: 'That one has hydrogens on both sides of its carbonyl, so two different enolates can form.' },
        { when: { choice: 'none' }, msg: 'Look for a hydrogen on a carbon beside a carbonyl. Neither that one nor the molecule on the glass has any.' }
      ],
      hints: ['Look for hydrogens on the carbons beside each carbonyl.', 'Compare how many different enolates each could form, and how readily each could be attacked.', 'The aldehyde on the glass can form no enolate, so its partner has to form one, and one only.'],
      reward: { text: 'The aldehyde has no hydrogen to lose. The ketone can lose one on one side only, and it is too crowded to be attacked much itself.' },
      slips: [{ payload: { choice: 'itself' } }, { payload: { choice: 'sides' } }, { payload: { choice: 'none' } }]
    }
  ]
};
