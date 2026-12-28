/**
 * ground.js — Where an assault stands in a world: the line the player runs along in front of the boss, and how much open ground there is
 * either side of the middle of it. Pure, so `verify:fights` can ask it about every world.
 */
export const LINE = { dist: 8.2, min: 3.2, max: 5.2, clear: 0.55, step: 0.45 };

/** @param {{ bossPos: number[], playerPos: number[] }} spot  @param {{ colliders?: object[], getTerrainHeight: Function }} world */
export function lineOf(spot, world) {
  const dx = spot.playerPos[0] - spot.bossPos[0], dz = spot.playerPos[2] - spot.bossPos[2], n = Math.hypot(dx, dz) || 1, dir = [dx / n, dz / n], right = [dir[1], -dir[0]], at = (x, z = 0) => [spot.bossPos[0] + dir[0] * (LINE.dist - z) + right[0] * x, spot.bossPos[2] + dir[1] * (LINE.dist - z) + right[1] * x];
  const h = (x, z) => { const [a, b] = at(x, z); return world?.getTerrainHeight?.(a, b) ?? 0; }, h0 = h(0, 0);
  const shut = (x, z) => { const [a, b] = at(x, z), r = LINE.clear, y = h(x, z); if (Math.abs(y - h0) > LINE.step) return true; return (world?.colliders || []).some(c => { if (c.off) return false; if (Number.isFinite(c.maxY) && c.maxY < y + 0.25) return false; if (Number.isFinite(c.minY) && c.minY > y + 2.2) return false; return c.radius != null ? Math.hypot(a - c.x, b - c.z) < c.radius + r : a > c.minX - r && a < c.maxX + r && b > c.minZ - r && b < c.maxZ + r; }); };
  let half = LINE.max; for (const s of [-1, 1]) for (let x = 0; x <= half; x += 0.1) if (shut(s * x, 0) || shut(s * x, 1.2)) { half = Math.max(0, x - 0.1); break; }
  return { dir, right, half, height: h0, at };
}
