/**
 * kits/ph-race-tour.js — the Tour's words for the proton race and its cards (Verdigris q4). Plain words, none the bench has not earned.
 */
import { addTourText } from '../tour.js';

addTourText({
  'ph:phrace': {
    title: 'Proton race', dials: false,
    text: 'Place two cards, press Race, and see how many protons move.'
  }
}, {
  phacid: ['Cards', 'Drag each card onto the line to rank it.']
});
