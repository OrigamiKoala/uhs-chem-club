/**
 * Section 5, Kinetic and Thermodynamic Control. The graphs are models: which barrier is lower, and which product lies lower, is as measured, and
 * the heights are chosen so that a flask on the glass gives the shares the real one does. For buta-1,3-diene and HBr those are about 80 to 20 for
 * the 1,2 product at -80 C and 20 to 80 at 40 C. Cyanide on but-3-en-2-one adds to the carbonyl in the cold and to the far carbon when hot.
 */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));

const BUTADIENE = { start: { mols: { s: 'C=C[CH+]C' } }, paths: [{ id: 'A', barrier: 58, product: -28, mols: { a: 'C=CC(C)Br' } }, { id: 'B', barrier: 64, product: -38, mols: { b: 'C/C=C/CBr' } }] };
const ISOPRENE = { start: { mols: { s: 'C=C[C+](C)C' } }, paths: [{ id: 'A', barrier: 63, product: -39, mols: { a: 'CC(C)=CCCl' } }, { id: 'B', barrier: 55, product: -26, mols: { b: 'C=CC(C)(C)Cl' } }] };

export default {
  id: 'control',
  stages: [
    {
      idea: 'differ', title: 'One Ion, Two Places', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      lead: [{ text: 'This molecule has two double bonds with one single bond between them. A proton joins an end carbon, because that leaves the charge beside the other double bond.', mols: { a: 'C=CC=C', h: 'Br[H]' }, place: { h: { atom: 'h.H1', to: 'a.C1-a.C2' } }, play: [[{ from: 'a.C1-a.C2', to: 'h.H1', via: 'a.C1' }, { from: 'h.H1-h.Br1', to: 'h.Br1' }]] }],
      mols: { a: 'C=C[CH+]C' }, after: { mols: { a: 'C=CC(C)Br', b: 'C/C=C/CBr' }, view: D, stack: true },
      prompt: 'Bromide gives this ion a pair. Mark every carbon that it can join.',
      answer: { sites: ['a.C1', 'a.C3'] },
      misses: [
        { when: has(['a.C2']), msg: 'The middle carbon of the three has no charge in either resonance structure of this ion.' },
        { when: has(['a.C4']), msg: 'That carbon has four single bonds, and its shell is full.' },
        { when: p => p.sites.length === 1, msg: 'That one can. Draw the other resonance structure of this ion and see where the charge is then.' }
      ],
      hints: ['Look at the pi bond next to the charge.', 'Compare this drawing with its other resonance structure.', 'Bromide can join any carbon that carries charge in one of the drawings.'],
      reward: { text: 'The pi pair spreads the charge over two carbons, so there are two products. In both of them one double bond is left, in a different place.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C2', 'a.C3'] } }]
    },
    {
      idea: 'differ', title: 'Read Both Heights', kind: 'energy',
      lead: [
        { text: 'This graph shows the energy on the way from the ion in the middle to each product. The hill on each way is its barrier. The lower the barrier, the more molecules cross it each second.', panel: 'energy', energy: BUTADIENE },
        { text: 'The product behind the lower barrier forms fastest. It is the **kinetic product**, and here it is A.', panel: 'energy', energy: BUTADIENE },
        { text: 'The product at the lowest energy is the **thermodynamic product**, and here it is B. Its double bond holds two carbon groups, and that of A holds one.', panel: 'energy', energy: BUTADIENE }
      ],
      energy: { ...ISOPRENE, ask: 'mark', kinds: ['well'] },
      prompt: 'Chloride joins this ion at one place or the other. Mark the kinetic product, then the thermodynamic product.',
      answer: { marks: ['B', 'A'] },
      misses: [
        { when: p => p.marks.includes('start'), msg: 'The middle is the ion that both products form from. Mark the two products.' },
        { when: p => p.marks[0] === 'A', msg: 'You marked first the product that lies lowest. The kinetic product is the one behind the lower barrier.' }
      ],
      hints: ['Look at the two hills and the two low places on the graph.', 'Compare the heights of the hills for one answer, and the depths of the low places for the other.', 'Speed depends on the hill, and stability on where the way ends.'],
      reward: { text: 'The way to B has the lower barrier, so B forms fastest. A lies lower, because its double bond holds three carbon groups and that of B holds one.' },
      slips: [{ payload: { marks: ['A', 'B'] } }, { payload: { marks: ['B', 'start'] } }]
    },
    {
      idea: 'runback', title: 'Set the Thermometer', kind: 'energy',
      lead: [
        { text: 'Each dot in this flask stands for many molecules. A molecule crosses a barrier when collisions happen to give it enough energy. This flask is cold, and an hour passes in a few seconds.', panel: 'energy', energy: { ...ISOPRENE, run: -60 } },
        { text: 'A product can also become the ion again. The way back is a higher climb, because it starts from a lower place.', panel: 'energy', energy: ISOPRENE }
      ],
      energy: { ...BUTADIENE, ask: 'set', temp: -20 },
      prompt: 'Find a temperature at which at least 80% of the molecules are the thermodynamic product after one hour.',
      answer: { most: 'B', share: 0.8, temp: 50 },
      misses: [
        { when: p => p.temp <= -10, msg: 'Watch the dots after they reach a product. At this temperature almost none of them climb back out.' },
        { when: p => p.temp > -10, msg: 'Some molecules have started to climb back out of the first product, but an hour is too short for most of them.' }
      ],
      hints: ['Watch which way each dot crosses, and whether any come back.', 'Compare a run in the cold with a run in the warm.', 'Molecules can gather at the lowest place only if they can leave the other one.'],
      reward: { text: 'In the cold no molecule can climb back, so the lower barrier decides. In the warm they cross both ways many times, and most end up at the lowest energy.' },
      slips: [{ payload: { temp: -60, ran: true } }, { payload: { temp: 5, ran: true } }]
    },
    {
      idea: 'stable', title: 'Three Products in the Warm', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true, cloud: false,
      lead: [{ text: 'The charge of this ion is spread over three carbons, so bromide can join it at three places.', mols: { a: 'CC=CC=C[CH2+]' }, view: D }],
      mols: { a: 'CC(Br)/C=C/C=C', b: 'C/C=C/C(Br)C=C', c: 'C/C=C/C=C/CBr' },
      prompt: 'One ion can become any of these. The flask is warm, so bromide leaves and joins again and again. Which will there be most of?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'One of its double bonds is at the end of the chain and holds a single carbon group.' },
        { when: has(['b.C1']), msg: 'One of its double bonds is at the end of the chain, and here the two double bonds are not next to each other either.' }
      ],
      hints: ['If every step can run back, the molecule at the lowest energy gathers.', 'Compare the double bonds of the three, one by one.', 'Count the carbon groups on both double bonds of each molecule.'],
      reward: { text: 'Both of its double bonds hold two carbon groups. In the other two, one double bond holds only one. The lowest energy gathers the most molecules.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'runback', title: 'Cyanide in the Warm', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'When a double bond stands next to a carbonyl, resonance spreads the shortage of electrons. Both blue carbons, the one of the carbonyl and the far one of the double bond, can be attacked.', mols: { a: 'O=C/C=C/C' } },
        { text: 'A $\\ce{C=O}$ double bond lies at much lower energy than a $\\ce{C=C}$ one. If one of the two has to be used up, the product that keeps the $\\ce{C=O}$ lies lower.', mols: { a: 'O=CCC', b: 'OCC=C' }, view: D, stack: true }
      ],
      mols: { a: 'CC(=O)C=C', nu: '[C-]#N' }, place: { nu: { atom: 'nu.C1', to: 'a.C2-a.C3', gap: 3.6 } }, after: { mols: { a: 'CC(=O)CCC#N', b: 'CC(O)(C#N)C=C' }, view: D, stack: true, tags: { a: 'most of it, warm', b: 'most of it, cold' } },
      prompt: 'The flask is warm, so cyanide that has joined the carbonyl can leave again. To which carbon is it joined in the end?',
      answer: { sites: ['a.C4'] },
      misses: [
        { when: has(['a.C2']), msg: 'Cyanide joins there fastest, but in the warm it leaves again. Compare what each product has left: a $\\ce{C=O}$ or a $\\ce{C=C}$.' },
        { when: has(['a.C3']), msg: 'That carbon is not short of electrons in any resonance structure of this molecule.' },
        { when: has(['a.C1']), msg: 'That carbon has four single bonds and no group that can leave.' },
        { when: p => /^nu\./.test(p.sites[0]), msg: 'That is the cyanide itself. Mark a carbon of the other molecule.' }
      ],
      hints: ['Find the two carbons that cyanide can attack.', 'Compare which double bond each product would still have.', 'What can leave again does not decide the end, and the lowest energy does.'],
      reward: { text: 'Joining the far carbon keeps the strong $\\ce{C=O}$ bond, so that product lies lower. In the cold, cyanide stays on the carbonyl carbon, where it joins fastest.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'differ', title: 'Nothing to Choose', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true, cloud: false,
      mols: { a: 'CC1=CC=CCC1', b: 'C1=CC=CCC1', c: 'C=C(C)C=C' }, after: { mols: { a: '[CH+]1C=CCCC1', b: 'BrC1C=CCCC1' }, view: D, stack: true },
      prompt: 'One hydrogen bromide adds to each of these. Which gives the same product whichever carbon of its ion bromide joins?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'In its ion the charge is shared by a carbon that holds the $\\ce{CH3}$ group and one that does not. Bromine there and bromine here are different molecules.' },
        { when: has(['c.C1']), msg: 'In its ion the charge is shared by a carbon in the chain and one at the end. Those give different molecules.' }
      ],
      hints: ['Put a proton on an end of each pair of double bonds, and see where the charge is.', 'Compare the two carbons that share the charge in each ion.', 'If the ion looks the same from both of those carbons, there is only one product.'],
      reward: { text: 'In this ring the ion is the same from both sides, so both ways lead to one molecule. Temperature makes no difference to which product forms.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'enolate', title: 'Which Hydrogen, in the Cold', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      lead: [
        { text: 'This ketone has hydrogens on both sides of its carbonyl, so two enolates are possible.', mols: { a: 'CCCC(C)=O' }, cloud: false },
        { text: 'The upper enolate has more carbon groups on its double bond, so it lies lower. The proton that has to leave for it sits on the more crowded carbon, so it is taken more slowly.', mols: { a: 'CC/C=C(/C)[O-]', b: 'CCCC(=C)[O-]' }, view: D, stack: true },
        { text: 'This base is very strong and has two large groups. At $-78\\,^\\circ\\text{C}$ it takes a proton and never gives it back.', mols: { a: 'CC(C)[N-]C(C)C' }, cloud: false }
      ],
      mols: { a: 'CC1CCCCC1=O' },
      prompt: 'The base $\\smiles{CC(C)[N-]C(C)C}$ meets this ketone at $-78\\,^\\circ\\text{C}$. Which hydrogen does it take?',
      answer: { sites: ['a.C6h1'] },
      misses: [
        { when: has(['a.C2h1']), msg: 'That hydrogen would leave the more stable enolate. But its carbon holds a branch, and nothing can run back in this flask.' },
        { when: p => /^a\.C[1345]h/.test(p.sites[0]), msg: 'That hydrogen is not on a carbon beside the carbonyl, so the charge it leaves could not spread to oxygen.' },
        { when: p => !/h\d+$/.test(p.sites[0]), msg: 'That is not a hydrogen. Mark the one that the base takes.' }
      ],
      hints: ['Find the hydrogens on the two carbons beside the carbonyl.', 'Compare how much room a large base has at each of the two.', 'If no proton is given back, the one that is taken fastest decides.'],
      reward: { text: 'The $\\ce{CH2}$ side has more room, so its proton is taken faster. At this temperature no proton comes back, and the kinetic enolate stays.' },
      slips: [{ payload: { sites: ['a.C2h1'] } }, { payload: { sites: ['a.C1h1'] } }]
    },
    {
      idea: 'enolate', title: 'The Same Choice, Warm', kind: 'arrows',
      mols: { a: 'CCC(C)=O', b: 'CC[O-]' }, place: { b: { atom: 'b.O1', to: 'a.C3', gap: 4.2 } },
      prompt: 'This weaker base is warm, and its alcohol gives protons back. Draw the arrows for the enolate that most molecules end up as.',
      answer: { steps: [[{ from: 'b.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2-a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }]] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C4h/.test(a.to)), msg: 'That proton is taken faster, but here it comes back too. Compare the double bonds of the two enolates.' },
        { when: p => p.arrows.some(a => /^a\.C1h/.test(a.to)), msg: 'That carbon is not beside the carbonyl, so its pair could not spread to oxygen.' },
        { when: p => p.arrows.some(a => a.to === 'a.C3' && /^b/.test(a.from)), msg: 'The base can add there, but that runs back as well. The question asks for an enolate.' }
      ],
      hints: ['Look at both carbons beside the carbonyl.', 'Compare how many carbon groups the double bond of each enolate would hold.', 'Three pairs move: one to the hydrogen, one to make the double bond, and one to oxygen.'],
      reward: { text: 'Every proton can be given back, so the enolate at the lowest energy gathers. Its double bond holds two carbon groups besides the oxygen.' },
      slips: [
        { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C3-a.C4' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } },
        { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C2-a.C3' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C3' }] } }
      ]
    },
    {
      idea: 'runback', title: 'A Double Bond Moves', kind: 'arrows',
      mols: { a: 'C=C(C)CC', acid: '[OH3+]' }, place: { acid: { atom: 'acid.O1h1', to: 'a.C1-a.C2' } },
      prompt: 'In warm acid this molecule turns into an isomer at lower energy. Draw the arrows: a proton is added, then another is lost.',
      answer: { steps: [
        [{ from: 'a.C1-a.C2', to: 'acid.O1h1', via: 'a.C1' }, { from: 'acid.O1-acid.O1h1', to: 'acid.O1' }],
        [{ from: 'acid.O1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C2-a.C4' }]
      ] },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C[13]h/.test(a.to)), msg: 'Losing that proton gives back the molecule you started from. Find the hydrogen whose loss leaves more carbon groups on the double bond.' },
        { when: p => p.arrows.some(a => /^a\.C5h/.test(a.to)), msg: 'That carbon is not beside the charge, so its pair cannot become the new pi bond.' }
      ],
      hints: ['Start as in any addition of a proton, and look where the charge is left.', 'Compare the hydrogens on the carbons beside the charge.', 'The new double bond should hold more carbon groups than the old one.'],
      reward: { text: 'The proton added at one carbon and another left from the next. Each step can run back, so in the end most molecules have the double bond with three carbon groups.' },
      slips: [
        { payload: { arrows: [{ from: 'a.C1-a.C2', to: 'acid.O1h1' }] } }, { step: 1, payload: { arrows: [{ from: 'acid.O1:lp', to: 'a.C3h1' }, { from: 'a.C3-a.C3h1', to: 'a.C2-a.C3' }] } },
        { step: 1, payload: { arrows: [{ from: 'acid.O1:lp', to: 'a.C4h1' }] } }
      ]
    },
    {
      idea: 'enolate', title: 'Pick the Conditions', kind: 'choice', view: D, stack: true, cloud: false,
      mols: { a: 'CC(C)C(C)=O', b: 'CC(C)C(=O)CC' }, tags: { a: 'start', b: 'product' },
      prompt: 'Which conditions turn most of the first ketone into the second?',
      options: [
        { id: 'warm', label: '$\\smiles{CC(C)(C)[O-]}$ in its own alcohol at $25\\,^\\circ\\text{C}$, then $\\ce{CH3I}$' }, { id: 'cold', label: '$\\smiles{CC(C)[N-]C(C)C}$ at $-78\\,^\\circ\\text{C}$, then $\\ce{CH3I}$' },
        { id: 'none', label: '$\\ce{CH3I}$ with no base, at $25\\,^\\circ\\text{C}$' }, { id: 'acid', label: 'Strong acid at $25\\,^\\circ\\text{C}$, then $\\ce{CH3I}$' }
      ],
      answer: { choice: 'cold' },
      misses: [
        { when: { choice: 'warm' }, msg: 'There protons go back and forth, so mostly the enolate with more carbon groups is present. The new carbon would join the branched side.' },
        { when: { choice: 'none' }, msg: 'Without a base there is no enolate, and a ketone carbon has no pair to give.' },
        { when: { choice: 'acid' }, msg: 'Acid turns any enolate back into the ketone, so no carbon has a pair strong enough to push iodide out.' }
      ],
      hints: ['Compare the two drawings and find the side of the carbonyl that has gained a carbon.', 'Then decide whether that side gives the kinetic or the thermodynamic enolate.', 'Think about whether a proton, once taken, should be able to come back.'],
      reward: { text: 'The new carbon is on the less crowded side. The enolate there forms fastest, and it stays only if the base is strong and the flask is cold.' },
      slips: [{ payload: { choice: 'warm' } }, { payload: { choice: 'none' } }]
    }
  ]
};
