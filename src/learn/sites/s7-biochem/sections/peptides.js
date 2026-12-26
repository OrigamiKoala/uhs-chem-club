/**
 * Section 2, Peptides and Proteins. The coil and the two strands are wound from their measured turns (`chamber/chain.js`), and every hydrogen
 * bond asked for here is measured on that shape by `holdsOf`, never typed in. In a coil each N–H meets the C=O of the amino acid four places
 * back. Trypsin cuts an amide on the acid side of lysine and arginine; a sulfur bridge joins two cysteines (Lehninger, 8th ed., ch. 3 and 4).
 * pKa values: Lehninger, Table 3-1.
 */
import { coil, COIL, STRAND, holdsOf } from '../../../chamber/chain.js';
import { buildScene } from '../../../chamber/scene.js';

const M = s => `$\\smiles{${s}}$`; const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const D = 'drawing';
const HELIX = { a: coil(5, COIL) }; const RUNGS = holdsOf(buildScene({ mols: HELIX }));
const SHEET = { mols: { a: coil(3, STRAND), b: coil(3, STRAND) }, place: { b: { holds: [['b.N1h1', 'a.O4'], ['a.N3h1', 'b.O2']] } } }; const LINKS = holdsOf(buildScene(SHEET));

export default {
  id: 'peptides',
  stages: [
    {
      idea: 'flatbond', title: 'Joining Two Amino Acids', kind: 'arrows',
      lead: [
        { text: `Proteins are chains of amino acids. Each is joined to the next by an amide, ${M('*C(=O)N*')}. Between amino acids this amide is called a **peptide bond**.`, mols: { a: 'NCC(=O)NCC(=O)O' }, view: D, mark: ['a.C2-a.N2'] },
        { text: 'Cells first turn the acid into an ester, which has a better leaving group. Then an amine attacks its carbonyl. Sulfur can take the place of the oxygen that leaves.', mols: { a: 'CC(=O)SC' } }
      ],
      mols: { e: 'N[C@@H](C)C(=O)SC', n: 'NCC(=O)[O-]' }, place: { n: { atom: 'n.N1', to: 'e.C3' } },
      prompt: 'Join these two amino acids. Draw the attack, the loss of sulfur, and the last proton transfer.',
      answer: { steps: [[{ from: 'n.N1:lp', to: 'e.C3' }, { from: 'e.C3-e.O1', to: 'e.O1' }], [{ from: 'e.O1:lp', to: 'e.C3-e.O1' }, { from: 'e.C3-e.S1', to: 'e.S1' }], [{ from: 'e.S1:lp', to: 'n.N1h1' }, { from: 'n.N1-n.N1h1', to: 'n.N1' }]] },
      misses: [
        { when: { step: 1, from: 'n.N1-e.C3' }, msg: 'If nitrogen leaves again, nothing has been joined. Another bond of that carbon has to break.' },
        { when: p => from(p, /n\.O\d:lp/), msg: 'That oxygen shares its charge with the one beside it, so it is a poor nucleophile. Another atom has a free pair.' },
        { when: p => to(p, /^e\.C4$/), msg: 'That carbon has no electron-poor bond to oxygen. The carbonyl carbon does.' },
        { when: { step: 2, from: 'n.O1:lp' }, msg: 'The proton can go there, but show it going to the group that has just left.' }
      ],
      hints: ['Look for the most electron-poor carbon, and for a nitrogen with a free pair near it.', 'Compare sulfur and nitrogen as leaving groups once the carbon has four single bonds.', 'At the end nitrogen has four bonds and a charge, so it gives a proton to the negative sulfur.'],
      reward: { text: 'The amine attacked, the carbonyl came back, and sulfur left. The two amino acids now share a peptide bond.' },
      slips: [{ payload: { arrows: [{ from: 'n.N1:lp', to: 'e.C4' }] } }, { payload: { arrows: [{ from: 'n.N1:lp', to: 'e.C3' }] } }, { step: 1, payload: { arrows: [{ from: 'e.O1:lp', to: 'e.C3-e.O1' }, { from: 'n.N1-e.C3', to: 'n.N1' }] } }]
    },
    {
      idea: 'flatbond', title: 'A Bond That Will Not Turn', kind: 'arrows', view: D,
      lead: [{ text: 'An amide has a second resonance form, with a double bond from carbon to nitrogen. So that bond hardly turns, and the atoms joined to it lie in one plane.', mols: { a: 'CC(=O)NC' } }],
      mols: { a: 'COC(=O)CNC(=O)CC' },
      prompt: 'One bond drawn single here hardly turns at all. Draw the arrows that lead to the resonance form explaining it.',
      answer: { steps: [[{ from: 'a.N1:lp', to: 'a.C4-a.N1' }, { from: 'a.C4-a.O3', to: 'a.O3' }]] },
      misses: [
        { when: p => from(p, /a\.O1:lp/), msg: 'The oxygen of an ester shares a pair in the same way, but oxygen holds its electrons more tightly than nitrogen, so that bond still turns.' },
        { when: p => p.arrows.length === 1 && from(p, /a\.N1:lp/), msg: 'That carbon would have five bonds. A pair it already shares has to move away.' },
        { when: { to: 'a.C3-a.N1' }, msg: 'The carbon on that side has four single bonds, so none of its pairs can move away to make room.' }
      ],
      hints: ['Look for two groups in which a lone pair stands beside a carbonyl.', 'Compare how tightly nitrogen and oxygen hold their electrons.', 'The atom that shares its pair most easily has the bond that turns least.'],
      reward: { text: 'Nitrogen shares its pair, and the carbonyl oxygen takes up the charge. The bond between them is partly double, so it stays flat.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }, { from: 'a.C2-a.O2', to: 'a.O2' }] } }, { payload: { arrows: [{ from: 'a.N1:lp', to: 'a.C4-a.N1' }] } }]
    },
    {
      idea: 'flatbond', title: 'Count the Joins', kind: 'pick', touch: ['bond'], view: D,
      mols: { a: 'N[C@@H](C)C(=O)N[C@@H](CC(N)=O)C(=O)N[C@@H](CO)C(=O)NCC(=O)O' },
      prompt: 'Mark every peptide bond in this chain.',
      answer: { sites: ['a.C3-a.N2', 'a.C7-a.N4', 'a.C10-a.N5'] },
      misses: [
        { when: has(['a.C6-a.N3']), msg: 'One of those amides is in a side chain. It does not join one amino acid to the next.' },
        { when: p => p.sites?.some(s => /-a\.O\d/.test(s)), msg: 'You marked a bond to oxygen. A peptide bond runs from the carbonyl carbon to nitrogen.' },
        { when: has(['a.C1-a.N1', 'a.C4-a.N2', 'a.C8-a.N4', 'a.C11-a.N5']), msg: 'You marked a nitrogen\'s bond to a carbon that has no oxygen. An amide joins nitrogen to a carbonyl carbon.' }
      ],
      hints: ['Look for each place where a nitrogen is joined to a carbonyl carbon.', 'Compare what lies on the two sides of each one: more of the chain, or only hydrogens.', 'Only an amide that has an amino acid on both sides joins two of them.'],
      reward: { text: 'Three peptide bonds join four amino acids. The fourth amide ends in $\\ce{NH2}$, so it is part of a side chain.' },
      slips: [{ payload: { sites: ['a.C3-a.N2', 'a.C6-a.N3', 'a.C7-a.N4', 'a.C10-a.N5'] } }, { payload: { sites: ['a.C1-a.N1'] } }, { payload: { sites: ['a.C3-a.N2'] } }]
    },
    {
      idea: 'folds', title: 'What Holds a Coil', kind: 'pick', touch: ['atom'], trim: true, cloud: false, hide: ['pairs'],
      lead: [
        { text: 'A chain can turn only at the carbons between its flat amides. When every one of them turns the same way, the chain winds into an **alpha helix**. Hydrogens on carbon are left out here.', mols: { a: coil(9, COIL) }, trim: true, cloud: false, hide: ['pairs'], turn: [0, 0.2] }
      ],
      mols: HELIX, linksAfter: RUNGS,
      prompt: 'Mark one hydrogen of this alpha helix and the oxygen it is hydrogen-bonded to.',
      answer: { sites: RUNGS[0], also: RUNGS.slice(1), exact: true },
      misses: [
        { when: p => p.sites.filter(s => /N\dh\d$/.test(s)).length === 2 || p.sites.filter(s => /\.O\d$/.test(s)).length === 2, msg: 'Two atoms of the same kind do not hold each other. A hydrogen bond joins a hydrogen on nitrogen to an oxygen.' },
        { when: p => p.sites.length === 2, msg: 'Those two are too far apart, or the N–H does not point at that oxygen. Turn the helix and look along the N–H bond.' }
      ],
      hints: ['Look for a hydrogen on nitrogen in the middle of the helix or near its far end.', 'Follow the line of its N–H bond onward and see which oxygen stands there.', 'The two ends of a hydrogen bond are about two angstroms apart, less than twice the length of a C–H bond.'],
      reward: { text: 'Each N–H points along the helix to the oxygen four amino acids back. Those hydrogen bonds hold the whole coil together.' },
      slips: [{ payload: { sites: ['a.N2h1', 'a.O2'] } }, { payload: { sites: ['a.O1', 'a.O2'] } }]
    },
    {
      idea: 'folds', title: 'Two Strands Side by Side', kind: 'pick', touch: ['atom'], trim: true, cloud: false, hide: ['pairs'],
      lead: [
        { text: 'A chain can also lie stretched out. Its N–H and C=O groups then point to one side and the other in turn. Strands held side by side by hydrogen bonds make a **beta sheet**.', mols: { a: coil(4, STRAND) }, trim: true, cloud: false, hide: ['pairs'] }
      ],
      ...SHEET, linksAfter: LINKS,
      prompt: 'Mark every hydrogen that holds these two strands of a beta sheet together.',
      answer: { sites: LINKS.map(l => l[0]), exact: true },
      misses: [
        { when: has(['a.N2h1', 'a.N4h1', 'b.N2h1', 'b.N4h1']), msg: 'One of those N–H groups points away from the other strand. It could only hold a third strand.' },
        { when: p => p.sites.some(s => /\.O\d$/.test(s)), msg: 'Oxygen takes part, but the question asks for the hydrogens.' }
      ],
      hints: ['Look at the gap between the two strands.', 'Compare the N–H groups that point into the gap with those that point out of it.', 'A hydrogen counts only if an oxygen of the other strand stands in line with its N–H bond.'],
      reward: { text: 'Four hydrogens hold the strands. The other N–H groups point outward, where the next strand of the sheet can join.' },
      slips: [{ payload: { sites: ['a.N1h1', 'a.N2h1', 'a.N3h1', 'b.N1h1'] } }, { payload: { sites: ['a.N1h1', 'b.O4'] } }, { payload: { sites: ['a.N1h1', 'a.N3h1'] } }]
    },
    {
      idea: 'folds', title: 'Two Bonds at Once', kind: 'pick', touch: ['molecule'], one: true, stack: 2, cloud: false, hide: ['pairs'],
      mols: { s: 'CO', g: 'CCC(N)=O', r: 'CCNC(=[NH2+])N', v: 'CC(C)C' },
      after: { mols: { c: 'CC(=O)[O-]', r: 'CCNC(=[NH2+])N' }, place: { r: { holds: [['r.N1h1', 'c.O1'], ['r.N2h2', 'c.O2']] } }, links: 'holds' },
      prompt: `These are ends of side chains. Which one can hold both oxygens of ${M('*C(=O)[O-]')} with two hydrogen bonds?`,
      answer: { sites: ['r.C1'] },
      misses: [
        { when: has(['g.C1']), msg: 'Its two N–H bonds point away from each other, and the oxygen beside them would push the acid\'s oxygen away.' },
        { when: has(['s.C1']), msg: 'That one has a single O–H, so it can give only one hydrogen bond.' },
        { when: has(['v.C1']), msg: 'That one has hydrogens only on carbon. Those do not form hydrogen bonds.' }
      ],
      hints: ['Look for hydrogens on nitrogen or oxygen in each side chain.', 'Compare the directions in which those hydrogens point.', 'The two oxygens stand side by side, so the two hydrogens must point the same way, side by side.'],
      reward: { text: 'Two of its N–H bonds point the same way, as far apart as the two oxygens. Such pairs hold folded chains together.' },
      slips: [{ payload: { sites: ['g.C1'] } }, { payload: { sites: ['s.C1'] } }]
    },
    {
      idea: 'ph', title: 'The Charge of a Chain', kind: 'number', view: D,
      mols: { a: 'N[C@@H](CCCCN)C(=O)N[C@@H](CC(N)=O)C(=O)N[C@@H](CCCCN)C(=O)O' },
      prompt: 'Drawn here without charges, the acid has $\\mathrm{p}K_a$ 3 and each amine 8 or more. What is the net charge at pH 7?',
      answer: { value: 2, tol: 0 },
      misses: [
        { when: { value: 3 }, msg: 'All three amines do hold an extra proton. The acid has a charge as well.' },
        { when: { value: 1 }, msg: 'Count the amines again. One is at the start of the chain and the others are in side chains.' },
        { when: p => p.value === 6 || p.value === 5, msg: 'The nitrogen of an amide shares its pair with the carbonyl, so it holds no extra proton.' },
        { when: { value: 0 }, msg: 'One amine and one acid cancel, but this chain has more amines than acids.' }
      ],
      hints: ['Look for every group that can gain or lose a proton, side chains included.', 'Compare each group\'s $\\mathrm{p}K_a$ with 7 to see whether it still holds its proton.', 'The nitrogens of amides carry no charge, so leave them out and add up the rest.'],
      reward: { text: 'Three amines hold an extra proton and the acid has lost its own, so three positive charges and one negative leave $+2$.' },
      slips: [{ payload: { value: 3 } }, { payload: { value: 6 } }, { payload: { value: 0 } }]
    },
    {
      idea: 'order', title: 'Two Pieces, One Chain', kind: 'pick', touch: ['atom'], one: true, view: D, stack: true,
      lead: [
        { text: 'A chain of amino acids has a free amine at one end and a free acid at the other. It is always read from the amine.', mols: { a: 'NCC(=O)N[C@@H](C)C(=O)O' }, view: D, mark: { 'a.N1': 'start', 'a.C5': 'end' } },
        { text: 'Its order is found by cutting it into pieces. Each cut puts $\\ce{OH}$ on one side and $\\ce{H}$ on the other. Pieces with an amino acid in common show how they were joined.' }
      ],
      mols: { a: 'N[C@@H](C(C)C)C(=O)N[C@@H](CC1=CC=CC=C1)C(=O)O', b: 'N[C@@H](CO)C(=O)N[C@@H](C(C)C)C(=O)O' },
      after: { mols: { a: 'N[C@@H](CO)C(=O)N[C@@H](C(C)C)C(=O)N[C@@H](CC1=CC=CC=C1)C(=O)O' }, view: D },
      prompt: 'Both pieces come from one chain of three amino acids. Mark the free amine that the whole chain has too.',
      answer: { sites: ['b.N1'] },
      misses: [
        { when: has(['a.N1']), msg: 'That amino acid is also in the other piece, and there its nitrogen is in an amide. So a cut set this amine free.' },
        { when: has(['a.N2', 'b.N2']), msg: 'That nitrogen is in an amide, so it is not free.' }
      ],
      hints: ['Look for the amino acid that both pieces contain.', 'Compare where that amino acid stands in each piece, first or last.', 'Lay the pieces over each other at the amino acid they share, then read from the amine end.'],
      reward: { text: 'The side chain with a fork is last in one piece and first in the other, so the pieces overlap there.' },
      slips: [{ payload: { sites: ['a.N1'] } }, { payload: { sites: ['b.N2'] } }]
    },
    {
      idea: 'order', title: 'Three Pieces in Order', kind: 'rank', touch: ['molecule'], view: D, stack: 'fit',
      mols: { a: 'N[C@@H](C)C(=O)N[C@@H](CC(=O)O)C(=O)O', b: 'N[C@@H](CC(=O)O)C(=O)N[C@@H](CCSC)C(=O)O', c: 'N[C@@H](CC1=CC=CC=C1)C(=O)N[C@@H](C)C(=O)O' },
      after: { mols: { a: 'N[C@@H](CC1=CC=CC=C1)C(=O)N[C@@H](C)C(=O)N[C@@H](CC(=O)O)C(=O)N[C@@H](CCSC)C(=O)O' }, view: D },
      prompt: 'These overlap in one chain of four amino acids. Tap the pieces in order, starting from the chain\'s free amine.',
      answer: { sites: ['c.N1', 'a.N1', 'b.N1'] },
      misses: [
        { when: p => p.sites.join() === 'b.N1,a.N1,c.N1', msg: 'The pieces do overlap that way, but you have read them from the acid. Start from the free amine.' },
        { when: { first: 'a.N1' }, msg: 'The first amino acid of that piece is the last one of another, so something comes before it.' },
        { when: { first: 'b.N1' }, msg: 'The first amino acid of that piece is the last one of another, so something comes before it.' },
        { when: { first: 'c.N1' }, msg: 'The start is right. The next piece begins with the amino acid that this one ends with.' }
      ],
      hints: ['Look at the first and the last side chain of every piece.', 'Find the piece whose first amino acid is in no other piece.', 'Each next piece begins with the amino acid that the one before it ends with.'],
      reward: { text: 'Each piece ended with the amino acid that began the next, so only one order fits all three.' },
      slips: [{ payload: { sites: ['b.N1', 'a.N1', 'c.N1'] } }, { payload: { sites: ['a.N1', 'b.N1', 'c.N1'] } }, { payload: { sites: ['c.N1', 'b.N1', 'a.N1'] } }]
    },
    {
      idea: 'order', title: 'Cut, but Still in One Piece', kind: 'pick', touch: ['atom'], view: D,
      lead: [{ text: 'Two side chains that end in $\\ce{SH}$ can lose their hydrogens and join, sulfur to sulfur. The bridge holds two parts of a chain together, even if the chain is cut between them.', mols: { a: 'CSSC' } }],
      mols: { a: 'N[C@@H](CSSC[C@H](NC(=O)[C@H](C)N)C(=O)O)C(=O)NCC(=O)N[C@@H](CCCCN)C(=O)O' },
      after: { mols: { a: 'N[C@H]1CSSC[C@@H](C(=O)O)NC(=O)[C@H](C)NC(=O)[C@H](CCCCN)NC(=O)CNC1=O' }, view: D },
      prompt: `An enzyme cut this chain once, on the acid side of the amino acid with ${M('*CCCCN')}. Mark the carbon and nitrogen it parted.`,
      answer: { sites: ['a.C17', 'a.N3'] },
      misses: [
        { when: has(['a.N6']), msg: 'That nitrogen is in a side chain. The cut was in an amide between two amino acids.' },
        { when: has(['a.N1']), msg: 'That nitrogen is the start of the piece that ends at the cut. The chain cannot have been joined to its own beginning.' },
        { when: has(['a.C8']), msg: 'That acid belongs to the last amino acid of the chain. The cut was beside the one with the long side chain.' },
        { when: has(['a.S1', 'a.S2']), msg: 'The bridge is not cut. It is what still holds the two parts together.' }
      ],
      hints: ['Look for the two free amines and the two free acids that are not in side chains.', 'Compare which free acid stands beside the long side chain with the amine at its end.', 'The cut gave that acid its $\\ce{OH}$, and the nitrogen it left behind starts the other piece.'],
      reward: { text: 'The acid beside the long side chain was joined to the amine that starts the other piece. The sulfur bridge kept them together.' },
      slips: [{ payload: { sites: ['a.C17', 'a.N1'] } }, { payload: { sites: ['a.C17', 'a.N6'] } }, { payload: { sites: ['a.C8', 'a.N3'] } }]
    }
  ]
};
