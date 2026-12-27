/**
 * Section 2, Aromatic Rings. Hydrogenation of benzene releases 206 kJ/mol where three separate double bonds would release about 356, so it is
 * 150 kJ/mol lower in energy (OpenStax Organic Chemistry 15.2). Loss of a leaving group is fastest where it leaves the ring of seven with six
 * electrons, and slowest where it leaves the ring of five with four (15.3 and 15.4 of the same book; Breslow, Acc. Chem. Res. 1973, 6, 393).
 */
import { chairOf, placesOf } from '../../../chamber/ring.js';

const N4 = '$4n + 2$';
const folded = chairOf('C1COC(OC1)C2=CC=CC=C2', { equatorial: ['C5'] }); const spots = placesOf(folded); const up = spots.axial.filter(x => /h\d+$/.test(x)); const out = spots.equatorial.filter(x => /h\d+$/.test(x));

export default {
  id: 'aromatic',
  stages: [
    {
      idea: 'huckel', title: 'Find the Aromatic Ring', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false, lobes: true,
      lead: [
        { text: 'This is **benzene**. A drawing shows three double bonds, but by resonance its six pi electrons are spread evenly over all six carbons.', mols: { m: 'C1=CC=CC=C1' }, lobes: true, cloud: false },
        { text: 'Its energy is about $150\\ \\text{kJ/mol}$ lower than that of a molecule with three separate double bonds. So benzene is hard to change.', mols: { m: 'C1=CC=CC=C1' }, view: 'drawing' },
        { text: `A ring with energy this low is **aromatic**. The ring is flat, all of its atoms take part in the pi electrons, and there are ${N4} of these: 2, 6 or 10.`, mols: { m: 'C1=CC=CC=C1' }, lobes: true, cloud: false }
      ],
      mols: { a: 'C1=CC=CCC1', b: 'CC1=CC=CC=C1', c: 'C=CC1=CCCCC1' },
      prompt: 'Which of these three molecules has an aromatic ring?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'Two carbons in that ring have four single bonds each. They hold no pi electrons, so the electrons cannot spread all the way round.' },
        { when: { site: 'c.C1' }, msg: 'One of its double bonds is outside the ring, and four carbons in the ring hold no pi electrons.' }
      ],
      hints: ['Look at the pi electrons above and below each ring.', 'Compare how many atoms of each ring take part in them.', 'The electrons have to be able to spread all the way around the ring, with no gap.'],
      reward: { text: 'All six atoms of this ring take part, and they share six pi electrons. In the other two rings there is a gap.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'huckel', title: 'A Ring of Eight', kind: 'choice', view: 'drawing',
      mols: { a: 'C1=CC=CC=CC=C1' },
      prompt: 'This ring has four double bonds and no gap between them. Is it aromatic?',
      options: [{ id: 'yes', label: 'Yes. All of its atoms take part.' }, { id: 'count', label: `No. Its pi electrons do not number ${N4}.` }, { id: 'gap', label: 'No. Some of its atoms hold no pi electrons.' }],
      answer: { choice: 'count' }, after: { mols: { a: 'C1=CC=CC=CC=C1' }, lobes: true },
      misses: [
        { when: { choice: 'yes' }, msg: `That is one of the conditions. Count the pi electrons and compare them with 2, 6 and 10.` },
        { when: { choice: 'gap' }, msg: 'Every carbon here is in a double bond, so every one holds a pi electron.' }
      ],
      hints: ['Count the electrons in the double bonds.', 'Compare your count with 2, 6, 10 and 14.', 'All the conditions for an aromatic ring have to hold at once.'],
      reward: { text: `It has eight pi electrons, which is not ${N4}. The real molecule is not even flat: its ring folds, and the double bonds stay separate.` },
      slips: [{ payload: { choice: 'yes' } }, { payload: { choice: 'gap' } }]
    },
    {
      idea: 'huckel', title: 'A Surprising Acid', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      mols: { a: 'CC1=CCC=C1' },
      prompt: 'This is a strong acid for a molecule with only carbon and hydrogen. Which hydrogen leaves as a proton?',
      answer: { sites: ['a.C4h1'] }, after: { mols: { a: 'CC1=CCC=C1', b: 'C[O-]' }, place: { b: { atom: 'b.O1', to: 'a.C4h1' } }, play: [[{ from: 'b.O1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C4' }]] },
      misses: [
        { when: p => /C1h/.test(p.sites[0]), msg: 'That would leave a pair on a carbon outside the ring. Count the pi electrons that would be in the ring itself.' },
        { when: p => /C[356]h/.test(p.sites[0]), msg: 'The pair left there would lie flat in the plane of the ring. It could not spread over the pi electrons.' },
        { when: () => true, msg: 'That is a carbon. Mark the hydrogen that leaves.' }
      ],
      hints: ['Look for the ring atom that takes no part in the pi electrons now.', 'Compare how many pi electrons the ring has now with how many it could have.', 'The pair a proton leaves behind can close a gap in a ring and add two to the count.'],
      reward: { text: 'The pair left behind closes the gap. The ring now has six pi electrons spread over all five carbons, so the conjugate base is aromatic.' },
      slips: [{ payload: { sites: ['a.C1h1'] } }, { payload: { sites: ['a.C3h1'] } }]
    },
    {
      idea: 'huckel', title: 'Losing Bromide', kind: 'rank', touch: ['molecule'], stack: true, view: 'drawing',
      lead: [{ text: 'A flat ring with 4 or 8 pi electrons spread all the way round is the opposite of aromatic: its energy is unusually high. A ring like this forms very slowly, if it forms at all.', mols: { m: 'C1=CC=C1' }, lobes: true, cloud: false }],
      mols: { a: 'C1=CC(Br)CCC1', b: 'C1=CC(Br)C=C1', c: 'C1=CC=CC=CC1Br' },
      prompt: 'Each molecule can lose a bromide ion and become a carbocation. Tap them in order, from the fastest to the slowest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'Its carbocation would have four pi electrons spread all the way round. Check that number against the rule.' },
        { when: { first: 'a.C1' }, msg: 'Resonance does spread that charge over two carbons. Another of these carbocations is spread over far more.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. For the other two, compare a ring with a gap and a ring with none.' }
      ],
      hints: ['Look at the ring that is left once bromide has gone, with an empty orbital at that carbon.', 'Compare the number of pi electrons that go all the way around each ring.', 'An aromatic carbocation forms fastest, and one with 4 or 8 electrons all the way round forms slowest.'],
      reward: { text: 'The ring of seven keeps six pi electrons and becomes aromatic. The ring of five would hold four, which gives it very high energy. The ring of six has a gap, so neither rule applies.' },
      slips: [{ payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'chair', title: 'One Flat, One Folded', kind: 'pick', touch: ['atom'], cloud: false,
      mols: { a: folded },
      prompt: 'One ring here is flat and the other is a chair. Mark every axial hydrogen on the chair.',
      answer: { sites: up, exact: true },
      misses: [
        { when: p => p.sites.some(s => /C(?:6|7|8|9|10)h/.test(s)), msg: 'One of those is on the flat ring. Its atoms have three groups each, so it has no axial places.' },
        { when: p => p.sites.some(s => !/h\d+$/.test(s)), msg: 'One of those is not a hydrogen.' },
        { when: p => p.sites.some(s => out.includes(s)), msg: 'One of those points outward from the edge of the chair.' }
      ],
      hints: ['Turn the model until you see the chair from its edge.', 'Compare each hydrogen with the direction straight up and straight down.', 'The two oxygens hold no hydrogens, so look at the four carbons of the chair.'],
      reward: { text: 'Four carbons of the chair each carry one. The flat ring is a large group, so it takes an equatorial place, where it is crowded less.' },
      slips: [{ payload: { sites: [...up.slice(1), out[0]] } }, { payload: { sites: [...up.slice(1), 'a.C6h1'] } }]
    },
    {
      idea: 'lonering', title: 'Does This Pair Count?', kind: 'number', cloud: false, lobes: true,
      lead: [
        { text: 'These nitrogens each have a double bond in the ring. Their lone pairs lie in the plane of the ring and point outward, so they are not among the pi electrons.', mols: { m: 'C1=CN=CN=C1' }, lobes: true, cloud: false },
        { text: 'This nitrogen has only single bonds. Its lone pair lies above and below the ring, like the pi electrons beside it, so it counts: $2 + 2 + 2 = 6$.', mols: { m: 'C1=CNC=C1' }, lobes: true, cloud: false }
      ],
      mols: { a: 'CC1=CC=CN=C1' },
      prompt: 'How many pi electrons are spread around this ring?',
      answer: { value: 6 },
      misses: [
        { when: { value: 8 }, msg: 'You counted the lone pair on nitrogen. See which way it points compared with the pi electrons.' },
        { when: { value: 3 }, msg: 'That is the number of double bonds. Each one holds two pi electrons.' },
        { when: { value: 4 }, msg: 'The double bond at nitrogen counts too.' }
      ],
      hints: ['Look at the double bonds, and at the lone pair on nitrogen.', 'Compare the direction of that lone pair with the pi electrons above and below the ring.', 'A nitrogen adds its lone pair only when it has no double bond in the ring.'],
      reward: { text: 'Three double bonds give six. The lone pair points outward in the plane of the ring, so it is not counted, and the ring is aromatic.' },
      slips: [{ payload: { value: 8 } }, { payload: { value: 3 } }]
    },
    {
      idea: 'lonering', title: 'Three Rings with Oxygen', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false, lobes: true,
      mols: { a: 'C1=COC=CC=C1', b: 'C1C=COC=C1', c: 'C1=COC=C1' },
      prompt: 'Which of these rings is aromatic?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: `Three double bonds and a lone pair on oxygen make eight. Compare that with ${N4}.` },
        { when: { site: 'b.C1' }, msg: 'One carbon in that ring has four single bonds, so the electrons cannot spread all the way round.' }
      ],
      hints: ['Look for a carbon with four single bonds in each ring.', 'Compare the counts, with two electrons for each double bond and two for one lone pair of oxygen.', 'Oxygen has two lone pairs, but only one can lie above and below the ring.'],
      reward: { text: 'Two double bonds and one lone pair of oxygen make six. The second lone pair of oxygen points outward in the plane of the ring.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'lonering', title: 'Two Nitrogens, One Proton', kind: 'arrows', cloud: false,
      mols: { m: 'CC1=CNC=N1', h: '[OH3+]' },
      prompt: 'An acid gives this ring one proton. Draw the arrows that keep the ring aromatic.',
      answer: { steps: [[{ from: 'm.N2:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'm.N1:lp'), msg: 'That lone pair is one of the six pi electrons of the ring. If it bonds to a proton, the ring is no longer aromatic.' },
        { when: p => p.arrows.some(a => /m\.C\d+[-=]m\./.test(a.from)), msg: 'That pair belongs to the six pi electrons of the ring.' }
      ],
      hints: ['Look at the lone pair on each nitrogen.', 'Compare which way the two lone pairs point.', 'A lone pair that the ring does not count can bond to a proton at no cost to the ring.'],
      reward: { text: 'The nitrogen with the double bond took the proton with a lone pair that points outward. The six pi electrons of the ring did not change.' },
      slips: [{ payload: { arrows: [{ from: 'm.N1:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }] } }, { payload: { arrows: [{ from: 'm.N2:lp', to: 'h.O1h1' }] } }]
    }
  ]
};
