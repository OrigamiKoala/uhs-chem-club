/**
 * tour.js — what the Tour says about the table in front of the player.
 *
 * The Tour is a how-to: one step per instrument or kind of piece that is on THIS stage's table. Each step is written for a
 * student who has never seen the tool, in the same three beats: WHAT IT IS (what you can see on the table), WHAT TO DO WITH IT
 * (the exact drag, tap or key), and WHAT IT TELLS YOU (what you will see happen). Plain everyday words, short sentences, and no
 * word the quest has not earned. It explains how a tool works and how to answer with it, and never which move solves the stage
 * (principle 2).
 *
 * Pure: it reads a table state (`createTable`) and returns `[{flag, name, desc}]`. `flag` is the once-only key for a step
 * (`tour_<kit>_<what>`), so a bare Tour call shows only what this player has not met and `force` replays all of it. A kind with no
 * text of its own still gets a step built from its label, its key and its dials, so no tool is ever left unexplained; `verify:table`
 * fails on a tool the Tour does not mention.
 */

// LIGAR (unit03): the steps for Ligar's own instruments and pieces live in their own file, asked first.
import { ligarFixture, ligarPiece, ligarSkip, LIGAR_KITS } from './tour-ligar.js';
import { LANTERNFALL_TOUR } from './tour-lanternfall.js';
import { demoFor } from './tour-demo.js';

/** What a dial does, by its label. */
const DIAL = {
  Power: 'The "Power" dial sets how much the microscope magnifies: a higher power shows a smaller part of the sample, larger.',
  Fulcrum: 'The "Pivot" dial slides the balance point along the ruler. The beam lies flat when the mass on both sides balances.',
  Bin: 'The "Channel" dial selects which channel to inspect.',
  'Heavy atoms': 'The "Heavy atoms" dial sets how many of the atoms are the heavier kind; the rest are the lighter kind.',
  Protons: 'The "Protons" dial sets the number of protons you think the unmeasured card has.',
  Moles: 'The "Moles" dial is where you enter the number you worked out.'
};

/**
 * An instrument, by `kind` (a kit may override with `kit:kind`). `{run}` is the fixture's own key; `{item}` names what goes in it.
 * `dials: false` means the text already covers the fixture's dials.
 */
