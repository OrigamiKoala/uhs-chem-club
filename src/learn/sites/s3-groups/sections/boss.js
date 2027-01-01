/** Section 7, the Sorter: five stages that each reuse an idea of the site on a molecule the student has not met. Sources as in sections 1 to 6. */
const D = 'drawing';
const add = (nu, c, o) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${o}`, to: o }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
const lonely = re => p => p.arrows.length === 1 && re.test(p.arrows[0].to);
const FIVE = 'That carbon would now have five bonds. A second pair has to move off it in the same step.';

export default {
  id: 'boss', boss: true,
  stages: [
    {
      idea: 'claisen', title: 'Both Ends of One Chain', kind: 'arrows', cloud: false,
      mols: { a: 'COC(=O)CCCCC(=O)OC', b: 'C[O-]' }, place: { b: { atom: 'b.O1', to: 'a.C3h1' } },
      prompt: 'Base closes this molecule into a ring of five carbons. Draw three steps, ending when a group has left.',
      answer: {
        steps: [
          [{ from: 'b.O1:lp', to: 'a.C3h1' }, { from: 'a.C3-a.C3h1', to: 'a.C2-a.C3' }, { from: 'a.C2-a.O2', to: 'a.O2' }],
          [{ from: 'a.O2:lp', to: 'a.C2-a.O2' }, { from: 'a.C2-a.C3', to: 'a.C7', via: 'a.C3' }, { from: 'a.C7-a.O3', to: 'a.O3' }],
          push('a.O3', 'a.C7', 'a.O4')
        ]
      },
      misses: [
        { when: p => p.arrows.some(a => /^a\.C[45]h/.test(a.to)), msg: 'That hydrogen is not beside a carbonyl, so the charge left on its carbon could not be shared.' },
        { when: { step: 0, to: 'a.C2' }, msg: 'The base is the same as the group on the ester, so that attack changes nothing. Let it take a hydrogen.' },
        { when: { step: 1, from: 'a.O2:lp', to: 'a.C7' }, msg: 'That would put oxygen in the ring. The ring here is of carbons only, so a carbon has to attack.' },
        { when: { step: 2, to: 'a.C3' }, msg: 'That breaks the bond that has just closed the ring. Look for the group on this carbon that leaves better.' },
        { when: p => p.arrows.length < 3 && p.arrows.some(a => /h\d+$/.test(a.to) || a.from === 'a.O2:lp'), msg: 'That is only part of the step. After the arrows you drew, count the bonds on each atom.' }
      ],
      hints: ['Look for the hydrogens beside each carbonyl.', 'Compare this with a Claisen condensation between two molecules: what stands in for the second one?', 'One end becomes an enolate, its carbon attacks the carbonyl at the other end, and a group is displaced.'],
      reward: { text: 'One end of the chain attacked the other, and an $\\ce{OCH3}$ group was displaced. The ring holds a ketone, with an ester on the carbon next to it.' },
      slips: [{ payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C4h1' }, { from: 'a.C4-a.C4h1', to: 'a.C4' }] } }, { payload: { arrows: [{ from: 'b.O1:lp', to: 'a.C3h1' }] } }, { step: 2, payload: { arrows: [{ from: 'a.O3:lp', to: 'a.C7-a.O3' }, { from: 'a.C7-a.C3', to: 'a.C3' }] } }]
    },
    {
      idea: 'hydrides', title: 'Plenty of the Mild One', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'COC(=O)CCC(=O)CCC=O' },
      prompt: 'Plenty of $\\ce{BH4-}$ is added to this molecule. Tap every carbon that gains a hydrogen.',
      answer: { sites: ['a.C5', 'a.C8'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'One carbon you marked has an oxygen beside it that shares a lone pair. It takes a pair too slowly for the mild reagent.' },
        { when: p => p.sites.some(s => /^a\.O/.test(s)), msg: 'You marked an oxygen. Hydride brings a pair, so it goes to the end of the double bond that is short of electrons.' },
        { when: p => p.sites.length < 2 && ['a.C5', 'a.C8'].includes(p.sites[0]), msg: 'That one is right. There is plenty of the reagent, so check the other groups as well.' },
        { when: p => p.sites.some(s => /^a\.C[13467]$/.test(s)), msg: 'One carbon you marked has no double bond to oxygen, so hydride does nothing there.' }
      ],
      hints: ['Look at the three carbonyls, and name the group each belongs to.', 'Compare which of them has a neighbor that shares a lone pair.', 'The mild reagent reduces aldehydes and ketones, and here there is enough for more than one group.'],
      reward: { text: 'The aldehyde and the ketone were both reduced, because there was enough for both. The ester takes a pair too slowly for $\\ce{BH4-}$.' },
      slips: [{ payload: { sites: ['a.C8'] } }, { payload: { sites: ['a.C2', 'a.C5', 'a.C8'] } }, { payload: { sites: ['a.C5', 'a.C7'] } }]
    },
    {
      idea: 'faster', title: 'Three Ways In', kind: 'arrows', cloud: false,
      mols: { a: 'COC(=O)CC(CCBr)C(=O)Cl', n: 'CN' }, place: { n: { atom: 'n.N1', aside: true } },
      prompt: 'Only a little of this amine is added. Draw both steps of the reaction that wins, ending when a group has left.',
      answer: { steps: [add('n.N1', 'a.C7', 'a.O3'), push('a.O3', 'a.C7', 'a.Cl1')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C2'), msg: 'That carbonyl would have to displace $\\ce{CH3O-}$. Compare that group with those on the other carbons.' },
        { when: p => p.arrows.some(a => a.to === 'a.C6'), msg: 'That carbon can be attacked from behind, but a carbonyl with a good leaving group is faster, because its pi pair moves aside.' },
        { when: { step: 0, to: 'a.Cl1' }, msg: 'Chloride leaves in the second step. First the pi pair of the carbonyl moves up on to oxygen.' },
        { when: { step: 1, to: 'n.N1' }, msg: 'That displaces the amine back out. Compare how well the two groups on that carbon leave.' },
        { when: lonely(/^a\.C7$/), msg: FIVE }
      ],
      hints: ['Look for the three carbons that hold a group able to leave.', 'Compare the two carbonyls first, and then set the faster one against the carbon with bromine.', 'The carbonyl whose group leaves most readily takes the pair first.'],
      reward: { text: 'The acid chloride reacted before the ester and before the carbon with bromine. Both of those are still there for later steps.' },
      slips: [{ payload: { arrows: add('n.N1', 'a.C2', 'a.O2') } }, { payload: { arrows: [{ from: 'n.N1:lp', to: 'a.C6' }, { from: 'a.C6-a.Br1', to: 'a.Br1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O3:lp', to: 'a.C7-a.O3' }, { from: 'a.C7-n.N1', to: 'n.N1' }] } }]
    },
    {
      idea: 'far', title: 'Which Bond Is New?', kind: 'pick', touch: ['bond'], one: true, view: D, cloud: false,
      mols: { a: 'COC(=O)CC(C1=CC=CC=C1)C(C(C)=O)C(C)=O' },
      prompt: 'A Michael addition joined two smaller molecules into this one. Tap the bond that formed.',
      answer: { sites: ['a.C4-a.C11'] },
      misses: [
        { when: { site: 'a.C3-a.C4' }, msg: 'That bond was the C=C of one of the two molecules. The new bond starts from one of its ends.' },
        { when: { site: 'a.C4-a.C5' }, msg: 'That bond holds the flat ring on. No enolate could have its charge on a carbon of that ring.' },
        { when: p => ['a.C11-a.C12', 'a.C11-a.C14', 'a.C2-a.C3'].includes(p.sites[0]), msg: 'That bond joins a carbonyl to the carbon beside it. Both belonged to the same molecule from the start.' },
        { when: p => p.sites.length === 1, msg: 'Cut the molecule at that bond: neither piece could be an enolate that adds to a C=C beside a carbonyl.' }
      ],
      hints: ['Look for the carbon whose hydrogen is most acidic, the one between two carbonyls.', 'Compare the bonds around that carbon, and ask which one leads to a carbon two places from another carbonyl.', 'Count from the ester: its carbonyl carbon, the next carbon, then the far end where a nucleophile attacks.'],
      reward: { text: 'The enolate had its charge between two ketones. It attacked the far end of a C=C beside the ester, and a proton finished the job.' },
      slips: [{ payload: { sites: ['a.C3-a.C4'] } }, { payload: { sites: ['a.C4-a.C5'] } }, { payload: { sites: ['a.C11-a.C12'] } }]
    },
    {
      idea: 'order', title: 'Plan the Whole Route', kind: 'choice', view: D, stack: true, cloud: false,
      mols: { a: 'COC(=O)C1CCC(=O)CC1', b: 'CC(C)(O)C1CCC(=O)CC1' }, tags: { a: 'start', b: 'product' },
      prompt: 'Which plan turns the first molecule into the second? Each reagent is added in plenty.',
      options: [
        { id: 'plain', label: '$\\ce{CH3MgBr}$, then acid water' },
        { id: 'redox', label: '$\\ce{AlH4-}$, then $\\ce{CrO3}$ in acid water, then $\\ce{CH3MgBr}$' },
        { id: 'right', label: 'Make an acetal, then $\\ce{CH3MgBr}$, then acid water' },
        { id: 'late', label: '$\\ce{CH3MgBr}$, then make an acetal, then acid water' }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'plain' }, msg: 'With plenty of the reagent, every carbonyl in the flask reacts. Count the carbonyls in the product.' },
        { when: { choice: 'redox' }, msg: 'After the oxidation the molecule holds an acid and a ketone. Ask what a Grignard reagent does with each of them.' },
        { when: { choice: 'late' }, msg: 'By the time the cover goes on, the reagent has already met the ketone.' }
      ],
      hints: ['Look at which group of the start has changed and which has not.', 'Compare how fast each of the two reacts with a Grignard reagent.', 'Follow each plan one step at a time, and ask what the molecule holds when the next reagent comes in.'],
      reward: { text: 'The acetal kept the ketone safe while two $\\ce{CH3}$ groups added to the ester. Acid water then gave the $\\ce{OH}$ its proton and brought the ketone back.' },
      slips: [{ payload: { choice: 'plain' } }, { payload: { choice: 'redox' } }, { payload: { choice: 'late' } }]
    }
  ]
};
