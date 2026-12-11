/**
 * concepts/scenes-matter.js — pictures of what matter is made of and how it holds together (Tallow, Ligar, Mirrowen, Lodestone,
 * Thornmere, Cinder Halo). Each shows the idea on a neighbouring case, never the stage's own answer.
 */

import {
  C, W, H, ground, jig, label, atom, electron, nucleon, bond, arrow, attraction, panel, readout, ring, line, disc, text, tag,
  alpha, ph, lerp, win, ball
} from './draw.js';

/* ---------- shared bits ---------- */

/** An atom drawn as a nucleus with electrons on shell rings: `shells` is the electron count per shell. */
function shellAtom(ctx, cx, cy, shells, { r0 = 26, gap = 26, nucleus = 12, label: lab = null, clock = 0, faded = [] } = {}) {
  shells.forEach((n, s) => {
    const r = r0 + s * gap;
    ring(ctx, cx, cy, r, C.dim, 1.2);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k / Math.max(1, n)) * Math.PI * 2 + clock * 0.25 * (s % 2 ? -1 : 1);
      alpha(ctx, faded.includes(`${s}:${k}`) ? 0.25 : 1, () => electron(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5));
    }
  });
  disc(ctx, cx, cy, nucleus, '#b5731c');
  if (lab) label(ctx, lab, cx, cy + r0 + (shells.length - 1) * gap + 26, { size: 20, color: C.pale });
}

/** A cloud (an electron cloud or an orbital lobe): concentric translucent rings. */
function cloud(ctx, cx, cy, rx, ry, color = 'rgba(207,200,184,', a = 1) {
  for (let i = 6; i >= 1; i--) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * i / 6, ry * i / 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = `${color}${(0.07 * a).toFixed(3)})`;
    ctx.fill();
  }
}

/** A water molecule: O with two H at 104.5°, facing `rot` radians. Returns the atom centres. */
function water(ctx, x, y, rot = 0, s = 1) {
  const hA = rot - 0.91; const hB = rot + 0.91; const d = 30 * s;
  const h1 = [x + Math.cos(hA) * d, y + Math.sin(hA) * d];
  const h2 = [x + Math.cos(hB) * d, y + Math.sin(hB) * d];
  bond(ctx, x, y, h1[0], h1[1], 17 * s, 11 * s, 1, 5 * s);
  bond(ctx, x, y, h2[0], h2[1], 17 * s, 11 * s, 1, 5 * s);
  atom(ctx, h1[0], h1[1], 11 * s, 'H');
  atom(ctx, h2[0], h2[1], 11 * s, 'H');
  atom(ctx, x, y, 17 * s, 'O');
  return { o: [x, y], h1, h2 };
}

/* ---------- Tallow ---------- */

const bondMolecule = {
  dur: 4.5,
  alt: 'Three separate atoms move together and are held by bonds: the group is one molecule. Breaking the bonds gives the atoms back.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const j = ph(p, 0.1, 0.45);
    // Joined, broken apart, then joined again, so the last frame (all a reduced-motion viewer sees) is the molecule.
    const brk = ph(p, 0.6, 0.7) * (1 - ph(p, 0.8, 0.92));
    const k = j * (1 - brk);
    const o = [320, 170];
    const h1 = [lerp(150, 284, k), lerp(110, 196, k)];
    const h2 = [lerp(490, 356, k), lerp(110, 196, k)];
    const oo = [o[0], lerp(230, 170, k)];
    if (k > 0.98) { bond(ctx, oo[0], oo[1], h1[0], h1[1], 24, 15); bond(ctx, oo[0], oo[1], h2[0], h2[1], 24, 15); }
    atom(ctx, h1[0], h1[1], 15, 'H');
    atom(ctx, h2[0], h2[1], 15, 'H');
    atom(ctx, oo[0], oo[1], 24, 'O');
    const shown = win(p, 0.45, 0.52) * (1 - win(p, 0.58, 0.62)) + win(p, 0.93, 0.98);
    alpha(ctx, shown, () => {
      line(ctx, 302, 186, 250, 250, C.steel, 1.5);
      tag(ctx, 'bond', 240, 262, { size: 20 });
      tag(ctx, 'one molecule', 320, 82, { size: 20, color: C.amber, edge: C.amber });
    });
  }
};

const sameElements = {
  dur: 3.5,
  alt: 'Carbon monoxide and carbon dioxide: the same two elements in different counts make two different compounds.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    panel(ctx, 40, 40, 260, 230, 'Carbon monoxide');
    panel(ctx, 340, 40, 260, 230, 'Carbon dioxide');
    const a = ph(p, 0.05, 0.4); const b = ph(p, 0.35, 0.75);
    alpha(ctx, a, () => {
      bond(ctx, 140, 150, 200, 150, 22, 20, 1, 8);
      atom(ctx, 140, 150, 22, 'C'); atom(ctx, 200, 150, 20, 'O');
      label(ctx, 'CO', 170, 232, { size: 30, color: C.text, weight: 700 });
    });
    alpha(ctx, b, () => {
      bond(ctx, 410, 150, 470, 150, 20, 22, 1, 8); bond(ctx, 470, 150, 530, 150, 22, 20, 1, 8);
      atom(ctx, 410, 150, 20, 'O'); atom(ctx, 470, 150, 22, 'C'); atom(ctx, 530, 150, 20, 'O');
      label(ctx, 'CO₂', 470, 232, { size: 30, color: C.text, weight: 700 });
    });
  }
};

const compoundMixture = {
  dur: 3.5,
  alt: 'On the left, carbon and oxygen atoms bonded into carbon dioxide: a compound. On the right, carbon atoms and oxygen molecules lie side by side with no bonds between them: a mixture.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    panel(ctx, 30, 36, 280, 248, 'Compound');
    panel(ctx, 330, 36, 280, 248, 'Mixture');
    const a = ph(p, 0.05, 0.45); const b = ph(p, 0.4, 0.8);
    alpha(ctx, a, () => {
      [[110, 110], [210, 170], [120, 225]].forEach(([x, y], i) => {
        const [dx, dy] = jig(i, clock);
        bond(ctx, x - 38 + dx, y + dy, x + dx, y + dy, 15, 17, 1, 6); bond(ctx, x + dx, y + dy, x + 38 + dx, y + dy, 17, 15, 1, 6);
        atom(ctx, x - 38 + dx, y + dy, 15, 'O'); atom(ctx, x + dx, y + dy, 17, 'C'); atom(ctx, x + 38 + dx, y + dy, 15, 'O');
      });
    });
    alpha(ctx, b, () => {
      [[400, 105], [535, 215], [420, 230]].forEach(([x, y], i) => { const [dx, dy] = jig(i + 5, clock); atom(ctx, x + dx, y + dy, 17, 'C'); });
      [[520, 110], [470, 168]].forEach(([x, y], i) => {
        const [dx, dy] = jig(i + 9, clock);
        bond(ctx, x - 18 + dx, y + dy, x + 18 + dx, y + dy, 15, 15, 1, 6);
        atom(ctx, x - 18 + dx, y + dy, 15, 'O'); atom(ctx, x + 18 + dx, y + dy, 15, 'O');
      });
    });
  }
};

