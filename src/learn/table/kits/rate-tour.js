/**
 * kits/rate-tour.js — Tour text for the `rate` kit (Quicklight, unit11).
 * Three beats per step: what it is, what to do with it, what it tells you.
 */

import { addTourText, aliasTourKit } from '../tour.js';
import './heat-tour.js';

const FIXTURES = {
  'rate:kvessel': {
    title: 'Reaction vessel',
    dials: false,
    text: (f) => {
      const p = f.props || {};
      const visibleDials = Object.keys(f.dials || {}).filter(d => !(p.hidden || []).includes(d));
      if (p.noRun || f.noRun) {
        if (p.halfLives) return 'Each dotted line marks one half-life on the curve. Read the time and remaining amount straight from the graph.';
        if (p.extendTo) return 'The solid curve shows measured data and the dashed line extends past it. Read the values from the graph and plate.';
        return 'Read the marked points straight off the curve.';
      }
      if (p.pick) return 'Press "Run" to watch both vessels react side by side, then tap the vessel you want.';
      if (p.tapZones) return 'Press "Run" to trace the reactant curve as it drops, then tap one of the three time ranges below the axis.';
      if (p.twoStepDial) return 'Tap one setting in the row above the vessel and press "Run", then tap the other and run again. Compare how fast product P forms.';
      if (p.changeDial) return 'Tap each change in the row above the vessel to watch how the reaction changes and compare its curve with the dashed baseline.';
      if (p.logTo && visibleDials.length > 1) return 'Change one concentration dial at a time and press "Run" after each change to compare rows in the log.';
      if (p.logTo) return 'Set the concentration dial and press "Run", then change it and press "Run" again to compare rows in the log.';
      if (p.catalystCount != null && p.catalystCount > 0) return 'Press "Run" on both vessels and watch the catalyst particles and catalyst count underneath.';
      if (p.showCounts) return 'Press "Run" and compare the particle counts underneath the vessel.';
      if (p.halfLives) return 'Press "Run". Dotted lines mark when half, then a quarter of the reactant remains.';
      return 'Press "Run" to watch particles react and trace the curve.';
    }
  },
  'rate:choice': null,
  'rate:lead': {
    title: 'Preview',
    dials: false,
    text: (f) => {
      const s = f.props?.scene;
      if (s === 'rates') return 'This curve is one reaction making product. Picture a faster reaction that makes the same total amount, then choose your prediction.';
      if (s === 'collide') return 'Watch the reactant particles bumping inside the chamber, then choose your prediction.';
      if (s === 'catalyst') return 'Compare how fast product forms in the vessel with no dust and the one with red dust, then choose your prediction.';
      return 'Watch the preview, then choose your prediction.';
    }
  },
  'rate:rateslog': {
    title: 'Initial-rates log',
    dials: false,
    text: (f) => {
      const p = f.props || {};
      if (p.rateLawText) return 'Use the rate law at the top with the numbered rows of concentrations and initial rates.';
      if ((p.rows || []).length > 0) return 'Pick two numbered rows where only one concentration changes.';
      return 'Each time you press "Run", your starting concentrations and initial rate appear as a new row here.';
    }
  },
  'rate:rateboard': {
    title: 'Rate-law board',
    dials: false,
    text: 'Tap 0, 1, or 2 on each reactant\'s row to set its order in the rate law.'
  },
  'rate:plotter': {
    title: 'Data plotter',
    dials: false,
    text: (f) => {
      const multi = (f.props?.datasets || []).length > 1;
      return multi
        ? 'Tap a reaction, then tap each kind of plot. The dashed line is a straightedge from the first point to the last: on a straight plot, every point sits on it.'
        : 'Tap each kind of plot. The dashed line is a straightedge from the first point to the last: on a straight plot, every point sits on it.';
    }
  },
  'rate:arrplot': {
    title: 'Arrhenius plot',
    dials: false,
    text: 'Each point is one temperature. The dashed triangle shows how far $\\ln k$ rises (up) and $\\frac{1}{T}$ changes (across) between the two points; the slope is the rise divided by that change.'
  },
  'rate:arrprobe': {
    title: 'Reactive fraction',
    dials: false,
    text: 'Tap different values of $E_a$ and $T$ to see how the ratio $\\frac{E_a}{RT}$ changes the fraction of collisions clearing the barrier.'
  },
  'rate:arrlinear': {
    title: 'Arrhenius plotter',
    dials: false,
    text: 'Tap each plot mode. The dashed line is a straightedge from the first point to the last: on the straight plot, every point sits on it.'
  },
  'rate:collview': {
    title: 'Collision view',
    dials: false,
    text: (f) => {
      const mode = f.props?.mode;
      if (mode === 'surface') return 'Press "Play" to watch the gas molecule land on the solid, stretch, and react, then tap where it happens.';
      if (mode === 'energy') return 'Tap a pair and press "Play". The bar on the right shows how hard that pair hits, against the line marked $E_a$.';
      if (mode === 'orientation') return 'Tap a pair and press "Play". The amber atom on each molecule is the end that can form a new bond.';
      return 'Press "Play" to watch the colliding particles meet and react.';
    }
  },
  'rate:mbhist': {
    title: 'Energy spread',
    dials: false,
    text: 'Slide the Temperature dial and watch the bars. Each bar is how many particles have that much energy; the amber bars are past the $E_a$ line, and the amber particles in the box are those same fast ones.'
  },
  'rate:kprofile': {
    title: 'Energy profile',
    dials: false,
    text: (f) => {
      const p = f.props || {};
      if (p.tapZones) return 'Compare the solid curve and the dashed catalyzed curve, then tap the part of the profile that changes.';
      if (p.noProgress) return 'Read the energy levels on the dashed lines straight off the profile.';
      return 'This energy profile plots potential energy (up) against reaction progress from reactants to products (across). Drag the ball along the curve to see how energy and the molecules change as bonds stretch and form.';
    }
  },
  'rate:stack': {
    title: 'Step sum',
    dials: false,
    text: 'Drag both step cards into "The stack" tray. Anything made in one step and used in the next cancels out.'
  }
};

const PIECES = {};

addTourText(FIXTURES, PIECES);
aliasTourKit('heat', 'rate');
