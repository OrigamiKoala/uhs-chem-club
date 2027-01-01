/**
 * verify-films.mjs — the briefing films (`public/briefings/`) are all there, fit their subtitles, and still show the game.
 *
 * Fails when a film or its poster is missing, when a video is not the length `src/ui/cutscene/films.json` gives it (the
 * player would hold on the wrong picture), when it is not 1280 x 720 H.264 that can start before it has all arrived, or
 * when its shot file was edited and the film was not made again.
 * Warns, without failing, when a world's shape, or a ship in the picture, has changed since its film was shot: making one takes about 15 minutes,
 * so do it once the world is finished rather than after every edit. `--strict` makes that a failure too.
 *
 * The page loops (`public/loops/`, listed in `src/ui/loops.json`) are held to the same: present, the right length and size, light, and
 * made from their present shot file.
 *
 * Every message names the command that puts it right. Run with `npm run verify:films`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { FILMS, FPS, LOOPS, LOOP_DIR, LOOP_FPS, VIDEO_DIR, durationOf, loopStale, onlyDrifted, readLoopStamps, readStamps, staleReason } from './briefing-films/stamp.mjs';

const strict = process.argv.includes('--strict');
let failures = 0;
const fail = m => { console.error(`  FAIL ${m}`); failures++; };
const make = id => `node tools/briefing-films/make.mjs ${id}`;

/** The boxes of an MP4, read by hand so the check needs no ffmpeg: { order: ['ftyp', 'moov', ...], seconds, width, height, codec }. */
function mp4(file) {
  const b = fs.readFileSync(file);
  const out = { order: [], bytes: b.length };
  const walk = (from, to, top) => {
    for (let p = from; p + 8 <= to;) {
      let size = b.readUInt32BE(p);
      const type = b.toString('latin1', p + 4, p + 8);
      let head = 8;
      if (size === 1) { size = Number(b.readBigUInt64BE(p + 8)); head = 16; }
      if (size === 0) size = to - p;
      if (size < head) return;
      if (top) out.order.push(type);
      const q = p + head;
      if (type === 'mvhd') out.seconds = b[q] ? Number(b.readBigUInt64BE(q + 24)) / b.readUInt32BE(q + 20) : b.readUInt32BE(q + 16) / b.readUInt32BE(q + 12);
      if (type === 'tkhd') { const w = b.readUInt32BE(p + size - 8) / 65536; if (w) { out.width = w; out.height = b.readUInt32BE(p + size - 4) / 65536; } }
      if (type === 'stsd') out.codec = b.toString('latin1', q + 12, q + 16);
      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(type)) walk(q, p + size, false);
      p += size;
    }
  };
  walk(0, b.length, true);
  return out;
}

const stamps = readStamps();
let bytes = 0, good = 0;
for (const id of Object.keys(FILMS)) {
  // Listed, and not filmed yet: the game shows the text card. Said on every run, so it is not forgotten.
  if (FILMS[id].toMake) {
    if (fs.existsSync(path.join(VIDEO_DIR, `${id}.mp4`))) fail(`${id}: it has been filmed, so take "toMake" off it in src/ui/cutscene/films.json`);
    else console.log(`  warn ${id}: its briefing film has not been made; the game shows the text card. Write tools/briefing-films/films/${id}.py, then: ${make(id)}`);
    continue;
  }
  const file = path.join(VIDEO_DIR, `${id}.mp4`);
  const before = failures;
  if (!fs.existsSync(file)) { fail(`${id}: public/briefings/${id}.mp4 is missing. Make it: ${make(id)}`); continue; }
  if (!fs.existsSync(path.join(VIDEO_DIR, `${id}.jpg`))) fail(`${id}: its poster public/briefings/${id}.jpg is missing. Make it: ${make(id)}`);
  const v = mp4(file);
  bytes += v.bytes;
  if (Math.abs((v.seconds || 0) - durationOf(id)) > 2 / FPS) fail(`${id}: the video runs ${v.seconds?.toFixed(2)} s and films.json says ${durationOf(id)} s. Make it again: ${make(id)}`);
  if (v.width !== 1280 || v.height !== 720 || v.codec !== 'avc1') fail(`${id}: the video is ${v.width} x ${v.height} ${v.codec}, not 1280 x 720 avc1. Make it again: ${make(id)}`);
  if (v.order.indexOf('moov') > v.order.indexOf('mdat')) fail(`${id}: the video cannot start until all of it has loaded (moov after mdat). Make it again: ${make(id)}`);
  if (v.bytes > 12e6) fail(`${id}: ${(v.bytes / 1e6).toFixed(1)} MB is too heavy for a phone (12 MB at most).`);
  const why = staleReason(id, stamps);
  if (why && (strict || !onlyDrifted(why))) fail(`${id}: ${why}. Make it again: ${make(id)}`);
  else if (why) console.log(`  warn ${id}: ${why}. When the world and the ship are finished: ${make(id)}`);
  if (failures === before) good++;
}
for (const f of fs.existsSync(VIDEO_DIR) ? fs.readdirSync(VIDEO_DIR) : []) {
  if (/\.(mp4|jpg)$/.test(f) && !FILMS[f.replace(/\.\w+$/, '')]) fail(`public/briefings/${f} belongs to no film in films.json`);
}

const loopStamps = readLoopStamps();
let loopBytes = 0;
for (const [id, spec] of Object.entries(LOOPS)) {
  const again = `Make it: node tools/briefing-films/make-loops.mjs ${id}`, file = path.join(LOOP_DIR, `${id}.mp4`);
  if (!fs.existsSync(file)) { fail(`${id}: public/loops/${id}.mp4 is missing. ${again}`); continue; }
  if (!fs.existsSync(path.join(LOOP_DIR, `${id}.jpg`))) fail(`${id}: its poster public/loops/${id}.jpg is missing. ${again}`);
  const v = mp4(file);
  loopBytes += v.bytes;
  if (Math.abs((v.seconds || 0) - spec.dur) > 2 / LOOP_FPS) fail(`${id}: the loop runs ${v.seconds?.toFixed(2)} s and loops.json says ${spec.dur} s. ${again}`);
  if (v.width !== spec.size[0] || v.height !== spec.size[1] || v.codec !== 'avc1') fail(`${id}: the loop is ${v.width} x ${v.height} ${v.codec}, not ${spec.size.join(' x ')} avc1. ${again}`);
  if (v.order.indexOf('moov') > v.order.indexOf('mdat')) fail(`${id}: the loop cannot start until all of it has loaded (moov after mdat). ${again}`);
  if (v.bytes > 4e6) fail(`${id}: ${(v.bytes / 1e6).toFixed(1)} MB is too heavy for the top of a page (4 MB at most).`);
  const why = loopStale(id, loopStamps);
  if (why && (strict || !onlyDrifted(why))) fail(`${id}: ${why}. ${again}`);
  else if (why) console.log(`  warn ${id} loop: ${why}. ${again}`);
}
for (const f of fs.existsSync(LOOP_DIR) ? fs.readdirSync(LOOP_DIR) : []) {
  if (/\.(mp4|jpg)$/.test(f) && !LOOPS[f.replace(/\.\w+$/, '')]) fail(`public/loops/${f} belongs to no loop in loops.json`);
}
if (failures) { console.error(`verify-films: ${failures} problem(s)`); process.exit(1); }
console.log(`  ok   ${good} briefing films, ${(bytes / 1e6).toFixed(0)} MB, each the length of its shot list; ${Object.keys(LOOPS).length} page loops, ${(loopBytes / 1e6).toFixed(1)} MB`);
