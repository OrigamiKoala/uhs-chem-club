/**
 * story-scenes-kettle-new.js — the debrief animations of Kettle's `q12-predict` (`drum-row`), `q11-leftover` (`rinse-tank`) and
 * `q10-formula` (`black-dust`): the particles of each beat, before and after. No text inside the animation.
 */

import { particleStory } from './story-particles.js';

export const NEW_SCENES = {
  // Two clear solutions whose ions pack into a solid; two that only mix; an acid on a carbonate; a metal in another metal's ions.
  'drum-row': particleStory([
    { before: [['Ca 2+', 2, 'aq'], ['Cl-', 4, 'aq'], ['Na+', 4, 'aq'], ['CO3 2-', 2, 'aq']], after: [['Na+', 4, 'aq'], ['Cl-', 4, 'aq'], ['CaCO3', 2, 's']] },
    { before: [['Mg 2+', 1, 'aq'], ['K+', 2, 'aq'], ['Cl-', 2, 'aq'], ['SO4 2-', 1, 'aq']], after: [['K+', 2, 'aq'], ['Mg 2+', 1, 'aq'], ['SO4 2-', 1, 'aq'], ['Cl-', 2, 'aq']] },
    { before: [['H+', 2, 'aq'], ['Cl-', 2, 'aq'], ['CaCO3', 1, 's']], after: [['CO2', 1, 'g'], ['Ca 2+', 1, 'aq'], ['Cl-', 2, 'aq'], ['H2O', 1, 'l']] },
    { before: [['Cu 2+', 2, 'aq'], ['Zn', 2, 's']], after: [['Zn 2+', 2, 'aq'], ['Cu', 2, 's']] }
  ]),
  // Hydroxide that runs out before the copper does; more than enough; the solid alone, dried; carbon dioxide taken up by hydroxide.
  'rinse-tank': particleStory([
    { before: [['Cu 2+', 3, 'aq'], ['OH-', 4, 'aq']], after: [['Cu 2+', 1, 'aq'], ['Cu(OH)2', 2, 's']] },
    { before: [['Cu 2+', 2, 'aq'], ['OH-', 6, 'aq']], after: [['OH-', 2, 'aq'], ['Cu(OH)2', 2, 's']] },
    { before: [['H2O', 4, 'l'], ['Cu(OH)2', 3, 's']], after: [['H2O', 4, 'g'], ['Cu(OH)2', 3, 's']] },
    { before: [['CO2', 2, 'g'], ['N2', 2, 'g'], ['OH-', 4, 'aq']], after: [['N2', 2, 'g'], ['CO3 2-', 2, 'aq'], ['H2O', 2, 'l']] }
  ]),
  // A fuel burned to two gases; the water driven out of a hydrate; an oxide of copper left as copper; the black dust left as iron.
  'black-dust': particleStory([
    { before: [['CH4', 2, 'g'], ['O2', 4, 'g']], after: [['CO2', 2, 'g'], ['H2O', 4, 'g']] },
    { before: [['Fe 2+', 1, 's'], ['SO4 2-', 1, 's'], ['H2O', 7, 'l']], after: [['H2O', 7, 'g'], ['Fe 2+', 1, 's'], ['SO4 2-', 1, 's']] },
    { before: [['CuO', 3, 's'], ['H2', 3, 'g']], after: [['H2O', 3, 'g'], ['Cu', 3, 's']] },
    { before: [['Fe3O4', 1, 's'], ['H2', 4, 'g']], after: [['H2O', 4, 'g'], ['Fe', 3, 's']] }
  ])
};
