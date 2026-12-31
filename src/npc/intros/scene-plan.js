/**
 * scene-plan.js — a quest's opening scene as a list of shots. Pure data, no THREE and no DOM: the 3D director
 * (`three/mystery/director.js`), the pixel one (`pixel/intro-scene.js`) and the checks all play this one list, so the
 * two games show the same scene.
 *
 * A scene is written in `intros/<world>.js` as
 *   who     the crew member it happens to: the one who tells it and writes the email afterwards
 *   when    'Last night', 'This morning'... for a flashback; left out when it happens in front of the player
 *   event   { kind, ... } what happens (`EVENTS` below); it runs once from 0 (before) to 1 (done), and what it did stays
 *           in the world until the quest is solved
 *   deed    what a hooded figure is doing while it happens: 'stand' (at it), 'carry' (walking off with it), or none
 *   tell    two or three lines in the speaker's own words: what happened, and what it costs them
 *   at      [x, z] and `level` (absolute height) when the event has to be somewhere exact, such as on the water
 *
 * The shots, always cut together and never travelled between:
 *   event   the whole of it, wide. A flashback has a caption and is dark; live, the speaker is there watching.
 *   after   what it left. In a flashback this is the cut back to now, and the speaker walks the last steps into it.
 *   tell    the speaker, with the damage behind them.
 *   ask     the damage, close, while Vess puts the quest's question (the wording in `quest-story.js`).
 */

/** Seconds each kind of event takes to happen, and how it is shown on the pixel map (`pixel/intro-events.js`). */
export const EVENTS = Object.freeze({
  freeze: 4.2, spill: 3.4, burst: 2.8, rockfall: 3.2, flare: 3.4, blackout: 3.4, vat: 3.4, corrode: 3.6, raid: 4.0, stack: 3.2,
  frost: 3.6, lift: 3.0, gauge: 3.0, short: 2.8, scrape: 3.4, dust: 3.2, crust: 3.6, glow: 3.4, bin: 3.2, scale: 3.0,
  smash: 2.6, screen: 3.8, knock: 3.2, stove: 3.4, saw: 3.0, dry: 3.6, torch: 3.4, pages: 3.0, pond: 3.6,
  pump: 3.2, wilt: 3.6, cable: 2.8, cells: 3.2, camp: 3.6
});

/** Still time before something happens in front of the player, so there is a "before" to compare with. */
export const BEFORE = 0.5;
/** How long the result is held once it has happened, before the cut. */
export const HOLD = 0.7;
/** The cut back to what is left. */
export const AFTER = 1.5;

/** The scene's shots. `ask` is the quest's question (`quest-story.js` `mystery`), which Vess puts: the speaker's lines are their own. */
export function shotsOf(scene, ask = '') {
  const secs = EVENTS[scene.event.kind];
  const speaker = { who: `npc:${scene.who}` };
  const past = Boolean(scene.when);
  const shots = [{
    id: 'event', cam: 'wide', secs: BEFORE + secs + HOLD, run: secs, past, caption: scene.when || '',
    cast: [
      ...(past ? [] : [{ ...speaker, at: 'mark', act: 'look' }]),
      ...(scene.deed ? [{ who: 'cloak', at: 'deed', to: scene.deed === 'carry' ? 'away' : null }] : [])
    ]
  }];
  if (past) shots.push({ id: 'after', cam: 'after', secs: AFTER, caption: 'Now', cast: [{ ...speaker, at: 'enter', to: 'mark' }] });
  shots.push({ id: 'tell', cam: 'face', lines: scene.tell, cast: [{ ...speaker, at: 'mark', act: 'talk' }] });
  shots.push({ id: 'ask', cam: 'close', by: 'vess', lines: ask ? [ask] : [], cast: [{ ...speaker, at: 'mark', act: 'idle' }] });
  return shots;
}

/** Seconds of a scene in which there is nothing to read. */
export const quietSeconds = scene => shotsOf(scene).reduce((s, x) => s + (x.lines ? 0 : x.secs), 0);

/** How far the event has got, `t` seconds into the event shot (0 to 1). */
export const progressAt = (shot, t) => Math.max(0, Math.min(1, (t - BEFORE) / shot.run));

/** Whether a flashback's caption says it was dark, so both games show it as night. */
export const wasDark = when => /night|dark|dawn|dusk|blackout|raid|storm|evening/i.test(when || '');
/** Who Vess is on the line card. */
export const VESS = Object.freeze({ name: 'Vess', role: 'On the wrist link' });