const platesBend = {
  dur: 4,
  alt: 'Three test particles fly between charged plates: the + one bends toward the − plate, the − one bends toward the + plate, and the uncharged one goes straight.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    ctx.fillStyle = '#5a3a14'; ctx.fillRect(150, 50, 360, 14);
    ctx.fillStyle = '#2c3a46'; ctx.fillRect(150, 266, 360, 14);
    label(ctx, '+ plate', 138, 57, { size: 20, color: C.amber, align: 'right' });
    label(ctx, '− plate', 138, 273, { size: 20, color: C.pale, align: 'right' });
    const paths = [
      { q: '+', bend: 1, y: 165 }, { q: '0', bend: 0, y: 165 }, { q: '−', bend: -1, y: 165 }
    ];
    paths.forEach((pp, i) => {
      const s = ph(p, 0.08 + i * 0.22, 0.38 + i * 0.22);
      if (s <= 0) return;
      const x = lerp(60, 590, s);
      const inside = Math.max(0, Math.min(1, (x - 150) / 360));
      const drop = pp.bend * 70 * inside * inside + (x > 510 ? pp.bend * 70 * 2 * (x - 510) / 360 : 0);
      const y = pp.y + drop;
      line(ctx, 60, pp.y, Math.min(x, 150), pp.y, C.faint, 2, [4, 6]);
      const color = pp.q === '+' ? '#e59b24' : pp.q === '−' ? '#cfc8b8' : '#6b625a';
      disc(ctx, x, y, 11, color);
      text(ctx, pp.q === '0' ? '' : pp.q, x, y + 1, { size: 18, color: '#1a1815', weight: 700 });
    });
  }
};

const shellsFill = {
  dur: 5,
  alt: 'Seven electrons arrive one at a time round a nucleus: the first shell takes two, then the next electrons go into the second shell.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const n = Math.floor(ph(p, 0.05, 0.85) * 7 + 0.0001);
    const s1 = Math.min(2, n); const s2 = Math.max(0, n - 2);
    shellAtom(ctx, 250, 160, [s1, s2], { r0: 44, gap: 46, nucleus: 16, clock });
    ring(ctx, 250, 160, 44, C.amber, 1.5);
    label(ctx, 'first shell', 250, 104, { size: 17, color: C.amber });
    label(ctx, 'second shell', 250, 60, { size: 17, color: C.dust });
    readout(ctx, 500, 120, `electrons: ${n}`);
    readout(ctx, 500, 170, `first shell: ${s1}`, { color: s1 === 2 ? C.amber : C.text });
    readout(ctx, 500, 220, `second shell: ${s2}`);
  }
};

const electronTransfer = {
  dur: 4.5,
  alt: 'A lithium atom with one outer electron meets a fluorine atom one electron short of a full outer shell; the electron moves from lithium to fluorine.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const m = ph(p, 0.3, 0.7);
    shellAtom(ctx, 170, 160, [2, 1], { r0: 30, gap: 32, faded: m > 0.02 ? ['1:0'] : [], clock });
    shellAtom(ctx, 460, 160, [2, 7], { r0: 30, gap: 32, clock });
    label(ctx, 'lithium', 170, 266, { size: 20 });
    label(ctx, 'fluorine', 460, 266, { size: 20 });
    if (m > 0.02) {
      const x = lerp(170, 460 - 62 * Math.cos(0.4), m);
      const y = lerp(160 - 62, 160 - 62 * Math.sin(0.4) - 20 * Math.sin(m * Math.PI), m);
      electron(ctx, x, y, 6);
      if (m < 0.98) arrow(ctx, 230, 70, 380, 70, C.amber, 2.5);
    }
    alpha(ctx, ph(p, 0.75, 0.9), () => {
      tag(ctx, '−1 electron', 170, 40, { size: 18 });
      tag(ctx, '+1 electron', 460, 40, { size: 18 });
    });
  }
};

const successiveIe = {
  dur: 7,
  alt: 'Sodium (shells 2, 8, 1) loses electrons one at a time while a bar for each grows beside it. The first comes from the outer shell and is cheap; the second comes from the shell beneath, much nearer the nucleus, and its bar is about nine times taller.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    // Sodium's measured energies, kJ/mol; one electron leaves at a time, the bar for it grows as it goes.
    const IE = [496, 4562, 6910];
    const goes = [ph(p, 0.06, 0.24), ph(p, 0.34, 0.52), ph(p, 0.62, 0.8)];
    const cx = 175; const cy = 170; const r0 = 28; const gap = 34;
    const shells = [2, goes[2] > 0.02 ? 6 : goes[1] > 0.02 ? 7 : 8, goes[0] > 0.02 ? 0 : 1];
    shellAtom(ctx, cx, cy, shells[2] ? shells : shells.slice(0, 2), { r0, gap, nucleus: 14, clock });
    if (!shells[2]) ring(ctx, cx, cy, r0 + 2 * gap, C.dim, 1);
    // The electron in flight: from its shell, up and away to the left.
    goes.forEach((g, i) => {
      if (g <= 0.02 || g >= 0.98) return;
      const r = i === 0 ? r0 + 2 * gap : r0 + gap;
      electron(ctx, cx + r * Math.cos(-2.2) - g * 120, cy + r * Math.sin(-2.2) - g * 70, 6);
    });
    label(ctx, 'Na  +11', cx, cy + r0 + 2 * gap + 30, { size: 20, color: C.pale });
    // The bars: energy to remove each electron in turn.
    const bx = 380; const base = 290; const top = 112; const bw = 50; const scale = (base - top) / 7000;
    line(ctx, bx - 20, base, 610, base, C.steel, 1.5);
    IE.forEach((v, i) => {
      const hgt = v * scale * goes[i];
      const x = bx + i * 80;
      if (hgt > 0.5) {
        ctx.fillStyle = i === 0 ? C.pale : C.amber;
        ctx.fillRect(x, base - hgt, bw, hgt);
      }
      label(ctx, ['1st', '2nd', '3rd'][i], x + bw / 2, base + 24, { size: 18 });
      alpha(ctx, ph(goes[i], 0.7, 1), () => label(ctx, `${v}`, x + bw / 2, base - hgt - 14, { size: 17, color: C.text }));
    });
    label(ctx, 'kJ/mol to remove', 495, 30, { size: 18, color: C.dim });
    alpha(ctx, ph(p, 0.5, 0.6), () => { tag(ctx, 'inner shell', 485, 64, { size: 16, color: C.amber, edge: C.amber }); arrow(ctx, 485, 80, 485, 150, C.amber, 2, 8); });
  }
};

