// The body `rings` of `src/three/thornmere/outlines.js` before site 5's region was built.
export const outline = {
  rings(ctx, g, r) {
    const { M } = ctx;
    for (const [R, n, h] of [[12, 15, 7], [25, 28, 10], [40, 40, 12.5]]) for (let i = 0; i < n; i++) {
      const a = i / n * 6.283; if ([0, 1].includes((i + Math.round(R)) % 9)) continue;
      const k = h * (0.55 + 0.55 * r()), x = Math.cos(a), z = Math.sin(a), bow = 1.4 + r() * 1.6;
      g.add(part(ctx, rootGeometry([[x * (R - 0.6), k, z * (R - 0.6)], [x * (R + bow * 0.7), k * 0.62, z * (R + bow * 0.7)], [x * (R + bow), k * 0.2, z * (R + bow)], [x * (R + 1.2 + bow), TAR_LEVEL - 0.6, z * (R + 1.2 + bow)]], 0.75, 1.35, { seed: i * 7 + R, seg: 6, steps: 5 }), i % 2 ? M.rootV : M.barkDarkV));
    }
  },
};