const FIXTURE = {
  scope: { title: 'Microscope & Power', dials: false, text: 'The microscope magnifies whatever sample well it sits on. Drag it onto a sample well, then turn "Power" to zoom. Each step up zooms in closer on a smaller spot.' },
  reader: { title: 'Balance', text: 'The balance measures the mass of a single atom. Drag an atom into its slot. The number it shows is the mass of that one atom.' },
  beam: { title: 'Beam & detectors', text: 'The beam fires fast particles at a thin foil, and the detectors around it count where each one lands. Press "{run}" to fire a burst. The Ahead, Side and Back counts say how many went straight on, were nudged aside, or bounced back.' },
  field: { title: 'Charged plates', text: 'Two charged plates, $+$ on one side and $-$ on the other. Drag particles onto the bed between them, then press "{run}". Watch which particles are pulled sideways and which go straight.' },
  needle: {
    title: 'Charge meter',
    text: (f, t) => (Object.values(t.pieces || {}).some(p => p.kind === 'ion')
      ? 'The charge meter adds up the charges of every ion card on the pad. A reading of zero means the charges cancel.'
      : 'The charge meter adds up every charge on the atom: $+1$ for each proton, $-1$ for each electron. Watch it as you add or take away particles. A reading of zero means the charges cancel.')
  },
  mass: { title: 'Mass counter', text: 'The mass counter counts 1 for each proton and each neutron; electrons are too light to count. Watch it as you add particles to the middle. Its reading is the total of protons and neutrons.' },
  tester: { title: 'Electron transfer test', text: 'The test brings a partner atom up to the {item} in its slot and shows what happens to the outer shell. Drag a {item} into the slot, then press "{run}". Watch whether an electron leaves the outer shell, joins it, or neither.' },
  'cards:tester': { title: 'Electron transfer test', text: 'The test brings a partner atom up to the element on the card in its slot. Drag a card into the slot, then press "{run}". Watch whether an electron leaves the outer shell, joins it, or neither.' },
  stamp: { title: 'Charge probe', dials: false, text: 'Set the "Protons" dial for the unmeasured card.' },
  assay: {
    title: 'Mass spectrometer',
    text: (f) => (f.dials?.pivot
      ? 'The mass spectrometer sorts a sample\'s atoms by mass and counts how many land at each mass. Drag a sample into the inlet, press "{run}", then slide "Pivot" until the beam lies level.'
      : 'The mass spectrometer sorts a sample\'s atoms by mass and counts how many land at each mass. Drag a sample into the inlet, then press "{run}". Each bar is one mass, and its height is how many atoms had it.')
  },
  coder: { title: 'Element analyzer', dials: false, text: 'Pick a "Channel", then press "{run}" to read its element.' },
  balance: { title: 'Balance', text: 'Two pans on one beam. Drag items onto the pans. The beam lies level when both pans hold the same mass and dips on the heavier side.' },
  scale: { title: 'Balance', text: 'The balance measures the mass of whatever is on its pan. Drag an item onto the pan. The number is its mass.' },
  mixer: { title: 'Mix', text: 'A pan holding two kinds of atom, one heavier than the other. Change the mix with its dial. The total mass on the pan changes with how many are the heavier kind.' },
  spectrum: { title: 'Mass spectrum', dials: false, text: 'The spectrometer\'s count drawn as bars: mass along the bottom, percent of the atoms up the side. A tall bar means many of the atoms have that mass.' },
  tally: { title: 'Tally', dials: false, text: 'Set the "Moles" dial to your answer.' },
  sizes: { title: 'Atoms to one scale', dials: false, text: 'Each circle is an atom drawn at its measured radius, with a ring for each electron shell. The dashed circle is drawn at the radius on your dial, so you can compare it with the others.' }
};

/** A kind of piece, by `kind`: [title, text, optional (table) => extra sentence]. Only tool-like pieces get a step. */
const PIECE = {
  dish: ['Sample wells', 'Each sample well holds one sample. Drag the microscope onto a sample well to look inside it.'],
  lens: ['Microscope', 'The microscope magnifies the sample well it sits on. Drag it onto a sample well, then turn its power up.'],
  cutter: ['Break bonds', 'This tool breaks every bond in the sample well it is laid on. Drag it onto a sample well. Compare the picture before and after to see what came apart.'],
  atom: ['Atoms', (p, t) => (t.fixtures?.reader ? 'Loose atoms to weigh and sort. Drag an atom into the balance slot to measure its mass, then place it in a tray.' : 'Loose atoms to build with. Drag one atom onto another to join them with a bond; tap a bond to break it.')],
  proton: ['Particles', 'Loose particles from the trays. Drag a particle onto the atom to add it, or off the atom to take it away. Watch the meters change as you do.'],
  neutron: null,
  electron: null,
  nucleus: ['Nucleus', 'The nucleus sits in the middle of the atom. Each + sphere in it is a proton.'],
  specimen: ['Atom samples', 'Atoms to sort. Drag each sample into the tray that matches it.'],
  speck: ['Particles', 'Particles taken out of a nucleus. Test them between the plates, then drag each one into the tray it belongs in.'],
  model: null,
  detector: ['Detectors', 'A detector counts every particle that lands on it.'],
  ion: ['Ion cards', 'Each card is one ion, with its charge printed on it. Drag cards onto the pad. The pad\'s meter adds the charges of every card on it.'],
  element: ['Element cards', (p, t) => (Object.values(t.pieces || {}).some(q => (q.props?.hide || []).includes('z')) ? 'Each card is one element: its symbol and its outer-shell electrons as dots. Drag a card to move it.' : 'Each card is one element: its symbol, its atomic number (the number of protons), its listed mass, and its outer-shell electrons as dots. Drag a card to move it.')],
  sample: ['Samples', 'Samples to test. Drag a sample into the inlet to run it.'],
  crate: ['Samples', 'Sealed samples of one substance, named on the label. Drag a sample onto a pan or the balance to measure its mass.'],
  token: null,
  /* ---- LIGAR (unit03) ---- */
  guess: null
};