const atomicRadius = {
  dur: 3,
  alt: 'An atom drawn with its shells; a line from the nucleus to the edge of the outer shell is its atomic radius, measured in picometres.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    shellAtom(ctx, 230, 165, [2, 8], { r0: 40, gap: 48, nucleus: 14, clock });
    const r = 88 * ph(p, 0.1, 0.5);
    if (r > 1) { arrow(ctx, 230, 165, 230 + r, 165, C.amber, 3, 10); }
    alpha(ctx, ph(p, 0.45, 0.6), () => tag(ctx, 'radius', 276, 135, { size: 20, color: C.amber, edge: C.amber }));
    alpha(ctx, ph(p, 0.55, 0.85), () => {
      label(ctx, '1 picometre (pm)', 470, 120, { size: 22, color: C.text });
      label(ctx, '= 0.000 000 000 001 m', 470, 152, { size: 20 });
    });
  }
};

const ionsForm = {
  dur: 5,
  alt: 'A lithium atom loses its one outer electron and becomes Li⁺, a cation. A fluorine atom gains one electron and becomes F⁻, an anion.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const lose = ph(p, 0.15, 0.45); const gain = ph(p, 0.45, 0.75);
    shellAtom(ctx, 170, 150, lose > 0.98 ? [2] : [2, 1], { r0: 30, gap: 32, clock });
    if (lose > 0.02 && lose < 0.98) electron(ctx, 170 + 62 + lose * 80, 150 - 40 * lose, 6);
    shellAtom(ctx, 470, 150, gain > 0.98 ? [2, 8] : [2, 7], { r0: 30, gap: 32, clock });
    if (gain > 0.02 && gain < 0.98) electron(ctx, 470 - 140 + gain * 80, 70 + 20 * gain, 6);
    readout(ctx, 170, 262, lose > 0.98 ? 'Li⁺  charge +1' : 'Li  charge 0', { color: lose > 0.98 ? C.amber : C.text });
    readout(ctx, 470, 262, gain > 0.98 ? 'F⁻  charge −1' : 'F  charge 0', { color: gain > 0.98 ? C.amber : C.text });
    alpha(ctx, ph(p, 0.78, 0.92), () => { label(ctx, 'cation', 170, 300, { size: 18 }); label(ctx, 'anion', 470, 300, { size: 18 }); });
  }
};

const seesawAverage = {
  dur: 5,
  alt: 'Atoms sit on a seesaw at their own masses, one at 6 and three at 7. The balance point slides toward 7, where most of the atoms are, and settles at 6.75.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const x6 = 160; const x7 = 480; const target = x6 + (x7 - x6) * 0.75;
    const piv = lerp(320, target, ph(p, 0.25, 0.75));
    const torque = (x6 - piv) * 1 + (x7 - piv) * 3;
    const tilt = Math.max(-0.22, Math.min(0.22, torque / 2600));
    const y = 190;
    const yAt = x => y + (x - piv) * Math.sin(tilt);
    line(ctx, 100, yAt(100), 540, yAt(540), '#000', 10);
    line(ctx, 100, yAt(100), 540, yAt(540), '#8a8274', 6);
    ctx.fillStyle = '#6b625a';
    ctx.beginPath(); ctx.moveTo(piv, y + 4); ctx.lineTo(piv - 18, y + 46); ctx.lineTo(piv + 18, y + 46); ctx.closePath(); ctx.fill();
    disc(ctx, x6, yAt(x6) - 18, 14, '#a9a08e');
    [0, 1, 2].forEach(k => disc(ctx, x7, yAt(x7) - 18 - k * 26, 14, '#d6cebd'));
    label(ctx, 'mass 6', x6, y + 70, { size: 20 });
    label(ctx, 'mass 7', x7, y + 70, { size: 20 });
    readout(ctx, piv, y + 104, `balance point ${((piv - x6) / (x7 - x6) + 6).toFixed(2)}`, { color: Math.abs(tilt) < 0.01 ? C.amber : C.text });
  }
};

const moleBatch = {
  dur: 5.5,
  alt: 'A lens shows the atoms inside a pile. They are counted out in batches: one batch of 6.02 × 10²³ atoms is one mole. A mole of helium has a mass of 4 g and a mole of carbon 12 g.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    // The pile and the lens that sees its atoms.
    ctx.fillStyle = '#2a2622'; ctx.beginPath(); ctx.ellipse(120, 230, 80, 28, 0, 0, Math.PI * 2); ctx.fill();
    ring(ctx, 120, 150, 62, C.steel, 4);
    line(ctx, 164, 194, 196, 232, C.steel, 8);
    for (let k = 0; k < 14; k++) {
      const a = k * 2.399; const r = 12 + (k % 5) * 9;
      const [dx, dy] = jig(k, clock, 1.5);
      disc(ctx, 120 + Math.cos(a) * r + dx, 150 + Math.sin(a) * r + dy, 7, '#8f887b');
    }
    label(ctx, 'atoms', 120, 62, { size: 16, color: C.dim });
    // Atoms stream into a batch box while a counter climbs.
    const f = ph(p, 0.1, 0.55);
    for (let k = 0; k < 8; k++) {
      const s = (f * 8 - k);
      if (s <= 0 || s >= 1) continue;
      disc(ctx, lerp(190, 360, s), 150 - 30 * Math.sin(s * Math.PI), 6, '#8f887b');
    }
    ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.strokeRect(360, 100, 120, 100);
    const digits = '602000000000000000000000';
    const shown = Math.max(1, Math.round(f * digits.length));
    label(ctx, digits.slice(0, shown).replace(/(\d)(?=(\d{3})+$)/g, '$1 '), 420, 225, { size: 14, color: C.text });
    alpha(ctx, ph(p, 0.55, 0.7), () => {
      tag(ctx, '6.02 × 10²³ atoms = 1 mole', 420, 260, { size: 18, color: C.amber, edge: C.amber });
    });
    for (let k = 0; k < Math.round(f * 20); k++) disc(ctx, 372 + (k % 5) * 24, 116 + Math.floor(k / 5) * 22, 7, '#8f887b');
    alpha(ctx, ph(p, 0.72, 0.9), () => {
      readout(ctx, 560, 120, '1 mol He: 4 g', { size: 17 });
      readout(ctx, 560, 170, '1 mol C: 12 g', { size: 17 });
    });
  }
};

