/**
 * Section 6, The Diels–Alder Reaction. Furan with maleimides gives mostly the folded-in product at 40 C and below, and mostly the other at 60 C
 * and above, through the starting mixture (Molecules 2020, 25, 243; Green Chem. 2021, 23, 5503). The heights on the energy graphs are fitted to
 * that behavior and no number is printed on them. Naphthalene with sulfuric acid gives mainly the 1-acid at 80 C and the 2-acid at 160 C
 * (Clayden ch. 21; US 4324742). Cyclopentadiene is a faster diene than furan, and furan than pyrrole.
 */
const CH3 = '$\\ce{CH3}$';
/** A diene turned so that its two ends are on the same side. */
const bent = (smiles, ids) => ({ smiles, folds: [[...ids, 0]] });
/** The dienophile over the diene: its two carbons over the two ends, with one group folded in (`under`) or pointing away (`clear`). */
const over = (p, d, more) => ({ p: { atom: `p.${p[0]}`, to: `d.${d[3]}`, with: [`p.${p[1]}`, `d.${d[0]}`], ...more } });
/** The three pairs that move, for the four carbons of the diene and the two of the dienophile. `back` runs the same ring of arrows the other way. */
const three = (d, p) => [{ from: `d.${d[0]}-d.${d[1]}`, to: `d.${d[1]}-d.${d[2]}` }, { from: `d.${d[2]}-d.${d[3]}`, to: `p.${p[0]}`, via: `d.${d[3]}` }, { from: `p.${p[0]}-p.${p[1]}`, to: `d.${d[0]}`, via: `p.${p[1]}` }];
const back = (d, p) => three([...d].reverse(), [...p].reverse());

const BUT = ['C1', 'C2', 'C3', 'C4']; const plain = bent('C=CC=C', BUT); const CP = ['C2', 'C3', 'C4', 'C5']; const cp = 'C1C=CC=C1';
const two = ['C1', 'C2', 'C4', 'C6']; const d1 = bent('C=C(C)C(C)=C', two);
export const FURAN = {
  start: { mols: { d: 'C1=COC=C1', p: 'CN1C(=O)C=CC1=O' } },
  paths: [
    { id: '1', barrier: 102, product: -20, mols: { a: 'CN1C(=O)[C@H]2[C@@H](C1=O)[C@H]1O[C@@H]2C=C1' } },
    { id: '2', barrier: 96, product: -10, mols: { b: 'CN1C(=O)[C@@H]2[C@H](C1=O)[C@H]1O[C@@H]2C=C1' } }
  ],
  ask: 'set', hours: 12, range: [-20, 90], temp: 5
};
const LESSON = {
  start: { mols: { d: cp, p: 'C=CC#N' } },
  paths: [
    { id: 'A', barrier: 86, product: -44, mols: { a: 'N#C[C@H]1C[C@H]2C=C[C@@H]1C2' } },
    { id: 'B', barrier: 95, product: -51, mols: { b: 'N#C[C@@H]1C[C@H]2C=C[C@@H]1C2' } }
  ],
  hours: 12, range: [-40, 180], run: 20
};
const beta = ['a.C2', 'a.C6', 'a.C7', 'a.C1']; const alpha = ['a.C3', 'a.C5', 'a.C8', 'a.C10']; const join = ['a.C4', 'a.C9'];