/** Tool keys the table can carry on its foot dock. */
const TOOL = {
  straightedge: ['Straightedge', 'Press "Straightedge" to extend a straight line through your recorded points and see where it crosses zero.']
};

/**
 * A kit's own words (`registerTour`), kept apart from the shared tables above so a world's tour text lives with its kit and never
 * edits another world's. Keys are `<kit>:<kind>` for an instrument or a piece and `<kit>:<dial label>` for a dial.
 */
const EXTRA = { fixtures: {}, pieces: {}, dials: {} };
export function registerTour(kitId, { fixtures = {}, pieces = {}, dials = {} } = {}) {
  for (const [k, v] of Object.entries(fixtures)) EXTRA.fixtures[`${kitId}:${k}`] = v;
  for (const [k, v] of Object.entries(pieces)) EXTRA.pieces[`${kitId}:${k}`] = v;
  for (const [k, v] of Object.entries(dials)) EXTRA.dials[`${kitId}:${k}`] = v;
}
/* ---- LIGAR (unit03): what the Tour adds for the pieces of Ligar's benches ---- */

/** What the dots and rings on an atom's face mean, once a stage shows them (Ligar's atom benches). */
const ligarAtomSentence = t => (t.opts?.shells
  ? ' The dots around an atom\'s rim are the electrons on its outer shell, and a ring lights when that shell is full.'
    + (t.opts.charges === false ? '' : ' After a join, a + or − on an atom\'s face is the charge it carries.')
    + (t.opts.pull ? ' The number under the symbol is how hard the atom pulls on electrons it shares.' : '')
  : '');

/** The slot a guess goes in: only your guess, never marked right or wrong, and the next bench tests it. */
const ligarGuessSentence = t => {
  const slot = Object.values(t.zones?.slots || {}).find(z => z.label);
  return ` Drag the card you would bet on into the "${slot ? slot.label : 'prediction'}" slot. It is only your guess: nothing is marked right or wrong, and the next bench tests it.`;
};
// Lanternfall's instruments and pieces have their own words (`tour-lanternfall.js`), keyed `<kit>:<kind>`.
Object.assign(FIXTURE, LANTERNFALL_TOUR.fixtures);
Object.assign(PIECE, LANTERNFALL_TOUR.pieces);

const hasTrays = t => Object.keys(t.zones?.trays || {}).some(id => !id.startsWith('scr-'));
/** The slot a choice goes in, named as the table names it. */
const slotSentence = t => {
  const slot = Object.values(t.zones?.slots || {}).find(z => z.label);
  return slot ? ` Drag the card you choose into the "${slot.label}" slot.` : ' Drag the card you choose into the slot.';
};
const hasNeedle = t => Object.values(t.fixtures || {}).some(f => f.kind === 'needle');
const hasCounts = t => Object.values(t.pieces || {}).some(p => p.kind === 'specimen' && p.props?.counts);
const quote = s => `"${s}"`;

/** The generic text for a fixture whose kind has no entry: its label and its key or dial. */
function fallbackFixture(f) {
  if (f.runLabel) return `Press ${quote(f.runLabel)} to use ${f.label}.`;
  const d = Object.values(f.dials || {})[0];
  return d ? `Drag the ${quote(d.label || f.label)} dial.` : `${f.label}.`;
}

