/**
 * kits/form-unlike.js — the instruments of Ligar's q12-unlike.
 *
 *   TWO ATOMS (`fuatoms`)     carbon's and oxygen's 2p levels with the bonding level between them, and the molecule
 *   FILL (`fufill`)           the molecular orbitals of one molecule as a ladder of boxes; the player sets how many electrons each level holds
 *   THREE IONS (`fuions`)     the same ladder, filled for the species picked
 *   GAP (`fugap`)             how far 2s lies below 2p in three atoms, and what a small gap does
 *   NICKEL (`funickel`)       carbon monoxide's highest filled orbital as a solid, beside a nickel atom
 */

import { defineForm, TURN_CELLS, turnRow, yawAt, tx, mol, levels, boxes, spread, lookOf } from './form-parts.js';
import { instrumentFixture, column } from './instrument.js';
import { INKS, dialAt } from './graph-draw.js';
import { rowsMO } from '../../engine/mo.js';
import { E2P, GAPS, fillMO } from '../../engine/structdata-mo.js';
import { addTourText } from '../tour.js';

const two = (a, b, o = {}) => mol([[a, [-0.55, 0, 0]], [b, [0.55, 0, 0]]], [[0, 1, 3]], { reach: 1, ...o });

/* ------------------------------------------------------------------ where the pair lies */

export const fuatomsFixture = (id, at, title = 'Carbon and oxygen') => instrumentFixture('fuatoms', id, at, { title });
defineForm('fuatoms', {
  models: () => [{ key: 'co', x: 2, y: 13, w: 40, h: 34, model: two('C', 'O'), yaw: 0.3 }],
  draw(ctx, F) {
    tx(ctx, F, '$\\ce{CO}$', 22, 7, 3.4, INKS.amber); tx(ctx, F, 'Carbon dark, oxygen red', 22, 53, 2, INKS.dust);
    const y = e => (e + 20) / 11;
    levels(ctx, F, { x: 52, y: 10, w: 58, h: 42 }, [
      { E: y(E2P.C), x0: 9, x1: 23, label: '', color: INKS.text }, { E: y(E2P.O), x0: 46, x1: 60, color: INKS.text }, { E: y(-17.4), x0: 27, x1: 42, color: INKS.amber }
    ]);
    const Y = e => 10 + 42 * (1 - y(e)); tx(ctx, F, `C 2p: ${E2P.C} eV`, 68, Y(E2P.C) - 3.4, 2.2); tx(ctx, F, `O 2p: ${E2P.O} eV`, 105, Y(E2P.O) - 3.4, 2.2, INKS.text, 'center', 26); tx(ctx, F, 'Bonding level', 86.5, Y(-17.4) + 3.6, 2.2, INKS.amber);
    ctx.strokeStyle = 'rgba(201,196,186,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); for (const [a, b] of [[[75, E2P.C], [79, -17.4]], [[94, -17.4], [98, E2P.O]]]) { ctx.beginPath(); ctx.moveTo(F.x(a[0]), F.y(Y(a[1]))); ctx.lineTo(F.x(b[0]), F.y(Y(b[1]))); ctx.stroke(); } ctx.setLineDash([]);
    tx(ctx, F, 'The closer two levels are, the more alike the orbitals are', 82, 59, 2, INKS.dust, 'center', 62);
  }
});

/* ------------------------------------------------------------------ the ladder */

const LADDER = { y0: 52, step: 8.9 };
const rowY = i => LADDER.y0 - i * LADDER.step;
const NAME = { g2s: 'σ2s', u2s: 'σ*2s', p2p: 'π2p', g2p: 'σ2p', q2p: 'π*2p', u2p: 'σ*2p' };
function ladder(ctx, F, rows, x, { names = true } = {}) {
  rows.forEach((r, i) => { boxes(ctx, F, x, rowY(i), spread(r.n, r.boxes), { s: 6.2, label: names ? NAME[r.id] : null, labelX: x - 9.4, line: r.anti ? '#8c6a5a' : INKS.steel, color: INKS.amber }); });
}

/** `n`: its valence electrons; `order`: which of the two orders its levels stand in. */
export const fufillFixture = (id, at, { atoms, n, order, name, lines, title = 'Molecular orbitals' }) => instrumentFixture('fufill', id, at, {
  title, atoms, n, order, name, lines, cells: Object.fromEntries(rowsMO(order).map(r => [r.id, [NAME[r.id], Array.from({ length: r.boxes * 2 + 1 }, (_, k) => String(k))]]))
});
export const filledOf = f => rowsMO(f.props.order).map(r => ({ ...r, n: dialAt(f, r.id) - 1 }));
defineForm('fufill', {
  rows: f => rowsMO(f.props.order).map((r, i) => ({ dial: r.id, labels: f.dials[r.id].labels, x0: 76, x1: r.boxes === 2 ? 117 : 100.2, y: rowY(i) - 3.1, h: 6.2 })),
  models: f => [{ key: 'pair', x: 2, y: 9, w: 34, h: 26, model: two(...f.props.atoms), yaw: 0.3 }],
  draw(ctx, F, f) {
    const rows = filledOf(f); const put = rows.reduce((s, r) => s + r.n, 0); ladder(ctx, F, rows, 60); tx(ctx, F, 'Electrons in each level', 97, 59.6, 2, INKS.dust); tx(ctx, F, '* antibonding', 59, 59.6, 2, '#b58a76');
    tx(ctx, F, f.props.name, 19, 5, 3.3, INKS.amber); column(ctx, F, 19, 36, [[f.props.lines, 40, INKS.text, 2.2], [`Placed: ${put} of ${f.props.n}`, 49, put === f.props.n ? INKS.amber : INKS.text, 2.6]]);
  }
});

