import { scrypt, randomBytes, createHash } from 'node:crypto';
import { levelForXp, levelTitle } from '../src/progression/levels.js';
import { mergeDocs, emptyDoc, STATE_MAX_CHARS } from '../src/shared/statemerge.js';

const PARAMS = { N: 16384, r: 8, p: 1, keylen: 64 };
const PEPPER = process.env.PEPPER || 'avalon_dev_pepper_do_not_use_in_prod_123';
const PROXY_SECRET = process.env.PROXY_SECRET || 'avalon_proxy_secret_change_in_prod';
const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL || '';
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL || '';
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';

// Hard ceilings that protect memory, CPU (scrypt), and Google Sheets under DDoS.
const MAX_BODY_BYTES = 98304;          // 96 KB (STATE_MAX_CHARS is 42 KB + JSON envelope)
const MAX_RATE_ENTRIES = 5000;         // Prevents IP-spray OOM in warm serverless instances
const MAX_SALT_ENTRIES = 2000;
const MAX_CACHE_ENTRIES = 256;
const MAX_CONCURRENT_UPSTREAM = 10;    // Apps Script caps simultaneous executions at 30
const UPSTREAM_BUDGET_PER_MIN = 150;   // Uncached upstream calls/min per instance
const CIRCUIT_FAILURE_THRESHOLD = 5;   // Consecutive upstream failures to trip circuit
const CIRCUIT_OPEN_MS = 10000;         // Cooldown before half-open probe

// Explicit allowlist of client-callable routes. Anything not listed here is rejected
// with 404 before touching scrypt, caches, or Google Apps Script.
const KNOWN_ROUTES = {
  'auth/register':        { kind: 'auth',   requiresToken: false },
  'auth/login':           { kind: 'auth',   requiresToken: false },
  'auth/change-password': { kind: 'auth',   requiresToken: true },
  'bootstrap':            { kind: 'public', requiresToken: false },
  'team/roster':          { kind: 'public', requiresToken: false },
  'leaderboard':          { kind: 'public', requiresToken: false },
  'quest/manifest':       { kind: 'public', requiresToken: false },
  'events/current':       { kind: 'public', requiresToken: false },
  'demo/grade':           { kind: 'read',   requiresToken: false },
  'player/me':            { kind: 'read',   requiresToken: true },
  'learn/progress':       { kind: 'read',   requiresToken: true },
  'state/get':            { kind: 'read',   requiresToken: true },
  'progression/me':       { kind: 'read',   requiresToken: true },
  'profile/get':          { kind: 'read',   requiresToken: false },
  'guild/feed':           { kind: 'read',   requiresToken: false },
  'quest/hint':           { kind: 'read',   requiresToken: true },
  'player/create':        { kind: 'write',  requiresToken: true },
  'player/rename':        { kind: 'write',  requiresToken: true },
  'player/update':        { kind: 'write',  requiresToken: true },
  'learn/stage':          { kind: 'write',  requiresToken: true },
  'learn/complete':       { kind: 'write',  requiresToken: true },
  'state/save':           { kind: 'write',  requiresToken: true },
  'quest/start':          { kind: 'write',  requiresToken: true },
  'quest/grade':          { kind: 'write',  requiresToken: true },
  'quest/complete':       { kind: 'write',  requiresToken: true },
  'loadout/set':          { kind: 'write',  requiresToken: true },
  'inventory/use':        { kind: 'write',  requiresToken: true },
  'admin/reset-password': { kind: 'admin',  requiresToken: true },
  'admin/force-rename':   { kind: 'admin',  requiresToken: true },
  'admin/grant-xp':       { kind: 'admin',  requiresToken: true },
  'admin/stats':          { kind: 'admin',  requiresToken: true }
};

// In-memory rate limiting, salt cache, public cache, and coalesced in-flight calls
const rateLimits = new Map();
const saltCache = new Map();
const publicCache = new Map();
const inflightPublic = new Map();

let activeUpstream = 0;
const circuit = { consecutiveFailures: 0, openUntil: 0 };

const normalizeTeam = (tid) => ({ terra: 'earth', zephyr: 'air', ignis: 'fire', thalassa: 'water' }[tid] || tid);

function shortHash(value) {
  return createHash('sha256').update(PEPPER + ':' + String(value || '')).digest('hex').slice(0, 16);
}

function setBounded(map, key, val, maxEntries) {
  if (!map.has(key) && map.size >= maxEntries) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, val);
}

function pruneExpiredRateLimits(now) {
  if (rateLimits.size < MAX_RATE_ENTRIES * 0.85) return;
  for (const [k, entry] of rateLimits) {
    if (now > entry.resetAt) rateLimits.delete(k);
    if (rateLimits.size < MAX_RATE_ENTRIES * 0.6) break;
  }
}

/**
 * Fixed-window counter with bounded memory. Returns detailed limit state so
 * callers can emit standard Retry-After / X-RateLimit-* headers.
 */
function checkLocalLimit(key, limit, windowMs) {
  const now = Date.now();
  let entry = rateLimits.get(key);
  if (!entry || now > entry.resetAt) {
    pruneExpiredRateLimits(now);
    entry = { count: 1, resetAt: now + windowMs };
    setBounded(rateLimits, key, entry, MAX_RATE_ENTRIES);
  } else {
    entry.count++;
  }
  const remaining = Math.max(0, limit - entry.count);
  const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
  return {
    limited: entry.count > limit,
    limit,
    remaining,
    resetAt: entry.resetAt,
    retryAfterSec
  };
}

/**
 * Optional cross-instance distributed counter via Upstash REST Redis when
 * UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are configured. Falls back
 * to the local counter cleanly when not configured or on transient errors.
 */
