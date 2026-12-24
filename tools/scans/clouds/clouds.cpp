// clouds.cpp — Bellows' cloud sea, drawn once as a real volume and saved as pictures (prep_bellows_sky.py runs it).
//
//   g++ -O3 -march=native -ffast-math -fopenmp clouds.cpp -o clouds
//   clouds <mode> <outdir> [key=value ...]         modes: pano  near  heads  wisps
//
// The cloud is one density function: a deck of cells whose tops billow about SEA, cumulus heads standing out of it, both roughened by five sizes
// of inverted Worley noise (cauliflower) and frayed by Perlin noise. Light: the sun's depth and the sky's share are worked out on three nested
// grids; each view sample takes them from there, adds its own last few metres, and sums eight orders of scattering (each wider and less
// absorbed than the last). x east, y up, z south, metres; the works stand about the origin.
//
//   pano   everything past R0, seen from the middle of the works: RGB premultiplied + alpha, W x H over elevations E0..E1 (row 0 = E1)
//          (pano_d.f32: how far off the cloud seen there is)
//   near   a square of side NEAR_M: height of the visible top, and its light as seen from the middle of the works
//   heads  one picture a standing head, seen from the middle of the works, with alpha
//   wisps  small torn clouds on their own, with alpha
// All floats, little-endian, linear light; the sun gives a white face turned to it E_SUN / pi.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <vector>
#include <string>
#include <map>
#include <algorithm>
#include <functional>
using namespace std;
struct V { float x, y, z; };
static inline V operator+(V a, V b) { return { a.x + b.x, a.y + b.y, a.z + b.z }; }
static inline V operator-(V a, V b) { return { a.x - b.x, a.y - b.y, a.z - b.z }; }
static inline V operator*(V a, float k) { return { a.x * k, a.y * k, a.z * k }; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V unit(V a) { return a * (1 / len(a)); }
static inline float clamp01(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
static inline float sstep(float a, float b, float x) { float t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }

static const float SEA = -46, PI = 3.14159265f;
static const V EYE = { 0, 8, 20 };                                  // the middle of the works
static V SUN;                                                       // toward the sun (atmosphere.js SUN_DIR)
static float E_SUN = 8.f; static const V SUNC = { 1.f, .955f, .875f };
static float AOCT = .62f, BOCT = .56f;
static float SIGMA = .16f;                                          // extinction inside, 1/m
static map<string, string> ARG;
static float arg(const char* k, float d) { auto i = ARG.find(k); return i == ARG.end() ? d : atof(i->second.c_str()); }

// ------------------------------------------------------------------ noise volumes, 128^3, tiling
static const int N = 128;
static vector<float> WOR, PER;
static uint32_t h3(uint32_t x, uint32_t y, uint32_t z, uint32_t s) { uint32_t h = x * 374761393u ^ y * 668265263u ^ z * 2147483647u ^ s * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
static inline float rnd(uint32_t h) { return (h & 0xffffff) / 16777216.f; }
static float worleyRaw(float x, float y, float z, int per, uint32_t seed) {
  int ix = floorf(x), iy = floorf(y), iz = floorf(z); float best = 9;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    int cx = ((ix + i) % per + per) % per, cy = ((iy + j) % per + per) % per, cz = ((iz + k) % per + per) % per;
    float px = ix + i + rnd(h3(cx, cy, cz, seed)), py = iy + j + rnd(h3(cx, cy, cz, seed + 1)), pz = iz + k + rnd(h3(cx, cy, cz, seed + 2));
    float d = (px - x) * (px - x) + (py - y) * (py - y) + (pz - z) * (pz - z); if (d < best) best = d;
  }
  return sqrtf(best);
}
static float perlinRaw(float x, float y, float z, int per, uint32_t seed) {
  int ix = floorf(x), iy = floorf(y), iz = floorf(z); float fx = x - ix, fy = y - iy, fz = z - iz;
  auto g = [&](int i, int j, int k) { uint32_t h = h3(((ix + i) % per + per) % per, ((iy + j) % per + per) % per, ((iz + k) % per + per) % per, seed); float a = rnd(h) * 2 * PI, c = rnd(h * 1664525u + 1013904223u) * 2 - 1, s = sqrtf(1 - c * c); return cosf(a) * s * (fx - i) + sinf(a) * s * (fy - j) + c * (fz - k); };
  auto f = [](float t) { return t * t * t * (t * (t * 6 - 15) + 10); }; float u = f(fx), v = f(fy), w = f(fz);
  return mixf(mixf(mixf(g(0, 0, 0), g(1, 0, 0), u), mixf(g(0, 1, 0), g(1, 1, 0), u), v), mixf(mixf(g(0, 0, 1), g(1, 0, 1), u), mixf(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
static void makeNoise() {
  WOR.resize(N * N * N); PER.resize(N * N * N);
#pragma omp parallel for
  for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
    float s = 8.f / N;                                              // eight cells across the volume
    WOR[(k * N + j) * N + i] = 1 - min(1.f, worleyRaw(i * s, j * s, k * s, 8, 7) * 1.05f);
    float p = 0, a = .6f; int q = 8; for (int o = 0; o < 3; o++, a *= .5f, q *= 2) p += a * perlinRaw(i * (float)q / N, j * (float)q / N, k * (float)q / N, q, 31 + o);
    PER[(k * N + j) * N + i] = p;
  }
}
static inline float tri(const vector<float>& t, float x, float y, float z) {   // x in cells of 1/8 volume
  x *= N / 8.f; y *= N / 8.f; z *= N / 8.f;
  float fx = floorf(x), fy = floorf(y), fz = floorf(z); int i = (int)fx & (N - 1), j = (int)fy & (N - 1), k = (int)fz & (N - 1), i1 = (i + 1) & (N - 1), j1 = (j + 1) & (N - 1), k1 = (k + 1) & (N - 1);
  fx = x - fx; fy = y - fy; fz = z - fz; const float* T = t.data();
  auto L = [&](int a, int b) { const float* r = T + (a * N + b) * N; return r[i] + (r[i1] - r[i]) * fx; };
  float a = L(k, j), b = L(k, j1), c = L(k1, j), d = L(k1, j1); a += (b - a) * fy; c += (d - c) * fy; return a + (c - a) * fz;
}
static inline float wor(V p, float l) { return tri(WOR, p.x / l, p.y / l, p.z / l); }
static inline float per(V p, float l) { return tri(PER, p.x / l, p.y / l, p.z / l); }

// ------------------------------------------------------------------ the cloud
struct Puff { V c; float r, q; };                                   // q: squash of its height
struct Head { V c; float R, top; vector<Puff> p; };
static vector<Head> HEADS;
struct Rng { uint32_t s; float operator()() { s = s * 1664525u + 1013904223u; return ((s >> 8) & 0xffffff) / 16777216.f; } };
static Head makeHead(float x, float z, float R, float tall, uint32_t seed) {
  Head h; h.c = { x, SEA, z }; h.R = R; h.top = SEA; Rng r{ seed }; for (int i = 0; i < 8; i++) r();
  // A cumulus is a pile of turrets: broad at the foot, two or three of them pushed up past the rest, each carrying smaller ones on its shoulders.
  int towers = 5 + (int)(r() * 4.f);
  for (int t = 0; t < towers; t++) {
    float a = r() * 2 * PI, d = R * .95f * sqrtf(r()) * (t ? 1 : .25f), tx = x + cosf(a) * d, tz = z + sinf(a) * d, rise = tall * (t ? (.30f + .55f * r()) * (1.12f - .55f * d / R) : 1);
    int n = 3 + (int)(rise / (R * .26f));
    for (int i = 0; i < n; i++) {
      float f = (i + .5f) / n, w = R * mixf(.60f, .33f, f * f) * (.78f + .4f * r()) * (t ? .82f : 1), b = r() * 2 * PI, e = R * .24f;
      Puff q{ { tx + cosf(b) * e, SEA - R * .1f + f * rise, tz + sinf(b) * e }, w, .82f }; h.p.push_back(q);
      for (int m = 0; m < 5; m++) { float c = r() * 2 * PI, s = w * (.30f + .24f * r()), y = r() * .95f - .1f, g = w * .88f * sqrtf(1 - y * y); V o{ cosf(c) * g, w * .8f * y, sinf(c) * g }; h.p.push_back({ q.c + o, s, .9f }); }
    }
  }
  for (int i = 0; i < 22; i++) { float a = r() * 2 * PI, d = R * (.7f + .9f * r()), s = R * (.2f + .24f * r()); h.p.push_back({ { x + cosf(a) * d, SEA + s * .1f, z + sinf(a) * d }, s, .7f }); }
  h.R = 0; for (auto& q : h.p) { h.R = max(h.R, hypotf(q.c.x - x, q.c.z - z) + q.r); h.top = max(h.top, q.c.y + q.r); }
  h.R += R * .12f; h.top += R * .12f; return h;
}
static int ONLY = -2;                                               // -2 all, -1 the deck alone, k: head k alone, -3: heads not near
static bool DECK = true, TORN = false;                             // TORN: a wisp, pulled apart by the wind rather than growing
static vector<char> NEAR_HEAD;                                      // drawn as a card of its own

static float topOf(float x, float z) {                              // the deck's tops before the billows
  V p{ x, 0, z }; float wx = per(p + V{ 311, 0, 0 }, 210) * 70, wz = per(p + V{ 0, 0, 771 }, 210) * 70;
  V q{ x + wx, 13, z + wz }; float cells = wor(q, 230), small = wor(q + V{ 50, 40, 9 }, 74), broad = per(q, 900);
  return SEA - 15 + 25 * cells * (.8f + .9f * broad) + 9 * small + 15 * broad;
}
// Signed "depth into the cloud" in metres, before the fine noise. `lod`: metres of the smallest thing that matters.
static thread_local float CLEAR;                                    // how far the last point asked about is, at the least, from any cloud's body
static float shape(V p, float top) {
  float s = -1e3f; CLEAR = 1e3f;
  if (DECK && (ONLY == -2 || ONLY == -1 || ONLY == -3)) s = (top > -900 ? top : topOf(p.x, p.z)) - p.y;
  if (ONLY != -1) for (size_t k = 0; k < HEADS.size(); k++) {
    if (ONLY >= 0 && (int)k != ONLY) continue; if (ONLY == -3 && NEAR_HEAD[k]) continue;
    const Head& h = HEADS[k]; float dx = p.x - h.c.x, dz = p.z - h.c.z, d2 = dx * dx + dz * dz;
    if (d2 > h.R * h.R || p.y > h.top) { if (d2 < (h.R + 1000) * (h.R + 1000)) CLEAR = min(CLEAR, max(sqrtf(d2) - h.R, p.y - h.top)); continue; }
    for (const Puff& q : h.p) { V d = p - q.c; d.y /= q.q; float e = q.r - len(d); if (e > s) s = e; }
  }
  CLEAR = min(CLEAR, -s); return s;
}
static inline float density(V p, float top, float lod) {
  float s = shape(p, top); const float scale = 1.12f;
  if (s < -34 * scale) return 0;
  // Billows: big ones push the surface out, small ones ride on them.
  V q = p; if (lod < 12) { q.x += per(p + V{ 9, 5, 71 }, 38) * 9; q.y += per(p + V{ 91, 35, 1 }, 38) * 7; q.z += per(p + V{ 19, 57, 7 }, 38) * 9; }
  float b = 0, w[5] = { 62, 27, 12, 5.4f, 2.5f }, a[5] = { .44f, .42f, .40f, .36f, .30f };
  for (int i = 0; i < 5; i++) { if (w[i] < lod * .8f) break; b += (wor(q + V{ 17.f * i, 31.f * i, 7.f * i }, w[i] * scale) - .42f) * a[i] * w[i] * scale; if (s + b < -(16.f / (i + 1)) * scale) return 0; }
  if (TORN) { V w{ q.x * .55f, q.y * 1.5f, q.z }; s += per(w, 26) * 26 + per(w + V{ 7, 3, 1 }, 11) * 15 + per(w, 4.6f) * 8 + per(w, 2.1f) * 3 - 5; float d = clamp01(s / 13); return d * d * SIGMA; }
  s += b;
  if (s < -3) return 0;
  // A soft skin some metres deep, frayed: sharp where the cloud is growing, torn where it is not.
  float soft = mixf(2.2f, 9.f, sstep(-.05f, .35f, per(p + V{ 400, 100, 0 }, 330)));
  if (lod < 6) s += per(p + V{ 3, 1, 5 }, 7.5f) * soft * .35f + per(p, 2.7f) * soft * .16f;
  float d = clamp01(s / soft); return d * d * (3 - 2 * d) * SIGMA;
}

// ------------------------------------------------------------------ the works' shadow on the cloud: a depth map along the sun (optional, shadow.f32)
static vector<float> SH; static int SHN = 0; static float SHM = 0; static V SR, SU;
static float shadowAt(V p) {
  if (!SHN) return 1; float u = (dot(p, SR) / SHM + .5f) * SHN, v = (dot(p, SU) / SHM + .5f) * SHN, h = dot(p, SUN); if (u < 2 || v < 2 || u > SHN - 3 || v > SHN - 3) return 1;
  int c = 0, t = 0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++, t++) c += SH[(int)(v + j) * SHN + (int)(u + i)] > h + 1; return 1 - (float)c / t;
}

// ------------------------------------------------------------------ light, on nested grids
struct Grid { int nx, ny; float cell, y0; V o; vector<float> d; vector<float> sun, sky, up; };
static vector<Grid> G;
static inline float gridAt(const Grid& g, const vector<float>& f, V p, bool& in) {
  float x = (p.x - g.o.x) / g.cell - .5f, y = (p.y - g.y0) / g.cell - .5f, z = (p.z - g.o.z) / g.cell - .5f;
  if (x < 1 || z < 1 || x > g.nx - 2 || z > g.nx - 2) { in = false; return 0; } in = true;
  y = max(0.f, min(y, g.ny - 1.001f)); int i = x, j = y, k = z; float fx = x - i, fy = y - j, fz = z - k; int s = g.nx, t = g.nx * g.nx; const float* q = &f[(size_t)j * t + (size_t)k * s + i];
  auto L = [&](const float* a) { return mixf(mixf(a[0], a[1], fx), mixf(a[s], a[s + 1], fx), fz); }; return mixf(L(q), L(j + 1 < g.ny ? q + t : q), fy);
}
static float densGrid(V p) { bool in; for (auto& g : G) { if (p.y > g.y0 + g.ny * g.cell) return 0; float v = gridAt(g, g.d, p, in); if (in) return v; } return 0; }
static float depthAlong(V p, V d, float cell, float reach) {         // optical depth from p toward d, steps growing with distance
  float s = 0, t = cell * .7f, st = cell; while (t < reach) { V q = p + d * t; if (q.y > SEA + 420) break; s += densGrid(q) * st; if (s > 60) break; t += st; st = min(st * 1.12f, 60.f); } return s;
}
static void light(int levels, float cell0, int nx, int ny) {
  G.clear();
  for (int l = 0; l < levels; l++) { Grid g; g.cell = cell0 * powf(4, l); g.nx = nx; g.ny = l ? (int)min((float)ny, 460 / g.cell + 4) : ny; g.y0 = SEA - 70; g.o = { -g.nx * g.cell / 2, 0, -g.nx * g.cell / 2 + 20 }; g.d.resize((size_t)g.nx * g.nx * g.ny); G.push_back(move(g)); }
  for (auto& g : G) {
#pragma omp parallel for schedule(dynamic, 4)
    for (int k = 0; k < g.nx; k++) for (int i = 0; i < g.nx; i++) { float x = g.o.x + (i + .5f) * g.cell, z = g.o.z + (k + .5f) * g.cell, top = topOf(x, z); for (int j = 0; j < g.ny; j++) g.d[(size_t)j * g.nx * g.nx + (size_t)k * g.nx + i] = density({ x, g.y0 + (j + .5f) * g.cell, z }, top, g.cell * 1.3f); }
  }
  // Twelve ways to the sky: mostly up, a ring lower down.
  vector<V> D; for (int i = 0; i < 4; i++) { float a = i * PI / 2 + .4f; D.push_back(unit({ cosf(a), 1.9f, sinf(a) })); } for (int i = 0; i < 7; i++) { float a = i * 2 * PI / 7; D.push_back(unit({ cosf(a), .55f, sinf(a) })); } D.push_back({ 0, 1, 0 });
  for (auto& g : G) {
    g.sun.resize(g.d.size()); g.sky.resize(g.d.size());
#pragma omp parallel for schedule(dynamic, 4)
    for (int k = 0; k < g.nx; k++) for (int i = 0; i < g.nx; i++) for (int j = 0; j < g.ny; j++) {
      size_t c = (size_t)j * g.nx * g.nx + (size_t)k * g.nx + i; V p{ g.o.x + (i + .5f) * g.cell, g.y0 + (j + .5f) * g.cell, g.o.z + (k + .5f) * g.cell };
      // Only the skin is ever seen: where nothing is near, or the cloud is deep, no light need be worked out.
      bool skin = g.d[c] > 0; if (!skin) for (int m = 0; m < 6 && !skin; m++) { int I = i + (m == 0) - (m == 1), J = j + (m == 2) - (m == 3), K = k + (m == 4) - (m == 5); if (I >= 0 && J >= 0 && K >= 0 && I < g.nx && J < g.ny && K < g.nx) skin = g.d[(size_t)J * g.nx * g.nx + (size_t)K * g.nx + I] > 0; }
      if (!skin) { g.sun[c] = 0; g.sky[c] = 1; continue; }
      g.sun[c] = depthAlong(p, SUN, g.cell, 1500);
      float up = 0; for (auto& d : D) up += expf(-.34f * depthAlong(p, d, g.cell * 1.4f, 260)); g.sky[c] = up / D.size();
    }
    fprintf(stderr, "light at %.1f m\n", g.cell);
  }
}
static float lightAt(V p, float& sky) { bool in; for (auto& g : G) { if (p.y > g.y0 + (g.ny - 1) * g.cell) continue; float s = gridAt(g, g.sun, p, in); if (in) { sky = gridAt(g, g.sky, p, in); return s; } } sky = 1; return 0; }

static inline float hg(float mu, float g) { float d = 1 + g * g - 2 * g * mu; return (1 - g * g) / (4 * PI * d * sqrtf(d)); }
static V SKYUP, SKYLOW;                                             // the sky's light: overhead and low
struct Out { V c; float a; float dist; };
static V HZ, HS;                                                    // the low sky's colour, and extra on the sun's side
static V HAZE(V d) { float mu = max(0.f, (d.x * SUN.x + d.z * SUN.z) / (hypotf(d.x, d.z) * hypotf(SUN.x, SUN.z) + 1e-5f)); return HZ + HS * (mu * mu * mu); }
static float HAZE_M = 9000;
static Out march(V o, V d, float t0, float t1, float jit, float px, bool haze) {
  float mu = dot(d, SUN), T = 1, dist = 0, wd = 0; V L{ 0, 0, 0 };
  float P[8]; for (int i = 0; i < 8; i++) { float c = powf(.62f, i); P[i] = mixf(hg(mu, -.22f * c), hg(mu, .82f * c), .68f); }
  float t = t0 + jit * max(1.f, px * t0); float tol = 0; int empty = 0;
  while (t < t1 && T > .003f) {
    float fine = max(.9f, px * t * .9f), st = fine * 1.0f; V p = o + d * t; if (p.y > SEA + 420 && d.y >= 0) break; if (p.y < SEA - 68 && d.y <= 0) break;
    float rough = shape(p, -1e3f), clear = CLEAR;
    if (rough < -40) { t += max(st, max(clear * .5f, min(-rough, 60.f) - 38) * .6f); continue; }        // clear air: stride
    float s = density(p, -1e3f, max(1.2f, px * t));
    if (s <= 0) { t += st * (rough < -20 ? 3.f : 1.6f); continue; }
    float sky, od = lightAt(p, sky);
    // The last metres to the sun, finer than the grid.
    { float f = 0, q = 1.1f; for (int i = 0; i < 4; i++) { f += density(p + SUN * q, -1e3f, max(1.2f, px * t)) * q * .75f; q *= 1.9f; } od = max(od * .72f, 0.f) + f * .8f; }
    float e = E_SUN * shadowAt(p), A = 1, B = 1, sc = 0; for (int i = 0; i < 8; i++) { sc += B * P[i] * expf(-A * od); A *= AOCT; B *= BOCT; }
    float powder = 1 - .55f * expf(-s / SIGMA * 2.2f) * clamp01(.6f - mu * .6f); sc *= powder;
    float h = sstep(SEA - 45, SEA + 25, p.y); V amb = (SKYUP * .62f + SKYLOW * .38f) * (sky * mixf(.55f, 1.f, h));
    V S = SUNC * (e * sc) + amb * 1.f + V{ .10f, .125f, .165f } * (.22f + .42f * sky);
    float tr = expf(-s * st); V add = S * (T * (1 - tr)); if (haze) { float k = expf(-t / HAZE_M); V H = HAZE(d); add = add * k + H * (T * (1 - tr) * (1 - k)); }
    L = L + add; wd += T * (1 - tr) * t; T *= tr; t += st;
  }
  float a = 1 - T; if (a > .985f) { L = L * (1 / a); a = 1; } dist = a > 1e-4f ? wd / (1 - T) : 0; return { L, a, dist };
}
static void dump(const string& p, const vector<float>& v) { FILE* f = fopen(p.c_str(), "wb"); fwrite(v.data(), 4, v.size(), f); fclose(f); fprintf(stderr, "%s %zu MB\n", p.c_str(), v.size() >> 18); }

int main(int n, char** v) {
  if (n < 3) return 1; string mode = v[1], out = v[2]; for (int i = 3; i < n; i++) { string s = v[i]; size_t k = s.find('='); ARG[s.substr(0, k)] = s.substr(k + 1); }
  float el = 34 * PI / 180, az = 250 * PI / 180; SUN = unit({ sinf(az) * cosf(el), sinf(el), cosf(az) * cosf(el) });
  SKYUP = { arg("ur", .09f), arg("ug", .17f), arg("ub", .32f) }; SKYLOW = { arg("lr", .36f), arg("lg", .46f), arg("lb", .58f) }; HZ = { arg("hr", .38f), arg("hg", .56f), arg("hb", .72f) }; HS = { arg("sr", .80f), arg("sg", .74f), arg("sb", .62f) };
  E_SUN = arg("sun", E_SUN); SIGMA = arg("sigma", SIGMA); AOCT = arg("ao", AOCT); BOCT = arg("bo", BOCT);
  SR = unit({ SUN.z, 0, -SUN.x }); SU = { SR.y * SUN.z - SR.z * SUN.y, SR.z * SUN.x - SR.x * SUN.z, SR.x * SUN.y - SR.y * SUN.x };
  if (ARG.count("shadow")) { SHN = arg("shn", 1024); SHM = arg("shm", 512); SH.resize((size_t)SHN * SHN); FILE* f = fopen(ARG["shadow"].c_str(), "rb"); if (!f || fread(SH.data(), 4, SH.size(), f) != SH.size()) return 2; fclose(f); }
  makeNoise();
  // The heads near enough to pass one another as the player walks: bearing (degrees, 0 = north, clockwise), distance, radius, height over the sea.
  float near[][4] = { { 14, 470, 74, 66 }, { 41, 640, 112, 128 }, { 66, 450, 62, 44 }, { 97, 700, 105, 96 }, { 121, 520, 72, 52 }, { 148, 820, 150, 205 }, { 171, 480, 58, 40 }, { 196, 740, 125, 132 }, { 214, 540, 66, 50 },
    { 262, 860, 112, 84 }, { 287, 600, 84, 58 }, { 309, 460, 60, 46 }, { 334, 760, 128, 160 }, { 351, 880, 104, 78 } };
  int i = 0; for (auto& a : near) { float b = a[0] * PI / 180; HEADS.push_back(makeHead(EYE.x + sinf(b) * a[1], EYE.z - cosf(b) * a[1], a[2], a[3], 1000 + 77 * i++)); }
  int cards = HEADS.size(); NEAR_HEAD.assign(cards, 1);
  Rng r{ 4242 }; for (int k = 0; k < 130; k++) { float b = r() * 2 * PI, d = 1000 + 9500 * powf(r(), 1.3f), R = (70 + 170 * r()) * (1 + d / 9000); HEADS.push_back(makeHead(sinf(b) * d, -cosf(b) * d, R, R * (.32f + .95f * r() * r()), 5000 + 31 * k)); NEAR_HEAD.push_back(0); }

  if (mode == "pano") {
    int W = arg("w", 4096), H = arg("h", 1024), ss = arg("ss", 1); float E0 = arg("e0", -30), E1 = arg("e1", 15), R0 = arg("r0", 0); ONLY = -2;
    light(3, arg("cell", 3), arg("n", 480), 110); ONLY = arg("cards", 0) ? -2 : -3; vector<float> o((size_t)W * H * 4), D((size_t)W * H); float px = 2 * PI / W;
#pragma omp parallel for schedule(dynamic, 2)
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float c[4] = { 0, 0, 0, 0 }, wd = 0; for (int s = 0; s < ss; s++) {
      float jx = rnd(h3(x, y, s, 1)), jy = rnd(h3(x, y, s, 2)), e = (E1 + (E0 - E1) * (y + jy) / H) * PI / 180, u = ((x + jx) / W - .5f) * 2 * PI; V d{ cosf(u) * cosf(e), sinf(e), sinf(u) * cosf(e) };
      Out q = march(EYE, d, max(1.f, R0 / cosf(e)), 14000, rnd(h3(x, y, s, 3)), px, true); c[0] += q.c.x; c[1] += q.c.y; c[2] += q.c.z; c[3] += q.a; wd += q.a * q.dist; }
      D[(size_t)y * W + x] = c[3] > .02f ? wd / c[3] : 0; for (int k = 0; k < 4; k++) o[((size_t)y * W + x) * 4 + k] = c[k] / ss; }
    dump(out + "/pano.f32", o); dump(out + "/pano_d.f32", D);
  }
  if (mode == "near") {
    int W = arg("w", 2048), ss = arg("ss", 1); float M = arg("m", 1600); ONLY = -2; light(2, arg("cell", 2.5f), arg("n", 640), 60); ONLY = -1; vector<float> h((size_t)W * W), o((size_t)W * W * 3); float cell = M / W;
#pragma omp parallel for schedule(dynamic, 2)
    for (int y = 0; y < W; y++) for (int x = 0; x < W; x++) {
      float X = EYE.x + ((x + .5f) / W - .5f) * M, Z = EYE.z + ((y + .5f) / W - .5f) * M, top = topOf(X, Z), od = 0, Y = SEA + 45; float st = .5f; while (Y > SEA - 60) { od += density({ X, Y, Z }, top, max(1.2f, cell)) * st; if (od > .9f) break; Y -= st; } h[(size_t)y * W + x] = Y;
    }
    dump(out + "/near_h.f32", h);
#pragma omp parallel for schedule(dynamic, 2)
    for (int y = 0; y < W; y++) for (int x = 0; x < W; x++) { V c{ 0, 0, 0 }; for (int s = 0; s < ss; s++) {
      float X = EYE.x + ((x + rnd(h3(x, y, s, 1))) / W - .5f) * M, Z = EYE.z + ((y + rnd(h3(x, y, s, 2))) / W - .5f) * M; V p{ X, h[(size_t)y * W + x], Z };
      // Seen from the works, but never through the billow in front: the ray is taken steeper as it runs out, so far cells show their tops and not a smear.
      V e = EYE; V f = e - p; float far = hypotf(f.x, f.z); f.y = max(f.y, far * .42f); f = unit(f); V o2 = p + f * 26; Out q = march(o2, f * -1, 0, 90, rnd(h3(x, y, s, 3)), cell / 60, false); float a = max(q.a, .05f), k = expf(-len(EYE - p) / HAZE_M); V w = p - EYE; c = c + q.c * (k / a) + HAZE(w) * (1 - k); }
      for (int k = 0; k < 3; k++) o[((size_t)y * W + x) * 3 + k] = (&c.x)[k] / ss; }
    dump(out + "/near_c.f32", o);
  }
  if (mode == "heads") {
    int S = arg("s", 768), ss = arg("ss", 1); light(2, arg("cell", 3), arg("n", 620), 130); FILE* f = fopen((out + "/heads.txt").c_str(), "w");
    for (int k = 0; k < cards; k++) {
      ONLY = k; const Head& h = HEADS[k]; float R = h.R * 1.04f, y0 = SEA - 30, y1 = h.top + 6; V c{ h.c.x, (y0 + y1) / 2, h.c.z }, to{ c.x - EYE.x, 0, c.z - EYE.z }; float dist = len(to); to = unit(to); V rt{ -to.z, 0, to.x }; float hh = (y1 - y0) / 2;
      int W = S, H = max(16, (int)(S * hh / R)); vector<float> o((size_t)W * H * 4);
#pragma omp parallel for schedule(dynamic, 2)
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float q4[4] = { 0, 0, 0, 0 }; for (int s = 0; s < ss; s++) { float a = ((x + rnd(h3(x, y, s, 1))) / W * 2 - 1) * R, b = (1 - (y + rnd(h3(x, y, s, 2))) / H * 2) * hh; V p = c + rt * a + V{ 0, b, 0 }, d = unit(p - EYE); Out q = march(EYE, d, max(1.f, dist - R * 1.3f), dist + R * 1.6f, rnd(h3(x, y, s, 3)), 2 * R / W / dist, true); q4[0] += q.c.x; q4[1] += q.c.y; q4[2] += q.c.z; q4[3] += q.a; }
        for (int m = 0; m < 4; m++) o[((size_t)y * W + x) * 4 + m] = q4[m] / ss; }
      char nm[64]; snprintf(nm, 64, "/head_%02d.f32", k); dump(out + nm, o); fprintf(f, "%d %d %d %.2f %.2f %.2f %.2f %.2f\n", k, W, H, c.x, c.y, c.z, R, hh);
    }
    fclose(f);
  }
  if (mode == "wisps") {
    // Small torn clouds, each lit where it hangs in the open beside the works.
    int S = arg("s", 512), ss = arg("ss", 4), K = 6; DECK = false; TORN = true; HEADS.clear(); SIGMA = arg("sigma", .06f);
    for (int k = 0; k < K; k++) { Head h; h.c = { k * 220.f - 550, SEA + 40, 0 }; Rng q{ 900u + 13 * k }; for (int m = 0; m < 9; m++) q(); for (int m = 0; m < 11; m++) h.p.push_back({ { h.c.x + (q() - .5f) * 62, h.c.y + (q() - .5f) * 13, (q() - .5f) * 26 }, 5 + 9 * q(), .62f }); h.R = 60; h.top = h.c.y + 40; HEADS.push_back(h); }
    ONLY = -2; NEAR_HEAD.assign(K, 0); light(1, 2.2f, 620, 70);
    for (int k = 0; k < K; k++) { ONLY = k; V c = HEADS[k].c; float R = 48, hh = 24; int W = S, H = S / 2; vector<float> o((size_t)W * H * 4);
#pragma omp parallel for schedule(dynamic, 2)
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float q4[4] = { 0, 0, 0, 0 }; for (int s = 0; s < ss; s++) { V p{ c.x + ((x + rnd(h3(x, y, s, 1))) / W * 2 - 1) * R, c.y + (1 - (y + rnd(h3(x, y, s, 2))) / H * 2) * hh, 60 }; Out q = march(p, { 0, 0, -1 }, 0, 120, rnd(h3(x, y, s, 3)), .004f, false); q4[0] += q.c.x; q4[1] += q.c.y; q4[2] += q.c.z; q4[3] += q.a; } for (int m = 0; m < 4; m++) o[((size_t)y * W + x) * 4 + m] = q4[m] / ss; }
      char nm[64]; snprintf(nm, 64, "/wisp_%02d.f32", k); dump(out + nm, o); }
  }
  return 0;
}
