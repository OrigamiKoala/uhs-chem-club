/**
 * Section 7, Polymers. 2-Methylpropene joins through carbocations at low temperature (Clayden, 2nd ed., ch. 52). Poly(propene) with every side group on one side
 * melts near 165 degrees C, with sides alternating near 130 to 170, and with the sides at random it has no crystals and is soft (Brydson, Plastics Materials,
 * 7th ed., ch. 11). A material reused from the bench `q6-polymers` (archive/2026-12-21/thornmere-quests): two-ended units and the water they give off.
 */
const D = 'drawing'; const has = ids => p => p.sites.some(s => ids.includes(s)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
/** A stretch of poly(propene) in one plane, its side groups given as toward you (f) or away (b). The wedges stand on the side groups. */
function stretch(sides) {
  const line = ['C1', 'C2', ...[...sides].flatMap((_, k) => [`C${3 * k + 3}`, `C${3 * k + 5}`]), `C${3 * sides.length + 3}`];
  return { smiles: `CC${[...sides].map(s => (s === 'f' ? '[C@H](C)C' : '[C@@H](C)C')).join('')}C`, wind: line.slice(3).map((d, k) => [...line.slice(k, k + 3), d, 180]), ends: true };
}

export default {
  id: 'polymers',
  stages: [
    {
      idea: 'joins', title: 'A Chain Grows', kind: 'arrows',
      lead: [
        { text: 'DNA and proteins are long chains of small units. A small molecule that joins to others of its kind again and again is a **monomer**, and the chain it makes is a **polymer**. Plastics and rubber are polymers too.', mols: { a: 'CCCCCCCCCC' } },
        { text: 'An alkene can join through its pi bond. The pair of the pi bond makes the new bond, and the carbon left short of electrons is the new end of the chain.', mols: { a: 'C[CH+]C', b: 'C=CC' }, place: { b: { atom: 'b.C1', to: 'a.C2' } } }
      ],
      mols: { c: 'C[C+](C)C', m: 'C=C(C)C', n: 'C=C(C)C' }, place: { m: { atom: 'm.C1', to: 'c.C2' }, n: { aside: true } },
      prompt: 'Two alkene molecules join this carbocation, one after the other. Draw both steps.',
      answer: { steps: [[{ from: 'm.C1-m.C2', to: 'c.C2', via: 'm.C1' }], [{ from: 'n.C1-n.C2', to: 'm.C2', via: 'n.C1' }]] },
      misses: [
        { when: { step: 1, to: 'c.C2' }, msg: 'That carbon now has four bonds. The charge has moved to the newest unit, and the next one joins there.' },
        { when: p => p.arrows.some(a => /C\d$/.test(a.to) && /^[mn]\.C[34]-|-[mn]\.C[34]$/.test(a.from)), msg: 'That is a sigma bond, which is held more tightly. The pair of the pi bond is the one that moves.' },
        { when: p => to(p, /^c\.C[134]$/), msg: 'That carbon already has four bonds. The one with the positive charge has only three.' }
      ],
      hints: ['Look for the carbon that is short of a pair.', 'The alkene gives the pair of its pi bond, and its $\\ce{CH2}$ end has the most room.', 'After the first step the charge is on the unit that has just joined.'],
      reward: { text: 'Each new unit brought its own pi bond and left a new charge behind. Nothing was given off, so the polymer holds every atom of its monomers.' },
      slips: [{ payload: { arrows: [{ from: 'm.C2-m.C3', to: 'c.C2' }] } }, { step: 1, payload: { arrows: [{ from: 'n.C1-n.C2', to: 'c.C2' }] } }]
    },
    {
      idea: 'joins', title: 'A Molecule With Two Ends', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2,
      lead: [{ text: 'Chains also form when an acid and an alcohol join as an ester, or an acid and an amine as an amide. Each new bond gives off one water molecule. To go on, a monomer needs a group that reacts at each end.', mols: { a: 'OCCO', b: 'OC(=O)CCC(=O)O' }, view: D, stack: true }],
      mols: { a: 'OCCCO', b: 'CC(O)C(=O)O', c: 'CCCC(=O)O', d: 'COCC(=O)OC' },
      prompt: 'Warm acid takes out water wherever it can. Which of these makes a long chain with others of its own kind?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.O1']), msg: 'That one has two ends that react, but both are alcohols. It would need a second monomer with acids.' },
        { when: has(['c.C1']), msg: 'That one is an acid at one end only, with no $\\ce{OH}$ for the next acid to join.' },
        { when: has(['d.C1']), msg: 'That one has no $\\ce{OH}$ left at either end. There is no water to take out.' }
      ],
      hints: ['Count the groups in each molecule that could form an ester.', 'An ester needs an acid and an alcohol, so compare what each molecule has of both.', 'To make a chain by itself, one molecule has to bring both groups.'],
      reward: { text: 'Its $\\ce{OH}$ joins the acid of the next one, and so on. The chain is a polyester that bacteria can break down, and it is used for cups and for stitches.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['c.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'unit', title: 'Find What It Was Made From', kind: 'sketch', from: 'the chain',
      lead: [{ text: 'To find a monomer, first find the piece that repeats. If the long chain holds only carbon, each piece was an alkene: take two neighbors of the chain and put their pi bond back.', mols: { a: 'CC(Cl)CC(Cl)CC(Cl)C', b: 'C=CCl' }, view: D, stack: true, tags: { a: 'a piece of the chain', b: 'its monomer' } }],
      prompt: 'This is a piece of a clear, hard plastic: $\\smiles{*CC(C)(C(=O)OC)CC(C)(C(=O)OC)*}$. Draw its monomer.',
      answer: { smiles: 'C=C(C)C(=O)OC' },
      misses: [
        { when: p => ['CC(C)C(=O)OC', 'COC(=O)C(C)C'].includes(p.smiles), msg: 'That has the right atoms joined in the right order but no pi bond, so it could not join to another.' },
        { when: p => ['C=CC(=O)OC', 'COC(=O)C=C'].includes(p.smiles), msg: 'Every second carbon of the chain holds two groups, not one. You have left a $\\ce{CH3}$ out.' }
      ],
      hints: ['Follow the long chain from end to end, and mark where the same pattern starts again.', 'One unit has two carbons of the long chain and everything joined to them.', 'Put a double bond between those two carbons.'],
      reward: { text: 'One $\\ce{CH2}$ and one carbon with two groups repeat all along the chain. In the monomer those two carbons share a double bond.' },
      slips: [{ payload: { smiles: 'CC(C)C(=O)OC' } }, { payload: { smiles: 'C=CC(=O)OC' } }, { payload: { smiles: 'C=C(C)OC(C)=O' } }]
    },
    {
      idea: 'joins', title: 'Count the Water', kind: 'number', unit: 'water molecules', view: D, stack: true,
      mols: { a: 'OC(=O)C1=CC=C(C=C1)C(=O)O', b: 'OCCO' }, tags: { a: '80 of these', b: '80 of these' },
      prompt: 'All 160 molecules join into one long chain. How many water molecules are given off?',
      answer: { value: 159 },
      misses: [
        { when: { value: 160 }, msg: 'That would need a bond after the last molecule as well, which would close the chain into a ring.' },
        { when: { value: 80 }, msg: 'Each acid molecule has two ends, and both of them react, apart from the one at the end of the chain.' },
        { when: { value: 79 }, msg: 'That counts the bonds between pairs. There is also one inside every pair.' },
        { when: { value: 320 }, msg: 'That counts every group that reacts. It takes two groups to give off one water.' }
      ],
      hints: ['Every new bond gives off one water molecule, so count the bonds.', 'Try it with two molecules, then with three and four.', 'The first molecule needs no bond, and each later one adds one.'],
      reward: { text: 'The first molecule is already there, and each of the other 159 joins with one new bond. The chain still has an $\\ce{OH}$ at one end and an acid at the other.' },
      slips: [{ payload: { value: 160 } }, { payload: { value: 80 } }, { payload: { value: 320 } }]
    },
    {
      idea: 'unit', title: 'Two Monomers, One Thread', kind: 'pick', touch: ['molecule'], view: D, stack: 2,
      mols: { a: 'OC(=O)CCCCC(=O)O', b: 'NCCCCCC(=O)O', c: 'NCCCCCCN', d: 'OC(=O)CCCC(=O)O' },
      prompt: 'This is a piece of a strong thread: $\\smiles{*C(=O)CCCCC(=O)NCCCCCCN*}$. Mark the two monomers that lost water to make it.',
      answer: { sites: ['a.O1', 'c.N1'] },
      misses: [
        { when: has(['b.N1']), msg: 'You marked one with an amine at one end and an acid at the other. In its own chain every $\\ce{C=O}$ would be followed by nitrogen on the same side.' },
        { when: has(['d.O1']), msg: 'One you marked is an acid at both ends, but it has five carbons. Count those between the two nitrogens that hold carbonyls.' },
        { when: p => p.sites.length === 1, msg: 'That one is right. The other piece of the chain came from a second monomer.' }
      ],
      hints: ['Cut the chain at every bond between a carbonyl carbon and nitrogen.', 'Give each carbonyl an $\\ce{OH}$ and each nitrogen a hydrogen.', 'Count the carbons of both pieces before you choose.'],
      reward: { text: 'The chain is a polyamide. Its links are the same as those of a protein, but there are only two kinds of unit, and they take turns.' },
      slips: [{ payload: { sites: ['c.N1', 'd.O1'] } }, { payload: { sites: ['a.O1'] } }, { payload: { sites: ['a.O1', 'b.N1'] } }]
    },
    {
      idea: 'pack', title: 'Which One Stays Soft?', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true, cloud: false,
      lead: [{ text: 'In a polymer of $\\smiles{CC=C}$, every second carbon holds a $\\ce{CH3}$ group. With the chain stretched out flat, each group points toward you or away. Their pattern is called the tacticity of the chain, and the catalyst decides it.', mols: { a: 'CC[C@H](C)C[C@H](C)CC' }, cloud: false }],
      mols: { a: stretch('ffffff'), b: stretch('ffbfbb'), c: stretch('fbfbfb') },
      prompt: 'These are pieces of three kinds of the same polymer. Two form crystals. Which one stays soft because its chains cannot lie close together?',
      answer: { sites: ['b.C1'], exact: true },
      misses: [
        { when: has(['a.C1']), msg: 'There every group is on the same side. A regular chain fits against others like it.' },
        { when: has(['c.C1']), msg: 'There the groups take turns, one side and then the other. That is a regular pattern too, and such chains fit together.' }
      ],
      hints: ['Read the wedges of each chain from left to right.', 'Compare the patterns: which ones could you go on drawing without seeing more?', 'Crystals need a pattern that repeats, as straight chains of a fat do.'],
      reward: { text: 'Its groups follow no pattern, so the chains do not fit together. The regular ones make hard plastic for bottles and ropes, and this one is used in glue.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'unit', title: 'A Double Bond Left Over', kind: 'pick', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'A diene joins at its two far ends. Its two pi bonds open, and a new one forms in the middle, so every unit still has one C=C. Two different monomers in one chain make a copolymer.', mols: { a: 'C=CC=C', b: 'CC=CC' }, view: D, stack: true, tags: { a: 'the monomer', b: 'one unit of the chain' } }],
      mols: { a: 'C=CC=C', b: 'CC=CC', c: 'C=CC1=CC=CC=C1', d: 'C=CCC1=CC=CC=C1' },
      prompt: 'This is a piece of the rubber in a car tire: $\\smiles{*CC=CCCC(C1=CC=CC=C1)CC=CC*}$. Mark its two monomers.',
      answer: { sites: ['a.C1', 'c.C1'] },
      misses: [
        { when: has(['b.C1']), msg: 'You marked an alkene with its double bond already in the middle. Opened, it would leave a unit of two carbons of the long chain, with no C=C.' },
        { when: has(['d.C1']), msg: 'In one you marked, a $\\ce{CH2}$ stands between the ring and the double bond. In the chain the ring is joined to the long chain directly.' },
        { when: p => p.sites.length === 1, msg: 'That one is right. The rest of the chain came from a second monomer.' }
      ],
      hints: ['Divide the long chain into units: some hold a ring, and some hold a C=C.', 'The unit with the ring has two carbons of the long chain, and the unit with the C=C has four.', 'Put the pi bonds back where they were before each unit joined.'],
      reward: { text: 'Each unit with a C=C was a diene, and the unit with the ring was an alkene. The C=C bonds left in the chain matter in the next stage.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'd.C1'] } }]
    },
    {
      idea: 'joins', title: 'Tie the Chains Together', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2,
      lead: [{ text: 'Separate chains can slide past each other, so the material softens when it is hot and dissolves in some liquids. A bond from one chain to another is a **cross-link**. In tires, heated sulfur ties the chains together at their C=C bonds.', mols: { a: 'CC(SSC(C)CCC)CCC' }, view: D, mark: ['a.S1-a.S2'] }],
      mols: { a: 'CCC1=CC=C(C=C)C=C1', b: 'C=CC1=CC=C(C=C)C=C1', c: 'CCC1=CC=C(CC)C=C1', d: 'CC=CC1=CC=CC=C1' },
      prompt: 'The alkene $\\smiles{C=CC1=CC=CC=C1}$ makes separate chains. A little of one of these turns them into a solid that no liquid dissolves. Which one?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'That one can join a chain, but only once. Its other group has no pi bond to open.' },
        { when: has(['c.C1']), msg: 'That one has no C=C outside its aromatic ring, so it joins no chain at all.' },
        { when: has(['d.C1']), msg: 'That one has a single C=C outside the ring, so it can be part of one chain only.' }
      ],
      hints: ['A cross-link has to be part of two chains at once.', 'Count the C=C bonds outside the ring in each molecule.', 'Each C=C can become part of one growing chain.'],
      reward: { text: 'Each of its two C=C bonds joined a different chain, so the whole piece became one giant molecule. It swells in a liquid, but it cannot come apart.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }, { payload: { sites: ['d.C1'] } }]
    }
  ]
};
