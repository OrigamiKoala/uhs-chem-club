/**
 * kits/solid-claims.js — which bench pictures are atoms and molecules, stood up as balls and sticks at `3D On` (`table/solids.js`).
 *
 * Every world from Ligar (unit03) to Cinder Halo (unit14). Tallow and Lanternfall are left as they are (`solids.js` `SKIP_WORLDS`).
 * Left flat on purpose: notation (Ligar's Lewis slate, skeletal formulas, formula and symbol cards), graph markers, lamps, gauges and
 * glass. `build: false` strips the flat atoms where the kit's own dress already stands them up (Teeter's crowds, the heat kit's well).
 * Sizes are table units; `bonds: 'none'` for crowds, so a track or a wire crossing two particles is never read as a bond.
 */

import { claimSolids } from '../solids.js';
import { outsideWindows } from './vessel-drive.js';
import { CELL_GLASS_KINDS } from './cell-vessels.js';

const CROWD = { bonds: 'none' };
const MOVING = { bonds: 'none', live: true };

// Ligar: the atoms and ions as pieces, the two atoms in a bond's energy well, the hybrid model's molecule.
claimSolids('atoms', { pieces: { atom: {}, ion: {} } });
claimSolids('bonds', { fixtures: { wells: { minR: 1.5 } }, pieces: { atom: {}, ion: {} } });
claimSolids('domain', { fixtures: { twist: {} } });

// Ember Reach and Mirrowen: the energy well's two atoms already stand up in the kit's dress; the particle cards and samples.
// `build: false` on Mirrowen's window, flask, heating cup and cooler: glassware with the molecules inside stands there (`matter-vessels.js`).
claimSolids('heat', { fixtures: { well: { minR: 2, build: false } }, pieces: { shift: CROWD } });
claimSolids('matter', {
  fixtures: {
    well: { minR: 2, build: false },
    press: { live: true, minR: 0.2, maxR: 2.0, bonds: 'none' },
    window: { live: true, minR: 0.15, maxR: 3.5, build: false },
    probe: { live: true, minR: 0.15, maxR: 3.5 },
    vapour: { live: true, minR: 0.2, maxR: 2.2, bonds: 'none', build: false },
    solidtest: { live: true, minR: 0.15, maxR: 3.0 },
    heatcurve: { live: true, minR: 0.15, maxR: 2.5, build: false },
    cooler: { live: true, minR: 0.15, maxR: 2.5, build: false },
    flask: { live: true, minR: 0.28, maxR: 2.5, bonds: 'lines' },
    mlead: { live: true, minR: 0.15, maxR: 3.0 },
    cell: { live: true, minR: 0.15, maxR: 2.5 }
  },
  pieces: {
    mol: { minR: 0.15, maxR: 3.8 },
    liquid: { minR: 0.15, maxR: 3.8 },
    pack: { minR: 0.15, maxR: 3.0 },
    pbox: { minR: 0.15, maxR: 3.0 },
    solid: { minR: 0.15, maxR: 3.0 },
    jar: { minR: 0.15, maxR: 3.0 },
    sample: CROWD,
    smp: CROWD
  }
});

// Kettle: equation windows (space-filling molecules), ion pots, reaction and titration windows, ion pieces and chips.
claimSolids('pot', {
  fixtures: {
    eqwindow: { minR: 0.2, bonds: 'touch', live: true },
    kwindow: { minR: 0.15, bonds: 'touch', live: true },
    ionpot: { bonds: 'none', build: false },
    changepot: MOVING,
    reactor: { bonds: 'none', build: false },
    titrator: MOVING
  },
  pieces: { ionchip: {} }
});
// Heap atoms are built directly as clean floating 3D spheres by `heap.js` `piece3d` (no card underneath, no Bohr electrons).

// Teeter: every crowd already stands up as spheres (`pans-3d.js`); the flat dots under them go.
const PANS = { minR: 0.1, bonds: 'none', build: false };
claimSolids('pans', { fixtures: Object.fromEntries(['pan', 'clip', 'beaker', 'vessel', 'vsl', 'kbars', 'kcheck', 'qk'].map(k => [k, PANS])) });

// Brinewire: ions and atoms in the half-cells, the dip dishes, the galvanic cell and the load run.
// The ions inside the beakers of the dip rack, galvanic cell, redox beaker and load run stand in glass (`cell-vessels.js`); the rest stand here.
const BEAKERS = new Set(CELL_GLASS_KINDS);
claimSolids('cell', { fixtures: Object.fromEntries(['celldip', 'cellgalv', 'cellloadrun', 'cellredox', 'cellscene', 'cellboard'].map(k => [k, BEAKERS.has(k) ? { ...MOVING, keepAt: outsideWindows } : MOVING])) });

// Lodestone: the complex in its beaker, the complex builder, the ligands closing in on the field, the lead clips.
claimSolids('lode', {
  fixtures: { beaker: { live: true }, cplx: { live: true }, lodelead: { live: true } }
});

// Thornmere: the builder's molecule, the molecule windows, the lead clips, and the test rig's molecule windows (the bromine test, the pH
// test, the approach test, the reaction viewer). minR keeps electron dots flat on the plate while atoms stand up as 3D spheres. The heat
// test, the twist rig and the mirror rig stand their own models up in space (`thorn-heat-3d.js`, `thorn-model-3d.js`).
const TEST_WINDOWS = new Set(['bromine', 'ph', 'reach', 'react']);
claimSolids('thorn', { fixtures: { tbuild: { minR: 1.2 }, tmol: { live: true, minR: 0.9 }, tlead: { live: true, minR: 0.45 }, ttest: { live: true, minR: 0.9, when: f => TEST_WINDOWS.has(f?.props?.test) } } });

// Cinder Halo: the decaying sample's atoms, the chain's nuclei and neutrons, a nucleus's nucleons, the balance's loads, the broken molecules.
claimSolids('nuke', { fixtures: Object.fromEntries(['ndecay', 'nchain', 'nnuc', 'nscale', 'ntissue'].map(k => [k, { ...MOVING, minR: 0.3 }])) });
