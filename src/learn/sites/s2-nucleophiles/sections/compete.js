/**
 * Section 6, Substitution or Elimination. 2-bromo-3-methylbutane: cyanide in DMSO replaces bromine, tert-butoxide gives mostly the alkene at
 * the end of the chain, ethoxide mostly the one in the middle, and warm water the rearranged alcohol (Clayden, Organic Chemistry, ch. 15, 17
 * and 36). A primary bromide gives about 90% substitution with ethoxide and about 85% elimination with tert-butoxide. Cyclic secondary
 * bromides with ethoxide give mostly elimination. Heat favors elimination, because one particle becomes two (Clayden, ch. 17).
 */
const swap = (nu, c, lg) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${lg}`, to: lg }];
const e2 = (b, h, c, d, lg) => [{ from: `${b}:lp`, to: h }, { from: `${c}-${h}`, to: `${c}-${d}` }, { from: `${d}-${lg}`, to: lg }];

export default {
  id: 'compete',
  stages: [
    {
      idea: 'paths', title: 'Attack or Take?', kind: 'arrows',
      lead: [
        { text: 'Start with the carbon that holds the leaving group. With one carbon group on it, it is open to attack. With three, attack from behind is out.', mols: { a: 'CCI', b: 'CC(C)(C)I' }, stack: true, cloud: false },
        { text: 'Then look at the other particle. A strong base takes a hydrogen where attack is hard. Ions such as $\\ce{I-}$, $\\ce{CN-}$ and $\\ce{N3-}$ attack well but are weak bases.', mols: { a: '[I-]', b: '[C-]#N', c: '[N-]=[N+]=[N-]' }, stack: true, cloud: false },
        { text: 'If the other particle is neutral and weak, nothing happens until the group leaves by itself. That needs a crowded carbon.', mols: { w: 'O', a: 'CC(C)(C)I' } }
      ],
      mols: { n: '[N-]=[N+]=[N-]', s: { smiles: 'CCCCBr', folds: [['Br1', 'C4', 'C3', 'C2', 60], ['C4', 'C3', 'C2', 'C1', 180]] } }, place: { n: { atom: 'n.N1', to: 's.C4', away: 's.Br1' } },
      prompt: 'Draw the arrows for the reaction that happens between these two.',
      answer: { steps: [swap('n.N1', 's.C4', 's.Br1')] },
      misses: [
        { when: p => p.arrows.some(a => /^s\.C\d+h/.test(a.to)), msg: 'This ion is a weak base, so it takes hardly any hydrogens. Look at how open the carbon with bromine is.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from === 's.C4-s.Br1', msg: 'That would leave a positive charge with only one carbon beside it. Its energy is too high for that.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 's.C4', msg: 'That carbon would now have five bonds. A second pair has to leave in the same step.' }
      ],
      hints: ['Look at how many carbon groups sit on the carbon with bromine.', 'Compare how well this ion attacks with how well it takes a proton.', 'With an open carbon and a weak base, the pair goes to carbon.'],
      reward: { text: 'The carbon is open and the ion attacks well but is a weak base. The result is a one-step substitution.' },
      slips: [{ payload: { arrows: e2('n.N1', 's.C3h1', 's.C3', 's.C4', 's.Br1') } }, { payload: { arrows: [{ from: 's.C4-s.Br1', to: 's.Br1' }] } }]
    },
    {
      idea: 'paths', title: 'Change the Ion', kind: 'arrows', cloud: false,
      mols: { b: 'CC(C)(C)[O-]', s: 'CCCCCBr' }, place: { b: { atom: 'b.O1', to: 's.C4h1' } },
      prompt: 'Draw the arrows for the main reaction between these two.',
      answer: { steps: [e2('b.O1', 's.C4h1', 's.C4', 's.C5', 's.Br1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 's.C5'), msg: 'The carbon is open, but this ion is too wide to get behind it easily.' },
        { when: p => p.arrows.some(a => /^s\.C[1235]h/.test(a.to)), msg: 'That hydrogen is not on the carbon next to the one with bromine.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'More pairs have to move. Check the bonds on the hydrogen, and then on the two carbons.' }
      ],
      hints: ['Look at the groups around the oxygen of the ion.', 'Compare how easily it reaches a hydrogen with how easily it reaches a carbon.', 'A strong base that is too wide to attack takes a hydrogen instead.'],
      reward: { text: 'Even on an open carbon, a bulky strong base gives mostly elimination. A small ion would have attacked the carbon.' },
      slips: [{ payload: { arrows: swap('b.O1', 's.C5', 's.Br1') } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 's.C4h1' }] } }]
    },
    {
      idea: 'paths', title: 'Only a Neutral Partner', kind: 'choice',
      mols: { a: 'CCC(C)(Br)CC', m: 'CO' },
      prompt: 'This bromide is dissolved in the smaller molecule at room temperature. What happens first?',
      options: [
        { id: 'attack', label: 'Oxygen attacks carbon as bromide leaves' },
        { id: 'base', label: 'Oxygen takes a hydrogen as bromide leaves' },
        { id: 'leave', label: 'Bromide leaves by itself' },
        { id: 'none', label: 'Nothing happens' }
      ],
      answer: { choice: 'leave' }, after: { play: [[{ from: 'a.C3-a.Br1', to: 'a.Br1' }]] },
      misses: [
        { when: { choice: 'attack' }, msg: 'Three carbon groups surround that carbon, so nothing can get behind it.' },
        { when: { choice: 'base' }, msg: 'That one-step path needs a strong base. Here oxygen has no charge.' },
        { when: { choice: 'none' }, msg: 'Think about how low the energy of the carbocation would be, with three carbon neighbors.' }
      ],
      hints: ['Look at how crowded the carbon with bromine is, and at the charge on the other molecule.', 'Compare what a weak, neutral molecule can do with what an ion can do.', 'If nothing can push the group out, ask whether the carbon could manage without it.'],
      reward: { text: 'The carbon is too crowded to attack, and the other molecule is too weak a base. So bromide leaves first, and a carbocation forms.' },
      slips: [{ payload: { choice: 'attack' } }, { payload: { choice: 'base' } }, { payload: { choice: 'none' } }]
    },
    {
      idea: 'e1', title: 'Turn Up the Heat', kind: 'choice', cloud: false,
      mols: { a: 'CC[C+](CC)CC', w: 'O' }, place: { w: { atom: 'w.O1', to: 'a.C3' } },
      prompt: 'This ion forms in water and can go on in two ways. Which product gains when the flask is heated?',
      options: [{ id: 'alcohol', mols: { m: 'CCC(O)(CC)CC' } }, { id: 'alkene', mols: { m: 'CC=C(CC)CC' } }, { id: 'moved', mols: { m: 'CCC(CC)C(C)O' } }],
      answer: { choice: 'alkene' },
      after: { mols: { a: 'CC[C+](CC)CC', w: 'O' }, place: { w: { atom: 'w.O1', to: 'a.C2h1' } }, play: [[{ from: 'w.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2-a.C3' }]] },
      misses: [
        { when: { choice: 'alcohol' }, msg: 'That forms when water adds to the ion, so two particles become one. Heat helps the path that makes more particles.' },
        { when: { choice: 'moved' }, msg: 'To get there, the charge would have to move to a carbon with fewer neighbors.' }
      ],
      hints: ['Look at what water does in each case: it joins the ion, or it takes a proton from it.', 'Compare how many separate particles there are after each path.', 'Heat favors the path that ends with more particles.'],
      reward: { text: 'When water takes a proton, the ion and water end as two particles. In substitution they end as one, so heat favors the alkene.' },
      slips: [{ payload: { choice: 'alcohol' } }, { payload: { choice: 'moved' } }]
    },
    {
      idea: 'paths', title: 'In Between', kind: 'arrows', cloud: false,
      mols: { b: 'CC[O-]', s: 'BrC1CCCC1' }, place: { b: { atom: 'b.O1', to: 's.C2h1' } },
      prompt: 'This ion is a strong base, and the mixture is warm. Draw the arrows for the main reaction.',
      answer: { steps: [e2('b.O1', 's.C2h1', 's.C2', 's.C1', 's.Br1')], also: [[e2('b.O1', 's.C2h2', 's.C2', 's.C1', 's.Br1')]] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 's.C1'), msg: 'Two carbon groups slow the attack on that carbon. A strong base has a faster way to react.' },
        { when: p => p.arrows.some(a => a.to === 's.C1h1' || /^s\.C[34]h/.test(a.to)), msg: 'That hydrogen is not on a carbon next to the one with bromine.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'More pairs have to move. Check the bonds on the hydrogen, and then on the two carbons.' }
      ],
      hints: ['Look at how many carbon groups sit on the carbon with bromine.', 'Compare this carbon with an open one and with one that has three groups.', 'On a carbon in between, a strong base mostly takes a hydrogen, and warmth helps.'],
      reward: { text: 'Two groups on the carbon slow the attack, so the strong base mostly takes a hydrogen. A weak base such as $\\ce{I-}$ would have attacked.' },
      slips: [{ payload: { arrows: swap('b.O1', 's.C1', 's.Br1') } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 's.C2h1' }] } }]
    },
    {
      idea: 'solvent', title: 'Which Solvent Turns It Over?', kind: 'pick', touch: ['molecule'], stack: true, one: true, cloud: false,
      lead: [{ text: 'A protic solvent does two things. It holds the nucleophile back, and it surrounds the ions that form when a leaving group goes by itself, which makes that easier.', mols: { m: 'O', i: '[Br-]' }, place: { m: { atom: 'm.O1h1', to: 'i.Br1' } } }],
      mols: { a: 'OC=O', b: 'CC(C)=O', c: 'O' },
      prompt: '$\\smiles{CC(Br)C1=CC=CC=C1}$ reacts with $\\ce{N3-}$. In which solvent does nearly every molecule turn over at its carbon?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: { site: 'c.O1' }, msg: 'That solvent has hydrogens on oxygen. It holds the nucleophile and helps bromide leave first, and the ion left is flat.' },
        { when: { site: 'a.O1' }, msg: 'That solvent has a hydrogen on oxygen. It helps bromide leave first, and the ion left is flat.' }
      ],
      hints: ['Look for a hydrogen on oxygen in each solvent.', 'Compare which solvents would hold the nucleophile and which would leave it free.', 'Every molecule turns over only if each one is attacked from behind.'],
      reward: { text: 'This solvent cannot hold the ion with hydrogen bonds, so it attacks from behind before bromide can leave.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'paths', title: 'Four Flasks', kind: 'rank', touch: ['molecule'], stack: true, cloud: false, view: 'drawing',
      mols: { a: 'CC(C)C=C', b: 'CCC(C)(C)O', c: 'CC(C)C(C)C#N', d: 'CC=C(C)C' },
      prompt: 'Four flasks hold $\\smiles{CC(C)C(C)Br}$ with $\\ce{CN-}$, then $\\smiles{CC(C)(C)[O-]}$, then $\\smiles{CC[O-]}$, then only warm water. Tap their main products in that order.',
      answer: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first flask holds an ion that attacks well but is a weak base. The first product you tapped comes from losing a hydrogen.' },
        { when: { first: 'd.C1' }, msg: 'The first flask holds an ion that attacks well but is a weak base. The first product you tapped comes from losing a hydrogen.' },
        { when: { first: 'b.C1' }, msg: 'The first product you tapped has an $\\ce{OH}$ on a carbon that never held bromine. It comes from a flask where a carbocation formed.' },
        { when: p => p.sites[0] === 'c.C1' && p.sites[1] === 'd.C1', msg: 'The first one is right. Compare the sizes of the bases in the second and third flasks.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. For each of the others, ask whether a strong base is there and how wide it is.' }
      ],
      hints: ['Look at what is in each flask: a weak base, a wide base, a small base, or none.', 'Compare the two alkenes, and see which hydrogen each one lost.', 'With water alone, a carbocation forms, and it may rearrange before water reaches it.'],
      reward: { text: 'One bromide gave four products. The two bases took different hydrogens, and in water the ion rearranged first.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'd.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.C1', 'd.C1'] } }]
    }
  ]
};