const molesScoops = {
  dur: 4.5,
  alt: 'A drum holding 48 g of oxygen atoms is scooped out in 16 g scoops, each one mole: three scoops, so three moles.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    ctx.fillStyle = '#3c3833'; ctx.fillRect(70, 110, 130, 150);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.strokeRect(70, 110, 130, 150);
    label(ctx, 'oxygen', 135, 160, { size: 20 });
    label(ctx, '48 g', 135, 196, { size: 26, color: C.text, weight: 700 });
    const n = Math.floor(ph(p, 0.15, 0.8) * 3 + 0.0001);
    for (let k = 0; k < 3; k++) {
      const x = 300 + k * 110;
      alpha(ctx, k < n ? 1 : 0.18, () => {
        ctx.strokeStyle = k < n ? C.amber : C.dim; ctx.strokeRect(x - 42, 140, 84, 80);
        label(ctx, '16 g', x, 168, { size: 22, color: C.text });
        label(ctx, '1 mol', x, 200, { size: 20, color: C.amber });
      });
    }
    readout(ctx, 410, 270, `${n} mol`, { color: n === 3 ? C.amber : C.text });
    alpha(ctx, ph(p, 0.8, 0.95), () => label(ctx, 'molar mass of O: 16 g/mol', 410, 90, { size: 18 }));
  }
};

const empiricalRatio = {
  dur: 4,
  alt: 'One molecule of hydrogen peroxide, H₂O₂, holds two H and two O. Split into identical pieces, each piece is HO: the simplest whole-number ratio, one to one.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const s = ph(p, 0.35, 0.7) * 40;
    const L = [[250 - s, 160], [196 - s, 120]]; const R = [[390 + s, 160], [444 + s, 200]];
    if (s < 2) bond(ctx, L[0][0], L[0][1], R[0][0], R[0][1], 20, 20);
    bond(ctx, L[0][0], L[0][1], L[1][0], L[1][1], 20, 13);
    bond(ctx, R[0][0], R[0][1], R[1][0], R[1][1], 20, 13);
    atom(ctx, L[1][0], L[1][1], 13, 'H'); atom(ctx, R[1][0], R[1][1], 13, 'H');
    atom(ctx, L[0][0], L[0][1], 20, 'O'); atom(ctx, R[0][0], R[0][1], 20, 'O');
    alpha(ctx, 1 - ph(p, 0.3, 0.4), () => label(ctx, 'molecular formula: H₂O₂', 320, 260, { size: 24, color: C.text }));
    alpha(ctx, ph(p, 0.7, 0.85), () => {
      tag(ctx, 'HO', 200 - 40, 230, { size: 22, color: C.amber, edge: C.amber });
      tag(ctx, 'HO', 440 + 40, 120, { size: 22, color: C.amber, edge: C.amber });
      label(ctx, 'empirical formula: HO (1 to 1)', 320, 300, { size: 24, color: C.text });
    });
  }
};

/* ---------- Ligar ---------- */

const ionicCovalent = {
  dur: 5,
  alt: 'Left: an electron moves from lithium to fluorine, and the two ions attract (an ionic bond). Right: two hydrogen atoms hold a pair of electrons between them (a covalent bond).',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    panel(ctx, 24, 30, 290, 250, 'Ionic bond');
    panel(ctx, 326, 30, 290, 250, 'Covalent bond');
    const m = ph(p, 0.1, 0.45);
    atom(ctx, 110, 150, 24, 'Li'); atom(ctx, 230, 150, 30, 'F', 'Cl');
    if (m < 0.98) electron(ctx, lerp(110 + 30, 230 - 34, m), 112 - 24 * Math.sin(m * Math.PI), 6);
    else electron(ctx, 230, 116, 6);
    alpha(ctx, ph(p, 0.45, 0.55), () => {
      label(ctx, '+', 110, 112, { size: 24, color: C.amber, weight: 700 }); label(ctx, '−', 252, 112, { size: 26, color: C.pale, weight: 700 });
      attraction(ctx, 136, 168, 198, 168);
      label(ctx, 'ions', 169, 240, { size: 16 });
    });
    const k = ph(p, 0.5, 0.85);
    const a1 = lerp(400, 445, k); const a2 = lerp(540, 495, k);
    atom(ctx, a1, 150, 24, 'H'); atom(ctx, a2, 150, 24, 'H');
    alpha(ctx, k, () => { electron(ctx, 470, 142, 5); electron(ctx, 470, 158, 5); ring(ctx, 470, 150, 16, C.amber, 1.5, [3, 3]); });
    alpha(ctx, ph(p, 0.85, 0.95), () => label(ctx, 'shared pair', 470, 240, { size: 16 }));
  }
};

