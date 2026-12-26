/** Section 7, the Flanker: five stages that each reuse an idea of the site on a molecule the student has not met. Sources as in sections 1 to 6. */
const go = (c, lg) => [{ from: `${c}-${lg}`, to: lg }];
const swap = (nu, c, lg) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${lg}`, to: lg }];
const e2 = (b, h, c, d, lg) => [{ from: `${b}:lp`, to: h }, { from: `${c}-${h}`, to: `${c}-${d}` }, { from: `${d}-${lg}`, to: lg }];
const RING = { smiles: 'C[C@@H]1CCCC[C@H]1Br', folds: [['Br1', 'C7', 'C2', 'C3', 60]] };

export default {
  id: 'boss', boss: true,
  stages: [
    {
      idea: 'baseornuc', title: 'One Ion, Two Targets', kind: 'pick', touch: ['atom'], stack: true, cloud: false,
      mols: { a: 'CC(C)CCI', b: 'CCC(C)(C)I', n: 'C[O-]' },
      prompt: 'This small ion meets both iodides. In each iodide, tap one atom that the ion\'s pair mostly goes to.',
      answer: { sites: ['a.C4', 'b.C2h1'] },
      misses: [
        { when: { site: 'b.C3' }, msg: 'In one molecule you marked a carbon with three carbon groups on it. The ion cannot get behind that one.' },
        { when: p => p.sites.some(s => /^a\.C\d+h/.test(s)), msg: 'In one molecule you marked a hydrogen, but the carbon with iodine is open there. The small ion can attack it.' },
        { when: p => p.sites.some(s => /^b\.C[45]h/.test(s)), msg: 'That hydrogen can go, but it gives the alkene of higher energy. A small base gives mostly the other one.' },
        { when: p => p.sites.some(s => /^b\.C1h/.test(s)), msg: 'One hydrogen you marked is not on a carbon next to the one with iodine.' },
        { when: p => p.sites.length < 2, msg: 'That is one of the two. Mark an atom in the other iodide as well.' }
      ],
      hints: ['Look at how crowded each carbon with iodine is.', 'Compare what the ion can reach in one molecule with what it can reach in the other.', 'Where the carbon is blocked, the ion acts as a base and gives mostly the alkene of lowest energy.'],
      reward: { text: 'On the open carbon the ion was a nucleophile. On the crowded one it was a base, and took the hydrogen that gives the better alkene.' },
      slips: [{ payload: { sites: ['a.C4', 'b.C3'] } }, { payload: { sites: ['a.C3h1', 'b.C2h1'] } }, { payload: { sites: ['a.C4'] } }]
    },
    {
      idea: 'turnover', title: 'Two Attacks in a Row', kind: 'choice', view: 'drawing',
      mols: { a: 'CCC[C@H](C)Cl' },
      prompt: '$\\ce{I-}$ replaces chlorine, and then $\\ce{N3-}$ replaces iodine, each in one step. Which drawing shows the final product?',
      options: [{ id: 'over', mols: { m: 'CCC[C@@H](C)N=[N+]=[N-]' } }, { id: 'same', mols: { m: 'CCC[C@H](C)N=[N+]=[N-]' } }, { id: 'both', mols: { m: 'CCC[C@@H](C)N=[N+]=[N-]', o: 'CCC[C@H](C)N=[N+]=[N-]' } }],
      answer: { choice: 'same' },
      misses: [
        { when: { choice: 'over' }, msg: 'That is one turn. Count how many times the carbon is attacked.' },
        { when: { choice: 'both' }, msg: 'Each attack comes from behind, so no flat ion forms and nothing is mixed.' }
      ],
      hints: ['Look at the carbon with chlorine, and follow it through both reactions.', 'Compare the drawing after the first attack with the one after the second.', 'Turning over twice brings a group back to the side it started on.'],
      reward: { text: 'The carbon turned over twice, so the last group sits where chlorine was.' },
      slips: [{ payload: { choice: 'over' } }, { payload: { choice: 'both' } }]
    },
    {
      idea: 'stable', title: 'Five Places for a Charge', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      mols: { a: 'CC(C)CC(C)C=C' },
      prompt: 'Suppose one carbon lost a hydrogen together with its pair. Which carbon would hold the positive charge at the lowest energy?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'That ion would have three carbon neighbors, but nothing beside it with a pi bond. Look for a carbon with both.' },
        { when: p => p.sites.some(s => s === 'a.C7' || s === 'a.C8'), msg: 'That carbon is part of the double bond, and the pi bond lies at right angles to the empty place, so it cannot share the charge.' },
        { when: { site: 'a.C4' }, msg: 'That ion would have two carbon neighbors. Others would have three.' },
        { when: p => p.sites.some(s => /^a\.C\d+$/.test(s)), msg: 'That ion would have only one carbon neighbor to spread the charge.' }
      ],
      hints: ['Look for the double bond, and for the carbons that have three carbon neighbors.', 'Compare how many atoms could carry part of the charge in each ion.', 'Count the carbon neighbors, and check whether resonance can help too.'],
      reward: { text: 'This carbon has three carbon neighbors, and resonance shares its charge with the far end of the double bond.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'opposite', title: 'The Usual Answer Fails', kind: 'arrows', cloud: false,
      mols: { b: 'CC[O-]', a: RING }, place: { b: { atom: 'b.O1', to: 'a.C6h2' } },
      prompt: 'The ion takes a hydrogen as bromide leaves in the same step. Draw the arrows for the only alkene that forms.',
      answer: { steps: [e2('b.O1', 'a.C6h2', 'a.C6', 'a.C7', 'a.Br1')], exact: true },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C2h1'), msg: 'That alkene would have the lowest energy. But turn the ring, and see which way that hydrogen points compared with bromine.' },
        { when: p => p.arrows.some(a => a.to === 'a.C6h1'), msg: 'That is the right carbon, but this hydrogen points out to the side. The other one on it is opposite bromine.' },
        { when: p => p.arrows.some(a => a.to === 'a.C7'), msg: 'That would be a substitution. The question asks for an alkene.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to)), msg: 'More pairs have to move. Check the bonds on the hydrogen, and then on the two carbons.' }
      ],
      hints: ['Turn the ring until the bond to bromine points straight up or down.', 'Compare the direction of each hydrogen next door with the direction of that bond.', 'Only a hydrogen that points the opposite way from bromine can go in the same step.'],
      reward: { text: 'Only this hydrogen lies opposite bromine. The one that would give the alkene of lowest energy points to the side.' },
      slips: [{ payload: { arrows: e2('b.O1', 'a.C2h1', 'a.C2', 'a.C7', 'a.Br1') } }, { payload: { arrows: e2('b.O1', 'a.C6h1', 'a.C6', 'a.C7', 'a.Br1') } }]
    },
    {
      idea: 'paths', title: 'Two Groups Could Leave', kind: 'arrows', cloud: false,
      mols: { a: 'OCC(CCl)CC(C)(C)Br', m: 'CO' }, place: { m: { atom: 'm.O1', to: 'a.O1h1' } },
      prompt: 'In this neutral solvent, the $\\ce{OH}$ in the longer molecule closes a ring of five atoms. Draw every step.',
      answer: { steps: [go('a.C5', 'a.Br1'), [{ from: 'a.O1:lp', to: 'a.C5' }], [{ from: 'm.O1:lp', to: 'a.O1h1' }, { from: 'a.O1-a.O1h1', to: 'a.O1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C3' || a.to === 'a.Cl1'), msg: 'Chlorine sits on an open carbon, but joining oxygen there would make a ring of four atoms.' },
        { when: { step: 0, to: 'a.C5' }, msg: 'Three carbon groups block the way to that carbon. Something has to leave before oxygen can reach it.' },
        { when: { step: 1, from: 'm.O1:lp' }, msg: 'That joins the solvent to the ion. The question asks for the ring, so the pair has to come from the same molecule.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].to === 'a.O1h1', msg: 'Hydrogen would now have two bonds, and it can hold only one.' }
      ],
      hints: ['Look at the two carbons that hold a group able to leave.', 'Compare how crowded they are, and count the atoms in the ring each would give.', 'With no strong base or nucleophile about, the group on the crowded carbon leaves by itself first.'],
      reward: { text: 'Bromide left the crowded carbon by itself, the oxygen of the same molecule closed the ring, and the solvent took the extra proton.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C3' }, { from: 'a.C3-a.Cl1', to: 'a.Cl1' }] } }, { payload: { arrows: swap('a.O1', 'a.C5', 'a.Br1') } }, { step: 1, payload: { arrows: [{ from: 'm.O1:lp', to: 'a.C5' }] } }]
    }
  ]
};
