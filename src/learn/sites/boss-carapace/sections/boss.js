/**
 * The Carapace. Phase 1 joins sites 1 and 2, phase 2 sites 3 and 4, phase 3 sites 5 and 6, phase 4 is site 7, and phase 5 is a synthesis.
 * Phase 1: pKa of a thiol about 10.5 and of an alcohol about 16 (Clayden, Greeves and Warren, Organic Chemistry, ch. 8).
 * Phase 3: 1-(4-methylphenyl)propan-1-one, NMR as published for the compound in CDCl3 (300 and 75 MHz), rounded.
 * Phase 4: deoxyribose-5-phosphate aldolase holds ethanal on a lysine: Heine and others, Science 2001, 294, 369.
 * Phase 5: the energies are a model of the deprotonation, chosen so that the crowded side is slower and its enolate lower.
 */
const D = 'drawing'; const has = ids => p => ids.some(x => p.sites?.includes(x));
const some = (f, t) => p => (p.arrows || []).some(a => (!f || f.test(a.from)) && (!t || t.test(a.to)));
const ARYL = 'CCC(=O)C1=CC=C(C)C=C1';
const FLASK = {
  start: { mols: { k: 'CC1CCCC1=O' } },
  paths: [{ id: '1', barrier: 57, product: -30, mols: { a: 'CC1=C([O-])CCC1' } }, { id: '2', barrier: 52, product: -20, mols: { b: 'CC1CCC=C1[O-]' } }],
  ask: 'set', temp: 20, range: [-100, 60]
};

