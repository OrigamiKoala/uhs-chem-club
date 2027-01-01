/**
 * engine/thermodata-cycle.js — the figures of Ember Reach's optional bench q9-lattice (Building a Crystal). Pure: no drawing, no state.
 *
 * WHERE THE NUMBERS COME FROM. Enthalpies in kJ a mole at 298 K, rounded as a data book prints them (CRC Handbook). Lattice energy is the
 * change when gas ions come together as the solid, so it is negative. Magnesium's three chlorides use Kapustinskii's lattice energies for the
 * two that are never made. Hydration enthalpies are for the pair of ions together with a chloride of −371. Entropies of solution are measured.
 * Butane into water is from Tanford's *The Hydrophobic Effect*: ΔH −3.3 kJ and ΔS −96 J/K a mole.
 */

export const NACL = Object.freeze({ steps: [
  { say: '$\\ce{Na(s) -> Na(g)}$', dH: 107 }, { say: '$\\frac{1}{2}\\ce{Cl2(g) -> Cl(g)}$', dH: 122 }, { say: '$\\ce{Na(g) -> Na+(g) + e-}$', dH: 496 }, { say: '$\\ce{Cl(g) + e- -> Cl-(g)}$', dH: -349 }
], Hf: -411 });
export const NACL_IONS = NACL.steps.reduce((a, s) => a + s.dH, 0);
export const NACL_LATTICE = NACL.Hf - NACL_IONS;

export const KBR = Object.freeze({ sub: 89, atom: 112, ion: 419, lattice: -689, Hf: -394 });
export const KBR_EA = KBR.Hf - KBR.sub - KBR.atom - KBR.ion - KBR.lattice;

export const MG = Object.freeze([1, 2, 3].map(z => {
  const pull = [738, 1451, 7733].slice(0, z).reduce((a, b) => a + b, 0); const lattice = [-753, -2526, -5440][z - 1];
  return { z, f: ['MgCl', 'MgCl2', 'MgCl3'][z - 1], atoms: 148 + 122 * z, pull, gain: -349 * z, lattice, sum: 148 + 122 * z + pull - 349 * z + lattice };
}));

export const METHANE = Object.freeze({ C: 717, H: 218, Hf: -75 });
export const METHANE_APART = METHANE.C + 4 * METHANE.H - METHANE.Hf;
export const CH_BOND = METHANE_APART / 4;

export const DISSOLVE = Object.freeze([{ id: 'nacl', f: 'NaCl', ion: 'Na+', lattice: -787, metal: -412, cl: -371 }, { id: 'licl', f: 'LiCl', ion: 'Li+', lattice: -853, metal: -519, cl: -371 }]);
export const solutionH = s => -s.lattice + s.metal + s.cl;

export const ORDER = Object.freeze([
  { f: 'KCl', ion: 'K+', z: '1+', r: 138, held: 2, dS: 76 }, { f: 'NaCl', ion: 'Na+', z: '1+', r: 102, held: 4, dS: 43 }, { f: 'MgCl2', ion: 'Mg2+', z: '2+', r: 72, held: 12, dS: -115 }
]);

export const OIL = Object.freeze({ dH: -3.3, dS: -96, T: 298 });
export const OIL_TS = (OIL.T * OIL.dS) / 1000;
export const OIL_G = OIL.dH - OIL_TS;
