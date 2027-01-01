/**
 * stamp.mjs — what a briefing film was made from, so a check can tell when it no longer shows the game.
 *
 * `public/briefings/films.lock.json` keeps, for each film:
 *   world   the shape of the world(s) it is shot in: the fingerprint of the static triangles that the light bake already
 *           keeps in `public/lightmaps/<world>/manifest.json` (`verify:bake` holds that one to the code), so moving a
 *           building asks for a new film and retuning a colour does not
 *   shots   a hash of its shot file, `films/<id>.py`
 *   craft   a hash of the code of each ship that flies in it, the Avalon or its survey lander, for a film that shows one
 *   timing  its shots' lengths, from `src/ui/cutscene/films.json`
 * Used by make.mjs (writes it) and tools/verify-films.mjs (reads it).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');
export const VIDEO_DIR = path.join(ROOT, 'public/briefings');
export const STAMPS = path.join(VIDEO_DIR, 'films.lock.json');
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/cutscene/films.json'), 'utf8'));
export const FPS = spec.fps;
export const FILMS = spec.films;

const sha = s => createHash('sha1').update(s).digest('hex').slice(0, 12);
export const durationOf = id => +FILMS[id].shots.reduce((t, s) => t + s.dur, 0).toFixed(3);
export const readStamps = () => (fs.existsSync(STAMPS) ? JSON.parse(fs.readFileSync(STAMPS, 'utf8')) : {});

/** The two ships there are, and the code each is made by. */
const CRAFT = {
  avalon: { made: ['src/three/ship-exterior.js', 'src/shared/avalon-shape.js', 'src/three/ship-rooms.js'], shown: /craft\('AVALON'\)|\bavalon\(k\)/ },
  lander: { made: ['src/three/erebus/lander.js'], shown: /craft\('LANDER'\)|\btouchdown\(/ }
};
const craftHash = names => names.map(n => sha(CRAFT[n].made.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n'))).join('+');
/** Which ships a shot file puts in the picture, as a hash of how they are made; empty where there is none. */
const craftIn = file => craftHash(Object.keys(CRAFT).filter(n => CRAFT[n].shown.test(fs.readFileSync(file, 'utf8'))));
/** Both ships, and the file that exports them: when `craft.glb` must be written again. */
export const craftShape = () => `${craftHash(Object.keys(CRAFT))}+${sha(fs.readFileSync(path.join(here, 'export-worlds.mjs')))}`;
/** What frames on disk were rendered from. Frames left by a stopped render are kept only while this still holds. */
export const framesOf = stamp => sha(JSON.stringify(stamp) + ['kit.py', 'props.py'].map(f => fs.readFileSync(path.join(here, f), 'utf8')).join('\n'));
/** Throw away frames in `dir` made from something else than `stamp`, so a picture never mixes an old ship or world with the new one. Returns how many. */
export function dropOldFrames(dir, stamp) {
  const mark = path.join(dir, 'made-from.txt'), now = framesOf(stamp), jpgs = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.jpg')) : [];
  const old = jpgs.length && !(fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === now) ? jpgs : [];
  for (const f of old) fs.unlinkSync(path.join(dir, f));
  markFrames(dir, stamp);
  return old.length;
}
export function markFrames(dir, stamp) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'made-from.txt'), framesOf(stamp)); }

export function stampFor(film, id) {
  const world = film.worlds.map(w => {
    const f = path.join(ROOT, 'public/lightmaps', w, 'manifest.json');
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).hash : 'none';
  }).join('+');
  const out = { world, timing: film.shots.map(s => s.dur).join('+') };
  if (id) {
    const file = path.join(here, 'films', `${id}.py`), craft = craftIn(file);
    out.shots = sha(fs.readFileSync(file));
    if (craft) out.craft = craft;
  }
  return out;
}

/** True of a reason that only warns: the game moved on, the film itself is as it was written. */
export const onlyDrifted = why => /since it was filmed$/.test(why);

/** Why the film must be made again, or null when it is current. */
export function staleReason(id, stamps) {
  const had = stamps[id];
  if (!had || !fs.existsSync(path.join(VIDEO_DIR, `${id}.mp4`))) return 'it has not been made';
  const now = stampFor(FILMS[id], id);
  if (had.shots !== now.shots) return `its shot file (tools/briefing-films/films/${id}.py) has changed`;
  if (had.timing !== now.timing) return 'its shot lengths (src/ui/cutscene/films.json) have changed';
  if (had.craft !== now.craft) return 'the ship in it has changed since it was filmed';
  if (had.world !== now.world) return `the scenery of ${FILMS[id].worlds.join(', ')} has changed since it was filmed`;
  return null;
}

/* ---- The page loops (`make-loops.mjs`): short silent videos at the top of a page and in Vess's dialogue. ---- */
const loopSpec = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/loops.json'), 'utf8'));
export const LOOPS = loopSpec.loops;
export const LOOP_FPS = loopSpec.fps;
export const LOOP_DIR = path.join(ROOT, 'public/loops');
export const LOOP_STAMPS = path.join(LOOP_DIR, 'loops.lock.json');
export const readLoopStamps = () => (fs.existsSync(LOOP_STAMPS) ? JSON.parse(fs.readFileSync(LOOP_STAMPS, 'utf8')) : {});
export const loopStamp = id => {
  const file = path.join(here, 'loops', `${LOOPS[id].shot.split(':')[0]}.py`), craft = craftIn(file);
  return { shot: sha(fs.readFileSync(file)), entry: sha(JSON.stringify(LOOPS[id])), ...(craft && { craft }) };
};

/** Why the loop must be made again, or null when it is current. */
export function loopStale(id, stamps) {
  const had = stamps[id];
  if (!had || !fs.existsSync(path.join(LOOP_DIR, `${id}.mp4`))) return 'it has not been made';
  const now = loopStamp(id);
  if (had.shot !== now.shot) return `its shot file (tools/briefing-films/loops/${LOOPS[id].shot.split(':')[0]}.py) has changed`;
  if (had.entry !== now.entry) return 'its entry in src/ui/loops.json has changed';
  if (had.craft !== now.craft) return 'the ship in it has changed since it was filmed';
  return null;
}
