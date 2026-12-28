/**
 * Section 1, Ring Strain and Chairs. Strain energies in kJ/mol: ring of three 115, four 110, five 26, six 0 (OpenStax Organic Chemistry 4.3,
 * from heats of combustion). Which places are axial is measured on each model (`chamber/ring.js`), never typed in here.
 */
import { chairOf, placesOf, flipped } from '../../../chamber/ring.js';

const CH3 = '$\\ce{CH3}$'; const kj = n => `$${n}\\ \\text{kJ/mol}$`;
const hydrogens = ids => ids.filter(x => /h\d+$/.test(x)); const isH = x => /h\d+$/.test(x); const has = re => p => p.sites.some(s => re.test(s));

const plainChair = chairOf('C1CCCCC1'); const plain = placesOf(plainChair);
const oxane = chairOf('C1CCOCC1'); const six = placesOf(oxane);
const chloro = chairOf('ClC1CCCCC1', { axial: ['Cl1'] });
const twoF = chairOf('FC1(F)CCCCC1', { axial: ['F1'] });
const bromo = chairOf('BrC1CCCCC1', { axial: ['Br1'] }); const near = placesOf(bromo).axial; const bromoNear = ['a.Br1', ...near.filter(x => ['a.C3', 'a.C5'].some(c => x.startsWith(c)))];
const pair = side => chairOf('C[C@@H]1CCC[C@H](O)C1', { [side]: ['C1', 'O1'] });
const across = chairOf('CC(C)(C)[C@@H]1CCC[C@@H](C)C1', { equatorial: ['C2'] });