const fourSolids = {
  dur: 4,
  alt: 'Four kinds of solid: separate small molecules; a grid of + and − ions; + metal ions in a sea of moving electrons; and one network of atoms all bonded to each other.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const cells = [[20, 24, 'Molecular'], [330, 24, 'Ionic'], [20, 172, 'Metal'], [330, 172, 'Covalent network']];
    cells.forEach(([x, y, h], i) => {
      const a = ph(p, i * 0.18, i * 0.18 + 0.3);
      alpha(ctx, a, () => {
        panel(ctx, x, y, 290, 140, h);
        const ox = x + 50; const oy = y + 56;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
          const px = ox + c * 48; const py = oy + r * 30;
          const [dx, dy] = i === 2 ? [0, 0] : jig(r * 5 + c + i * 20, clock, 1);
          if (i === 0) { if ((r + c) % 2 === 0) { disc(ctx, px + dx - 7, py + dy, 7, '#8f887b'); disc(ctx, px + dx + 7, py + dy, 7, '#8f887b'); line(ctx, px + dx - 7, py + dy, px + dx + 7, py + dy, '#2a2622', 2); } }
          else if (i === 1) { const plus = (r + c) % 2 === 0; disc(ctx, px, py, plus ? 8 : 11, plus ? '#e59b24' : '#78a142'); text(ctx, plus ? '+' : '−', px, py + 1, { size: 14, color: '#1a1815', weight: 700 }); }
          else if (i === 2) { disc(ctx, px, py, 10, '#8d8579'); text(ctx, '+', px, py + 1, { size: 13, color: '#1a1815', weight: 700 }); }
          else { disc(ctx, px, py, 8, '#6b625a'); if (c < 4) line(ctx, px + 8, py, px + 40, py, C.steel, 3); if (r < 2) line(ctx, px, py + 8, px, py + 22, C.steel, 3); }
        }
        if (i === 2) for (let k = 0; k < 12; k++) { const s = (clock * 0.25 + k / 12) % 1; electron(ctx, ox - 20 + s * 240, oy + 15 + Math.sin(k * 1.7 + clock) * 30, 3.5); }
      });
    });
  }
};

const coulombPull = {
  dur: 6,
  alt: 'Two ions attract. Moving them closer makes the pull stronger, and doubling both charges makes it stronger again.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const close = ph(p, 0.2, 0.45); const dbl = ph(p, 0.6, 0.8);
    const d = lerp(300, 170, close);
    const x0 = 320 - d / 2; const x1 = 320 + d / 2;
    const q = dbl > 0.5 ? 2 : 1;
    disc(ctx, x0, 160, 30, '#e59b24'); text(ctx, q === 2 ? '2+' : '+', x0, 161, { size: 22, color: '#1a1815', weight: 700 });
    disc(ctx, x1, 160, 36, '#78a142'); text(ctx, q === 2 ? '2−' : '−', x1, 161, { size: 22, color: '#1a1815', weight: 700 });
    const force = (q * q) / (d / 300) ** 2;
    const wdt = Math.min(16, 2 + force * 1.3);
    line(ctx, x0 + 34, 160, x1 - 40, 160, C.amber, wdt);
    readout(ctx, 320, 236, `distance ${Math.round(d / 3)} pm   charges ${q}+ and ${q}−`, { size: 17 });
    readout(ctx, 320, 92, force < 1.5 ? 'weak pull' : force < 6 ? 'stronger pull' : 'much stronger pull', { color: C.amber, edge: C.amber, size: 18 });
  }
};

const orbitalShapes = {
  dur: 3,
  alt: 'An orbital is the region round the nucleus where an electron is likely to be found: an s orbital is a sphere, a p orbital has two lobes on opposite sides.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const a = ph(p, 0.05, 0.45); const b = ph(p, 0.4, 0.8);
    cloud(ctx, 180, 160, 80, 80, 'rgba(207,200,184,', a);
    disc(ctx, 180, 160, 6, '#b5731c');
    label(ctx, 's orbital', 180, 268, { size: 20, a });
    cloud(ctx, 400, 160, 62, 44, 'rgba(229,155,36,', b);
    cloud(ctx, 524, 160, 62, 44, 'rgba(229,155,36,', b);
    disc(ctx, 462, 160, 6, '#b5731c');
    alpha(ctx, b, () => line(ctx, 462, 100, 462, 220, C.dim, 1, [4, 4]));
    label(ctx, 'p orbital', 462, 268, { size: 20, a: b });
  }
};

/* ---------- Mirrowen ---------- */

const imfBond = {
  dur: 4,
  alt: 'Three water molecules. Solid rods inside each molecule are bonds; dashed lines between molecules are much weaker attractions, the intermolecular forces.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const ws = [[180, 150, 0.4], [330, 210, -2.2], [460, 130, 2.9]];
    const at = ws.map(([x, y, r], i) => { const [dx, dy] = jig(i, clock, 1.5); return water(ctx, x + dx, y + dy, r, 1); });
    const a = ph(p, 0.35, 0.65);
    attraction(ctx, at[0].h2[0], at[0].h2[1], at[1].o[0], at[1].o[1], a);
    attraction(ctx, at[1].h1[0], at[1].h1[1], at[2].o[0], at[2].o[1], a);
    alpha(ctx, ph(p, 0.1, 0.3), () => { line(ctx, at[0].h1[0], at[0].h1[1] - 10, 120, 60, C.steel, 1.2); tag(ctx, 'bond', 130, 50, { size: 17 }); });
    alpha(ctx, ph(p, 0.6, 0.8), () => tag(ctx, 'intermolecular force', 420, 290, { size: 17, color: C.amber, edge: C.amber }));
  }
};

const dispersion = {
  dur: 5,
  alt: 'Two neon atoms. The electrons of one drift to one side for a moment, leaving a brief − end and + end; that pulls the neighbour\'s electrons and the two atoms attract.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const s = ph(p, 0.2, 0.45); const t2 = ph(p, 0.45, 0.7);
    cloud(ctx, 220 + 22 * s, 160, 74, 74);
    disc(ctx, 220, 160, 8, '#b5731c');
    cloud(ctx, 420 - 22 * t2, 160, 74, 74);
    disc(ctx, 420, 160, 8, '#b5731c');
    alpha(ctx, s, () => { label(ctx, 'δ−', 286, 100, { size: 24, color: C.pale }); label(ctx, 'δ+', 150, 100, { size: 24, color: C.amber }); });
    alpha(ctx, t2, () => { label(ctx, 'δ+', 356, 100, { size: 24, color: C.amber }); label(ctx, 'δ−', 490, 100, { size: 24, color: C.pale }); });
    attraction(ctx, 300, 160, 340, 160, ph(p, 0.7, 0.8));
    label(ctx, 'δ = partial charge', 320, 262, { size: 17, color: C.dim });
  }
};

