/** kits/ph-buffer-tour.js — the Tour words of the mixing flask (Verdigris, buffer benches). */

import { addTourText } from '../tour.js';

const TEXT = f => (f.props.build
  ? 'Slide the dials to set how much of each substance the flask holds.'
  : f.noRun ? 'The particle view shows the molecules dissolved in this flask.'
    : f.runLabel === 'Add base' ? 'Press Add base and watch what $\\ce{OH-}$ does.'
      : f.props?.reagent === 'both' ? 'Press Add acid or Add base and watch what $\\ce{H3O+}$ or $\\ce{OH-}$ does.'
        : 'Press Add acid and watch what $\\ce{H3O+}$ does.');

addTourText({ 'ph:phmix': { title: 'Mixing flask', dials: false, text: TEXT } }, {});
