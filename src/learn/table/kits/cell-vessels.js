/**
 * kits/cell-vessels.js — Brinewire's beakers at `3D On` (the 3D reaction kit in driven mode, `vessel-drive.js`).
 *
 * The dip rack, the galvanic cell, the redox beaker and the load run each draw their beakers as dark panels with the ions in them. Their
 * dresses were low glass walls round those panels; now each panel is a glass beaker of solution with the same ions at the same places,
 * now in depth too: a dot in a metal ion's ink is that ion (Cu²⁺, Zn²⁺, Ag⁺ ...), any other dot (a metal atom of a coat) a ball of its ink.
 * The legends and everything outside the beakers keep the claim's balls (`solid-claims.js` `keepAt`). The mechanism view (`cellscene`) is
 * already glass, liquid, strips and ions in 3D and is left as it is.
 */

import { fixtureHandler } from './cell-registry.js';
import { drivenDress } from './vessel-drive.js';
import { ION_INK } from './cell-dip.js';
import { speciesKey } from '../../engine/molecules3d.js';

const ION = { cu: 'Cu 2+', fe: 'Fe 2+', zn: 'Zn 2+', mg: 'Mg 2+', ag: 'Ag+', pb: 'Pb 2+', ni: 'Ni 2+' };
const BY_INK = new Map(Object.entries(ION_INK).map(([m, ink]) => [ink.toLowerCase(), speciesKey(ION[m])]));
const species = d => BY_INK.get(String(d.color).toLowerCase()) || null;

export const CELL_GLASS_KINDS = ['cellgalv', 'cellredox', 'cellloadrun'];

const glass = drivenDress({
  windows: (f, state, found) => found
    .filter(w => !(f.kind === 'cellloadrun' && f.props.plot && w.x >= f.props.plot.x0 - 4))
    .map(w => ({
      ...w, view: 'side', shape: 'beaker', depth: Math.min(w.w, w.h), height: Math.min(w.h, 14), liquid: { level: 0.8, tint: '#5f7f90' }, species, spin: () => 0.5
    }))
});

for (const kind of CELL_GLASS_KINDS) {
  const h = fixtureHandler(kind);
  if (h) h.dress3d = glass;
}
