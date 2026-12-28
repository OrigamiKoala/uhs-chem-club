// trace.cpp — the light aboard the Avalon, worked out once: a path tracer for tools/bake-ship.mjs, which builds it and calls it.
//
//   trace <scene.bin> <out dir> rooms|faces [--quick]     rooms: volume and seen; faces: sheet and probes, from the volume left by `rooms`
//
// The scene is triangles with a colour, a light and a flag; lamps give the radiance the game draws them with (three/ship/light-plan.js), the
// star comes in through the glass, and everything else is matt. Three things come out:
//   volume.bin  the light at every point of a grid through the ship, as four numbers a colour (its mean and which way it comes from)
//   sheet.bin   the light on every charted face, a texel every few centimetres: irradiance, and how far the texel can see
//   probes.bin  what is seen from the middle of each room, every way, in radiance: what polished things reflect
//   seen.bin    one byte a triangle: 1 if any of it can be seen from the open air of a room
// Light that has bounced is gathered from the volume, which is worked out first and fed back into itself until it settles; light straight from
// a lamp is always traced to the lamp.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <functional>
#include <mutex>
#include <string>
#include <thread>
#include <vector>
using namespace std;
struct V { float x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V unit(V a) { return a * (1.f / max(1e-20f, len(a))); }
static inline float at(V a, int k) { return k == 0 ? a.x : k == 1 ? a.y : a.z; }
static const float PI = 3.14159265f;
struct Rng { uint64_t s; explicit Rng(uint64_t k) { s = k * 0x9E3779B97F4A7C15ull + 0x1234567; next(); next(); } uint32_t next() { s ^= s >> 12; s ^= s << 25; s ^= s >> 27; return uint32_t((s * 2685821657736338717ull) >> 32); } float f() { return (next() >> 8) * (1.f / 16777216.f); } };
static inline void frame(V n, V &t, V &b) { float s = n.z >= 0 ? 1.f : -1.f, a = -1.f / (s + n.z), c = n.x * n.y * a; t = {1 + s * n.x * n.x * a, s * c, -s * n.x}; b = {c, s + n.y * n.y * a, -n.y}; }

struct Mat { V albedo, emit; float lights, twoSided; };
struct Tri { V a, e1, e2, n; int mat; int id; };
struct Emit { V c, u, v, n, L; float area; };
struct Node { V lo, hi; int left, count; };   // count > 0: a leaf over tris [left, left + count)
static vector<Mat> mats; static vector<Tri> tris; static vector<Node> nodes; static vector<Emit> lamps;
static vector<Tri> glass;   // panes: light goes through, a walker does not
static V starDir, starE, sky;
static int THREADS = max(1u, thread::hardware_concurrency());
static void par(int n, int grain, const function<void(int, int)> &fn) {
  atomic<int> next(0); vector<thread> t;
  for (int k = 0; k < THREADS; k++) t.emplace_back([&] { for (;;) { int a = next.fetch_add(grain); if (a >= n) return; fn(a, min(n, a + grain)); } });
  for (auto &x : t) x.join();
}

static void build() {
  int n = tris.size(); vector<V> cen(n), lo(n), hi(n); vector<int> ord(n);
  for (int i = 0; i < n; i++) {
    const Tri &t = tris[i]; V b = t.a + t.e1, c = t.a + t.e2;
    lo[i] = {min(t.a.x, min(b.x, c.x)), min(t.a.y, min(b.y, c.y)), min(t.a.z, min(b.z, c.z))};
    hi[i] = {max(t.a.x, max(b.x, c.x)), max(t.a.y, max(b.y, c.y)), max(t.a.z, max(b.z, c.z))};
    cen[i] = (lo[i] + hi[i]) * .5f; ord[i] = i;
  }
  nodes.reserve(n * 2); nodes.push_back({{0, 0, 0}, {0, 0, 0}, 0, n});
  vector<int> stack{0};
  auto area = [](V l, V h) { V d = h - l; return d.x * d.y + d.y * d.z + d.z * d.x; };
  while (!stack.empty()) {
    int ni = stack.back(); stack.pop_back(); int s = nodes[ni].left, c = nodes[ni].count;
    V l{1e9, 1e9, 1e9}, h{-1e9, -1e9, -1e9}, cl = l, ch = h;
    auto grow = [](V &l, V &h, V a, V b) { l = {min(l.x, a.x), min(l.y, a.y), min(l.z, a.z)}; h = {max(h.x, b.x), max(h.y, b.y), max(h.z, b.z)}; };
    for (int i = s; i < s + c; i++) { grow(l, h, lo[ord[i]], hi[ord[i]]); grow(cl, ch, cen[ord[i]], cen[ord[i]]); }
    V eps{1e-5f, 1e-5f, 1e-5f}; nodes[ni].lo = l - eps; nodes[ni].hi = h + eps;
    if (c <= 3) continue;
    const int B = 16; float best = 1e30; int bk = -1, bb = 0;
    for (int k = 0; k < 3; k++) {
      float a = at(cl, k), w = at(ch, k) - a; if (w < 1e-6f) continue;
      V bl[B], bh[B]; int bc[B] = {0}; for (int b = 0; b < B; b++) { bl[b] = {1e9, 1e9, 1e9}; bh[b] = {-1e9, -1e9, -1e9}; }
      for (int i = s; i < s + c; i++) { int b = min(B - 1, int((at(cen[ord[i]], k) - a) / w * B)); bc[b]++; grow(bl[b], bh[b], lo[ord[i]], hi[ord[i]]); }
      float ra[B]; int rc[B]; V tl{1e9, 1e9, 1e9}, th{-1e9, -1e9, -1e9}; int t = 0;
      for (int b = B - 1; b > 0; b--) { if (bc[b]) grow(tl, th, bl[b], bh[b]); t += bc[b]; rc[b] = t; ra[b] = t ? area(tl, th) : 0; }
      tl = {1e9, 1e9, 1e9}; th = {-1e9, -1e9, -1e9}; t = 0;
      for (int b = 0; b < B - 1; b++) { if (bc[b]) grow(tl, th, bl[b], bh[b]); t += bc[b]; if (!t || !rc[b + 1]) continue; float cost = area(tl, th) * t + ra[b + 1] * rc[b + 1]; if (cost < best) { best = cost; bk = k; bb = b; } }
    }
    int mid;
    if (bk < 0 || best > area(l, h) * c * 1.0f) { if (c <= 8) continue; mid = s + c / 2; int k = 0; V d = ch - cl; if (d.y > d.x) k = 1; if (d.z > at(d, k)) k = 2; nth_element(ord.begin() + s, ord.begin() + mid, ord.begin() + s + c, [&](int a, int b) { return at(cen[a], k) < at(cen[b], k); }); }
    else { float a = at(cl, bk), w = at(ch, bk) - a; mid = partition(ord.begin() + s, ord.begin() + s + c, [&](int i) { return min(B - 1, int((at(cen[i], bk) - a) / w * B)) <= bb; }) - ord.begin(); }
    int L = nodes.size(); nodes.push_back({{0, 0, 0}, {0, 0, 0}, s, mid - s}); nodes.push_back({{0, 0, 0}, {0, 0, 0}, mid, s + c - mid});
    nodes[ni].left = L; nodes[ni].count = 0; stack.push_back(L); stack.push_back(L + 1);
  }
  vector<Tri> o(n); for (int i = 0; i < n; i++) o[i] = tris[ord[i]]; tris.swap(o);
}
struct Hit { float t; int tri; };
static bool trace(V o, V d, float tmax, Hit &h, bool any = false) {
  V inv{1.f / (fabsf(d.x) < 1e-12f ? 1e-12f : d.x), 1.f / (fabsf(d.y) < 1e-12f ? 1e-12f : d.y), 1.f / (fabsf(d.z) < 1e-12f ? 1e-12f : d.z)};
  auto slab = [&](const Node &n, float t) { float a = (n.lo.x - o.x) * inv.x, b = (n.hi.x - o.x) * inv.x, c = (n.lo.y - o.y) * inv.y, e = (n.hi.y - o.y) * inv.y, f = (n.lo.z - o.z) * inv.z, g = (n.hi.z - o.z) * inv.z;
    float t0 = max(max(min(a, b), min(c, e)), max(min(f, g), 0.f)), t1 = min(min(max(a, b), max(c, e)), min(max(f, g), t)); return t0 <= t1 ? t0 : 1e30f; };
  int st[64], sp = 0; h.t = tmax; h.tri = -1; int ni = 0; if (slab(nodes[0], tmax) > 1e29f) return false;
  for (;;) {
    const Node &n = nodes[ni];
    if (n.count) {
      for (int i = n.left; i < n.left + n.count; i++) {
        const Tri &t = tris[i]; V p = cross(d, t.e2); float det = dot(t.e1, p); if (fabsf(det) < 1e-14f) continue; float iv = 1.f / det; V s = o - t.a; float u = dot(s, p) * iv; if (u < -1e-6f || u > 1.000001f) continue; V q = cross(s, t.e1); float v = dot(d, q) * iv; if (v < -1e-6f || u + v > 1.000001f) continue; float tt = dot(t.e2, q) * iv;
        if (tt > 1e-5f && tt < h.t) { h.t = tt; h.tri = i; if (any) return true; }
      }
    } else {
      float a = slab(nodes[n.left], h.t), b = slab(nodes[n.left + 1], h.t); int L = n.left, R = L + 1; if (b < a) { swap(a, b); swap(L, R); }
      if (a < 1e29f) { if (b < 1e29f) st[sp++] = R; ni = L; continue; }
    }
    if (!sp) break; ni = st[--sp];
  }
  return h.tri >= 0;
}

static bool through(V o, V d, float tmax) { // does the line cross a pane?
  for (const Tri &t : glass) { V p = cross(d, t.e2); float det = dot(t.e1, p); if (fabsf(det) < 1e-14f) continue; float iv = 1.f / det; V s = o - t.a; float u = dot(s, p) * iv; if (u < 0 || u > 1) continue; V q = cross(s, t.e1); float v = dot(d, q) * iv; if (v < 0 || u + v > 1) continue; float tt = dot(t.e2, q) * iv; if (tt > 0 && tt < tmax) return true; }
  return false;
}
// The sky counts only through a pane: a slit between two panels is not a window.
static V outside(V o, V d) { return through(o, d, 100) ? sky : V{0, 0, 0}; }

// ---- the volume ----
struct Grid { V lo; float cell; int nx, ny, nz; } G;
struct SH { V c0, cx, cy, cz; };   // radiance: L(d) ~ c0 + cx dx + cy dy + cz dz
static vector<SH> vol; static vector<uint8_t> open_;
static inline int gi(int x, int y, int z) { return x + G.nx * (y + G.ny * z); }
static SH volAt(const vector<SH> &v, V p) {
  float fx = clamp((p.x - G.lo.x) / G.cell - .5f, 0.f, G.nx - 1.001f), fy = clamp((p.y - G.lo.y) / G.cell - .5f, 0.f, G.ny - 1.001f), fz = clamp((p.z - G.lo.z) / G.cell - .5f, 0.f, G.nz - 1.001f);
  int x = fx, y = fy, z = fz; fx -= x; fy -= y; fz -= z; SH r{{0, 0, 0}, {0, 0, 0}, {0, 0, 0}, {0, 0, 0}};
  for (int k = 0; k < 8; k++) { float w = (k & 1 ? fx : 1 - fx) * (k & 2 ? fy : 1 - fy) * (k & 4 ? fz : 1 - fz); const SH &s = v[gi(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2 & 1))]; r.c0 = r.c0 + s.c0 * w; r.cx = r.cx + s.cx * w; r.cy = r.cy + s.cy * w; r.cz = r.cz + s.cz * w; }
  return r;
}
// Irradiance on a face looking along n: pi c0 + (2 pi / 3) (c1 . n), never below a tenth of the mean.
static V irr(const SH &s, V n) { V d = (s.cx * n.x + s.cy * n.y + s.cz * n.z) * (2 * PI / 3), m = s.c0 * PI; return {max(m.x + d.x, m.x * .1f), max(m.y + d.y, m.y * .1f), max(m.z + d.z, m.z * .1f)}; }
static const float OFF = .055f;

