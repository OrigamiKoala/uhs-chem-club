/** Section 6, Which Face Reacts: syn and anti addition, epoxides opened in base and in acid, and the less crowded face. One mirror form of each product is drawn. */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));

export default {
  id: 'faces',
  stages: [
    {
      idea: 'sides', title: 'Past the Bridge', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'A double bond is flat, so it has two faces. If both new groups join the same face, the addition is **syn**.', mols: { a: 'Cl[C@H]1CCCC[C@H]1Cl' }, view: D },
        { text: 'If they join opposite faces, the addition is **anti**. A ring keeps the record, because it cannot turn one carbon to the other side.', mols: { a: 'Cl[C@H]1CCCC[C@@H]1Cl' }, view: D }
      ],
      mols: { sub: 'C1CC[C@H]2[C@@H](C1)[Br+]2', b1: '[Br-]', b2: '[Br-]', b3: '[Br-]' },
      place: { b1: { atom: 'b1.Br1', to: 'sub.Br1', gap: 4 }, b2: { atom: 'b2.Br1', to: 'sub.C4', away: 'sub.Br1', gap: 3.2 }, b3: { atom: 'b3.Br1', to: 'sub.C4h1', gap: 3.2 } },
      prompt: 'Three bromides stand near this ring. Which one can open the bridge from where it is?',
      answer: { sites: ['b2.Br1'], exact: true },
      misses: [
        { when: has(['b1.Br1']), msg: 'That one faces the bromine of the bridge, whose shell is full. The carbons lie behind it.' },
        { when: has(['b3.Br1']), msg: 'That one faces a hydrogen. It is not in line with the bond that has to break.' },
        { when: p => /^sub\./.test(p.sites[0]), msg: 'That belongs to the ring. Mark one of the three separate bromides.' }
      ],
      hints: ['Look at the two bonds that hold the bridge.', 'Compare where each bromide stands with the line of one of those bonds.', 'A pair joins a carbon from the side opposite the bond that breaks.'],
      reward: { text: 'This bromide stands behind the carbon, opposite the bond that breaks. The two bromines end up on opposite faces of the ring, so the addition is anti.' },
      slips: [{ payload: { sites: ['b1.Br1'] } }, { payload: { sites: ['b3.Br1'] } }]
    },
    {
      idea: 'sides', title: 'Both Oxygens at Once', kind: 'choice', view: D, cloud: false,
      mols: { a: 'C1=CCCC1' }, after: { mols: { a: 'O[C@H]1CCC[C@H]1O' }, cloud: false },
      prompt: 'Two oxygens of one $\\ce{MnO4-}$ ion join this double bond in a single step, and water frees them as $\\ce{OH}$ groups. Which product forms?',
      options: [{ id: 'trans', mols: { a: 'O[C@H]1CCC[C@@H]1O' } }, { id: 'cis', mols: { a: 'O[C@H]1CCC[C@H]1O' } }, { id: 'one', mols: { a: 'OC1CCCC1' } }],
      answer: { choice: 'cis' },
      misses: [
        { when: { choice: 'trans' }, msg: 'There the two oxygens are on opposite faces. One small ion lies on one face of the ring, and it cannot reach round to the other.' },
        { when: { choice: 'one' }, msg: 'That has a single $\\ce{OH}$. Both carbons of the double bond gained an oxygen.' }
      ],
      hints: ['Picture the ion lying on one face of the flat double bond.', 'Compare which face each of its two oxygens can reach.', 'If both bonds form in one step from one ion, they form on one face.'],
      reward: { text: 'Both oxygens came from the same face, so this is a syn addition. The product has a mirror plane: it is a meso compound.' },
      slips: [{ payload: { choice: 'trans' } }, { payload: { choice: 'one' } }]
    },
    {
      idea: 'epox', title: 'Open a Small Ring', kind: 'arrows',
      lead: [
        { text: 'A ring of three with one oxygen is an **epoxide**. Its bond angles are compressed to about $60^\\circ$, far from the $109.5^\\circ$ they have elsewhere, so the ring opens easily.', mols: { a: 'CC1CO1' } },
        { text: 'A strong nucleophile opens it in one step, as in $S_N2$: from behind, at the carbon with more room. Oxygen leaves the carbon but stays on the molecule, with a negative charge.', mols: { a: 'CC1CO1' } }
      ],
      mols: { sub: 'CC1(C)CO1', nu: 'C[O-]' }, place: { nu: { atom: 'nu.O1', to: 'sub.C2-sub.C4', away: 'sub.O1', gap: 3.6 } },
      prompt: 'Draw the arrows by which this strong nucleophile opens the epoxide.',
      answer: { steps: [[{ from: 'nu.O1:lp', to: 'sub.C4' }, { from: 'sub.C4-sub.O1', to: 'sub.O1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'sub.C2'), msg: 'That carbon holds two more carbon groups, and they are in the way of an attack from behind.' },
        { when: p => p.arrows.some(a => a.to === 'sub.O1' && /^nu/.test(a.from)), msg: 'That oxygen is already rich in electrons and its shell is full.' }
      ],
      hints: ['Look at the two ring carbons that are joined to oxygen.', 'Compare how crowded they are, seen from the side opposite the oxygen.', 'When a pair joins a carbon that is full, the bond from that carbon to oxygen has to break.'],
      reward: { text: 'The nucleophile joined the $\\ce{CH2}$ carbon, which has the most room, and the bond to oxygen broke. Later that oxygen takes a proton and becomes $\\ce{OH}$.' },
      slips: [
        { payload: { arrows: [{ from: 'nu.O1:lp', to: 'sub.C2' }, { from: 'sub.C2-sub.O1', to: 'sub.O1' }] } }, { payload: { arrows: [{ from: 'nu.O1:lp', to: 'sub.C4' }] } },
        { payload: { arrows: [{ from: 'nu.O1:lp', to: 'sub.O1' }] } }
      ]
    },
    {
      idea: 'epox', title: 'The Same Ring in Acid', kind: 'arrows',
      lead: [{ text: 'With a proton on its oxygen, an epoxide resembles bromine\'s bridge: the oxygen carries a positive charge, and the more branched carbon takes a larger share of it.', mols: { a: 'C[C@@H]1C[OH+]1' } }],
      mols: { sub: 'CC1OC1(C)C', acid: 'C[OH2+]', m: 'CO' }, place: { acid: { atom: 'acid.O1h1', to: 'sub.O1' }, m: { atom: 'm.O1', to: 'sub.C2-sub.C3', away: 'sub.O1', gap: 3.6 } },
      prompt: 'First acid gives the oxygen a proton. Then $\\ce{CH3OH}$ opens the ring. Draw the arrows for each step.',
      answer: { steps: [
        [{ from: 'sub.O1:lp', to: 'acid.O1h1' }, { from: 'acid.O1-acid.O1h1', to: 'acid.O1' }],
        [{ from: 'm.O1:lp', to: 'sub.C3' }, { from: 'sub.C3-sub.O1', to: 'sub.O1' }]
      ], also: [[
        [{ from: 'sub.O1:lp', to: 'acid.O1h1' }, { from: 'acid.O1-acid.O1h1', to: 'acid.O1' }],
        [{ from: 'acid.O1:lp', to: 'sub.C3' }, { from: 'sub.C3-sub.O1', to: 'sub.O1' }]
      ]] },
      misses: [
        { when: { step: 0, from: 'm.O1:lp' }, msg: 'This nucleophile has no charge and is weak. The ring does not open for it until acid has done its part.' },
        { when: p => p.arrows.some(a => a.to === 'sub.C2'), msg: 'That end has more room, but the oxygen is charged now. Compare how the two carbons share the positive charge.' }
      ],
      hints: ['Look for the atom of the ring that can take a proton.', 'Once it is charged, compare the carbon groups on the two ring carbons.', 'The bond that breaks is the longer and weaker one, and the pair joins that same carbon.'],
      reward: { text: 'In acid the ring opened at the carbon with more carbon groups, from the side opposite oxygen. In base it had opened at the carbon with fewer.' },
      slips: [
        { payload: { arrows: [{ from: 'm.O1:lp', to: 'sub.C3' }, { from: 'sub.C3-sub.O1', to: 'sub.O1' }] } }, { payload: { arrows: [{ from: 'sub.O1:lp', to: 'acid.O1h1' }] } },
        { step: 1, payload: { arrows: [{ from: 'm.O1:lp', to: 'sub.C2' }, { from: 'sub.C2-sub.O1', to: 'sub.O1' }] } }
      ]
    },
    {
      idea: 'boron', title: 'End and Face Together', kind: 'choice', view: D, cloud: false,
      mols: { a: 'CC1=CCCC1' }, after: { mols: { a: 'C[C@@H]1CCC[C@H]1O' }, cloud: false },
      prompt: 'This ring goes through hydroboration, then peroxide and base, which put $\\ce{OH}$ exactly where boron was. Which alcohol forms?',
      options: [{ id: 'cis', mols: { a: 'C[C@H]1CCC[C@H]1O' } }, { id: 'tert', mols: { a: 'CC1(O)CCCC1' } }, { id: 'trans', mols: { a: 'C[C@@H]1CCC[C@H]1O' } }],
      answer: { choice: 'trans' },
      misses: [
        { when: { choice: 'cis' }, msg: 'There $\\ce{OH}$ and $\\ce{CH3}$ are on one side, so the new hydrogen is on the other side from $\\ce{OH}$. Boron and hydrogen came to the ring together.' },
        { when: { choice: 'tert' }, msg: 'That has $\\ce{OH}$ on the more branched carbon. Boron joins the end with more room.' }
      ],
      hints: ['First decide which carbon boron joins.', 'Then compare the faces that boron and hydrogen come to, given that both bonds form in one step.', 'The incoming hydrogen places the $\\ce{CH3}$ group of its carbon on the opposite face.'],
      reward: { text: 'Boron and hydrogen joined one face, so hydroboration is a syn addition. The $\\ce{OH}$ took boron\'s place, and $\\ce{CH3}$ was left on the opposite side.' },
      slips: [{ payload: { choice: 'cis' } }, { payload: { choice: 'tert' } }]
    },
    {
      idea: 'sides', title: 'Hydrogen on a Metal', kind: 'choice', view: D, cloud: false,
      lead: [{ text: 'Hydrogen gas adds to an alkene on the surface of a metal such as palladium. The metal holds separate hydrogen atoms, and the double bond lies down on them.', mols: { a: 'CC=CC' }, cloud: false }],
      mols: { a: 'CC1=C(C)CCCC1' }, after: { mols: { a: 'C[C@H]1CCCC[C@H]1C' }, cloud: false },
      prompt: 'This alkene takes up two hydrogens on a metal surface. Which product forms?',
      options: [{ id: 'pair', mols: { a: 'C[C@H]1CCCC[C@@H]1C', b: 'C[C@@H]1CCCC[C@H]1C' } }, { id: 'cis', mols: { a: 'C[C@H]1CCCC[C@H]1C' } }, { id: 'ring', mols: { a: 'CC1CCCCC1' } }],
      answer: { choice: 'cis' },
      misses: [
        { when: { choice: 'pair' }, msg: 'In both of those the two $\\ce{CH3}$ groups are on opposite sides, so the two hydrogens would have come from opposite faces.' },
        { when: { choice: 'ring' }, msg: 'A carbon group has gone missing there. Hydrogen joins the double bond and removes nothing.' }
      ],
      hints: ['Picture the flat double bond lying on the metal.', 'Compare the face that meets the metal with the face that points away.', 'If both hydrogens come from below, see where that leaves the groups that were in the plane.'],
      reward: { text: 'Both hydrogens added from the metal\'s side, a syn addition, placing both groups on the opposite side. The product is a meso compound.' },
      slips: [{ payload: { choice: 'pair' } }, { payload: { choice: 'ring' } }]
    },
    {
      idea: 'openface', title: 'A Crowded Side', kind: 'pick', touch: ['molecule'], one: true, cloud: false,
      lead: [{ text: 'The two faces of a double bond are not always alike. If a large group stands on one of them, a molecule that comes from that side meets it first.', mols: { a: 'C[C@@H]1CCC=C1' }, cloud: false }],
      mols: { a: 'CC(C)(C)[C@H]1CCC=C1', b: 'B', c: 'B' }, place: { b: { atom: 'b.B1', to: 'a.C8-a.C9', side: -1, gap: 3.3 }, c: { atom: 'c.B1', to: 'a.C8-a.C9', side: 1, gap: 3.3 } },
      prompt: 'Two $\\ce{BH3}$ molecules come toward this double bond from opposite faces. Which one reaches it more easily?',
      answer: { sites: ['b.B1'], exact: true },
      misses: [
        { when: p => /^[bc]\./.test(p.sites[0]), msg: 'Turn the model and look at that side of the ring. The large group stands on the same side.' },
        { when: has(['a.C1']), msg: 'That is the ring. Mark one of the two boron molecules.' }
      ],
      hints: ['Turn the model until you see the ring edge on.', 'Compare what stands above the ring with what stands below it.', 'The face without the large group is easier to reach.'],
      reward: { text: 'The large group stands on the other face, so most molecules join from this one. The new groups end up opposite the large one.' },
      slips: [{ payload: { sites: ['c.B1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'openface', title: 'A Bridge Over a Ring', kind: 'pick', touch: ['molecule'], one: true, cloud: false,
      mols: { a: 'C1CC2CC1C=C2', b: 'B', c: 'B' }, place: { b: { atom: 'b.B1', to: 'a.C6-a.C7', side: 1, gap: 3.3 }, c: { atom: 'c.B1', to: 'a.C6-a.C7', side: -1, gap: 3.3 } },
      prompt: 'This ring has a bridge across it. Which $\\ce{BH3}$ molecule reaches the double bond more easily?',
      answer: { sites: ['c.B1'], exact: true },
      misses: [
        { when: p => /^[bc]\./.test(p.sites[0]), msg: 'Look at what that side of the ring holds. Two hydrogens of the longer bridge point toward the boron there.' },
        { when: has(['a.C1']), msg: 'That is the ring. Mark one of the two boron molecules.' }
      ],
      hints: ['Turn the model until you look along the double bond.', 'On one face stands the bridge of one carbon, and on the other the bridge of two.', 'Compare the hydrogens that point toward the double bond on each side.'],
      reward: { text: 'The short bridge has one hydrogen over its face, and the long bridge has two over the other. Most molecules join from the side of the short bridge.' },
      slips: [{ payload: { sites: ['b.B1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'epox', title: 'End, Face and Form', kind: 'choice', view: D, cloud: false,
      mols: { a: 'C[C@]12CCCC[C@H]1O2' }, after: { mols: { sub: 'C[C@]12CCCC[C@H]1[OH+]2', m: 'CO' }, place: { m: { atom: 'm.O1', to: 'sub.C2', away: 'sub.O1' } }, play: [[{ from: 'm.O1:lp', to: 'sub.C2' }, { from: 'sub.C2-sub.O1', to: 'sub.O1' }]] },
      prompt: 'This epoxide is opened by $\\ce{CH3OH}$ with a trace of strong acid. Which product forms?',
      options: [{ id: 'a', mols: { a: 'CO[C@@]1(C)CCCC[C@H]1O' } }, { id: 'b', mols: { a: 'CO[C@]1(C)CCCC[C@H]1O' } }, { id: 'c', mols: { a: 'CO[C@@H]1CCCC[C@@]1(C)O' } }, { id: 'd', mols: { a: 'CO[C@@]1(C)CCCC[C@@H]1O' } }],
      answer: { choice: 'b' },
      misses: [
        { when: { choice: 'a' }, msg: 'That has the new oxygen on the side the old one was on. The carbon that is attacked turns over.' },
        { when: { choice: 'c' }, msg: 'That is what a strong nucleophile would give, at the end with more room. This flask holds acid.' },
        { when: { choice: 'd' }, msg: 'There the $\\ce{OH}$ is on the other side of the ring. Its carbon was not attacked, so its bond to oxygen should be as it was.' }
      ],
      hints: ['Decide first at which end the ring opens in acid.', 'Then compare the side the new oxygen comes from with the side the old one is on.', 'Only the carbon that is attacked turns over, and the other keeps its bond to oxygen.'],
      reward: { text: 'Acid sends the nucleophile to the more branched carbon, and it joins from behind. That carbon turned over, and the other kept its form.' },
      slips: [{ payload: { choice: 'a' } }, { payload: { choice: 'c' } }, { payload: { choice: 'd' } }]
    }
  ]
};