async function checkLimit(key, limit, windowMs) {
  const local = checkLocalLimit(key, limit, windowMs);
  if (local.limited || !UPSTASH_URL || !UPSTASH_TOKEN) return local;
  try {
    const bucket = Math.floor(Date.now() / windowMs);
    const redisKey = `rl:${key}:${bucket}`;
    const resp = await fetch(`${UPSTASH_URL.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PEXPIRE', redisKey, windowMs + 2000, 'NX']
      ]),
      signal: AbortSignal.timeout(800)
    });
    if (resp.ok) {
      const results = await resp.json();
      const count = Number(results?.[0]?.result);
      if (Number.isFinite(count) && count > 0) {
        const resetAt = (bucket + 1) * windowMs;
        return {
          limited: count > limit,
          limit,
          remaining: Math.max(0, limit - count),
          resetAt,
          retryAfterSec: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
        };
      }
    }
  } catch (e) {
    /* Fail open to local limiter so a Redis blip never takes down Avalon */
  }
  return local;
}

function applyRateHeaders(res, info) {
  if (!info) return;
  res.setHeader('X-RateLimit-Limit', String(info.limit));
  res.setHeader('X-RateLimit-Remaining', String(info.remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(info.resetAt / 1000)));
  if (info.limited) {
    res.setHeader('Retry-After', String(info.retryAfterSec));
  }
}

function sendRateLimited(res, info, message) {
  applyRateHeaders(res, info);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 429;
  return res.end(JSON.stringify({
    ok: false,
    error: {
      code: 'RATE_LIMITED',
      message: message || 'Too many requests. Wait a moment and try again.',
      retryAfter: info?.retryAfterSec || 10
    }
  }));
}

function extractClientIp(req) {
  // On Vercel, x-vercel-forwarded-for and x-real-ip are set by the edge and cannot
  // be spoofed by clients, unlike an untrusted x-forwarded-for prefix.
  const vercelIp = req.headers?.['x-vercel-forwarded-for'] || req.headers?.['x-real-ip'];
  if (vercelIp) return String(vercelIp).split(',')[0].trim();
  const xff = req.headers?.['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return String(req.socket?.remoteAddress || 'local').trim();
}

// Scrypt password derivation
function derivePassword(password, saltB64) {
  const salt = Buffer.concat([
    Buffer.from(saltB64, 'base64'),
    Buffer.from(PEPPER)
  ]);
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, PARAMS.keylen, PARAMS, (err, dk) => {
      if (err) reject(err);
      else resolve(dk.toString('base64'));
    });
  });
}

// Normalized cache keys for public endpoints so extra/random body fields cannot bust the cache.
function publicCacheSpec(route, body) {
  if (route === 'bootstrap' && (!body || !body.token)) {
    return { key: 'bootstrap:anon', freshMs: 60000, staleMs: 300000 };
  }
  if (route === 'leaderboard' && (!body || !body.token)) {
    const scope = body?.scope === 'guild' ? 'guild' : 'all';
    return { key: `leaderboard:${scope}`, freshMs: 25000, staleMs: 300000 };
  }
  if (route === 'team/roster') {
    const tid = normalizeTeam(String(body?.teamId || '').toLowerCase().slice(0, 16));
    if (!['earth', 'air', 'fire', 'water'].includes(tid)) return null;
    return { key: `team/roster:${tid}`, freshMs: 60000, staleMs: 300000 };
  }
  if (route === 'quest/manifest') {
    const qid = String(body?.questId || 'q1').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'q1';
    return { key: `quest/manifest:${qid}`, freshMs: 120000, staleMs: 600000 };
  }
  if (route === 'events/current') {
    return { key: 'events/current', freshMs: 60000, staleMs: 300000 };
  }
  return null;
}

function getCached(key, { allowStale = false } = {}) {
  const item = publicCache.get(key);
  if (!item) return null;
  const now = Date.now();
  if (now <= item.exp) return item.data;
  if (allowStale && now <= item.staleExp) return item.data;
  if (now > item.staleExp) publicCache.delete(key);
  return null;
}

function setCached(key, data, freshMs, staleMs = freshMs * 5) {
  const now = Date.now();
  setBounded(publicCache, key, { data, exp: now + freshMs, staleExp: now + Math.max(freshMs, staleMs) }, MAX_CACHE_ENTRIES);
}

export const CANONICAL_STAGES_20 = [
  { stage_index: 0, kind: 'arrow', xp: 15, max_attempts: 9999, scene_config: { title: 'Stage 1 — Target Lock', prompt: 'Two sites are glowing. Drag an arrow from the red giver to the blue receiver.', moleculeId: 'stage1_pair', anchors: ['red_lp1', 'blue_c1'] } },
  { stage_index: 1, kind: 'arrow', xp: 15, max_attempts: 9999, scene_config: { title: 'Stage 2 — Making Room', prompt: 'The blue center already has an attached group. Connect the red giver to the blue center to displace it.', moleculeId: 'stage2_pair', anchors: ['red_lp1', 'blue_c1'] } },
  { stage_index: 2, kind: 'arrow', xp: 20, max_attempts: 9999, scene_config: { title: 'Stage 3 — Four Live Sites', prompt: 'Four sites are glowing. Connect the brightest red giver to the deepest blue receiver.', moleculeId: 'stage3_pair', anchors: ['red_weak', 'red_extreme', 'blue_extreme', 'blue_weak'] } },
  { stage_index: 3, kind: 'arrow', xp: 20, max_attempts: 9999, scene_config: { title: 'Stage 4 — Decoys', prompt: 'Four sites are present, and two are decoys. Connect the strongest red giver to the strongest blue receiver.', moleculeId: 'stage4_pair', anchors: ['red_weak', 'red_extreme', 'blue_extreme', 'blue_weak'] } },
  { stage_index: 4, kind: 'arrow', xp: 25, max_attempts: 9999, scene_config: { title: 'Stage 5 — The Trap', prompt: 'Two blue sites pull equally, but one is blocked. Rotate the chamber to find the unblocked route.', moleculeId: 'stage5_pair', anchors: ['red_nu', 'blue_open', 'blue_blocked'] } },
  { stage_index: 5, kind: 'arrow', xp: 25, max_attempts: 9999, scene_config: { title: 'Stage 6 — Fenced In', prompt: 'Bulky groups surround the upper site. Rotate the chamber to connect to the open blue site below.', moleculeId: 'stage6_pair', anchors: ['red_nu', 'blue_open', 'blue_blocked'] } },
  { stage_index: 6, kind: 'arrow', xp: 30, max_attempts: 9999, scene_config: { title: 'Stage 7 — Six Sites, One Answer', prompt: 'Six sites are visible. Connect the strongest red giver to the open, unblocked blue receiver.', moleculeId: 'stage7_pair', anchors: ['red_weak1', 'red_weak2', 'red_supreme', 'blue_accessible', 'blue_caged', 'blue_weak'] } },
  { stage_index: 7, kind: 'arrow', xp: 30, max_attempts: 9999, scene_config: { title: 'Stage 8 — Three in the Chamber', prompt: 'Three molecules are present. Connect the active red giver to the blue receiver, ignoring the bystander.', moleculeId: 'stage8_trio', anchors: ['red_base', 'blue_acid', 'spectator_mid'] } },
  { stage_index: 8, kind: 'arrow', xp: 30, max_attempts: 9999, scene_config: { title: 'Stage 9 — The Race', prompt: 'Two red givers compete for one blue receiver. Connect the stronger giver to the target.', moleculeId: 'stage9_trio', anchors: ['red_strong', 'red_weak', 'blue_target'] } },
  { stage_index: 9, kind: 'arrow', xp: 35, max_attempts: 9999, scene_config: { title: 'Stage 10 — Warm-Up Act', prompt: 'The main structure is unreactive on its own. Transfer to the helper site first to activate it.', moleculeId: 'stage10_trio', anchors: ['red_base', 'blue_proton', 'blue_substrate'] } },
  { stage_index: 10, kind: 'multi_arrow', xp: 35, max_attempts: 9999, scene_config: { title: 'Stage 11 — One In, One Out', prompt: 'Draw two arrows in sequence. Attach the incoming piece first, then displace the leaving piece.', moleculeId: 'stage11_pair', multiArrow: true, maxArrows: 2, anchors: ['red_nu', 'blue_c', 'red_cl', 'blue_scavenger'], steps: [{ order: 1, expectedFrom: 'red_nu', expectedTo: 'blue_c' }, { order: 2, expectedFrom: 'red_cl', expectedTo: 'blue_scavenger' }] } },
  { stage_index: 11, kind: 'multi_arrow', xp: 35, max_attempts: 9999, scene_config: { title: 'Stage 12 — The Double Link', prompt: 'Two atoms share a double bond. Push into the center first to swing the double bond open. Two arrows.', moleculeId: 'stage12_pair', multiArrow: true, maxArrows: 2, anchors: ['red_nu', 'blue_c', 'red_o', 'blue_h'], steps: [{ order: 1, expectedFrom: 'red_nu', expectedTo: 'blue_c' }, { order: 2, expectedFrom: 'red_o', expectedTo: 'blue_h' }] } },
  { stage_index: 12, kind: 'multi_arrow', xp: 35, max_attempts: 9999, scene_config: { title: 'Stage 13 — Passing It Along', prompt: 'Transfer the piece across the chamber in two sequential steps. Two arrows.', moleculeId: 'stage13_pair', multiArrow: true, maxArrows: 2, anchors: ['red_base1', 'blue_h1', 'red_base2', 'blue_h2'], steps: [{ order: 1, expectedFrom: 'red_base1', expectedTo: 'blue_h1' }, { order: 2, expectedFrom: 'red_base2', expectedTo: 'blue_h2' }] } },
  { stage_index: 13, kind: 'multi_arrow', xp: 40, max_attempts: 9999, scene_config: { title: 'Stage 14 — Add, Then Drop', prompt: 'The center is occupied. Add the new piece first, then push the old piece off. Two arrows.', moleculeId: 'stage14_pair', multiArrow: true, maxArrows: 2, anchors: ['red_nu', 'blue_c', 'red_cl', 'blue_scavenger'], steps: [{ order: 1, expectedFrom: 'red_nu', expectedTo: 'blue_c' }, { order: 2, expectedFrom: 'red_cl', expectedTo: 'blue_scavenger' }] } },
  { stage_index: 14, kind: 'multi_arrow', xp: 40, max_attempts: 9999, scene_config: { title: 'Stage 15 — Wake It Up First', prompt: 'The main center is unreactive. Transfer to the helper site first to activate it, then attack. Two arrows.', moleculeId: 'stage15_trio', multiArrow: true, maxArrows: 2, anchors: ['red_o_carbonyl', 'blue_proton', 'red_water', 'blue_activated_c'], steps: [{ order: 1, expectedFrom: 'red_o_carbonyl', expectedTo: 'blue_proton' }, { order: 2, expectedFrom: 'red_water', expectedTo: 'blue_activated_c' }] } },
  { stage_index: 15, kind: 'multi_arrow', xp: 40, max_attempts: 9999, scene_config: { title: 'Stage 16 — Cutting the Tail', prompt: 'Attack the center first, then release the attached tail. Two arrows.', moleculeId: 'stage16_trio', multiArrow: true, maxArrows: 2, anchors: ['red_nu', 'blue_c', 'red_ethoxide', 'blue_proton'], steps: [{ order: 1, expectedFrom: 'red_nu', expectedTo: 'blue_c' }, { order: 2, expectedFrom: 'red_ethoxide', expectedTo: 'blue_proton' }] } },
  { stage_index: 16, kind: 'multi_arrow', xp: 40, max_attempts: 9999, scene_config: { title: 'Stage 17 — Ring Opening', prompt: 'The three-membered ring is under high strain. Attack a corner to snap it open, then neutralize. Two arrows.', moleculeId: 'stage17_pair', multiArrow: true, maxArrows: 2, anchors: ['red_nu', 'blue_c_ring', 'red_o_ring', 'blue_proton'], steps: [{ order: 1, expectedFrom: 'red_nu', expectedTo: 'blue_c_ring' }, { order: 2, expectedFrom: 'red_o_ring', expectedTo: 'blue_proton' }] } },
  { stage_index: 17, kind: 'multi_arrow', xp: 45, max_attempts: 9999, scene_config: { title: 'Stage 18 — Domino', prompt: 'Remove the outer group first to generate a reactive center, then attack the target. Two arrows.', moleculeId: 'stage18_pair', multiArrow: true, maxArrows: 2, anchors: ['red_base', 'blue_h_alpha', 'c_alpha', 'blue_target'], steps: [{ order: 1, expectedFrom: 'red_base', expectedTo: 'blue_h_alpha' }, { order: 2, expectedFrom: 'c_alpha', expectedTo: 'blue_target' }] } },
  { stage_index: 18, kind: 'multi_arrow', xp: 45, max_attempts: 9999, scene_config: { title: 'Stage 19 — Leave, Then Fill', prompt: 'The crowded center has no room for a new piece. The old piece must leave first to open a seat. Two arrows.', moleculeId: 'stage19_pair', multiArrow: true, maxArrows: 2, anchors: ['red_cl', 'blue_scavenger', 'red_water', 'blue_carbocation'], steps: [{ order: 1, expectedFrom: 'red_cl', expectedTo: 'blue_scavenger' }, { order: 2, expectedFrom: 'red_water', expectedTo: 'blue_carbocation' }] } },
  { stage_index: 19, kind: 'multi_arrow', xp: 50, max_attempts: 9999, scene_config: { title: 'Stage 20 — Grand Finish', prompt: 'Activate the structure with the helper first, then connect the core piece. Two arrows.', moleculeId: 'stage20_multi', multiArrow: true, maxArrows: 2, anchors: ['red_cat', 'blue_proton', 'red_core', 'blue_c_scaffold'], steps: [{ order: 1, expectedFrom: 'red_cat', expectedTo: 'blue_proton' }, { order: 2, expectedFrom: 'red_core', expectedTo: 'blue_c_scaffold' }] } }
];

/**
 * A transport-level failure talking to Apps Script — a timeout, a 5xx, or one of
 * Google's intermittent HTML error pages. It is explicitly NOT an auth failure:
 * the whole point of the separate class is that nothing downstream may turn a
 * backend hiccup into UNAUTHORIZED and log a signed-in student out.
 */
class BackendUnavailableError extends Error {
  constructor(message, detail, { retryable = true, rateLimited = false } = {}) {
    super(message);
    this.name = 'BackendUnavailableError';
    this.code = rateLimited ? 'RATE_LIMITED' : 'BACKEND_UNAVAILABLE';
    this.detail = detail || '';
    this.retryable = retryable;
    this.rateLimited = rateLimited;
  }
}

// Apps Script normally answers in 1-4s. The per-attempt cap is what stops a
// wedged execution from holding the request open until Vercel kills it, which
// is what a sign-in that "takes forever" actually was.
const APPS_SCRIPT_TIMEOUT_MS = 9000;
const APPS_SCRIPT_ATTEMPTS = 2;
const APPS_SCRIPT_BACKOFF_MS = [300];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Apps Script answers an HTML page — "Page Not Found", a quota notice, a sign-in
// interstitial — instead of JSON whenever Google's serving layer hiccups or the
// script hits its simultaneous-execution limit. It is almost always transient,
// so it is retried rather than surfaced.
function describeHtml(text) {
  const titleMatch = text.match(/<title>([^<]+)<\/title>/i);
  return titleMatch ? titleMatch[1].trim() : 'an HTML page';
}

async function fetchAppsScriptOnce(route, body, meta = {}) {
  let response;
  try {
    response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ k: PROXY_SECRET, route: route, body: body, ipHash: meta.ipHash || '' }),
      redirect: 'follow',
      signal: AbortSignal.timeout(APPS_SCRIPT_TIMEOUT_MS)
    });
  } catch (err) {
    const why = err?.name === 'TimeoutError' || err?.name === 'AbortError'
      ? `timed out after ${APPS_SCRIPT_TIMEOUT_MS}ms`
      : String(err?.message || err);
    throw new BackendUnavailableError('Backend did not respond.', why);
  }

  const text = await response.text();

  if (response.status === 429) {
    throw new BackendUnavailableError('Backend is busy.', 'HTTP 429', { retryable: false, rateLimited: true });
  }
  if (response.status >= 500) {
    throw new BackendUnavailableError('Backend is busy.', `HTTP ${response.status}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new BackendUnavailableError(
      'Backend returned an unexpected response.',
      `HTTP ${response.status}, ${describeHtml(text)}`
    );
  }

  // Apps Script global shield tripped: do NOT amplify with retries.
  if (parsed && parsed.ok === false && parsed.error?.code === 'RATE_LIMITED') {
    throw new BackendUnavailableError(
      parsed.error.message || 'Too many requests. Wait a moment and try again.',
      'RATE_LIMITED from Apps Script',
      { retryable: false, rateLimited: true }
    );
  }

  // The script itself reporting that Sheets was busy. Same treatment as a
  // transport failure: worth another attempt, never worth signing anyone out.
  if (parsed && parsed.ok === false && parsed.error?.code === 'BACKEND_BUSY') {
    throw new BackendUnavailableError('Backend is busy.', 'BACKEND_BUSY from Apps Script');
  }

  return parsed;
}

function normalizeUpstreamResult(result) {
  if (result && result.data) {
    const properNames = { earth: 'Earth', air: 'Air', fire: 'Fire', water: 'Water' };
    if (Array.isArray(result.data.teams)) {
      result.data.teams = result.data.teams.map(t => {
        const normId = normalizeTeam(t.team_id);
        return {
          ...t,
          team_id: normId,
          name: properNames[normId] || t.name || normId
        };
      });
    }
    if (result.data.events) {
      const normEv = {};
      for (const k of Object.keys(result.data.events)) {
        normEv[normalizeTeam(k)] = result.data.events[k];
      }
      result.data.events = normEv;
    }
    if (result.data.player && result.data.player.team) {
      const pTid = normalizeTeam(result.data.player.team.team_id);
      result.data.player.team.team_id = pTid;
      result.data.player.team.name = properNames[pTid] || result.data.player.team.name || pTid;
    }
    const checkStages = result.data.stages || result.data.activeQuest?.stages;
    if (Array.isArray(checkStages) && (checkStages.length < 20 || checkStages[0].kind === 'choice' || !checkStages[0].scene_config?.moleculeId)) {
      if (result.data.stages) result.data.stages = CANONICAL_STAGES_20;
      if (result.data.activeQuest) result.data.activeQuest.stages = CANONICAL_STAGES_20;
    }
  }
  return result;
}

// Call Google Apps Script backend with normalized caching, in-flight coalescing,
// concurrency shedding, global upstream budget, and circuit breaker.
async function callAppsScript(route, body, meta = {}) {
  if (!APPS_SCRIPT_URL) {
    return localDevHandler(route, body);
  }

  const cacheSpec = publicCacheSpec(route, body);
  if (cacheSpec) {
    const hit = getCached(cacheSpec.key);
    if (hit) return hit;
    const inflight = inflightPublic.get(cacheSpec.key);
    if (inflight) return inflight;
  }

  const fallbackStale = () => (cacheSpec ? getCached(cacheSpec.key, { allowStale: true }) : null);

  // Circuit breaker: shed load immediately while Apps Script recovers.
  const now = Date.now();
  if (circuit.openUntil > now) {
    const stale = fallbackStale();
    if (stale) return stale;
    throw new BackendUnavailableError('Backend is cooling down.', 'circuit open', { retryable: false });
  }

  // Concurrency cap: never let a flood saturate Google's 30 simultaneous execution limit.
  if (activeUpstream >= MAX_CONCURRENT_UPSTREAM) {
    const stale = fallbackStale();
    if (stale) return stale;
    throw new BackendUnavailableError('Backend is busy.', 'upstream concurrency cap reached', { retryable: false });
  }

  // Global uncached upstream rate budget per instance.
  const upstreamBudget = checkLocalLimit('upstream:global', UPSTREAM_BUDGET_PER_MIN, 60000);
  if (upstreamBudget.limited) {
    const stale = fallbackStale();
    if (stale) return stale;
    throw new BackendUnavailableError(
      'Too many requests. Wait a moment and try again.',
      'upstream budget exceeded',
      { retryable: false, rateLimited: true }
    );
  }

  const runUpstream = async () => {
    activeUpstream++;
    try {
      let result;
      let lastErr;
      // Do not retry when concurrency is already elevated, preventing retry storms.
      const maxAttempts = activeUpstream > Math.floor(MAX_CONCURRENT_UPSTREAM / 2) ? 1 : APPS_SCRIPT_ATTEMPTS;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          result = await fetchAppsScriptOnce(route, body, meta);
          lastErr = null;
          circuit.consecutiveFailures = 0;
          circuit.openUntil = 0;
          break;
        } catch (err) {
          if (!(err instanceof BackendUnavailableError)) throw err;
          lastErr = err;
          console.warn(`Apps Script ${route} attempt ${attempt + 1}/${maxAttempts} failed: ${err.detail || err.message}`);
          if (!err.rateLimited) {
            circuit.consecutiveFailures++;
            if (circuit.consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
              circuit.openUntil = Date.now() + CIRCUIT_OPEN_MS;
              break;
            }
          }
          if (!err.retryable) break;
          if (attempt < maxAttempts - 1) await sleep(APPS_SCRIPT_BACKOFF_MS[attempt] || 400);
        }
      }
      if (lastErr) {
        const stale = fallbackStale();
        if (stale) return stale;
        throw lastErr;
      }

      normalizeUpstreamResult(result);
      if (cacheSpec && result?.ok) {
        setCached(cacheSpec.key, result, cacheSpec.freshMs, cacheSpec.staleMs);
      }
      return result;
    } finally {
      activeUpstream = Math.max(0, activeUpstream - 1);
    }
  };

  if (cacheSpec) {
    const p = runUpstream().finally(() => {
      if (inflightPublic.get(cacheSpec.key) === p) inflightPublic.delete(cacheSpec.key);
    });
    inflightPublic.set(cacheSpec.key, p);
    return p;
  }

  return runUpstream();
}