export default {
  id: 'diels-alder',
  stages: [
    {
      idea: 'da', title: 'Six Atoms, Three Pairs', kind: 'arrows',
      lead: [
        { text: 'A molecule with two double bonds is a **diene**. With one single bond between them, both can turn to the same side, and the two end carbons can then react together.', mols: { d: plain } },
        { text: 'An alkene that meets both ends at once is a **dienophile**. It reacts faster with a group that draws electrons away. Three pairs move in one step and close a ring of six. This is a **Diels–Alder reaction**.', mols: { d: plain, p: 'C=CC#N' }, place: over(['C1', 'C2'], BUT, { under: 'p.C3', gap: 3.5 }), play: [three(BUT, ['C1', 'C2'])] }
      ],
      mols: { d: d1, p: 'C=CC=O' }, place: over(['C1', 'C2'], two, { under: 'p.C3', gap: 3.8 }),
      prompt: 'Draw the three arrows that join this diene and this dienophile in one step.',
      answer: { steps: [three(two, ['C1', 'C2'])], also: [[back(two, ['C1', 'C2'])], [three(two, ['C2', 'C1'])], [back(two, ['C2', 'C1'])]] },
      misses: [
        { when: p => p.arrows.some(a => /p\.O1/.test(a.from + a.to)), msg: 'The oxygen keeps its electrons here. It is the carbon-carbon double bond of the dienophile that joins the diene.' },
        { when: p => p.arrows.some(a => /^[dp]\.C\d-[dp]\.C\d$/.test(a.from) && /^d\.C[24]$|^p\.C3$/.test(a.to)), msg: 'The new bonds form at the two ends of the diene. One of your arrows points to a carbon in the middle, or to the carbonyl.' }
      ],
      hints: ['Look for the four carbons of the diene and the two of the dienophile that will make the ring.', 'Compare the double bonds before the reaction with the one that is left in a ring of six.', 'The arrows follow one another around the ring, each pair filling the place the last one left.'],
      reward: { text: 'Three pi bonds became two sigma bonds and one pi bond. The new double bond is in the middle of what was the diene.' },
      slips: [{ payload: { arrows: three(two, ['C1', 'C2']).slice(0, 2).map(({ from, to }) => ({ from, to })) } }, { payload: { arrows: [{ from: 'd.C1-d.C2', to: 'p.C3' }] } }, { payload: { arrows: [{ from: 'p.C3-p.O1', to: 'p.O1' }] } }]
    },
    {
      idea: 'da', title: 'The Diene That Cannot', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false,
      mols: { a: 'C=C1CCCCC1=C', b: 'C=CC(C)=C', c: 'C=C1CCCC=C1' },
      prompt: 'One of these dienes cannot take part in a Diels–Alder reaction. Which one?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'Its two double bonds are held on the same side, so its ends are always ready.' },
        { when: { site: 'b.C1' }, msg: 'Its double bonds point away from each other here, but no ring stops the single bond between them from turning.' }
      ],
      hints: ['Look at the single bond between the two double bonds in each molecule.', 'Compare which of these single bonds is part of a ring and which way the double bonds point.', 'A dienophile has to reach both ends at once, so both ends have to be able to face the same side.'],
      reward: { text: 'Its ring holds the two double bonds pointing opposite ways. The ends are too far apart for one dienophile to reach both.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'da', title: 'Read It Backward', kind: 'pick', touch: ['bond'], view: 'drawing',
      mols: { a: 'COC(=O)C1CC2CC1C=C2' },
      prompt: 'A Diels–Alder reaction made this molecule. Mark the two bonds that formed between the diene and the dienophile.',
      answer: { sites: ['a.C3-a.C7', 'a.C4-a.C5'] },
      misses: [
        { when: p => p.sites.includes('a.C3-a.C4'), msg: 'That bond joins the two carbons of the dienophile. It was their double bond.' },
        { when: p => p.sites.some(s => /C6/.test(s)), msg: 'That carbon bridges the ring, but it is not in the ring of six with the double bond. It was part of the diene already.' },
        { when: p => p.sites.some(s => /C8|C9/.test(s)), msg: 'Those carbons were in the middle of the diene, so their bonds were there before.' },
        { when: p => p.sites.some(s => /O|C1|C2/.test(s)), msg: 'One of those belongs to the ester, which did not change.' }
      ],
      hints: ['Look for a ring of six that holds the double bond.', 'Compare the two carbons farthest from that double bond with the ester group\'s place.', 'The double bond is the middle of the old diene, so go one carbon past each of its neighbors.'],
      reward: { text: 'The double bond marks the middle of the diene. The two carbons across the ring came from the dienophile, and one of them brought the ester.' },
      slips: [{ payload: { sites: ['a.C3-a.C4', 'a.C5-a.C9'] } }, { payload: { sites: ['a.C5-a.C6', 'a.C6-a.C7'] } }, { payload: { sites: ['a.C3-a.C7', 'a.C7-a.C8'] } }]
    },
    {
      idea: 'kept', title: 'Same Side or Opposite?', kind: 'choice',
      lead: [{ text: 'Both new bonds form at the same time, on one face of the dienophile. Its carbons have no time to turn. Two groups that start on the same side of its double bond stay on the same side.', mols: { d: plain, p: 'N#C/C=C\\C#N' }, place: over(['C2', 'C3'], BUT, { under: 'p.C1', gap: 3.4 }), play: [three(BUT, ['C2', 'C3'])] }],
      mols: { d: 'C=CC=C', p: 'COC(=O)/C=C\\C(=O)OC' }, view: 'drawing',
      prompt: 'Which product does this pair give?',
      options: [{ id: 'cross', mols: { a: 'COC(=O)[C@@H]1CC=CC[C@H]1C(=O)OC' } }, { id: 'same', mols: { a: 'COC(=O)[C@@H]1CC=CC[C@@H]1C(=O)OC' } }, { id: 'moved', mols: { a: 'COC(=O)[C@@H]1CCC=C[C@@H]1C(=O)OC' } }],
      answer: { choice: 'same' }, after: { mols: { d: plain, p: 'COC(=O)/C=C\\C(=O)OC' }, place: over(['C3', 'C4'], BUT, { under: 'p.C2', gap: 3.6 }), play: [three(BUT, ['C3', 'C4'])] },
      misses: [
        { when: { choice: 'cross' }, msg: 'Its wedges put the two groups on opposite sides of the ring. See where they are on the dienophile.' },
        { when: { choice: 'moved' }, msg: 'The groups are right, but the double bond is one place off. It ends up in the middle of the old diene.' }
      ],
      hints: ['Look at which side of the double bond the two ester groups are on.', 'Compare the wedges on the two ring carbons in each product.', 'Two solid wedges are on one side of a ring, and a solid and a dashed one are on opposite sides.'],
      reward: { text: 'The two ester groups started on the same side and stayed there, because both bonds formed at once.' },
      slips: [{ payload: { choice: 'cross' } }, { payload: { choice: 'moved' } }]
    },
    {
      idea: 'kept', title: 'Groups on the Diene', kind: 'choice', view: 'drawing',
      mols: { d: 'C/C=C/C=C/C', p: 'COC(=O)C#CC(=O)OC' },
      prompt: `Here the dienophile is an alkyne, and the diene has a ${CH3} group at each end. Which product does this pair give?`,
      options: [{ id: 'cross', mols: { a: 'COC(=O)C1=C(C(=O)OC)[C@@H](C)C=C[C@H]1C' } }, { id: 'flat', mols: { a: 'COC(=O)C1=C(C(=O)OC)C(C)=CC=C1C' } }, { id: 'same', mols: { a: 'COC(=O)C1=C(C(=O)OC)[C@@H](C)C=C[C@@H]1C' } }],
      answer: { choice: 'same' },
      after: { mols: { d: bent('C/C=C/C=C/C', ['C2', 'C3', 'C4', 'C5']), p: 'COC(=O)C#CC(=O)OC' }, place: over(['C3', 'C4'], ['C2', 'C3', 'C4', 'C5'], { under: 'p.O2', gap: 4 }), play: [three(['C2', 'C3', 'C4', 'C5'], ['C3', 'C4'])] },
      misses: [
        { when: { choice: 'cross' }, msg: `Turn the diene until both double bonds are on the same side. Both ${CH3} groups then point outward in the same way.` },
        { when: { choice: 'flat' }, msg: 'That ring has lost two hydrogens. In a Diels–Alder reaction no atom leaves.' }
      ],
      hints: ['Picture the diene with its two double bonds turned to the same side.', `Compare where the two ${CH3} groups point then.`, 'The dienophile comes from one face, so both ends of the diene bend the same way.'],
      reward: { text: `Both ${CH3} groups pointed outward on the diene. The dienophile joined both ends from one face, which bent both groups to the same side of the new ring.` },
      slips: [{ payload: { choice: 'cross' } }, { payload: { choice: 'flat' } }]
    },
    {
      idea: 'kept', title: 'Which Diene Was It?', kind: 'pick', touch: ['molecule'], one: true, stack: true, view: 'drawing',
      mols: { a: 'CC/C=C/C=C/CC', b: 'CC/C=C/C=C\\CC', c: 'CC/C=C\\C=C/CC' },
      prompt: 'A Diels–Alder product has its two chains on opposite sides of the new ring. Which diene did it come from?',
      answer: { sites: ['b.C1'], exact: true },
      misses: [
        { when: p => p.sites[0] === 'a.C1', msg: 'With both double bonds turned to the same side, both of its chains point outward. They end on one side of the ring.' },
        { when: p => p.sites[0] === 'c.C1', msg: 'With both double bonds turned to the same side, both of its chains point inward. They end on one side of the ring.' }
      ],
      hints: ['Look at each double bond and decide whether it is E or Z.', 'Compare which way the two chains point once both double bonds are on the same side.', 'Two chains that point the same way end on one side, so look for a diene whose chains differ.'],
      reward: { text: 'One double bond is E and the other Z. One chain points outward and the other inward, so they end on opposite sides.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'lonering', title: 'What a Diene Gives Up', kind: 'rank', touch: ['molecule'], stack: true, lobes: true, cloud: false,
      lead: [{ text: 'A ring that holds a lone pair among its pi electrons is aromatic, but not equally so for every atom. Oxygen holds its pair more tightly than nitrogen and shares less of it.', mols: { m: 'CN1C=CC=C1' }, lobes: true, cloud: false }],
      mols: { a: 'C1=CNC=C1', b: 'C1=CCC=C1', c: 'C1=COC=C1' },
      prompt: 'Each ring holds a diene. Tap them in order, from the fastest Diels–Alder reaction to the slowest.',
      answer: { sites: ['b.C1', 'c.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first one you tapped is aromatic, and nitrogen shares its lone pair readily. The reaction would cost it that low energy.' },
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has six pi electrons around the ring, so it loses something by reacting. One ring here has a gap already.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. For the other two, compare how readily each atom shares its lone pair.' }
      ],
      hints: ['Look for the ring that is not aromatic.', 'Compare how much lower in energy each of the others is for sharing a lone pair.', 'A Diels–Alder reaction takes pi electrons out of the ring, so the most aromatic ring reacts slowest.'],
      reward: { text: 'The ring with four single bonds on one carbon has nothing to give up. Of the aromatic two, the one with oxygen gives up less.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'cold', title: 'Folded In or Out', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false,
      lead: [
        { text: 'A dienophile can join with its group folded in under the diene, or pointing away. Folded in, the pi electrons of the group lie near those of the diene, and the reaction is faster.', mols: { d: cp, p: 'C=CC#N' }, place: over(['C1', 'C2'], CP, { under: 'p.C3' }), play: [three(CP, ['C1', 'C2'])] },
        { text: 'The folded-in product, A, forms fastest but is more crowded, so B has lower energy. Kept cold, molecules cross only the lower hill. Heated, they also go back, and collect where the energy is lowest.', panel: 'energy', energy: LESSON }
      ],
      mols: { a: 'O=C1OC(=O)[C@H]2[C@@H]1[C@H]1C[C@@H]2C=C1', b: 'O=C1OC(=O)[C@@H]2[C@H]1[C@H]1C[C@@H]2C=C1' }, tags: { a: 'Product 1', b: 'Product 2' }, turn: [0, 0],
      prompt: 'The same diene and dienophile can give both of these. Which one do they give when kept cold?',
      answer: { sites: ['b.O1'], exact: true },
      misses: [
        { when: p => p.sites[0] === 'a.O1', msg: 'In that product the ring with three oxygens points away from the new double bond, toward the one-carbon bridge.' }, { when: () => true, msg: 'Mark one of the two.' }
      ],
      hints: ['Find the new double bond in each model, then the ring with three oxygens.', 'Compare how near that ring is to the double bond in each.', 'The double bond is where the diene was, and the fastest product has the group folded in under it.'],
      reward: { text: 'Its ring with three oxygens is folded in under the double bond. This is the kinetic product, and at low temperature it does not go back.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['a.C5'] } }]
    },
    {
      idea: 'cold', title: 'Set the Temperature', kind: 'energy', stack: true, cloud: false,
      mols: { a: 'CN1C(=O)[C@H]2[C@@H](C1=O)[C@H]1O[C@@H]2C=C1', b: 'CN1C(=O)[C@@H]2[C@H](C1=O)[C@H]1O[C@@H]2C=C1' }, tags: { a: 'Product 1', b: 'Product 2' }, energy: FURAN,
      prompt: 'This mixture is held for 12 hours. Set a temperature that leaves mostly the thermodynamic product.',
      answer: { most: '1', temp: 75, share: 0.8 },
      hints: ['Look at which product lies lowest on the graph.', 'Compare the hill that leads to it with the hill that leads to the other product.', 'Molecules have to be able to come back over the lower hill before they can all collect in the deepest place.'],
      reward: { text: 'At this temperature the product that formed first came apart again. Each time, some molecules crossed the higher hill, and there they stayed.' },
      slips: [{ payload: { temp: 25, ran: true } }, { payload: { temp: -10, ran: true } }, { payload: { temp: 60, ran: true } }]
    },
    {
      idea: 'cold', title: 'Hot Enough to Come Off', kind: 'pick', touch: ['atom'], one: true, view: 'drawing',
      lead: [{ text: 'On two joined rings, an electrophile attacks fastest beside the join. There the new group is crowded by a hydrogen of the other ring.', mols: { m: 'BrC1=CC=CC2=CC=CC=C12' }, cloud: false, mark: ['m.Br1', 'm.C7h1'] }],
      mols: { a: 'C1=CC=C2C=CC=CC2=C1' },
      prompt: 'At $160\\ ^\\circ\\text{C}$, $\\ce{SO3}$ goes on this molecule and comes off again. Mark a carbon that holds it in the end.',
      answer: { sites: [beta[0]], also: beta.slice(1).map(x => [x]) },
      misses: [
        { when: p => alpha.includes(p.sites[0]), msg: 'That is where it goes on fastest. At this temperature it does not stay there.' },
        { when: p => join.includes(p.sites[0]), msg: 'That carbon joins the two rings. It has three bonds to carbon and no hydrogen to replace.' }
      ],
      hints: ['Look at which carbons have a hydrogen, and which of these are beside the join.', 'Compare how crowded a large group would be at each of the two kinds of place.', 'When a group can come off and go on again, it ends up where the energy is lowest, not where it lands first.'],
      reward: { text: 'Away from the join, nothing on the other ring causes steric hindrance. Kept near $80\\ ^\\circ\\text{C}$, most of it would stay beside the join, where it forms fastest.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C4'] } }]
    }
  ]
};
