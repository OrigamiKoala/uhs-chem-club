/**
 * kits/ph-tour.js — what the Tour says about the ph kit's instruments and pieces (Verdigris). Three beats a step: what it is, what to do
 * with it, what it tells you. Plain words, none a bench has not earned: the same text serves every bench that stands the instrument up,
 * so it uses none of the terms Verdigris teaches on its cards (weak, ionized, percent, Ka, buffer). It says how a tool works, never which
 * move solves the stage. The heat kit's cards, number marker, plate and answer dial keep their words (`heat-tour.js`) and are
 * re-registered under `ph:`.
 *
 * Fixtures are keyed `ph:<kind>`, pieces by kind. Each later instrument adds its own `ph-<name>-tour.js` beside this one.
 */

import { addTourText, aliasTourKit } from '../tour.js';
import './heat-tour.js';

const FIXTURES = {
  'ph:phflask': {
    title: 'Flask', dials: false,
    text: 'The particle view shows a few of the particles dissolved in this flask.'
  },
  'ph:phrig': {
    title: 'Expression board', dials: false,
    text: 'Drag values onto the top or bottom to form an expression.'
  }
};

const PIECES = {
  phmeter: ['pH meter', 'Drag the meter into the slot under a flask to read its pH.'],
  // Cards get no step: dragging a card into a slot is taught in the first world, and a single pick is made from the choice bar.
};

addTourText(FIXTURES, PIECES);
aliasTourKit('heat', 'ph');
