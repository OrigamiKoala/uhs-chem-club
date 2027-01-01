/**
 * Section 3, Sugars. Every mirror form here was checked by cutting its links and opening its ring, in RDKit, back to the open chain of D-glucose,
 * D-galactose or D-fructose. Glucose in water is 64% beta and 36% alpha (Lehninger, 8th ed., ch. 7; Angyal, Adv. Carbohydr. Chem. Biochem. 1984,
 * 42, 15). With methanol and acid a sugar gives rings of five first and rings of six in the end (Clayden, 2nd ed., ch. 42). The heights of
 * that energy graph are fitted to this, not measured.
 */
import { chairOf } from '../../../chamber/ring.js';

const M = s => `$\\smiles{${s}}$`; const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const D = 'drawing';
/** An open sugar as a Fischer projection, carbonyl at the top. */
const flat = smiles => ({ smiles, fischer: Array.from({ length: smiles.replace(/[^C]/g, '').length }, (_, k) => `C${k + 1}`) });
/** Open glucose, bent the way its ring will be, so that the arrows are short. */
const GLUCOSE = { smiles: 'OC[C@@H](O)[C@@H](O)[C@H](O)[C@@H](O)C=O', wind: [['C1', 'C2', 'C3', 'C4', 150], ['C2', 'C3', 'C4', 'C5', 90], ['C3', 'C4', 'C5', 'C6', -80], ['C4', 'C5', 'C6', 'O6', -60], ['C1', 'C2', 'O2', 'O2h1', 60]] };
const CHAIN = { smiles: 'OCCCCC=O', wind: [['O1', 'C1', 'C2', 'C3', -30], ['C1', 'C2', 'C3', 'C4', 100], ['C2', 'C3', 'C4', 'C5', -30], ['C3', 'C4', 'C5', 'O2', 80]] };
const FRUCTOSE = { smiles: 'OC[C@@H](O)[C@@H](O)[C@H](O)C(=O)CO', wind: [['C1', 'C2', 'C3', 'C4', 150], ['C2', 'C3', 'C4', 'C5', 30], ['C3', 'C4', 'C5', 'O5', -100], ['C1', 'C2', 'O2', 'O2h1', -60]] };
const ALPHA = chairOf('OC[C@H]1O[C@H](O)[C@H](O)[C@@H](O)[C@@H]1O', { equatorial: ['C1', 'O4', 'O5', 'O6'], axial: ['O3'] });
const pair = smiles => chairOf(smiles, { equatorial: ['C1', 'C9', 'O4', 'O5', 'O6', 'O9', 'O10'] });
const MALTOSE = 'OC[C@H]1O[C@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O'; const CELLOBIOSE = 'OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O'; const LACTOSE = 'OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@H]1O';

