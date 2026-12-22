/**
 * kits/ph-strip-tour.js — the Tour words of the fraction strip (Verdigris, q8-capacity).
 */

import { addTourText } from '../tour.js';

addTourText({
  'ph:phstrip': {
    title: 'Fraction strip', dials: false,
    text: 'Move the pH dial to see how many molecules hold their $\\ce{H+}$ at each pH.'
  }
}, {});
