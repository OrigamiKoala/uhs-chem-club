/**
 * Section 3, Leaving Groups and Solvents. pKa of the acids behind the leaving groups: HI -10, HBr -9, HCl -7, HF 3.2, trifluoromethanesulfonic
 * acid about -14, methanesulfonic acid -2, acetic acid 4.8, water 15.7 (Clayden, Organic Chemistry, ch. 8 and 15). Chloride attacking
 * iodomethane at 25 C, relative to methanol = 1: formamide 12.5, N-methylformamide 45, N,N-dimethylformamide 1,200,000 (Parker, Chem. Rev.
 * 1969, 69, 1). Azide attacking 1-bromobutane, relative to methanol = 1: water 7, DMSO 1300 (Clayden, ch. 15).
 */
const pk = v => `$\\mathrm{p}K_a = ${v}$`;
const swap = (nu, c, lg) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${lg}`, to: lg }];
const four = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
const shell = (smiles, atom) => ({ mols: { f: '[F-]', ...Object.fromEntries(four.map((_, k) => [`w${k + 1}`, smiles])) }, place: Object.fromEntries(four.map((dir, k) => [`w${k + 1}`, { atom: `w${k + 1}.${atom}`, to: 'f.F1', dir, gap: 1.9 }])) });

export default {
  id: 'leaving',
  stages: [
    {
      idea: 'leaves', title: 'Three Ways to Leave', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      lead: [
        { text: 'A leaving group takes a pair with it, just as the conjugate base of an acid does. The more readily an acid gives up its proton, the more readily the same ion leaves a carbon.', mols: { a: 'F[H]', b: 'CF' }, stack: true, cloud: false },
        { text: 'So the acid with the lower number has the better leaving group. Fluorine leaves so slowly that it hardly ever does.', mols: { a: 'F[H]' }, tags: { a: pk('3.2') }, cloud: false }
      ],
      mols: { a: 'CCCCCl', b: 'CCCCI', c: 'CCCCBr' }, tags: { a: '$\\ce{HCl}$: $-7$', b: '$\\ce{HI}$: $-10$', c: '$\\ce{HBr}$: $-9$' },
      prompt: 'With each molecule is the pKa of its leaving group\'s acid. Tap them from the fastest substitution to the slowest.',
      answer: { sites: ['b.C1', 'c.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has the acid with the highest of the three numbers, so its acid is the weakest.' },
        { when: { first: 'c.C1' }, msg: 'Another molecule has an acid with a lower number than the first one you tapped.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. Compare the numbers of the other two.' }
      ],
      hints: ['Look at the number below each molecule.', 'Compare which acid gives up its proton most readily.', 'An ion that leaves hydrogen readily also leaves carbon readily.'],
      reward: { text: 'The stronger the acid, the better its ion leaves. Iodide is the largest and holds the pair it takes at the lowest energy.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'leaves', title: 'Which End Goes?', kind: 'arrows', cloud: false,
      lead: [{ text: 'This group, joined to carbon through oxygen, is a **sulfonate**. Its ion can share a negative charge among three oxygens.', mols: { m: 'COS(C)(=O)=O' }, cloud: false }],
      mols: { n: '[Br-]', s: 'OCCCOS(C)(=O)=O' }, place: { n: { atom: 'n.Br1', to: 's.C3', away: 's.O2' } },
      prompt: 'Bromide replaces one of the two groups on this chain. Draw the arrows.',
      answer: { steps: [swap('n.Br1', 's.C3', 's.O2')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 's.C1' || a.to === 's.O1'), msg: 'That would displace $\\ce{OH-}$, with its whole charge on one oxygen. Its acid, water, has a pKa of 15.7.' },
        { when: p => p.arrows.some(a => a.to === 's.S1'), msg: 'Bromide replaces a group on carbon here. Look for the carbon that holds the better leaving group.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 's.C3', msg: 'That carbon would now have five bonds. A second pair has to leave in the same step.' }
      ],
      hints: ['Look at the oxygen on each end of the chain.', 'Compare where the charge could spread if each group left.', 'The group that leaves is the one that can share its charge among several atoms.'],
      reward: { text: 'The sulfonate left and shares its charge among three oxygens. The $\\ce{OH}$ stayed, because it could not share a charge.' },
      slips: [{ payload: { arrows: [{ from: 'n.Br1:lp', to: 's.C1' }, { from: 's.C1-s.O1', to: 's.O1' }] } }, { payload: { arrows: [{ from: 'n.Br1:lp', to: 's.C3' }] } }]
    },
    {
      idea: 'solvent', title: 'Held in Place', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'Reactions run in a liquid, the solvent, whose molecules surround every particle in it. A solvent with hydrogen on oxygen or nitrogen is **protic**.', mols: { m: 'O' } },
        { text: 'A solvent that pulls on charges but has no such hydrogen is **aprotic**.', mols: { m: 'CS(C)=O' } }
      ],
      mols: { s: 'CCO', f: '[F-]' }, place: { f: { atom: 'f.F1', aside: true } },
      prompt: 'This protic solvent surrounds a fluoride ion. Which hydrogen of the solvent turns toward the ion?',
      answer: { sites: ['s.O1h1'] },
      after: shell('CCO', 'O1h1'),
      misses: [
        { when: p => p.sites.some(s => /s\.C\d+h/.test(s)), msg: 'Carbon hardly pulls on that hydrogen, so it is not short of electrons. Compare the colors of the hydrogens.' },
        { when: p => p.sites.some(s => !/h\d+$/.test(s)), msg: 'That is not a hydrogen. Tap the hydrogen that the ion attracts most.' }
      ],
      hints: ['Look for the bluest hydrogen.', 'Compare the atoms that the hydrogens are joined to.', 'A negative ion attracts the hydrogen that is shortest of electrons.'],
      reward: { text: 'Hydrogen bonds hold solvent molecules all around the ion. To attack a carbon it must first shed solvent molecules, so it is slow.' },
      slips: [{ payload: { sites: ['s.C1h1'] } }, { payload: { sites: ['s.O1'] } }]
    },
    {
      idea: 'madegood', title: 'Help From an Acid', kind: 'arrows',
      lead: [{ text: 'An $\\ce{OH}$ group leaves badly, because $\\ce{OH-}$ is a strong base. A strong acid can first put a proton on the oxygen. Then plain water leaves, and water is a weak base.', mols: { m: 'CO', h: 'Cl[H]' }, place: { h: { atom: 'h.H1', to: 'm.O1' } }, play: [[{ from: 'm.O1:lp', to: 'h.H1' }, { from: 'h.Cl1-h.H1', to: 'h.Cl1' }]] }],
      mols: { a: 'CCCCO', h: 'Br[H]', n: '[Br-]' }, place: { h: { atom: 'h.H1', to: 'a.O1' }, n: { atom: 'n.Br1', to: 'a.C4', away: 'a.O1' } },
      prompt: 'Draw both steps: oxygen takes the proton, then the bromide ion replaces water.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'h.H1' }, { from: 'h.Br1-h.H1', to: 'h.Br1' }], swap('n.Br1', 'a.C4', 'a.O1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C4' && !/^n\.Br1|^h\.Br1/.test(a.from)), msg: 'That pair does not come from a bromide ion. Look for the negative charge.' },
        { when: { step: 0, to: 'a.C4' }, msg: 'If the ion attacked now, it would displace $\\ce{OH-}$, a poor leaving group. Move the proton first.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'a.C4', msg: 'That carbon would now have five bonds. A second pair has to leave in the same step.' }
      ],
      hints: ['Look for the proton first, and for a lone pair that can take it.', 'Compare the oxygen before and after it has taken the proton.', 'Once oxygen has a positive charge, it can take the pair of its bond to carbon and leave as water.'],
      reward: { text: 'With the extra proton, the group left as neutral water. The acid turned a poor leaving group into a good one.' },
      slips: [{ payload: { arrows: [{ from: 'n.Br1:lp', to: 'a.C4' }, { from: 'a.C4-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'h.H1' }] } }, { step: 1, payload: { arrows: [{ from: 'n.Br1:lp', to: 'a.C4' }] } }]
    },
    {
      idea: 'solvent', title: 'Three Solvents', kind: 'rank', touch: ['molecule'], stack: true,
      mols: { a: 'CNC=O', b: 'CN(C)C=O', c: 'NC=O' }, tagsAfter: { a: 'rate 45', b: 'rate 1,200,000', c: 'rate 12.5' },
      prompt: 'Chloride attacks the same carbon in each of these solvents. Tap them from the slowest reaction to the fastest.',
      answer: { sites: ['c.N1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has no hydrogen on nitrogen, so it cannot hold the ion with a hydrogen bond.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has one hydrogen on nitrogen. Another one has more.' },
        { when: { first: 'c.N1' }, msg: 'The first one is right. In the other two, count the hydrogens on nitrogen.' }
      ],
      hints: ['Look at nitrogen in each solvent.', 'Compare how many hydrogens nitrogen holds.', 'The more hydrogen bonds hold the ion, the longer it takes to get free and attack.'],
      reward: { text: 'Without a hydrogen on nitrogen, nothing holds the ion back. The number is the rate, compared with the same reaction in $\\ce{CH3OH}$.' },
      slips: [{ payload: { sites: ['b.C1', 'a.C1', 'c.N1'] } }, { payload: { sites: ['a.C1', 'c.N1', 'b.C1'] } }, { payload: { sites: ['c.N1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'madegood', title: 'Put a Better Group On', kind: 'arrows', cloud: false,
      mols: { a: 'CCO', s: 'ClS(=O)(=O)C1=CC=CC=C1', b: 'C1=CC=NC=C1' }, place: { a: { atom: 'a.O1', to: 's.S1', away: 's.Cl1' }, b: { atom: 'b.N1', to: 'a.O1h1' } },
      prompt: 'Draw both steps: the alcohol replaces chlorine on sulfur, then the ring with nitrogen takes a proton.',
      answer: { steps: [swap('a.O1', 's.S1', 's.Cl1'), [{ from: 'b.N1:lp', to: 'a.O1h1' }, { from: 'a.O1-a.O1h1', to: 'a.O1' }]] },
      misses: [
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 's.S1', msg: 'Chlorine is still joined to sulfur. In a substitution, its pair has to leave as the new one comes in.' },
        { when: { step: 0, to: 'a.O1h1' }, msg: 'That is the second step. Oxygen gives up its proton readily once it has a positive charge.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'a.O1h1', msg: 'Hydrogen would now have two bonds, and it can hold only one.' }
      ],
      hints: ['Look for the lone pair on the alcohol, and for the group that sulfur can lose.', 'Compare the charge on oxygen before and after the first step.', 'After the attack, a base takes the proton that oxygen no longer holds tightly.'],
      reward: { text: 'The alcohol is now a sulfonate, a much better leaving group. No bond to the carbon was broken on the way.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 's.S1' }] } }, { payload: { arrows: [{ from: 'b.N1:lp', to: 'a.O1h1' }, { from: 'a.O1-a.O1h1', to: 'a.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'b.N1:lp', to: 'a.O1h1' }] } }]
    },
    {
      idea: 'turnover', title: 'One Turn or Two?', kind: 'choice', view: 'drawing',
      mols: { a: 'C[C@H](O)CC(C)C' },
      prompt: 'The $\\ce{OH}$ is first made into a sulfonate, and then $\\ce{CN-}$ replaces that. Which drawing shows the product?',
      options: [{ id: 'over', mols: { m: 'C[C@@H](C#N)CC(C)C' } }, { id: 'same', mols: { m: 'C[C@H](C#N)CC(C)C' } }, { id: 'mix', mols: { m: 'C[C@@H](C#N)CC(C)C', o: 'C[C@H](C#N)CC(C)C' } }],
      answer: { choice: 'over' },
      after: { view: 'model', cloud: false, mols: { n: '[C-]#N', s: { smiles: 'C[C@H](OS(C)(=O)=O)CC(C)C', folds: [['O1', 'C2', 'C4', 'C5', 60], ['C2', 'C4', 'C5', 'C6', 60], ['C1', 'C2', 'O1', 'S1', 60]] } }, place: { n: { atom: 'n.C1', to: 's.C2', away: 's.O1' } }, play: [swap('n.C1', 's.C2', 's.O1')] },
      misses: [
        { when: { choice: 'same' }, msg: 'That would take two turns or none. Count the reactions that break a bond to this carbon.' },
        { when: { choice: 'mix' }, msg: 'In one step the ion can come in from one side only, so there is just one product.' }
      ],
      hints: ['Look at which bonds break in each of the two reactions.', 'Compare the bond that breaks when the sulfonate is made with the one that breaks when it leaves.', 'The carbon turns over only when one of its own bonds breaks and a new one forms from behind.'],
      reward: { text: 'Making the sulfonate broke the bond between oxygen and hydrogen, so nothing turned. Only the attack from behind did that.' },
      slips: [{ payload: { choice: 'same' } }, { payload: { choice: 'mix' } }]
    },
    {
      idea: 'leaves', title: 'Two You Have Not Met', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'CCOC(C)=O', b: 'CCOS(=O)(=O)C(F)(F)F', c: 'CCO', d: 'CCOS(C)(=O)=O' },
      prompt: 'Each molecule could lose the oxygen on its two-carbon end. Tap them from the best leaving group to the worst.',
      answer: { sites: ['b.C1', 'd.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped would leave with its whole charge on one oxygen.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped could share its charge between two oxygens. Others can share it among more.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped can share its charge among three oxygens. Another can too, and it has something more.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. For the others, count the oxygens that could share the charge.' }
      ],
      hints: ['Look at what each oxygen would carry with it when it leaves.', 'Compare how many oxygens can share the charge, and then what else pulls on it.', 'The more a charge can spread, the lower its energy and the better the group leaves.'],
      reward: { text: 'Three oxygens share the charge better than two or one. Fluorine atoms pull on it as well, which makes the best leaving group here.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['d.C1', 'b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'd.C1', 'c.C1'] } }]
    },
    {
      idea: 'solvent', title: 'Choose a Flask', kind: 'choice',
      mols: { n: '[N-]=[N+]=[N-]' }, view: 'drawing',
      prompt: 'Each flask holds one starting molecule and one solvent. This ion is added to all four. Which flask reacts fastest by one-step substitution?',
      options: [
        { id: 'protic', mols: { m: 'CCCCCI', s: 'CO' } },
        { id: 'crowded', mols: { m: 'CCCC(C)I', s: 'CS(C)=O' } },
        { id: 'best', mols: { m: 'CCCCCI', s: 'CS(C)=O' } },
        { id: 'oh', mols: { m: 'CCCCCO', s: 'CS(C)=O' } }
      ],
      answer: { choice: 'best' },
      misses: [
        { when: { choice: 'protic' }, msg: 'That solvent has a hydrogen on oxygen, so it holds the ion with hydrogen bonds.' },
        { when: { choice: 'crowded' }, msg: 'The solvent leaves the ion free, but look at how many groups sit on the carbon with iodine.' },
        { when: { choice: 'oh' }, msg: 'The solvent leaves the ion free, but think about what would have to leave that carbon.' }
      ],
      hints: ['Look at the solvent, the leaving group and the carbon that holds it.', 'Compare the flasks two at a time, and find the one thing that differs.', 'The ion has to be free, the way in has to be open, and the group has to leave readily.'],
      reward: { text: 'The ion is free in an aprotic solvent, the carbon is open, and iodide leaves readily. Each other flask fails on one of these.' },
      slips: [{ payload: { choice: 'protic' } }, { payload: { choice: 'crowded' } }, { payload: { choice: 'oh' } }]
    }
  ]
};
