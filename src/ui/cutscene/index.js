/**
 * cutscene/index.js — every briefing film, by id: 'intro' for the campaign opening, and a world id ('erebus', 'unit01'...)
 * for that world's arrival. The lines are the story's own (`CAMPAIGN_STORY`, and each episode's `arrival` and `objective`
 * in `story/saga.js`), so the words never drift from the Case Board. The pictures are videos in `public/briefings/`, made
 * by `tools/briefing-films/`; `films.json` is the list both sides read: each film's worlds, its shots' lengths in
 * seconds, and which line is said over which shot.
 *
 * A film marked `toMake` has its shots listed but has not been filmed yet: its world's briefing is the text card until it is.
 *
 * A film is `{ id, name, place, video, poster, beats: [{ dur, say? }], duration }`, one beat a shot.
 */

import { CAMPAIGN_STORY, EPISODES } from '../../story/saga.js';
import spec from './films.json' with { type: 'json' };

const BASE = `${import.meta.env?.BASE_URL || '/'}briefings/`;
export const FPS = spec.fps;

/** What `say` in films.json stands for: a line of the campaign opening by number, or 'arrival' / 'objective' of the episode. */
function lineFor(id, say) {
  if (say == null) return undefined;
  if (typeof say === 'number') return CAMPAIGN_STORY[say]?.text;
  return say === 'arrival' || say === 'objective' ? EPISODES[id]?.[say] : say;
}

/** The film for `id`, or null. */
export function cutsceneFor(id) {
  const film = spec.films[id];
  if (!film || film.toMake || (id !== 'intro' && !EPISODES[id])) return null;
  const beats = film.shots.map(s => ({ dur: Math.round(s.dur * FPS) / FPS, say: lineFor(id, s.say) }));
  return {
    id,
    name: EPISODES[id]?.worldName || '',
    place: film.place || '',
    video: `${BASE}${id}.mp4`,
    poster: `${BASE}${id}.jpg`,
    beats,
    duration: beats.reduce((t, b) => t + b.dur, 0)
  };
}

/** Every id that has a film. */
export function cutsceneIds() {
  return Object.keys(spec.films).filter(id => cutsceneFor(id));
}
