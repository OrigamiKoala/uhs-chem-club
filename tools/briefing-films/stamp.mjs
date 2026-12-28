/**
 * stamp.mjs — what a briefing film was made from, so a check can tell when it no longer shows the game.
 *
 * `public/briefings/films.lock.json` keeps, for each film:
 *   world   the shape of the world(s) it is shot in: the fingerprint of the static triangles that the light bake already
 *           keeps in `public/lightmaps/<world>/manifest.json` (`verify:bake` holds that one to the code), so moving a
 *           building asks for a new film and retuning a colour does not
 *   shots   a hash of its shot file, `films/<id>.py`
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

export function stampFor(film, id) {
  const world = film.worlds.map(w => {
    const f = path.join(ROOT, 'public/lightmaps', w, 'manifest.json');
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).hash : 'none';
  }).join('+');
  const out = { world, timing: film.shots.map(s => s.dur).join('+') };
  if (id) out.shots = sha(fs.readFileSync(path.join(here, 'films', `${id}.py`)));
  return out;
}

/** Why the film must be made again, or null when it is current. */
export function staleReason(id, stamps) {
  const had = stamps[id];
  if (!had || !fs.existsSync(path.join(VIDEO_DIR, `${id}.mp4`))) return 'it has not been made';
  const now = stampFor(FILMS[id], id);
  if (had.world !== now.world) return `the scenery of ${FILMS[id].worlds.join(', ')} has changed since it was filmed`;
  if (had.shots !== now.shots) return `its shot file (tools/briefing-films/films/${id}.py) has changed`;
  if (had.timing !== now.timing) return 'its shot lengths (src/ui/cutscene/films.json) have changed';
  return null;
}

/* ---- The page loops (`make-loops.mjs`): short silent videos at the top of a page and in Vess's dialogue. ---- */
const loopSpec = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/ui/loops.json'), 'utf8'));
export const LOOPS = loopSpec.loops;
export const LOOP_FPS = loopSpec.fps;
export const LOOP_DIR = path.join(ROOT, 'public/loops');
export const LOOP_STAMPS = path.join(LOOP_DIR, 'loops.lock.json');
export const readLoopStamps = () => (fs.existsSync(LOOP_STAMPS) ? JSON.parse(fs.readFileSync(LOOP_STAMPS, 'utf8')) : {});
export const loopStamp = id => ({ shot: sha(fs.readFileSync(path.join(here, 'loops', `${LOOPS[id].shot.split(':')[0]}.py`))), entry: sha(JSON.stringify(LOOPS[id])) });

/** Why the loop must be made again, or null when it is current. */
export function loopStale(id, stamps) {
  const had = stamps[id];
  if (!had || !fs.existsSync(path.join(LOOP_DIR, `${id}.mp4`))) return 'it has not been made';
  const now = loopStamp(id);
  if (had.shot !== now.shot) return `its shot file (tools/briefing-films/loops/${LOOPS[id].shot.split(':')[0]}.py) has changed`;
  if (had.entry !== now.entry) return 'its entry in src/ui/loops.json has changed';
  return null;
}
