/** Section 7, The Knot. Five phases, each on an idea the site has taught, on molecules it has not shown. */
const M = s => `$\\smiles{${s}}$`; const has = (p, f, t) => p.arrows.some(a => (!f || f.test(a.from)) && (!t || t.test(a.to)));
const KNOT = {
  start: { mols: { d: 'CC1=CC=CO1', p: 'O=C1C=CC(=O)N1' } },
  paths: [
    { id: '1', barrier: 99.5, product: -9, mols: { a: 'O=C1NC(=O)[C@H]2[C@@H]1[C@]1(C)O[C@H]2C=C1' } },
    { id: '2', barrier: 106.5, product: -20, mols: { b: 'O=C1NC(=O)[C@@H]2[C@H]1[C@]1(C)O[C@H]2C=C1' } }
  ],
  ask: 'set', hours: 12, range: [-20, 90], temp: 85
};

export default {
  id: 'boss',
  stages: [
    {
      idea: 'crowd', title: 'Three Groups, One Chair', kind: 'pick', touch: ['atom'], one: true, view: 'drawing',
      mols: { a: 'CC(C)[C@@H]1CC[C@@H](C)C[C@@H]1O' },
      prompt: 'In the lowest-energy chair of this molecule, one of the three groups is axial. Mark the ring carbon that holds it.',
      answer: { sites: ['a.C10'], exact: true }, after: { mols: { a: 'CC(C)[C@@H]1CC[C@@H](C)C[C@@H]1O' } },
      misses: [
        { when: p => p.sites[0] === 'a.C4', msg: 'That carbon holds the largest group. Upright, it would be crowded most.' },
        { when: p => p.sites[0] === 'a.C7', msg: 'With that group axial, the largest group would have to be axial too.' },
        { when: () => true, msg: 'That carbon does not join one of the three groups to the ring.' }
      ],
      hints: ['Look at the wedges to see which groups share a side of the ring.', 'Compare the sizes of the three groups, and give the largest an equatorial place.', 'Go around the ring from the largest group and work out which places the other two get.'],
      reward: { text: 'The two carbon groups are both equatorial, which leaves the oxygen upright. It is the smallest of the three.' },
      slips: [{ payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.C7'] } }, { payload: { sites: ['a.C9'] } }]
    },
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
    },
    {
      idea: 'order', title: 'Three Groups on One Ring', kind: 'rank', touch: ['molecule'], stack: 2, view: 'drawing',
      mols: { a: 'CC(=O)C1=CC=C(Br)C=C1', b: 'CC(=O)C1=CC=C(Br)C(=C1)[N+](=O)[O-]', c: 'CC(=O)C1=CC=CC=C1', d: 'BrC1=CC=CC=C1' },
      prompt: `Make ${M('CC(=O)C1=CC=C(Br)C(=C1)[N+](=O)[O-]')} from benzene. Tap the three molecules made on the way, the target last.`,
      answer: { sites: ['d.Br1', 'a.C1', 'b.C1'] },
      misses: [
        { when: p => p.sites.includes('c.C1'), msg: 'One of those holds only a carbonyl group, which would send bromine to meta. The target has them para.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has two groups already. Each step puts on one.' },
        { when: { first: 'b.C1' }, msg: 'The first one you tapped is the target.' },
        { when: () => true, msg: 'The first one is right. A ring with $\\ce{NO2}$ on it is too poor in electrons for a Friedel–Crafts reaction.' }
      ],
      hints: ['Look at how each pair of groups in the target stands: ortho, meta or para.', 'Compare where bromine directs with where a carbonyl directs.', 'The first group has to send the second to para, and the two together have to send the third to its place.'],
      reward: { text: 'Bromine sent the carbonyl to para. Then both pointed to the same carbon, ortho to bromine and meta to the carbonyl, and nitrogen went there.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1', 'd.Br1', 'b.C1'] } }, { payload: { sites: ['d.Br1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'ends', title: 'Two Carbonyls in Reach', kind: 'arrows',
      mols: { m: 'C=C([O-])CCC(=O)CCCC=O' },
      prompt: 'This enolate can reach two carbonyls. Draw the arrows for the ring that closes faster.',
      answer: { steps: [[{ from: 'm.O1:lp', to: 'm.C2-m.O1' }, { from: 'm.C1-m.C2', to: 'm.C5', via: 'm.C1' }, { from: 'm.C5-m.O2', to: 'm.O2' }]] },
      misses: [
        { when: p => has(p, null, /^m\.C9$/), msg: 'That carbonyl is at the far end. Count the atoms of the ring it would close.' },
        { when: p => has(p, /m\.O1:lp/, /^m\.C[59]$/), msg: 'That joins oxygen to the carbonyl carbon. The new bond of an aldol reaction is between two carbons.' }
      ],
      hints: ['Look for the carbon of the enolate that makes the new bond.', 'Count the atoms from that carbon to each carbonyl carbon, and compare the two rings.', 'Rings of five or six close fastest, and each new bond shifts an electron pair to the next atom.'],
      reward: { text: 'The nearer carbonyl closed a ring of five. The other would have needed a ring of nine, whose ends seldom meet.' },
      slips: [{ payload: { arrows: [{ from: 'm.O1:lp', to: 'm.C2-m.O1' }, { from: 'm.C1-m.C2', to: 'm.C9' }, { from: 'm.C9-m.O3', to: 'm.O3' }] } }, { payload: { arrows: [{ from: 'm.O1:lp', to: 'm.C5' }, { from: 'm.C5-m.O2', to: 'm.O2' }] } }]
    },
    {
      idea: 'cold', title: 'Between Cold and Hot', kind: 'energy', stack: true, cloud: false,
      mols: { a: 'O=C1NC(=O)[C@H]2[C@@H]1[C@]1(C)O[C@H]2C=C1', b: 'O=C1NC(=O)[C@@H]2[C@H]1[C@]1(C)O[C@H]2C=C1' }, tags: { a: 'Product 1', b: 'Product 2' }, energy: KNOT,
      prompt: 'These two form from one diene and one dienophile. Set a temperature that leaves mostly the kinetic product after 12 hours.',
      answer: { most: '1', temp: 40, share: 0.8 },
      hints: ['Look at which product has the lower hill in front of it.', 'Compare how much of the start is left at a low temperature with how much of the other product forms at a high one.', 'Molecules need enough energy to cross the lower hill once, but not enough to come back over it.'],
      reward: { text: 'It was warm enough to cross the lower hill and too cold to come back. The Knot is untied.' },
      slips: [{ payload: { temp: 80, ran: true } }, { payload: { temp: 0, ran: true } }, { payload: { temp: 65, ran: true } }]
    }
  ]
};