export default {
  id: 'strain',
  stages: [
    {
      idea: 'strain', title: 'The Tightest Corner', kind: 'pick', touch: ['atom'], cloud: false,
      lead: [
        { text: 'Four groups around a carbon spread as far apart as they can, about $109.5^\\circ$. In a chain nothing prevents that.', mols: { m: 'CCCC' }, cloud: false },
        { text: 'A ring of four holds its carbons near $90^\\circ$. The bonding electron pairs are forced closer together, so the molecule has extra energy. That extra energy is **ring strain**.', mols: { m: 'C1CCC1' }, cloud: false }
      ],
      mols: { a: 'C1CC1CC2CCCC2' },
      prompt: 'Which three carbons have their ring bonds compressed closest together?',
      answer: { sites: ['a.C1', 'a.C2', 'a.C3'] },
      misses: [
        { when: has(/C[5-9]$/), msg: 'The ring of five has corners of about $108^\\circ$, very near the angle carbon takes in a chain. Look for a sharper corner.' },
        { when: has(/C4$/), msg: 'That carbon is in the chain between the rings, so its bonds are free to spread.' },
        { when: has(/h\d+$/), msg: 'That is a hydrogen. Mark carbons in a ring.' }
      ],
      hints: ['Look at the angle inside each ring at one carbon.', 'Compare the corners of the small ring with the corners of the large one.', 'The fewer corners a flat ring has, the sharper each one is.'],
      reward: {
        text: 'The ring of three has the most ring strain here. Its bonds meet at an angle far below the one carbon takes in a chain.',
        math: { find: 'how far each ring is from the angle carbon takes in a chain', key: [['n', 'number of corners']], steps: [{ tex: '\\frac{(n - 2) \\times 180^\\circ}{n}', say: 'This gives the corner of a flat ring with equal sides, because its angles add up to 180 degrees for each triangle in it.' }, { tex: 'n = 3:\\ \\hl{60^\\circ} \\qquad n = 5:\\ \\hl{108^\\circ}', say: 'Put in the two rings of this molecule.' }, { tex: '109.5^\\circ - 60^\\circ = \\hl{49.5^\\circ} \\qquad 109.5^\\circ - 108^\\circ = \\hl{1.5^\\circ}', say: 'Take each from the angle in a chain. The ring of three is far off and the ring of five is nearly right.' }] }
      },
      slips: [{ payload: { sites: ['a.C6', 'a.C7', 'a.C8'] } }, { payload: { sites: ['a.C1', 'a.C2', 'a.C4'] } }]
    },
    {
      idea: 'strain', title: 'One Ring Opens', kind: 'arrows',
      mols: { r: 'C1CCOC1C2CO2', n: 'C[S-]' },
      prompt: 'This sulfur ion attacks a carbon and opens one of the two rings. Draw the arrows.',
      answer: { steps: [[{ from: 'n.S1:lp', to: 'r.C6' }, { from: 'r.C6-r.O2', to: 'r.O2' }]] },
      misses: [
        { when: p => p.arrows.some(a => ['r.C3', 'r.C4'].includes(a.to) || /r\.O1/.test(a.to)), msg: 'That opens the ring of five, which has almost no strain. Little energy would be released.' },
        { when: p => p.arrows.some(a => a.to === 'r.C5'), msg: 'That carbon is in the strained ring, but the other ring causes steric hindrance there. A nucleophile has to reach the back of the bond that breaks.' }
      ],
      hints: ['Look for the ring with the sharpest corners.', 'Compare how easily a nucleophile can reach each of its two carbons.', 'The ion brings a pair to the less crowded carbon, and the pair of the bond that breaks stays with oxygen.'],
      reward: { text: 'Opening the ring of three released its strain. The ring of five has the same kind of bond to oxygen, but almost no strain to release.' },
      slips: [{ payload: { arrows: [{ from: 'n.S1:lp', to: 'r.C3' }, { from: 'r.C3-r.O1', to: 'r.O1' }] } }, { payload: { arrows: [{ from: 'n.S1:lp', to: 'r.C5' }, { from: 'r.C5-r.O2', to: 'r.O2' }] } }, { payload: { arrows: [{ from: 'n.S1:lp', to: 'r.C6' }] } }]
    },
    {
      idea: 'strain', title: 'Four Rings in Order', kind: 'rank', touch: ['molecule'], stack: 2, cloud: false,
      lead: [{ text: 'Three points always lie in one plane, so a ring of three is flat. A ring with more atoms can fold, and folding changes its angles.', mols: { m: 'C1CCCCCC1' }, cloud: false }],
      mols: { a: 'C1CCCC1', b: 'C1CC1', c: plainChair, d: 'C1CCC1' }, tagsAfter: { a: kj(26), b: kj(115), c: kj(0), d: kj(110) },
      prompt: 'Tap the rings in order, from the most ring strain to the least.',
      answer: { sites: ['b.C1', 'd.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped is folded. Turn it and see how wide its corners are.' },
        { when: p => p.sites[0] === 'b.C1' && p.sites[1] === 'd.C1', msg: 'The two small rings are right. A flat ring of six would have corners of $120^\\circ$, but look at the shape this one takes.' },
        { when: p => p.sites[0] !== 'b.C1', msg: 'The first one you tapped has wider corners than another ring here.' },
        { when: () => true, msg: 'The first one is right. Compare the corners of the other three.' }
      ],
      hints: ['Turn the models and look at each ring from its edge.', 'Compare the corners of each ring with $109.5^\\circ$.', 'A ring that folds until its corners fit has no strain left.'],
      reward: { text: 'The numbers are the strain in each molecule. The ring of six has none, because it folds until every corner fits.' },
      slips: [{ payload: { sites: ['b.C1', 'd.C1', 'c.C1', 'a.C1'] } }, { payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['d.C1', 'b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'chair', title: 'Straight Up and Down', kind: 'pick', touch: ['atom'], cloud: false,
      lead: [
        { text: 'A ring of six folds into a shape called a chair. Its corners all fit, and no bond stands directly in front of another.', mols: { a: plainChair }, turn: [0, 0], cloud: false },
        { text: 'Each carbon has two more bonds. One of them points straight up or straight down, in turn around the ring. These six places are **axial**.', mols: { a: plainChair }, mark: plain.axial, cloud: false },
        { text: 'The other bond points outward, around the edge of the ring. These six places are **equatorial**.', mols: { a: plainChair }, mark: plain.equatorial, cloud: false }
      ],
      mols: { a: oxane },
      prompt: 'One corner of this ring is oxygen. Mark every axial hydrogen.',
      answer: { sites: hydrogens(six.axial), exact: true },
      misses: [
        { when: p => p.sites.some(s => !isH(s)), msg: 'One of those is an atom of the ring itself. Mark hydrogens.' },
        { when: p => p.sites.some(s => six.equatorial.includes(s)), msg: 'One of those points outward from the edge of the ring. An axial bond is upright when the ring lies flat.' }
      ],
      hints: ['Turn the ring until you see it from its edge.', 'Compare the two hydrogens on each carbon with the direction straight up and down.', 'Each carbon has one, and they point up and down in turn around the ring.'],
      reward: { text: 'Five carbons carry one axial hydrogen each. Oxygen has only two bonds and both are in the ring, so its two places hold lone pairs.' },
      slips: [{ payload: { sites: [...hydrogens(six.axial).slice(1), hydrogens(six.equatorial)[0]] } }, { payload: { sites: hydrogens(six.axial).slice(1) } }]
    },
    {
      idea: 'chair', title: 'After the Flip', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      lead: [{ text: 'A chair can fold the other way. No bond breaks, but every axial place becomes equatorial, and every equatorial place becomes axial. This is a chair flip.', mols: { a: chloro }, cloud: false, play: [{ become: { a: flipped(chloro) } }] }],
      mols: { a: twoF },
      prompt: 'This chair flips. Which fluorine is axial afterward?',
      answer: { sites: ['a.F2'], exact: true }, after: { play: [{ become: { a: flipped(twoF) } }] },
      misses: [
        { when: p => p.sites[0] === 'a.F1', msg: 'That one is axial now. Think about what a flip does to every axial place.' },
        { when: p => !/F/.test(p.sites[0]), msg: 'The question is about the two fluorines.' }
      ],
      hints: ['Look at which fluorine stands upright now.', 'Compare that place with the same place after the flip on the lesson card.', 'The two positions on one carbon interconvert when the chair flips.'],
      reward: { text: 'The fluorine that pointed outward now stands upright. Both are still on the same carbon, and no bond was broken.' },
      slips: [{ payload: { sites: ['a.F1'] } }, { payload: { sites: [hydrogens(placesOf(twoF).axial)[0]] } }]
    },
    {
      idea: 'crowd', title: 'Which Chair Has Lower Energy?', kind: 'pick', touch: ['molecule'], stack: true, cloud: false,
      lead: [{ text: 'An axial group stands beside the two axial hydrogens on its own side of the ring. They sterically crowd each other, which raises the energy. A larger group experiences more steric crowding.', mols: { a: bromo }, mark: bromoNear, cloud: false }],
      mols: { a: chairOf('CC1(F)CCCCC1', { axial: ['C1'] }), b: chairOf('CC1(F)CCCCC1', { axial: ['F1'] }) },
      prompt: 'These are the two chairs of one molecule. Which one has lower energy?',
      answer: { sites: ['b.C1'], exact: true },
      misses: [
        { when: p => p.sites[0] === 'a.C1', msg: `In that chair the ${CH3} group is upright, beside two axial hydrogens. Compare its size with fluorine.` },
        { when: p => p.sites.length !== 1, msg: 'One of the two has lower energy. Mark one.' }
      ],
      hints: ['Look at which group is axial in each chair.', `Compare the size of fluorine with the size of the ${CH3} group.`, 'One of the two groups has to be axial, so see which one is crowded less there.'],
      reward: { text: `Something must be axial in either chair. Fluorine is small, so the chair with fluorine axial and the ${CH3} group equatorial is crowded less.` },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1'] } }]
    },
    {
      idea: 'crowd', title: 'Two Groups on One Side', kind: 'pick', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: pair('axial'), b: pair('equatorial') },
      prompt: 'Both groups are on the same side of this ring. Which of its two chairs has lower energy?',
      answer: { sites: ['b.C1'], exact: true },
      misses: [
        { when: p => p.sites[0] === 'a.C1', msg: 'In that chair both groups stand upright on one side of the ring, so they also sterically crowd each other.' },
        { when: p => p.sites.length !== 1, msg: 'One of the two has lower energy. Mark one.' }
      ],
      hints: ['Look at which way each group points in the two chairs.', 'Compare how many upright groups stand near one another on the same side.', 'The chair whose groups all point away from the ring is crowded least.'],
      reward: { text: 'With both groups equatorial, neither is crowded. In the other chair they stand upright side by side.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1'] } }]
    },
    {
      idea: 'crowd', title: 'From Drawing to Chair', kind: 'pick', touch: ['atom'], one: true, view: 'drawing',
      mols: { a: 'CC(C)(C)[C@@H]1CCC[C@@H](C)C1' },
      prompt: 'In this molecule\'s lowest-energy chair, one group is axial. Mark the carbon that joins it to the ring.',
      answer: { sites: ['a.C9'], exact: true }, after: { mols: { a: across } },
      misses: [
        { when: p => p.sites[0] === 'a.C5', msg: 'That ring carbon holds the larger group. Standing upright, it would be crowded far more than the smaller one.' },
        { when: p => ['a.C1', 'a.C2', 'a.C3', 'a.C4', 'a.C10'].includes(p.sites[0]), msg: 'That carbon belongs to a group. Mark the ring carbon that the group is joined to.' },
        { when: () => true, msg: 'That ring carbon holds only hydrogens.' }
      ],
      hints: ['Look at the wedges to see whether the two groups are on the same side of the ring.', 'Compare the sizes of the two groups.', 'On opposite sides two corners apart, one group has to be axial, and the smaller one is crowded less.'],
      reward: { text: `The large group is equatorial and the ${CH3} group is axial. A flip would only exchange their positions, causing steric crowding on the large group.` },
      slips: [{ payload: { sites: ['a.C5'] } }, { payload: { sites: ['a.C10'] } }, { payload: { sites: ['a.C7'] } }]
    },
    {
      idea: 'crowd', title: 'Two Chairs Joined', kind: 'pick', touch: ['atom'], cloud: false,
      mols: { a: chairOf('CC1(C)CCC[C@]2(C)CCCC[C@@H]12') },
      prompt: `Two of these three ${CH3} groups sterically crowd each other. Mark the carbons of those two.`,
      answer: { sites: ['a.C1', 'a.C8'], exact: true },
      misses: [
        { when: p => p.sites.includes('a.C3'), msg: `One of those ${CH3} groups is equatorial. It points away from the rest of the molecule.` },
        { when: p => p.sites.some(s => !['a.C1', 'a.C3', 'a.C8'].includes(s)), msg: `One of those is not the carbon of a ${CH3} group on a ring.` }
      ],
      hints: [`Turn the model until you see both rings from the edge, then find the ${CH3} groups.`, 'Compare which of the three stand upright, and on which side.', 'Two axial groups on the same side, two corners apart, come close to each other.'],
      reward: { text: 'These two are both axial and on the same side. Two rings joined this way cannot flip, so the molecule cannot relieve the steric crowding.' },
      slips: [{ payload: { sites: ['a.C3', 'a.C8'] } }, { payload: { sites: ['a.C1', 'a.C7'] } }]
    }
  ]
};
