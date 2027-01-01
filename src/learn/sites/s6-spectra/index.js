/**
 * sites/s6-spectra — Site 6 of Thornmere, Spectroscopy: mass, infrared, carbon and hydrogen spectra, how hydrogens split each other, chemical tests, whole
 * unknowns from several spectra, and the Static. Stage plan and why it is in this order: `docs/plans/thornmere-s6-spectra.md`.
 */
import { mountChamber } from '../../chamber/chamber.js';
import { stagesOf } from '../../chamber/site.js';
import '../../chamber/spectrum.js';
import '../../chamber/sketch.js';
import mass from './sections/mass.js';
import infrared from './sections/infrared.js';
import carbon from './sections/carbon.js';
import proton from './sections/proton.js';
import splitting from './sections/splitting.js';
import tests from './sections/tests.js';
import combined from './sections/combined.js';
import boss from './sections/boss.js';

export const SITE = {
  id: 's6-spectra',
  ideas: {
    molmass: 'The molecular ion stands at the mass of the whole molecule, and that mass narrows down its formula.',
    halogens: 'Chlorine and bromine each have two common isotopes, so an ion that holds one gives a pair of peaks two units apart.',
    lost: 'A molecular ion breaks where the piece that keeps the charge has the lowest energy, and the gap between peaks says what left.',
    spring: 'A bond absorbs infrared light at the rate it vibrates: faster when it is stronger, slower when its atoms are heavier.',
    groups: 'A group of atoms absorbs near the same wavenumber in every molecule, so an infrared spectrum shows which groups are there.',
    equiv: 'Atoms that a symmetry of the molecule exchanges give one signal together.',
    poor: 'A nucleus with fewer electrons around it gives a signal at a higher chemical shift.',
    areas: 'The area of a hydrogen signal is proportional to the number of hydrogens that give it.',
    place: 'The chemical shift of a hydrogen says what its carbon is joined to.',
    neighbors: 'Hydrogens with n matching hydrogens on the next carbon give a signal of n + 1 lines.',
    spacing: 'Two sets of hydrogens that split each other have the same line spacing, and its size says how they are placed.',
    color: 'A test shows a group by what it reacts with: a color goes, or a solid forms.',
    clues: 'Each test rules some structures out, and the right tests together leave one.',
    pieces: 'Each spectrum rules pieces in or out, and only a structure that agrees with all of them is left.',
    fit: 'A structure is proven when it accounts for every signal of every spectrum.'
  },
  names: [],
  sections: [mass, infrared, carbon, proton, splitting, tests, combined, boss]
};
export const meta = { stageCount: stagesOf(SITE).length };
export const mount = (container, ctx) => mountChamber(container, ctx, SITE);
