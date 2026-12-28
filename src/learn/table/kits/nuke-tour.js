/**
 * kits/nuke-tour.js — what the Tour says about Cinder Halo's instruments (unit14). Three beats per step: what it is, what to do with it,
 * what it tells you. Words only the benches have already earned; never which move solves a stage. Later families add their own words
 * with `addTourText` from their own file.
 */

import { addTourText, aliasTourKit } from '../tour.js';
import './heat-tour.js';

const FIXTURES = {
  'nuke:ncount': {
    title: f => (f.props?.housing ? 'Lead housing' : f.props?.temps ? 'Temperature keys' : f.props?.plates ? 'Charged plates' : f.props?.shields ? 'Shield slot' : 'Counter'),
    key: f => (f.props?.housing ? 'fx_ncount_housing' : f.props?.temps ? 'fx_ncount_temps' : f.props?.plates ? 'fx_ncount_plates' : f.props?.shields ? 'fx_ncount_shields' : 'fx_ncount'),
    dials: false,
    text: f => {
      if (f.props?.housing) return 'Lead stops most radiation. Press "Count" with the housing open, then press "Lead Housing" to surround the tube with lead and count again.';
      if (f.props?.temps) return 'Drag the ore into the Sample slot, pick each temperature (−40, 20, 300 °C), and press "Count" at each setting.';
      if (f.props?.plates) return 'Drag a source into the Sample slot and press "Run". The plates deflect anything charged, so its track bends.';
      if (f.props?.shields) return 'Drag a source into the Sample slot and a shield into the Shield slot, then press "Count" to see what gets through.';
      return 'Place a sample on the left and count every track reaching the tube on the right. Drag a card into the Sample slot and press "Count" for a one-minute reading.';
    }
  },
  'nuke:nnuc': {
    title: f => (f.props?.follow ? 'Repulsion and strong force' : 'Nucleus view'),
    key: f => (f.props?.follow ? 'fx_nnuc_follow' : 'fx_nnuc'),
    dials: false,
    text: f => (f.props?.follow
      ? 'The nucleus you tapped on the chart. Thin links are repulsion between protons, and thick links are the strong force between touching neighbours. The bars compare the two.'
      : 'Shows a nucleus as rust protons (positive, setting the element) and grey neutrons. Press "Watch the Nucleus" to see what leaves or changes. Not to scale.')
  },
  'nuke:nchart': {
    title: f => (f.props?.mode === 'walk' ? 'Stepping down the chart' : f.props?.legend ? 'Decay moves' : 'Chart of nuclides'),
    key: f => (f.props?.mode === 'walk' ? 'fx_nchart_walk' : f.props?.legend ? 'fx_nchart_move' : f.props?.band ? 'fx_nchart_band' : 'fx_nchart'),
    dials: false,
    text: f => {
      if (f.props?.mode === 'walk') return 'Tap "Alpha", "+2 Alpha", "Beta", or "+2 Beta" to step the cursor from the starting nucleus. Tap Undo to step back.';
      if (f.props?.legend) return 'Tap Alpha, Beta, or Positron beside the chart to preview where that decay lands and select your answer.';
      if (f.props?.band && f.props?.mode === 'columns') return 'Filled amber squares are stable nuclei (bismuth-209 decays too slowly to measure, so it is drawn stable). Tap a column to inspect an element\'s stable isotopes.';
      if (f.props?.eq) return 'Each square is one nucleus: protons increase to the right, neutrons upward. Tap a square to select it (including the starting square) and check the equation underneath.';
      return 'Each square is one nucleus: protons increase to the right, neutrons upward. Tap any square to inspect it.';
    }
  },
  'nuke:nlead': {
    title: 'Before you predict', dials: false,
    text: 'What earlier benches showed, on a loop. Pick what you expect to happen next; predictions are never graded.'
  },
  'nuke:ndrum': {
    title: 'Sealed samples', dials: false,
    text: 'Two sealed samples showing their temperature and oxygen level. Tap a sample to zoom into its steel wall and see its atoms and any radiation tracks.'
  },
  'nuke:ndecay': {
    title: f => (f.props?.rate != null ? 'Count-rate clock' : 'Decaying sample'),
    key: f => (f.props?.rate != null ? 'fx_ndecay_rate' : 'fx_ndecay'),
    dials: false,
    text: f => (f.props?.rate != null
      ? 'Tap "Wait" to advance the clock and watch the count rate fall on the graph, or tap "Back" to step back.'
      : 'A grid of radioactive nuclei: bright dots have not decayed yet, dark dots have (with only a few nuclei, counts would jump randomly). Tap "Wait" to advance the clock and "Back" to step back.')
  },
  'nuke:nscale': {
    title: 'Balance', dials: false,
    text: f => (f.props?.build
      ? 'Two pans on a balance that tips toward the heavier side (tilt not to scale), with mass in atomic mass units (u). Tap "Add Proton" or "Add Neutron" to load the left pan.'
      : 'Two pans on a balance that tips toward the heavier side (tilt not to scale), with mass shown in atomic mass units (u).')
  },
  'nuke:ncurve': {
    title: 'Binding-energy curve', dials: false,
    text: 'Each point is one nucleus: mass number runs across the bottom, and binding energy per nucleon runs up the side. Tap any point to inspect or select it.'
  },
  'nuke:nchain': {
    title: f => (f.props?.mode === 'chain' ? 'Control rods' : 'Chain chamber'),
    key: f => (f.props?.mode === 'chain' ? 'fx_nchain_chain' : 'fx_nchain_split'),
    dials: false,
    text: f => (f.props?.mode === 'chain'
      ? 'Choose how many of each fission\'s three neutrons the control rods absorb, then press "Fire Neutron" to watch four generations.'
      : 'A uranium-235 nucleus. Press "Fire Neutron" to send in a slow neutron and watch it split.')
  },
  'nuke:ntissue': {
    title: 'Tissue strip', dials: false,
    text: 'A strip of living cells with a source at the left end. Tap Alpha, Beta, or Gamma to compare each trail and count how many molecules it breaks.'
  },
  'nuke:nheat': {
    title: 'Atoms close-up', dials: false,
    text: 'Close-up of the sample\'s atoms (nuclei drawn ~2,000× enlarged and sped up). Watch atom motion versus nuclear decay as temperature changes.'
  },
  'nuke:nstop': {
    title: 'Shield close-up', dials: false,
    text: 'Close-up inside the shield (not to scale). Place a source and a shield on the counter to watch each particle ionize shield atoms and lose energy.'
  },
  'nuke:njoin': {
    title: 'Left pan close-up', dials: false,
    text: 'Close-up of the left pan. Load 2 protons and 2 neutrons to see a gamma ray leave when they bind into helium-4 and return when separated.'
  },
  'nuke:nnbr': {
    title: 'Nucleus close-up', dials: false,
    text: 'Close-up of the nucleus tapped on the curve (drawn shrunk so the inside shows). Watch touching neighbors and proton repulsion.'
  }
};

const PIECES = {
  'nuke:nsrc': ['Sample cards', 'Each card is one sample. Drag it into the Sample slot to test it, then drag your chosen card into the answer slot.'],
  'nuke:nshield': ['Shield cards', 'Each card is a sheet of shielding material. Drag it into the Shield slot between the sample and the counter tube.']
};

addTourText(FIXTURES, PIECES);
aliasTourKit('heat', 'nuke');
