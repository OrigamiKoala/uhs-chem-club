/**
 * kits/ph-burette-tour.js — what the Tour says about the burette (Verdigris, `q6-titrate`). It says how the tool works, never which move solves the stage.
 */
import { addTourText } from '../tour.js';

addTourText({
  'ph:phburette': {
    title: 'Burette and flask', dials: false,
    text: f => (f.noRun
      ? 'Compare the two flasks shown here before predicting.'
      : 'Hold the burette button to dispense; let go to stop. Undo reverses the last addition.')
  }
}, {});
