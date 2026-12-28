/**
 * Section 2, Adding to a Carbonyl. Borohydride in an alcohol reduces ketones and aldehydes; Grignard reagents, cyanide (with HCN), water,
 * alcohols and amines add to them (Clayden, Organic Chemistry, ch. 6, 9 and 11). A ketone between two groups of four carbons is among the
 * slowest known to react, because nothing can get near its carbon (Clayden, ch. 6). 5-Hydroxypentanal is found almost wholly as its ring.
 */
const add = (nu, c, o) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${o}`, to: o }];
const give = (x, h, via, c, o) => [{ from: `${x}-${h}`, to: c, via }, { from: `${c}-${o}`, to: o }];
const proton = (b, h, x) => [{ from: `${b}:lp`, to: h }, { from: `${x}-${h}`, to: x }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
const lonely = re => p => p.arrows.length === 1 && re.test(p.arrows[0].to);
const FIVE = 'That carbon would now have five bonds. A second pair has to move off it in the same step.';
const TWOH = 'Hydrogen would now have two bonds, and it can hold only one.';

export default {
  id: 'carbonyls',
  stages: [
    {
      idea: 'adds', title: 'A Hydrogen With Its Pair', kind: 'arrows',
      lead: [
        { text: 'In a substitution a group had to leave the carbon. A carbonyl carbon needs no leaving group: when a nucleophile joins it, the second pair of the double bond moves up on to oxygen.', mols: { m: 'CC=O', n: '[OH-]' }, place: { n: { atom: 'n.O1', to: 'm.C2' } }, play: [add('n.O1', 'm.C2', 'm.O1')] },
        { text: 'In $\\ce{BH4-}$ boron pulls less on the shared pairs than hydrogen does. A hydrogen can therefore leave boron with the pair of its bond, and that pair makes a new bond to carbon.', mols: { m: '[BH4-]' } }
      ],
      mols: { a: 'CCC(=O)CC', h: '[BH4-]', w: 'CO' }, place: { h: { atom: 'h.B1h1', to: 'a.C3' }, w: { atom: 'w.O1h1', to: 'a.O1' } },
      prompt: 'A hydrogen from boron adds to this ketone. Then oxygen takes a proton from the solvent. Draw both steps.',
      answer: { steps: [give('h.B1', 'h.B1h1', 'h.B1h1', 'a.C3', 'a.O1'), proton('a.O1', 'w.O1h1', 'w.O1')] },
      misses: [
        { when: lonely(/^a\.C3$/), msg: FIVE },
        { when: p => p.arrows.some(a => /^h\./.test(a.from) && a.to === 'a.O1'), msg: 'Oxygen is already rich in electrons. The pair goes to the end of the double bond that is short of them.' },
        { when: { step: 0, to: 'w.O1h1' }, msg: 'That is the second step. Oxygen takes the proton readily only after it has gained a pair and a negative charge.' },
        { when: lonely(/^w\.O1h1$/), msg: TWOH }
      ],
      hints: ['Look at the bonds round boron, and at the carbon that is short of electrons.', 'Compare the number of bonds on the carbonyl carbon before and after the hydrogen joins.', 'One pair comes in with the hydrogen, another moves up to oxygen, and oxygen then has a pair for a proton.'],
      reward: { text: 'The hydrogen brought its pair to the carbon, and the second pair of the double bond went to oxygen. With a proton added, the ketone has become an alcohol.' },
      slips: [{ payload: { arrows: [{ from: 'h.B1-h.B1h1', to: 'a.C3' }] } }, { payload: { arrows: [{ from: 'h.B1-h.B1h1', to: 'a.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'w.O1h1' }] } }]
    },
    {
      idea: 'adds', title: 'Carbon Held by Magnesium', kind: 'arrows',
      lead: [{ text: 'Magnesium pulls on electrons far less than carbon does, so the carbon joined to it is rich in them. A molecule with carbon joined to magnesium is a **Grignard reagent**.', mols: { m: 'C[Mg]Br' } }],
      mols: { g: 'CC[Mg]Br', a: 'CC(C)C=O' }, place: { a: { atom: 'a.C4', to: 'g.C2', away: 'g.C1' } },
      prompt: 'This Grignard reagent adds to the aldehyde. Draw the arrows.',
      answer: { steps: [give('g.C2', 'g.Mg1', 'g.C2', 'a.C4', 'a.O1')] },
      misses: [
        { when: lonely(/^a\.C4$/), msg: FIVE },
        { when: p => p.arrows.some(a => a.from === 'g.Mg1-g.Br1' || a.from === 'g.Br1:lp'), msg: 'That pair belongs to bromine, which holds it tightly. The new bond has to be from carbon to carbon.' },
        { when: p => p.arrows.some(a => a.from === 'g.C1-g.C2'), msg: 'That pair is shared evenly by two carbons, so neither end is rich. Look for a bond whose two atoms pull very differently.' },
        { when: p => p.arrows.some(a => a.to === 'a.O1' && /^g\./.test(a.from)), msg: 'Oxygen is already rich in electrons. The pair goes to the end of the double bond that is short of them.' }
      ],
      hints: ['Look for the reddest carbon in the molecule with magnesium.', 'Compare how strongly the two atoms of each of its bonds pull.', 'The pair that magnesium holds so loosely can make a bond to the carbonyl carbon.'],
      reward: { text: 'The pair between carbon and magnesium made a new bond between two carbons. When acid is added afterward, oxygen takes a proton and an alcohol is left.' },
      slips: [{ payload: { arrows: [{ from: 'g.C2-g.Mg1', to: 'a.C4' }] } }, { payload: { arrows: [{ from: 'g.Br1:lp', to: 'a.C4' }, { from: 'a.C4-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'g.C2-g.Mg1', to: 'a.O1' }] } }]
    },
    {
      idea: 'acidhelps', title: 'Water Needs Help', kind: 'arrows',
      lead: [{ text: 'Water is a weak nucleophile and adds to most carbonyls slowly. In acid, the carbonyl oxygen takes a proton first. Now positive, it pulls harder on its carbon, and even a weak nucleophile can add.', mols: { m: 'CC(C)=O', h: '[OH3+]' }, place: { h: { atom: 'h.O1h1', to: 'm.O1' } }, play: [proton('m.O1', 'h.O1h1', 'h.O1')] }],
      mols: { a: 'CCC=O', h: '[OH3+]', w: 'O' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' }, w: { atom: 'w.O1', to: 'a.C3' } },
      prompt: 'Water adds to this aldehyde with the help of acid. Draw three steps, ending with no charge on the product.',
      answer: { steps: [proton('a.O1', 'h.O1h1', 'h.O1'), add('w.O1', 'a.C3', 'a.O1'), proton('h.O1', 'w.O1h1', 'w.O1')] },
      misses: [
        { when: { step: 0, to: 'a.C3' }, msg: 'Water gives its pair too weakly for that yet. Let the acid act on the carbonyl first.' },
        { when: { step: 0, from: 'w.O1:lp' }, msg: 'That only passes the proton from one water to another. The carbonyl has to take it.' },
        { when: lonely(/^a\.C3$/), msg: FIVE },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look for the proton first, and for a lone pair on the carbonyl that can take it.', 'Compare the charge on the carbonyl oxygen before and after each step.', 'The proton goes on, water adds to the carbon, and then the oxygen that came from water gives up a proton.'],
      reward: { text: 'The proton made the carbonyl easy to attack, and the last step gave a proton back. The acid was used and returned, so a little is enough.' },
      slips: [{ payload: { arrows: add('w.O1', 'a.C3', 'a.O1') } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'h.O1h1' }] } }, { step: 1, payload: { arrows: [{ from: 'w.O1:lp', to: 'a.C3' }] } }]
    },
    {
      idea: 'adds', title: 'Many Double Bonds, One Target', kind: 'arrows',
      mols: { a: 'O=CC1=CC=CC=C1', n: '[C-]#N', q: 'C#N' }, place: { n: { atom: 'n.C1', to: 'a.C1' }, q: { atom: 'q.C1h1', to: 'a.O1', side: -1 } },
      prompt: 'The ion $\\ce{CN-}$ adds to this molecule, and then a proton comes from $\\ce{HCN}$. Draw both steps.',
      answer: { steps: [add('n.C1', 'a.C1', 'a.O1'), proton('a.O1', 'q.C1h1', 'q.C1')] },
      misses: [
        { when: lonely(/^a\.C1$/), msg: FIVE },
        { when: p => p.arrows.some(a => a.from === 'n.N1:lp'), msg: 'Nitrogen has a pair too, but the charge sits on carbon, and carbon holds its pair more loosely.' },
        { when: p => p.arrows.some(a => /^a\.C[2-7]$/.test(a.to)), msg: 'That is a ring carbon. No oxygen pulls on it, so it is not short of electrons.' },
        { when: { step: 0, to: 'q.C1h1' }, msg: 'That is the second step. Oxygen takes the proton readily only after it has gained a pair and a negative charge.' },
        { when: lonely(/^q\.C1h1$/), msg: TWOH }
      ],
      hints: ['Look for the bluest carbon.', 'Compare the double bonds of the ring with the one to oxygen.', 'A pair can move up and settle at low energy only where the double bond ends on an atom that pulls hard.'],
      reward: { text: 'Only the carbonyl took the pair, because oxygen could hold the displaced pi pair. The double bonds of the ring stayed as they were.' },
      slips: [{ payload: { arrows: [{ from: 'n.N1:lp', to: 'a.C1' }, { from: 'a.C1-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'n.C1:lp', to: 'a.C1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'q.C1h1' }] } }]
    },
    {
      idea: 'acidhelps', title: 'One Molecule, Both Partners', kind: 'arrows',
      mols: { a: { smiles: 'OCCCCC=O', folds: [['O1', 'C1', 'C2', 'C3', 60], ['C1', 'C2', 'C3', 'C4', -60], ['C2', 'C3', 'C4', 'C5', 60]] }, h: '[OH3+]' }, place: { h: { atom: 'h.O1h1', to: 'a.O2' } },
      prompt: 'In acid this molecule closes into a ring of six atoms. Draw the three steps, ending with no charge on the ring.',
      answer: { steps: [proton('a.O2', 'h.O1h1', 'h.O1'), add('a.O1', 'a.C5', 'a.O2'), proton('h.O1', 'a.O1h1', 'a.O1')] },
      misses: [
        { when: { step: 0, from: 'a.O1:lp', to: 'h.O1h1' }, msg: 'With the proton there, that oxygen has no use as a nucleophile. The carbonyl is the part that needs help.' },
        { when: { step: 0, to: 'a.C5' }, msg: 'An alcohol gives its pair weakly, like water. Let the acid act on the carbonyl first.' },
        { when: lonely(/^a\.C5$/), msg: FIVE },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look at the two ends of the chain, and decide which gives a pair and which takes one.', 'Compare this with water adding to an aldehyde in acid.', 'The same three steps run here, but the nucleophile is the $\\ce{OH}$ at the other end of the chain.'],
      reward: { text: 'The alcohol at one end added to the aldehyde at the other, so the chain became a ring of five carbons and an oxygen.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }] } }, { payload: { arrows: add('a.O1', 'a.C5', 'a.O2') } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C5' }] } }]
    },
    {
      idea: 'readily', title: 'Three Speeds', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'CCCC(C)=O', b: 'CC(C)(C)C(=O)C(C)(C)C', c: 'CCCC=O' },
      prompt: '$\\ce{BH4-}$ is added to each. Tap them from the fastest reaction to the slowest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'Look at how much stands around the carbonyl of the first one you tapped.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has a carbon on each side of its carbonyl. One of the others does not.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. In the other two, look at the size of the groups beside the carbonyl.' }
      ],
      hints: ['Look at both neighbors of each carbonyl carbon.', 'Compare how many carbons stand there, and then how large the groups are.', 'Carbon neighbors slow the reaction, and large ones leave the ion hardly any way in.'],
      reward: { text: 'The aldehyde reacts first. In the slowest one, two groups of four carbons cover the carbonyl from both sides.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'acidhelps', title: 'A Second Alcohol', kind: 'arrows',
      lead: [{ text: 'When one alcohol has added to a carbonyl, a second can take the place of the $\\ce{OH}$ that formed. The product is an **acetal**: one carbon with two oxygens, each joined on to another carbon, $\\smiles{*C(*)(O*)O*}$.', mols: { m: 'CC(C)(OC)OC' }, cloud: false }],
      mols: { a: 'CC(O)OC', h: 'C[OH2+]', m: 'CO' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' }, m: { atom: 'm.O1', to: 'a.C2', away: 'a.O1', gap: 3.4 } },
      prompt: 'Make this into an acetal in four steps: a proton goes on, water leaves, the second alcohol adds, and a proton comes off.',
      answer: {
        steps: [proton('a.O1', 'h.O1h1', 'h.O1'), push('a.O2', 'a.C2', 'a.O1'), add('m.O1', 'a.C2', 'a.O2'), proton('h.O1', 'm.O1h1', 'm.O1')],
        also: [[proton('a.O1', 'h.O1h1', 'h.O1'), push('a.O2', 'a.C2', 'a.O1'), add('m.O1', 'a.C2', 'a.O2'), proton('a.O1', 'm.O1h1', 'm.O1')]]
      },
      misses: [
        { when: { step: 0, from: 'a.O2:lp', to: 'h.O1h1' }, msg: 'With the proton there, the alcohol that has already added would leave again. The part that should leave is water.' },
        { when: { step: 0, to: 'a.C2' }, msg: 'The carbon has four single bonds now, and $\\ce{OH}$ leaves badly. Let the acid act first.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from === 'a.C2-a.O1', msg: 'Water can go, but that leaves the carbon short of a pair. The other oxygen can supply one in the same step.' },
        { when: { step: 1, to: 'a.C2' }, msg: 'Water has not left yet, and this carbon is too crowded for an attack from behind. Let the other oxygen displace water first.' },
        { when: lonely(/h\d+$/), msg: TWOH },
        { when: lonely(/^a\.C2$/), msg: FIVE }
      ],
      hints: ['Look for the oxygen that has to leave, and ask what would make it leave readily.', 'Compare the two oxygens on the carbon: one leaves, and the other has a lone pair next to it.', 'A lone pair on the oxygen that stays makes a double bond as water goes, and that opens the carbon to the next alcohol.'],
      reward: { text: 'Water left with the help of a pair from the other oxygen. The second alcohol then added to a positive carbonyl, just as the first had done.' },
      slips: [{ payload: { arrows: proton('a.O2', 'h.O1h1', 'h.O1') } }, { step: 1, payload: { arrows: [{ from: 'a.C2-a.O1', to: 'a.O1' }] } }, { step: 2, payload: { arrows: [{ from: 'm.O1:lp', to: 'a.C2' }] } }]
    },
    {
      idea: 'nitrogen', title: 'Nitrogen Joins, Water Goes', kind: 'arrows',
      lead: [
        { text: 'The lone pair of an amine adds to a carbonyl without help. Two proton moves later, one carbon holds an $\\ce{OH}$ and the nitrogen.', mols: { m: 'CCC=O', n: 'N' }, place: { n: { atom: 'n.N1', to: 'm.C3' } }, play: [add('n.N1', 'm.C3', 'm.O1')] },
        { text: 'If that nitrogen still holds a hydrogen, water can leave. What is left has a double bond from carbon to nitrogen, $\\smiles{*C(*)=N*}$, and is called an **imine**.', mols: { m: 'CCC=NC' } }
      ],
      mols: { a: 'CC(O)(C)NC', h: '[OH3+]' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' } },
      prompt: 'The amine has already added. Draw the three steps that take water out and leave an imine.',
      answer: { steps: [proton('a.O1', 'h.O1h1', 'h.O1'), push('a.N1', 'a.C2', 'a.O1'), proton('h.O1', 'a.N1h1', 'a.N1')] },
      misses: [
        { when: { step: 0, from: 'a.N1:lp', to: 'h.O1h1' }, msg: 'Nitrogen can take a proton too, but then it has no pair left to displace water. Follow the proton that leads to water.' },
        { when: { step: 0, from: 'a.N1:lp' }, msg: 'That would displace $\\ce{OH-}$, a poor leaving group. Make it into water first.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from === 'a.C2-a.O1', msg: 'Water can go, but that leaves the carbon short of a pair. The atom next to it can supply one in the same step.' },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look for the group that could leave as water.', 'Compare this with the way an acetal forms, with nitrogen in the place of one oxygen.', 'The proton makes water, the pair on nitrogen displaces it, and then nitrogen gives up a hydrogen to lose its charge.'],
      reward: { text: 'Nitrogen\'s pair displaced water and became the second bond. Losing a proton then left the imine without a charge.' },
      slips: [{ payload: { arrows: proton('a.N1', 'h.O1h1', 'h.O1') } }, { payload: { arrows: push('a.N1', 'a.C2', 'a.O1') } }, { step: 1, payload: { arrows: [{ from: 'a.C2-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'nitrogen', title: 'No Hydrogen on Nitrogen', kind: 'arrows',
      mols: { a: 'C1CCCC1=[N+](C)C', b: 'CNC' }, place: { b: { atom: 'b.N1', to: 'a.C4h1' } },
      prompt: 'Water has left, but this nitrogen has no hydrogen to give up. Draw the arrows by which a base removes the charge from this ion.',
      answer: { steps: [[{ from: 'b.N1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C4-a.C5' }, { from: 'a.C5-a.N1', to: 'a.N1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'b.N1:lp' && a.to === 'a.C5'), msg: 'That puts a second nitrogen on the carbon, and the charge would only move to that nitrogen. Let the pair act as a base.' },
        { when: p => p.arrows.some(a => /^a\.C[67]h/.test(a.to)), msg: 'That would leave a pair on a carbon beside nitrogen, and nitrogen has four bonds already, so the pair could go no further.' },
        { when: p => p.arrows.some(a => /^a\.C[23]h/.test(a.to)), msg: 'That hydrogen is two carbons away from the double bond, so its pair cannot reach it.' },
        { when: lonely(/h\d+$/), msg: TWOH },
        { when: p => p.arrows.length === 2 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'Follow each pair to its end. After those two arrows, count the bonds on every carbon and the charge on nitrogen.' }
      ],
      hints: ['Look at the carbons next to the double bond.', 'Compare this with the last step of an elimination, where a carbocation lost a proton from the carbon next door.', 'The pair that held the hydrogen becomes a double bond, shifting another electron pair on to nitrogen.'],
      reward: { text: 'With no hydrogen on nitrogen, the proton came from the carbon next door. The product has a double bond between two carbons, beside nitrogen.' },
      slips: [{ payload: { arrows: [{ from: 'b.N1:lp', to: 'a.C5' }, { from: 'a.C5-a.N1', to: 'a.N1' }] } }, { payload: { arrows: [{ from: 'b.N1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C4' }] } }, { payload: { arrows: [{ from: 'b.N1:lp', to: 'a.C4h1' }] } }]
    },
    {
      idea: 'adds', title: 'Work Backward', kind: 'choice', view: 'drawing', cloud: false,
      mols: { a: 'CCC(C)(O)CCC' },
      prompt: 'This alcohol was made from a carbonyl and $\\ce{CH3CH2MgBr}$, with acid added at the end. Which carbonyl was it?',
      options: [
        { id: 'both', mols: { k: 'CCC(=O)CCC' } },
        { id: 'right', mols: { k: 'CC(=O)CCC' } },
        { id: 'short', mols: { k: 'CC(=O)CC' } },
        { id: 'ald', mols: { k: 'CCCC=O' } }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'both' }, msg: 'Add two carbons to that carbonyl carbon and it holds two groups of two carbons. Compare that with the drawing.' },
        { when: { choice: 'short' }, msg: 'Add two carbons to that carbonyl carbon and none of its groups is three carbons long. Compare that with the drawing.' },
        { when: { choice: 'ald' }, msg: 'That carbonyl carbon holds a hydrogen, and it keeps it. Check whether the carbon with $\\ce{OH}$ has one.' }
      ],
      hints: ['Look at the three groups on the carbon that holds $\\ce{OH}$.', 'Compare those three groups with the one that was joined to magnesium.', 'Take that group off the carbon, and make the $\\ce{OH}$ a carbonyl again.'],
      reward: { text: 'The Grignard reagent brought the group of two carbons. The other two groups were on the carbonyl carbon from the start.' },
      slips: [{ payload: { choice: 'both' } }, { payload: { choice: 'short' } }, { payload: { choice: 'ald' } }]
    }
  ]
};
