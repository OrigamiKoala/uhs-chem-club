/**
 * Section 2, Infrared Spectroscopy. A band is [wavenumber in 1/cm, depth, half width]. Positions are from the NIST Chemistry WebBook (liquids,
 * solutions, or gases where no liquid is listed) and SDBS-type textbook tables; depths and widths are drawn to look like the measured sheets.
 * Bands of CDCl3: 2253, 908 and 738.
 */
export const M = s => `$\\smiles{${s}}$`;

export default {
  id: 'infrared',
  stages: [
    {
      idea: 'spring', title: 'Bonds in Motion', kind: 'rank', touch: ['bond'], cloud: false, hide: ['pairs', 'map'],
      lead: [
        { text: 'The atoms of a bond are never at rest. Each bond stretches and shortens at a rate of its own. This one does so almost 90 million million times a second. Here it is slowed down.', mols: { m: 'Cl' }, cloud: false, vibrate: [{ bond: 'm.Cl1-m.Cl1h1', wave: 2886 }] },
        { text: 'Infrared light that oscillates at the same rate is absorbed. The sheet shows how much light gets through, so each absorption is a dip. The place of a dip is its **wavenumber**, in $\\text{cm}^{-1}$. A faster vibration has a higher wavenumber.', mols: { m: 'CC(C)=O' }, turn: [0, -50], cloud: false, vibrate: [{ bond: 'm.C2-m.O1', wave: 1715 }], panel: 'spectrum', spectrum: { of: 'CC(C)=O', ir: { bands: [[3005, 0.2], [1715, 0.96, 13], [1421, 0.4], [1362, 0.72], [1222, 0.7]] }, ring: ['i1715'], notes: { i1715: 'C=O' } } }
      ],
      mols: { a: 'FCCl' }, vibrate: [{ bond: 'a.C1-a.C1h1', wave: 2990 }, { bond: 'a.C1-a.C1h2', wave: 2990 }, { bond: 'a.C1-a.F1', wave: 1068 }, { bond: 'a.C1-a.Cl1', wave: 760 }],
      prompt: 'All bonds here are slowed by the same factor. Tap a $\\ce{C-H}$, the $\\ce{C-F}$ and the $\\ce{C-Cl}$ bond in order, highest wavenumber first.',
      answer: { sites: ['a.C1-a.C1h1', 'a.C1-a.F1', 'a.C1-a.Cl1'] },
      misses: [
        { when: { first: 'a.C1-a.Cl1' }, msg: 'That bond vibrates slowest of the three. A high wavenumber means a fast vibration.' },
        { when: { first: 'a.C1-a.F1' }, msg: 'Watch the hydrogens again. They complete a vibration well before fluorine does.' },
        { when: () => true, msg: 'The first one is right. Count the vibrations of the other two over a few seconds.' }
      ],
      hints: ['Watch one bond at a time and count its vibrations.', 'Compare how long hydrogen, fluorine and chlorine each take to stretch and return.', 'The more vibrations in a second, the higher the wavenumber.'],
      reward: { text: 'They stand at about 2990, 1068 and 760. A heavier atom oscillates more slowly, like a larger mass on a spring.' },
      slips: [{ payload: { sites: ['a.C1-a.Cl1', 'a.C1-a.F1', 'a.C1-a.C1h1'] } }, { payload: { sites: ['a.C1-a.C1h1', 'a.C1-a.Cl1', 'a.C1-a.F1'] } }, { payload: { sites: ['a.C1-a.F1', 'a.C1-a.C1h1', 'a.C1-a.Cl1'] } }]
    },
    {
      idea: 'spring', title: 'Two, Four or Six Electrons', kind: 'pick', touch: ['bond'], one: true, view: 'drawing', panel: 'spectrum',
      spectrum: { of: 'C=CCC#N', ir: { bands: [[3090, 0.4], [2933, 0.35], [2247, 0.7, 11], [1641, 0.62], [1413, 0.66], [983, 0.78], [924, 0.9]] } },
      mols: { a: 'C=CCC#N' },
      prompt: 'One bond of this molecule gives the dip at 2247. Mark it.',
      answer: { sites: ['a.C4-a.N1'] },
      misses: [
        { when: { site: 'a.C1-a.C2' }, msg: 'That bond gives the dip at 1641. Another bond here shares more electrons.' },
        { when: () => true, msg: 'A single bond between two heavy atoms vibrates slowly. Its dips stand below 1300.' }
      ],
      hints: ['Look at how many electron pairs each bond shares.', 'Compare the bonds as springs of different strength between atoms of nearly equal mass.', 'More shared pairs bind the atoms more tightly, so they vibrate faster.'],
      reward: { text: 'It is the triple bond. Single bonds between heavy atoms absorb near 1100, double bonds near 1650 and triple bonds near 2200. Each extra pair makes the spring stiffer.' },
      slips: [{ payload: { sites: ['a.C1-a.C2'] } }, { payload: { sites: ['a.C2-a.C3'] } }, { payload: { sites: ['a.C3-a.C4'] } }]
    },
    {
      idea: 'spring', title: 'A Heavier Hydrogen', kind: 'spectrum', ask: 'place', cloud: false, hide: ['pairs'],
      lead: [{ text: 'How much does mass matter? A mass four times as large on the same spring oscillates half as fast. The frequency goes as $\\frac{1}{\\sqrt{m}}$. In a bond to hydrogen, almost all of the motion is the hydrogen\'s.', mols: { m: 'C' }, cloud: false, vibrate: [{ bond: 'm.C1-m.C1h1', wave: 2917 }] }],
      spectrum: { of: 'ClC(Cl)Cl', letters: false, ir: { bands: [[3019, 0.62, 11], [1216, 0.86, 14], [757, 0.97, 24]], after: [[2253, 0.5, 10], [908, 0.9, 13], [738, 0.97, 24]] } },
      mols: { a: 'ClC(Cl)Cl' }, vibrate: [{ bond: 'a.C1-a.C1h1', wave: 3019 }],
      prompt: 'The dip at 3019 is the $\\ce{C-H}$ bond. Set the line where the bond will absorb once $\\ce{^{2}H}$ takes the place of $\\ce{^{1}H}$.',
      answer: { at: 2250, tol: 160 },
      misses: [
        { when: p => p.at > 2850, msg: 'That leaves the bond where it was. The atom on the end is now twice as heavy.' },
        { when: p => p.at > 2410, msg: 'It moves further than that. Divide by the square root of the change in mass.' },
        { when: p => p.at < 1700, msg: 'That is half or less. Half the rate would take four times the mass, and $\\ce{^{2}H}$ has only twice.' },
        { when: () => true, msg: 'That is a little too far. The square root of 2 is about 1.4.' }
      ],
      hints: ['Look at what changes: the bond is as strong as before, but the atom on its end is not as light.', 'Compare the mass of $\\ce{^{1}H}$ with the mass of $\\ce{^{2}H}$.', 'Divide 3019 by the square root of the number of times heavier the atom is.'],
      after: { mols: { a: '[D]C(Cl)(Cl)Cl' }, vibrate: [{ bond: 'a.C1-a.D1', wave: 2253 }] },
      reward: {
        text: 'It absorbs at 2253. This isotope is called deuterium and is also written $\\ce{D}$. The liquid shown is a common solvent for the next kind of spectrum.',
        math: { find: 'where the bond to $\\ce{^{2}H}$ should absorb', key: [['m', 'mass of the hydrogen isotope']], steps: [{ tex: '\\text{rate} \\propto \\frac{1}{\\sqrt{m}}', say: 'The spring is the same, so only the mass matters.' }, { tex: '\\frac{\\text{new}}{\\text{old}} = \\sqrt{\\frac{1}{2}} = \\hl{0.71}', say: 'The heavier isotope has twice the mass.' }, { tex: '3019 \\times 0.71 = \\hl{2140}', say: 'Multiply the old wavenumber by the ratio. The measured 2253 is a little higher, because the carbon moves a little too.' }] }
      },
      slips: [{ payload: { at: 3010 } }, { payload: { at: 1510 } }, { payload: { at: 2700 } }]
    },
    {
      idea: 'groups', title: 'Read the Table', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      lead: [
        { text: 'A group such as $\\ce{C=O}$ absorbs near the same wavenumber in every molecule. The table lists the usual ranges. It stays beside the spectrum from here on.', panel: 'spectrum', spectrum: { tables: ['ir'] } },
        { text: 'Molecules with $\\ce{O-H}$ form hydrogen bonds, some strong and some weak. Each pulls on its bond by a different amount, so the dip is broad.', mols: { m: 'CCO' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CCO', ir: { bands: [[3340, 0.86, 120], [2974, 0.7], [1381, 0.4], [1089, 0.6], [1050, 0.92], [880, 0.5]] }, ring: ['i3340'], notes: { i3340: 'O-H' } } }
      ],
      spectrum: { of: 'O=C1CCCCC1', tables: ['ir'], ir: { bands: [[2940, 0.86, 22], [2863, 0.6], [1715, 0.96, 13], [1449, 0.45], [1311, 0.4], [1221, 0.45], [1118, 0.42]] } },
      mols: { a: 'OC1CCCCC1', b: 'C1CCC=CC1', c: 'O=C1CCCCC1' },
      prompt: 'Which molecule gives this infrared spectrum?',
      answer: { sites: ['c.O1'] },
      misses: [{ when: { site: 'a.O1' }, msg: 'That one has an $\\ce{O-H}$ bond, which gives a broad dip between 3200 and 3600. Nothing is there.' }, { when: () => true, msg: 'That double bond would give a weak dip near 1650. The one on the sheet is the deepest, and higher.' }],
      hints: ['Look for the deepest dip on the sheet, then for its range in the table.', 'Compare the groups in the three drawings with the ranges that hold no dip.', 'A group that is in the molecule has to show, so an empty range rules a group out.'],
      reward: { text: 'The deep dip at 1715 is a carbonyl. The empty space above 3000 matters as much: it rules out $\\ce{O-H}$.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'groups', title: 'One Dip of Difference', kind: 'spectrum',
      spectrum: { of: 'CCCCO', tables: ['ir'], ir: { bands: [[3330, 0.86, 120], [2951, 0.88, 24], [2865, 0.7], [1461, 0.5], [1374, 0.4], [1068, 0.86, 18], [945, 0.35]] } },
      mols: { a: 'CCCCO' }, view: 'drawing',
      prompt: `Mark the dip that the isomer ${M('CCOCC')} could not give.`,
      answer: { marks: ['i3330'] },
      misses: [
        { when: p => p.marks.includes('i1068'), msg: 'That is the $\\ce{C-O}$ range, and the isomer has $\\ce{C-O}$ bonds too.' },
        { when: p => p.marks.some(m => ['i2951', 'i2865'].includes(m)), msg: 'Those are $\\ce{C-H}$ bonds. Both molecules have them.' },
        { when: () => true, msg: 'Below 1500 almost every molecule has dips like that one. Look for a group that only one of the two has.' }
      ],
      hints: ['Look at the two molecules for a kind of bond that only one has.', 'Compare that bond with the ranges in the table.', 'Both have $\\ce{C-H}$ and $\\ce{C-O}$ bonds, so those dips cannot tell them apart.'],
      reward: { text: 'Only the alcohol has an $\\ce{O-H}$ bond. The broad dip at 3330 is the difference between the two isomers.' },
      slips: [{ payload: { marks: ['i1068'] } }, { payload: { marks: ['i2951'] } }, { payload: { marks: ['i1461'] } }]
    },
    {
      idea: 'groups', title: 'A Very Broad Dip', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CCCC(=O)O', tables: ['ir'], ir: { bands: [[3000, 0.72, 300], [2968, 0.55, 20], [1710, 0.96, 18], [1413, 0.6, 18], [1283, 0.7, 26], [1222, 0.7, 24], [935, 0.6, 34]] } },
      mols: { a: 'CC(=O)CCO', b: 'CCCC(=O)O', c: 'CCC(=O)OC' },
      prompt: 'All three are $\\ce{C4H8O2}$. Which one gives this spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'Its $\\ce{O-H}$ dip would stand near 3400. This one is centered near 3000 and runs down to 2500.' }, { when: () => true, msg: 'That one has no $\\ce{O-H}$ bond, so nothing in it would absorb so broadly.' }],
      hints: ['Look at how far the broad dip reaches to the right.', 'Compare its range with the two kinds of $\\ce{O-H}$ in the table.', 'Find the group in which oxygen and hydrogen stand next to a carbonyl.'],
      reward: { text: 'A carboxylic acid pairs up through two strong hydrogen bonds. They weaken its $\\ce{O-H}$ bonds, so the dip is lower and broader than an alcohol\'s.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'spring', title: 'Four Carbonyls', kind: 'rank', touch: ['molecule'], view: 'drawing', stack: 'fit',
      lead: [{ text: 'Two effects change a carbonyl\'s spring. An atom that shares a lone pair by resonance makes $\\ce{C=O}$ weaker. An atom that only pulls on the electrons makes it stronger. Nitrogen mostly shares, chlorine mostly pulls, and oxygen is in between.', mols: { m: 'CC(=O)N' }, view: 'drawing', play: [[{ from: 'm.N1:lp', to: 'm.C2-m.N1' }, { from: 'm.C2-m.O1', to: 'm.O1' }]] }],
      mols: { a: 'CC(C)=O', b: 'CC(=O)N(C)C', c: 'CC(=O)Cl', d: 'CC(=O)OC' },
      tagsAfter: { a: '1715', b: '1650', c: '1806', d: '1745' },
      prompt: 'Rank these molecules by the wavenumber of their carbonyl, highest first.',
      answer: { sites: ['c.C1', 'd.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'Nitrogen shares its lone pair readily. That gives the $\\ce{C=O}$ bond some single-bond character and lowers its wavenumber.' },
        { when: { first: 'a.C1' }, msg: 'Nothing on that carbonyl pulls strongly or shares a pair. It belongs in the middle.' },
        { when: p => p.sites[3] !== 'b.C1', msg: 'The last one should be the weakest spring. Look for the atom that shares its lone pair most.' },
        { when: () => true, msg: 'The ends are nearly right. Place the one with two carbons on its carbonyl between an atom that pulls and one that shares.' }
      ],
      hints: ['Look at the atom next to each carbonyl carbon.', 'Compare how readily chlorine, oxygen and nitrogen share a lone pair.', 'More sharing means a weaker $\\ce{C=O}$ bond, and a weaker bond vibrates more slowly.'],
      reward: { text: 'The order is acid chloride, ester, ketone, amide. A wavenumber near 1650, 1715, 1745 or 1800 can tell which kind of carbonyl a molecule has.' },
      slips: [{ payload: { sites: ['b.C1', 'a.C1', 'd.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }]
    },
    {
      idea: 'halogens', title: 'Two Sheets, One Molecule', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC(=O)CCl', open: 'mass', tables: ['ir'], mass: { peaks: '15:12 27:6 42:7 43:100 49:9.5 51:3 77:2.5 92:10.9 94:3.6', range: [10, 100], show: [49, 92, 94] }, ir: { bands: [[2954, 0.3], [1735, 0.95, 14], [1422, 0.5], [1374, 0.6], [1222, 0.6], [1166, 0.62], [738, 0.72, 16]] } },
      mols: { a: 'CC(=O)CCl', b: 'CCCCCl', c: 'CC(=O)CBr', d: 'ClCC1CO1' },
      prompt: 'Which molecule gives both of these spectra?',
      answer: { sites: ['a.C1'] },
      misses: [
        { when: { site: 'c.C1' }, msg: 'Bromine would give two peaks of equal height, and that molecule has a mass of 136. The pair at 92 and 94 is three to one.' },
        { when: () => true, msg: 'The mass fits, and so does the chlorine. But that molecule has no carbonyl to give the dip at 1735.' }
      ],
      hints: ['Look at the pair of peaks furthest right on the mass sheet.', 'Compare the heights of that pair with the patterns of chlorine and bromine.', 'Then look for the group that gives the deepest dip on the infrared sheet.'],
      reward: { text: 'The three-to-one pair at 92 and 94 means one chlorine, and 1735 is a carbonyl. Neither sheet was enough alone.' },
      slips: [{ payload: { sites: ['c.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.Cl1'] } }]
    }
  ]
};