// The reveal at the end of Quest 1 — the one place jargon is allowed, because the
// player has already built the intuition. Kept identical to apps-script/Quests.gs.
const QUEST1_EPILOGUE = [
  'Here is the chemistry you were actually doing.',
  '',
  'Every red cloud was a spot with extra electrons — a region of negative charge. Every blue spot was electron-poor and positively charged. Opposite charges attract, so reactions start where the reddest region meets the bluest one.',
  '',
  'The lines you drew are called curved arrows, and chemists use exactly this notation. An arrow shows a pair of electrons moving from where they are to where they are going.',
  '',
  'When two blue targets competed, geometry decided the winner: bulky groups physically block incoming molecules, so reactions take the open route. That is called steric hindrance.',
  '',
  'In the multi-step stages you were writing a reaction mechanism — the exact order in which bonds form and break. That is the core skill of organic chemistry, and you just did twenty of them.'
].join('\n');

// --- Local dev mock fallback when APPS_SCRIPT_URL is not set ---
// Allows instant testing of full site & 3D quests before Google Sheet deployment.
const localStore = {
  players: [],
  submissions: [],
  inventory: [],
  nameHistory: [],
  progress: [],
  // Learn-track rows live in their own list, never in `progress` or
  // `submissions`, because those two are what XP and the leaderboard are
  // computed from. The Learn track must stay invisible to both.
  learn: [],
  // Synced player state (flags, notebook, practice...), one merged document per
  // player id. Mirrors the PlayerState tab the real backend keeps.
  state: {},
  teams: [
    { team_id: 'earth', name: 'Earth', corp_name: 'Earth', ship_name: 'Earth', color_hex: '#241f14', accent_hex: '#8a7148', lore: '', emblem: 'geo' },
    { team_id: 'air', name: 'Air', corp_name: 'Air', ship_name: 'Air', color_hex: '#1a2226', accent_hex: '#75818a', lore: '', emblem: 'aero' },
    { team_id: 'fire', name: 'Fire', corp_name: 'Fire', ship_name: 'Fire', color_hex: '#2a1a0f', accent_hex: '#9c5423', lore: '', emblem: 'pyro' },
    { team_id: 'water', name: 'Water', corp_name: 'Water', ship_name: 'Water', color_hex: '#12231f', accent_hex: '#3f7d76', lore: '', emblem: 'hydro' }
  ]
};

