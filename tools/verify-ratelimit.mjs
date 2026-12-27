#!/usr/bin/env node
/**
 * verify-ratelimit.mjs — Verifies DDoS & rate-limiting protections on both
 * the Vercel proxy (`api/[...route].js`) and the Apps Script global shield
 * (`apps-script/Main.gs`).
 */

import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handler, { __rateLimitTest } from '../api/[...route].js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

let failures = 0;
const ok = (m) => console.log(`  ok   ${m}`);
const fail = (m) => { console.error(`  FAIL ${m}`); failures++; };
const check = (name, cond, extra = '') => (cond ? ok(name) : fail(`${name}${extra ? ' — ' + extra : ''}`));

function invoke({ method = 'POST', url = '/api/bootstrap', body = {}, headers = {}, ip = '10.0.0.1' } = {}) {
  return new Promise((resolve) => {
    let status = 200;
    const outHeaders = {};
    const chunks = [];
    const req = {
      method,
      url,
      body,
      headers: { 'x-real-ip': ip, ...headers },
      socket: { remoteAddress: ip }
    };
    const res = {
      setHeader(k, v) { outHeaders[String(k).toLowerCase()] = String(v); },
      get statusCode() { return status; },
      set statusCode(v) { status = v; },
      end(data = '') {
        chunks.push(data);
        const raw = chunks.join('');
        let json = null;
        try { json = raw ? JSON.parse(raw) : null; } catch {}
        resolve({ status, headers: outHeaders, json, raw });
      }
    };
    handler(req, res);
  });
}

console.log('Rate limit & DDoS shield checks\n');
__rateLimitTest.reset();

/* ---- 1. Method, route allowlist, auth pre-check, payload cap ---- */
{
  const getResp = await invoke({ method: 'GET', url: '/api/bootstrap' });
  check('GET /api/* rejected with 405', getResp.status === 405 && getResp.json?.error?.code === 'METHOD_NOT_ALLOWED');

  const unknownResp = await invoke({ url: '/api/definitely-not-a-route', ip: '10.0.1.1' });
  check('unknown route rejected with 404 before upstream', unknownResp.status === 404 && unknownResp.json?.error?.code === 'NO_ROUTE');

  const saltResp = await invoke({ url: '/api/auth/salt', body: { identifier: 'admin' }, ip: '10.0.1.1' });
  check('internal auth/salt blocked from direct client calls', saltResp.status === 404 && saltResp.json?.error?.code === 'NO_ROUTE');

  const unauthWrite = await invoke({ url: '/api/state/save', body: { state: {} }, ip: '10.0.1.1' });
  check('unauthenticated write rejected with 401 before upstream', unauthWrite.status === 401 && unauthWrite.json?.error?.code === 'UNAUTHORIZED');

  const huge = await invoke({ url: '/api/bootstrap', body: { blob: 'x'.repeat(__rateLimitTest.MAX_BODY_BYTES + 2048) }, ip: '10.0.1.2' });
  check('oversized JSON body rejected with 413', huge.status === 413 && huge.json?.error?.code === 'PAYLOAD_TOO_LARGE');
}

/* ---- 2. Cache key normalization (anti cache-busting) ---- */
{
  const { publicCacheSpec } = __rateLimitTest;
  const b1 = publicCacheSpec('bootstrap', { nonce: 'a', junk: 123 });
  const b2 = publicCacheSpec('bootstrap', { nonce: 'b', other: 999 });
  check('anonymous bootstrap cache key ignores arbitrary body keys', Boolean(b1 && b2 && b1.key === b2.key));

  const l1 = publicCacheSpec('leaderboard', { scope: 'all', cacheBust: 1 });
  const l2 = publicCacheSpec('leaderboard', { scope: 'all', cacheBust: 2 });
  check('anonymous leaderboard cache key ignores arbitrary body keys', Boolean(l1 && l2 && l1.key === l2.key));

  const t1 = publicCacheSpec('team/roster', { teamId: 'ignis', rand: 1 });
  const t2 = publicCacheSpec('team/roster', { teamId: 'fire', rand: 2 });
  check('team/roster normalizes aliases and ignores arbitrary body keys', Boolean(t1 && t2 && t1.key === t2.key));

  const bAuth = publicCacheSpec('bootstrap', { token: 'some-session-token' });
  check('authenticated bootstrap is not served from shared anon cache', bAuth === null);
}

/* ---- 3. Per-IP burst limit + standard headers ---- */
{
  __rateLimitTest.reset();
  let limitedResp = null;
  for (let i = 0; i < 85; i++) {
    const r = await invoke({ url: '/api/bootstrap', body: {}, ip: '198.51.100.10' });
    if (r.status === 429) { limitedResp = r; break; }
  }
  check('per-IP burst cap triggers 429 RATE_LIMITED', Boolean(limitedResp && limitedResp.json?.error?.code === 'RATE_LIMITED'));
  check('429 includes Retry-After and X-RateLimit headers', Boolean(
    limitedResp &&
    Number(limitedResp.headers['retry-after']) >= 1 &&
    limitedResp.headers['x-ratelimit-remaining'] === '0'
  ));

  // A different IP is unaffected
  const otherIp = await invoke({ url: '/api/bootstrap', body: {}, ip: '198.51.100.11' });
  check('rate limit is isolated per IP', otherIp.status === 200);
}

