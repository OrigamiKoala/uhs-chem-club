/**
 * site-rules.mjs — Two rules every Thornmere site is held to (`verify:chamber`, `docs/plans/thornmere-mega-world.md` section 3).
 *
 *   practice  few ideas, each worked several times on different molecules, and again in a later section. No stage is a copy of another.
 *   names     the big names (enolate, carbocation, ketone) are all taught, up to three new terms a section (four if it has more than ten stages). Single molecules are drawn, and the few
 *             that get a name come one at a time and are then used. One section is about names themselves (`naming: true`) and may use any, and so may one stage that
 *             starts from a name (`naming` on the stage).
 */
import { fingerprint, neighbours } from '../../src/learn/chamber/chem.js';
import { molecule } from '../../src/learn/chamber/scene.js';
import { volume } from '../../src/learn/chamber/shape.js';
import { stripMath } from '../../src/ui/math-strip.js';

export const LIMITS = { workedAtLeast: 3, newTermsPerSection: 3, newNamesPerSection: 1, namesPerStage: 1, nameUsedIn: 3 };

/** A molecule told apart from every other, mirror forms and E/Z forms included, however its SMILES is written. */
export function moleculeKey(spec) {
  const { g, p } = molecule(spec); const cls = g.atoms.map(A => fingerprint(g, { sites: [A.id] })); const at = n => [p[n * 3], p[n * 3 + 1], p[n * 3 + 2]];
  const ranked = (n, but = -1) => neighbours(g, n).filter(k => k !== but).sort((a, b) => (cls[a] < cls[b] ? -1 : cls[a] > cls[b] ? 1 : 0)); const distinct = ks => new Set(ks.map(k => cls[k])).size === ks.length; const out = [];
  g.atoms.forEach((A, n) => { if (!A.chir) return; const ks = ranked(n); if (distinct(ks)) out.push(`${cls[n]}${volume(p, ks) > 0 ? '+' : '-'}`); });
  for (const b of g.bonds.filter(k => k.order === 2)) {
    const x = ranked(b.a, b.b); const y = ranked(b.b, b.a); if (x.length !== 2 || y.length !== 2 || !distinct(x) || !distinct(y)) continue;
    const A = at(b.a); const B = at(b.b); const axis = B.map((v, d) => v - A[d]); const L = axis.reduce((s, v) => s + v * v, 0);
    const off = (n, o) => { const v = at(n).map((c, d) => c - o[d]); const k = v.reduce((s, c, d) => s + c * axis[d], 0) / L; return v.map((c, d) => c - k * axis[d]); };
    const u = off(x[0], A); const w = off(y[0], B); out.push(`${[cls[b.a], cls[b.b]].sort().join('=')}${u.reduce((s, v, d) => s + v * w[d], 0) > 0 ? 'same' : 'across'}`);
  }
  return `${fingerprint(g)}|${out.sort().join('|')}`;
}
const molsKey = mols => Object.values(mols || {}).map(moleculeKey).sort().join(' + ');
/** What a stage is about: its molecules, or everything but its words when it has none. */
const matterOf = s => { if (s.mols && Object.keys(s.mols).length) return molsKey(s.mols); const { title, prompt, hints, reward, misses, slips, lead, idea, sectionIndex, sectionId, inSection, n, ...rest } = s; return JSON.stringify(rest); };

/** `stages` is `stagesOf(SITE)`. Returns what breaks the practice rule. */
export function practiceFaults(SITE, stages) {
  const out = []; const ideas = SITE.ideas || {}; const met = new Map(); const seen = new Map(); let last = null;
  const name = s => `${s.sectionId} ${s.inSection + 1}`; const boss = s => s.sectionIndex === SITE.sections.length - 1;
  if (!Object.keys(ideas).length) return ['the site lists no ideas'];
  for (const s of stages) {
    if (!ideas[s.idea]) { out.push(`${name(s)}: idea "${s.idea}" is not in the site's ideas`); continue; }
    if (!met.has(s.idea)) { if (boss(s)) out.push(`${name(s)}: the boss brings in a new idea, "${s.idea}"`); met.set(s.idea, { section: s.sectionIndex, count: 0 }); }
    met.get(s.idea).count++;
    const what = matterOf(s); const key = `${s.idea}: ${what}`; if (seen.has(key)) out.push(`${name(s)}: same idea and same molecules as ${seen.get(key)}`); else seen.set(key, name(s));
    if (last && last.what === what) out.push(`${name(s)}: same molecules as the stage before it`); last = { what };
  }
  for (const id of Object.keys(ideas)) { const n = met.get(id)?.count || 0; if (n < LIMITS.workedAtLeast) out.push(`idea "${id}" is worked in ${n} stage${n === 1 ? '' : 's'}; ${LIMITS.workedAtLeast} at the least`); }
  SITE.sections.forEach((sec, k) => { if (k && k < SITE.sections.length - 1 && !stages.some(s => s.sectionIndex === k && met.get(s.idea)?.section < k)) out.push(`section ${sec.id} brings back no idea from an earlier section`); });
  return out;
}

