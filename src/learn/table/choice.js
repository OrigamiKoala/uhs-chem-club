/**
 * choice.js — A multiple-choice answer given from the choice bar, not by dragging a card.
 *
 * Many stages ask one question with a few plain-text cards for its answers: the player used to drag one card into an
 * answer slot. The cards still exist on the table state, and `check()` still reads which card is in the slot, but the
 * player picks from a bar of buttons above Submit (`frame.js` `setChoice`), and the views never draw those cards or
 * that slot. So nothing a stage grades changes; only the hand that gives the answer does.
 *
 * WHICH STAGES. A stage opts in with `choice: { slot, options: [pieceIds] }` (the slot the answer goes in, the cards in
 * the order the bar lists them). A table with a `prediction` (tokens and a prediction slot) is always one. Cards that do
 * anything else on the bench (go into an instrument, get tested, join) are not options: those stages keep their cards.
 * `tools/verify-choice.mjs` holds the list to that rule.
 *
 * A pick is an ordinary table action: `{place: {piece, to: 'slot:ID'}}` (a card already there goes home), or
 * `{predict: id}` on a prediction table. Undo, restart, solutions and misses work as they always did.
 */

/** The table's choice question, or null: `{ slot, label, options: [{id, label}], picked, predict }`. */
export function choiceOf(table) {
  if (!table) return null;
  const c = table.choice || (table.prediction ? { slot: table.prediction.slot, options: table.prediction.tokens, predict: true } : null);
  if (!c) return null;
  const slot = table.zones?.slots?.[c.slot];
  if (!slot) return null;
  // A card's label may be written to be quoted mid-sentence ("the atoms stay together"); a key starts with a capital.
  const options = c.options.map(id => table.pieces[id]).filter(Boolean).map(p => ({ id: p.id, label: String(p.label).charAt(0).toUpperCase() + String(p.label).slice(1) }));
  const key = `slot:${c.slot}`;
  const picked = c.options.find(id => table.pieces[id]?.zone === key) ?? null;
  return { slot: c.slot, label: String(slot.label || '').trim(), options, picked, predict: Boolean(c.predict) };
}

/** The table action that puts option `id` in as the answer. */
export function pickAction(table, id) {
  const c = choiceOf(table);
  if (!c || !c.options.some(o => o.id === id)) return null;
  return c.predict ? { predict: id } : { place: { piece: id, to: `slot:${c.slot}` } };
}

/** Attach a stage's declared choice to a table it has just built. Throws on a declaration that does not fit the table. */
export function attachChoice(table, decl, where = 'stage') {
  if (!decl) return table;
  const { slot, options } = decl;
  if (!table.zones.slots[slot]) throw new Error(`${where}: choice slot "${slot}" is not on the table`);
  if (!Array.isArray(options) || options.length < 2) throw new Error(`${where}: a choice needs two or more options`);
  for (const id of options) if (!table.pieces[id]) throw new Error(`${where}: choice option "${id}" is not a piece on the table`);
  table.choice = { slot, options: options.slice() };
  return table;
}

const VIEWS = new WeakMap();

/**
 * The table as the views should draw it: the option cards hidden and the answer slot gone (so nothing can be dropped there). The table a stage is graded
 * on is never this one. The copy keeps a link to its source (`viewSource`) so state kept per table (a reveal) still reads.
 */
export function viewOf(table) {
  const c = table && choiceOf(table);
  if (!c) return table;
  const cached = VIEWS.get(table);
  if (cached) return cached;
  const pieces = { ...table.pieces };
  // Hidden, not moved: a kit that reads which card is in the slot (a gate that opens once the answer is in) still reads it.
  for (const o of c.options) pieces[o.id] = { ...pieces[o.id], hidden: true };
  const slots = { ...table.zones.slots };
  delete slots[c.slot];
  const view = { ...table, pieces, zones: { ...table.zones, slots } };
  Object.defineProperty(view, 'viewSource', { value: table, enumerable: false });
  VIEWS.set(table, view);
  return view;
}

/** The table a view copy was made from (or the table itself). */
export const sourceOf = table => table?.viewSource || table;
