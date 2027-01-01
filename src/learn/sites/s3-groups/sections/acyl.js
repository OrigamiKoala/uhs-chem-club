/**
 * Section 3, Acids, Esters, and Amides. pKa of the acid of each leaving group: HCl -7, acetic acid 4.8, methanol 15.5, ammonia 33 (Clayden,
 * Organic Chemistry, ch. 8 and 10). Order of reactivity: acid chloride, anhydride, ester, amide (Clayden, ch. 10). Esters take up two
 * molecules of a Grignard reagent (ch. 9 and 10). Aspartame (PubChem 134601) loses the methyl ester first in base.
 */
const add = (nu, c, o) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${o}`, to: o }];
const give = (x, h, via, c, o) => [{ from: `${x}-${h}`, to: c, via }, { from: `${c}-${o}`, to: o }];
const proton = (b, h, x) => [{ from: `${b}:lp`, to: h }, { from: `${x}-${h}`, to: x }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
const lonely = re => p => p.arrows.length === 1 && re.test(p.arrows[0].to);
const FIVE = 'That carbon would now have five bonds. A second pair has to move off it in the same step.';
const TWOH = 'Hydrogen would now have two bonds, and it can hold only one.';
const pk = v => `$\\mathrm{p}K_a$ $${v}$`;

export default {
  id: 'acyl',
  stages: [
    {
      idea: 'addpush', title: 'Up, Then Back Down', kind: 'arrows',
      lead: [
        { text: 'When a carbonyl carbon holds chlorine, the molecule is an **acid chloride**, $\\smiles{*C(=O)Cl}$. Here a group is able to leave.', mols: { m: 'CC(=O)Cl' } },
        { text: 'The nucleophile adds first, and a pair moves up on to oxygen, as before. Then that pair comes back down and displaces chloride.', mols: { m: 'CC(=O)Cl', n: '[OH-]' }, place: { n: { atom: 'n.O1', to: 'm.C2' } }, play: [add('n.O1', 'm.C2', 'm.O1'), push('m.O1', 'm.C2', 'm.Cl1')] }
      ],
      mols: { a: 'CC(C)C(=O)Cl', n: 'CC[O-]' }, place: { n: { atom: 'n.O1', to: 'a.C4' } },
      prompt: 'This ion takes the place of chlorine. Draw both steps.',
      answer: { steps: [add('n.O1', 'a.C4', 'a.O1'), push('a.O1', 'a.C4', 'a.Cl1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C4') && p.arrows.some(a => a.to === 'a.Cl1'), msg: 'That is a one-step substitution, with the attack from behind chlorine. On a carbonyl the way in is over its flat face, and the pi pair moves first.' },
        { when: lonely(/^a\.C4$/), msg: FIVE },
        { when: { step: 1, to: 'n.O1' }, msg: 'That displaces the new group back out, and nothing has changed. Compare how well the two groups leave.' }
      ],
      hints: ['Look at the carbonyl carbon, and at the pair that can move off it.', 'Compare the carbon after the first step with the carbon of a ketone after a nucleophile has added: what does this one hold as well?', 'First a pair moves up to oxygen, and then a pair from oxygen comes down as chloride leaves.'],
      reward: { text: 'The carbonyl opened and closed again, and the best leaving group on it was displaced. A ketone has no such group, so there the reaction stops halfway.' },
      slips: [{ payload: { arrows: [{ from: 'n.O1:lp', to: 'a.C4' }, { from: 'a.C4-a.Cl1', to: 'a.Cl1' }] } }, { payload: { arrows: [{ from: 'n.O1:lp', to: 'a.C4' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C4-a.O1' }, { from: 'a.C4-n.O1', to: 'n.O1' }] } }]
    },
    {
      idea: 'addpush', title: 'Taken Apart by Base', kind: 'arrows',
      lead: [{ text: 'An **ester** holds $\\smiles{*C(=O)O*}$: a carbonyl carbon joined to an oxygen that goes on to another carbon.', mols: { m: 'CC(=O)OCC' } }],
      mols: { a: 'CCC(=O)OC', n: '[OH-]' }, place: { n: { atom: 'n.O1', to: 'a.C3' } },
      prompt: 'Hydroxide takes this ester apart. Draw three steps. In the last one, the ion that left takes a proton.',
      answer: { steps: [add('n.O1', 'a.C3', 'a.O1'), push('a.O1', 'a.C3', 'a.O2'), proton('a.O2', 'n.O1h1', 'n.O1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C3') && p.arrows.some(a => a.to === 'a.O2'), msg: 'Two steps are drawn as one there. On a carbonyl the pi pair moves up first, and a group leaves afterward.' },
        { when: lonely(/^a\.C3$/), msg: FIVE },
        { when: { step: 0, to: 'a.C4' }, msg: 'That carbon could be attacked, but slowly. The carbonyl carbon is far shorter of electrons, and its pi pair can move out of the way.' },
        { when: { step: 1, to: 'n.O1' }, msg: 'That displaces hydroxide, leaving the ester unchanged. Displace the other group.' },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look at the carbonyl carbon and the two oxygens it holds at the start.', 'Compare this with hydroxide and an acid chloride: which group stands where chlorine stood?', 'After the group is out, one particle is a strong base and the other is an acid, so a proton moves.'],
      reward: { text: 'Hydroxide added, and the ester\'s other group was displaced. That ion then took the proton of the new acid. The last step hardly runs back, so the ester is used up.' },
      slips: [{ payload: { arrows: [{ from: 'n.O1:lp', to: 'a.C3' }, { from: 'a.C3-a.O2', to: 'a.O2' }] } }, { payload: { arrows: [{ from: 'n.O1:lp', to: 'a.C4' }, { from: 'a.C4-a.O2', to: 'a.O2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C3-a.O1' }, { from: 'a.C3-n.O1', to: 'n.O1' }] } }]
    },
    {
      idea: 'reactive', title: 'Four of a Kind', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      lead: [
        { text: 'An **amide** holds $\\smiles{*C(=O)N*}$: a carbonyl carbon joined to a nitrogen.', mols: { m: 'CCC(=O)NC' } },
        { text: 'The pair on oxygen can displace a group only if the group leaves readily. What you know of leaving groups holds here too: the stronger the acid of the ion, the better it leaves.', mols: { m: 'CC(=O)Cl' }, cloud: false }
      ],
      mols: { a: 'CC(=O)OC', b: 'CC(=O)Cl', c: 'CC(=O)N', d: 'CC(=O)OC(C)=O' }, tagsAfter: { a: pk('15.5'), b: pk('-7'), c: pk('33'), d: pk('4.8') },
      prompt: 'Hydroxide attacks a carbonyl in each molecule and displaces a group. Tap them from the fastest reaction to the slowest.',
      answer: { sites: ['b.C1', 'd.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped would have to displace $\\ce{NH2-}$, a very strong base.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped would displace an ion with its whole charge on one oxygen.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped displaces an ion that can share its charge. Another molecule has a group that leaves better still.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. For the others, think about where the charge of each leaving ion would sit.' }
      ],
      hints: ['Look at the group that would be displaced from each molecule.', 'Compare the ions they would leave as, and how each holds its charge.', 'A shared charge leaves more readily than one on a single oxygen, and nitrogen holds a charge worst of all.'],
      reward: { text: 'The better the group leaves, the faster the carbonyl reacts. The numbers belong to the acids of the four leaving ions.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['d.C1', 'b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'd.C1', 'c.C1'] } }]
    },
    {
      idea: 'reactive', title: 'Which One Stays On?', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false,
      mols: { e: 'CC(C)CC(=O)OC', x: '[Cl-]', y: 'CC(=O)[O-]', z: 'N' },
      prompt: 'Three small particles are each warmed with this ester. Which one takes the place of its $\\ce{OCH3}$ group?',
      answer: { sites: ['z.N1'] },
      misses: [
        { when: { site: 'x.Cl1' }, msg: 'That ion could add. But then the pair on oxygen would displace whichever group leaves better, and chloride leaves better than $\\ce{CH3O-}$.' },
        { when: { site: 'y.C1' }, msg: 'That ion could add. But it shares its charge between two oxygens, so it would be displaced again before $\\ce{CH3O-}$.' },
        { when: { site: 'e.C1' }, msg: 'That is the ester itself. Choose one of the three small particles.' }
      ],
      hints: ['Look at what the carbon would hold after each particle has added to it.', 'Compare how well the newcomer leaves with how well $\\ce{CH3O-}$ leaves.', 'The newcomer stays only if it is the worse leaving group of the two.'],
      reward: { text: 'Ammonia adds and gives up a proton. Then $\\ce{CH3O-}$ leaves, because $\\ce{NH2-}$ would leave far less readily. The ester has become an amide.' },
      slips: [{ payload: { sites: ['x.Cl1'] } }, { payload: { sites: ['y.C1'] } }, { payload: { sites: ['e.C1'] } }]
    },
    {
      idea: 'addpush', title: 'An Ester Made in Acid', kind: 'arrows',
      lead: [{ text: 'In strong acid an alcohol adds to a carboxylic acid, just as it adds to an aldehyde. One carbon is then joined to three oxygens.', mols: { m: 'CC(O)(O)OCC' }, cloud: false }],
      mols: { a: 'CCC(O)(O)OC', h: 'C[OH2+]' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' } },
      prompt: 'The alcohol has already added. Draw three steps that take water out and leave an ester.',
      answer: {
        steps: [proton('a.O1', 'h.O1h1', 'h.O1'), push('a.O2', 'a.C3', 'a.O1'), proton('h.O1', 'a.O2h1', 'a.O2')],
        also: [
          [proton('a.O1', 'h.O1h1', 'h.O1'), push('a.O2', 'a.C3', 'a.O1'), proton('a.O1', 'a.O2h1', 'a.O2')],
          [proton('a.O1', 'h.O1h1', 'h.O1'), push('a.O3', 'a.C3', 'a.O1'), [{ from: 'h.O1:lp', to: 'a.O2h1' }, { from: 'a.O2-a.O2h1', to: 'a.C3-a.O2' }, { from: 'a.C3-a.O3', to: 'a.O3' }]]
        ]
      },
      misses: [
        { when: { step: 0, from: 'a.O3:lp', to: 'h.O1h1' }, msg: 'With the proton there, the alcohol would leave again and the acid would be back. The part that should leave is water.' },
        { when: { step: 0, to: 'a.O1' }, msg: 'That would displace $\\ce{OH-}$, a poor leaving group. There is acid here to help.' },
        { when: { step: 0, to: 'a.O2' }, msg: 'That would displace $\\ce{OH-}$, a poor leaving group. There is acid here to help.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from === 'a.C3-a.O1', msg: 'Water can go, but that leaves the carbon short of a pair. An oxygen beside it can supply one in the same step.' },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look at the three oxygens, and decide which one leaves with two hydrogens.', 'Compare this with the way water leaves when an acetal forms.', 'The proton makes water, another oxygen displaces it with a lone pair, and a base takes the last proton off.'],
      reward: { text: 'Water left and the carbonyl closed again. Every step can run back, so chemists take the water away or use plenty of alcohol to get more ester.' },
      slips: [{ payload: { arrows: proton('a.O3', 'h.O1h1', 'h.O1') } }, { payload: { arrows: push('a.O2', 'a.C3', 'a.O1') } }, { step: 1, payload: { arrows: [{ from: 'a.C3-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'acidhelps', title: 'Open the Ring', kind: 'arrows',
      mols: { a: 'CC1(C)OCCO1', h: '[OH3+]', w: 'O' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' }, w: { atom: 'w.O1', to: 'a.C2', away: 'a.O1', gap: 3.6 } },
      prompt: 'Acid and water open this acetal. Draw three steps: a proton goes on, the ring opens, and water adds to the carbon.',
      answer: { steps: [proton('a.O1', 'h.O1h1', 'h.O1'), push('a.O2', 'a.C2', 'a.O1'), add('w.O1', 'a.C2', 'a.O2')] },
      misses: [
        { when: { step: 0, to: 'a.C2' }, msg: 'That carbon is crowded, and neither of its oxygens leaves readily yet. Let the acid act first.' },
        { when: { step: 1, to: 'a.C2' }, msg: 'That is the third step. Open the ring first, with help from the other oxygen.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from === 'a.C2-a.O1', msg: 'That bond does break, but it leaves the carbon short of a pair. The other oxygen can supply one in the same step.' },
        { when: p => p.arrows.some(a => a.from === 'a.C4-a.O1' || a.from === 'a.O1-a.C4'), msg: 'That opens the ring on the wrong side. The charge would sit on a carbon with no oxygen beside it to share a pair.' },
        { when: lonely(/^a\.C2$/), msg: FIVE },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look for the carbon that holds two oxygens.', 'Compare these steps with the way an acetal is made: which way do they run here?', 'An oxygen with a proton leaves readily, the other oxygen helps it out, and that opens the carbon to water.'],
      reward: { text: 'An acetal comes apart by the steps that made it, run backward. In plenty of water the second oxygen leaves too, and the ketone is back.' },
      slips: [{ payload: { arrows: [{ from: 'w.O1:lp', to: 'a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.C2-a.O1', to: 'a.O1' }] } }, { step: 2, payload: { arrows: [{ from: 'w.O1:lp', to: 'a.C2' }] } }]
    },
    {
      idea: 'addpush', title: 'Carbon Adds Twice', kind: 'arrows',
      mols: { a: 'COC(=O)C1CCCC1', p: 'C[Mg]Br', q: 'C[Mg]Br' }, place: { p: { atom: 'p.C1', to: 'a.C2', side: 1, tail: 'p.Mg1' }, q: { atom: 'q.C1', to: 'a.C2', side: -1, tail: 'q.Mg1' } },
      prompt: 'Two molecules of this Grignard reagent react with the ester, one after the other. Draw the three steps.',
      answer: { steps: [give('p.C1', 'p.Mg1', 'p.C1', 'a.C2', 'a.O2'), push('a.O2', 'a.C2', 'a.O1'), give('q.C1', 'q.Mg1', 'q.C1', 'a.C2', 'a.O2')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C2') && p.arrows.some(a => a.to === 'a.O1'), msg: 'Two steps are drawn as one there. On a carbonyl the pi pair moves up first, and a group leaves afterward.' },
        { when: { step: 1, to: 'a.C2' }, msg: 'That carbon already has four single bonds. It can take another pair only after a group has left.' },
        { when: lonely(/^a\.C2$/), msg: FIVE }
      ],
      hints: ['Look at what the carbon holds after the first group has added.', 'Compare the molecule in the middle, after a group is displaced, with an ordinary ketone.', 'The ester becomes a ketone, and a ketone takes a Grignard reagent as readily as you have seen before.'],
      reward: { text: 'The ester lost its $\\ce{OCH3}$ and became a ketone, which reacted again at once. With acid added at the end, this gives an alcohol that carries two new groups.' },
      slips: [{ payload: { arrows: [{ from: 'p.C1-p.Mg1', to: 'a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'p.C1-p.Mg1', to: 'a.C2' }] } }, { step: 1, payload: { arrows: [{ from: 'q.C1-q.Mg1', to: 'a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'readily', title: 'Two Esters, Two Ways Apart', kind: 'choice', view: 'drawing',
      lead: [{ text: 'Hydroxide takes an ester apart at the carbonyl carbon, so large groups nearby slow it down. Acid has a second way. Once the carbonyl oxygen has a proton, the other oxygen can keep its pair and leave a carbocation, if that one is stable enough.', mols: { a: 'CC(=O)OC(C)(C)C' }, view: 'drawing', mark: ['a.O2-a.C3'] }],
      mols: { a: 'COC(=O)CCC(=O)OC(C)(C)C' }, after: { mols: { a: 'COC(=O)CCC(=O)O', b: 'CC(=C)C' }, view: 'drawing' },
      prompt: 'The ester on the right has to become an acid while the one on the left stays. Which treatment does it?',
      options: [
        { id: 'oh', label: 'One portion of cold $\\ce{OH-}$' },
        { id: 'plenty', label: 'Plenty of hot $\\ce{OH-}$' },
        { id: 'dry', label: 'Strong acid with no water' },
        { id: 'wet', label: 'Strong acid in plenty of hot water' }
      ],
      answer: { choice: 'dry' },
      misses: [
        { when: { choice: 'oh' }, msg: 'Hydroxide would attack the carbonyl with more room round it. Here that is the one on the left.' },
        { when: { choice: 'plenty' }, msg: 'With that much, both esters come apart. The crowded one only takes longer.' },
        { when: { choice: 'wet' }, msg: 'The ester on the right would come apart, but water could then add to the other carbonyl as well.' }
      ],
      hints: ['Look at the carbon on the far side of each single-bonded oxygen.', 'Compare the two carbocations that could form there, and how much room each carbonyl has.', 'The treatment has to use the way apart that only one of the two esters has.'],
      reward: { text: 'The group on the right left as a tertiary carbocation, which lost a proton to become an alkene. A $\\ce{CH3}$ group cannot leave that way, and without water nothing else could happen to its ester.' },
      slips: [{ payload: { choice: 'oh' } }, { payload: { choice: 'plenty' } }, { payload: { choice: 'wet' } }]
    },
    {
      idea: 'reactive', title: 'Three Carbonyls in a Sweetener', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', cloud: false,
      mols: { a: 'NC(CC(=O)O)C(=O)NC(CC1=CC=CC=C1)C(=O)OC' },
      prompt: 'Hydroxide slowly takes this sweetener apart. At which carbonyl carbon is a group displaced first?',
      answer: { sites: ['a.C13'] },
      misses: [
        { when: { site: 'a.C3' }, msg: 'Hydroxide takes the proton of that group at once. The ion that is left is negative, which keeps a second hydroxide away.' },
        { when: { site: 'a.C4' }, msg: 'That carbon holds a nitrogen. Think about how readily a negative nitrogen would leave.' },
        { when: p => /^a\.(O|N)/.test(p.sites[0]), msg: 'The question asks for a carbon with a double bond to oxygen.' },
        { when: p => /^a\./.test(p.sites[0]), msg: 'That carbon has no double bond to oxygen, so no group is displaced there.' }
      ],
      hints: ['Look at the three carbons with a double bond to oxygen, and at what else each holds.', 'Compare the groups that would have to leave, and check what hydroxide does to an acid first.', 'Of an acid without its proton, an amide and an ester, one has a group that can leave and no charge in the way.'],
      reward: { text: 'The ester comes apart first. The amide can outlast it by years in water, and it takes hot, strong acid or base to break it quickly.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.C5'] } }]
    }
  ]
};
