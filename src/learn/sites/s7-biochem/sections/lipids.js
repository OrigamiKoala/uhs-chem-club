/**
 * Section 4, Fats and Membranes. Melting points in degrees Celsius: 20:0 76, 20:4 -49, 18:0 70, 18:1 trans 45, 18:1 cis 13, 18:2 -5 (Lehninger, 8th
 * ed., Table 10-1; CRC Handbook for the trans acid and 20:1, 23). How fast molecules cross a bilayer, from 10^-4 cm/s for indole down to less than
 * 10^-11 for an ion: Lehninger ch. 11; Walter and Gutknecht, J. Membr. Biol. 1986, 90, 207. Only the order is asked. Mirror forms and E/Z were
 * checked in RDKit.
 */
import { straight } from '../../../chamber/chain.js';

const M = s => `$\\smiles{${s}}$`; const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const D = 'drawing';

export default {
  id: 'lipids',
  stages: [
    {
      idea: 'esters', title: 'Taking a Fat Apart', kind: 'pick', touch: ['bond'], view: D,
      lead: [
        { text: `A fat is a **triglyceride**: three carbon chains, each held as an ester, ${M('*C(=O)O*')}, on one small molecule with three $\\ce{OH}$ groups.`, mols: { a: 'OCC(O)CO' }, view: D },
        { text: 'When hydroxide breaks an ester, it attacks the carbonyl carbon. The bond that breaks is the one from that carbon to the oxygen that carries the other group.', mols: { a: 'CC(=O)OCC' }, view: D, mark: ['a.C2-a.O2'] }
      ],
      mols: { a: 'CCCC(=O)OCC(OC(=O)CCC)COC(=O)CCC' },
      prompt: 'Hydroxide frees all three chains of this triglyceride. Mark every bond that breaks.',
      answer: { sites: ['a.C4-a.O2', 'a.C7-a.O3', 'a.C12-a.O5'] },
      misses: [
        { when: has(['a.O2-a.C5', 'a.C6-a.O3', 'a.C11-a.O5']), msg: 'You marked a bond on the far side of an oxygen. The carbon there is no carbonyl, so hydroxide does not attack it.' },
        { when: has(['a.C4-a.O1', 'a.C7-a.O4', 'a.C12-a.O6']), msg: 'A C=O bond opens during the attack, but it forms again when the leaving group goes.' }
      ],
      hints: ['Look for the three carbonyl carbons.', 'Compare the two oxygens on each of them.', 'The bond to the oxygen that also holds the middle of the molecule is the one that breaks.'],
      reward: { text: 'Three esters broke, each between the carbonyl carbon and the oxygen. That leaves three chains and a small molecule with three $\\ce{OH}$ groups.' },
      slips: [{ payload: { sites: ['a.O2-a.C5', 'a.C6-a.O3', 'a.C11-a.O5'] } }, { payload: { sites: ['a.C4-a.O1', 'a.C4-a.O2'] } }, { payload: { sites: ['a.C4-a.O2'] } }]
    },
    {
      idea: 'esters', title: 'Making Soap', kind: 'arrows',
      mols: { e: 'CCCC(=O)OCC(O)CO', h: '[OH-]' }, place: { h: { atom: 'h.O1', to: 'e.C4' } }, cloud: false,
      prompt: 'Hydroxide frees the last chain of a fat. Draw the attack, the loss of the leaving group, and the proton transfer.',
      answer: { steps: [[{ from: 'h.O1:lp', to: 'e.C4' }, { from: 'e.C4-e.O1', to: 'e.O1' }], [{ from: 'e.O1:lp', to: 'e.C4-e.O1' }, { from: 'e.C4-e.O2', to: 'e.O2' }], [{ from: 'e.O2:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }]] },
      misses: [
        { when: p => to(p, /^e\.C5$/), msg: 'That carbon is electron-poor too, but the carbonyl carbon can take a pair without losing a group first, so it reacts much faster.' },
        { when: { step: 1, from: 'h.O1-e.C4' }, msg: 'That sends hydroxide away again, and nothing has changed. The other leaving group is the one that frees the chain.' },
        { when: p => p.arrows.length === 1 && to(p, /^e\.C4$/), msg: 'The carbonyl carbon would have five bonds. One of the pairs it shares with oxygen has to move.' },
        { when: { step: 2, to: 'e.O3h1' }, msg: 'That proton is held much more tightly than the one on the acid.' }
      ],
      hints: ['Look for the most electron-poor carbon.', 'In the second step the carbonyl forms again, so compare the groups that could leave.', 'In the last step a strong base stands beside a carboxylic acid.'],
      reward: { text: 'Attack, collapse, and then the acid gave up its proton. Its anion holds the proton too weakly to give it back, so the reaction does not reverse.' },
      slips: [{ payload: { arrows: [{ from: 'h.O1:lp', to: 'e.C5' }, { from: 'e.C5-e.O2', to: 'e.O2' }] } }, { payload: { arrows: [{ from: 'h.O1:lp', to: 'e.C4' }] } }, { step: 1, payload: { arrows: [{ from: 'e.O1:lp', to: 'e.C4-e.O1' }, { from: 'h.O1-e.C4', to: 'h.O1' }] } }]
    },
    {
      idea: 'esters', title: 'Two Bonds Go First', kind: 'pick', touch: ['bond'], view: D,
      lead: [
        { text: 'In a **phospholipid**, two chains are held as esters. The third oxygen holds a phosphate, which has a negative charge and often a second, small group.', mols: { a: 'OCC(O)COP(=O)([O-])O' }, view: D, mark: { 'a.P1': 'phosphate' } }
      ],
      mols: { a: 'CCCCC(=O)OC[C@H](COP(=O)([O-])OCC[NH3+])OC(=O)CCCC' },
      prompt: 'Cold, dilute hydroxide breaks two bonds of this phospholipid and leaves the others for later. Mark the two.',
      answer: { sites: ['a.C5-a.O2', 'a.C11-a.O7'] },
      misses: [
        { when: p => p.sites.some(s => /a\.P1/.test(s)), msg: 'Phosphorus stands among oxygens with a negative charge, and they push hydroxide away. That makes it react far more slowly.' },
        { when: has(['a.O2-a.C6', 'a.C7-a.O7']), msg: 'You marked a bond on the far side of the oxygen, where there is no carbonyl for hydroxide to attack.' }
      ],
      hints: ['Look for the atoms that hydroxide could attack: two carbons and one phosphorus.', 'Compare the charge on the oxygens around each of them.', 'Hydroxide is negative, so it reaches the neutral esters first.'],
      reward: { text: 'The two esters broke first. The negative oxygens round phosphorus keep hydroxide away, so the phosphate holds much longer.' },
      slips: [{ payload: { sites: ['a.P1-a.O3', 'a.P1-a.O6'] } }, { payload: { sites: ['a.O2-a.C6', 'a.C7-a.O7'] } }]
    },
    {
      idea: 'link', title: 'A Sugar on a Fat', kind: 'pick', touch: ['bond'], one: true, view: D,
      mols: { a: '[C@H](COC(=O)CCC)(OC(CCC)=O)CO[C@H]1[C@H](O)[C@@H](O)[C@@H](O)[C@H](O1)CO' },
      prompt: 'Green leaves are full of this molecule, with longer chains. Mark its glycosidic bond.',
      answer: { sites: ['a.O5-a.C12'] },
      misses: [
        { when: has(['a.C11-a.O5']), msg: 'That bond is on the other side of the same oxygen. The carbon there holds only one oxygen.' },
        { when: has(['a.O1-a.C3', 'a.O3-a.C7']), msg: 'That carbon holds two oxygens, but it is a carbonyl carbon, so the bond is part of an ester.' },
        { when: has(['a.C12-a.O9', 'a.C16-a.O9']), msg: 'That bond is part of the ring. It does not join the sugar to anything else.' }
      ],
      hints: ['Look for the ring that has an oxygen in it.', 'Find the carbon of that ring that holds two oxygens.', 'One of those oxygens closes the ring, and the other leads out of the sugar.'],
      reward: { text: 'The old carbonyl carbon of the sugar holds the oxygen of the fat, just as it holds another sugar in starch.' },
      slips: [{ payload: { sites: ['a.C11-a.O5'] } }, { payload: { sites: ['a.O1-a.C3'] } }, { payload: { sites: ['a.C12-a.O9'] } }]
    },
    {
      idea: 'pack', title: 'Where the Chain Bends', kind: 'pick', touch: ['bond'], one: true, view: D,
      lead: [
        { text: 'The chains of a fat lie side by side, held by weak attractions along their whole length. Straight chains lie closest, so it takes a higher temperature to melt them.', mols: { a: straight('CCCCCCCC'), b: straight('CCCCCCCC') }, view: D, stack: true },
        { text: 'A cis double bond bends a chain, and its neighbors cannot lie close. A trans double bond leaves the chain nearly straight.', mols: { a: straight('CCC/C=C\\CCC'), b: straight('CCC/C=C/CCC') }, view: D, stack: true, tags: { a: 'cis', b: 'trans' } }
      ],
      mols: { a: straight('CCCCCC/C=C/C=C\\CCCCCCCC(=O)O') },
      prompt: 'Butter contains a little of this acid. Mark the double bond that keeps its neighbors from lying close.',
      answer: { sites: ['a.C9-a.C10'] },
      misses: [
        { when: has(['a.C7-a.C8']), msg: 'Follow the chain through that one: it goes on in the direction it came from. It is trans.' },
        { when: p => p.sites.some(s => /a\.O/.test(s)), msg: 'The acid is at the end of the chain, so it does not bend it. Look at the double bonds between carbons.' }
      ],
      hints: ['Look at the two double bonds between carbons.', 'Compare how the chain goes on after each one, in the same direction or in a new one.', 'The chain leaves a cis double bond on the side it came in on.'],
      reward: { text: 'The chain leaves that double bond on the side it came in on, so it bends there. The other one is trans and keeps it straight.' },
      slips: [{ payload: { sites: ['a.C7-a.C8'] } }, { payload: { sites: ['a.C18-a.O1'] } }]
    },
    {
      idea: 'pack', title: 'Still Liquid in the Cold', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      mols: { a: straight('CCCCCCCC/C=C\\CCCCCCCCCC(=O)O'), b: straight('CCCCC/C=C\\C/C=C\\C/C=C\\C/C=C\\CCCC(=O)O'), c: straight('CCCCCCCCCCCCCCCCCCCC(=O)O') }, tagsAfter: { a: '23 °C', b: '−49 °C', c: '76 °C' },
      prompt: 'Each of these acids has 20 carbons. Which one is still a liquid at $-20\\ ^\\circ\\mathrm{C}$?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'That chain has one bend. Another has more, so its neighbors lie even farther apart.' },
        { when: has(['c.C1']), msg: 'That chain has no double bond at all, so it lies straight against its neighbors and melts highest.' }
      ],
      hints: ['Look at how many times each chain bends.', 'Compare how closely two copies of each chain could lie side by side.', 'The weaker the attraction between chains, the lower the melting point.'],
      reward: { text: 'Four cis double bonds keep its chains apart, so little energy is needed to melt it. The numbers are the three melting points.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'pack', title: 'From Hard Fat to Oil', kind: 'rank', touch: ['molecule'], view: D, stack: true,
      mols: { a: straight('CCCCCCCC/C=C\\CCCCCCCC(=O)O'), b: straight('CCCCCCCCCCCCCCCCCC(=O)O'), c: straight('CCCCC/C=C\\C/C=C\\CCCCCCCC(=O)O'), d: straight('CCCCCCCC/C=C/CCCCCCCC(=O)O') }, tagsAfter: { a: '13 °C', b: '70 °C', c: '−5 °C', d: '45 °C' },
      prompt: 'These four acids all have 18 carbons. Tap them in order, from the highest melting point to the lowest.',
      answer: { sites: ['b.C1', 'd.C1', 'a.C1', 'c.C1'], exact: true },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped bends twice, so its chains lie farthest apart. Start with the one that lies closest.' },
        { when: p => p.sites.indexOf('a.C1') < p.sites.indexOf('d.C1'), msg: 'Two of these have one double bond each. Look at which of the two bends the chain.' },
        { when: p => p.sites[0] === 'd.C1', msg: 'A trans double bond leaves the chain nearly straight, but still less even than a chain with no double bond.' }
      ],
      hints: ['Look for the chain with no double bond, then for the one with two.', 'Compare the two chains with one double bond: one is bent and one is not.', 'The more a chain bends, the lower it melts.'],
      reward: { text: 'No double bond, one trans, one cis, two cis. Each step keeps the chains farther apart and lowers the melting point.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'd.C1', 'c.C1'] } }, { payload: { sites: ['d.C1', 'b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'water', title: 'Lifting Oil Into Water', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      lead: [
        { text: 'Water molecules hydrogen-bond to one another and to charged groups, but not to carbon chains. So in water, long chains gather together and charged groups stay outside, facing the water.', mols: { a: straight('CCCCCCCCCCCCCCCC(=O)[O-]') }, view: D }
      ],
      mols: { a: straight('CCCCCCCCCCCC'), b: 'CCOS(=O)(=O)[O-]', c: 'CCCCCCCCCCCCOS(=O)(=O)[O-]', d: 'OCC(O)CO' },
      prompt: 'Which of these can surround a drop of oil and keep it spread out in water?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'That chain mixes with the oil, but nothing on it is attracted to the water outside.' },
        { when: has(['b.C1']), msg: 'That one has a charge for the water, but its chain is too short to stay in the oil.' },
        { when: has(['d.O1']), msg: 'That one hydrogen-bonds with water all along its length, so it stays in the water and leaves the oil alone.' }
      ],
      hints: ['Look for a part that belongs in oil and a part that belongs in water.', 'Compare the length of the carbon chains and where the charges are.', 'One molecule has to reach into both, so it needs a long chain and a charged end.'],
      reward: { text: 'Its long chain sits in the oil and its charged end faces the water. A layer of them covers each drop.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.O1'] } }]
    },
    {
      idea: 'water', title: 'The Middle of a Membrane', kind: 'pick', touch: ['atom'], view: D,
      lead: [
        { text: 'With two chains side by side, phospholipids line up in two sheets. The chains of one sheet meet the chains of the other, and water stays outside both. This **bilayer** is the wall of a cell.', mols: { a: 'CCCCCC(=O)OCC(COP(=O)([O-])OCC[NH3+])OC(=O)CCCCC' }, view: D }
      ],
      mols: { a: 'CCCCCCCC(=O)OC[C@H](COP(=O)([O-])OCC[N+](C)(C)C)OC(=O)CCCCCCC' },
      prompt: 'This molecule is part of a bilayer. Mark its two carbons that lie closest to the middle of it.',
      answer: { sites: ['a.C1', 'a.C24'] },
      misses: [
        { when: has(['a.C14', 'a.C15', 'a.C16']), msg: 'Those carbons are at an end too, but they sit on a nitrogen with a positive charge, which faces the water.' },
        { when: has(['a.C9', 'a.C10', 'a.C11']), msg: 'That carbon is between the chains and the phosphate, near the surface.' },
        { when: has(['a.C8', 'a.C17']), msg: 'The chains begin at those carbons. They point away from the water from there.' }
      ],
      hints: ['Look for the part of the molecule that faces the water.', 'Compare how far each end of the molecule is from its charges.', 'The two sheets meet where the chains end.'],
      reward: { text: 'The ends of both chains meet the chains of the other sheet. The charged groups are on the two surfaces.' },
      slips: [{ payload: { sites: ['a.C14', 'a.C15'] } }, { payload: { sites: ['a.C8', 'a.C17'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'water', title: 'Who Gets Through', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      mols: { a: 'O[C@@H]1O[C@H](CO)[C@@H](O)[C@H](O)[C@H]1O', b: 'C1=CC=C2C(=C1)C=CN2', c: 'O[C@@H]1O[C@H](COP(=O)([O-])[O-])[C@@H](O)[C@H](O)[C@H]1O', d: 'OCC(O)CO' },
      prompt: 'Tap these molecules in the order in which they would cross the middle of a bilayer, fastest first.',
      answer: { sites: ['b.C1', 'd.O1', 'a.O1', 'c.O1'] },
      misses: [
        { when: { first: 'c.O1' }, msg: 'The first one you tapped has two negative charges. It would have to leave the water that surrounds them.' },
        { when: p => p.sites.indexOf('c.O1') < p.sites.indexOf('a.O1'), msg: 'Two of these have the same ring of sugar. Look at what one of them carries that the other does not.' },
        { when: p => p.sites.indexOf('a.O1') < p.sites.indexOf('d.O1'), msg: 'Count the $\\ce{OH}$ groups. Every one of them has to give up its hydrogen bonds to water on the way in.' },
        { when: p => p.sites[0] !== 'b.C1', msg: 'One of these molecules has almost nothing that holds it in water. It should come first.' }
      ],
      hints: ['Look for charges first, then for groups that hydrogen-bond with water.', 'Compare the number of hydrogen bonds to water that each one would have to give up.', 'The middle of a bilayer is made of carbon chains, so a molecule must enter it without water.'],
      reward: { text: 'One N–H, three $\\ce{OH}$ groups, five, and then two full charges. The more a molecule is held by water, the slower it crosses.' },
      slips: [{ payload: { sites: ['c.O1', 'a.O1', 'd.O1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'd.O1', 'c.O1', 'a.O1'] } }, { payload: { sites: ['b.C1', 'a.O1', 'd.O1', 'c.O1'] } }]
    }
  ]
};