// ---- light straight from the lamps and the star ----
// Which lamps ever reached each block of the volume (and the blocks round it): learned while the volume is lit, then the only ones the faces
// there are lit from. A lamp two bulkheads away is most of the work and none of the light.
static const int BLOCK = 5; static vector<vector<int>> reach; static int BX, BY, BZ;
static int blockAt(V p) { int x = clamp(int((p.x - G.lo.x) / G.cell) / BLOCK, 0, BX - 1), y = clamp(int((p.y - G.lo.y) / G.cell) / BLOCK, 0, BY - 1), z = clamp(int((p.z - G.lo.z) / G.cell) / BLOCK, 0, BZ - 1); return x + BX * (y + BY * z); }
struct Pick { vector<float> cdf; vector<int> hits; const vector<int> *list = nullptr; };
// fn(direction, radiance times solid angle) for each lamp sample that arrives; n null: from every side
static void direct(V p, const V *n, int samples, Rng &r, Pick &k, const V *pts, int np, const function<void(V, V)> &fn) {
  int m = k.list ? k.list->size() : lamps.size(); k.cdf.resize(m); float sum = 0; auto lamp = [&](int i) -> const Emit & { return lamps[k.list ? (*k.list)[i] : i]; };
  for (int i = 0; i < m; i++) { const Emit &e = lamp(i); V d = e.c - p; float d2 = dot(d, d), w = 0, away = -dot(d, e.n), R = e.area; if (away > -sqrtf(R) * .5f) { float side = n ? dot(d, *n) + sqrtf(R) : 1.f; if (side > 0) w = (e.L.x + e.L.y + e.L.z) * e.area * max(away, .05f * sqrtf(d2)) / ((d2 + R * .3f) * sqrtf(d2 + 1e-4f)); if (n) w *= min(1.f, .15f + max(0.f, dot(d, *n)) / sqrtf(d2 + 1e-6f)); } sum += w; k.cdf[i] = sum; }
  if (sum <= 0) return;
  for (int s = 0; s < samples; s++) {
    float x = (s + r.f()) / samples * sum; int i = lower_bound(k.cdf.begin(), k.cdf.end(), x) - k.cdf.begin(); if (i >= m) i = m - 1; float pdf = (k.cdf[i] - (i ? k.cdf[i - 1] : 0)) / sum; if (pdf <= 0) continue;
    const Emit &e = lamp(i); float a = r.f(), b = r.f(); if (a + b > 1) { a = 1 - a; b = 1 - b; } V o = np ? pts[s % np] : p, q = e.c + e.u * (a - 1.f / 3) + e.v * (b - 1.f / 3), d = q - o; float d2 = dot(d, d), l = sqrtf(d2); d = d * (1 / l);
    float ce = -dot(d, e.n); if (ce <= 0 || (n && dot(d, *n) <= 0)) continue; Hit h; if (trace(o, d, l - .004f, h, true)) continue; if (!k.list) k.hits.push_back(i);
    fn(d, e.L * (ce * e.area / max(d2, 1e-4f) / (pdf * samples)));
  }
}
static void star(V p, const V *n, int samples, Rng &r, const function<void(V, V)> &fn) {
  if (n && dot(*n, starDir) <= 0) return; V t, b; frame(starDir, t, b); int hit = 0;
  for (int s = 0; s < samples; s++) { float a = r.f() * 2 * PI, q = sqrtf(r.f()) * .006f; Hit h; V d = unit(starDir + t * (cosf(a) * q) + b * (sinf(a) * q)); if (!trace(p, d, 100, h, true) && through(p, d, 100)) hit++; }
  if (hit) fn(starDir, starE * (float(hit) / samples));
}
// What a gathering ray brings back: the lamp itself is left out where `lampsToo` is false, having been traced to.
static V seen(V o, V d, const Hit &h, const vector<SH> &v, bool lampsToo, bool &back) {
  back = false; const Tri &t = tris[h.tri]; const Mat &m = mats[t.mat]; V n = t.n; if (dot(n, d) > 0) { if (m.twoSided > 0) n = n * -1.f; else { back = true; return {0, 0, 0}; } }
  V L{0, 0, 0}; if (lampsToo || !(m.lights > 0)) L = m.emit; V p = o + d * h.t + n * OFF; V e = irr(volAt(v, p), n); return L + m.albedo * e * (1 / PI);
}

