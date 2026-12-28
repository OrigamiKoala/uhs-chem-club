/**
 * Section 5, Closing a Ring. How fast a bromo acid ion closes, by ring size: five far faster than six, four slower than six, eight slowest of these
 * (Illuminati and Mandolini, Acc. Chem. Res. 1981, 14, 95). An amino acid that would close to a ring of four does not close on heating.
 */
const M = s => `$\\smiles{${s}}$`; const has = (p, f, t) => p.arrows.some(a => (!f || f.test(a.from)) && (!t || t.test(a.to)));

export default {
  id: 'closing',
  stages: [
    {
      idea: 'closing', title: 'Which Closes Fastest?', kind: 'pick', touch: ['molecule'], one: true, stack: true,
      lead: [
        { text: 'A chain with a nucleophile at one end and an electrophile at the other can react with itself and close into a ring. To find the size, count the atoms from one end to the other.', mols: { m: 'NCCCCCBr' } },
        { text: 'Rings of five and six close fastest. A shorter chain has to make a strained ring. The ends of a longer chain seldom meet.', mols: { m: 'C1CCNCC1' }, cloud: false }
      ],
      mols: { a: 'BrCCC(=O)[O-]', b: 'BrCCCC(=O)[O-]', c: 'BrCCCCCCC(=O)[O-]' },
      prompt: 'In each ion a negative oxygen can displace the bromine. Which ion closes into a ring fastest?',
      answer: { sites: ['b.Br1'] },
      misses: [
        { when: { site: 'a.Br1' }, msg: 'Count that ring from the oxygen to the carbon that holds bromine. Its corners would be near $90^\\circ$.' },
        { when: { site: 'c.Br1' }, msg: 'That would be a ring of eight. The ends of so long a chain are seldom close together.' }
      ],
      hints: ['Count the atoms of each ring, and include the oxygen that attacks.', 'Compare the ring sizes with the ones that have little strain.', 'The best chain is long enough to avoid strain and short enough for its ends to meet.'],
      reward: { text: 'Oxygen, the carbonyl carbon and three more carbons make a ring of five. It has little strain, and the ends meet often.' },
      slips: [{ payload: { sites: ['a.Br1'] } }, { payload: { sites: ['c.Br1'] } }]
    },
    {
      idea: 'closing', title: 'Two OH Groups Compete', kind: 'arrows',
      mols: { m: 'OCCC(O)CCC(O)=[OH+]' },
      prompt: 'One $\\ce{OH}$ of this chain attacks the carbonyl carbon and closes a ring. Draw the arrows for the faster one.',
      answer: { steps: [[{ from: 'm.O2:lp', to: 'm.C6' }, { from: 'm.C6-m.O4', to: 'm.O4' }]] },
      misses: [
        { when: p => has(p, /m\.O1:lp/), msg: 'That oxygen is at the far end of the chain. Count the atoms of the ring it would make.' },
        { when: p => has(p, /m\.O3:lp/), msg: 'That oxygen is on the carbonyl carbon already, so it cannot close a ring.' }
      ],
      hints: ['Look for the two $\\ce{OH}$ groups on the chain, away from the carbonyl.', 'Compare the number of atoms in the ring that each would make.', 'The faster one makes the smaller of two rings, and that ring has little strain.'],
      reward: { text: 'The nearer oxygen closed a ring of five. The one at the end of the chain would have made a ring of seven.' },
      slips: [{ payload: { arrows: [{ from: 'm.O1:lp', to: 'm.C6' }, { from: 'm.C6-m.O4', to: 'm.O4' }] } }, { payload: { arrows: [{ from: 'm.O2:lp', to: 'm.C6' }] } }]
    },
    {
      idea: 'closing', title: 'Two Ways to Close', kind: 'arrows',
      mols: { m: 'NCC(CBr)CCBr' },
      prompt: 'Nitrogen displaces one of the two bromines and closes a ring. Draw the arrows for the faster way.',
      answer: { steps: [[{ from: 'm.N1:lp', to: 'm.C5' }, { from: 'm.C5-m.Br2', to: 'm.Br2' }]] },
      misses: [
        { when: p => has(p, null, /^m\.C3$/), msg: 'That closes a ring of four, with corners near $90^\\circ$.' },
        { when: p => has(p, null, /^m\.C[124]$/), msg: 'No leaving group is on that carbon.' }
      ],
      hints: ['Look at both carbons that hold bromine.', 'Compare the size of the ring that nitrogen would make at each.', 'One ring has strain and the other has almost none.'],
      reward: { text: 'Nitrogen closed a ring of five. The other bromine was as good a leaving group, but it would have led to a strained ring of four.' },
      slips: [{ payload: { arrows: [{ from: 'm.N1:lp', to: 'm.C3' }, { from: 'm.C3-m.Br1', to: 'm.Br1' }] } }, { payload: { arrows: [{ from: 'm.N1:lp', to: 'm.C5' }] } }]
    },
    {
      idea: 'strain', title: 'The One That Stays Open', kind: 'pick', touch: ['molecule'], one: true, stack: true,
      mols: { a: 'NCCCCC(=O)O', b: 'NCCC(=O)O', c: 'NCCCC(=O)O' },
      prompt: 'Heated, two of these molecules lose water and close into cyclic amides. Which one does not?',
      answer: { sites: ['b.N1'] },
      misses: [
        { when: { site: 'a.N1' }, msg: 'That one would close into a ring of six, which folds until it has no strain.' },
        { when: { site: 'c.N1' }, msg: 'That one would close into a ring of five, with almost no strain.' }
      ],
      hints: ['Count the atoms from nitrogen to the carbonyl carbon in each chain.', 'Compare the strain in the three rings that would form.', 'A ring that would hold its bonds near $90^\\circ$ does not form when two better ones can.'],
      reward: { text: 'It would have to make a ring of four. The other two close into rings of five and six, which have little strain or none.' },
      slips: [{ payload: { sites: ['a.N1'] } }, { payload: { sites: ['c.N1'] } }]
    },
    {
      idea: 'ends', title: 'An Enolate Closes a Ring', kind: 'arrows',
      lead: [
        { text: 'An enolate and a carbonyl in one molecule can join in an aldol reaction and close a ring. The carbon of the enolate attacks the carbonyl carbon.', mols: { m: 'C=C([O-])CCCC=O' } },
        { text: 'To see which two carbons join, count along the chain from one to the other. A count of five or six is a ring that closes readily.', mols: { m: 'C=C([O-])CCCC=O' }, view: 'drawing', mark: { 'm.C1': '1', 'm.C2': '2', 'm.C3': '3', 'm.C4': '4', 'm.C5': '5', 'm.C6': '6' } }
      ],
      mols: { m: 'C=C([O-])CCC(C)=O' },
      prompt: 'Draw the arrows that close this enolate into a ring of carbons.',
      answer: { steps: [[{ from: 'm.O1:lp', to: 'm.C2-m.O1' }, { from: 'm.C1-m.C2', to: 'm.C5', via: 'm.C1' }, { from: 'm.C5-m.O2', to: 'm.O2' }]] },
      misses: [
        { when: p => has(p, /m\.O1:lp/, /^m\.C5$/), msg: 'That joins oxygen to the carbonyl carbon. In an aldol reaction the new bond is between two carbons.' },
        { when: p => has(p, null, /^m\.C[346]$/), msg: 'That carbon has four single bonds and no leaving group. Look for a carbon that is electron-poor.' }
      ],
      hints: ['Start at the charge, with a lone pair on that oxygen.', 'Compare the two ends of the carbon-carbon double bond, and see which one is free to make a bond.', 'Each new bond shifts an electron pair along, until a pair settles on the oxygen at the other end.'],
      reward: { text: 'The end carbon of the enolate attacked the carbonyl five atoms along the chain. The charge ended on the oxygen of the new ring.' },
      slips: [{ payload: { arrows: [{ from: 'm.O1:lp', to: 'm.C5' }, { from: 'm.C5-m.O2', to: 'm.O2' }] } }, { payload: { arrows: [{ from: 'm.C1-m.C2', to: 'm.C5' }, { from: 'm.C5-m.O2', to: 'm.O2' }] } }]
    },
    {
      idea: 'ends', title: 'Find the Two Ends', kind: 'pick', touch: ['atom'], view: 'drawing',
      mols: { a: 'CC(=O)CCCC=O' },
      prompt: 'A base closes this molecule into one ring by an aldol reaction. Mark the two carbons that join.',
      answer: { sites: ['a.C1', 'a.C6'] },
      misses: [
        { when: p => p.sites.includes('a.C2') && p.sites.includes('a.C6'), msg: 'Both of those are carbonyl carbons, so both are electron-poor. One end has to be the carbon of an enolate.' },
        { when: p => p.sites.includes('a.C3') || p.sites.includes('a.C5'), msg: 'An enolate can form there, but count the ring it would close. It has only four atoms.' },
        { when: p => p.sites.includes('a.C4'), msg: 'One of those is not beside a carbonyl, so a base does not take its proton.' }
      ],
      hints: ['Look for the carbons beside a carbonyl, where an enolate can form.', 'Compare the size of the ring that each of them could close at the other carbonyl.', 'One end is electron-rich, the other is a carbonyl carbon, and the ring has little strain.'],
      reward: { text: `The end carbon becomes the nucleophile and attacks the far carbonyl. They close a ring of six: ${M('O=C1CCCC(O)C1')}.` },
      slips: [{ payload: { sites: ['a.C2', 'a.C6'] } }, { payload: { sites: ['a.C3', 'a.C6'] } }, { payload: { sites: ['a.C5', 'a.C2'] } }]
    },
    {
      idea: 'ends', title: 'Open Chain to Ring', kind: 'rank', touch: ['molecule'], stack: 2, view: 'drawing',
      mols: { a: 'CC(=O)C1CCCC1O', b: 'CC(=O)CCCCC=O', c: 'CC(=O)CCCCC(=O)O', d: 'CC(O)CCCCCO' },
      prompt: `Three of these molecules lie on the way to ${M('CC(=O)C1=CCCC1')}, which forms last by losing water. Tap them in order.`,
      answer: { sites: ['d.C1', 'b.C1', 'a.C1'] },
      misses: [
        { when: p => p.sites.includes('c.C1'), msg: 'One of those was oxidized too far. A carboxylic acid gives its proton to the base, so no aldol reaction follows there.' },
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has two carbonyls. Something here can be oxidized to give it.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped already has its ring closed.' },
        { when: () => true, msg: 'The first one is right. A ring closes only once there is a carbonyl to attack.' }
      ],
      hints: ['Look at the target and find the two carbons that joined to close its ring.', 'Compare how far the end carbon of each chain has been oxidized.', 'An alcohol comes before the aldehyde it is oxidized to, and the aldol reaction comes before the loss of water.'],
      reward: { text: 'Oxidation made two carbonyls. An enolate beside one of them attacked the other and closed a ring of five, which then lost water.' },
      slips: [{ payload: { sites: ['d.C1', 'c.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'd.C1', 'a.C1'] } }, { payload: { sites: ['d.C1', 'a.C1', 'b.C1'] } }]
    }
  ]
};
