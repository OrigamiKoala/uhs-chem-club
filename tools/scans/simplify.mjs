/**
 * scans/simplify.mjs — cut a scanned mesh down to a triangle budget (edge collapse by quadric error, Garland and Heckbert 1997).
 *
 * Half-edge collapses only: a vertex moves onto a neighbour, so every vertex left is one of the scan's own, with its own uv and normal, and the
 * photograph stays exactly where it was. A corner is a position plus the uv and normal it has on one side of a seam ("wedge"). A collapse is
 * allowed only when every wedge of the vertex that goes has a wedge of the other to go to along a triangle on the edge, so a seam can only
 * collapse along itself. Open borders are held by planes standing on them.
 */
export function simplify({ pos, nor, uv, idx }, target, { border = 4 } = {}) {
  const nW = pos.length / 3, key = new Map(), P = new Int32Array(nW), at = [];
  for (let i = 0; i < nW; i++) { const k = `${pos[i * 3]},${pos[i * 3 + 1]},${pos[i * 3 + 2]}`; let p = key.get(k); if (p === undefined) { p = at.length; key.set(k, p); at.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]); } P[i] = p; }
  const tris = []; for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; if (P[t[0]] !== P[t[1]] && P[t[1]] !== P[t[2]] && P[t[0]] !== P[t[2]]) tris.push(t); }
  const n = at.length, Q = Array.from({ length: n }, () => new Float64Array(10)), of = Array.from({ length: n }, () => new Set());
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const face = t => cross(sub(at[P[t[1]]], at[P[t[0]]]), sub(at[P[t[2]]], at[P[t[0]]]));
  const add = (q, m, p, w) => { const d = -dot(m, p), [a, b, c] = m; const v = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (let i = 0; i < 10; i++) q[i] += v[i] * w; };
  const edges = new Map(), ek = (a, b) => (a < b ? a * n + b : b * n + a);
  tris.forEach((t, ti) => {
    const f = face(t), L = Math.hypot(...f) || 1e-12, m = f.map(v => v / L);
    for (let k = 0; k < 3; k++) { add(Q[P[t[k]]], m, at[P[t[k]]], L); of[P[t[k]]].add(ti); const e = ek(P[t[k]], P[t[(k + 1) % 3]]); edges.set(e, (edges.get(e) || 0) + 1); }
  });
  for (const t of tris) for (let k = 0; k < 3; k++) { const a = P[t[k]], b = P[t[(k + 1) % 3]]; if (edges.get(ek(a, b)) !== 1) continue; const e = sub(at[b], at[a]), m = cross(face(t), e), L = Math.hypot(...m); if (L < 1e-14) continue; const u = m.map(v => v / L); for (const p of [a, b]) add(Q[p], u, at[a], dot(e, e) * border); }
  const err = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const cost = (u, v) => { const p = at[v]; return Math.abs(err(Q[u], p)) + Math.abs(err(Q[v], p)) + 1e-12 * dot(sub(at[u], p), sub(at[u], p)); };
  // A binary heap of [cost, u, v, stamp of u, stamp of v].
  const H = [], stamp = new Int32Array(n), gone = new Uint8Array(n), alive = new Uint8Array(tris.length).fill(1);
  const push = e => { let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; };
  const pop = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
  const offer = (u, v) => push([cost(u, v), u, v, stamp[u], stamp[v]]);
  for (const e of edges.keys()) { const a = Math.floor(e / n), b = e % n; offer(a, b); offer(b, a); }
  let left = tris.length;
  while (left > target && H.length) {
    const [, u, v, su, sv] = pop();
    if (gone[u] || gone[v] || stamp[u] !== su || stamp[v] !== sv) continue;
    const go = new Map(); let ok = true, shared = 0;
    for (const ti of of[u]) { const t = tris[ti], i = t.findIndex(w => P[w] === u), j = t.findIndex(w => P[w] === v); if (j < 0) continue; shared++; go.set(t[i], t[j]); }
    for (const ti of of[u]) {
      const t = tris[ti]; if (t.some(w => P[w] === v)) continue; const i = t.findIndex(w => P[w] === u);
      if (!go.has(t[i])) { ok = false; break; }
      const a = face(t), q = at[u]; const pts = t.map(w => at[P[w]]); pts[i] = at[v]; const b = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); void q;
      if (dot(a, b) < 0.25 * Math.hypot(...a) * Math.hypot(...b) || Math.hypot(...b) < 1e-13) { ok = false; break; }
    }
    if (!ok || !shared) continue;
    for (const ti of [...of[u]]) {
      const t = tris[ti];
      if (t.some(w => P[w] === v)) { alive[ti] = 0; left--; for (const w of t) of[P[w]].delete(ti); } else { t[t.findIndex(w => P[w] === u)] = go.get(t[t.findIndex(w => P[w] === u)]); of[v].add(ti); }
    }
    for (let i = 0; i < 10; i++) Q[v][i] += Q[u][i];
    gone[u] = 1; stamp[v]++; const near = new Set(); for (const ti of of[v]) for (const w of tris[ti]) if (P[w] !== v) near.add(P[w]);
    for (const w of near) { offer(v, w); offer(w, v); }
  }
  const map = new Map(), out = { pos: [], nor: [], uv: [], idx: [] };
  tris.forEach((t, ti) => { if (!alive[ti]) return; for (const w of t) { let k = map.get(w); if (k === undefined) { k = map.size; map.set(w, k); out.pos.push(pos[w * 3], pos[w * 3 + 1], pos[w * 3 + 2]); out.nor.push(nor[w * 3], nor[w * 3 + 1], nor[w * 3 + 2]); out.uv.push(uv[w * 2], uv[w * 2 + 1]); } out.idx.push(k); } });
  return out;
}
