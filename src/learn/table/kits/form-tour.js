/**
 * kits/form-tour.js — the Tour's films for the `form` kit: each instrument as it stands, and only the cells that show something (`keep`). No
 * answer is typed, set or placed here. The words stand beside each instrument in its own file.
 */

import { addTourDemo, stageDemo } from '../tour-demo.js';

const show = (key, file, index, keep = () => false) => addTourDemo(`form:fx_${key}`, () => stageDemo(file, index, { keep }));
const views = a => Boolean(a.setDial) && ['view', 'n', 'turn', 'far', 't'].includes(a.setDial.dial);
/** The first level filled shows how the cells work; the rest is the student's. */
const first = a => a.setDial?.dial === 'g2s';
const ligar = f => () => import(`../../quests/unit03/${f}.js`);
const lantern = f => () => import(`../../quests/unit02/${f}.js`);
const bands = () => import('../../quests/unit12/q9-bands.js');

show('fmcorner', ligar('q13-cells'), 0, views); show('fmcell', ligar('q13-cells'), 1, views); show('fmlayers', ligar('q13-cells'), 7);
show('fmholes', ligar('q14-ionic'), 2); show('fmcount', ligar('q14-ionic'), 5); show('fmxray', ligar('q14-ionic'), 7); show('fmlines', ligar('q14-ionic'), 8);
show('fhlevel', lantern('q11-hydrogen'), 0); show('fhjump', lantern('q11-hydrogen'), 2); show('fhtwin', lantern('q11-hydrogen'), 3); show('fhwave', lantern('q11-hydrogen'), 5); show('fhslit', lantern('q11-hydrogen'), 6); show('fhlamp', lantern('q11-hydrogen'), 7);
show('feradial', lantern('q12-exceptions'), 0); show('fereach', lantern('q12-exceptions'), 1, views); show('feoxygen', lantern('q12-exceptions'), 2); show('fezeff', lantern('q12-exceptions'), 3); show('feaffinity', lantern('q12-exceptions'), 4); show('felead', lantern('q12-exceptions'), 5); show('fesame', lantern('q12-exceptions'), 6); show('feneon', lantern('q12-exceptions'), 7);
show('fanitro', ligar('q10-angles'), 0); show('fapairs', ligar('q10-angles'), 1); show('faplaces', ligar('q10-angles'), 2); show('faorder', ligar('q10-angles'), 3); show('falewis', ligar('q10-angles'), 4); show('faflat', ligar('q10-angles'), 5, views); show('fasolid', ligar('q10-angles'), 6); show('fasalt', ligar('q10-angles'), 7);
show('fdshort', ligar('q11-deficient'), 0); show('fdlength', ligar('q11-deficient'), 1); show('fdhalide', ligar('q11-deficient'), 2); show('fddiborane', ligar('q11-deficient'), 3); show('fdalcl', ligar('q11-deficient'), 6); show('fdcage', ligar('q11-deficient'), 7);
show('fuatoms', ligar('q12-unlike'), 0); show('fufill', ligar('q12-unlike'), 1, first); show('fuions', ligar('q12-unlike'), 2); show('fugap', ligar('q12-unlike'), 4); show('funickel', ligar('q12-unlike'), 6);
show('fbrow', bands, 0, views); show('fbthree', bands, 1); show('fbwarm', bands, 2, views); show('fbdope', bands, 3); show('fbpanel', bands, 4); show('fbmelt', bands, 5); show('fbwafer', bands, 6);
