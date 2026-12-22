/**
 * chamber/demo-site.js — The two stages anyone can work without an account (`screens/demo.js`): find the electrons that can move, then
 * move them. Nothing here is saved or graded elsewhere. `verify:chamber` plays it like any site.
 */
import { mountChamber } from './chamber.js';

const HYDROXIDE = '[OH-]';

export const SITE = {
  id: 'demo',
  sections: [{
    id: 'pairs',
    stages: [
      {
        title: 'Find the Pairs', kind: 'pick', touch: ['atom'], one: true,
        lead: [
          { text: 'This is one water molecule: an oxygen atom joined to two hydrogen atoms. Drag anywhere to turn it.', mols: { w: 'O' } },
          { text: 'Each line that joins two atoms is a **bond**, a pair of electrons they share. A pair that is not shared is drawn as two dots and is called a **lone pair**.', mols: { w: 'O' } }
        ],
        mols: { a: 'CN' },
        prompt: 'Which atom in this molecule has a lone pair?',
        answer: { sites: ['a.N1'] },
        misses: [
          { when: { site: 'a.C1' }, msg: 'That is carbon. All of its outer electrons are shared in its four bonds, so no dots sit on it.' },
          { when: p => String(p.sites[0]).includes('h'), msg: 'That is hydrogen. Its one electron is shared in its bond, so no dots sit on it.' }
        ],
        hints: ['Look for two dots beside an atom.', 'Compare how many bonds the two larger atoms have.', 'An atom whose outer electrons are not all in bonds keeps the rest as pairs.'],
        reward: { text: 'This atom is nitrogen. Three of its five outer electrons are shared in bonds, and the other two stay on it as a lone pair.' },
        slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.N1h1'] } }]
      },
      {
        title: 'Move a Pair', kind: 'arrows',
        lead: [
          { text: 'The colors show where electrons gather. **Red** places have extra electrons, and **blue** places are short of them.', mols: { h: '[H+]', o: HYDROXIDE }, place: { h: { atom: 'h.H1', to: 'o.O1', gap: 2.6 } } },
          { text: 'A **curved arrow** shows where a pair of electrons goes. It starts at the pair and ends where the pair is going.', mols: { h: '[H+]', n: 'N' }, place: { h: { atom: 'h.H1', to: 'n.N1', gap: 2.6 } }, play: [[{ from: 'n.N1:lp', to: 'h.H1' }]] }
        ],
        mols: { h: '[H+]', o: HYDROXIDE }, place: { h: { atom: 'h.H1', to: 'o.O1', gap: 2.6 } },
        prompt: 'Draw the arrow that joins these two into one water molecule.',
        answer: { steps: [[{ from: 'o.O1:lp', to: 'h.H1' }]] },
        misses: [{ when: { from: 'h.H1' }, msg: 'That hydrogen has no electrons left to give. Start the arrow where there is a pair.' }, { when: { from: 'o.O1-o.O1h1' }, msg: 'That pair is already holding a hydrogen to the oxygen. Moving it would break that bond, and water has both.' }],
        hints: ['Look for the dots, and for the bluest place.', 'Compare which of the two has electrons to spare.', 'An arrow follows the electrons, from the place that has a pair to the place that is short of one.'],
        reward: { text: 'The lone pair on oxygen became a shared pair, which is a bond. The two pieces are now one water molecule.' },
        slips: [{ payload: { arrows: [{ from: 'h.H1', to: 'o.O1' }] } }, { payload: { arrows: [{ from: 'o.O1-o.O1h1', to: 'h.H1' }] } }]
      }
    ]
  }]
};
export const CHART = { id: 'demo', worldId: null, title: 'Demo', sections: [{ id: 'pairs', title: 'Moving Electrons', stages: 2, station: 0 }] };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
