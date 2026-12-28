/**
 * kits/cell-ledger-tour.js — Tour words for the Kettle-style half-reaction board and electron balance tally.
 */
import { addTourText } from '../tour.js';

addTourText({
  'cell:cellledger': {
    title: 'Half-reaction board', dials: false,
    text: 'Use the + and − buttons to balance atoms and charge.'
  },
  'cell:celltally': {
    title: 'Electron balance', dials: false,
    text: 'Shows total electrons emitted and electrons absorbed.'
  }
}, {});