const dipoleLine = {
  dur: 4,
  alt: 'Hydrogen bromide molecules carry a lasting δ+ end on hydrogen and δ− end on bromine; neighbours line up + to − and attract.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const turn = 1 - ph(p, 0.15, 0.55);
    const mols = [[150, 130], [330, 130], [510, 130], [240, 230], [420, 230]];
    mols.forEach(([x, y], i) => {
      const r = turn * (i % 2 ? 2.2 : -1.6) + 0;
      const hx = x - Math.cos(r) * 30; const hy = y - Math.sin(r) * 30;
      const bx = x + Math.cos(r) * 14; const by = y + Math.sin(r) * 14;
      bond(ctx, hx, hy, bx, by, 12, 22, 1, 5);
      atom(ctx, hx, hy, 12, 'H'); atom(ctx, bx, by, 22, 'Br', 'O');
      alpha(ctx, ph(p, 0.55, 0.7), () => { label(ctx, 'δ+', hx, hy - 24, { size: 17, color: C.amber }); label(ctx, 'δ−', bx, by - 32, { size: 17, color: C.pale }); });
    });
    alpha(ctx, ph(p, 0.65, 0.8), () => { attraction(ctx, 175, 130, 296, 130); attraction(ctx, 355, 130, 476, 130); attraction(ctx, 265, 230, 386, 230); });
  }
};

const hydrogenBond = {
  dur: 4,
  alt: 'Two methanol molecules: the hydrogen on one oxygen sits close to the other molecule\'s oxygen and is strongly attracted to it, a hydrogen bond.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const k = ph(p, 0.1, 0.5);
    const ox1 = 200; const oy = 170; const ox2 = lerp(520, 420, k);
    bond(ctx, ox1 - 60, oy + 20, ox1, oy, 20, 18); atom(ctx, ox1 - 60, oy + 20, 20, 'C');
    bond(ctx, ox1, oy, ox1 + 46, oy, 18, 11); atom(ctx, ox1 + 46, oy, 11, 'H'); atom(ctx, ox1, oy, 18, 'O');
    bond(ctx, ox2, oy, ox2 + 54, oy - 34, 18, 20); atom(ctx, ox2 + 54, oy - 34, 20, 'C');
    bond(ctx, ox2, oy, ox2 + 10, oy + 46, 18, 11); atom(ctx, ox2 + 10, oy + 46, 11, 'H'); atom(ctx, ox2, oy, 18, 'O');
    attraction(ctx, ox1 + 58, oy, ox2 - 20, oy, ph(p, 0.45, 0.6));
    alpha(ctx, ph(p, 0.5, 0.7), () => {
      label(ctx, 'δ+', ox1 + 46, oy - 28, { size: 18, color: C.amber });
      label(ctx, 'δ−', ox2 - 4, oy - 30, { size: 18, color: C.pale });
      tag(ctx, 'hydrogen bond', (ox1 + 58 + ox2 - 20) / 2, oy + 60, { size: 18, color: C.amber, edge: C.amber });
    });
  }
};

const ionDipole = {
  dur: 4,
  alt: 'A sodium ion in water: each water molecule turns its δ− oxygen end toward the + ion and is pulled in.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    disc(ctx, 320, 165, 22, '#b4ab97'); text(ctx, 'Na⁺', 320, 166, { size: 16, color: '#1a1815', weight: 700 });
    const k = ph(p, 0.1, 0.7);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.3;
      const r = lerp(150, 78, k);
      const x = 320 + Math.cos(a) * r; const y = 165 + Math.sin(a) * r;
      water(ctx, x, y, a + lerp(1.2 * (i % 2 ? 1 : -1), 0, k), 0.8);
    }
  }
};

const vaporSurface = {
  dur: 5,
  alt: 'In a closed flask, molecules leave the liquid surface and others return; once as many return each second as leave, the vapor above holds a steady pressure.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    ctx.strokeStyle = C.steel; ctx.lineWidth = 3; ctx.strokeRect(170, 40, 300, 250);
    ctx.fillStyle = 'rgba(60,72,80,0.55)'; ctx.fillRect(172, 190, 296, 98);
    for (let k = 0; k < 22; k++) { const [dx, dy] = jig(k, clock, 2); disc(ctx, 190 + (k % 11) * 26 + dx, 210 + Math.floor(k / 11) * 36 + dy, 8, '#6f7c86'); }
    const nVap = Math.round(ph(p, 0.05, 0.55) * 6);
    for (let k = 0; k < nVap; k++) {
      const u = (clock * 0.12 + k * 0.17) % 1;
      disc(ctx, 200 + ((k * 73 + u * 240) % 240), 60 + ((k * 41 + u * 300) % 110), 8, '#6f7c86');
    }
    arrow(ctx, 250, 186, 250, 140, C.amber, 2.5, 10);
    arrow(ctx, 390, 140, 390, 186, C.pale, 2.5, 10);
    label(ctx, 'leave', 250, 125, { size: 17, color: C.amber });
    label(ctx, 'return', 390, 125, { size: 17, color: C.pale });
    readout(ctx, 560, 120, `vapor: ${nVap}`, { size: 17 });
    alpha(ctx, ph(p, 0.6, 0.8), () => readout(ctx, 560, 170, 'steady', { size: 17, color: C.amber, edge: C.amber }));
  }
};

const crystalAmorphous = {
  dur: 3.5,
  alt: 'Left: particles in a repeating pattern, a crystalline solid. Right: the same particles jumbled with no repeating pattern, an amorphous solid.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    panel(ctx, 30, 30, 280, 250, 'Crystalline');
    panel(ctx, 330, 30, 280, 250, 'Amorphous');
    const a = ph(p, 0.05, 0.4); const b = ph(p, 0.4, 0.75);
    alpha(ctx, a, () => { for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) disc(ctx, 70 + c * 40 + (r % 2) * 20, 80 + r * 40, 12, '#8f887b'); });
    alpha(ctx, b, () => { for (let k = 0; k < 30; k++) { const x = 370 + ((k * 97) % 200) + Math.sin(k) * 10; const y = 80 + ((k * 53) % 165); disc(ctx, x, y, 12, '#8f887b'); } });
  }
};

