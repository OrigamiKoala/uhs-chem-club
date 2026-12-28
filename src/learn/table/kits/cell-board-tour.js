/**
 * kits/cell-board-tour.js — what the Tour says about the potential board and its electrodes (Brinewire, `q4-potential`). Three beats a
 * step: what it is, what to do with it, what it tells you. Plain words, none a bench has not earned: no cell, anode, cathode, E° or
 * free-energy word. It says how a tool works, never which move solves the stage.
 */
import { addTourText } from '../tour.js';

addTourText({
  'cell:cellboard': {
    title: 'Potential board', dials: false,
    text: 'The board has two half-cells joined to a voltmeter. The left half-cell is a fixed reference: hydrogen gas bubbling over a metal strip in acid. The right half-cell has a slot on top of it. Lay an electrode in the slot and the voltmeter shows its voltage against the reference, with a plus or minus sign. A strip beside it keeps one line for every electrode that has been read.'
  }
}, {
  cellelectrode: ['Electrode', 'A bar of one metal, named on its face. Drag it into the slot on the board, or tap it and then tap the slot. The voltmeter then reads that metal against the reference. Lift it out and the reading stays on the strip.']
});
