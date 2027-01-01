/**
 * kits/cell-tour-demos.js — the Brinewire Tour shows each tool being used: a real stage's table and its own solution, played on the Tour card
 * (`table/tour-demo.js`, `stageDemo`).
 */
import { addTourDemo, stageDemo } from '../tour-demo.js';

const Q1 = () => import('../../quests/unit10/q1-halves.js');
const Q2 = () => import('../../quests/unit10/q2-activity.js');
const Q3 = () => import('../../quests/unit10/q3-galvanic.js');
const Q4 = () => import('../../quests/unit10/q4-potential.js');
const Q5 = () => import('../../quests/unit10/q5-load.js');
const Q6 = () => import('../../quests/unit10/q6-electrolysis.js');
const Q7 = () => import('../../quests/unit10/q7-agents.js');
const Q8 = () => import('../../quests/unit10/q8-compete.js');

const reg = (key, load, i, o) => addTourDemo(`cell:${key}`, () => stageDemo(load, i, o));

reg('fx_cellmicro', Q1, 0); reg('fx_cellpickgrid', Q1, 4);
reg('fx_cellledger', Q2, 1); reg('fx_celltally', Q2, 2); reg('fx_cellscene', Q2, 2);
reg('fx_celldip', Q3, 0); reg('pc_celldipstrip', Q3, 1);
reg('fx_cellgalv', Q3, 4); reg('pc_cellgalvtube', Q3, 4); reg('pc_cellgalvrod', Q3, 4); reg('pc_cellgalvwire', Q3, 4);
reg('fx_cellgalvplot', Q3, 4);
reg('fx_cellboard', Q4, 0); reg('pc_cellelectrode', Q4, 0); reg('fx_cellrig', Q4, 4);
reg('fx_cellloadrun', Q5, 1); reg('fx_cellloadread', Q5, 3); reg('fx_cellloadcc', Q5, 7);
reg('pc_cellgas', Q6, 5); reg('pc_cellcan', Q5, 6);
reg('fx_cellsupply', Q6, 0); reg('pc_cellsupplypack', Q6, 4); reg('pc_cellsupplyplate', Q6, 6);
// Close-ups beside the benches (kits/cell-close.js)
reg('fx_cellface', Q2, 1); reg('fx_cellmno4', Q2, 5); reg('fx_cellcharge', Q3, 4);
reg('fx_cellpair', Q3, 5); reg('fx_cellladder', Q4, 4);
reg('fx_oxcount', Q7, 0); reg('fx_oxmean', Q7, 1); reg('fx_oxbase', Q7, 2); reg('fx_oxboth', Q7, 3); reg('fx_oxready', Q7, 4); reg('fx_oxmedium', Q7, 5); reg('fx_oxburet', Q7, 6);
reg('fx_cathready', Q8, 0); reg('fx_onecath', Q8, 1); reg('fx_leftover', Q8, 2); reg('fx_inwater', Q8, 3); reg('fx_coating', Q8, 4); reg('fx_leadacid', Q8, 5); reg('fx_twocans', Q8, 6); reg('fx_fuels', Q8, 7); reg('fx_lightcell', Q8, 8);
// Reduction Ladders and Cells as Instruments: the table as it stands, and only the dials that read something. No answer is typed, placed or set here.
const Q9 = () => import('../../quests/unit10/q9-ladder.js');
const Q10 = () => import('../../quests/unit10/q10-meter.js');
const LOOK = { keep: () => false }, READ = { keep: a => Boolean(a.setDial) };
reg('fx_ldladder', Q9, 0, LOOK); reg('fx_ldthree', Q9, 2, LOOK); reg('fx_ldstates', Q9, 4, LOOK); reg('fx_ldwater', Q9, 5, LOOK); reg('fx_ldmap', Q9, 6, READ); reg('fx_ldpile', Q9, 7, LOOK);
reg('fx_mtcell', Q10, 0, LOOK); reg('fx_mtgold', Q10, 3, LOOK); reg('fx_mtcerium', Q10, 4, READ); reg('fx_mtheat', Q10, 5, READ); reg('fx_lineplot', Q10, 6, READ);
