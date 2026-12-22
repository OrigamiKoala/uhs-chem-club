// Cut from src/learn/concepts/scenes-matter.js (registered as 'chiral-mirror').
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