int main(int argc, char **argv) {
  bool rooms = !strcmp(argv[3], "rooms"), quick = argc > 4; string out = argv[2]; auto T0 = chrono::steady_clock::now(); auto say = [&](const char *s) { printf("  [%4.0f s] %s\n", chrono::duration<float>(chrono::steady_clock::now() - T0).count(), s); fflush(stdout); };
  FILE *f = fopen(argv[1], "rb"); auto rd = [&](void *p, size_t n) { if (fread(p, 1, n, f) != n) { fprintf(stderr, "short scene\n"); exit(1); } };
  int32_t H[8]; rd(H, sizeof H); int nm = H[0], nt = H[1], nc = H[2], np = H[3], sheetW = H[4], sheetH = H[5], ns = H[6];
  float S[16]; rd(S, sizeof S); starDir = unit({S[0], S[1], S[2]}); starE = {S[3], S[4], S[5]}; sky = {S[6], S[7], S[8]}; G.lo = {S[9], S[10], S[11]}; G.cell = S[15]; G.nx = ceilf((S[12] - S[9]) / G.cell); G.ny = ceilf((S[13] - S[10]) / G.cell); G.nz = ceilf((S[14] - S[11]) / G.cell); BX = G.nx / BLOCK + 1; BY = G.ny / BLOCK + 1; BZ = G.nz / BLOCK + 1;
  mats.resize(nm); rd(mats.data(), nm * sizeof(Mat));
  vector<float> P(nt * 9); rd(P.data(), P.size() * 4); vector<int32_t> M(nt); rd(M.data(), nt * 4);
  struct Chart { V o, u, v, n; float du, dv; int32_t x, y, w, h; }; vector<Chart> charts(nc); if (nc) rd(charts.data(), nc * sizeof(Chart)); vector<V> probe(np); rd(probe.data(), np * sizeof(V)); vector<V> seeds(ns); rd(seeds.data(), ns * sizeof(V)); vector<float> plan(H[7] * 2); rd(plan.data(), plan.size() * 4); fclose(f);
  // The ship seen from above: nothing outside this line is aboard, whatever slit leads there.
  auto aboard = [&](V p) { bool in = false; for (int i = 0, n = H[7], j = n - 1; i < n; j = i++) { float xi = plan[i * 2], zi = plan[i * 2 + 1], xj = plan[j * 2], zj = plan[j * 2 + 1]; if ((zi > p.z) != (zj > p.z) && p.x < (xj - xi) * (p.z - zi) / (zj - zi) + xi) in = !in; } return in; };
  for (int i = 0; i < nt; i++) { const float *p = &P[i * 9]; Tri t; t.a = {p[0], p[1], p[2]}; t.e1 = V{p[3], p[4], p[5]} - t.a; t.e2 = V{p[6], p[7], p[8]} - t.a; V n = cross(t.e1, t.e2); if (len(n) < 1e-12f) continue; t.n = unit(n); t.mat = M[i]; t.id = i; if (mats[M[i]].lights < 0) { glass.push_back(t); continue; } tris.push_back(t);
    const Mat &m = mats[M[i]]; if (m.lights > 0) { // in pieces no longer than a hand or two, so that near and far parts of a long lamp are told apart
      function<void(V, V, V, int)> cut = [&](V a, V b, V c, int depth) { float ab = len(b - a), bc = len(c - b), ca = len(a - c), L = max(ab, max(bc, ca)); if (L > .35f && depth < 9) { if (L == ab) { V k = (a + b) * .5f; cut(a, k, c, depth + 1); cut(k, b, c, depth + 1); } else if (L == bc) { V k = (b + c) * .5f; cut(a, b, k, depth + 1); cut(a, k, c, depth + 1); } else { V k = (a + c) * .5f; cut(a, b, k, depth + 1); cut(k, b, c, depth + 1); } return; }
        V x = cross(b - a, c - a); float ar = len(x) * .5f; if (ar < 2e-5f) return; lamps.push_back({(a + b + c) * (1.f / 3), b - a, c - a, unit(x), m.emit, ar}); };
      { float L = max(len(t.e1), max(len(t.e2), len(t.e1 - t.e2))); if (L > .1f && len(n) / L < .012f) continue; }   // the bevel of a long lens: nothing to add
      cut(t.a, t.a + t.e1, t.a + t.e2, 0); } }
  build(); { char s[160]; snprintf(s, 160, "%zu triangles, %zu lamp pieces, grid %d x %d x %d", tris.size(), lamps.size(), G.nx, G.ny, G.nz); say(s); }

  int N = G.nx * G.ny * G.nz;
  if (rooms) {
  // The open air: grid points that can be walked to from the middle of a room without passing through anything.
  open_.assign(N, 0); auto pos = [&](int x, int y, int z) { return V{G.lo.x + (x + .5f) * G.cell, G.lo.y + (y + .5f) * G.cell, G.lo.z + (z + .5f) * G.cell}; };
  { vector<int> q; for (V s : seeds) { int x = (s.x - G.lo.x) / G.cell, y = (s.y - G.lo.y) / G.cell, z = (s.z - G.lo.z) / G.cell; int i = gi(x, y, z); if (!open_[i]) { open_[i] = 1; q.push_back(i); } }
    while (!q.empty()) { int i = q.back(); q.pop_back(); int x = i % G.nx, y = i / G.nx % G.ny, z = i / G.nx / G.ny; const int D[6][3] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}}; for (auto &d : D) { int a = x + d[0], b = y + d[1], c = z + d[2]; if (a < 0 || b < 0 || c < 0 || a >= G.nx || b >= G.ny || c >= G.nz) continue; int j = gi(a, b, c); if (open_[j] || !aboard(pos(a, b, c))) continue; Hit h; V dir{float(d[0]), float(d[1]), float(d[2])}; if (trace(pos(x, y, z), dir, G.cell, h, true) || through(pos(x, y, z), dir, G.cell)) continue; open_[j] = 1; q.push_back(j); } } }
  vector<int> cells; for (int i = 0; i < N; i++) if (open_[i]) cells.push_back(i); { char s[100]; snprintf(s, 100, "%zu of %d points in the open", cells.size(), N); say(s); }

  // Every closed point takes the light of the open one nearest it, so a reading near a wall never mixes in the dark behind the panel.
  auto fill = [&](vector<SH> &v) { vector<uint8_t> have = open_; vector<int> front = cells; while (!front.empty()) { vector<int> nx; vector<uint8_t> h2 = have; for (int i : front) { int x = i % G.nx, y = i / G.nx % G.ny, z = i / G.nx / G.ny; for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { if (!a && !b && !c) continue; int X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= G.nx || Y >= G.ny || Z >= G.nz) continue; int j = gi(X, Y, Z); if (h2[j]) continue; h2[j] = 1; SH s{{0, 0, 0}, {0, 0, 0}, {0, 0, 0}, {0, 0, 0}}; float w = 0; for (int c2 = -1; c2 <= 1; c2++) for (int b2 = -1; b2 <= 1; b2++) for (int a2 = -1; a2 <= 1; a2++) { int X2 = X + a2, Y2 = Y + b2, Z2 = Z + c2; if (X2 < 0 || Y2 < 0 || Z2 < 0 || X2 >= G.nx || Y2 >= G.ny || Z2 >= G.nz) continue; int k = gi(X2, Y2, Z2); if (!have[k]) continue; float q = 1.f / (abs(a2) + abs(b2) + abs(c2)); s.c0 = s.c0 + v[k].c0 * q; s.cx = s.cx + v[k].cx * q; s.cy = s.cy + v[k].cy * q; s.cz = s.cz + v[k].cz * q; w += q; } w = 1 / w; v[j] = {s.c0 * w, s.cx * w, s.cy * w, s.cz * w}; nx.push_back(j); } } have.swap(h2); front.swap(nx); } };

  SH zero{{0, 0, 0}, {0, 0, 0}, {0, 0, 0}, {0, 0, 0}}; vector<SH> dir(N, zero); vol.assign(N, zero);
  // radiance arriving over a solid angle, taken into the four numbers: c0 = 1/(4 pi) sum, c1 = 3/(4 pi) sum d
  auto add = [](SH &s, V d, V Lw) { const float a = 1 / (4 * PI), b = 3 / (4 * PI); s.c0 = s.c0 + Lw * a; s.cx = s.cx + Lw * (b * d.x); s.cy = s.cy + Lw * (b * d.y); s.cz = s.cz + Lw * (b * d.z); };
  vector<vector<uint8_t>> mark(BX * BY * BZ); mutex mk;
  par(cells.size(), 256, [&](int a, int b) { Pick k; for (int c = a; c < b; c++) { int i = cells[c]; Rng r(i + 1); k.hits.clear(); V p = pos(i % G.nx, i / G.nx % G.ny, i / G.nx / G.ny); SH s = zero; auto put = [&](V d, V L) { add(s, d, L); }; direct(p, nullptr, quick ? 24 : 96, r, k, nullptr, 0, put); star(p, nullptr, 8, r, put); dir[i] = s; lock_guard<mutex> g(mk); auto &m = mark[blockAt(p)]; if (m.empty()) m.assign(lamps.size(), 0); for (int h : k.hits) m[h] = 1; } });
  { FILE *o = fopen((out + "/reach.bin").c_str(), "wb"); for (int z = 0; z < BZ; z++) for (int y = 0; y < BY; y++) for (int x = 0; x < BX; x++) { vector<uint8_t> u(lamps.size(), 0); for (int c = max(0, z - 1); c <= min(BZ - 1, z + 1); c++) for (int b = max(0, y - 1); b <= min(BY - 1, y + 1); b++) for (int a = max(0, x - 1); a <= min(BX - 1, x + 1); a++) { auto &m = mark[a + BX * (b + BY * c)]; for (size_t i = 0; i < m.size(); i++) u[i] |= m[i]; } vector<int32_t> l; for (size_t i = 0; i < u.size(); i++) if (u[i]) l.push_back(i); int32_t n = l.size(); fwrite(&n, 4, 1, o); fwrite(l.data(), 4, n, o); } fclose(o); }
  vol = dir; fill(vol); say("lamps and star into the volume");
  int bounces = quick ? 3 : 6, rays = quick ? 48 : 160;
  for (int bn = 0; bn < bounces; bn++) { vector<SH> nx = dir; int R = bn == bounces - 1 ? rays * 2 : rays;
    par(cells.size(), 256, [&](int a, int b) { for (int c = a; c < b; c++) { int i = cells[c]; Rng r(i * 31ull + bn * 7919 + 5); V p = pos(i % G.nx, i / G.nx % G.ny, i / G.nx / G.ny); SH s = zero; float u0 = r.f(), v0 = r.f(); for (int k = 0; k < R; k++) { float z = 1 - 2 * (k + u0) / R, ph = 2 * PI * (k * .61803398875f + v0), q = sqrtf(max(0.f, 1 - z * z)); V d{q * cosf(ph), q * sinf(ph), z}; Hit h; V L; if (trace(p, d, 100, h)) { bool bk; L = seen(p, d, h, vol, false, bk); } else L = outside(p, d); add(s, d, L * (4 * PI / R)); } SH &o = nx[i]; o.c0 = o.c0 + s.c0; o.cx = o.cx + s.cx; o.cy = o.cy + s.cy; o.cz = o.cz + s.cz; } });
    fill(nx); vol.swap(nx); char s[60]; snprintf(s, 60, "bounce %d", bn + 1); say(s); }
  { FILE *o = fopen((out + "/volume.bin").c_str(), "wb"); int32_t h[4] = {G.nx, G.ny, G.nz, 0}; float g[4] = {G.lo.x, G.lo.y, G.lo.z, G.cell}; fwrite(h, 4, 4, o); fwrite(g, 4, 4, o); fwrite(vol.data(), sizeof(SH), N, o); fwrite(open_.data(), 1, N, o); fclose(o); }

  // What can be seen: from points on each triangle, does a ray come out where the open air is?
  auto inOpen = [&](V p) { int x = floorf((p.x - G.lo.x) / G.cell), y = floorf((p.y - G.lo.y) / G.cell), z = floorf((p.z - G.lo.z) / G.cell); if (x < 0 || y < 0 || z < 0 || x >= G.nx || y >= G.ny || z >= G.nz) return false; return open_[gi(x, y, z)] > 0; };
  // A place well out in a room, one a body or an eye could be: open, and open a step to every side.
  vector<uint8_t> clear(N, 0); for (int i : cells) { int x = i % G.nx, y = i / G.nx % G.ny, z = i / G.nx / G.ny; bool ok = true; for (int c = -1; c <= 1 && ok; c++) for (int b = -1; b <= 1 && ok; b++) for (int a = -1; a <= 1 && ok; a++) { int X = x + a, Y = y + b, Z = z + c; ok = X >= 0 && Y >= 0 && Z >= 0 && X < G.nx && Y < G.ny && Z < G.nz && open_[gi(X, Y, Z)]; } clear[i] = ok; }
  auto inClear = [&](V p) { int x = floorf((p.x - G.lo.x) / G.cell), y = floorf((p.y - G.lo.y) / G.cell), z = floorf((p.z - G.lo.z) / G.cell); if (x < 0 || y < 0 || z < 0 || x >= G.nx || y >= G.ny || z >= G.nz) return false; return clear[gi(x, y, z)] > 0; };
  auto escapes = [&](V p, V n, Rng &r, int rays) { V t, b; frame(n, t, b); for (int k = 0; k < rays; k++) { float u = r.f(), a = 2 * PI * r.f(), z = .02f + .98f * u, q = sqrtf(1 - z * z); V d = t * (q * cosf(a)) + b * (q * sinf(a)) + n * z; Hit h; float L = trace(p, d, 9, h) ? h.t : 9; for (float s = .05f; s < L; s += .07f) if (inClear(p + d * s)) return true; } return false; };
  vector<uint8_t> vis(nt, 0);
  par(tris.size(), 512, [&](int a, int b) { for (int i = a; i < b; i++) { const Tri &t = tris[i]; Rng r(t.id * 17ull + 3); float ar = len(cross(t.e1, t.e2)) * .5f; int pts = min(60, 5 + int(ar / .003f)); bool ok = false; for (int k = 0; k < pts && !ok; k++) { float u, v; if (k == 0) u = v = 1.f / 3; else if (k < 4) { u = k == 1 ? .94f : .03f; v = k == 2 ? .94f : .03f; } else { u = r.f(); v = r.f(); if (u + v > 1) { u = 1 - u; v = 1 - v; } } V p = t.a + t.e1 * u + t.e2 * v; ok = escapes(p + t.n * .0015f, t.n, r, quick ? 8 : 20) || (mats[t.mat].twoSided > 0 && escapes(p - t.n * .0015f, t.n * -1.f, r, 12)); } vis[t.id] = ok; } });
  { FILE *o = fopen((out + "/seen.bin").c_str(), "wb"); fwrite(vis.data(), 1, nt, o); fclose(o); int c = 0; for (auto v : vis) c += v; char s[80]; snprintf(s, 80, "%d of %d triangles can be seen", c, nt); say(s); }

  return 0; }
  { FILE *i = fopen((out + "/volume.bin").c_str(), "rb"); fseek(i, 32, SEEK_SET); vol.resize(N); if (fread(vol.data(), sizeof(SH), N, i) != size_t(N)) return 1; fclose(i); }
  { FILE *i = fopen((out + "/reach.bin").c_str(), "rb"); reach.resize(BX * BY * BZ); double all = 0; for (auto &l : reach) { int32_t n; if (fread(&n, 4, 1, i) != 1) return 1; l.resize(n); if (n && fread(l.data(), 4, n, i) != size_t(n)) return 1; all += n; } fclose(i); printf("  %.0f lamp pieces a block\n", all / reach.size()); }

  // The sheet: r g b irradiance, and the open sky of the texel (1 nothing within half a metre, 0 shut in).
  if (sheetW) { vector<float> sheet(size_t(sheetW) * sheetH * 4, -1.f); struct Row { int c, y; }; vector<Row> rows; for (int c = 0; c < nc; c++) if (charts[c].x >= 0) for (int y = 0; y < charts[c].h; y++) rows.push_back({c, y}); int LS = quick ? 16 : 64, GR = quick ? 48 : 220;
    par(rows.size(), 8, [&](int a, int b) { Pick k; for (int q = a; q < b; q++) { const Chart &c = charts[rows[q].c]; int y = rows[q].y; Rng r(rows[q].c * 100003ull + y * 37 + 11); V T, B; frame(c.n, T, B); for (int x = 0; x < c.w; x++) {
      float *px = &sheet[(size_t(c.y + y) * sheetW + c.x + x) * 4]; float fu = float(x) / (c.w - 1) * c.du, fv = float(y) / (c.h - 1) * c.dv, su = c.du / (c.w - 1), sv = c.dv / (c.h - 1);
      // Points about the texel's middle, kept on the face; those with something standing on them are left out.
      V pts[8]; int np = 0; for (int j = 0; j < 14 && np < 8; j++) { float u = clamp(fu + (r.f() - .5f) * su, .002f, c.du - .002f), v = clamp(fv + (r.f() - .5f) * sv, .002f, c.dv - .002f); V p = c.o + c.u * u + c.v * v + c.n * .0025f; Hit h; V up = unit(c.n + T * (r.f() - .5f) * .3f + B * (r.f() - .5f) * .3f); if (trace(p, up, 100, h) && dot(tris[h.tri].n, up) > 0 && !(mats[tris[h.tri].mat].twoSided > 0)) continue; pts[np++] = p; }
      if (np < 2) continue; V E{0, 0, 0}; auto put = [&](V d, V L) { E = E + L * max(0.f, dot(d, c.n)); }; V mid{0, 0, 0}; for (int j = 0; j < np; j++) mid = mid + pts[j] * (1.f / np); k.list = &reach[blockAt(mid)]; direct(mid, &c.n, LS, r, k, pts, np, put); V D = E; for (int j = 0; j < np; j++) { E = {0, 0, 0}; star(pts[j], &c.n, 4, r, put); D = D + E * (1.f / np); }
      V I{0, 0, 0}; float ao = 0, u0 = r.f(), v0 = r.f(); int n = 0; for (int j = 0; j < GR; j++) { float u = (j + u0) / GR, ph = 2 * PI * (j * .61803398875f + v0), q2 = sqrtf(u), z = sqrtf(max(0.f, 1 - u)); V d = unit(T * (q2 * cosf(ph)) + B * (q2 * sinf(ph)) + c.n * z); Hit h; V L; V p = pts[j % np]; bool bk = false; if (trace(p, d, 100, h)) { L = seen(p, d, h, vol, false, bk); if (bk) { ao += 0; n++; continue; } ao += min(1.f, h.t / .45f); } else { L = outside(p, d); ao += 1; } I = I + L; n++; }
      E = D + I * (PI / max(1, n)); px[0] = E.x; px[1] = E.y; px[2] = E.z; px[3] = ao / max(1, n); } } });
    // Smooth the grain out within each chart, where neighbours are alike; then run the light on under what stands on it.
    par(nc, 16, [&](int a, int b) { vector<float> t, o; for (int q = a; q < b; q++) { const Chart &c = charts[q]; if (c.x < 0) continue; int W = c.w, Hh = c.h; t.resize(W * Hh * 4); auto src = [&](int x, int y) { return &sheet[(size_t(c.y + y) * sheetW + c.x + x) * 4]; }; for (int y = 0; y < Hh; y++) memcpy(&t[y * W * 4], src(0, y), W * 16); o = t;
      for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { const float *m = &t[(y * W + x) * 4]; if (m[0] < 0) continue; float lm = m[0] + m[1] + m[2], s[4] = {0, 0, 0, 0}, w = 0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= Hh) continue; const float *e = &t[(Y * W + X) * 4]; if (e[0] < 0) continue; float le = e[0] + e[1] + e[2], dl = (le - lm) / (lm + le + 1e-3f) * 2, da = e[3] - m[3], g = expf(-(i * i + j * j) * .35f - dl * dl * 60 - da * da * 40); for (int z = 0; z < 4; z++) s[z] += e[z] * g; w += g; } for (int z = 0; z < 4; z++) o[(y * W + x) * 4 + z] = s[z] / w; }
      for (int pass = 0; pass < 400; pass++) { bool any = false; t = o; for (int y = 0; y < Hh; y++) for (int x = 0; x < W; x++) { float *m = &o[(y * W + x) * 4]; if (m[0] >= 0) continue; float s[4] = {0, 0, 0, 0}; int w = 0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { int X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= W || Y >= Hh) continue; const float *e = &t[(Y * W + X) * 4]; if (e[0] < 0) continue; for (int z = 0; z < 4; z++) s[z] += e[z]; w++; } if (w) { for (int z = 0; z < 4; z++) m[z] = s[z] / w; any = true; } } if (!any) break; }
      for (int y = 0; y < Hh; y++) memcpy(src(0, y), &o[y * W * 4], W * 16); } });
    FILE *o = fopen((out + "/sheet.bin").c_str(), "wb"); fwrite(sheet.data(), 4, sheet.size(), o); fclose(o); say("sheet"); }

  // The rooms as polished things see them: an octahedral square a probe, y up, averaged over each texel; direct light on what is seen is in the volume.
  { const int R = 256; int AA = quick ? 3 : 12; vector<float> px(size_t(np) * R * R * 3); par(np * R, 4, [&](int a, int b) { for (int q = a; q < b; q++) { int p = q / R, y = q % R; Rng r(q * 977ull + 1); for (int x = 0; x < R; x++) { V s{0, 0, 0}; for (int k = 0; k < AA; k++) { float u = (x + r.f()) / R * 2 - 1, v = (y + r.f()) / R * 2 - 1; V d{u, 1 - fabsf(u) - fabsf(v), v}; if (d.y < 0) { float X = d.x, Z = d.z; d.x = (1 - fabsf(Z)) * (X >= 0 ? 1.f : -1.f); d.z = (1 - fabsf(X)) * (Z >= 0 ? 1.f : -1.f); } d = unit(d); Hit h; bool bk; if (trace(probe[p], d, 100, h)) s = s + seen(probe[p], d, h, vol, true, bk); else s = s + outside(probe[p], d); } float *o = &px[((size_t(p) * R + y) * R + x) * 3]; o[0] = s.x / AA; o[1] = s.y / AA; o[2] = s.z / AA; } } });
    FILE *o = fopen((out + "/probes.bin").c_str(), "wb"); fwrite(px.data(), 4, px.size(), o); fclose(o); say("probes"); }
  return 0;
}