/* ------------------------------------------------------------------ picked species */

export const fuionsFixture = (id, at, { species, atoms, title = 'Molecular orbitals' }) => instrumentFixture('fuions', id, at, { title, species, atoms, cells: species.length > 1 ? { pick: ['Species', species.map(s => s[0])] } : {} });
defineForm('fuions', {
  rows: f => (f.dials.pick ? [{ dial: 'pick', labels: f.dials.pick.labels, x0: 4, x1: 52, y: 2, h: 7.4 }] : []),
  models: f => [{ key: 'pair', x: 8, y: 13, w: 40, h: 30, model: two(...f.props.atoms), yaw: 0.3 }],
  draw(ctx, F, f) {
    const [name, n, note] = f.props.species[dialAt(f, 'pick') - 1]; ladder(ctx, F, fillMO(n), 88); tx(ctx, F, '* antibonding', 88, 59.8, 2, '#b58a76');
    if (f.props.species.length === 1) tx(ctx, F, name, 28, 6, 3.6, INKS.amber); tx(ctx, F, `${n} valence electrons`, 28, 48, 2.5); if (note) tx(ctx, F, note, 28, 55, 2.2, INKS.dust);
  }
});

/* ------------------------------------------------------------------ the gap */

export const fugapFixture = (id, at, title = '2s and 2p') => instrumentFixture('fugap', id, at, { title });
defineForm('fugap', {
  draw(ctx, F) {
    GAPS.forEach(([f, gap], i) => {
      const x = 15 + i * 23; const k = 1.66; tx(ctx, F, `$\\ce{${f}}$`, x, 5.4, 3.2, INKS.amber);
      for (const [y, t] of [[14, '2p'], [14 + gap * k, '2s']]) { ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(2, F.len(0.5)); ctx.beginPath(); ctx.moveTo(F.x(x - 6), F.y(y)); ctx.lineTo(F.x(x + 6), F.y(y)); ctx.stroke(); tx(ctx, F, t, x - 8.8, y, 2.2); }
      ctx.strokeStyle = INKS.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(15)); ctx.lineTo(F.x(x), F.y(13 + gap * k)); ctx.stroke(); tx(ctx, F, `${gap} eV`, x + 6.6, 14 + gap * k * 0.5, 2.3, INKS.amber);
    });
    tx(ctx, F, 'Gap between 2s and 2p in each atom', 38, 58, 2.2, INKS.dust);
    column(ctx, F, 98, 42, [['When the gap is small, 2s and 2p', 12, INKS.text, 2.2], ['orbitals of one molecule mix', 17.5, INKS.text, 2.2], ['Mixing pushes σ2s down', 29, INKS.text, 2.2], ['and σ2p up', 34.5, INKS.text, 2.2], ['π2p takes no part in it', 46, INKS.text, 2.2], ['Without mixing, σ2p is below π2p', 56, INKS.dust, 2]]);
  }
});

/* ------------------------------------------------------------------ carbon monoxide and nickel */

export const funickelFixture = (id, at, title = 'Carbon monoxide and nickel') => instrumentFixture('funickel', id, at, { title, cells: { ...TURN_CELLS } });
const HOMO = (() => {
  const gold = '#c98a34'; const gray = '#8e9aa5';
  return { ...two('C', 'O'), lobes: [{ p: [-1.12, 0, 0], d: [-1, 0, 0], long: 0.62, wide: 0.44, color: gold }, { p: [0, 0, 0], d: [1, 0, 0], long: 0.34, wide: 0.3, color: gray }, { p: [0.99, 0, 0], d: [1, 0, 0], long: 0.26, wide: 0.2, color: gold }], reach: 1.8 };
})();
const NICKEL = { balls: [{ p: [0, 0, 0], ...lookOf('Ni') }], rods: [], lobes: [], box: null, reach: 1.1 };
defineForm('funickel', {
  rows: () => [turnRow(36, 84, 57.6, 9)],
  models: f => [{ key: 'co', x: 4, y: 5, w: 70, h: 44, model: HOMO, yaw: yawAt(f) - 0.42 }, { key: 'ni', x: 86, y: 14, w: 26, h: 26, model: NICKEL, yaw: 0 }],
  draw(ctx, F) {
    tx(ctx, F, 'Highest filled orbital of $\\ce{CO}$', 39, 4.4, 2.5, INKS.amber); tx(ctx, F, 'Carbon dark, oxygen red', 39, 52, 2, INKS.dust); tx(ctx, F, 'Nickel atom', 99, 44, 2.4); tx(ctx, F, 'with empty orbitals', 99, 50, 2.1, INKS.dust);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'form:fuatoms': T('Carbon and oxygen', 'Each atom\'s 2p level, with the bonding level they make between them.'),
  'form:fufill': T('Molecular orbitals', 'Tap how many electrons each level holds; the arrows follow.'),
  'form:fuions': T('Molecular orbitals', f => (f.dials?.pick ? 'Tap a species to see its levels filled.' : 'The levels of this molecule, filled.')),
  'form:fugap': T('2s and 2p', 'How far apart two levels lie in three atoms.'),
  'form:funickel': T('Carbon monoxide and nickel', 'Tap a number to turn the molecule and its orbital.')
});
