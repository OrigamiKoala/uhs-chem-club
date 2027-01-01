/** A phase of the boss of s7-biochem, taken out on 2027-01-01: the site grew by a section and two stages, and a case from them took its place. Not read by the game. */
export default [
    {
      idea: 'folds', title: 'What Breaks a Coil', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2,
      mols: { a: 'N[C@@H](CCC(N)=O)C(=O)O', b: 'N[C@@H](CC(C)C)C(=O)O', c: 'N1CCC[C@H]1C(=O)O', d: 'N[C@@H](C)C(=O)O' },
      prompt: 'Joined into the middle of a chain, one of these leaves a gap in the hydrogen bonds of an alpha helix. Which one?',
      answer: { sites: ['c.N1'] },
      misses: [
        { when: has(['a.N1']), msg: 'Its side chain can form hydrogen bonds of its own, but its nitrogen still has a hydrogen to give inside the helix.' },
        { when: has(['b.N1', 'd.N1']), msg: 'Its side chain points out of the helix. Once it is in the chain, its nitrogen still has one hydrogen.' }
      ],
      hints: ['Look at the nitrogen that would become part of the amide.', 'Count the hydrogens on each of those nitrogens, then take one away for the new bond.', 'A helix is held by the hydrogen on every nitrogen of the chain.'],
      reward: { text: 'Its side chain closes a ring on its own nitrogen. Once that nitrogen is in an amide it has no hydrogen left to give.' },
      slips: [{ payload: { sites: ['a.N1'] } }, { payload: { sites: ['d.N1'] } }]
    }
];