const crossLinked = {
  dur: 4,
  alt: 'A polymer is a long chain of repeating units. Left: separate chains that can slide past each other. Right: chains tied together by cross-links, which hold them in place.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    panel(ctx, 30, 30, 280, 250, 'Separate chains');
    panel(ctx, 330, 30, 280, 250, 'Cross-linked chains');
    const slide = Math.sin(clock * 1.3) * 18 * ph(p, 0.4, 0.6);
    [0, 1, 2].forEach(r => {
      const off = r === 1 ? slide : 0;
      for (let c = 0; c < 9; c++) { disc(ctx, 60 + c * 28 + off, 90 + r * 70, 9, '#8f887b'); if (c < 8) line(ctx, 69 + c * 28 + off, 90 + r * 70, 79 + c * 28 + off, 90 + r * 70, C.steel, 3); }
      for (let c = 0; c < 9; c++) { disc(ctx, 360 + c * 28, 90 + r * 70, 9, '#8f887b'); if (c < 8) line(ctx, 369 + c * 28, 90 + r * 70, 379 + c * 28, 90 + r * 70, C.steel, 3); }
    });
    alpha(ctx, ph(p, 0.1, 0.4), () => { [2, 6].forEach(c => [0, 1].forEach(r => line(ctx, 360 + c * 28, 99 + r * 70, 360 + c * 28, 151 + r * 70, C.amber, 3))); });
  }
};

/* ---------- Lodestone ---------- */

const ligandRing = {
  dur: 4.5,
  alt: 'Six water molecules move in round a copper(II) ion; each gives a lone pair on its oxygen to form a bond with the ion. A molecule or ion bonded to a metal ion like this is a ligand.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    disc(ctx, 320, 165, 24, '#5b7a8a'); text(ctx, 'Cu²⁺', 320, 166, { size: 16, color: C.text, weight: 700 });
    const k = ph(p, 0.1, 0.65);
    const pos = [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.62, -0.62], [0.62, 0.62]];
    pos.forEach(([ux, uy], i) => {
      const r = lerp(170, 92, k);
      const x = 320 + ux * r; const y = 165 + uy * r * 0.8;
      const a = Math.atan2(165 - y, 320 - x);
      water(ctx, x, y, a + Math.PI, 0.72);
      if (k > 0.98) line(ctx, x + Math.cos(a) * 14, y + Math.sin(a) * 14, 320 - Math.cos(a) * 26, 165 - Math.sin(a) * 26, C.amber, 2);
    });
    alpha(ctx, ph(p, 0.7, 0.85), () => tag(ctx, 'ligands', 320, 300, { size: 17, color: C.amber, edge: C.amber }));
  }
};

/* ---------- Thornmere ---------- */

const chiralMirror = {
  dur: 6,
  alt: 'A carbon with four different groups and its mirror image. Turning the mirror image half a turn swaps left with right and front with back, so it never matches the original: the molecule is chiral.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    line(ctx, 320, 40, 320, 280, C.steel, 2, [6, 6]);
    label(ctx, 'mirror', 320, 30, { size: 16, color: C.dim });
    const col = { A: '#e59b24', B: '#78a142', C: '#cfc8b8', D: '#9a4a2e' };
    const grp = (x, y, k, r = 16, a = 1) => alpha(ctx, a, () => { disc(ctx, x, y, r, col[k]); text(ctx, k, x, y + 1, { size: r * 0.9, color: '#1a1815', weight: 700 }); });
    // sx: horizontal squash of a turn about the vertical axis; front: whether D faces the viewer (big, solid) or is behind (small, dim).
    const mol = (cx, left, right, sx, front) => {
      const cy = 160;
      if (!front) { line(ctx, cx, cy, cx, cy + 58, C.steel, 2, [4, 4]); grp(cx, cy + 66, 'D', 12, 0.55); }
      [[0, -72, 'A'], [-64 * sx, 30, left], [64 * sx, 30, right]].forEach(([dx, dy, k]) => { bond(ctx, cx, cy, cx + dx, cy + dy, 20, 16); grp(cx + dx, cy + dy, k); });
      disc(ctx, cx, cy, 20, '#4b4741'); text(ctx, 'C', cx, cy + 1, { size: 16, color: C.text, weight: 700 });
      if (front) { bond(ctx, cx, cy, cx, cy + 62, 20, 18, 1, 9); grp(cx, cy + 70, 'D', 18); }
    };
    mol(170, 'B', 'C', 1, true);
    const spin = ph(p, 0.25, 0.8) * Math.PI;
    const sx = Math.cos(spin);
    mol(470, 'C', 'B', sx, sx > 0);
    alpha(ctx, ph(p, 0.85, 1), () => tag(ctx, 'no match', 470, 318, { size: 15, color: C.amber, edge: C.amber }));
  }
};

/* ---------- Cinder Halo ---------- */

const betaDecay = {
  dur: 4.5,
  alt: 'Inside a nucleus one neutron turns into a proton and an electron; the electron is thrown out at high speed as a beta particle, and the nucleus now has one more proton.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const ch = ph(p, 0.25, 0.4); const out = ph(p, 0.4, 0.8);
    const parts = [[0, 0, 'p'], [18, 6, 'n'], [-16, 10, 'p'], [6, -18, 'n'], [-8, 24, 'n'], [22, -14, 'p'], [-22, -10, 'n']];
    parts.forEach(([dx, dy, k], i) => {
      const kind = i === 3 && ch > 0.5 ? 'p' : k;
      alpha(ctx, i === 3 ? 1 : 1, () => nucleon(ctx, 220 + dx * 1.6, 165 + dy * 1.6, 15, kind === 'p' ? 'p' : 'n'));
    });
    if (out > 0) { electron(ctx, lerp(230, 560, out), lerp(136, 90, out), 7); arrow(ctx, 260, 130, 480, 96, C.dim, 1.5, 9); }
    alpha(ctx, ph(p, 0.1, 0.25) * (1 - ch), () => tag(ctx, 'a neutron', 220, 66, { size: 17 }));
    alpha(ctx, ph(p, 0.45, 0.6), () => { tag(ctx, 'now a proton', 220, 66, { size: 17, color: C.amber, edge: C.amber }); tag(ctx, 'beta particle (an electron)', 500, 62, { size: 17 }); });
    readout(ctx, 220, 270, ch > 0.5 ? 'protons: 4  neutrons: 3' : 'protons: 3  neutrons: 4', { size: 17 });
  }
};

