/** A boss section: the same kinds of stage, worked without leaving, with Integrity to lose. */
export default {
  id: 'boss',
  stages: [
    {
      idea: 'poles', title: 'First Phase', kind: 'pick', touch: ['atom'], one: true,
      mols: { a: 'CC(C)Cl' },
      prompt: 'Which carbon is the most electron-poor?',
      answer: { sites: ['a.C2'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'That carbon is one bond further from chlorine, so less is pulled from it.' }, { when: p => String(p.sites[0]).startsWith('a.Cl'), msg: 'Chlorine is the red end of its bond, and it is not a carbon.' }],
      hints: ['Look for the bluest carbon on the map.', 'Compare how far each carbon is from chlorine.', 'The atom joined to the strongest pull loses the most.'],
      reward: { text: 'Chlorine pulls hardest on the carbon it is joined to.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.Cl1'] } }]
    },
    {
      idea: 'attack', title: 'Last Phase', kind: 'arrows',
      mols: { b: 'N', a: 'Cl[H]' }, place: { a: { atom: 'a.H1', to: 'b.N1' } },
      prompt: 'Draw the arrows that move the hydrogen from chlorine to nitrogen.',
      answer: { steps: [[{ from: 'b.N1:lp', to: 'a.H1' }, { from: 'a.Cl1-a.H1', to: 'a.Cl1' }]] },
      hints: ['Look for the lone pair on nitrogen.', 'Compare how many bonds hydrogen has with how many it has room for.', 'Hydrogen can form a new bond only as the old one breaks.'],
      reward: { text: 'Nitrogen gave its lone pair to the hydrogen, and chlorine kept the pair of the old bond.' },
      slips: [{ payload: { arrows: [{ from: 'b.N1:lp', to: 'a.H1' }] } }, { payload: { arrows: [{ from: 'b.N1:lp', to: 'a.Cl1' }] } }]
    }
  ]
};