// Stage XP plus the 40 + 25 completion bonus per finished quest — the same sum
// Scoring.computePlayerTotalXp produces. player/me, auth/login and the leaderboard
// all read through here, because a mock whose profile and standings disagree about
// a player's total teaches a dev run the wrong thing about production.
function localTotalXp(player) {
  const stageXp = typeof player.xp === 'number' ? player.xp : 0;
  const completed = localStore.progress.filter(
    pr => pr.player_id === player.player_id && pr.completed_at
  ).length;
  return stageXp + completed * 65;
}

function localDevHandler(route, body) {
  const now = new Date().toISOString();

  if (route === 'auth/salt') {
    const id = (body.identifier || '').trim().toLowerCase();
    const p = localStore.players.find(x => x.email_lc === id || x.display_name_lc === id);
    if (p) return { ok: true, data: { salt: p.pw_salt } };
    return { ok: true, data: { salt: Buffer.from(id || 'dummy').toString('base64') } };
  }

  if (route === 'auth/register') {
    const id = 'p_' + Date.now().toString(36);
    const emailLc = body.email ? String(body.email).trim().toLowerCase() : '';
    const player = {
      player_id: id,
      email_lc: emailLc,
      pw_hash: body.pwHash,
      pw_salt: body.pwSalt,
      pw_algo: body.pwAlgo,
      display_name: body.displayName,
      display_name_lc: body.displayName.toLowerCase(),
      role: '',
      team_id: '',
      avatar_json: JSON.stringify({ suitColor: 'default', helmet: 'mark1', visor: 'gold', skin: 'medium' }),
      created_at: now,
      status: 'active'
    };
    localStore.players.push(player);
    const token = Buffer.from(JSON.stringify({ pid: id, exp: Date.now() + 864000000 })).toString('base64') + '.sig';
    return { ok: true, data: { token, player, next: 'onboarding' } };
  }

  if (route === 'auth/login') {
    const id = (body.identifier || '').trim().toLowerCase();
    const p = localStore.players.find(x => x.email_lc === id || x.display_name_lc === id);
    if (!p || p.pw_hash !== body.dk) {
      return { ok: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials.' } };
    }
    const token = Buffer.from(JSON.stringify({ pid: p.player_id, exp: Date.now() + 864000000 })).toString('base64') + '.sig';
    const teamId = normalizeTeam(p.team_id);
    const team = localStore.teams.find(t => t.team_id === teamId) || null;
    const pXp = localTotalXp(p);
    const pLevel = levelForXp(pXp);
    return {
      ok: true,
      data: {
        token,
        player: p,
        team,
        xp: pXp,
        level: pLevel,
        salt: p.pw_salt,
        inventory: [],
        progress: (localStore.progress || []).filter(x => x.player_id === p.player_id)
      }
    };
  }

  if (route === 'bootstrap') {
    let player = null;
    if (body.token) {
      try {
        const payload = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8'));
        player = localStore.players.find(x => x.player_id === payload.pid) || null;
      } catch (e) {}
    }

    const teamSlots = localStore.teams.map(t => ({ ...t }));

    return {
      ok: true,
      data: {
        config: {
          season_name: 'Season I: The Long Dark',
          active_quest: 'q1',
          signups_open: 'TRUE',
          demo_mode_enabled: 'TRUE'
        },
        teams: teamSlots,
        activeQuest: {
          quest: { quest_id: 'q1', title: 'The Charge Gardens of Erebus', world: 'Erebus' },
          stages: CANONICAL_STAGES_20
        },
        player: player ? {
          player: player,
          team: localStore.teams.find(t => t.team_id === player.team_id),
          xp: typeof player.xp === 'number' ? player.xp : 0,
          level: levelForXp(player.xp || 0),
          isAdmin: player.display_name_lc === 'admin',
          progress: (localStore.progress || []).filter(x => x.player_id === player.player_id),
          learn: (localStore.learn || []).filter(x => x.player_id === player.player_id),
          state: localStore.state[player.player_id] || emptyDoc()
        } : null,
        events: {
          earth: { event_id: 'slipstream', name: 'Slipstream Current', polarity: 'good' },
          air: { event_id: 'quiet_space', name: 'Quiet Space', polarity: 'neutral' },
          fire: { event_id: 'solar_flare', name: 'Solar Flare', polarity: 'bad' },
          water: { event_id: 'stellar_wind', name: 'Stellar Wind', polarity: 'good' }
        }
      }
    };
  }

  if (route === 'team/roster') {
    const teamId = normalizeTeam(body.teamId);
    const members = (localStore.players || [])
      .filter(p => normalizeTeam(p.team_id) === teamId && p.status !== 'banned')
      .map(p => ({
        display_name: p.display_name || 'Crew Member',
        trinket: p.trinket || ''
      }));
    return {
      ok: true,
      data: {
        team_id: teamId,
        members
      }
    };
  }

  if (route === 'player/create') {
    let pid = 'p_demo';
    if (body.token) {
      try {
        pid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
      } catch (e) {}
    }
    const p = localStore.players.find(x => x.player_id === pid);
    const teamId = normalizeTeam(body.teamId);
    if (p) {
      p.role = '';
      p.team_id = teamId;
      p.avatar_json = typeof body.avatar === 'object' ? JSON.stringify(body.avatar) : (body.avatar || p.avatar_json);
      if (body.background) p.background = body.background;
      if (body.trinket) {
        p.trinket = body.trinket;
        if (!localStore.inventory.find(i => i.player_id === p.player_id && i.item_id === body.trinket)) {
          localStore.inventory.push({ inv_id: `inv_${Date.now()}`, player_id: p.player_id, item_id: body.trinket, qty: 1 });
        }
      }
    }
    return {
      ok: true,
      data: {
        player: p || { player_id: pid, role: '', team_id: teamId, background: body.background || '', trinket: body.trinket || '' },
        team: localStore.teams.find(t => t.team_id === teamId),
        xp: 0,
        level: 1
      }
    };
  }

  if (route === 'player/me') {
    let pid = null;
    if (body.token) {
      try {
        pid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
      } catch (e) {}
    }
    let p = localStore.players.find(x => x.player_id === pid);
    if (!p && pid) {
      p = {
        player_id: pid,
        email_lc: 'student@example.com',
        display_name: 'Explorer',
        display_name_lc: 'explorer',
        team_id: 'air',
        role: '',
        status: 'active'
      };
      localStore.players.push(p);
    }
    if (!p) {
      return { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } };
    }
    const teamId = normalizeTeam(p.team_id);
    const pXp = localTotalXp(p);
    const pLevel = levelForXp(pXp);
    return {
      ok: true,
      data: {
        player: p,
        team: localStore.teams.find(t => t.team_id === teamId) || null,
        xp: pXp,
        level: pLevel,
        isAdmin: p.display_name_lc === 'admin',
        progress: (localStore.progress || []).filter(x => x.player_id === p.player_id),
        learn: (localStore.learn || []).filter(x => x.player_id === p.player_id),
        state: localStore.state[p.player_id] || emptyDoc()
      }
    };
  }

  if (route === 'player/rename') {
    let pid = null;
    if (body.token) {
      try {
        pid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
      } catch (e) {}
    }
    const p = localStore.players.find(x => x.player_id === pid);
    if (p && body.displayName) {
      p.display_name = body.displayName;
      p.display_name_lc = body.displayName.toLowerCase();
    }
    const pXp = typeof p?.xp === 'number' ? p.xp : 0;
    const pLevel = levelForXp(pXp);
    return {
      ok: true,
      data: {
        player: p,
        team: p ? localStore.teams.find(t => t.team_id === p.team_id) : null,
        xp: pXp,
        level: pLevel
      }
    };
  }

  if (route === 'player/update') {
    let pid = null;
    if (body.token) {
      try {
        pid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
      } catch (e) {}
    }
    const p = localStore.players.find(x => x.player_id === pid);
    if (p && body.avatar_json) {
      p.avatar_json = typeof body.avatar_json === 'object' ? JSON.stringify(body.avatar_json) : body.avatar_json;
    }
    const pXp = typeof p?.xp === 'number' ? p.xp : 0;
    const pLevel = levelForXp(pXp);
    return {
      ok: true,
      data: {
        player: p,
        team: p ? localStore.teams.find(t => t.team_id === p.team_id) : null,
        xp: pXp,
        level: pLevel
      }
    };
  }

  if (route === 'quest/manifest') {
    return {
      ok: true,
      data: {
        quest: {
          quest_id: 'q1',
          title: 'The Charge Gardens of Erebus',
          world: 'Erebus',
          blurb: 'Survey paired molecular structures across the Erebus anomaly.',
          status: 'live',
          stage_count: 20,
          base_xp: 650
        },
        stages: CANONICAL_STAGES_20
      }
    };
  }

  if (route === 'quest/grade' || route === 'demo/grade') {
    const stageIdx = Number(body.stageIndex);
    const p = body.payload || {};
    let correct = false;
    let isBlocked = false;

    if (stageIdx === 0) {
      correct = (p.from === 'red_lp1' && p.to === 'blue_c1');
    } else if (stageIdx === 1) {
      correct = (p.from === 'red_lp1' && p.to === 'blue_c1');
    } else if (stageIdx === 2) {
      correct = (p.from === 'red_extreme' && p.to === 'blue_extreme');
    } else if (stageIdx === 3) {
      correct = (p.from === 'red_extreme' && p.to === 'blue_extreme');
    } else if (stageIdx === 4) {
      if (p.to === 'blue_blocked') isBlocked = true;
      correct = (p.from === 'red_nu' && p.to === 'blue_open');
    } else if (stageIdx === 5) {
      if (p.to === 'blue_blocked') isBlocked = true;
      correct = (p.from === 'red_nu' && p.to === 'blue_open');
    } else if (stageIdx === 6) {
      if (p.to === 'blue_caged') isBlocked = true;
      correct = (p.from === 'red_supreme' && p.to === 'blue_accessible');
    } else if (stageIdx === 7) {
      correct = (p.from === 'red_base' && p.to === 'blue_acid');
    } else if (stageIdx === 8) {
      correct = (p.from === 'red_strong' && p.to === 'blue_target');
    } else if (stageIdx === 9) {
      correct = (p.from === 'red_base' && p.to === 'blue_proton');
    } else if (stageIdx >= 10 && stageIdx <= 19) {
      const arrs = p.arrows || [];
      const stageCfg = CANONICAL_STAGES_20[stageIdx];
      const steps = stageCfg?.scene_config?.steps || [];
      if (arrs.length >= steps.length) {
        let allCorrect = true;
        for (const st of steps) {
          const matching = arrs.find(a => a.order === st.order);
          if (!matching || (st.expectedFrom && matching.from !== st.expectedFrom) || (st.expectedTo && matching.to !== st.expectedTo)) {
            allCorrect = false;
            break;
          }
        }
        correct = allCorrect;
      }
    }

    const stageXp = CANONICAL_STAGES_20[stageIdx]?.xp || 25;

    // XP is paid once per stage, exactly like Quests.gs — replays are free practice.
    let awarded = 0;
    if (correct && body.token) {
      try {
        const pid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
        const playerObj = localStore.players.find(x => x.player_id === pid);
        if (playerObj) {
          let prog = (localStore.progress || []).find(x => x.player_id === pid && x.quest_id === 'q1');
          if (!prog) {
            prog = { player_id: pid, quest_id: 'q1', stage_reached: 0, xp_earned: 0, cleared: [] };
            localStore.progress.push(prog);
          }
          if (!Array.isArray(prog.cleared)) prog.cleared = [];
          // Track the exact stages cleared, matching Quests.gs (which checks the
          // player's prior correct submissions for this stage).
          const alreadyCleared = prog.cleared.includes(stageIdx);
          awarded = alreadyCleared ? 0 : stageXp;
          if (!alreadyCleared) prog.cleared.push(stageIdx);
          playerObj.xp = (playerObj.xp || 0) + awarded;
          prog.stage_reached = Math.max(prog.stage_reached || 0, stageIdx + 1);
          prog.xp_earned = (prog.xp_earned || 0) + awarded;
        }
      } catch (e) {}
    } else if (correct) {
      awarded = stageXp;
    }

    return {
      ok: true,
      data: {
        correct,
        xpAwarded: awarded,
        blocked: isBlocked,
        attemptsLeft: 9999,
        nextStage: correct ? stageIdx + 1 : stageIdx
      }
    };
  }

  if (route === 'quest/complete') {
    const questXp = 715; // 650 stage XP + 40 completion + 25 clean/on-time
    let playerXp = questXp;
    let alreadyCompleted = false;
    try {
      const pid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
      const playerObj = localStore.players.find(x => x.player_id === pid);
      let prog = (localStore.progress || []).find(x => x.player_id === pid && x.quest_id === 'q1');
      if (!prog) {
        prog = { player_id: pid, quest_id: 'q1', stage_reached: 0, xp_earned: 0, cleared: [] };
        localStore.progress.push(prog);
      }
      alreadyCompleted = Boolean(prog.completed_at);
      if (!alreadyCompleted) {
        prog.completed_at = new Date().toISOString();
        prog.xp_earned = questXp;
      }
      prog.stage_reached = Math.max(prog.stage_reached || 0, CANONICAL_STAGES_20.length);
      prog.items_awarded = prog.items_awarded || 'salvage_pylon_insulator';
      if (playerObj) playerXp = localTotalXp(playerObj);
    } catch (e) {}

    return {
      ok: true,
      data: {
        totalXp: questXp,
        awardedItem: 'salvage_pylon_insulator',
        newLevel: levelForXp(playerXp),
        alreadyCompleted,
        epilogue: QUEST1_EPILOGUE
      }
    };
  }

  /* -----------------------------------------------------------------
     LEARN TRACK — progress only. These handlers never touch player.xp,
     localStore.submissions or localStore.progress, so nothing recorded
     here can reach the leaderboard.
     ----------------------------------------------------------------- */
  if (route === 'learn/progress' || route === 'learn/stage' || route === 'learn/complete') {
    let pid = null;
    try {
      pid = JSON.parse(Buffer.from(String(body.token || '').split('.')[0], 'base64').toString('utf8')).pid;
    } catch (e) {}
    if (!pid) return { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } };

    const rowsFor = () => localStore.learn.filter(r => r.player_id === pid);

    if (route === 'learn/progress') {
      return { ok: true, data: { learn: rowsFor() } };
    }

    const worldId = String(body.worldId || '');
    const questId = String(body.questId || '');
    if (!worldId || !questId) {
      return { ok: false, error: { code: 'BAD_REQUEST', message: 'worldId and questId are required.' } };
    }

    let row = localStore.learn.find(r => r.player_id === pid && r.world_id === worldId && r.quest_id === questId);
    if (!row) {
      row = { player_id: pid, world_id: worldId, quest_id: questId, stages: [], completed_at: null };
      localStore.learn.push(row);
    }

    if (route === 'learn/stage') {
      const idx = Number(body.stageIndex);
      if (isFinite(idx) && !row.stages.includes(idx)) row.stages.push(idx);
      row.updated_at = now;
      // No xpAwarded field, deliberately: there is nothing for a client to add.
      return { ok: true, data: { world_id: worldId, quest_id: questId, stages: row.stages } };
    }

    // learn/complete — idempotent, and worth nothing either way.
    const alreadyCompleted = Boolean(row.completed_at);
    if (!alreadyCompleted) row.completed_at = now;
    row.updated_at = now;
    return { ok: true, data: { world_id: worldId, quest_id: questId, alreadyCompleted, completed_at: row.completed_at } };
  }

  if (route === 'state/get' || route === 'state/save') {
    let pid = null;
    try {
      pid = JSON.parse(Buffer.from(String(body.token || '').split('.')[0], 'base64').toString('utf8')).pid;
    } catch (e) {}
    if (!pid) return { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } };
    if (route === 'state/save') {
      if (!body.state || typeof body.state.sections !== 'object') {
        return { ok: false, error: { code: 'BAD_REQUEST', message: 'A state document is required.' } };
      }
      const merged = mergeDocs(localStore.state[pid] || emptyDoc(), body.state);
      if (JSON.stringify(merged).length > STATE_MAX_CHARS) {
        return { ok: false, error: { code: 'BAD_REQUEST', message: 'Saved state is too large.' } };
      }
      localStore.state[pid] = merged;
    }
    return { ok: true, data: { state: localStore.state[pid] || emptyDoc() } };
  }

  if (route === 'progression/me') {
    let pid = null;
    try {
      pid = JSON.parse(Buffer.from(String(body.token || '').split('.')[0], 'base64').toString('utf8')).pid;
    } catch (e) {}
    const player = localStore.players.find(x => x.player_id === pid);
    if (!player) return { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } };
    const xp = localTotalXp(player);
    const lvl = levelForXp(xp);
    return {
      ok: true,
      data: {
        xp,
        level: lvl,
        loadout: player.loadout || { nameplate: 'default', title: '', pinnedPlates: [] },
        cleanStages: player.cleanStages || [],
        commendations: player.commendations || [],
        watch: player.watch || { streak: 1, stoodWeeks: [1], forgivenessUsed: 0 }
      }
    };
  }

  if (route === 'loadout/set') {
    let pid = null;
    try {
      pid = JSON.parse(Buffer.from(String(body.token || '').split('.')[0], 'base64').toString('utf8')).pid;
    } catch (e) {}
    const player = localStore.players.find(x => x.player_id === pid);
    if (!player) return { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } };
    player.loadout = {
      nameplate: body.nameplate || player.loadout?.nameplate || 'default',
      title: body.title !== undefined ? body.title : (player.loadout?.title || ''),
      pinnedPlates: Array.isArray(body.pinnedPlates) ? body.pinnedPlates.slice(0, 3) : (player.loadout?.pinnedPlates || [])
    };
    return { ok: true, data: { loadout: player.loadout } };
  }

  if (route === 'profile/get') {
    const targetId = body.playerId || body.player_id;
    let requestingPid = null;
    try {
      if (body.token) requestingPid = JSON.parse(Buffer.from(String(body.token).split('.')[0], 'base64').toString('utf8')).pid;
    } catch (e) {}
    const player = localStore.players.find(x => x.player_id === targetId);
    if (!player) return { ok: false, error: { code: 'NOT_FOUND', message: 'Player not found.' } };
    const xp = localTotalXp(player);
    const lvl = levelForXp(xp);
    const loadout = player.loadout || {};
    const displayName = (player.board_optout && player.player_id !== requestingPid)
      ? ('Crew · ' + String(player.team_id || 'avalon').toUpperCase())
      : player.display_name;

    return {
      ok: true,
      data: {
        player_id: player.player_id,
        display_name: displayName,
        team_id: normalizeTeam(player.team_id),
        xp,
        level: lvl,
        level_title: levelTitle(lvl),
        nameplate: loadout.nameplate || 'default',
        title: loadout.title || '',
        pinned_plates: Array.isArray(loadout.pinnedPlates) ? loadout.pinnedPlates : [],
        commendation_counts: {
          campaign: (player.commendations || []).filter(c => c.road === 'campaign').length,
          craft: (player.commendations || []).filter(c => c.road === 'craft').length,
          learn: (player.commendations || []).filter(c => c.road === 'learn').length,
          crew: (player.commendations || []).filter(c => c.road === 'crew').length,
          season: (player.commendations || []).filter(c => c.road === 'season').length
        },
        field_manual_count: player.field_manual_count || (player.cleanStages ? player.cleanStages.length : 0),
        watch: player.watch || { streak: 1, stood_count: 1 },
        avatar_json: player.avatar_json || '{}'
      }
    };
  }

  if (route === 'guild/feed') {
    const teamId = normalizeTeam(body.teamId || 'earth');
    return {
      ok: true,
      data: {
        team_id: teamId,
        events: [
          { id: 'f1', type: 'level_up', display_name: 'Vesper', text: 'reached Cadet (Level 2)', timestamp: new Date().toISOString() },
          { id: 'f2', type: 'commendation', display_name: 'Orion', text: 'earned Clean Run: Stage 1', timestamp: new Date(Date.now() - 3600000).toISOString() }
        ]
      }
    };
  }

  if (route === 'leaderboard') {
    let requestingPid = null;
    if (body && body.token) {
      try {
        requestingPid = JSON.parse(Buffer.from(body.token.split('.')[0], 'base64').toString('utf8')).pid;
      } catch (e) {}
    }
    const requestingPlayer = requestingPid ? localStore.players.find(x => x.player_id === requestingPid) : null;

    let individual = localStore.players
      .filter(p => p.status !== 'banned')
      .map(p => {
        const xp = localTotalXp(p);
        const level = levelForXp(xp);
        const loadout = p.loadout || {};
        let displayName = p.display_name;
        if (p.board_optout && p.player_id !== requestingPid) {
          displayName = 'Crew · ' + String(p.team_id || 'avalon').toUpperCase();
        }
        return {
          player_id: p.player_id,
          display_name: displayName,
          team_id: normalizeTeam(p.team_id),
          role: p.role || '',
          xp,
          level,
          level_title: levelTitle(level),
          nameplate: loadout.nameplate || 'default',
          title: loadout.title || '',
          pinned_plates: Array.isArray(loadout.pinnedPlates) ? loadout.pinnedPlates : []
        };
      });

    const sc = body?.scope || 'all';
    if (sc === 'guild' && requestingPlayer && requestingPlayer.team_id) {
      individual = individual.filter(r => r.team_id === normalizeTeam(requestingPlayer.team_id));
    }

    individual.sort((a, b) => b.xp - a.xp);
    individual.forEach((row, i) => { row.rank = i + 1; });

    // §4.4 — mean of active members, not the sum, scaled by participation.
    const teams = localStore.teams.map(tm => {
      const roster = individual.filter(r => r.team_id === tm.team_id);
      const active = roster.filter(r => r.xp > 0);
      const meanXp = active.length ? active.reduce((sum, r) => sum + r.xp, 0) / active.length : 0;
      const partMult = roster.length ? 0.75 + 0.5 * (active.length / roster.length) : 1.0;
      return {
        team_id: tm.team_id,
        name: tm.name,
        corp_name: tm.corp_name,
        ship_name: tm.ship_name,
        color_hex: tm.color_hex,
        accent_hex: tm.accent_hex,
        emblem: tm.emblem,
        roster_size: roster.length,
        active_members: active.length,
        team_score: Math.round(meanXp * partMult)
      };
    })
      .sort((a, b) => b.team_score - a.team_score)
      .map((row, i) => ({ ...row, rank: i + 1 }));

    const data = { individual: individual.slice(0, 50), fullIndividual: individual, teams, scope: sc };

    if (requestingPid) {
      const me = individual.find(r => r.player_id === requestingPid);
      if (me) data.myRank = { rank: me.rank, display_name: me.display_name, xp: me.xp, level: me.level };
    }

    return { ok: true, data };
  }

  return { ok: true, data: { status: 'mock_dev_ready', route } };
}

