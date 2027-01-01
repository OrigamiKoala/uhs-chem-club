/** A phase of the boss of s5-rings, taken out on 2027-01-01: the site grew by a section, and a case from it took its place. Not read by the game. */
export default [
    {
      idea: 'huckel', title: 'Charged Rings', kind: 'pick', touch: ['molecule'], stack: 2, view: 'drawing',
      mols: { a: 'C1=C[CH+]1', b: 'C1=C[CH+]C=C1', c: 'C1=CC=C[CH+]C=C1', d: 'C1=CC=C[CH-]C=C1', e: '[CH-]1C=CC=C[CH-]C=C1' },
      prompt: 'Mark every ion here whose ring is aromatic.',
      answer: { sites: ['a.C1', 'c.C1', 'e.C1'] },
      misses: [
        { when: p => p.sites.includes('b.C1'), msg: 'One of those has two double bonds and an empty orbital, which makes four pi electrons.' },
        { when: p => p.sites.includes('d.C1'), msg: 'One of those has three double bonds and a lone pair, which makes eight pi electrons.' },
        { when: p => p.sites.length < 3 && p.sites.length > 0 && !p.sites.includes('e.C1'), msg: 'Those are right, but there are more. Count the ring of eight again, with both of its lone pairs.' }
      ],
      hints: ['Look at the charge on each ring to see whether that carbon has a lone pair or an empty orbital.', 'Compare the count for each ring with 2, 6 and 10.', 'A positive carbon adds no electrons to the count, and a negative one adds two.'],
      reward: { text: 'They hold 2, 6 and 10 pi electrons. The other two hold 4 and 8.' },
      slips: [{ payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'd.C1', 'e.C1'] } }, { payload: { sites: ['a.C1', 'c.C1'] } }]
    }
];
