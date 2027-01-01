/**
 * Section 6, Chemical Tests. What each test shows: bromine in the dark and cold dilute permanganate for C=C; chromic acid for primary and secondary alcohols and
 * aldehydes; Tollens' reagent for aldehydes; iodine in base for CH3CO- and CH3CH(OH)- (Vogel, Textbook of Practical Organic Chemistry, 5th ed., ch. 9).
 * Infrared bands of 3-methylbutan-2-one: liquid film, rounded (NIST WebBook lists the gas; the carbonyl is put at its usual place in a liquid, 1715).
 */
const D = 'drawing'; const has = ids => p => p.sites.some(s => ids.includes(s));
const TESTS = [
  { id: 'br', label: '$\\ce{Br2}$: does the orange go?' },
  { id: 'cr', label: 'Chromic acid: does it turn green?' },
  { id: 'ag', label: 'Tollens\' reagent: is there a mirror?' },
  { id: 'io', label: '$\\ce{I2}$ in base: is there a yellow solid?' }
];

export default {
  id: 'tests',
  stages: [
    {
      idea: 'color', title: 'The Orange Goes', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2,
      lead: [
        { text: 'Chemists had tests before they had spectra. A drop of a colored reagent goes into the flask, and if the color changes, a certain group is there. Bromine is orange, and its products with an alkene have no color.', mols: { a: 'CC=C', b: 'CC(Br)CBr' }, view: D, stack: true, tags: { a: 'takes up bromine', b: 'no color' } },
        { text: 'Purple $\\ce{MnO4-}$ adds two $\\ce{OH}$ groups to a C=C and leaves a brown solid. It also oxidizes aldehydes and many alcohols, so bromine is the better test for a C=C.', mols: { a: 'CC(O)CO' }, view: D }
      ],
      mols: { a: 'CC1=CC=CC=C1', b: 'CCC1CCCCC1', c: 'CC1CCC=CC1', d: 'CC(=O)C1CCCC1' },
      prompt: 'A few drops of bromine go into each of these, in the dark. In which one does the orange go at once?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'That ring is drawn with double bonds, but it is aromatic. Bromine reacts with it only with help from a catalyst.' },
        { when: has(['b.C1']), msg: 'That one has single bonds only. Without light, bromine does nothing to it.' },
        { when: has(['d.C1']), msg: 'That double bond is to oxygen. Bromine could react slowly next to it, but it does not add to it.' }
      ],
      hints: ['Look for a pi bond between two carbons.', 'Compare the rings that have such bonds: in which one are they spread all the way round?', 'Bromine adds at once to a C=C that is not part of an aromatic ring.'],
      reward: { text: 'Only this ring has an ordinary C=C. The aromatic ring would lose its low energy if bromine added to it, so the orange stays there.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'color', title: 'Orange Turns to Green', kind: 'pick', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'Chromic acid is orange, and it turns green when it oxidizes something. It needs a carbon that holds a hydrogen and an oxygen. So it reacts with some alcohols and with aldehydes, within seconds.', mols: { a: 'CCCO' } }],
      mols: { a: 'CC(C)(O)CC', b: 'CCCCC=O', c: 'CCCC(C)=O', d: 'CCC(O)CC' },
      prompt: 'Mark every one of these that turns chromic acid green.',
      answer: { sites: ['b.C1', 'd.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'One you marked has an $\\ce{OH}$ on a carbon with three carbon groups. That carbon has no hydrogen to lose.' },
        { when: has(['c.C1']), msg: 'You marked a ketone. Its carbonyl carbon has no hydrogen, so it goes no further.' },
        { when: p => p.sites.length === 1, msg: 'That one is right. Check the other three in the same way.' }
      ],
      hints: ['Find the carbon that holds the oxygen in each molecule.', 'Compare how many hydrogens are on that carbon.', 'With at least one hydrogen there, it can gain another bond to oxygen.'],
      reward: { text: 'The aldehyde becomes an acid and the alcohol a ketone. The other two have no hydrogen on the carbon that holds oxygen.' },
      slips: [{ payload: { sites: ['d.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'd.C1'] } }]
    },
    {
      idea: 'color', title: 'A Silver Mirror', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2,
      lead: [{ text: '**Tollens\' reagent** holds silver ions with ammonia. It is a mild oxidant: an aldehyde reduces the ions to metal, which coats the glass like a mirror. Alcohols and ketones do nothing to it.', mols: { a: 'CCC=O', b: 'CCC(=O)[O-]' }, view: D, stack: true, tags: { a: 'before', b: 'after' } }],
      mols: { a: 'OCC1CCCC1=O', b: 'O=CC1CCCC1O', c: 'OC(=O)C1CCCC1', d: 'CC(=O)OC1CCC1' },
      prompt: 'One of these coats the glass of its flask with silver when Tollens\' reagent is added. Which one?',
      answer: { sites: ['b.O1'] },
      misses: [
        { when: has(['a.O1']), msg: 'That one holds an alcohol and a ketone. Neither changes with an oxidant this mild.' },
        { when: has(['c.O1']), msg: 'That one is an acid. It is what an aldehyde becomes, so it has nothing left to give.' },
        { when: has(['d.C1']), msg: 'That carbonyl is joined to a carbon and an oxygen. There is no hydrogen on it.' }
      ],
      hints: ['Look at each carbonyl carbon and what it is joined to.', 'Compare them: which one still holds a hydrogen?', 'The $\\ce{OH}$ groups do not matter here, since this oxidant leaves alcohols alone.'],
      reward: { text: 'The aldehyde was oxidized, and its electrons turned silver ions into silver. This is still one way to make mirrors.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['c.O1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'color', title: 'A Yellow Solid', kind: 'pick', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'You have seen iodine and base take a $\\ce{CH3}$ off a carbonyl as $\\ce{CHI3}$, a yellow solid. This mixture can also oxidize an alcohol. So an $\\ce{OH}$ beside a $\\ce{CH3}$ gives the solid too, once it has become a ketone.', mols: { a: 'CC(C)=O', b: 'CC(C)O' }, view: D, stack: true }],
      mols: { a: 'CC(=O)CC1CCCC1', b: 'CCC(=O)CCC', c: 'CCC(O)CC', d: 'CC(O)CCCC' },
      prompt: 'Mark every one of these that gives a yellow solid with iodine in base.',
      answer: { sites: ['a.C1', 'd.C1'] },
      misses: [
        { when: has(['b.C1']), msg: 'You marked a ketone with a $\\ce{CH2}$ on each side of its carbonyl. Three iodines cannot go on either of them.' },
        { when: has(['c.C1']), msg: 'You marked an alcohol that becomes a ketone without a $\\ce{CH3}$ beside its carbonyl.' },
        { when: p => p.sites.length === 1, msg: 'That one is right. Remember that the mixture can turn an alcohol into a ketone first.' }
      ],
      hints: ['Look at the carbon that holds oxygen, and at the two carbons beside it.', 'Turn each alcohol into its ketone, and then compare all four.', 'The solid needs three iodines on one carbon, so a $\\ce{CH3}$ has to be next to the carbonyl.'],
      reward: { text: 'Both have a $\\ce{CH3}$ next to the carbon that holds oxygen. In the other two that place is taken by a longer chain on both sides.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['c.C1', 'd.C1'] } }]
    },
    {
      idea: 'clues', title: 'Two Flasks, One Reagent', kind: 'choice', view: D, stack: true,
      mols: { a: 'CC(=O)CCC=C', b: 'CCC(=O)CC=C' }, tags: { a: 'flask 1', b: 'flask 2' },
      prompt: 'Two flasks have lost their labels. Which one test tells them apart?',
      options: TESTS,
      answer: { choice: 'io' },
      misses: [
        { when: { choice: 'br' }, msg: 'Both molecules have a C=C, so the orange would go in both flasks.' },
        { when: { choice: 'cr' }, msg: 'Neither molecule has an alcohol or an aldehyde, so the reagent would stay orange in both flasks.' },
        { when: { choice: 'ag' }, msg: 'Neither molecule is an aldehyde, so there would be no mirror in either flask.' }
      ],
      hints: ['List the groups of each molecule.', 'Cross off every group that is in both.', 'The test has to react with one and not with the other, so look at what stands right beside each carbonyl.'],
      reward: { text: 'The first has a $\\ce{CH3}$ beside its carbonyl and gives the yellow solid. A test is only useful here if the two flasks answer it differently.' },
      slips: [{ payload: { choice: 'br' } }, { payload: { choice: 'cr' } }, { payload: { choice: 'ag' } }]
    },
    {
      idea: 'groups', title: 'A Sheet and Two Tests', kind: 'pick', touch: ['molecule'], one: true, view: D, panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC(C)C(C)=O', tables: ['ir'], ir: { bands: [[2970, 0.8, 24], [2877, 0.5], [1715, 0.96, 13], [1467, 0.5], [1385, 0.5], [1355, 0.66], [1180, 0.55], [1135, 0.4]] } },
      mols: { a: 'CCCCC=O', b: 'CCC(=O)CC', c: 'CC(C)C(C)=O', d: 'C=CCC(C)O' },
      prompt: 'All four are $\\ce{C5H10O}$. The unknown gives this sheet, no mirror with Tollens\' reagent, and a yellow solid with iodine in base. Which is it?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'That one fits the sheet, but it is an aldehyde and would give a mirror.' },
        { when: has(['b.C1']), msg: 'That one fits the sheet and gives no mirror. But it has no $\\ce{CH3}$ beside its carbonyl.' },
        { when: has(['d.C1']), msg: 'That one gives the yellow solid. But its $\\ce{O-H}$ would show as a broad dip above 3200, and it has no carbonyl for the dip at 1715.' }
      ],
      hints: ['Start with the deepest dip on the sheet.', 'Use each test to leave out at least one of the molecules that remain.', 'The yellow solid asks for a $\\ce{CH3}$ next to the carbonyl.'],
      reward: { text: 'The sheet left three molecules, the missing mirror left two, and the yellow solid left one. Each piece of evidence did what the others could not.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'clues', title: 'Three Tests, One Molecule', kind: 'sketch', from: 'the tests',
      prompt: '$\\ce{C4H8O}$ takes the orange from bromine, turns chromic acid green, and gives a yellow solid with iodine in base. Tollens\' reagent does nothing. Draw it.',
      answer: { smiles: 'CC(O)C=C' },
      misses: [
        { when: p => p.smiles === 'CCC(C)=O' || p.smiles === 'CC(=O)CC', msg: 'That gives the yellow solid. But it has no C=C for the bromine, and a ketone leaves chromic acid orange.' },
        { when: p => ['C=CCCO', 'OCCC=C', 'CC=CCO', 'OCC=CC'].includes(p.smiles), msg: 'That answers bromine and chromic acid. But its $\\ce{OH}$ is on an end carbon, so iodine in base gives no yellow solid.' },
        { when: p => p.smiles === 'CCCC=O' || p.smiles === 'O=CCCC', msg: 'That is an aldehyde, which would give a mirror with Tollens\' reagent.' }
      ],
      hints: ['Count how many hydrogens are missing from $\\ce{C4H10O}$: there is one ring or pi bond.', 'The bromine test says where that pi bond is, so the oxygen cannot be in a carbonyl.', 'The yellow solid then places the $\\ce{OH}$: its carbon must be next to a $\\ce{CH3}$.'],
      reward: { text: 'Bromine gave the C=C, chromic acid an $\\ce{OH}$ on a carbon with a hydrogen, and iodine the $\\ce{CH3}$ beside it. Four carbons leave only one way to fit them.' },
      slips: [{ payload: { smiles: 'CC(=O)CC' } }, { payload: { smiles: 'C=CCCO' } }, { payload: { smiles: 'CCCC=O' } }]
    }
  ]
};
