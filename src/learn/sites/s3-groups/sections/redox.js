/**
 * Section 4, Oxidation and Reduction. Chromium(VI) in acid water takes primary alcohols to acids and secondary ones to ketones, by way of a
 * chromate ester (Clayden, Organic Chemistry, ch. 9 and 23). Borohydride in an alcohol reduces aldehydes and ketones and leaves esters and
 * amides; AlH4- reduces them all (ch. 23). Cyanoborohydride reduces C=N+ in weak acid (ch. 11).
 */
const D = 'drawing';
const give = (x, h, via, c, o) => [{ from: `${x}-${h}`, to: c, via }, { from: `${c}-${o}`, to: o }];
const proton = (b, h, x) => [{ from: `${b}:lp`, to: h }, { from: `${x}-${h}`, to: x }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
const lonely = re => p => p.arrows.length === 1 && re.test(p.arrows[0].to);
const TWOH = 'Hydrogen would now have two bonds, and it can hold only one.';

export default {
  id: 'redox',
  stages: [
    {
      idea: 'countO', title: 'Four Steps on a Stair', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      lead: [
        { text: 'Oxygen pulls harder than carbon, so each bond to oxygen takes electrons from carbon. When a carbon gains bonds to oxygen, that is **oxidation**. A double bond counts as two.', mols: { m: 'CCC=O' }, cloud: false },
        { text: 'When a carbon loses bonds to oxygen and gains bonds to hydrogen, that is **reduction**. A ketone that becomes an alcohol is reduced.', mols: { m: 'CC(O)CC' }, cloud: false }
      ],
      mols: { a: 'CC=O', b: 'CC', c: 'CC(=O)O', d: 'CCO' },
      prompt: 'Tap these molecules in order, from the least oxidized to the most oxidized.',
      answer: { sites: ['b.C1', 'd.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has a carbon with three bonds to oxygen.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has a double bond to oxygen, which counts as two.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped has one bond to oxygen. Another molecule has none.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. For the others, count every bond from carbon to oxygen, with a double bond as two.' }
      ],
      hints: ['Look for oxygen in each molecule.', 'Compare how many bonds one carbon makes to oxygen in each.', 'Each further bond to oxygen is one step up.'],
      reward: { text: 'The end carbon has no bond to oxygen, then one, two and three. Each step up is an oxidation, and each step down is a reduction.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'd.C1', 'c.C1'] } }, { payload: { sites: ['d.C1', 'b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'countO', title: 'One Step Down', kind: 'choice', view: D, cloud: false,
      mols: { a: 'CCCC(=O)O' },
      prompt: 'Which molecule is exactly one step of reduction away from this acid?',
      options: [{ id: 'ester', mols: { m: 'CCCC(=O)OC' } }, { id: 'alc', mols: { m: 'CCCCO' } }, { id: 'ald', mols: { m: 'CCCC=O' } }],
      answer: { choice: 'ald' },
      misses: [
        { when: { choice: 'ester' }, msg: 'Count the bonds from the carbonyl carbon to oxygen there. The number is the same as in the acid.' },
        { when: { choice: 'alc' }, msg: 'That is a reduction, but count how many bonds to oxygen the end carbon has lost.' }
      ],
      hints: ['Look at the carbon of the acid that holds oxygen.', 'Compare the number of its bonds to oxygen in each drawing.', 'One step down is one bond to oxygen fewer, and one bond to hydrogen more.'],
      reward: { text: 'The acid carbon has three bonds to oxygen and the aldehyde carbon has two. The ester still has three, and the alcohol has only one.' },
      slips: [{ payload: { choice: 'ester' } }, { payload: { choice: 'alc' } }]
    },
    {
      idea: 'countO', title: 'Same Level, Different Look', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'COC(OC)CCC(=O)CO' },
      prompt: 'Which two carbons are at the same level of oxidation as the carbon of an aldehyde?',
      answer: { sites: ['a.C2', 'a.C6'] },
      misses: [
        { when: p => p.sites.some(s => ['a.C1', 'a.C3', 'a.C7'].includes(s)), msg: 'One carbon you marked has a single bond to one oxygen. That is the level of an alcohol.' },
        { when: p => p.sites.some(s => ['a.C4', 'a.C5'].includes(s)), msg: 'One carbon you marked has no bond to oxygen at all.' },
        { when: p => p.sites.some(s => /^a\.O/.test(s)), msg: 'You marked an oxygen. The question asks for carbons.' },
        { when: p => p.sites.length < 2, msg: 'That one is right. There is one more, and it need not have a double bond.' }
      ],
      hints: ['Look at every carbon that is joined to oxygen.', 'Compare the number of bonds each makes to oxygen, not their kind.', 'The carbon of an aldehyde has two bonds to oxygen, and two single bonds count the same as one double bond.'],
      reward: { text: 'The ketone carbon has one double bond to oxygen, and the acetal carbon has two single bonds. Making an acetal is therefore neither oxidation nor reduction.' },
      slips: [{ payload: { sites: ['a.C6', 'a.C7'] } }, { payload: { sites: ['a.C6'] } }, { payload: { sites: ['a.C6', 'a.C5'] } }]
    },
    {
      idea: 'limit', title: 'The Step That Oxidizes', kind: 'arrows', cloud: false,
      lead: [
        { text: 'To oxidize a carbon, something else has to take its electrons. Chromium in $\\ce{CrO3}$ does so, because the oxygens around it leave it very short of them.', mols: { m: 'O=[Cr](=O)=O' } },
        { text: 'The oxygen of an alcohol first joins to chromium, and the alcohol\'s proton is lost. The bond from oxygen to chromium is now ready to break.', mols: { m: 'CCO[Cr](=O)(=O)O' }, cloud: false }
      ],
      mols: { a: 'CC(C)O[Cr](=O)(=O)O', b: 'O' }, place: { b: { atom: 'b.O1', to: 'a.C2h1' } },
      prompt: 'Water takes a proton, a ketone forms, and chromium keeps a pair, all in one step. Draw the arrows.',
      answer: { steps: [[{ from: 'b.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2-a.O1' }, { from: 'a.O1-a.Cr1', to: 'a.Cr1' }]] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C[13]h/.test(a.to)), msg: 'That hydrogen is on a carbon next door, so its pair cannot make the double bond to oxygen.' },
        { when: p => p.arrows.some(a => /^a\.O\d+h/.test(a.to)), msg: 'Taking that proton leaves the bond between carbon and oxygen as it was. The carbon has to gain a second bond to oxygen.' },
        { when: p => p.arrows.some(a => a.from === 'a.O1-a.Cr1' && a.to === 'a.O1'), msg: 'With that pair on oxygen, chromium would gain nothing. Chromium is the atom that takes electrons here.' },
        { when: lonely(/^a\.C2h1$/), msg: TWOH },
        { when: p => p.arrows.length === 2, msg: 'Two of the three pairs are drawn. After them, check the number of bonds on each atom.' }
      ],
      hints: ['Look at the carbon joined to the oxygen, and at what else it holds.', 'Compare this with a one-step elimination: a base takes a hydrogen, a double bond forms, and something leaves.', 'The pair that held the hydrogen becomes the second bond to oxygen, and the pair between oxygen and chromium goes to chromium.'],
      reward: { text: 'The carbon gave up a hydrogen and gained a second bond to oxygen, while chromium kept a pair. Without a hydrogen on that carbon, this step cannot happen.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2h1' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C1h1' }, { from: 'a.C1-a.C1h1', to: 'a.C1-a.C2' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2-a.O1' }] } }]
    },
    {
      idea: 'limit', title: 'How Far Can Each Go?', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      lead: [{ text: 'In acid water an aldehyde takes up a molecule of water, so its carbon holds two $\\ce{OH}$ groups and one hydrogen. It can then be oxidized like any other alcohol, to a carboxylic acid.', mols: { m: 'CCC(O)O' }, cloud: false }],
      mols: { a: 'CCC(C)(C)O', b: 'CC(C)CCO', c: 'CC(O)C(C)C' },
      prompt: 'Plenty of $\\ce{CrO3}$ in acid water is added to each isomer. Tap them from the one oxidized furthest to the one not oxidized at all.',
      answer: { sites: ['b.C1', 'c.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'In the first one you tapped, count the hydrogens on the carbon that holds $\\ce{OH}$.' },
        { when: { first: 'c.C1' }, msg: 'In the first one you tapped, one hydrogen sits on the carbon that holds $\\ce{OH}$. Another molecule has more there.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, count the hydrogens on the carbon that holds $\\ce{OH}$.' }
      ],
      hints: ['Look at the carbon that holds $\\ce{OH}$ in each.', 'Compare how many hydrogens it has.', 'Each oxidation takes one hydrogen off that carbon, so the number it starts with sets how many steps it can go.'],
      reward: { text: 'Two hydrogens allow two steps, to an acid. One allows a single step, to a ketone. With none, the alcohol stays as it is.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'limit', title: 'Two Alcohols at Once', kind: 'choice', view: D, cloud: false,
      mols: { a: 'OCCCC(C)O' },
      prompt: 'Plenty of $\\ce{CrO3}$ in acid water is added to this molecule. What is the product?',
      options: [
        { id: 'mild', mols: { m: 'O=CCCC(C)=O' } },
        { id: 'right', mols: { m: 'OC(=O)CCC(C)=O' } },
        { id: 'half', mols: { m: 'OC(=O)CCC(C)O' } },
        { id: 'both', mols: { m: 'OC(=O)CCCC(=O)O' } }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'mild' }, msg: 'In acid water an aldehyde does not last. Its carbon still has a hydrogen to lose.' },
        { when: { choice: 'half' }, msg: 'One alcohol is left over there, and its carbon still holds a hydrogen.' },
        { when: { choice: 'both' }, msg: 'To make an acid at that end, a bond between two carbons would have to break. Count the hydrogens on each carbon with $\\ce{OH}$.' }
      ],
      hints: ['Look at the two carbons that hold $\\ce{OH}$.', 'Compare how many hydrogens each has to lose.', 'Take each $\\ce{OH}$ by itself and carry it as far as its hydrogens allow.'],
      reward: { text: 'The end carbon had two hydrogens and became an acid. The other had one and became a ketone.' },
      slips: [{ payload: { choice: 'mild' } }, { payload: { choice: 'half' } }, { payload: { choice: 'both' } }]
    },
    {
      idea: 'hydrides', title: 'Strong and Mild', kind: 'pick', touch: ['molecule'], stack: true, cloud: false,
      lead: [
        { text: 'A hydrogen that carries the pair of its bond with it is called **hydride**, $\\ce{H-}$. $\\ce{BH4-}$ gives it up slowly, so it reduces only carbonyls that take a pair readily.', mols: { m: '[BH4-]' } },
        { text: 'Aluminum pulls on that pair even less than boron does. $\\ce{AlH4-}$ gives hydride up so readily that it reduces nearly every carbonyl.', mols: { m: '[AlH4-]' } },
        { text: 'In an ester or an amide, the atom beside the carbonyl carbon shares a lone pair with it. That lowers its energy, and it takes a new pair less readily than a ketone does.', mols: { m: 'CC(=O)OC' }, view: D, cloud: false, play: [push('m.O2', 'm.C2', 'm.O1')] }
      ],
      mols: { a: 'COC(=O)C1CCCC1', b: 'CC(=O)C1CCCC1', c: 'NC(=O)C1CCCC1', d: 'O=CC1CCCC1' },
      prompt: '$\\ce{AlH4-}$ reduces all four of these. Tap every one that $\\ce{BH4-}$ reduces too.',
      answer: { sites: ['b.C1', 'd.O1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'One molecule you marked has an oxygen beside its carbonyl carbon, and that oxygen shares a lone pair with it.' },
        { when: { site: 'c.N1' }, msg: 'One molecule you marked has a nitrogen beside its carbonyl carbon, and that nitrogen shares a lone pair with it.' },
        { when: p => p.sites.length < 2, msg: 'That one is right, but it is not the only one.' }
      ],
      hints: ['Look at what is joined to each carbonyl carbon besides the ring.', 'Compare which of those neighbors has a lone pair to share.', 'The mild reagent works only where nothing shares a pair with the carbonyl carbon.'],
      reward: { text: 'The ketone and the aldehyde have no neighbor that shares a lone pair, so slow hydride is enough for them. The ester and the amide need the strong reagent.' },
      slips: [{ payload: { sites: ['a.C1', 'b.C1', 'd.O1'] } }, { payload: { sites: ['d.O1'] } }, { payload: { sites: ['b.C1', 'c.N1'] } }]
    },
    {
      idea: 'nitrogen', title: 'Water Out, Hydride In', kind: 'arrows', cloud: false,
      lead: [{ text: '$\\ce{BH3CN-}$ gives up hydride even more slowly than $\\ce{BH4-}$. It lasts in weak acid, and it is quick only with a carbon that is very short of electrons.', mols: { m: '[BH3-]C#N' } }],
      mols: { a: 'CCCC(O)NC', h: 'CC(=O)O', b: '[BH3-]C#N' }, place: { h: { atom: 'h.O2h1', to: 'a.O1' }, b: { atom: 'b.B1', aside: true } },
      prompt: 'An amine has added to an aldehyde. Weak acid gives a proton, water leaves, and hydride adds. Draw the three steps.',
      answer: { steps: [proton('a.O1', 'h.O2h1', 'h.O2'), push('a.N1', 'a.C4', 'a.O1'), give('b.B1', 'b.B1h1', 'b.B1h1', 'a.C4', 'a.N1')] },
      misses: [
        { when: { step: 0, from: 'a.N1:lp' }, msg: 'Nitrogen needs that pair for the next step. Put the proton where it will make water.' },
        { when: { step: 0, from: 'b.B1-b.B1h1' }, msg: 'That is the last step. Hydride adds after the carbon has a double bond to a positive nitrogen.' },
        { when: { step: 1, from: 'b.B1-b.B1h1' }, msg: 'This carbon still has four single bonds. Water has to leave first.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from === 'a.C4-a.O1', msg: 'Water can go, but that leaves the carbon short of a pair. Nitrogen can supply one in the same step.' },
        { when: { step: 2, from: 'a.N1-a.N1h1' }, msg: 'That would give an imine. The question asks for the step in which hydride adds.' },
        { when: lonely(/^a\.C4$/), msg: 'That carbon would now have five bonds. A second pair has to move off it in the same step.' },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look for the group that can leave as water, and for the pair that can push it out.', 'Compare the double bond from carbon to nitrogen with a carbonyl: which end takes a pair?', 'After water has gone, the carbon has a double bond to a positive nitrogen, and hydride adds to the carbon.'],
      reward: { text: 'The aldehyde\'s oxygen left as water, and a hydrogen took its place. The aldehyde and the small amine have become one larger amine.' },
      slips: [{ payload: { arrows: [{ from: 'a.N1:lp', to: 'h.O2h1' }, { from: 'h.O2-h.O2h1', to: 'h.O2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.C4-a.O1', to: 'a.O1' }] } }, { step: 2, payload: { arrows: [{ from: 'b.B1-b.B1h1', to: 'a.C4' }] } }]
    },
    {
      idea: 'hydrides', title: 'One Molecule, Two Flasks', kind: 'rank', touch: ['molecule'], view: D, stack: true, cloud: false,
      mols: { s: 'O=C1CCCC(C(=O)OC)C1', a: 'OC1CCCC(CO)C1', b: 'O=C1CCCC(CO)C1', c: 'OC1CCCC(C(=O)OC)C1' }, tags: { s: 'start' },
      prompt: '$\\ce{BH4-}$ goes into one flask of the start, and $\\ce{AlH4-}$ into another. Tap the product from $\\ce{BH4-}$, then the product from $\\ce{AlH4-}$.',
      answer: { sites: ['c.O1', 'a.O1'] },
      misses: [
        { when: { first: 's.O1' }, msg: 'That is the molecule you began with. $\\ce{BH4-}$ does reduce one of its two groups.' },
        { when: { first: 'a.O1' }, msg: 'In the first one you tapped, both groups have been reduced. Look at what sits beside each carbonyl carbon of the start.' },
        { when: { first: 'b.O1' }, msg: 'In the first one you tapped, the ester has been reduced and the ketone is left. Which of the two takes a pair more readily?' },
        { when: { first: 'c.O1' }, msg: 'The first one is right. $\\ce{AlH4-}$ reduces nearly every carbonyl, so check what it should leave behind.' }
      ],
      hints: ['Look at the two carbonyls of the start, and name the group each belongs to.', 'Compare how readily each takes a pair.', 'Work out what the mild reagent can do, and then what is left for the strong one to do besides.'],
      reward: { text: 'The mild reagent reduced only the ketone. The strong one reduced both, and the ester lost its $\\ce{OCH3}$ and became an alcohol.' },
      slips: [{ payload: { sites: ['a.O1', 'c.O1'] } }, { payload: { sites: ['b.O1', 'a.O1'] } }, { payload: { sites: ['c.O1', 'b.O1'] } }]
    }
  ]
};
