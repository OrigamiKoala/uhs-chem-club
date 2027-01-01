/**
 * kits/lode-tour.js — what the Tour says about Lodestone's instruments (unit12). Three beats per step: what it is, what to do with it, what it
 * tells you. Words only the benches have already earned; never which move solves a stage.
 */

import { addTourText, aliasTourKit } from '../tour.js';
import './heat-tour.js';

const FIXTURES = {
  'lode:dshell': {
    title: 'Energy ladder', dials: false,
    text: f => (f.props?.mode === 'remove'
      ? (f.noRun ? 'Tap or drag electron arrows off the orbital boxes until the ion reaches the target charge.' : 'Tap or drag electron arrows between boxes (or drag off to remove), then press "Test Energy" to check.')
      : f.props?.mode === 'show'
        ? 'Drop an element card on the square beside the ladder to see its orbitals.'
        : (f.noRun ? 'Each arrow is one electron; two in one box point opposite ways. Tap a box or drag arrows between boxes.' : 'Each arrow is one electron; two in one box point opposite ways. Tap a box or drag arrows between boxes, then press "Test Energy".'))
  },
  'lode:iestrip': {
    title: 'Ionization strip', dials: false,
    text: f => (f.dials?.mark
      ? 'Press "Remove an Electron" to plot each ionization energy, then tap the gap where it jumps.'
      : 'Press "Remove an Electron" to remove electrons and plot each ionization energy.')
  },
  'lode:lchoice': null,
  'lode:beaker': {
    title: 'Flask & particle view', dials: false,
    text: 'Press "Add Ammonia" to watch the solution and copper ion change, then pick what happened.'
  },
  'lode:cplx': {
    title: 'Complex viewer', dials: false,
    text: f => {
      const m = f.props?.mode;
      if (m === 'bond') return 'Press "Bond" and watch the colored electrons, then pick which electrons formed the bond.';
      if (m === 'ring6') return 'Press "Release" to watch the ligands repel apart (arrows show the repulsion), then drag the "Turn" dial to inspect the settled shape.';
      if (m === 'supply') return 'Press the "Add" button until no more ligands can bond.';
      if (m === 'cycle') return 'Tap an empty place around the ion to put a ligand there; tap it again to change which ligand it is.';
      if (f.props?.mark) return 'Drag each "Turn" dial to "Above", then tap models to select them.';
      return 'Drag the "Turn" dial to rotate the complex.';
    }
  },
  'lode:match': {
    title: 'Turn to fit', dials: false,
    text: 'Tap the dotted rings on each model to build it, then press "Turn B to Fit A" to compare them.'
  },
  'lode:spec': {
    title: 'Prism & strip', dials: false,
    text: f => (f.props?.ammonia
      ? 'Drop the vial in the mount, press "Add Ammonia", then tap a color on the strip.'
      : f.props?.tapBands
        ? 'Drop the vial in the mount, then tap the dark absorbed color on the strip.'
        : 'Drop a vial in the mount to see which colors it absorbs.')
  },
  'lode:wheel': {
    title: 'Color wheel', dials: false,
    text: f => (f.props?.tapColours
      ? 'Tap the color directly opposite the absorbed color on the wheel.'
      : 'Use the wheel to match each seen color with the absorbed color directly opposite it.')
  },
  'lode:cfield': {
    title: 'Five d orbitals', dials: false,
    text: 'Drag "Ligands" toward Bonded to see which orbitals rise in energy, then tap two orbitals to select them.'
  },
  'lode:dsplit': {
    title: 'Split d orbitals', dials: false,
    text: f => {
      const m = f.props?.mode;
      if (m === 'ruler') return 'Tap the color bar whose photon energy matches the dashed gap line.';
      if (m === 'build') return 'Each arrow is one electron. Tap orbital boxes or drag arrows between boxes to place electrons, then press "Test Energy".';
      if (m === 'fill') {
        if (f.props?.fromSlot) return 'Put a vial on the magnet balance, then press "Fill Lowest" to see how its ion\'s d electrons arrange themselves.';
        const set = [f.props?.countDial ? 'set the number of d electrons' : '', f.props?.gapDial ? 'pick a gap' : ''].filter(Boolean).join(' and ');
        return `${set ? `${set[0].toUpperCase()}${set.slice(1)}, then press` : 'Press'} "Fill Lowest" to see how the d electrons arrange themselves.`;
      }
      if (m === 'vial') return 'Drop a vial in the mount and press "Shine Light" to see if an electron can jump the gap.';
      return 'Inspect the split d orbitals.';
    }
  },
  'lode:cname': { title: 'Formulas and names', dials: false, text: 'Tap a formula to see its complex, its charge and its name.' },
  'lode:cbuild': { title: 'Complex builder', dials: false, text: 'Tap a number in each row to put that many ligands or ions on. The model changes with it.' },
  'lode:cagcl': { title: 'Silver test', dials: false, text: 'Tap a salt to read how much silver chloride it gave.' },
  'lode:clink': { title: 'Two solids', dials: false, text: 'Tap a color to see that solid\'s complex.' },
  'lode:cmirror': { title: 'Mirror image', dials: false, text: 'Choose a complex, then tap "Turned to fit" to turn its mirror image as close to it as it will go.' },
  'lode:cform': { title: 'Three pairs', dials: false, text: 'For each pair, tap whether its two ligands stand opposite or side by side.' },
  'lode:ctest': { title: 'Two salts', dials: false, text: 'Tap a solution to add it to both beakers.' },
  'lode:shades': { title: 'Chromium solutions', dials: false, text: 'Tap a ligand to see the solution and the light it takes out.' },
  'lode:burned': { title: 'Three samples', dials: false, text: 'Read the light each sample absorbs.' },
  'lode:fourcorner': { title: 'One d orbital', dials: false, text: 'Tap an orbital to see where its lobes point among the ligands.' },
  'lode:deight': { title: 'Energy levels', dials: false, text: 'Tap a complex to see the levels of its d orbitals.' },
  'lode:groupgap': { title: 'Down a group', dials: false, text: 'The bars show the gap for three metals of one group. The table shows three chlorides.' },
  'lode:eighteen': { title: 'Metals and CO', dials: false, text: 'Tap a metal to see how many electrons it brings and how many CO it holds.' },
  'lode:shrink': { title: 'The row before hafnium', dials: false, text: 'Tap an element to move along the curve.' },
  'lode:lodelead': null,
  'lode:magnet': {
    title: 'Magnet balance', dials: false,
    text: 'Drag a vial into the mount between the poles and press "Switch On" to measure its magnetic attraction.'
  }
};

const PIECES = {
  'lode:vial': ['Sample vials', 'Drag a vial into a mount to test it.'],
  'lode:elem': ['Element cards', 'Drag a card onto the square beside the ladder to see its electrons.']
};

addTourText(FIXTURES, PIECES);
aliasTourKit('heat', 'lode');
