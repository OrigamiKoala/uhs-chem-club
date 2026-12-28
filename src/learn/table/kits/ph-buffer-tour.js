/** kits/ph-buffer-tour.js — the Tour words of the mixing flask (Verdigris, buffer benches). */

import { addTourText } from '../tour.js';

const TEXT = f => (f.props.build
  ? 'Slide the dials to set how much of each substance the flask holds.'
  : f.noRun ? 'The particle view shows the molecules dissolved in this flask.'
    : 'Press Add acid or Add base and watch what $\\ce{H3O+}$ or $\\ce{OH-}$ does.');

addTourText({ 'ph:phmix': { title: 'Mixing flask', dials: false, text: TEXT } }, {});
