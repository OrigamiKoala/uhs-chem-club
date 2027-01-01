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
  // The optional olympiad benches (q7-orders, q8-steady, q9-paths).
  'rate:kinplot': { title: 'Reaction and graph', dials: false, text: 'Tap a time to look inside the vessel then. The row above the graph changes what is plotted, and the dashed line joins the first point to the last.' },
  'rate:clockrun': { title: 'Clock reaction', dials: false, text: f => ((f.props?.mixes || []).length > 1 ? 'Tap a mix, then press "Mix". The table fills in the time each one takes to turn blue.' : 'Press "Mix" and wait for the color to change. The time is printed under the beaker.') },
  'rate:phbench': { title: 'Rate and pH', dials: false, text: f => (f.props?.known ? 'The measured points of one reaction. Read how the line behaves at each end.' : 'Tap a pH and press "Measure". Each one adds a point to the graph.') },
  'rate:olevel': { title: 'Hot ozone', dials: false, text: 'Tap a time to look inside the tank then. The numbers under the graph say how fast oxygen atoms are made and used.' },
  'rate:osteps': { title: 'One step at a time', dials: false, text: 'Tap a step. The two boxes show its particles before and after, with a count of the lone oxygen atoms.' },
  'rate:otanks': { title: 'Three tanks', dials: false, text: 'Tap a tank to read what it holds. The level of oxygen atoms has been measured in two of them.' },
  'rate:olimit': { title: 'Oxygen, a little or a lot', dials: false, text: 'Tap an amount of oxygen. The bars show where the lone atoms go, and the list shows how fast ozone is lost.' },
  'rate:gasback': { title: 'Mixtures at equilibrium', dials: false, text: 'Tap a mixture to look inside it. The table gives its concentrations and the rate it runs at, forward and backward alike.' },
  'rate:enzyme': { title: 'Enzyme and substrate', dials: false, text: f => (f.props?.mode === 'rival' ? 'Tap an amount of substrate, then tap whether the inhibitor is in. The graph and the rate show that run.' : 'Tap an amount of substrate. The glass shows how many enzymes hold one, and the graph shows the rate.') },
  'rate:race': { title: 'Two products', dials: false, text: f => (f.props?.byT ? 'Tap a bed temperature. The graph and the numbers under it show that run.' : 'Tap a time to look inside the bed then. The numbers under the graph are the concentrations.') },
  'rate:twohills': { title: 'Two barriers', dials: false, text: f => (f.props?.mode === 'solvent' ? 'Tap a solvent. The curve shows the energy on the way from A to each product.' : 'Tap a flask to see what it holds after six hours. The curve shows the energy on the way from A to each product.') },
  'rate:chainrun': { title: 'Reactions in a row', dials: false, text: 'Tap a time to look at the sample then. The amber line marks that time on the three curves.' },
  'rate:meeting': { title: 'Six ways to meet', dials: false, text: 'Tap a reaction and press "Try all six". The two molecules come together six different ways, and the log counts how many reacted.' },
  'rate:bondwell': { title: 'Energy of a bond', dials: false, text: 'Tap a bond. The graph shows its lowest energy level and the climb to the top of the barrier, and the rate is printed beside it.' },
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
