/**
 * Section 5, One Electron at a Time: the only section whose arrows are half arrows (`half`). C-H bond energies, kJ/mol (Blanksby and Ellison, Acc. Chem.
 * Res. 2003, 36, 255): methane 439, first carbon of ethane 423, middle of propane 413, tertiary in isobutane 404, beside benzene 376, beside a
 * double bond 369. The O-O bond of the peroxide in stage 1 is near 160. Bromine takes hydrogens at relative rates of about 1 : 80 : 1600 for
 * primary, secondary and tertiary (Clayden, 2nd ed., ch. 37). Hydrogen bromide is the only hydrogen halide that adds this way (ch. 37).
 */
const D = 'drawing'; const h = (from, to) => ({ from, to, half: true });
const has = ids => p => p.sites.some(s => ids.includes(s));
const one = (p, re) => p.arrows.some(a => re.test(a.to));

export default {
  id: 'radicals',
  stages: [
    {
      idea: 'single', title: 'A Bond Splits Evenly', kind: 'arrows', half: true,
      lead: [
        { text: 'So far both electrons of a bond have always gone to one side. Light or heat can also split a weak bond evenly, so that each atom keeps one electron. That is **homolysis**.', mols: { a: 'ClCl' }, play: [[h('a.Cl1-a.Cl2', 'a.Cl1'), h('a.Cl1-a.Cl2', 'a.Cl2')]] },
        { text: 'An atom or molecule with a single electron is a **radical**. It is drawn with one dot. An arrow with half a head moves one electron, so a bond that splits evenly needs two of them.', mols: { a: 'Cl[CH2.]' } }
      ],
      mols: { a: 'CC(C)(C)OOC(C)(C)C' },
      prompt: 'Gentle heat splits the weakest bond in this molecule evenly. Draw the two half arrows.',
      answer: { steps: [[h('a.O1-a.O2', 'a.O1'), h('a.O1-a.O2', 'a.O2')]] },
      misses: [
        { when: p => p.arrows.length === 1, msg: 'That moves one of the two electrons. The other one needs an arrow of its own, to the other atom.' },
        { when: p => p.arrows.every(a => /C\d+-a\.O|O\d+-a\.C/.test(a.from)), msg: 'That splits a bond between carbon and oxygen, which is more than twice as strong as the weakest one here.' },
        { when: p => p.arrows.every(a => /C\d+-a\.C/.test(a.from)), msg: 'That splits a bond between two carbons. A bond between two atoms with lone pairs side by side is far weaker.' }
      ],
      hints: ['Look for two neighboring atoms that both carry lone pairs.', 'Compare the bonds in this molecule: which kind appears only once?', 'Both arrows start at that bond, and each goes to a different end of it.'],
      reward: { text: 'The bond between the two oxygens split, and each oxygen kept one electron. Molecules with such a bond, called peroxides, are used to start radical reactions.' },
      slips: [{ payload: { arrows: [h('a.O1-a.O2', 'a.O1')] } }, { payload: { arrows: [h('a.C2-a.O1', 'a.C2'), h('a.C2-a.O1', 'a.O1')] } }]
    },
    {
      idea: 'single', title: 'One Radical Makes the Next', kind: 'arrows', half: true,
      lead: [{ text: 'A new bond needs one electron from each side. So a radical that meets a whole molecule takes one electron out of a bond, and the other electron of that bond is left alone. One radical goes in, and one comes out.', mols: { x: '[Cl.]', a: 'C' }, place: { x: { atom: 'x.Cl1', to: 'a.C1h1' } }, play: [[h('x.Cl1:e', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1')]] }],
      mols: { a: 'C1CCCC1', x: '[Br.]', b: 'BrBr' }, place: { x: { atom: 'x.Br1', to: 'a.C1h1' }, b: { aside: true } },
      prompt: 'Draw two steps: the bromine atom takes a hydrogen, and then the carbon radical takes a bromine from $\\ce{Br2}$.',
      answer: { steps: [[h('x.Br1:e', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1')], [h('a.C1:e', 'b.Br1'), h('b.Br1-b.Br2', 'b.Br1'), h('b.Br1-b.Br2', 'b.Br2')]] },
      misses: [
        { when: p => p.arrows.length === 1 && /:e$/.test(p.arrows[0].from), msg: 'The atom it reaches already has a full bond. Split that bond as well, with one electron going each way.' },
        { when: p => p.arrows.length === 2, msg: 'Three electrons move in this step: the single one, and the two of the bond that breaks.' },
        { when: { step: 1, to: 'x.Br1' }, msg: 'That takes the hydrogen back, or takes the bromine that has just been used. The second step uses the molecule standing to one side.' }
      ],
      hints: ['Find the single dot, and the bond right beside the atom it goes to.', 'In each step one bond forms and one breaks, so count three electrons.', 'The electron left over at the end of the first step starts the second.'],
      reward: { text: 'The second step gave back a bromine atom, which can go on to the next molecule. One flash of light can change thousands of molecules this way.' },
      slips: [{ payload: { arrows: [h('x.Br1:e', 'a.C1h1')] } }, { payload: { arrows: [h('x.Br1:e', 'a.C1h1'), h('a.C1-a.C1h1', 'a.C1')] } }, { step: 1, payload: { arrows: [h('a.C1:e', 'b.Br1')] } }]
    },
    {
      idea: 'steady', title: 'Which Radical Is Lowest?', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'A carbon radical is short of one electron, as a carbocation is short of two. So the same neighbors help it. Bonds on the carbons beside it share a little of their electrons and lower its energy.', mols: { a: 'CC[CH2.]' } }],
      mols: { c: 'CC[CH.]C', a: 'CC[CH2.]', d: 'CC[C.](C)C', b: '[CH3.]' },
      prompt: 'Rank these radicals from highest energy to lowest, for their size.',
      answer: { sites: ['b.C1', 'a.C1', 'c.C1', 'd.C1'] },
      misses: [
        { when: { first: 'd.C1' }, msg: 'You started with the radical that has the most carbon groups beside its electron. Those groups lower the energy, so it comes last.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has one carbon beside its electron. One of the others has none at all.' },
        { when: p => p.sites.length === 4, msg: 'Count the carbons joined to the carbon with the dot, and order the molecules by that number.' }
      ],
      hints: ['Look only at the carbon that carries the dot.', 'Compare how many carbons are joined to it in each molecule.', 'The order is the same as for carbocations.'],
      reward: { text: 'None, one, two and three carbons beside the single electron. The lower a radical\'s energy, the more easily the hydrogen that left it behind is taken.' },
      slips: [{ payload: { sites: ['d.C1', 'c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.C1', 'd.C1'] } }]
    },
    {
      idea: 'steady', title: 'The Hydrogen That Bromine Takes', kind: 'pick', touch: ['atom'], one: true, view: D,
      lead: [
        { text: 'A carbon next to a double bond, or next to a flat ring with three of them, is better still. Its single electron moves through the pi bonds, so two or more carbons share it.', mols: { a: 'C[CH.]C=C' }, view: D, play: [[h('a.C2:e', 'a.C2-a.C3'), h('a.C3-a.C4', 'a.C2-a.C3'), h('a.C3-a.C4', 'a.C4')]] },
        { text: 'A bromine atom is choosy. It nearly always takes the hydrogen that leaves the radical of lowest energy. A chlorine atom is far less so, and gives mixtures.', mols: { x: '[Br.]' } }
      ],
      mols: { a: 'CC(C)CCC1=CC=CC=C1' }, after: { mols: { a: 'CC(C)CC(Br)C1=CC=CC=C1' }, view: D },
      prompt: 'Bromine and light put one bromine on this molecule. Which carbon holds it at the end?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: has(['a.C2']), msg: 'That carbon would give a radical with three carbon groups beside it. That is good, but another carbon here can share its electron through pi bonds.' },
        { when: has(['a.C4']), msg: 'That carbon is two places from the ring, so its single electron could not reach the pi bonds.' },
        { when: has(['a.C1', 'a.C3']), msg: 'That is an end carbon. Its radical would have only one carbon beside it.' },
        { when: p => /C(6|7|8|9|10|11)$/.test(p.sites[0]), msg: 'The hydrogens on the ring are held more tightly than any others here. The electron left behind would lie in the plane of the ring, apart from its pi bonds.' }
      ],
      hints: ['Look for carbons that stand right next to a pi bond.', 'Compare the radicals that would form at each carbon of the chain.', 'Sharing through a ring lowers the energy more than a third carbon group does.'],
      reward: { text: 'The radical beside the ring shares its electron with three ring carbons. So that hydrogen is the easiest to take, and bromine ends up there.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.C7'] } }]
    },
    {
      idea: 'single', title: 'Bromine Gets There First', kind: 'arrows', half: true,
      lead: [{ text: 'With a trace of peroxide, hydrogen bromide adds to an alkene by radicals. A bromine atom forms first, so bromine reaches the double bond before any hydrogen does. It joins the end that leaves the radical of lower energy.', mols: { x: '[Br.]', h: 'Br' }, place: { h: { aside: true } } }],
      mols: { a: 'C=C(C)CC', x: '[Br.]', h: 'Br' }, place: { x: { atom: 'x.Br1', to: 'a.C1' }, h: { aside: true } },
      prompt: 'Draw both steps: the bromine atom adds to the alkene, and the new radical takes a hydrogen from $\\ce{HBr}$.',
      answer: { steps: [[h('x.Br1:e', 'a.C1'), h('a.C1-a.C2', 'a.C1'), h('a.C1-a.C2', 'a.C2')], [h('a.C2:e', 'h.Br1h1'), h('h.Br1-h.Br1h1', 'h.Br1h1'), h('h.Br1-h.Br1h1', 'h.Br1')]] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'x.Br1:e' && a.to === 'a.C2'), msg: 'That leaves the single electron on the end carbon, with one carbon beside it. Joined to the other end, bromine leaves a better radical.' },
        { when: p => p.arrows.some(a => a.from === 'x.Br1:e' && /h\d$/.test(a.to)), msg: 'That takes a hydrogen away. Adding to the pi bond is faster here, and it is what the question asks for.' },
        { when: p => p.arrows.length < 3, msg: 'Three electrons move in each step: the single one, and the two of the bond that gives way.' },
        { when: { step: 1, to: 'h.Br1' }, msg: 'If the radical took that bromine, a hydrogen atom would be left alone, and that costs far too much. It takes the hydrogen.' }
      ],
      hints: ['Compare the radicals left behind if bromine joins one end of the double bond or the other.', 'The pi bond splits evenly: one electron meets bromine, and the other stays behind.', 'In the second step the carbon radical meets the hydrogen, and bromine keeps one electron.'],
      reward: { text: 'Bromine is on the end carbon and hydrogen on the branched one, the reverse of what $\\ce{HBr}$ does alone. The bromine atom given back starts again.' },
      slips: [{ payload: { arrows: [h('x.Br1:e', 'a.C2'), h('a.C1-a.C2', 'a.C2'), h('a.C1-a.C2', 'a.C1')] } }, { payload: { arrows: [h('x.Br1:e', 'a.C1')] } }]
    },
    {
      idea: 'proton', title: 'Two Flasks, Two Ends', kind: 'rank', touch: ['atom'], view: D,
      mols: { a: 'CC(C)CC=C' },
      prompt: 'Two flasks hold this alkene and $\\ce{HBr}$. Only the second has peroxide. Tap where bromine ends up in the first, then in the second.',
      answer: { sites: ['a.C5', 'a.C6'] },
      misses: [
        { when: p => p.sites[0] === 'a.C6' && p.sites[1] === 'a.C5', msg: 'Those are the right two carbons the other way round. Without peroxide the proton arrives first, and with it bromine does.' },
        { when: has(['a.C2', 'a.C4', 'a.C1', 'a.C3']), msg: 'One carbon you tapped is not part of the double bond. In both flasks $\\ce{HBr}$ adds to the double bond.' },
        { when: p => p.sites.length < 2, msg: 'Tap two carbons, one for each flask.' }
      ],
      hints: ['Ask for each flask which atom reaches the double bond first.', 'Compare the carbocation in the first flask with the radical in the second.', 'In both, the charge or the single electron ends up on the carbon with more neighbors.'],
      reward: { text: 'The two reactions follow one rule: whatever adds first joins the end carbon. In the first flask that is a proton, and in the second it is bromine.' },
      slips: [{ payload: { sites: ['a.C6', 'a.C5'] } }, { payload: { sites: ['a.C2', 'a.C6'] } }]
    },
    {
      idea: 'steady', title: 'What Becomes of One Form', kind: 'choice', view: D, stack: true,
      mols: { a: 'CC[C@H](C)C1=CC=CC=C1' },
      prompt: 'One pure enantiomer reacts with bromine and light until each molecule holds one bromine. What is in the flask?',
      options: [
        { id: 'one', mols: { a: 'CC[C@@](C)(Br)C1=CC=CC=C1' } },
        { id: 'both', mols: { a: 'CC[C@@](C)(Br)C1=CC=CC=C1', b: 'CC[C@](C)(Br)C1=CC=CC=C1' } },
        { id: 'next', mols: { a: 'CC(Br)[C@H](C)C1=CC=CC=C1' } },
        { id: 'end', mols: { a: 'CC[C@H](CBr)C1=CC=CC=C1' } }
      ],
      answer: { choice: 'both' },
      misses: [
        { when: { choice: 'one' }, msg: 'Bromine is on the right carbon. Now look at the radical in the middle of the reaction, and at how many sides it can be reached from.' },
        { when: { choice: 'next' }, msg: 'A radical on that carbon could not share its electron with the ring. Another hydrogen is taken far more easily.' },
        { when: { choice: 'end' }, msg: 'A radical on that carbon could not share its electron with the ring. Another hydrogen is taken far more easily.' }
      ],
      hints: ['First decide which hydrogen the bromine atom takes.', 'Compare the shape of that carbon before and after it loses the hydrogen.', 'A flat carbon can take a bromine on either face.'],
      reward: { text: 'The hydrogen came from the stereocenter itself. The radical is flat, so bromine joined either face, and the single enantiomer became an equal mix of two.' },
      slips: [{ payload: { choice: 'one' } }, { payload: { choice: 'next' } }, { payload: { choice: 'end' } }]
    }
  ]
};