/* ---- 4. Per-token write limit (classroom-NAT safe) ---- */
{
  __rateLimitTest.reset();
  const schoolIp = '203.0.113.50';
  const tokA = Buffer.from(JSON.stringify({ pid: 'p_student_a', exp: Date.now() + 999999 })).toString('base64') + '.sigA';
  const tokB = Buffer.from(JSON.stringify({ pid: 'p_student_b', exp: Date.now() + 999999 })).toString('base64') + '.sigB';

  let limitedA = null;
  for (let i = 0; i < 35; i++) {
    const r = await invoke({
      url: '/api/learn/stage',
      body: { token: tokA, worldId: 'unit01', questId: 'q1', stageIndex: 0 },
      ip: schoolIp
    });
    if (r.status === 429) { limitedA = r; break; }
  }
  check('per-token write cap stops a single noisy token (429)', Boolean(limitedA && limitedA.json?.error?.code === 'RATE_LIMITED'));

  // Second student behind the exact same school NAT IP can still save!
  const studentB = await invoke({
    url: '/api/learn/stage',
    body: { token: tokB, worldId: 'unit01', questId: 'q1', stageIndex: 0 },
    ip: schoolIp
  });
  check('another student on the same school IP is not locked out', studentB.status === 200);
}

/* ---- 5. Per-identifier login brute-force cap ---- */
{
  __rateLimitTest.reset();
  let loginLimited = null;
  for (let i = 0; i < 12; i++) {
    const r = await invoke({
      url: '/api/auth/login',
      body: { identifier: 'target-user', password: 'wrong-password-123' },
      ip: `198.51.100.${20 + i}` // rotating IPs!
    });
    if (r.status === 429) { loginLimited = r; break; }
  }
  check('per-account login cap stops distributed brute-force across IPs', Boolean(loginLimited && loginLimited.json?.error?.code === 'RATE_LIMITED'));
}

/* ---- 6. Apps Script global CacheService shield (sandboxed Main.gs) ---- */
{
  const mainGs = fs.readFileSync(path.join(root, 'apps-script/Main.gs'), 'utf8');
  const scriptCache = new Map();
  let dbTouched = 0;
  const sandbox = {
    Date, Math, Number, String, Boolean, JSON, Object, Array, parseInt,
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (txt) => ({
        _txt: txt,
        setMimeType() { return this; }
      })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k === 'PROXY_SECRET' ? 'test_secret' : '')
      })
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => scriptCache.get(k) || null,
        put: (k, v) => scriptCache.set(k, String(v)),
        remove: (k) => scriptCache.delete(k)
      })
    },
    Db: {
      getAll: () => { dbTouched++; return []; },
      findOne: () => { dbTouched++; return null; }
    },
    Auth: {
      verifySessionToken: () => { dbTouched++; return { player: { player_id: 'p1', email_lc: 'a@b.c' } }; }
    },
    Learn: { recordStage: () => ({ ok: true }) },
    Logger: { log() {} }
  };
  vm.createContext(sandbox);
  vm.runInContext(mainGs, sandbox);

  // Hash uniqueness across shared-prefix tokens
  const t1 = Buffer.from(JSON.stringify({ pid: 'p_001', exp: 9999999 })).toString('base64') + '.sig1';
  const t2 = Buffer.from(JSON.stringify({ pid: 'p_002', exp: 9999999 })).toString('base64') + '.sig2';
  check('Apps Script hashKey_ differentiates tokens with shared base64 prefix', sandbox.hashKey_(t1) !== sandbox.hashKey_(t2));

  // Oversized payload rejected before JSON.parse / Db
  const bigOut = sandbox.doPost({ postData: { contents: 'x'.repeat(100005) } });
  const bigJson = JSON.parse(bigOut._txt);
  check('Apps Script rejects oversized payloads before touching Sheets', bigJson.ok === false && bigJson.error?.code === 'PAYLOAD_TOO_LARGE' && dbTouched === 0);

  // Per-token write limit in Apps Script trips at > 35 writes/min and skips Sheets completely
  let gsLimited = null;
  let dbBeforeLimit = 0;
  for (let i = 0; i < 40; i++) {
    const out = sandbox.doPost({
      postData: {
        contents: JSON.stringify({
          k: 'test_secret',
          route: 'learn/stage',
          ipHash: 'ip_test_1',
          body: { token: t1, worldId: 'unit01', questId: 'q1', stageIndex: 0 }
        })
      }
    });
    const parsed = JSON.parse(out._txt);
    if (!parsed.ok && parsed.error?.code === 'RATE_LIMITED') {
      gsLimited = parsed;
      dbBeforeLimit = dbTouched;
      break;
    }
  }
  // One more blocked call must NOT increment dbTouched
  sandbox.doPost({
    postData: {
      contents: JSON.stringify({
        k: 'test_secret',
        route: 'learn/stage',
        ipHash: 'ip_test_1',
        body: { token: t1, worldId: 'unit01', questId: 'q1', stageIndex: 0 }
      })
    }
  });
  check('Apps Script global CacheService shield blocks write flood before Sheets/Auth', Boolean(gsLimited) && dbTouched === dbBeforeLimit);
}

console.log(`\n${failures === 0 ? 'RATELIMIT OK' : failures + ' PROBLEM(S) FOUND'}`);
process.exit(failures === 0 ? 0 : 1);