export default {
  id: 'sugars',
  stages: [
    {
      idea: 'ring', title: 'A Sugar Closes Its Ring', kind: 'arrows',
      lead: [
        { text: '**Glucose** is a sugar. Each of its carbons but one has an $\\ce{OH}$ group. The last one is an aldehyde.', mols: { a: GLUCOSE.smiles }, view: D, mark: { 'a.C6': 'aldehyde' } },
        { text: 'An $\\ce{OH}$ group can attack a carbonyl in the same molecule and close a ring. Rings of five and six close most readily. Afterward water moves the extra proton from one oxygen to the other.', mols: { a: CHAIN }, cloud: false, play: [[{ from: 'a.O1:lp', to: 'a.C5' }, { from: 'a.C5-a.O2', to: 'a.O2' }]] }
      ],
      mols: { a: GLUCOSE }, cloud: false,
      prompt: 'Draw the arrows that close this glucose molecule into a ring of six atoms.',
      answer: { steps: [[{ from: 'a.O2:lp', to: 'a.C6' }, { from: 'a.C6-a.O6', to: 'a.O6' }]] },
      misses: [
        { when: p => from(p, /a\.O1:lp/), msg: 'That oxygen is at the far end of the chain. Counted with the carbonyl carbon, it would make a ring of seven.' },
        { when: p => from(p, /a\.O3:lp/), msg: 'That oxygen would make a ring of five: four carbons and itself.' },
        { when: p => from(p, /a\.O[45]:lp/), msg: 'That oxygen is so near the carbonyl carbon that the ring would have only three or four atoms.' },
        { when: p => p.arrows.length === 1 && to(p, /^a\.C6$/), msg: 'The carbonyl carbon would have five bonds. One of the pairs it shares with oxygen has to move.' }
      ],
      hints: ['Look for the carbonyl carbon, then count back along the chain.', 'Compare how many atoms the ring would have for each $\\ce{OH}$ group, oxygen included.', 'A ring of six has five carbons and the oxygen that attacks.'],
      reward: { text: 'The oxygen on the second-to-last carbon attacked, so the ring has five carbons and one oxygen.' },
      slips: [{ payload: { arrows: [{ from: 'a.O3:lp', to: 'a.C6' }, { from: 'a.C6-a.O6', to: 'a.O6' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C6' }] } }]
    },
    {
      idea: 'ring', title: 'Two Forms of One Ring', kind: 'pick', touch: ['atom'], one: true, view: D, stack: true,
      lead: [
        { text: 'The carbonyl carbon can be attacked from either side. So its new $\\ce{OH}$ group ends up on one side of the ring or on the other. The two forms are **anomers**.', mols: { a: 'O[C@H]1CCCCO1', b: 'O[C@@H]1CCCCO1' }, view: D, stack: true }
      ],
      mols: { a: 'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@H]1O', b: 'OC[C@H]1O[C@H](O)[C@H](O)[C@@H](O)[C@H]1O' },
      prompt: 'These two are anomers of one sugar. In either of them, mark the carbon that was a carbonyl before the ring closed.',
      answer: { sites: ['a.C3'], also: [['b.C3']] },
      misses: [
        { when: has(['a.C2', 'b.C2']), msg: 'That carbon also holds the oxygen of the ring. Its other groups are the same in both anomers, and it has no $\\ce{OH}$ of its own.' },
        { when: has(['a.C1', 'b.C1']), msg: 'That carbon is outside the ring.' },
        { when: has(['a.C4', 'a.C5', 'a.C6', 'b.C4', 'b.C5', 'b.C6']), msg: 'That carbon is bonded to one oxygen only. The old carbonyl carbon holds two.' }
      ],
      hints: ['Look for the wedges that differ between the two drawings.', 'Compare how many oxygens each carbon of the ring is bonded to.', 'The carbonyl carbon kept its own oxygen and gained the one that attacked.'],
      reward: { text: 'That carbon holds two oxygens: its own, now an $\\ce{OH}$ group, and the one that closed the ring.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['b.C5'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'ring', title: 'The Less Common Anomer', kind: 'pick', touch: ['atom'], one: true, cloud: false, hide: ['pairs'],
      mols: { a: ALPHA },
      prompt: 'In water, 36% of glucose is this anomer and 64% is the other. Mark the oxygen whose place explains why.',
      answer: { sites: ['a.O3'] },
      misses: [
        { when: has(['a.O4', 'a.O5', 'a.O6']), msg: 'That group is equatorial, and it stands the same way in both anomers.' },
        { when: has(['a.O2']), msg: 'That oxygen is part of the ring in both anomers.' },
        { when: has(['a.O1']), msg: 'That oxygen is outside the ring, and it is the same in both anomers.' }
      ],
      hints: ['Turn the chair until you see it from its edge.', 'Compare which groups point straight up or down with those that point outward.', 'An axial group is crowded by the other axial groups on its side of the ring.'],
      reward: { text: 'Its $\\ce{OH}$ is axial here and equatorial in the other anomer. Every other large group is equatorial in both.' },
      slips: [{ payload: { sites: ['a.O4'] } }, { payload: { sites: ['a.O2'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'ring', title: 'A Ring of Five', kind: 'arrows',
      mols: { a: FRUCTOSE }, cloud: false,
      prompt: 'This sugar has its carbonyl one place in from the end. Draw the arrows that close it into a ring of five.',
      answer: { steps: [[{ from: 'a.O2:lp', to: 'a.C5' }, { from: 'a.C5-a.O5', to: 'a.O5' }]] },
      misses: [
        { when: p => from(p, /a\.O1:lp/), msg: 'That oxygen would close a ring of six. This sugar does that too, but the question asks for five.' },
        { when: p => from(p, /a\.O[346]:lp/), msg: 'Count that ring again. It would have fewer than five atoms.' },
        { when: p => p.arrows.length === 1 && to(p, /^a\.C5$/), msg: 'The carbonyl carbon would have five bonds. One of the pairs it shares with oxygen has to move.' }
      ],
      hints: ['Look for the carbon with a double bond to oxygen, which is not at the end of this chain.', 'Count from it along the longer side of the chain.', 'A ring of five has four carbons and the oxygen that attacks.'],
      reward: { text: 'Four carbons and one oxygen make the ring. The two end carbons are both left outside it.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C5' }, { from: 'a.C5-a.O5', to: 'a.O5' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.C5' }] } }]
    },
    {
      idea: 'cross', title: 'Flatten a Sugar', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2, cloud: false,
      lead: [
        { text: 'An open sugar is often drawn as a **Fischer projection**. The chain runs up and down with the carbonyl at the top. Every crossing is a carbon.', mols: { a: flat('O=C[C@H](O)CO') }, view: D },
        { text: 'The rule of the drawing: bonds to the left and right point toward you, and bonds up and down point away. Both pictures show one molecule, and the second is turned to match the first.', mols: { a: flat('O=C[C@H](O)CO'), b: 'O=C[C@H](O)CO' }, view: D, stack: true }
      ],
      mols: { a: 'O=C[C@H](O)[C@H](O)CO', b: flat('O=C[C@H](O)[C@@H](O)CO'), c: flat('O=C[C@@H](O)[C@@H](O)CO'), d: flat('O=C[C@H](O)[C@H](O)CO') }, tags: { a: 'the sugar', b: '1', c: '2', d: '3' },
      prompt: 'Which Fischer projection shows the sugar that is drawn with wedges?',
      answer: { sites: ['d.O1'], exact: true },
      misses: [
        { when: has(['a.O1']), msg: 'That is the drawing with wedges itself. Mark one of the other three.' },
        { when: has(['b.O1']), msg: 'One of the two stereocenters agrees there, and the other is reversed. That is a diastereomer.' },
        { when: has(['c.O1']), msg: 'Both stereocenters are reversed there, so that is the mirror image.' }
      ],
      hints: ['Work out R or S for each stereocenter of the drawing with wedges.', 'In a Fischer projection the hydrogen is beside the chain and points toward you, so reverse the direction you read.', 'Both letters have to agree with the first drawing.'],
      reward: { text: 'Both centers are R in the two drawings. In the flat one the hydrogens point toward you, so a path that looks counterclockwise is in fact R.' },
      slips: [{ payload: { sites: ['b.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'cross', title: 'The Other Hand of Glucose', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 'fit', cloud: false,
      lead: [{ text: 'The letters D and L name the two mirror forms of a sugar. Look at the lowest crossing: with its $\\ce{OH}$ on the right the sugar is D, and on the left it is L. Nearly all sugars in living things are D.', mols: { a: flat('O=C[C@@H](O)[C@H](O)[C@H](O)CO'), b: flat('O=C[C@H](O)[C@@H](O)[C@@H](O)CO') }, view: D, stack: 2, tags: { a: 'D', b: 'L' } }],
      mols: { a: flat('O=C[C@H](O)[C@@H](O)[C@H](O)[C@H](O)CO'), b: flat('O=C[C@H](O)[C@@H](O)[C@H](O)[C@@H](O)CO'), c: flat('O=C[C@H](O)[C@@H](O)[C@@H](O)[C@H](O)CO'), d: flat('O=C[C@@H](O)[C@H](O)[C@@H](O)[C@@H](O)CO') }, tags: { a: 'D-glucose', b: '1', c: '2', d: '3' },
      prompt: 'The first drawing is D-glucose. Which one is L-\u2060glucose?',
      answer: { sites: ['d.O1'], exact: true },
      misses: [
        { when: has(['a.O1']), msg: 'That is D-glucose itself.' },
        { when: has(['b.O1']), msg: 'That one is an L sugar, but only its lowest crossing is reversed. It is a diastereomer of glucose, a different sugar with its own name.' },
        { when: has(['c.O1']), msg: 'Its lowest $\\ce{OH}$ is still on the right, so it is a D sugar.' }
      ],
      hints: ['D-glucose and L-glucose are enantiomers.', 'Compare each drawing with the first one, crossing by crossing.', 'In a mirror image every stereocenter is reversed, not only the lowest.'],
      reward: { text: 'All four crossings are reversed. Reversing only the lowest one gives an L sugar too, but not the mirror image of glucose.' },
      slips: [{ payload: { sites: ['b.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'link', title: 'One Sugar on Another', kind: 'pick', touch: ['bond'], one: true, view: D,
      lead: [
        { text: 'In acid, the $\\ce{OH}$ on the carbon that holds two oxygens can leave as water. The $\\ce{OH}$ of another molecule takes its place. The new bond is a **glycosidic bond**.', mols: { a: 'COC1CCCCO1' }, view: D, mark: ['a.O1-a.C2'] }
      ],
      mols: { a: MALTOSE },
      prompt: 'Two sugars are joined here. Mark the glycosidic bond.',
      answer: { sites: ['a.C3-a.O3'] },
      misses: [
        { when: has(['a.O3-a.C4']), msg: 'That bond was there before the sugars met. It joins the oxygen to the carbon that has held it all along.' },
        { when: has(['a.C7-a.O6', 'a.C7-a.O7']), msg: 'That carbon holds two oxygens as well, but neither leads to the other sugar.' },
        { when: has(['a.O2-a.C3', 'a.C2-a.O2']), msg: 'That bond is part of a ring. It closed the ring and does not join the two sugars.' }
      ],
      hints: ['Look for the oxygen that stands between the two rings.', 'Compare the two carbons it is bonded to by counting the oxygens on each.', 'The glycosidic bond is on the carbon that holds two oxygens.'],
      reward: { text: 'That carbon lost its $\\ce{OH}$ and took the oxygen of the other sugar. The bond on the far side of the oxygen never broke.' },
      slips: [{ payload: { sites: ['a.O3-a.C4'] } }, { payload: { sites: ['a.C7-a.O6'] } }, { payload: { sites: ['a.O2-a.C3'] } }]
    },
    {
      idea: 'link', title: 'Straight or Coiled', kind: 'pick', touch: ['molecule'], one: true, stack: true, trim: true, cloud: false, hide: ['pairs'],
      lead: [
        { text: 'The form of a glycosidic bond sets the shape of a long chain. Equatorial links let a chain of glucose lie straight, as in wood. Axial links bend it into a coil, as in starch.' }
      ],
      mols: { a: pair(CELLOBIOSE), b: pair(MALTOSE), c: pair(LACTOSE) }, aim: ['a', 'b', 'c'].map(m => ({ down: [`${m}.C2`, `${m}.C10`], up: `${m}.C2h1`, off: [10, 12] })),
      prompt: 'Which of these pairs of sugars would, if the chain went on in the same way, bend into a coil?',
      answer: { sites: ['b.O1'], exact: true },
      misses: [
        { when: has(['a.O1']), msg: 'Turn it and look at the first ring from its edge. The link leaves that ring equatorial.' },
        { when: has(['c.O1']), msg: 'There is an axial group in that one, but it is an $\\ce{OH}$ and not the link between the rings.' }
      ],
      hints: ['Look for the oxygen that joins the two rings in each molecule.', 'Compare how it stands on the ring whose carbon holds two oxygens, axial or equatorial.', 'Only an axial link bends the chain.'],
      reward: { text: 'Its link is axial on the first ring, so the second ring stands at an angle, and each further sugar turns the chain on.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'flatbond', title: 'The Sugar in a Shell', kind: 'pick', touch: ['bond'], one: true, view: D,
      mols: { a: 'CC(=O)N[C@@H]1[C@@H](O)[C@H](O)[C@@H](CO)O[C@H]1O' },
      prompt: 'The shells of crabs are chains of this sugar. One bond outside its ring hardly turns. Mark it.',
      answer: { sites: ['a.C2-a.N1'] },
      misses: [
        { when: has(['a.N1-a.C3']), msg: 'The carbon on that side of nitrogen has no pi electrons, so nitrogen cannot share its pair there.' },
        { when: has(['a.C2-a.O1']), msg: 'That double bond does not turn either, but only one atom stands at its far end, so nothing would change. Look for a bond drawn single.' },
        { when: has(['a.C1-a.C2', 'a.C6-a.C7', 'a.C7-a.O4']), msg: 'Nothing beside that bond can share a lone pair across it, so it turns freely.' }
      ],
      hints: ['Look for a group you have met in proteins.', 'Compare the two bonds of nitrogen that lead to carbon.', 'The bond that resists turning is the one across which nitrogen shares its lone pair.'],
      reward: { text: 'It is an amide, as in a protein. Nitrogen shares its pair with the carbonyl, so that bond is partly double.' },
      slips: [{ payload: { sites: ['a.N1-a.C3'] } }, { payload: { sites: ['a.C1-a.C2'] } }]
    },
    {
      idea: 'fast', title: 'First Five, Then Six', kind: 'energy', cloud: false,
      energy: {
        start: { mols: { a: 'OC[C@@H](O)[C@H](O)[C@H](O)[C@@H](O)C=O' } }, ask: 'set', hours: 12, temp: 10, range: [0, 90],
        paths: [{ id: 'A', barrier: 92, product: -10, mols: { a: 'CO[C@@H]1O[C@@H]([C@H](O)CO)[C@H](O)[C@H]1O' } }, { id: 'B', barrier: 98, product: -22, mols: { a: 'CO[C@H]1O[C@H](CO)[C@H](O)[C@H](O)[C@H]1O' } }]
      },
      prompt: 'A sugar reacts with $\\ce{CH3OH}$ in acid. Find a temperature at which 80% becomes the ring of six in 12 hours.',
      answer: { most: 'B', share: 0.8, temp: 65 },
      misses: [
        { when: p => p.temp < 25, msg: 'Most of what forms at this temperature is the ring of five. Its barrier is lower, and it cannot get back out.' },
        { when: p => p.temp >= 25, msg: 'Some rings of five have opened again, but 12 hours at this temperature is too short for most of them.' }
      ],
      hints: ['Look at which product has the lower barrier and which has the lower energy.', 'Run the flask cold and then warmer, and compare which way the molecules cross.', 'A ring of five has to climb back over its barrier before it can become a ring of six.'],
      reward: { text: 'Cold, the ring of five formed first and stayed. Warm, it opened again, and the molecules collected in the ring of six, which has lower energy.' },
      slips: [{ payload: { temp: 5, ran: true } }, { payload: { temp: 32, ran: true } }]
    },
    {
      idea: 'ring', title: 'The Sugar That Cannot Open', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true,
      lead: [
        { text: `A ring with an $\\ce{OH}$ on the carbon that holds two oxygens can open again to a carbonyl. A copper test turns red when it meets that carbonyl. If another group has replaced the hydrogen of that $\\ce{OH}$, as in ${M('COC1CCCCO1')}, the ring stays shut.`, mols: { a: 'O[C@H]1CCCCO1' }, view: D }
      ],
      mols: { a: '[C@@H]1(O[C@@H]([C@@H]([C@@H](O)[C@@H]1O)O)OC[C@@H]1[C@H]([C@@H]([C@H]([C@@H](O1)O)O)O)O)CO', b: 'C(O)[C@@H]1[C@@H](O)[C@H](O)[C@@H](O)[C@H](O1)O[C@@]1(CO)[C@H]([C@@H]([C@@H](CO)O1)O)O', c: '[C@H]1(O)[C@H](O[C@@H]2O[C@@H]([C@H]([C@H](O)[C@H]2O)O)CO)[C@@H](CO)O[C@H]([C@@H]1O)O' },
      prompt: 'Table sugar never reacts in the copper test. Which of these molecules is table sugar?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'Look at its second ring. One carbon there holds the ring oxygen and an $\\ce{OH}$ group, so that ring can open.' },
        { when: has(['c.C1']), msg: 'Its first ring is held shut by the link, but the second ring still has an $\\ce{OH}$ on the carbon with two oxygens.' }
      ],
      hints: ['Look in every ring for the carbon that holds two oxygens.', 'Compare what the second of those oxygens carries: a hydrogen, or another ring.', 'The molecule that cannot open has no $\\ce{OH}$ on any such carbon.'],
      reward: { text: 'Its two rings are linked through both of the carbons that hold two oxygens. Neither can open, so no carbonyl appears.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    }
  ]
};
