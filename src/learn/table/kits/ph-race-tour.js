/**
 * kits/ph-race-tour.js — the Tour's words for the proton race and its cards (Verdigris q4). Plain words, none the bench has not earned.
 */
import { addTourText } from '../tour.js';

addTourText({
  'ph:phrace': {
    title: 'Proton race', dials: false,
    text: 'Place two acids, press Race, and see how many protons the left one loses.'
  }
}, {
  phacid: ['Acid cards', 'Drag a card into the race to test it, then onto the line.']
});
