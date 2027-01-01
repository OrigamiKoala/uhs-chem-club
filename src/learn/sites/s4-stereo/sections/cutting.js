/**
 * Section 8, Alkynes and Cutting Double Bonds. pKa: hydrogen on a triple bond 25, ammonia 38 (Clayden, 2nd ed., ch. 8). Ozone with a mild or an oxidizing
 * finish: Clayden ch. 19. Periodate cuts between two OH groups: ch. 24. Heats of formation of the C4H6 gases, kJ/mol (NIST WebBook): buta-1,3-diene 109, but-2-yne 145,
 * but-1-yne 165, bicyclobutane 217, so burning them gives about 2541, 2577, 2597 and 2649 kJ/mol with liquid water.
 */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));

export default {
  id: 'cutting',
  stages: [
    {
      idea: 'triple', title: 'Stop Halfway', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      lead: [
        { text: 'A molecule with a triple bond between carbons is an **alkyne**. Hydrogen on a metal would take it all the way to single bonds. On a metal that has been partly poisoned, it stops at the double bond, with both hydrogens on one side.', mols: { a: 'CCCC#CC' } },
        { text: 'Sodium in liquid ammonia adds two hydrogens as well, but one at a time. They end up on opposite sides. So two reagents give the two forms of one alkene.', mols: { a: 'CCC/C=C\\C', b: 'CCC/C=C/C' }, view: D, stack: true, tags: { a: 'hydrogen, poisoned metal', b: 'sodium, ammonia' } }
      ],
      mols: { a: 'OCC/C=C/CC', b: 'OCC/C=C\\CC', c: 'OCCCCCC', d: 'OCCC#CCC' },
      tags: { d: 'start' },
      prompt: 'Sodium in liquid ammonia reacts with the alkyne at the bottom. Which of the others does it become?',
      answer: { sites: ['a.O1'], exact: true },
      misses: [
        { when: has(['b.O1']), msg: 'There the two halves of the chain are on the same side, so both hydrogens are on the other. That is how a metal surface delivers them.' },
        { when: has(['c.O1']), msg: 'That has lost both pi bonds. A plain metal and plenty of hydrogen would do that.' },
        { when: has(['d.O1']), msg: 'That is the start itself. Two hydrogens have to be added.' }
      ],
      hints: ['Look at which side of each double bond the two halves of the chain are on.', 'Compare the two ways of adding hydrogen on the lesson cards.', 'Hydrogens on opposite sides leave the two halves of the chain on opposite sides as well.'],
      reward: { text: 'The hydrogens were added to opposite sides, so this is the E form. The same alkyne with hydrogen on a poisoned metal gives the Z form.' },
      slips: [{ payload: { sites: ['b.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'triple', title: 'Water on a Triple Bond', kind: 'pick', touch: ['atom'], one: true, view: D,
      lead: [{ text: 'With acid and a mercury salt, water adds to one pi bond of an alkyne. Hydrogen joins the end that holds more hydrogens, as with an alkene. That leaves an $\\ce{OH}$ on a double bond, an enol, and it turns into a ketone.', mols: { a: 'CC#C', b: 'CC(O)=C', c: 'CC(C)=O' }, view: D, stack: true }],
      mols: { a: 'C#CCC1CCCCC1' }, after: { mols: { a: 'CC(=O)CC1CCCCC1' }, view: D },
      prompt: 'Water adds to this alkyne. Which carbon belongs to a carbonyl at the end?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: has(['a.C1']), msg: 'That end takes the hydrogen. With $\\ce{OH}$ there instead, the charge in between would have had only one carbon beside it.' },
        { when: has(['a.C3']), msg: 'That carbon is beside the triple bond, not part of it, so nothing adds to it.' },
        { when: p => p.sites.length === 1, msg: 'That carbon is in the ring, and no pi bond reaches it.' }
      ],
      hints: ['Look at the two carbons of the triple bond, and count the hydrogens on each.', 'Compare this with water and an alkene: which end takes the hydrogen?', 'The oxygen joins the other end, and it stays there when the enol changes into its carbonyl form.'],
      reward: { text: 'The product is a ketone with a $\\ce{CH3}$ at the end. An alkyne at the end of a chain always gives this kind of ketone with water and acid.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'triple', title: 'Make the Chain Longer', kind: 'arrows',
      lead: [{ text: 'A carbon of a triple bond is sp, so its electrons are held close to the nucleus. A hydrogen on it is acidic for one on carbon, with a $\\mathrm{p}K_a$ of 25. The ion $\\ce{NH2-}$ can take it, since ammonia\'s is 38.', mols: { a: 'CC#[C-]' } }],
      mols: { a: 'CCC#C', n: '[NH2-]', r: 'CCBr' }, place: { n: { atom: 'n.N1', to: 'a.C4h1' }, r: { aside: true } },
      prompt: 'Draw two steps: the base takes the acidic proton, and the new ion displaces bromide.',
      answer: { steps: [[{ from: 'n.N1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C4' }], [{ from: 'a.C4:lp', to: 'r.C2' }, { from: 'r.C2-r.Br1', to: 'r.Br1' }]] },
      misses: [
        { when: { step: 0, to: 'a.C2h1' }, msg: 'That hydrogen is on a carbon with four single bonds. Its pair would be held much more loosely than one on an sp carbon.' },
        { when: p => p.arrows.some(a => a.from === 'n.N1:lp' && /^a\.C[34]$/.test(a.to)), msg: 'The triple bond is rich in electrons itself, so a nucleophile has no reason to go there. Look at the hydrogen on its end.' },
        { when: p => p.arrows.some(a => a.from === 'a.C4:lp' && a.to === 'r.Br1'), msg: 'The bond is polar toward bromine, so the carbon is the end short of electrons. Attack there, from behind.' },
        { when: p => p.arrows.length === 1, msg: 'One pair arrives there, so another has to leave. Show which bond gives way.' }
      ],
      hints: ['Look for the hydrogen joined to a carbon with a triple bond.', 'Once it has gone, that carbon has a lone pair and a charge.', 'The second step is an $S_N2$ reaction, with this carbon as the nucleophile.'],
      reward: { text: 'The chain is two carbons longer, and the triple bond is still there. It can now be stopped at either alkene or turned into a ketone.' },
      slips: [{ payload: { arrows: [{ from: 'n.N1:lp', to: 'a.C4h1' }] } }, { payload: { arrows: [{ from: 'n.N1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.C4:lp', to: 'r.Br1' }, { from: 'r.C2-r.Br1', to: 'r.C2' }] } }]
    },
    {
      idea: 'triple', title: 'Which Side Was Joined Last?', kind: 'pick', touch: ['bond'], one: true, view: D,
      mols: { a: 'CC(C)C#CCCC' },
      prompt: 'This alkyne is made from a shorter one, a strong base and a bromide. Tap the bond that forms with the fewest side products.',
      answer: { sites: ['a.C5-a.C6'] },
      misses: [
        { when: has(['a.C2-a.C4']), msg: 'That would need a bromide with two carbons beside the one attacked. A strong base mostly takes a hydrogen from such a molecule and leaves an alkene.' },
        { when: has(['a.C4-a.C5']), msg: 'That is the triple bond. It is there from the start, in the shorter alkyne.' },
        { when: p => p.sites.length === 1, msg: 'That bond touches no carbon of the triple bond. The ion attacks with an sp carbon.' }
      ],
      hints: ['Look at the two bonds that join the triple bond to the rest.', 'For each, work out the bromide that would be needed.', 'Compare how crowded the two bromides are, and recall when E2 takes over from $S_N2$.'],
      reward: { text: 'The bromide for this bond has its bromine on an end carbon, so $S_N2$ wins. The other bond would need a branched one, and elimination would win.' },
      slips: [{ payload: { sites: ['a.C2-a.C4'] } }, { payload: { sites: ['a.C4-a.C5'] } }, { payload: { sites: ['a.C6-a.C7'] } }]
    },
    {
      idea: 'sides', title: 'One Oxygen Across', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      lead: [{ text: 'An acid with one oxygen too many, $\\smiles{*C(=O)OO}$, gives that oxygen to an alkene. Both new bonds form in one step and on one face, so the alkene becomes an epoxide and its groups stay where they were.', mols: { a: 'C1CCC2OC2C1', b: 'CC(=O)OO' }, view: D, stack: true }],
      mols: { a: 'CC/C=C\\C', b: 'CC(C)=CC', c: 'CC/C=C/C', d: 'CCCC=C' }, after: { mols: { a: 'CC[C@@H]1O[C@H]1C' }, view: D },
      prompt: 'Which of these alkenes gives an epoxide whose two carbon groups are on opposite sides of the ring of three?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['a.C1']), msg: 'In that one both carbon groups are on one side of the double bond, and the reaction keeps them there.' },
        { when: has(['b.C1']), msg: 'That one has two carbon groups on one carbon and one on the other, three in all.' },
        { when: has(['d.C1']), msg: 'That double bond is at the end of the chain, so its epoxide has only one carbon group.' }
      ],
      hints: ['Look for the alkenes with one carbon group at each end of the double bond.', 'Compare the sides on which those groups stand.', 'Both bonds to oxygen form on one face, so opposite groups stay opposite.'],
      reward: { text: 'The E alkene keeps its shape in the epoxide. Oxygen can come from either face, so the product is a pair of enantiomers.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'cut', title: 'Ozone Cuts a Ring Open', kind: 'sketch', from: 'the start',
      lead: [
        { text: 'Ozone, $\\ce{O3}$, cuts a C=C completely. Each of its two carbons ends with a double bond to oxygen. This is **ozonolysis**. Zinc or $\\ce{(CH3)2S}$ at the end leaves aldehydes as they are.', mols: { a: 'CC=C(C)C', b: 'CC=O', c: 'CC(C)=O' }, view: D, stack: true, tags: { a: 'before', b: 'after' } },
        { text: 'With $\\ce{H2O2}$ at the end instead, every aldehyde is oxidized to a carboxylic acid. Ketones stay ketones, because their carbonyl carbon has no hydrogen.', mols: { b: 'CC(=O)O', c: 'CC(C)=O' }, view: D, stack: true }
      ],
      prompt: 'Ozone, then $\\ce{H2O2}$, acts on $\\smiles{CC1=CCCCC1}$. Draw the one molecule that forms.',
      answer: { smiles: 'CC(=O)CCCCC(=O)O' },
      misses: [
        { when: p => ['CC(=O)CCCCC=O', 'O=CCCCCC(C)=O'].includes(p.smiles), msg: 'The ring is cut in the right place. But with $\\ce{H2O2}$ at the end, an aldehyde does not stay an aldehyde.' },
        { when: p => /\d/.test(p.smiles || ''), msg: 'Your drawing still has a ring. The cut goes through a bond of the ring, so the ring opens.' },
        { when: p => p.smiles && p.smiles.replace(/[^C]/g, '').length < 7, msg: 'You have lost carbons. Both halves of the double bond are still held together by the rest of the ring.' }
      ],
      hints: ['Draw the seven carbons first, as a chain with the cut ends at the two far sides.', 'Give each cut carbon a double bond to oxygen.', 'Then check each cut end for a hydrogen, and see what $\\ce{H2O2}$ does there.'],
      reward: { text: 'The ring opened into one chain. The cut carbon with the $\\ce{CH3}$ became a ketone. The one with a hydrogen passed through an aldehyde to an acid.' },
      slips: [{ payload: { smiles: 'CC(=O)CCCCC=O' } }, { payload: { smiles: 'CC(=O)CCCC(=O)O' } }, { payload: { smiles: 'OC(=O)CCCCC(=O)O' } }]
    },
    {
      idea: 'cut', title: 'Put the Pieces Back', kind: 'sketch', from: 'the pieces',
      prompt: 'Ozone, then zinc, turned an alkene into one $\\smiles{O=CCCC=O}$ and two $\\smiles{CC(C)=O}$. Draw the alkene.',
      answer: { smiles: 'CC(C)=CCCC=C(C)C' },
      misses: [
        { when: p => /O/.test(p.smiles || ''), msg: 'Your drawing still has oxygen. All of it came from the ozone.' },
        { when: p => p.smiles === 'CC(C)=CCCC', msg: 'That uses only one of the two smaller pieces. The middle piece has two cut ends.' }
      ],
      hints: ['Count the carbons in all three pieces together.', 'Every C=O in the pieces was one end of a C=C.', 'Take the oxygens off, and join each end of the middle piece to one of the others.'],
      reward: { text: 'Two double bonds were cut, which gave four carbonyls. Before anyone had NMR, chemists found where a double bond was in just this way.' },
      slips: [{ payload: { smiles: 'CC(C)=CCCC' } }, { payload: { smiles: 'CC(C)=CCC=C(C)C' } }, { payload: { smiles: 'CC(C)CCCCC(C)C' } }]
    },
    {
      idea: 'cut', title: 'Two Neighbors With OH', kind: 'pick', touch: ['bond'], one: true, view: D,
      lead: [{ text: 'The ion $\\ce{IO4-}$ cuts the bond between two carbons if each of them holds an $\\ce{OH}$. Both carbons end as carbonyls. So an alkene can be cut in two steps: first two $\\ce{OH}$ groups go on, then this ion cuts between them.', mols: { a: 'CC(O)C(C)(C)O', b: 'CC=O', c: 'CC(C)=O' }, view: D, stack: true }],
      mols: { a: 'OCCC(O)C(O)C1CCC(O)C1' }, after: { mols: { a: 'OCCC=O', b: 'O=CC1CCC(O)C1' }, view: D, stack: true },
      prompt: 'Which bond of this molecule does $\\ce{IO4-}$ cut?',
      answer: { sites: ['a.C3-a.C4'] },
      misses: [
        { when: has(['a.C4-a.C5', 'a.C2-a.C3', 'a.C1-a.C2']), msg: 'Only one end of that bond holds an $\\ce{OH}$. Both ends need one.' },
        { when: p => /O/.test(p.sites[0]), msg: 'That bond joins carbon to oxygen. The cut goes between two carbons.' },
        { when: p => p.sites.length === 1, msg: 'That bond is in the ring, and at most one of its ends holds an $\\ce{OH}$.' }
      ],
      hints: ['Find every carbon that holds an $\\ce{OH}$.', 'Compare them in pairs, and look for two that are joined to each other.', 'The cut goes through the bond between that pair.'],
      reward: { text: 'Only these two neighbors both hold an $\\ce{OH}$. The cut left two aldehydes, and the other two alcohols did not react.' },
      slips: [{ payload: { sites: ['a.C4-a.C5'] } }, { payload: { sites: ['a.C2-a.C3'] } }, { payload: { sites: ['a.C5-a.C6'] } }]
    },
    {
      idea: 'stable', title: 'Burn Four Isomers', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'Isomers burn to the same amounts of $\\ce{CO2}$ and water, so all of them end at the same energy. Any difference in the heat given out was there at the start: the isomer with more energy gives out more.', mols: { a: 'C=CCC', b: 'C1CCC1' }, view: D, stack: true }],
      mols: { c: 'CCC#C', a: 'C=CC=C', d: 'C1C2CC12', b: 'CC#CC' },
      prompt: 'All four of these are $\\ce{C4H6}$. Rank them by the heat they give out when burned, least to most.',
      answer: { sites: ['a.C1', 'b.C1', 'c.C1', 'd.C1'] },
      misses: [
        { when: p => p.sites[0] === 'd.C1', msg: 'You put two rings of three first. Their bonds are bent far from their usual angles, and that stores energy.' },
        { when: p => p.sites.indexOf('c.C1') < p.sites.indexOf('b.C1') && p.sites[0] === 'a.C1', msg: 'The start is right. Now compare the two alkynes: carbon groups on a multiple bond lower its energy, and one of them has two.' },
        { when: p => p.sites[0] !== 'a.C1', msg: 'You started with an alkyne. A second pi bond between the same two carbons is weaker than one placed elsewhere, and two double bonds side by side share their electrons.' },
        { when: p => p.sites[3] !== 'd.C1', msg: 'Look for bond angles near $60^\\circ$. That molecule holds the most energy.' }
      ],
      hints: ['Ask for each molecule what raises or lowers its energy: strain, a triple bond, resonance.', 'Compare the two alkynes by the carbon groups on their triple bonds.', 'Two double bonds with one single bond between them are lowest, and bent rings are highest.'],
      reward: { text: 'The four give out about 2541, 2577, 2597 and 2649 kJ for each mole. Resonance holds the first one low, and strain lifts the last one high.' },
      slips: [{ payload: { sites: ['d.C1', 'c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1', 'd.C1'] } }]
    }
  ]
};
