#!/usr/bin/env node
/**
 * lab-still.mjs — Does a laboratory bench nobody is touching hold still? Headless, on a dev server at :3013 (BASE to change).
 *
 *   node tools/lab-still.mjs [seconds=7]
 *
 * A bench is left alone and photographed about three times a second. It fails when one picture differs from the next by more than a hair (a flicker), or when the stage
 * throws away a picture the bench is wearing. Prints the resolution it is drawn at and how long a frame takes. Found 2027-01-01: the ship's pictures were freed every 120 frames, and the bench wore two.
 */
import { chromium } from 'playwright';
import zlib from 'node:zlib';
const SECONDS = Number(process.argv[2] || 7);
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const page = await (await browser.newContext({ viewport: { width: 1380, height: 720 }, deviceScaleFactor: 2 })).newPage(); let bad = 0; const fail = t => { bad++; console.log('FAIL', t); };
page.on('pageerror', e => fail(`page error: ${String(e.stack || e).slice(0, 400)}`));
await page.goto(process.env.BASE || 'http://localhost:3013/'); await page.waitForFunction(() => window.__goDirect, null, { timeout: 60000 }); await page.waitForTimeout(600);
await page.evaluate(async () => { const { session } = await import('/src/session.js'); session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.setGfxTier?.('T4', true); window.__skipVoyage = true; window.__goDirect('unit15/l01-standard'); });
await page.waitForFunction(() => window.__lab?.bench(), null, { timeout: 60000, polling: 200 }); await page.waitForFunction(() => { const q = document.querySelector('.loading-screen.is-active'); return !q || getComputedStyle(q).opacity === '0'; }, null, { timeout: 60000, polling: 200 }); await page.evaluate(() => window.__lqStage(2)); await page.waitForTimeout(2500);
await page.evaluate(() => { const r = window.__lab.stage3d().renderer; const S = window.__lab.stage3d(); setInterval(() => { S._lastActivityAt = performance.now(); }, 200); /* at full rate the housekeeping comes round every two seconds */ const p = r.userData.pictures; const free = p.free; window.__freed = []; p.free = (...a) => { const n = free(...a); window.__freed.push(n); return n; }; });
/** The bytes of a PNG's pixels, by a plain unfilter: enough to compare two pictures of one size. */
function pixels(png) { let at = 8; const idat = []; let w = 0; let h = 0; let bpp = 3; while (at < png.length) { const n = png.readUInt32BE(at); const type = png.toString('latin1', at + 4, at + 8); const d = png.subarray(at + 8, at + 8 + n); if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bpp = d[9] === 6 ? 4 : 3; } if (type === 'IDAT') idat.push(d); at += n + 12; } const raw = zlib.inflateSync(Buffer.concat(idat)); const row = w * bpp; const out = Buffer.alloc(row * h); for (let y = 0; y < h; y++) { const f = raw[y * (row + 1)]; for (let x = 0; x < row; x++) { const v = raw[y * (row + 1) + 1 + x]; const a = x >= bpp ? out[y * row + x - bpp] : 0; const b = y ? out[(y - 1) * row + x] : 0; const c = x >= bpp && y ? out[(y - 1) * row + x - bpp] : 0; let p = 0; if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1; else if (f === 4) { const q = a + b - c; const pa = Math.abs(q - a); const pb = Math.abs(q - b); const pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * row + x] = (v + p) & 255; } } return out; }
const clip = { x: 480, y: 300, width: 560, height: 360 }; let was = null; let worst = 0; const jumps = []; const t0 = Date.now();
while (Date.now() - t0 < SECONDS * 1000) { const now = pixels(await page.screenshot({ clip, scale: 'css' })); if (was) { let n = 0; for (let i = 0; i < now.length; i += 3) if (Math.abs(now[i] - was[i]) > 10) n++; const share = n / (now.length / 3); worst = Math.max(worst, share); if (share > 0.002 && process.env.OUT) await page.screenshot({ path: `${process.env.OUT}-${jumps.length}.png`, clip }); if (share > 0.002) jumps.push([((Date.now() - t0) / 1000).toFixed(1), (share * 100).toFixed(1)]); } was = now; await page.waitForTimeout(150); }
const told = await page.evaluate(async () => { const s = window.__lab.stage3d(); const freed = window.__freed; const c = s.renderer.domElement; const size = [c.width, c.height]; const n = await new Promise(done => { let k = 0; const from = performance.now(); const wake = () => { s._lastActivityAt = performance.now(); k++; performance.now() - from < 2000 ? requestAnimationFrame(wake) : done(k / 2); }; wake(); }); return { freed, size, n }; });
if (told.freed.slice(1).some(n => n > 0)) fail(`pictures in use were thrown away ${told.freed.filter(Boolean).length} times of ${told.freed.length} (${told.freed.join(', ')})`);
if (jumps.length) fail(`the picture jumped ${jumps.length} times while nothing was touched: ${jumps.slice(0, 8).map(([t, n]) => `${n}% of it at ${t} s`).join('; ')}`);
console.log(`drawn at ${told.size.join(' x ')}, ${told.n} frames a second, largest change between two pictures ${(worst * 100).toFixed(2)}%`); await browser.close(); console.log(bad ? `${bad} faults` : 'the bench holds still'); process.exit(bad ? 1 : 0);