/** The title and text of a fixture: concise, one sentence, no dial boilerplate appended. */
function fixtureStep(f, kitId, table) {
  const own = ligarFixture(f, kitId, table);
  if (own) return { title: own.title, text: own.text, key: own.key };
  const entry = EXTRA.fixtures[`${kitId}:${f.kind}`] || FIXTURE[`${kitId}:${f.kind}`] || FIXTURE[f.kind];
  if (!entry) return { title: f.label, text: fallbackFixture(f) };
  const runSentence = f.runLabel ? `Press "${f.runLabel}" to record.` : '';
  const rawTitle = typeof entry.title === 'function' ? entry.title(f, table) : entry.title;
  const rawText = typeof entry.text === 'function' ? entry.text(f, table) : entry.text;
  const rawKey = typeof entry.key === 'function' ? entry.key(f, table) : entry.key;
  if (rawText == null || rawText === '') return null;
  const text = rawText
    .replaceAll('{run}', f.runLabel || 'Run')
    .replaceAll('{item}', 'sample')
    .replaceAll('{runSentence}', runSentence)
    .replaceAll('{counters}', '')
    .trim();
  return { title: rawTitle || f.label, text, ...(rawKey ? { key: rawKey } : {}) };
}

// Fixtures that are pure answer-picking UI, answer-entry dials, or static displays, not tools to explain.
const SKIP_FIXTURES = new Set(['plaque', 'plate', 'tchoice', 'lchoice', 'nchoice', 'choice', 'marker', 'selector', 'tally', 'stamp']);

// Pieces that are self-explanatory cards, statements, or inputs already covered by an instrument step.
const SKIP_PIECES = new Set([
  'token', 'model', 'guess', 'stmt', 'ioncard', 'saltcard', 'note', 'tag', 'chip', 'num', 'card',
  'matter:stmt', 'matter:mol', 'cell:tag', 'cell:note', 'cell:chip',
  'heat:stmt', 'heat:tag', 'heat:note', 'heat:chip', 'heat:num', 'heat:gcard', 'heat:shift', 'heat:phase', 'heat:shelf',
  'ph:tag', 'ph:note'
]);

/**
 * The steps for a table. `intro` is the stage's briefing (what Vess says), kept as the first step when there is one; `worked` is a
 * worked case shown under it as a math explainer (`ui/math-explainer.js`).
 *
 * @param {object} table  a `createTable` state
 * @param {{intro?: string, speaker?: string, worked?: object|null}} [opts]
 * @returns {Array<{flag: string, name: string, desc: string}>}
 */
