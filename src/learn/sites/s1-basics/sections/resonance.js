/** Section 5, Resonance: curved arrows, drawings that differ only in their electrons, and which drawing counts most. */
const D = 'drawing';

export default {
  id: 'resonance',
  stages: [
    {
      idea: 'arrows', title: 'Move a Pair', kind: 'arrows', view: D,
      lead: [
        { text: 'A **curved arrow** shows where a pair of electrons goes. It starts at the pair, which is a lone pair or a bond, and ends where the pair is going.', mols: { m: '[CH2-]C=C' }, view: D },
        { text: 'Here the lone pair becomes a second bond. The carbon in the middle can hold only four bonds, so the old second bond has to move on.', mols: { m: '[CH2-]C=C' }, view: D, play: [[{ from: 'm.C1:lp', to: 'm.C1-m.C2' }, { from: 'm.C2-m.C3', to: 'm.C3' }]] },
        { text: 'The ion does not switch between the two drawings. It is one ion, between the two at all times, with the charge spread over both ends. That is **resonance**.', mols: { m: '[CH2-]C=C' } }
      ],
      mols: { a: 'CC(=O)[O-]' },
      prompt: 'Draw the arrows that move the charge from one oxygen to the other.',
      answer: { steps: [[{ from: 'a.O2:lp', to: 'a.C2-a.O2' }, { from: 'a.C2-a.O1', to: 'a.O1' }]] },
      misses: [],
      hints: ['Look for the oxygen that carries the charge.', 'Compare the number of bonds at the carbon before and after your first arrow.', 'If a lone pair becomes a bond, the carbon has to give up a pair on another side.'],
      reward: { text: 'The charge moved, and every atom stayed where it was. In the real ion each oxygen carries half of the charge, and the two bonds are equally long.' },
      slips: [{ payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C2-a.O2' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.O1' }] } }]
    },
    {
      idea: 'arrows', title: 'From Carbon to Oxygen', kind: 'arrows', view: D,
      mols: { a: '[CH2-]C(C)=O' },
      prompt: 'Draw the arrows that move the charge from carbon to oxygen.',
      answer: { steps: [[{ from: 'a.C1:lp', to: 'a.C1-a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }]] },
      hints: ['Look for the pair that is in no bond on the charged carbon.', 'Compare how many bonds the carbon in the middle has with how many it can hold.', 'The first pair makes a new bond, and the displaced electron pair has to settle on an atom.'],
      reward: { text: 'The pair on carbon became a double bond, and the pair of the old double bond settled on oxygen. Both ends share the charge.' },
      slips: [{ payload: { arrows: [{ from: 'a.C1:lp', to: 'a.C1-a.C2' }] } }, { payload: { arrows: [{ from: 'a.C1:lp', to: 'a.O1' }] } }]
    },
    {
      idea: 'arrows', title: 'A Positive Charge Moves', kind: 'arrows', view: D,
      mols: { a: 'C1=C[CH+]CCC1' },
      prompt: 'Draw the arrow that moves this positive charge to another carbon.',
      answer: { steps: [[{ from: 'a.C1-a.C2', to: 'a.C2-a.C3' }]] },
      misses: [{ when: p => p.arrows.some(a => a.from === 'a.C1-a.C2' && /^a\.C[12]$/.test(a.to)), msg: 'That leaves the pair on one atom, and the carbon that was short of electrons still is. Take the pair to where it is needed.' }],
      hints: ['Look for the nearest pair that can move, since the charged carbon has none.', 'Compare which atom has too few electrons with which bond has two pairs.', 'An arrow follows electrons, so it runs towards the positive charge.'],
      reward: { text: 'The pair moved one place towards the charge, and the carbon it left is now short. The arrow follows the electrons, so the charge moves the other way.' },
      slips: [{ payload: { arrows: [{ from: 'a.C3', to: 'a.C1' }] } }, { payload: { arrows: [{ from: 'a.C1-a.C2', to: 'a.C1' }] } }]
    },
    {
      idea: 'onlyelectrons', title: 'Only Electrons Move', kind: 'choice', view: D,
      lead: [{ text: 'Drawings that differ only in where the electrons are, are resonance structures of one molecule. If any atom has changed places, it is a different molecule.', mols: { a: 'CC(=O)[O-]' }, view: D, play: [[{ from: 'a.O2:lp', to: 'a.C2-a.O2' }, { from: 'a.C2-a.O1', to: 'a.O1' }]] }],
      mols: { a: 'CC(=O)N' },
      prompt: 'Which small drawing is a resonance structure of the large one?',
      options: [{ id: 'h', mols: { a: 'CC(O)=N' } }, { id: 'yes', mols: { a: 'CC(=[NH2+])[O-]' } }, { id: 're', mols: { a: 'NCC=O' } }],
      answer: { choice: 'yes' },
      misses: [
        { when: { choice: 'h' }, msg: 'Count the hydrogens on nitrogen and on oxygen. One has moved, and a hydrogen is an atom.' },
        { when: { choice: 're' }, msg: 'Nitrogen is joined to a different carbon there, so the atoms have moved.' }
      ],
      hints: ['Look at which atoms are joined in each drawing, and count their hydrogens.', 'Compare each small drawing with the large one, atom by atom.', 'Every atom has to keep the same neighbors, and only pairs may differ.'],
      reward: { text: 'Every atom has the same neighbors in both. Only two pairs moved: the lone pair of nitrogen into a bond, and one pair of the double bond onto oxygen.' },
      slips: [{ payload: { choice: 'h' } }, { payload: { choice: 're' } }]
    },
    {
      idea: 'onlyelectrons', title: 'Check the Hydrogens', kind: 'choice', view: D,
      lead: [{ text: 'A hydrogen atom that has lost its electron is only a nucleus, a single **proton**, $\\ce{H+}$. It has no electrons of its own, so it can join an atom only through a pair that the atom gives.', mols: { m: '[OH3+]' } }],
      mols: { a: 'CC=[OH+]' },
      prompt: 'Which small drawing is a resonance structure of the large one?',
      options: [{ id: 'yes', mols: { a: 'C[CH+]O' } }, { id: 'off', mols: { a: 'CC=O', h: '[H+]' } }, { id: 'h', mols: { a: '[CH2+]CO' } }],
      answer: { choice: 'yes' },
      misses: [
        { when: { choice: 'off' }, msg: 'The proton has left there, so there are two particles. Resonance structures never break a single bond.' },
        { when: { choice: 'h' }, msg: 'Count the hydrogens on each carbon. One has moved from the first carbon to the second.' }
      ],
      hints: ['Count the hydrogens on each carbon and on oxygen.', 'Compare which atoms are joined in each drawing.', 'Every atom has to keep the same neighbors, and only pairs may differ.'],
      reward: { text: 'One pair of the double bond moved onto oxygen, which left carbon short. All atoms kept their neighbors.' },
      slips: [{ payload: { choice: 'off' } }, { payload: { choice: 'h' } }]
    },
    {
      idea: 'onlyelectrons', title: 'A New Double Bond', kind: 'arrows', view: D,
      mols: { a: 'CC(=O)OC' },
      prompt: 'Draw the arrows to a resonance structure in which the oxygen between two carbons has the double bond.',
      answer: { steps: [[{ from: 'a.O2:lp', to: 'a.C2-a.O2' }, { from: 'a.C2-a.O1', to: 'a.O1' }]] },
      misses: [{ when: p => p.arrows.some(a => a.to === 'a.C3-a.O2' || a.to === 'a.O2-a.C3'), msg: 'The carbon on that side already has four single bonds, and it cannot give one up. Look at the other side of the oxygen.' }],
      hints: ['Look for a lone pair on the oxygen between the carbons.', 'Compare its two neighbors: which one has a second bond that can move away?', 'One pair makes the new bond, and another has to leave the same carbon.'],
      reward: { text: 'The oxygen between the carbons gave a pair and became positive, and the other took one and became negative. The atoms did not move.' },
      slips: [{ payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C2-a.O2' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C3-a.O2' }] } }]
    },
    {
      idea: 'bestdrawing', title: 'The Drawing That Counts Most', kind: 'choice', view: D,
      lead: [
        { text: 'The real molecule is not an equal mix of its drawings. The lower the energy a drawing would have, the more it counts.', mols: { a: 'CC(=O)N' }, view: D },
        { text: 'First look for full outer shells: eight electrons round carbon, nitrogen and oxygen, counting both electrons of every bond. This carbon has only six.', mols: { m: 'C[CH+]C' }, view: D },
        { text: 'If the shells are equally full, the drawing with fewer charges counts more. After that, a negative charge is best on the atom that pulls hardest.', mols: { a: 'CC(=[NH2+])[O-]' }, view: D }
      ],
      prompt: 'These are three resonance structures of one ion. Which counts most?',
      options: [{ id: 'mid', mols: { a: 'C=C[CH+]O' } }, { id: 'far', mols: { a: '[CH2+]C=CO' } }, { id: 'yes', mols: { a: 'C=CC=[OH+]' } }],
      answer: { choice: 'yes' }, after: { mols: { a: 'C=CC=[OH+]' } },
      misses: [
        { when: { choice: 'mid' }, msg: 'Count the electrons around the charged carbon there: three bonds hold six.' },
        { when: { choice: 'far' }, msg: 'Count the electrons around the charged carbon at the end: three bonds hold six.' }
      ],
      hints: ['Look at the atom that carries the charge in each drawing.', 'Compare how many electrons surround that atom.', 'Full shells come first, even when the charge is then on an atom that pulls hard.'],
      reward: { text: 'Here every atom has a full shell, and that matters more than which atom has the charge. In the other two, a carbon has only six electrons.' },
      slips: [{ payload: { choice: 'mid' } }, { payload: { choice: 'far' } }]
    },
    {
      idea: 'bestdrawing', title: 'Rank Three Drawings', kind: 'rank', touch: ['molecule'], view: D, stack: true,
      mols: { a: 'CN(C)[CH+][O-]', b: 'CN(C)C=O', c: 'C[N+](C)=C[O-]' },
      prompt: 'These are three resonance structures of one molecule. Tap them in order, from the one that counts most to the one that counts least.',
      answer: { sites: ['b.C1', 'c.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'In the first one you tapped, a carbon has three bonds and no pair. That is only six electrons.' },
        { when: { first: 'c.C1' }, msg: 'All shells are full in the first one you tapped, but it has two charges. Another has full shells and none.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. In the other two, count the electrons around each charged atom.' }
      ],
      hints: ['Count the electrons around each atom, two for every bond.', 'Compare the drawings with full shells first, and the charges after that.', 'A drawing with a carbon short of electrons counts least.'],
      reward: { text: 'The first has full shells and no charges. The second has full shells and two charges. The third has two charges and a carbon with only six electrons.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'hybrid', title: 'Two Nitrogens, Two Mixes', kind: 'pick', touch: ['atom'], one: true, view: D,
      lead: [{ text: 'A lone pair can spread into the pi bond next door only if it sits in a $\\mathrm{p}$ orbital. An atom whose pair spreads this way leaves one $\\mathrm{p}$ orbital out of its mix, so it is $\\mathrm{sp^2}$ and flat.', mols: { m: 'OC=C' }, cloud: false, lobes: true }],
      mols: { a: 'CNC(=O)CN' }, after: { mols: { a: 'CNC(=O)CN' }, lobes: true },
      prompt: 'Both nitrogens have three bonds and a lone pair. Which nitrogen is $\\mathrm{sp^2}$?',
      answer: { sites: ['a.N1'] },
      misses: [
        { when: { site: 'a.N2' }, msg: 'Look at the carbon next to that nitrogen. It has four single bonds, so the lone pair has no pi bond to spread into.' },
        { when: p => !/\.N/.test(p.sites[0]), msg: 'That is not a nitrogen. Tap one of the two nitrogens.' }
      ],
      hints: ['Look at the neighbors of each nitrogen.', 'Compare which of them has a pi bond right beside the nitrogen.', 'Try to draw an arrow from each lone pair into a new double bond.'],
      reward: { text: 'This nitrogen sits beside the carbonyl, so its pair can spread onto oxygen. It lies flat, and the other nitrogen does not.' },
      slips: [{ payload: { sites: ['a.N2'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'bestdrawing', title: 'Around the Ring', kind: 'pick', touch: ['atom'], view: D, hide: ['map'],
      mols: { a: '[O-]C1=CC=CC=C1' },
      after: { play: [[{ from: 'a.O1:lp', to: 'a.C1-a.O1' }, { from: 'a.C1-a.C2', to: 'a.C2' }], [{ from: 'a.C2:lp', to: 'a.C2-a.C3' }, { from: 'a.C3-a.C4', to: 'a.C4' }], [{ from: 'a.C4:lp', to: 'a.C4-a.C5' }, { from: 'a.C5-a.C6', to: 'a.C6' }]] },
      prompt: 'Resonance spreads this charge from oxygen into the ring. Mark every ring carbon that carries it in one of the drawings.',
      answer: { sites: ['a.C2', 'a.C4', 'a.C6'] },
      misses: [
        { when: { site: 'a.O1' }, msg: 'Oxygen carries the charge in the drawing you see. The question asks about the carbons of the ring.' },
        { when: { site: 'a.C1' }, msg: 'One you marked is joined to oxygen. It takes in a new bond as the pair comes in, and lets another go, so no pair stays on it.' },
        { when: p => p.sites.some(s => ['a.C3', 'a.C5'].includes(s)), msg: 'Move the pair one step at a time. Each step takes it past one carbon and leaves it on the next.' },
        { when: p => p.sites.length < 3, msg: 'The charge does reach the ones you marked. It can move further, or start around the other way.' }
      ],
      hints: ['Start with an arrow from a lone pair on oxygen into the bond next to it.', 'Compare which carbon has to give up a pair, and where that pair settles.', 'From there, repeat the same two arrows until you are back at oxygen.'],
      reward: { text: 'Each step moves the charge two atoms along, so it lands on every second carbon. The real ion has it on oxygen and on these three at once.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C2', 'a.C4'] } }, { payload: { sites: ['a.C3', 'a.C5'] } }, { payload: { sites: ['a.C2', 'a.C6'] } }]
    }
  ]
};