export const __rateLimitTest = {
  reset() {
    rateLimits.clear();
    saltCache.clear();
    publicCache.clear();
    inflightPublic.clear();
    activeUpstream = 0;
    circuit.consecutiveFailures = 0;
    circuit.openUntil = 0;
  },
  publicCacheSpec,
  KNOWN_ROUTES,
  MAX_BODY_BYTES
};

export default async function handler(req, res) {
  // CORS & security headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST.' } }));
  }

  // Parse route path
  let path = '';
  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    path = parsed.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  }

  const routeMeta = KNOWN_ROUTES[path];
  if (!routeMeta) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ ok: false, error: { code: 'NO_ROUTE', message: 'Route not found.' } }));
  }

  const clientIp = extractClientIp(req);
  const ipHash = shortHash(clientIp);
  const callMeta = { ipHash };

  // Layer 1: global per-IP ceiling (burst + per-minute), classroom-NAT safe.
  const ipBurst = checkLocalLimit('ip-burst:' + ipHash, 80, 10000);
  if (ipBurst.limited) {
    return sendRateLimited(res, ipBurst, 'Too many requests in a short burst. Wait a moment and try again.');
  }
  const ipMinute = await checkLimit('ip-min:' + ipHash, 300, 60000);
  applyRateHeaders(res, ipMinute);
  if (ipMinute.limited) {
    return sendRateLimited(res, ipMinute, 'Too many requests from this network. Wait a minute and try again.');
  }

  // Parse body with hard byte cap before JSON parsing.
  let body = {};
  if (typeof req.body === 'object' && req.body !== null) {
    const approxBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    if (approxBytes > MAX_BODY_BYTES) {
      res.statusCode = 413;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } }));
    }
    body = req.body;
  } else {
    const chunks = [];
    let totalBytes = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        res.statusCode = 413;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } }));
      }
      chunks.push(buf);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch (e) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'BAD_JSON', message: 'Invalid JSON body' } }));
      }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ ok: false, error: { code: 'BAD_JSON', message: 'JSON object body required.' } }));
    }
  }

  // Reject unauthenticated calls to auth-required routes before touching Apps Script.
  const hasToken = typeof body.token === 'string' && body.token.length >= 10 && body.token.length <= 2048;
  if (routeMeta.requiresToken && !hasToken) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } }));
  }

  // Layer 2: per-category and per-token rate limits (protect Sheets writes & scrypt CPU).
  const tokenHash = hasToken ? shortHash(body.token) : '';

  if (routeMeta.kind === 'write') {
    const ipWrites = await checkLimit('ip-write:' + ipHash, 120, 60000);
    if (ipWrites.limited) {
      return sendRateLimited(res, ipWrites, 'Too many updates right now. Wait a moment and try again.');
    }
    if (tokenHash) {
      const tokWrites = await checkLimit('tok-write:' + tokenHash, 30, 60000);
      if (tokWrites.limited) {
        return sendRateLimited(res, tokWrites, 'You are saving too fast. Wait a moment and try again.');
      }
    }
  } else if (routeMeta.kind === 'admin') {
    const adminLim = await checkLimit('admin:' + ipHash, 30, 60000);
    if (adminLim.limited) {
      return sendRateLimited(res, adminLim, 'Too many admin requests. Wait a minute and try again.');
    }
  } else if (routeMeta.kind === 'read' || routeMeta.kind === 'public') {
    if (tokenHash) {
      const tokReads = await checkLimit('tok-read:' + tokenHash, 90, 60000);
      if (tokReads.limited) {
        return sendRateLimited(res, tokReads, 'Too many requests. Wait a moment and try again.');
      }
    } else {
      const anonReads = await checkLimit('ip-anon:' + ipHash, 180, 60000);
      if (anonReads.limited) {
        return sendRateLimited(res, anonReads, 'Too many requests. Wait a moment and try again.');
      }
    }
  }

  try {
    // Intercept auth routes to perform scrypt hashing
    if (path === 'auth/register') {
      const regBurst = checkLocalLimit('reg-burst:' + ipHash, 12, 10000);
      if (regBurst.limited) {
        return sendRateLimited(res, regBurst, 'Too many registrations. Slow down.');
      }
      const regLim = await checkLimit('reg:' + ipHash, 40, 60000);
      if (regLim.limited) {
        return sendRateLimited(res, regLim, 'Too many registrations. Slow down.');
      }

      const { email, password, displayName } = body;
      if (!password || !displayName) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'MISSING_FIELDS', message: 'Password and display name are required.' } }));
      }
      if (typeof password !== 'string' || password.length < 8 || password.length > 256) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'PASSWORD_TOO_SHORT', message: 'Password must be between 8 and 256 characters.' } }));
      }

      // Generate 16 bytes random salt
      const saltB64 = randomBytes(16).toString('base64');
      const dk = await derivePassword(password, saltB64);

      const cleanEmail = email ? String(email).trim() : '';
      // Cache salt for future logins (bounded)
      if (cleanEmail) setBounded(saltCache, cleanEmail.toLowerCase(), saltB64, MAX_SALT_ENTRIES);
      setBounded(saltCache, String(displayName).toLowerCase(), saltB64, MAX_SALT_ENTRIES);

      const result = await callAppsScript('auth/register', {
        email: cleanEmail,
        pwHash: dk,
        pwSalt: saltB64,
        pwAlgo: 'scrypt-16384-8-1-64',
        displayName
      }, callMeta);

      res.statusCode = result.ok ? 200 : 400;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(result));
    }

    if (path === 'auth/login') {
      const { identifier, password, cachedSalt } = body;
      if (!identifier || !password || typeof identifier !== 'string' || typeof password !== 'string' || password.length > 256) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'MISSING_FIELDS', message: 'Identifier and password are required.' } }));
      }

      const idLc = identifier.toLowerCase().slice(0, 128);

      // Guessing is per-account, so the tight limit is per-account. A whole
      // classroom signing in from one school's network shares a single outbound IP,
      // and a 20/min cap on that IP locked the room out of its own portal; the
      // per-IP limit stays only to blunt a spray across many accounts.
      const loginBurst = checkLocalLimit('login-burst:' + ipHash, 35, 10000);
      if (loginBurst.limited) {
        return sendRateLimited(res, loginBurst, 'Too many sign-in attempts. Wait a moment and try again.');
      }
      const loginIdLim = await checkLimit('login-id:' + shortHash(idLc), 10, 60000);
      if (loginIdLim.limited) {
        return sendRateLimited(res, loginIdLim, 'Too many sign-in attempts. Wait a minute and try again.');
      }
      const loginIpLim = await checkLimit('login-ip:' + ipHash, 150, 60000);
      if (loginIpLim.limited) {
        return sendRateLimited(res, loginIpLim, 'Too many sign-in attempts. Wait a minute and try again.');
      }

      let saltB64 = cachedSalt || saltCache.get(idLc);
      const usedCachedSalt = !!saltB64;

      if (!saltB64) {
        const saltResp = await callAppsScript('auth/salt', { identifier }, callMeta);
        saltB64 = saltResp?.data?.salt || Buffer.from(identifier).toString('base64');
        setBounded(saltCache, idLc, saltB64, MAX_SALT_ENTRIES);
      }

      // 2. Derive key with scrypt
      let dk = await derivePassword(password, saltB64);

      // 3. Call backend auth/login with derived key
      let result = await callAppsScript('auth/login', { identifier, dk }, callMeta);

      // If login was REFUSED while using a cached salt, the cache may be stale
      // (the password was changed elsewhere), so re-fetch and try once more.
      // Only on a refusal: retrying a backend hiccup here used to double an
      // already-slow sign-in with a second salt fetch and a second scrypt pass.
      if (!result.ok && usedCachedSalt && result.error?.code === 'INVALID_CREDENTIALS') {
        const freshSaltResp = await callAppsScript('auth/salt', { identifier }, callMeta);
        const freshSalt = freshSaltResp?.data?.salt;
        if (freshSalt && freshSalt !== saltB64) {
          saltB64 = freshSalt;
          setBounded(saltCache, idLc, saltB64, MAX_SALT_ENTRIES);
          dk = await derivePassword(password, saltB64);
          result = await callAppsScript('auth/login', { identifier, dk }, callMeta);
        }
      }

      if (result.ok && result.data) {
        setBounded(saltCache, idLc, saltB64, MAX_SALT_ENTRIES);
        result.data.salt = saltB64;
      }

      res.statusCode = result.ok ? 200 : 401;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(result));
    }

    if (path === 'auth/change-password') {
      const pwTokLim = await checkLimit('chpw-tok:' + tokenHash, 10, 60000);
      if (pwTokLim.limited) {
        return sendRateLimited(res, pwTokLim, 'Too many password changes. Wait a minute and try again.');
      }
      const pwIpLim = await checkLimit('chpw-ip:' + ipHash, 20, 60000);
      if (pwIpLim.limited) {
        return sendRateLimited(res, pwIpLim, 'Too many password changes. Wait a minute and try again.');
      }

      const { oldPassword, newPassword, token } = body;
      if (!oldPassword || !newPassword || typeof oldPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 256) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'INVALID_PASSWORD', message: 'Valid old and new passwords are required.' } }));
      }
      const saltResp = await callAppsScript('auth/salt', { token }, callMeta);
      const saltB64 = saltResp?.data?.salt || Buffer.from('salt').toString('base64');
      const oldDk = await derivePassword(oldPassword, saltB64);

      const newSaltB64 = randomBytes(16).toString('base64');
      const newHash = await derivePassword(newPassword, newSaltB64);

      const result = await callAppsScript('auth/change-password', {
        token,
        oldDk,
        newHash,
        newSalt: newSaltB64,
        newAlgo: 'scrypt-16384-8-1-64'
      }, callMeta);

      res.statusCode = result.ok ? 200 : 400;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(result));
    }

    if (path === 'admin/reset-password') {
      const { targetPlayerId, newPassword, token } = body;
      if (!newPassword || typeof newPassword !== 'string' || newPassword.length > 256) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ ok: false, error: { code: 'INVALID_PASSWORD', message: 'A new password is required.' } }));
      }
      const newSaltB64 = randomBytes(16).toString('base64');
      const newHash = await derivePassword(newPassword, newSaltB64);

      const result = await callAppsScript('admin/reset-password', {
        token,
        targetPlayerId,
        newHash,
        newSalt: newSaltB64,
        newAlgo: 'scrypt-16384-8-1-64'
      }, callMeta);

      res.statusCode = result.ok ? 200 : 400;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(result));
    }

    if (path === 'bootstrap') {
      try {
        const result = await callAppsScript('bootstrap', body, callMeta);
        if (result && result.ok && result.data && result.data.config) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify(result));
        }
        console.warn('Apps Script bootstrap returned no config:', JSON.stringify(result?.error || result));
      } catch (e) {
        console.warn('Apps Script bootstrap failed, falling back to local handler:', e.detail || e.message);
      }
      // The fallback is a mock with an empty roster, so it cannot know who is
      // signed in. It must say so: a client that reads `player: null` from it
      // as "your token is dead" would log a student out every time Apps Script
      // hiccupped. `degraded` marks the payload as public config only.
      const fallback = localDevHandler('bootstrap', body);
      if (APPS_SCRIPT_URL && fallback?.data) {
        fallback.data.degraded = true;
        if (body && body.token && !fallback.data.player) delete fallback.data.player;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(fallback));
    }

    if (path === 'team/roster') {
      try {
        const result = await callAppsScript('team/roster', body, callMeta);
        if (result && result.ok) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify(result));
        }
      } catch (e) {
        console.warn('Apps Script team/roster failed, falling back to local handler:', e.detail || e.message);
      }
      const fallback = localDevHandler('team/roster', body);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify(fallback));
    }

    // Pass through allowlisted routes to Apps Script backend
    const result = await callAppsScript(path, body, callMeta);
    res.statusCode = result.ok ? 200 : 400;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(result));
  } catch (err) {
    // A transport failure or rate limit is reported as its own retryable code.
    // It must never reach the client as UNAUTHORIZED.
    if (err instanceof BackendUnavailableError) {
      if (err.rateLimited) {
        res.statusCode = 429;
        res.setHeader('Retry-After', '10');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({
          ok: false,
          error: { code: 'RATE_LIMITED', message: 'Too many requests. Wait a moment and try again.', retryAfter: 10 }
        }));
      }
      console.error(`Backend unavailable on ${path}: ${err.detail || err.message}. ` +
        "If this persists, check Apps Script: run 'setup' once, deploy as Web app with " +
        "'Execute as: Me' / 'Who has access: Anyone', and redeploy a New version.");
      res.statusCode = 503;
      res.setHeader('Retry-After', '5');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        ok: false,
        error: { code: 'BACKEND_UNAVAILABLE', message: 'The server is busy. Try that again in a moment.' }
      }));
    }
    console.error('Proxy Error:', err);
    res.statusCode = 500;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: String(err.message || err) }
    }));
  }
}
