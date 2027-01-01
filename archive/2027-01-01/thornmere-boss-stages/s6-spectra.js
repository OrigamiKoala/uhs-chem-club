/** A phase of the boss of s6-spectra, taken out on 2027-01-01: the site grew by a section, and a case from it took its place. Not read by the game. */
export default [
    {
      idea: 'groups', title: 'Where the Oxygen Is', kind: 'choice', panel: 'spectrum',
      spectrum: { of: OF, letters: false, tables: ['ir'], ir: IR },
      options: [{ id: 'acid', label: M('*C(=O)O') }, { id: 'ether', label: M('*O*') }, { id: 'ester', label: M('*C(=O)O*') }, { id: 'alcohol', label: M('*O') }],
      prompt: 'Which of these groups does the infrared sheet show?',
      answer: { choice: 'ester' },
      misses: [{ when: { choice: 'acid' }, msg: 'That group has an $\\ce{O-H}$ bond, which would give a very broad dip from 2500 to 3300.' }, { when: { choice: 'ether' }, msg: 'That group accounts for 1275, but not for the deep dip at 1720.' }, { when: () => true, msg: 'Nothing broad stands above 3200, so there is no $\\ce{O-H}$ bond.' }],
      hints: ['Look at the two deepest dips on the sheet and find both in the table.', 'Compare the range above 3200 with what an $\\ce{O-H}$ bond would give there.', 'One group has to account for both deep dips and for the empty range.'],
      reward: { text: 'The dip at 1720 is $\\ce{C=O}$ and the one at 1275 is $\\ce{C-O}$. With no $\\ce{O-H}$, that is an ester.' },
      slips: [{ payload: { choice: 'acid' } }, { payload: { choice: 'ether' } }, { payload: { choice: 'alcohol' } }]
    }
];
