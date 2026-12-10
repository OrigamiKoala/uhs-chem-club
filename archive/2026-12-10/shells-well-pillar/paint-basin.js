// Retired 2026-12-10 from src/learn/table/kits/shells-draw.js paintWell (Lanternfall why pass): the basin icon the energy test drew.
// The body of paintWell between its frame setup and its readouts; not imported.
  // Stylized potential energy well (tiered basin)
  const sc = F.sc;
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = Math.max(1.4, sc * 0.8);
  ctx.beginPath();
  ctx.moveTo(cx - 10 * sc, top + 2 * sc);
  ctx.lineTo(cx - 7 * sc, top + 10 * sc);
  ctx.lineTo(cx - 4 * sc, top + 10 * sc);
  ctx.lineTo(cx - 3 * sc, top + 14 * sc);
  ctx.lineTo(cx + 3 * sc, top + 14 * sc);
  ctx.lineTo(cx + 4 * sc, top + 10 * sc);
  ctx.lineTo(cx + 7 * sc, top + 10 * sc);
  ctx.lineTo(cx + 10 * sc, top + 2 * sc);
  ctx.stroke();

  // Basin bottom rung (ground state well, 1s)
  ctx.strokeStyle = read?.isGround ? '#78a142' : DUST;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 3 * sc, top + 14 * sc);
  ctx.lineTo(cx + 3 * sc, top + 14 * sc);
  ctx.stroke();
  ctx.lineWidth = 1;

  // Potential gradient arrow pointing down into the well
  ctx.strokeStyle = read?.isExcited ? AMBER : DIM;
  ctx.beginPath();
  ctx.moveTo(cx, top + 3 * sc);
  ctx.lineTo(cx, top + 8 * sc);
  ctx.lineTo(cx - 1.5 * sc, top + 6.5 * sc);
  ctx.moveTo(cx, top + 8 * sc);
  ctx.lineTo(cx + 1.5 * sc, top + 6.5 * sc);
  ctx.stroke();