const nuclearNotation = {
  dur: 3.5,
  alt: 'The symbol for uranium-238 with its mass number, 238 (protons plus neutrons), on top and its atomic number, 92 (protons), below.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    text(ctx, 'U', 330, 170, { size: 120, color: C.text, weight: 700 });
    alpha(ctx, ph(p, 0.1, 0.35), () => text(ctx, '238', 246, 110, { size: 44, color: C.amber, weight: 700 }));
    alpha(ctx, ph(p, 0.4, 0.65), () => text(ctx, '92', 252, 232, { size: 44, color: C.pale, weight: 700 }));
    alpha(ctx, ph(p, 0.2, 0.45), () => { line(ctx, 210, 110, 190, 76, C.steel, 1.5); tag(ctx, 'mass number: protons + neutrons', 190, 60, { size: 16 }); });
    alpha(ctx, ph(p, 0.5, 0.75), () => { line(ctx, 220, 232, 150, 274, C.steel, 1.5); tag(ctx, 'atomic number: protons', 150, 290, { size: 16 }); });
    alpha(ctx, ph(p, 0.75, 0.95), () => label(ctx, 'neutrons = 238 − 92 = 146', 500, 300, { size: 18 }));
  }
};


/* ---------- Cinder Halo: the carbon clock ---------- */

/**
 * A living tree keeps taking in carbon dioxide from the air, some of it made with carbon-14, so the carbon-14 in its wood holds steady
 * as old ones decay. Once cut, nothing new comes in and the count only falls. The share of carbon-14 is drawn far larger than real.
 */
const carbonClock = {
  dur: 9,
  alt: 'A living tree takes in carbon dioxide, some with carbon-14, so the carbon-14 in its wood holds steady as old atoms decay to nitrogen-14; after the tree is cut nothing new arrives and the carbon-14 count falls.',
  paint(ctx, p, clock) {
    ground(ctx, clock);
    const cut = p >= 0.5;
    // The tree, then its stump and the cut log.
    const tx = 150;
    if (!cut) {
      ctx.fillStyle = '#4a3a2c'; ctx.fillRect(tx - 12, 190, 24, 130);
      disc(ctx, tx, 160, 62, '#3f5a2c');
    } else {
      ctx.fillStyle = '#4a3a2c'; ctx.fillRect(tx - 12, 300, 24, 20);
      ctx.save(); ctx.translate(tx + 70, 308); ctx.rotate(-0.06); ctx.fillStyle = '#4a3a2c'; ctx.fillRect(-60, -10, 120, 20); ctx.restore();
      tag(ctx, 'cut', tx, 268, { size: 18, color: C.amber, edge: C.amber });
    }
    // Carbon dioxide drifting in from the air while it lives: one in three made with carbon-14 (ringed).
    if (!cut) for (let k = 0; k < 6; k++) {
      const u = ((p * 9 * 0.35 + k / 6) % 1);
      const x = lerp(20, tx - 30, u); const y = lerp(40 + (k % 3) * 22, 150, u);
      ball(ctx, x - 13, y, 7, 'O'); ball(ctx, x + 13, y, 7, 'O'); ball(ctx, x, y, 9, 'C');
      if (k % 3 === 0) ring(ctx, x, y, 13, C.amber, 2);
    }
    if (!cut) label(ctx, 'air: CO₂', 70, 26, { size: 18 });
    // The wood, close up: carbon atoms; carbon-14 ringed; a decayed one is nitrogen-14.
    panel(ctx, 340, 60, 270, 250, 'wood, close up');
    line(ctx, tx + 14, 230, 340, 185, C.dim, 1, [4, 5]);
    const slots = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) slots.push([380 + c * 62, 120 + r * 50]);
    // slot -> [arrives at p (0 = there from the start), carbon-14?, decays at p (null = never)]
    const plan = [[0, 0, null], [0, 1, 0.66], [0, 0, null], [0, 0, null], [0, 0, null], [0, 0, null], [0, 1, 0.16], [0, 0, null],
      [0, 0, null], [0, 0, null], [0, 1, null], [0, 0, null], [0, 0, null], [0.12, 0, null], [0.3, 1, 0.86], [0.42, 0, null]];
    let c14 = 0;
    plan.forEach(([arr, is14, dec], i) => {
      if (arr && (p < arr || arr >= 0.5)) return;
      const [sx, sy] = slots[i];
      const slide = arr ? ph(p, arr, arr + 0.06) : 1;
      const x = lerp(340, sx, slide);
      const gone = dec != null && p >= dec;
      if (gone) {
        disc(ctx, x, sy, 13, '#5f7fa6');
        text(ctx, 'N', x, sy, { size: 15, color: C.text, weight: 700 });
        const k = ph(p, dec, dec + 0.08);
        if (k < 1) electron(ctx, x + k * 50, sy - k * 40, 5);
      } else {
        ball(ctx, x, sy, 13, 'C');
        if (is14) { ring(ctx, x, sy, 18, C.amber, 2.5); c14++; }
      }
    });
    readout(ctx, 475, 334, `carbon-14: ${c14}`, { size: 18, color: C.amber, edge: C.amber });
    label(ctx, 'not to scale', 556, 297, { size: 14, color: C.dim });
  }
};

export const SCENES_MATTER = {
  'bond-molecule': bondMolecule,
  'same-elements': sameElements,
  'compound-mixture': compoundMixture,
  'plates-bend': platesBend,
  'shells-fill': shellsFill,
  'electron-transfer': electronTransfer,
  'atomic-radius': atomicRadius,
  'successive-ie': successiveIe,
  'ions-form': ionsForm,
  'seesaw-average': seesawAverage,
  'mole-batch': moleBatch,
  'moles-scoops': molesScoops,
  'empirical-ratio': empiricalRatio,
  'ionic-covalent': ionicCovalent,
  'four-solids': fourSolids,
  'coulomb-pull': coulombPull,
  'orbital-shapes': orbitalShapes,
  'imf-bond': imfBond,
  dispersion,
  'dipole-line': dipoleLine,
  'hydrogen-bond': hydrogenBond,
  'ion-dipole': ionDipole,
  'vapor-surface': vaporSurface,
  'crystal-amorphous': crystalAmorphous,
  'cross-linked': crossLinked,
  'ligand-ring': ligandRing,
  'chiral-mirror': chiralMirror,
  'beta-decay': betaDecay,
  'nuclear-notation': nuclearNotation,
  'carbon-clock': carbonClock
};