/** A word built as organic names are: a chain, ring or acid root with a compound's or a group's ending. */
const NAME = /\b(?:[\dNORSEZ][\d,NORSEZ']*-|(?:tert|sec|iso|neo|cis|trans|ortho|meta|para)-)*[a-z]*(?:meth|eth|prop|but|pent|hex|hept|oct|benz|phen|tolu|xyl|naphth|cycl|acet|form|glyc|gluc|fruct|pyr|fur|male|malon)[a-z]*(?:ane|ene|yne|anol|enol|ol|al|one|oate|ate|amine|amide|imide|ide|nitrile|oic|ic|yl|ine|ose|an|oxy|oxide)s?\b/gi;
const PLAIN = /^(?:formal|format|proportional|propose|hexagonal|pentagonal|octahedral|pyramidal|\w*cyclic|formulate|propagate)s?$/i;
export const namesIn = text => [...String(text).replace(/\$[^$]*\$/g, ' ').matchAll(NAME)].map(m => m[0].toLowerCase()).filter(w => !PLAIN.test(w));

/**
 * `texts(stage)` gives a stage's printed strings, `terms` every glossary term up to this site, `known` the molecule names taught by earlier
 * sites. Returns what breaks the names rule.
 */
export function nameFaults(SITE, stages, texts, { terms = [], known = [], big = {} } = {}) {
  const out = []; const mine = (SITE.names || []).map(n => n.toLowerCase()); const first = new Map(); const used = new Map(); const name = s => `${s.sectionId} ${s.inSection + 1}`;
  const single = w => (mine.includes(w) || known.includes(w) ? w : w.replace(/s$/, ''));
  for (const s of stages) {
    if (SITE.sections[s.sectionIndex]?.naming || s.naming) continue;
    const here = new Set();
    // A term of several words (carboxylic acid) is one word that was taught, so it is taken out whole.
    for (const t of texts(s)) for (const w0 of namesIn(terms.reduce((x, k) => x.replace(new RegExp(k.re.source, k.re.flags.includes('g') ? k.re.flags : `${k.re.flags}g`), ' '), t))) {
      const w = single(w0); if (terms.some(k => new RegExp(k.re.source, k.re.flags.replace('g', '')).test(w))) continue; here.add(w);
      if (!mine.includes(w) && !known.includes(w)) out.push(`${name(s)}: names a molecule or group the student was never taught, "${w}". Draw it, or say where it is`);
      else if (mine.includes(w) && !first.has(w)) { first.set(w, s); const card = (s.lead || []).some(c => c.mols && namesIn(c.text).map(single).includes(w)); if (!card) out.push(`${name(s)}: "${w}" is first used off a lead card with its drawing`); }
    }
    here.forEach(w => used.set(w, (used.get(w) || 0) + 1)); if (here.size > LIMITS.namesPerStage) out.push(`${name(s)}: ${here.size} molecule names (${[...here].join(', ')}); ${LIMITS.namesPerStage} at the most`);
  }
  for (const [sec, list] of Object.entries(big)) for (const w of list) {
    const k = SITE.sections.findIndex(x => x.id === sec); const t = terms.find(x => stripMath(x.term).toLowerCase() === w.toLowerCase());
    if (!t) out.push(`the big name "${w}" is in no terms.js`); else if (t.quest === SITE.id && stages[t.stage - 1]?.sectionIndex > k) out.push(`the big name "${w}" is taught after section ${sec}`);
  }
  for (const w of mine) if ((used.get(w) || 0) < LIMITS.nameUsedIn) out.push(`"${w}" is taught and used in ${used.get(w) || 0} stages; a name used in fewer than ${LIMITS.nameUsedIn} is not worth learning`);
  SITE.sections.forEach((sec, k) => {
    const names = [...first.values()].filter(s => s.sectionIndex === k).length; if (names > LIMITS.newNamesPerSection) out.push(`section ${sec.id} teaches ${names} molecule names; ${LIMITS.newNamesPerSection} at the most`);
    const words = terms.filter(t => t.quest === SITE.id && stages[t.stage - 1]?.sectionIndex === k).length; const most = LIMITS.newTermsPerSection + (sec.stages.length > 10 ? 1 : 0); if (words > most) out.push(`section ${sec.id} brings in ${words} new terms; ${most} at the most`);
  });
  return out;
}