export function tourSteps(table, { intro = '', speaker = 'Vess', worked = null, fx = null, see = null } = {}) {
  if (!table) return [];
  const kit = table.kit;
  const steps = [];
  const demoOf = key => demoFor(kit, key) || demoFor(kit, key.replace(/^(fx_[^_]+)_.+$/, '$1'));
  const add = (key, name, desc, extra = {}) => steps.push({ flag: `tour_${kit}_${key}`, name, desc, ...extra, ...(demoOf(key) ? { demo: demoOf(key) } : {}) });

  // `worked` is a worked case shown under the briefing: one calculation on a neighbouring case, as a math explainer.
  if (Array.isArray(intro)) {
    intro.forEach((part, idx) => {
      const text = typeof part === 'string' ? part : part.body;
      const title = typeof part === 'string' ? speaker : (part.title || speaker);
      const partFx = typeof part === 'object' ? part.fx : null;
      // A part's own picture, or the briefing's picture on its first part (concepts/index.js).
      const partSee = (typeof part === 'object' && part.see) || (idx === 0 ? see : null);
      if (text) steps.push({ flag: `tour_bench_${kit}_${hash(text)}_${idx}`, name: title, desc: text, isBriefing: true, ...(partFx ? { fx: partFx } : {}), ...(partSee ? { see: partSee } : {}), ...(idx === intro.length - 1 && worked?.steps?.length ? { math: worked } : {}) });
    });
  } else if (intro) {
    steps.push({ flag: `tour_bench_${kit}_${hash(intro)}`, name: speaker, desc: intro, isBriefing: true, ...(fx ? { fx } : {}), ...(see ? { see } : {}), ...(worked?.steps?.length ? { math: worked } : {}) });
  }

  // The instruments, in the order they stand on the plate (top to bottom, left to right). One step per fixture kind,
  // preferring a fixture that carries dials so multi-cylinder benches highlight the controllable cylinder.
  const fixtures = Object.values(table.fixtures || {}).sort((a, b) => {
    const da = Object.keys(a.dials || {}).length ? 0 : 1;
    const db = Object.keys(b.dials || {}).length ? 0 : 1;
    return da - db || a.at.y - b.at.y || a.at.x - b.at.x;
  });
  for (const f of fixtures) {
    if (f.props?.backdrop && f.noRun && !Object.keys(f.dials || {}).length && f.kind !== 'labeler') continue;
    if (SKIP_FIXTURES.has(f.kind)) continue;
    const twin = steps.some(st => st.flag === `tour_${kit}_fx_${f.kind}`);
    if (twin) continue;
    const step = fixtureStep(f, kit, table);
    if (!step) continue;
    const { title, text, key } = step;
    add(key || `fx_${f.kind}`, title, text, { fx: f.id });
  }

  const hasFixture = kind => Object.values(table.fixtures || {}).some(f => f.kind === kind);
  const hasPiece = kind => Object.values(table.pieces || {}).some(p => !p.hidden && p.kind === kind);
  const allPieces = Object.values(table.pieces || {}).filter(p => !p.props?.scratch && !p.hidden);
  const movableFirst = [...allPieces.filter(p => !p.fixed), ...allPieces.filter(p => p.fixed)];
  const seen = new Set();
  for (const p of movableFirst) {
    if (p.fixed && !p.props?.markable && allPieces.every(q => q.kind !== p.kind || q.fixed)) continue;
    let kind = p.kind;
    const own = PIECE[`${kit}:${kind}`];
    if (own) kind = `${kit}:${kind}`;
    else if (kind === 'neutron') kind = 'proton';
    else if (kind === 'electron') {
      const hasElectronTray = Object.values(table.zones?.trays || {}).some(z => z.accepts?.includes('electron'));
      kind = hasElectronTray ? 'electron' : 'proton';
    }
    if (seen.has(kind)) continue;
    seen.add(kind);
    if (SKIP_PIECES.has(kind)) continue;
    // Parts the instrument's own step already explains, or pieces that cannot be moved on this stage.
    if (kind === 'lens' && hasFixture('scope')) continue;
    if (kind === 'detector' && hasFixture('beam')) continue;
    if (kind === 'dish' && (hasFixture('scope') || hasFixture('cutter') || hasPiece('cutter') || !hasPiece('lens'))) continue;
    if (kind === 'atom' && hasFixture('plate') && !hasFixture('scope') && !hasFixture('scale')) continue;
    if (kind === 'speck' && hasFixture('field')) continue;
    if (kind === 'sample' && (hasFixture('assay') || hasFixture('tester') || hasFixture('flask'))) continue;
    if (kind === 'cuvette:cuvette' && hasFixture('spectro')) continue;
    if (kind === 'crate' || (kind === 'pot:crate' && hasFixture('window'))) continue;
    if (kind === 'cjar' && hasFixture('changepot')) continue;
    if ((kind === 'pot:ionchip' || kind === 'ionchip') && allPieces.filter(q => q.kind === 'ionchip').every(q => q.fixed)) continue;
    if (kind === 'charge' && hasFixture('cup')) continue;
    if (kind === 'block' && allPieces.filter(q => q.kind === 'block').length < 2) continue;
    if (kind === 'ptc' && hasFixture('cells')) continue;
    if (kind === 'specimen' && allPieces.filter(q => q.kind === 'specimen').every(q => q.fixed)) continue;
    if (ligarSkip(table, p)) continue;
    // A marked particle is tapped, not carried.
    if (kind === 'proton' && p.props?.markable) {
      add('pc_marks', 'Marking particles', 'Tap a particle to mark or unmark it.', { pc: p.id });
      continue;
    }
    if (kind === 'electron') {
      add('pc_electron', 'Electrons', 'Drag an electron onto a shell ring.', { pc: p.id });
      continue;
    }
    const lig = ligarPiece(kind, kit, table);
    if (lig) { add(lig[2] || `pc_${kind}`, lig[0], lig[1], { pc: p.id }); continue; }
    if ((kind === 'pans:ichip' || kind === 'ichip') && allPieces.filter(q => q.kind === 'ichip').every(q => q.fixed)) continue;
    const entry = EXTRA.pieces[`${kit}:${kind}`] || PIECE[kind];
    if (!entry) continue;
    const desc = typeof entry[1] === 'function' ? entry[1](p, table) : entry[1];
    add(`pc_${kind.replace(':', '_')}`, entry[0], desc + (entry[2] ? entry[2](table) : ''), { pc: p.id });
  }

  // On the photocell bench, introduce dragging a metal plate onto the holder before adjusting the photocell dials.
  if (kit === 'optics') {
    const cellIdx = steps.findIndex(s => s.flag === 'tour_optics_fx_cell');
    const plateIdx = steps.findIndex(s => s.flag === 'tour_optics_pc_optics_plate');
    if (cellIdx !== -1 && plateIdx > cellIdx) {
      const [plateStep] = steps.splice(plateIdx, 1);
      steps.splice(cellIdx, 0, plateStep);
    }
  }

  const drum = Object.values(table.zones?.containers || {}).find(z => z.id === 'drum');
  if (drum) add('drum', drum.label || 'Sample', 'Click the sample, then click the right pan to transfer.', { drum: drum.id });

  for (const t of table.tools || []) {
    const entry = TOOL[t];
    // Tools like Straightedge are introduced once globally on their very first use, not repeated per world.
    steps.push({
      flag: `tour_global_tool_${t}`,
      name: entry ? entry[0] : t,
      desc: entry ? entry[1] : `Press ${quote(t)} to use it.`,
      tool: t,
      ...(demoOf(`tool_${t}`) ? { demo: demoOf(`tool_${t}`) } : {})
    });
  }
  const hasActionStep = steps.some(s => !s.isBriefing);
  if (!hasActionStep) {
    const slot = Object.values(table.zones?.slots || {}).find(z => z.label && /predict/i.test(z.label));
    if (slot) {
      steps.push({
        flag: `tour_${kit}_predict_slot`,
        name: 'Make a prediction',
        desc: `Drag a card into "${slot.label}". Predictions are never graded.`,
        ...(demoOf('predict_slot') ? { demo: demoOf('predict_slot') } : {})
      });
    }
  }
  return steps;
}

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** The fixture kinds and piece kinds the Tour has words for (a kind outside these still gets a generic step). */
export const TOUR_KINDS = { fixtures: Object.keys(FIXTURE).filter(k => !k.includes(':')), pieces: Object.keys(PIECE), tools: Object.keys(TOOL) };

/**
 * A kit may bring its own words (`addTourText(fixtures, pieces)`): a fixture kind's `{title, text, dials?}` and a piece kind's
 * `[title, text, extra?]`, added to the tables above. The Ember Reach heat kit registers its instruments and pieces this way
 * (`table/kits/heat-tour.js`), so a kit's words live beside the kit.
 */
export function addTourText(fixtures = {}, pieces = {}) {
  Object.assign(FIXTURE, fixtures);
  Object.assign(PIECE, pieces);
}

/** A kit that extends another stands up its instruments under its own name: copy the words of `from:<kind>` to `to:<kind>` where `to` has none. */
export function aliasTourKit(from, to) {
  for (const k of Object.keys(FIXTURE)) {
    if (k.startsWith(`${from}:`)) { const alias = `${to}:${k.slice(from.length + 1)}`; if (!FIXTURE[alias]) FIXTURE[alias] = FIXTURE[k]; }
  }
}