export default {
  id: 'boss', boss: true,
  stages: [
    {
      idea: 'protonfirst', title: 'Two Protons, One Ring', kind: 'arrows', cloud: false,
      mols: { a: 'OCC(CS)CCBr', b: '[OH-]' }, place: { b: { aside: true } },
      prompt: 'One portion of hydroxide closes this molecule into a ring. Draw both steps.',
      answer: { steps: [[{ from: 'b.O1:lp', to: 'a.S1h1' }, { from: 'a.S1-a.S1h1', to: 'a.S1' }], [{ from: 'a.S1:lp', to: 'a.C5' }, { from: 'a.C5-a.Br1', to: 'a.Br1' }]] },
      misses: [
        { when: some(null, /^a\.O1h/), msg: 'That leaves the charge on oxygen. The other acidic proton leaves its charge on a larger atom, where the energy is lower.' },
        { when: { step: 0, to: 'a.C5' }, msg: 'Hydroxide could displace bromide, but moving a proton off sulfur or oxygen is far faster. See which proton it takes.' },
        { when: p => (p.arrows || []).some(a => /^a\.O1/.test(a.from) && a.to === 'a.C5'), msg: 'That also closes a ring of five, but this oxygen is neutral. An ion in the same molecule is a much stronger nucleophile.' },
        { when: p => p.arrows?.length === 1 && /^a\.S1h/.test(p.arrows[0].to), msg: 'Hydrogen would then have two bonds. The pair of its old bond has to go somewhere.' },
        { when: p => p.arrows?.length === 1 && p.arrows[0].to === 'a.C5', msg: 'That carbon would have five bonds. Another pair has to leave it in the same step.' }
      ],
      hints: ['Look for the two hydrogens that are not on carbon.', 'Compare the atoms that would hold the charge once each proton has gone.', 'The ion that forms has a leaving group within reach, so count the ring it would close.'],
      reward: { text: 'Sulfur lost its proton because it holds the charge at lower energy. As an ion it attacked from behind, and bromide left as the ring of five closed.' },
      slips: [
        { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.O1h1' }, { from: 'a.O1-a.O1h1', to: 'a.O1' }] } },
        { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C5' }, { from: 'a.C5-a.Br1', to: 'a.Br1' }] } },
        { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C5' }, { from: 'a.C5-a.Br1', to: 'a.Br1' }] } }
      ]
    },
    {
      idea: 'flatagain', title: 'Which Handedness Is Lost', kind: 'pick', touch: ['molecule'], view: D, stack: 2, cloud: false,
      mols: { a: 'C[C@@H]1CCC(=O)C1', b: 'CC[C@H](C)C(C)=O', c: 'CCC[C@](C)(CC)C(C)=O', d: 'C[C@@H]1CC[C@H](C)C(=O)C1', e: 'C[C@H]1CCCCCC1=O' },
      prompt: 'Each ketone starts as one pure form in water with a little base. Mark every one that becomes a mixture of two enantiomers.',
      answer: { sites: ['b.C1', 'e.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'In one you marked, the stereocenter is not beside the carbonyl, so the base cannot take its hydrogen.' },
        { when: has(['c.C1']), msg: 'In one you marked, the stereocenter is beside the carbonyl but holds no hydrogen, so nothing can leave it.' },
        { when: has(['d.C1']), msg: 'One you marked has a second stereocenter that never changes. Ask how its two products are related.' },
        { when: p => p.sites?.length === 1, msg: 'That one is right, but another loses its form in the same way.' }
      ],
      hints: ['Look for the hydrogens that a base can take in each ketone.', 'Compare the shape of a stereocenter with the shape of the same carbon in an enolate.', 'If the proton can come back on either face, work out whether the two products are mirror images.'],
      reward: { text: 'Their only stereocenter became flat in the enolate, and the proton came back on both faces equally. Each gives as much R as S.' },
      slips: [{ payload: { sites: ['b.C1', 'd.C1', 'e.C1'] } }, { payload: { sites: ['a.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'e.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'whatwhere', title: 'Read What the Ring Took', kind: 'sketch', panel: 'spectrum',
      spectrum: {
        of: ARYL, open: 'h1', hz: true, tables: ['h1', 'c13'],
        c13: [[8.3, 'C1'], [21.6, 'C8'], [31.7, 'C2'], [128.1, 'C5 C10'], [129.2, 'C6 C9'], [134.5, 'C4'], [143.6, 'C7'], [200.5, 'C3']],
        h1: [[7.86, 'C5 C10', { j: 8.2 }], [7.24, 'C6 C9', { j: 8.2 }], [2.97, 'C2', { j: 7.2 }], [2.4, 'C8'], [1.21, 'C1', { j: 7.2 }]]
      },
      after: { mols: { a: ARYL }, view: D },
      prompt: 'An acid chloride and $\\ce{AlCl3}$ turned $\\smiles{CC1=CC=CC=C1}$ into the molecule on these sheets. Draw the product.',
      answer: { smiles: ARYL },
      misses: [
        { when: p => ['CCC(=O)C1=C(C)C=CC=C1', 'CCC(=O)C1=CC(C)=CC=C1'].includes(p.smiles), msg: 'The new group is right. But with that placing no two hydrogens of the ring match, and the sheet shows two pairs.' },
        { when: p => p.smiles === 'CC(=O)C1=CC=C(CC)C=C1', msg: 'There the $\\ce{CH3}$ with no neighbors would be on the carbonyl. The ring brought a $\\ce{CH3}$ of its own.' }
      ],
      hints: ['Look at the carbon sheet for the group that an acid chloride adds.', 'Compare the lines of the signals at 2.97 and 1.21, which split each other.', 'Take the start away from the product, then place what is left where both the directing group and the two pairs of ring hydrogens allow.'],
      reward: { text: 'The signal at 200.5 is a ketone, and the $\\ce{CH2}$ beside it has three neighbors. The $\\ce{CH3}$ on the ring directs ortho and para, and two matching pairs say para.' },
      slips: [{ payload: { smiles: 'CCC(=O)C1=CC(C)=CC=C1' } }, { payload: { smiles: 'CC(=O)C1=CC=C(CC)C=C1' } }, { payload: { smiles: 'CC(=O)C1=CC=C(C)C=C1' } }]
    },
    {
      idea: 'builds', title: 'The Sugar of DNA', kind: 'arrows', cloud: false,
      mols: { e: 'CNC=C', d: 'O=C[C@H](O)COP(=O)([O-])[O-]', w: 'O' }, place: { e: { atom: 'e.C3', to: 'd.C1' }, w: { aside: true } },
      prompt: 'An enzyme holds two carbons on its nitrogen. Draw how they join this aldehyde, then how water attacks the ion that forms.',
      answer: { steps: [[{ from: 'e.N1:lp', to: 'e.C2-e.N1' }, { from: 'e.C2-e.C3', to: 'd.C1', via: 'e.C3' }, { from: 'd.C1-d.O1', to: 'd.O1' }], [{ from: 'w.O1:lp', to: 'e.C2' }, { from: 'e.C2-e.N1', to: 'e.N1' }]] },
      misses: [
        { when: some(/^e\.N1:lp/, /^d\.C1$/), msg: 'That joins nitrogen to the aldehyde. The enzyme joins carbon to carbon, so nitrogen lends its pair to the double bond instead.' },
        { when: p => p.arrows?.length < 3 && some(/^e\.C2-e\.C3$/, /^d\.C1$/)(p), msg: 'The new bond is right. Now one carbon of the old double bond is short of a pair, and the aldehyde carbon has five bonds.' },
        { when: { step: 0, to: 'd.P1' }, msg: 'Nothing here can leave phosphorus readily. Look for a carbon with an open double bond to oxygen.' },
        { when: { step: 1, to: 'd.C1' }, msg: 'That carbon now holds four single bonds. The ion has another carbon with a double bond, beside a positive nitrogen.' },
        { when: p => p.arrows?.length === 1 && p.arrows[0].to === 'e.C2', msg: 'That carbon would have five bonds. Its double bond can give a pair to nitrogen.' }
      ],
      hints: ['Look at the double bond beside nitrogen, and compare it with the one in an enolate.', 'Follow the lone pair of nitrogen through that double bond to its far carbon.', 'Three pairs move first, and then the ion holds a carbon that is open to water.'],
      reward: { text: 'Nitrogen pushed the pair of the double bond on to the aldehyde, as oxygen does in an enolate. Water then began to free the new sugar from the enzyme.' },
      slips: [
        { payload: { arrows: [{ from: 'e.N1:lp', to: 'd.C1' }, { from: 'd.C1-d.O1', to: 'd.O1' }] } }, { payload: { arrows: [{ from: 'e.C2-e.C3', to: 'd.C1', via: 'e.C3' }, { from: 'd.C1-d.O1', to: 'd.O1' }] } },
        { step: 1, payload: { arrows: [{ from: 'w.O1:lp', to: 'e.C2' }] } }
      ]
    },
    {
      idea: 'plan', title: 'Four Flasks to the Gate', kind: 'route',
      route: {
        energy: FLASK,
        line: [
          { id: 'start', name: 'Start', cards: [
            { id: 'tert', mol: 'CC1(O)CCCC1', miss: 'The carbon with $\\ce{OH}$ in that start holds no hydrogen, so it cannot be oxidized.' },
            { id: 'next', mol: 'CC1CCCC1O' },
            { id: 'far', mol: 'CC1CCC(O)C1', miss: 'That start leads to a ring with one $\\ce{CH2}$ between the carbonyl and the branch. In the target they are side by side.' }] },
          { id: 'first', name: 'Reagent 1', over: true, cards: [
            { id: 'red', label: '$\\ce{AlH4-}$', miss: 'The first reagent gives hydrogen to a carbon. The $\\ce{OH}$ has to become a carbonyl, so the carbon has to lose one.' },
            { id: 'ox', label: '$\\ce{CrO3}$ in acid water' },
            { id: 'base', label: '$\\ce{NaOH}$ in water', miss: 'The first reagent takes only the proton of the $\\ce{OH}$ group, and gives it back. No carbonyl forms.' }] },
          { name: 'Ketone', show: null },
          { id: 'heat', name: 'Flask', over: true, flask: true, note: '$\\smiles{CC(C)[N-]C(C)C}$', miss: 'The flask held too little of the enolate you put after it. Compare the two barriers, then the two depths.' },
          { id: 'ion', name: 'Enolate', cards: [
            { id: 'more', mol: 'CC1=C([O-])CCC1', miss: 'The negative carbon of that enolate already holds the $\\ce{CH3}$ group. In the target the new chain is on the other side of the carbonyl.' },
            { id: 'less', mol: 'CC1CCC=C1[O-]' }] },
          { id: 'last', name: 'Reagent 3', over: true, cards: [
            { id: 'vinyl', label: '$\\smiles{C=CBr}$', miss: 'In the last reagent bromine is on a carbon of the double bond. Nothing can attack that carbon from behind, and the chain is one carbon short.' },
            { id: 'allyl', label: '$\\smiles{C=CCBr}$' },
            { id: 'ol', label: '$\\smiles{C=CCO}$', miss: 'The last reagent holds an $\\ce{OH}$. It is a poor leaving group, and its proton would turn the enolate back into the ketone.' }] },
          { name: 'Target', show: 'CC1CCC(CC=C)C1=O' }
        ]
      },
      prompt: 'Plan the synthesis of this target. Fill every place, and set the flask so that at least 85% is the enolate you need.',
      answer: { route: { start: 'next', first: 'ox', ion: 'less', last: 'allyl' }, most: '2', share: 0.85, temp: -80 },
      hints: ['Start at the target and look for the bond that the last flask made.', 'Compare the two enolates by the carbon that would carry the new chain.', 'The base is strong, so the flask decides: warm enough to cross the lower barrier once, too cold to come back.'],
      reward: { text: 'Oxidation made the ketone, the cold kept the enolate that forms fastest, and its carbon displaced bromide. The gate has nothing left to hold it shut.' },
      slips: [
        { payload: { route: { start: 'tert', first: 'ox', ion: 'less', last: 'allyl' }, temp: -80, ran: true, full: true } }, { payload: { route: { start: 'next', first: 'ox', ion: 'less', last: 'allyl' }, temp: 25, ran: true, full: true } },
        { payload: { route: { start: 'next', first: 'ox', ion: 'more', last: 'allyl' }, temp: 25, ran: true, full: true } }, { payload: { route: { start: 'next', first: 'ox', ion: 'less', last: 'vinyl' }, temp: -80, ran: true, full: true } }
      ]
    }
  ]
};
