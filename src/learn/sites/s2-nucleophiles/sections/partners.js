/**
 * Section 1, Nucleophiles and Electrophiles. How fast a nucleophile attacks iodomethane in methanol, on the n scale (each step a factor of
 * 10): methanol 0.0, fluoride 2.7, acetate 4.3, chloride 4.4, ammonia 5.5, bromide 5.8, methoxide 6.3, iodide 7.4 (Pearson, Sobel and
 * Songstad, J. Am. Chem. Soc. 1968, 90, 319). Thiocyanate attacks open carbons through sulfur. Methoxide-type bases give mostly substitution
 * with a primary bromide and only elimination with a tertiary one (Clayden, Organic Chemistry, ch. 15 and 17).
 */
const hyd = s => /h\d+$/.test(s);

export default {
  id: 'partners',
  stages: [
    {
      idea: 'giveandtake', title: 'Who Gives, Who Takes', kind: 'rank', touch: ['atom'],
      lead: [
        { text: 'A **nucleophile** is a particle that gives a pair of electrons to make a new bond. Here the pair is a lone pair on oxygen.', mols: { m: '[OH-]' } },
        { text: 'An **electrophile** is a particle with an atom that can take the pair. Bromine pulls harder than carbon, so this carbon is short of electrons.', mols: { m: 'CBr' } }
      ],
      mols: { n: 'C[S-]', e: 'CCCl' },
      prompt: 'Tap the atom that gives a pair, then the atom that takes it.',
      answer: { sites: ['n.S1', 'e.C2'] },
      misses: [
        { when: { first: 'e.Cl1' }, msg: 'Chlorine has lone pairs, but it is neutral here and holds them tightly. Look for an atom with a negative charge.' },
        { when: { first: 'e.C2' }, msg: 'You tapped that carbon first, as the atom that gives. It has no lone pair to give.' },
        { when: { first: 'n.S1' }, msg: 'The first one is right. The atom that takes the pair must be short of electrons, so see which atom has a neighbor that pulls.' }
      ],
      hints: ['Look for a negative charge and for the bluest carbon.', 'Compare which atoms have lone pairs, and which carbon is joined to an atom that pulls hard.', 'The atom that gives is rich in electrons, and the atom that takes is short of them.'],
      reward: { text: 'Sulfur has a negative charge and pairs to give. The carbon beside chlorine is short of electrons, so it can take one.' },
      slips: [{ payload: { sites: ['e.C2', 'n.S1'] } }, { payload: { sites: ['n.S1', 'e.C1'] } }, { payload: { sites: ['e.Cl1', 'e.C2'] } }]
    },
    {
      idea: 'giveandtake', title: 'No Charge Needed', kind: 'arrows',
      mols: { n: 'CN(C)C', e: 'FB(F)F' }, place: { n: { atom: 'n.N1', to: 'e.B1' } },
      prompt: 'These two particles join. Draw the arrow that makes the new bond.',
      answer: { steps: [[{ from: 'n.N1:lp', to: 'e.B1' }]] },
      misses: [
        { when: p => p.arrows.some(a => /^e\.F/.test(a.from)), msg: 'Fluorine is already joined to boron and holds its lone pairs tightly. Look for a pair on the other molecule.' },
        { when: p => p.arrows.some(a => /^e\.F/.test(a.to)), msg: 'Fluorine already has eight outer electrons. Count the electrons around each atom of that molecule.' }
      ],
      hints: ['Look for an atom with fewer than eight outer electrons.', 'Compare the bonds and lone pairs on boron with those on nitrogen.', 'An arrow starts at the pair that is given and ends at the atom with room for it.'],
      reward: { text: 'Boron had only six outer electrons, so it could take a pair without losing one. A nucleophile does not have to be charged.' },
      slips: [{ payload: { arrows: [{ from: 'e.F1:lp', to: 'n.N1' }] } }, { payload: { arrows: [{ from: 'n.N1:lp', to: 'e.F1' }] } }]
    },
    {
      idea: 'giveandtake', title: 'A Pair From a Bond', kind: 'arrows',
      lead: [{ text: 'A molecule with a double bond between two carbons is an **alkene**. The pair of its pi bond lies to the sides of the two carbons, where another particle can reach it.', mols: { m: 'C=C' }, lobes: true }],
      mols: { a: 'CC=CC', h: 'Cl[H]' }, place: { h: { atom: 'h.H1', to: 'a.C2-a.C3' } },
      prompt: 'The alkene is the nucleophile here. Draw the arrows for the first step.',
      answer: { steps: [[{ from: 'a.C2-a.C3', to: 'h.H1' }, { from: 'h.Cl1-h.H1', to: 'h.Cl1' }]] },
      misses: [
        { when: p => p.arrows.some(a => /^h\.Cl1:lp/.test(a.from)), msg: 'That pair belongs to the other molecule. In this step the alkene is the one that gives a pair.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'h.H1', msg: 'Hydrogen would now have two bonds, and it can hold only one.' }
      ],
      hints: ['Look for the pair between the two middle carbons.', 'Compare the number of bonds on hydrogen before and after your first arrow.', 'One pair makes the new bond, and the pair of the old bond stays with the atom it leaves.'],
      reward: { text: 'The pi bond gave its pair to hydrogen. One carbon now holds the hydrogen, and the other is left with a positive charge.' },
      slips: [{ payload: { arrows: [{ from: 'a.C2-a.C3', to: 'h.H1' }] } }, { payload: { arrows: [{ from: 'h.Cl1:lp', to: 'a.C2' }] } }]
    },
    {
      idea: 'strength', title: 'Three Oxygens', kind: 'rank', touch: ['molecule'], stack: true,
      lead: [
        { text: 'A strong nucleophile attacks fast. An atom gives a pair more readily with a negative charge than without one, so $\\ce{NH2-}$ is stronger than $\\ce{NH3}$.', mols: { a: '[NH2-]', b: 'N' }, stack: true },
        { text: 'Size matters too. A large atom holds its outer pairs loosely, so they shift toward a carbon from further away. In water, $\\ce{SH-}$ attacks carbon faster than $\\ce{OH-}$.', mols: { a: '[SH-]', b: '[OH-]' }, stack: true }
      ],
      mols: { a: 'CC(=O)[O-]', b: 'CO', c: 'C[O-]' },
      prompt: 'All three attack through oxygen. Tap them in order, from the strongest nucleophile to the weakest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'The first one you tapped has no charge, so it gives its pair least readily.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has a charge, but resonance shares it between two oxygens. Check the other ion.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. In the other two, see which one has a charge.' }
      ],
      hints: ['Look for the charge on each particle.', 'Compare the two ions, and see where else the charge can go.', 'A charge that stays on one atom makes its pairs easier to give than a charge that is shared.'],
      reward: { text: 'The full charge on one oxygen attacks fastest. Resonance weakens the second ion, and the neutral molecule is slowest.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'strength', title: 'Four Ions in Water', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: '[Cl-]', b: '[I-]', c: '[F-]', d: '[Br-]' },
      prompt: 'Each ion attacks the same carbon in water. Tap them from the fastest to the slowest.',
      answer: { sites: ['b.I1', 'd.Br1', 'a.Cl1', 'c.F1'] },
      misses: [
        { when: { first: 'c.F1' }, msg: 'The first one you tapped is the smallest. A small atom holds its pairs tightly.' },
        { when: { first: 'b.I1' }, msg: 'The first one is right. Put the other three in order in the same way.' },
        { when: p => p.sites[0] !== 'b.I1', msg: 'All four have the same charge, so compare their sizes. One is larger than the first one you tapped.' }
      ],
      hints: ['Look at what differs, since all four have the same charge.', 'Compare how large the four ions are.', 'The larger the atom, the more loosely it holds its outer pairs.'],
      reward: { text: 'The charge is the same each time, so size decides. The largest ion holds its pairs most loosely and attacks fastest.' },
      slips: [{ payload: { sites: ['c.F1', 'a.Cl1', 'd.Br1', 'b.I1'] } }, { payload: { sites: ['d.Br1', 'b.I1', 'a.Cl1', 'c.F1'] } }]
    },
    {
      idea: 'baseornuc', title: 'Hydrogen or Carbon?', kind: 'pick', touch: ['atom'], one: true,
      lead: [
        { text: 'A particle with a pair to give can act in two ways. When the pair goes to a hydrogen, the particle is a base.', mols: { b: '[OH-]', a: 'Cl[H]' }, place: { a: { atom: 'a.H1', to: 'b.O1' } } },
        { text: 'When the pair goes to a carbon, the same particle is a nucleophile. A small particle can reach a carbon that has few groups around it.', mols: { b: '[OH-]', a: 'CI' }, place: { b: { atom: 'b.O1', to: 'a.C1', away: 'a.I1' } } }
      ],
      mols: { n: 'C[O-]', e: 'CCCBr' },
      prompt: 'This small ion acts as a nucleophile. Which atom does its pair go to?',
      answer: { sites: ['e.C3'] },
      misses: [
        { when: p => p.sites.some(hyd), msg: 'With its pair going to a hydrogen, the ion would be acting as a base.' },
        { when: { site: 'e.Br1' }, msg: 'Bromine already has eight outer electrons and is rich in them. Look at the atom it pulls on.' },
        { when: p => p.sites.some(s => /^e\.C/.test(s)), msg: 'That carbon is joined only to carbon and hydrogen, so nothing makes it short of electrons.' },
        { when: p => p.sites.some(s => /^n\./.test(s)), msg: 'That atom belongs to the ion that gives the pair. Look at the other molecule.' }
      ],
      hints: ['Look for the carbon that is short of electrons.', 'Compare the neighbors of the three carbons in the longer molecule.', 'A nucleophile gives its pair to a carbon whose neighbor pulls electrons away.'],
      reward: { text: 'This carbon is short of electrons and has only one carbon group in the way, so a small ion can reach it.' },
      slips: [{ payload: { sites: ['e.C2h1'] } }, { payload: { sites: ['e.C1'] } }, { payload: { sites: ['e.Br1'] } }]
    },
    {
      idea: 'strength', title: 'Two Ends of One Ion', kind: 'pick', touch: ['atom'], one: true,
      mols: { a: '[N-]=C=S' },
      prompt: 'Either end of this ion can give a pair to a carbon. Which atom attacks faster in water?',
      answer: { sites: ['a.S1'] },
      misses: [
        { when: { site: 'a.N1' }, msg: 'The charge is drawn there, but resonance puts part of it on the other end too. Now compare the sizes of the two atoms.' },
        { when: { site: 'a.C1' }, msg: 'That carbon has four bonds and no lone pair to give.' }
      ],
      hints: ['Look at both ends, and think about where resonance can move the charge.', 'Compare the sizes of the two end atoms.', 'When both ends share the charge, the end that holds its pairs more loosely attacks first.'],
      reward: { text: 'Resonance shares the charge between both ends. Sulfur is larger and holds its pairs more loosely, so it attacks first.' },
      slips: [{ payload: { sites: ['a.N1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'baseornuc', title: 'Too Big to Get In', kind: 'pick', touch: ['atom'], one: true,
      mols: { b: 'CC(C)(C)[O-]', e: 'CC(C)(C)Br' },
      prompt: 'Both particles are crowded with groups. Which atom of the molecule with bromine can the pair on oxygen reach?',
      answer: { sites: ['e.C1h1'] },
      misses: [
        { when: { site: 'e.C2' }, msg: 'That carbon is short of electrons, but three carbon groups and the bromine surround it. A large ion cannot get close.' },
        { when: { site: 'e.Br1' }, msg: 'Bromine already has eight outer electrons, so it has no room for the pair.' },
        { when: p => p.sites.some(s => /^e\.C/.test(s) && !hyd(s)), msg: 'That carbon is hidden behind its own hydrogens, and nothing pulls electrons away from it.' },
        { when: p => p.sites.some(s => /^b\./.test(s)), msg: 'That atom belongs to the ion that gives the pair. Look at the molecule with bromine.' }
      ],
      hints: ['Turn the molecule with bromine and look at what covers its middle carbon.', 'Compare what lies on the outside of the molecule with what lies inside it.', 'The ion is too wide to get between the groups, so it can only take what lies on the outside.'],
      reward: { text: 'Only the hydrogens on the outside are within reach. Here the ion can act as a base but not as a nucleophile.' },
      slips: [{ payload: { sites: ['e.C2'] } }, { payload: { sites: ['e.C1'] } }, { payload: { sites: ['e.Br1'] } }]
    }
  ]
};
