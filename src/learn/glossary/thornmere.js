/**
 * glossary/thornmere.js — the words of Thornmere (unit13, organic chemistry), site by site. Each site keeps its own list in
 * `src/learn/sites/<id>/terms.js` and is joined on here, so a site can use every word an earlier site taught.
 *
 * A term: { id, term, gloss, quest: '<site id>', stage: <1-based stage whose briefing or reward first uses it>, re }. One gloss per word,
 * at its first use. Thornmere uses the real words of organic chemistry (nucleophile, leaving group, carbocation, enolate).
 */

import { S1_TERMS } from '../sites/s1-basics/terms.js';
import { S2_TERMS } from '../sites/s2-nucleophiles/terms.js';
import { S3_TERMS } from '../sites/s3-groups/terms.js';
import { S4_TERMS } from '../sites/s4-stereo/terms.js';
import { S5_TERMS } from '../sites/s5-rings/terms.js';
import { S6_TERMS } from '../sites/s6-spectra/terms.js';
import { S7_TERMS } from '../sites/s7-biochem/terms.js';

export const QUESTS = ['s1-basics', 's2-nucleophiles', 's3-groups', 's4-stereo', 's5-rings', 's6-spectra', 's7-biochem', 'boss-carapace'];

/** One line per site as it is built: `...S1_TERMS`. */
export const TERMS = [...S1_TERMS, ...S2_TERMS, ...S3_TERMS, ...S4_TERMS, ...S5_TERMS, ...S6_TERMS, ...S7_TERMS];

/**
 * The big names each site must teach, by section: what chemists call the groups, ions and reactions a student goes on using. Each is a term in
 * the site's `terms.js`, taught in that section or an earlier one. Names of single molecules are a different matter: those stay rare (`tools/lib/site-rules.mjs`).
 */
export const BIG_NAMES = {
  's1-basics': {
    'bonds': ['lone pair', 'formal charge'],
    'skeletons': ['isomer', 'alcohol'],
    'shapes': ['sigma bond', 'pi bond', 'hybridization'],
    'polarity': ['electronegativity', 'carbonyl'],
    'resonance': ['curved arrow', 'resonance'],
    'acids': ['conjugate base', 'carboxylic acid', 'amine']
  },
  's2-nucleophiles': {
    'partners': ['nucleophile', 'electrophile'],
    'sn2': ['SN2', 'inversion'],
    'leaving': ['leaving group', 'protic', 'aprotic'],
    'sn1': ['SN1', 'carbocation'],
    'elimination': ['alkene', 'E2', 'E1']
  },
  's3-groups': {
    'families': ['aldehyde', 'ketone', 'ether'],
    'names': ['nitrile', 'anhydride', 'thiol'],
    'carbonyls': ['Grignard reagent', 'acetal', 'imine'],
    'acyl': ['ester', 'amide', 'acid chloride'],
    'redox': ['oxidation', 'reduction', 'hydride'],
    'enolates': ['enolate', 'aldol reaction', 'Claisen condensation'],
    'nextcarbon': ['enol', 'Michael addition', 'Wittig reaction'],
    'selective': ['chemoselectivity', 'protecting group']
  },
  's4-stereo': {
    'mirrors': ['chiral', 'stereocenter', 'enantiomer'],
    'several': ['diastereomer', 'meso compound', 'cis and trans'],
    'rotation': ['conformation', 'E and Z'],
    'ends': ['regioselectivity', 'Markovnikov\'s rule', 'hydroboration'],
    'radicals': ['radical', 'homolysis'],
    'control': ['kinetic product', 'thermodynamic product'],
    'faces': ['syn', 'anti', 'epoxide'],
    'cutting': ['alkyne', 'ozonolysis']
  },
  's5-rings': {
    'strain': ['axial', 'equatorial'],
    'aromatic': ['aromatic', 'benzene'],
    'nitrogen': ['phenol', 'extraction'],
    'eas': ['electrophilic aromatic substitution', 'Friedel–Crafts reaction'],
    'directing': ['ortho', 'meta', 'para'],
    'diels-alder': ['diene', 'dienophile', 'Diels–Alder reaction']
  },
  's6-spectra': {
    'mass': ['molecular ion', 'fragment'],
    'infrared': ['wavenumber'],
    'carbon': ['NMR', 'chemical shift'],
    'proton': ['integration'],
    'splitting': ['splitting', 'coupling constant'],
    'tests': ['Tollens\' reagent']
  },
  's7-biochem': {
    'amino': ['amino acid', 'side chain', 'isoelectric point'],
    'peptides': ['peptide bond', 'alpha helix', 'beta sheet'],
    'sugars': ['Fischer projection', 'anomer', 'glycosidic bond'],
    'lipids': ['triglyceride', 'phospholipid', 'bilayer'],
    'enzymes': ['active site', 'inhibitor'],
    'nucleic': ['nucleotide', 'base pair'],
    'polymers': ['monomer', 'polymer', 'cross-link']
  }
};

/** Words no stage may print: stand-ins for real terms, and motives given to atoms. */
export const BANNED = [
  { re: /\bbackbones?\b/i, use: 'chain', why: 'stand-in word', except: ['s7-biochem'] },
  { re: /\bsticks?\b/i, use: 'bond', why: 'stand-in word' },
  { re: /\barms?\b/i, use: 'bond / group', why: 'stand-in word' },
  { re: /\brecipes?\b/i, use: 'formula', why: 'stand-in word' },
  { re: /\bsticky\b/i, use: 'attraction', why: 'vague word' },
  { re: /\b(red|blue) (giver|receiver|core|scaffold)s?\b/i, use: 'nucleophile / electrophile', why: 'stand-in word' },
  { re: /\bwants?\b/i, use: 'attraction / lower energy', why: 'anthropomorphic motive' },
  { re: /\blikes\b/i, use: 'is attracted to', why: 'anthropomorphic motive' },
  { re: /\bprefers?\b/i, use: 'lower energy / faster', why: 'anthropomorphic motive' },
  { re: /\bhappy\b/i, use: 'lower energy', why: 'anthropomorphic motive' },
  { re: /\b(jar|pot)s?\b/i, use: 'flask or vessel', why: 'stand-in word' },
  { re: /\bpour(s|ed|ing)?\b/i, use: 'add, transfer, or dispense', why: 'vague word' },
  { re: /\b(feed|feeds|fed)\b/i, use: 'reactant, reagent, or supply', why: 'stand-in word' }
];

/** Recaps a stage offers (`engine/primers.js`), keyed `<site id>:<stage>`: 'fourbonds', 'imforces', 'acidbase', 'pairmove'. */
export const NEEDS = {
  's1-basics:1': ['fourbonds'],
  's1-basics:2': ['fourbonds'],
  's1-basics:3': ['fourbonds'],
  's1-basics:30': ['imforces'],
  's1-basics:31': ['imforces'],
  's1-basics:32': ['imforces']
};
