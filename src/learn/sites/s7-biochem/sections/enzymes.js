/**
 * Section 5, Enzyme Mechanisms. The serine enzymes as in Lehninger, 8th ed., Fig. 6-23, side chains cut down to the atoms that react. A peptide
 * bond in neutral water at 25 degrees lasts some 400 years, a barrier near 131 kJ/mol; carboxypeptidase A cuts about 600 a second, near 60 (Radzicka
 * and Wolfenden, J. Am. Chem. Soc. 1996, 118, 6105). Lysozyme's two acids, pKa 6.2 and 3.7: Bartik, Redfield and Dobson, Biophys. J. 1994,
 * 66, 1180. The mirror forms of penicillin G's core were checked in RDKit.
 */
const M = s => `$\\smiles{${s}}$`; const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const D = 'drawing'; const HIS = 'CC1=CN=CN1'; const HISH = 'CC1=C[NH+]=CN1';

export default {
  id: 'enzymes',
  stages: [
    {
      idea: 'steps', title: 'The First Attack', kind: 'arrows', cloud: false,
      lead: [
        { text: 'An enzyme is a protein that speeds up one reaction. It holds a substrate in a binding cavity, its **active site**, where a few side chains stand in just the right places.', mols: { r: 'CCNC(=[NH2+])N', c: 'CC(=O)[O-]' }, place: { r: { holds: [['r.N1h1', 'c.O1'], ['r.N2h2', 'c.O2']] } }, links: 'holds', cloud: false },
        { text: 'An $\\ce{OH}$ group is a weak nucleophile, because attacking leaves it with a proton too many. In an active site a base takes that proton in the same step.', mols: { a: 'CO', b: HIS }, place: { b: { holds: [['a.O1h1', 'b.N1']] } }, links: 'holds', cloud: false }
      ],
      mols: { p: 'CC(=O)NC', s: 'CO', h: HIS }, place: { s: { atom: 's.O1', to: 'p.C2' }, h: { atom: 'h.N1', to: 's.O1h1' } },
      prompt: 'This enzyme cuts proteins. Draw its first step, in which three pairs move and oxygen attacks the amide.',
      answer: {
        steps: [[{ from: 'h.N1:lp', to: 's.O1h1' }, { from: 's.O1-s.O1h1', to: 'p.C2', via: 's.O1' }, { from: 'p.C2-p.O1', to: 'p.O1' }]],
        also: [[[{ from: 'h.N1:lp', to: 's.O1h1' }, { from: 's.O1-s.O1h1', to: 's.O1' }, { from: 's.O1:lp', to: 'p.C2' }, { from: 'p.C2-p.O1', to: 'p.O1' }]]]
      },
      misses: [
        { when: p => from(p, /h\.N1:lp/) && to(p, /^p\.C2$/), msg: 'That nitrogen could attack, but it stands beside the $\\ce{OH}$ group and is turned toward its hydrogen.' },
        { when: p => from(p, /s\.O1:lp/) && !to(p, /s\.O1h1/), msg: 'Oxygen would keep its proton and end with a positive charge. The base beside it can take that proton.' },
        { when: p => from(p, /p\.N1:lp/), msg: 'The nitrogen of the amide shares its pair with the carbonyl, so it is a poor base and a poor nucleophile.' }
      ],
      hints: ['Look for the nitrogen with a free pair and see which hydrogen it points at.', 'When that hydrogen leaves, the pair that held it to oxygen becomes free.', 'That pair goes to the most electron-poor atom nearby, and the carbonyl has to make room.'],
      reward: { text: 'Nitrogen took the proton while oxygen attacked. The base made a strong nucleophile out of a weak one, just where it was needed.' },
      slips: [{ payload: { arrows: [{ from: 's.O1:lp', to: 'p.C2' }, { from: 'p.C2-p.O1', to: 'p.O1' }] } }, { payload: { arrows: [{ from: 'h.N1:lp', to: 'p.C2' }, { from: 'p.C2-p.O1', to: 'p.O1' }] } }]
    },
    {
      idea: 'steps', title: 'The First Piece Leaves', kind: 'arrows', cloud: false,
      mols: { p: 'CCC([O-])(OC)NCC', h: HISH }, place: { h: { atom: 'h.N1h1', to: 'p.N1' } },
      prompt: 'The enzyme is attached now. Draw the step in which nitrogen leaves and takes a proton with it.',
      answer: {
        steps: [[{ from: 'p.O1:lp', to: 'p.C3-p.O1' }, { from: 'p.C3-p.N1', to: 'h.N1h1', via: 'p.N1' }, { from: 'h.N1-h.N1h1', to: 'h.N1' }]],
        also: [[[{ from: 'p.O1:lp', to: 'p.C3-p.O1' }, { from: 'p.C3-p.N1', to: 'p.N1' }, { from: 'p.N1:lp', to: 'h.N1h1' }, { from: 'h.N1-h.N1h1', to: 'h.N1' }]]]
      },
      misses: [
        { when: p => from(p, /p\.C3-p\.O2/), msg: 'That oxygen belongs to the enzyme. If it leaves, the reaction goes back to the start.' },
        { when: p => from(p, /p\.C3-p\.N1/) && !to(p, /h\.N1h1/), msg: 'Without a proton nitrogen would leave with a negative charge, and it is a very poor leaving group that way.' },
        { when: p => to(p, /^p\.C2$/), msg: 'No pair is missing on that carbon.' }
      ],
      hints: ['Look for the negative oxygen, which can form the carbonyl again.', 'Compare the two groups that could leave, and see which one the proton points at.', 'As the carbon lets go of nitrogen, that pair takes the proton from the ring.'],
      reward: { text: 'The carbonyl came back and nitrogen left as an amine. The same ring that took a proton before has now given one.' },
      slips: [{ payload: { arrows: [{ from: 'p.O1:lp', to: 'p.C3-p.O1' }, { from: 'p.C3-p.O2', to: 'p.O2' }] } }, { payload: { arrows: [{ from: 'p.O1:lp', to: 'p.C3-p.O1' }, { from: 'p.C3-p.N1', to: 'p.N1' }] } }]
    },
    {
      idea: 'steps', title: 'Water Frees the Enzyme', kind: 'arrows', cloud: false,
      mols: { a: 'CC(C)C(=O)OC', w: 'O', h: HIS }, place: { w: { atom: 'w.O1', to: 'a.C4' }, h: { atom: 'h.N1', to: 'w.O1h1' } },
      prompt: 'An ester still holds the second piece on the enzyme. Water takes it off. Draw both steps.',
      answer: {
        steps: [
          [{ from: 'h.N1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'a.C4', via: 'w.O1' }, { from: 'a.C4-a.O1', to: 'a.O1' }],
          [{ from: 'a.O1:lp', to: 'a.C4-a.O1' }, { from: 'a.C4-a.O2', to: 'w.O1h1', via: 'a.O2' }, { from: 'h.N1-w.O1h1', to: 'h.N1' }]
        ],
        also: [[
          [{ from: 'h.N1:lp', to: 'w.O1h1' }, { from: 'w.O1-w.O1h1', to: 'w.O1' }, { from: 'w.O1:lp', to: 'a.C4' }, { from: 'a.C4-a.O1', to: 'a.O1' }],
          [{ from: 'a.O1:lp', to: 'a.C4-a.O1' }, { from: 'a.C4-a.O2', to: 'a.O2' }, { from: 'a.O2:lp', to: 'w.O1h1' }, { from: 'h.N1-w.O1h1', to: 'h.N1' }]
        ]]
      },
      misses: [
        { when: p => from(p, /w\.O1:lp/) && !to(p, /w\.O1h/), msg: 'Water would keep both protons and end with a positive charge. The base beside it can take one.' },
        { when: { step: 1, from: 'w.O1-a.C4' }, msg: 'Then water leaves again and the piece stays on the enzyme.' },
        { when: p => from(p, /a\.C4-a\.O2/) && to(p, /^a\.O2$/), msg: 'The oxygen of the enzyme leaves, but it takes back the proton it gave up at the start.' }
      ],
      hints: ['Compare this with the first attack: water stands where the $\\ce{OH}$ of the enzyme stood.', 'In the second step the carbonyl forms again, so look for the group that has to leave.', 'The ring gives its proton to the oxygen that leaves.'],
      reward: { text: 'Water did what the enzyme\'s own $\\ce{OH}$ did before. The enzyme is back as it was and can cut the next amide.' },
      slips: [{ payload: { arrows: [{ from: 'w.O1:lp', to: 'a.C4' }, { from: 'a.C4-a.O1', to: 'a.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C4-a.O1' }, { from: 'w.O1-a.C4', to: 'w.O1' }] } }]
    },
    {
      idea: 'steps', title: 'Put the Steps in Order', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      mols: { a: 'CCC(=O)SC', b: 'CCC(=O)[O-]', c: 'CCC([O-])(SC)NC', d: 'CCC(O)([O-])SC' },
      prompt: `Another enzyme cuts ${M('CCC(=O)NC')} with a sulfur of its own. Tap what forms along the way, in order.`,
      answer: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] },
      misses: [
        { when: { first: 'd.C1' }, msg: 'The first one you tapped has already lost its nitrogen and gained an oxygen from water.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has a carbonyl and no nitrogen. Nitrogen can leave only after sulfur has attacked.' },
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has let go of the sulfur, so it comes at the end.' },
        { when: p => p.sites[0] === 'c.C1', msg: 'The start is right. Attack and collapse take turns, so carbonyls and carbons with four single bonds do too.' }
      ],
      hints: ['Look at whether nitrogen, sulfur or a new oxygen is on the middle carbon of each one.', 'Compare the ones with a carbonyl to the ones with four single bonds.', 'Sulfur attacks, nitrogen leaves, water attacks, sulfur leaves.'],
      reward: { text: 'Attack, collapse, attack, collapse. Sulfur holds one piece for a moment, until water takes its place.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'd.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['d.C1', 'a.C1', 'c.C1', 'b.C1'] } }]
    },
    {
      idea: 'fast', title: 'Downhill but Slow', kind: 'energy', cloud: false,
      lead: [
        { text: 'Cutting a protein with water gives off energy, yet in water alone one of its peptide bonds lasts about 400 years. The barrier is that high. An enzyme gives the reaction another way, over a lower barrier.' }
      ],
      energy: { start: { mols: { a: 'CC(=O)NCC(=O)[O-]' } }, ask: 'mark', kinds: ['well', 'peak'], paths: [{ id: 'A', barrier: 131, product: -10, mols: { a: 'CC(=O)[O-]', b: '[NH3+]CC(=O)[O-]' } }, { id: 'B', barrier: 60, product: -10, mols: { a: 'CC(=O)[O-]', b: '[NH3+]CC(=O)[O-]' } }] },
      prompt: 'Way A is water alone, and way B is an enzyme. Mark the one place whose height explains the enzyme\'s speed.',
      answer: { marks: ['peak:B'] },
      misses: [
        { when: p => p.marks.includes('B') || p.marks.includes('A'), msg: 'The product lies at the same height on both ways, so it cannot explain the difference.' },
        { when: p => p.marks.includes('start'), msg: 'Both ways begin at the same height, so the start cannot explain the difference.' },
        { when: p => p.marks.includes('peak:A'), msg: 'That is the climb without the enzyme. It explains why water alone is so slow.' }
      ],
      hints: ['Look for what differs between the two ways.', 'Compare the starts, the ends and the tops.', 'The lower the climb, the more molecules get over it each second.'],
      reward: { text: 'Start and product are the same on both ways. Only the barrier is lower, so the enzyme changes the speed and not how far the reaction goes.' },
      slips: [{ payload: { marks: ['B'] } }, { payload: { marks: ['peak:A'] } }, { payload: { marks: ['start'] } }]
    },
    {
      idea: 'known', title: 'Carbon Dioxide Falls Off', kind: 'arrows',
      lead: [
        { text: `Many enzymes hold a ketone by turning it into an imine, ${M('CC(C)=NC')}, with a side chain that ends in $\\ce{NH2}$. With a proton on it, nitrogen takes up electrons more readily than a carbonyl oxygen does.`, mols: { a: 'CC(=[NH+]C)C' } }
      ],
      mols: { a: 'CC(=[NH+]C)CC(=O)[O-]' },
      prompt: 'This molecule is held in an active site and loses $\\ce{CO2}$. Draw the three arrows.',
      answer: { steps: [[{ from: 'a.O2:lp', to: 'a.C5-a.O2' }, { from: 'a.C4-a.C5', to: 'a.C2-a.C4' }, { from: 'a.C2-a.N1', to: 'a.N1' }]] },
      misses: [
        { when: p => from(p, /a\.C4-a\.C5/) && to(p, /^a\.C4$/), msg: 'That leaves a negative charge on carbon. The positive nitrogen two bonds away can take the pair instead.' },
        { when: p => p.arrows.length < 3 && from(p, /a\.O2:lp/), msg: 'The carbon between the two oxygens would have five bonds. Another of its bonds has to break as the new one forms.' },
        { when: p => from(p, /a\.O2:lp/) && to(p, /^a\.C2$/), msg: 'Oxygen could attack there and close a ring, but then no $\\ce{CO2}$ would leave.' }
      ],
      hints: ['Look for the pair that can make a second C=O bond at the end of the chain.', 'The bond that holds $\\ce{CO2}$ to the chain breaks, so see where its pair can go.', 'Follow the electrons from negative oxygen to positive nitrogen.'],
      reward: { text: 'The pair of the broken bond ran on to nitrogen. The enzyme made a place for the electrons, so the bond could break.' },
      slips: [{ payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C5-a.O2' }, { from: 'a.C4-a.C5', to: 'a.C4' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C5-a.O2' }] } }]
    },
    {
      idea: 'ph', title: 'The Best pH for an Enzyme', kind: 'ph', view: D, stack: true,
      mols: { a: 'CCC(=O)O', b: 'CC(=O)O' }, tags: { a: 'gives a proton', b: 'must be negative' }, ph: { groups: [{ atom: 'a.O2', pka: 6.2 }, { atom: 'b.O2', pka: 3.7 }], start: 7 },
      prompt: 'An enzyme in tears works only when one acid holds its proton and the other has lost it. Make 80% of it ready.',
      answer: { holds: ['a.O2'], bare: ['b.O2'], share: 0.8, ph: 5 },
      hints: ['Look at which of the two acids has the higher $\\mathrm{p}K_a$.', 'Compare the drawing on the two sides of each mark.', 'Between the two marks, stay far enough from both.'],
      reward: { text: 'Near pH 5 both acids are in the right form in nine of ten molecules. More acid or less acid spoils one of them, so the enzyme slows down.' },
      slips: [{ payload: { ph: 7 } }, { payload: { ph: 3 } }, { payload: { ph: 6 } }]
    },
    {
      idea: 'steps', title: 'Stuck in the Active Site', kind: 'arrows', cloud: false, hide: ['charges'],
      lead: [
        { text: 'An **inhibitor** is a molecule that stops an enzyme. Some only fill the active site for a while. Others react with the enzyme and stay joined to it.', mols: { a: 'CC(=O)OC1=CC=CC=C1C(=O)[O-]' }, view: D }
      ],
      mols: { p: 'CC1(C)S[C@@H]2[C@H](NC(C)=O)C(=O)N2[C@H]1C(=O)[O-]', s: 'C[O-]' }, place: { s: { atom: 's.O1', to: 'p.C8', side: -1 } },
      prompt: 'This is the core of penicillin. An oxygen of a bacterial enzyme opens its strained amide. Draw both steps.',
      answer: { steps: [[{ from: 's.O1:lp', to: 'p.C8' }, { from: 'p.C8-p.O2', to: 'p.O2' }], [{ from: 'p.O2:lp', to: 'p.C8-p.O2' }, { from: 'p.C8-p.N2', to: 'p.N2' }]] },
      misses: [
        { when: p => to(p, /^p\.C6$/), msg: 'That amide is in no ring, so opening it relieves no strain.' },
        { when: { step: 1, from: 's.O1-p.C8' }, msg: 'Then the enzyme goes free. The ring of four has another bond that is ready to break.' },
        { when: { step: 1, from: 'p.C5-p.C8' }, msg: 'Carbon is a far worse leaving group than nitrogen.' }
      ],
      hints: ['Look for the amide whose atoms are part of a ring of four.', 'Compare the bonds of the carbon that was attacked, and see which one opens the ring.', 'The carbonyl forms again and nitrogen leaves with its pair.'],
      reward: { text: 'The ring of four opened and its strain was gone. The piece stays on the enzyme as an ester, so the bacterium can no longer build its wall.' },
      slips: [{ payload: { arrows: [{ from: 's.O1:lp', to: 'p.C6' }, { from: 'p.C6-p.O1', to: 'p.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'p.O2:lp', to: 'p.C8-p.O2' }, { from: 's.O1-p.C8', to: 's.O1' }] } }]
    },
    {
      idea: 'known', title: 'Four Arrows at Once', kind: 'arrows', cloud: false, view: 'model',
      lead: [
        { text: 'Sugars are broken down by the reactions of enolates. In a flask a strong base has to make the enolate. In an active site a weak base is enough, if an acid gives the oxygen a proton in the same step.', mols: { a: 'CC(O)=CC' } }
      ],
      mols: { d: 'O=C(CO)COP(=O)([O-])[O-]', b: 'CC(=O)[O-]', h: HIS }, place: { b: { atom: 'b.O2', to: 'd.C2h1' }, h: { atom: 'h.N2h1', to: 'd.O1' } },
      prompt: 'In one step this ketone gets a C=C bond between two carbons that hold oxygen. Draw all the arrows.',
      answer: {
        steps: [[{ from: 'b.O2:lp', to: 'd.C2h1' }, { from: 'd.C2-d.C2h1', to: 'd.C1-d.C2' }, { from: 'd.C1-d.O1', to: 'h.N2h1', via: 'd.O1' }, { from: 'h.N2-h.N2h1', to: 'h.N2' }]],
        also: [[[{ from: 'b.O2:lp', to: 'd.C2h1' }, { from: 'd.C2-d.C2h1', to: 'd.C1-d.C2' }, { from: 'd.O1:lp', to: 'h.N2h1' }, { from: 'd.C1-d.O1', to: 'd.O1' }, { from: 'h.N2-h.N2h1', to: 'h.N2' }]]]
      },
      misses: [
        { when: p => to(p, /d\.O2h1/), msg: 'That proton is on oxygen, and losing it leads nowhere. A carbon beside the carbonyl has a hydrogen too.' },
        { when: p => from(p, /d\.C2-d\.C2h/) && to(p, /^d\.C2$/), msg: 'That leaves the charge on carbon. The carbonyl beside it can take the pair.' },
        { when: p => p.arrows.length < 4 && from(p, /d\.C1-d\.O1/) && to(p, /^d\.O1$/), msg: 'That gives an enolate. In this active site oxygen is never left with the charge, because an N–H points straight at it.' }
      ],
      hints: ['Look for the hydrogen that the negative oxygen points at, and for the one that points at the carbonyl.', 'Follow the pair of the C–H bond toward the carbonyl.', 'Every atom that gains a pair gives one up, except the nitrogen at the end.'],
      reward: { text: 'One proton left as another arrived, so no strong base was needed. The double bond now joins the two carbons.' },
      slips: [{ payload: { arrows: [{ from: 'b.O2:lp', to: 'd.C2h1' }, { from: 'd.C2-d.C2h1', to: 'd.C2' }] } }, { payload: { arrows: [{ from: 'b.O2:lp', to: 'd.C2h1' }, { from: 'd.C2-d.C2h1', to: 'd.C1-d.C2' }, { from: 'd.C1-d.O1', to: 'd.O1' }] } }]
    }
  ]
};
