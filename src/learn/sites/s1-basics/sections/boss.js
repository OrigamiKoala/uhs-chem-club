/** The Bogwalker: one stage each from five earlier sections, worked on molecules met nowhere else in the site. */
const ch = id => p => p.sites.some(s => s.startsWith(`${id}h`));

export default {
  id: 'boss',
  stages: [
    {
      idea: 'pull', title: 'Two Carbonyls', kind: 'pick', touch: ['atom'], one: true, hide: ['map'],
      mols: { a: 'CC(=O)CC(=O)OCC' },
      prompt: 'Which of the six carbons is shortest of electrons?',
      answer: { sites: ['a.C4'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'That is a carbonyl carbon with one oxygen. Look for one that is bonded to more oxygen.' },
        { when: { site: 'a.C5' }, msg: 'That carbon shares one pair with oxygen. Others here share more.' },
        { when: { site: 'a.C3' }, msg: 'That carbon sits between two carbonyls and is not bonded to oxygen itself.' },
        { when: p => /\.O/.test(p.sites[0]), msg: 'Oxygen gathers electrons. The question asks about a carbon.' },
        { when: p => /\.C[16]/.test(p.sites[0]) || /h\d+$/.test(p.sites[0]), msg: 'That atom has no bond to oxygen, so little is pulled from it.' }
      ],
      hints: ['Look at every carbon that is bonded to oxygen.', 'Compare how many pairs each of them shares with oxygen.', 'The more shared pairs are pulled away, the shorter a carbon is of electrons.'],
      reward: { text: 'This carbon shares three pairs with oxygen. The other carbonyl carbon shares two.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C5'] } }]
    },
    {
      idea: 'unsat', title: 'From the Formula Alone', kind: 'number', unit: 'rings and double bonds', cloud: false,
      prompt: 'How many rings and double bonds, counted together, does a molecule with the formula $\\ce{C5H9NO}$ have?',
      answer: { value: 2 }, after: { mols: { a: 'O=C1CCCCN1' } },
      misses: [
        { when: { value: 4 }, msg: 'That is the number of hydrogens missing. Each ring or double bond accounts for two.' },
        { when: { value: 1.5 }, msg: 'That leaves out the nitrogen, which makes room for one more hydrogen.' },
        { when: { value: 1 }, msg: 'With one, there would be room for eleven hydrogens. The formula has nine.' }
      ],
      hints: ['Work out the most hydrogen that five carbons can hold.', 'Then see what nitrogen and oxygen each change about that number.', 'Every two hydrogens missing stand for one ring or one double bond.'],
      reward: {
        text: 'Four hydrogens are missing. This molecule fits, with one ring and one double bond.',
        math: { find: 'the rings and double bonds in $\\ce{C5H9NO}$', steps: [{ tex: '2 \\times 5 + 2 = 12', say: 'Five carbons in a chain hold twelve hydrogens at the most.' }, { tex: '12 + 1 = 13', say: 'Nitrogen makes room for one more, and oxygen changes nothing.' }, { tex: '\\frac{13 - 9}{2} = \\hl{2}', say: 'Four are missing, two for each ring or double bond.' }] }
      },
      slips: [{ payload: { value: 4 } }, { payload: { value: 1 } }]
    },
    {
      idea: 'protonmove', title: 'Acid and Base in One', kind: 'arrows',
      mols: { a: 'NCCC(=O)O' },
      prompt: 'One end of this molecule takes a proton from the other. Draw the arrows.',
      answer: { steps: [[{ from: 'a.N1:lp', to: 'a.O2h1' }, { from: 'a.O2-a.O2h1', to: 'a.O2' }]] },
      misses: [{ when: p => p.arrows.some(a => /^a\.O\d:lp$/.test(a.from) && /^a\.N1h/.test(a.to)), msg: 'That takes a proton from nitrogen. Decide which end is the acid and which is the base.' }],
      hints: ['Look for the group that gives up a proton readily and the atom that can take one.', 'Compare the hydrogen on oxygen with those on nitrogen.', 'Draw one arrow from the lone pair of the base, and one away from the bond that breaks.'],
      reward: { text: 'Nitrogen is the base and the carboxylic acid gives the proton. The molecule now has a positive and a negative end, and no charge overall.' },
      slips: [{ payload: { arrows: [{ from: 'a.N1:lp', to: 'a.O2h1' }] } }, { payload: { arrows: [{ from: 'a.O2:lp', to: 'a.N1h1' }, { from: 'a.N1-a.N1h1', to: 'a.N1' }] } }]
    },
    {
      idea: 'arrows', title: 'Along the Chain', kind: 'arrows', view: 'drawing',
      mols: { a: '[CH2-]C=CC(C)=O' },
      prompt: 'First move the charge to the carbon beside the carbonyl. Then move it on to the oxygen. Draw the arrows for each step.',
      answer: { steps: [[{ from: 'a.C1:lp', to: 'a.C1-a.C2' }, { from: 'a.C2-a.C3', to: 'a.C3' }], [{ from: 'a.C3:lp', to: 'a.C3-a.C4' }, { from: 'a.C4-a.O1', to: 'a.O1' }]] },
      hints: ['Start each step at the pair that carries the charge.', 'After each arrow, compare the bonds at every carbon with four.', 'A pair makes a new bond, and the displaced electron pair settles on the next atom but one.'],
      reward: { text: 'The charge moved two atoms along in each step. In the real ion, all three places share it at once.' },
      slips: [{ payload: { arrows: [{ from: 'a.C1:lp', to: 'a.C1-a.C2' }] } }, { step: 1, payload: { arrows: [{ from: 'a.C3:lp', to: 'a.C3-a.C4' }] } }]
    },
    {
      idea: 'steady', title: 'Five Kinds of Hydrogen', kind: 'pick', touch: ['atom'], one: true,
      mols: { a: 'CC(=O)CC(=O)CCO' },
      prompt: 'A base takes one proton from this molecule. Which hydrogen leaves most readily?',
      answer: { sites: ['a.C3h1'] },
      misses: [
        { when: { site: 'a.O3h1' }, msg: 'That would leave the charge on one oxygen, with only single bonds beside it. Look for a place from which the charge could spread.' },
        { when: ch('a.C1'), msg: 'From there the charge could spread to one oxygen. See whether another place reaches more.' },
        { when: ch('a.C5'), msg: 'From there the charge could spread to one oxygen. See whether another place reaches more.' },
        { when: ch('a.C6'), msg: 'That would leave the charge on a carbon with no pi bond beside it, so it could not spread.' },
        { when: p => !/h\d+$/.test(p.sites[0]), msg: 'That is not a hydrogen. Tap the hydrogen that leaves.' }
      ],
      hints: ['Look at which atom would be left with the charge for each kind of hydrogen.', 'Compare how many other atoms the charge could reach by resonance.', 'A carbon can hold a charge well if there is a pi bond on both sides of it.'],
      reward: { text: 'The charge left on this carbon spreads to both oxygens. That lowers its energy more than sitting on a single oxygen would.' },
      slips: [{ payload: { sites: ['a.O3h1'] } }, { payload: { sites: ['a.C1h1'] } }, { payload: { sites: ['a.C5h1'] } }]
    }
  ]
};
