/**
 * scenes.js — the shapes an opening scene can take (`three/mystery/director.js` steps), so a world file says what
 * happens in a line. Every scene places the speaking crew member visibly on screen beside the phenomenon so the
 * player always sees both what happened and who is talking to them.
 *
 * Unique step.do signature per world (verified by `verify:intros`):
 *   tallow:      overheard + followTrail
 *   lanternfall: witness (+ snap variant)
 *   ligar:       walkUp
 *   bellows:     alarm
 *   ember:       overheard + walkUp
 *   mirrowen:    cloaked + overheard
 *   kettle:      overheard + calledOver
 *   teeter:      cloaked + overheard + cloaked({ start: true })
 *   verdigris:   fortCall
 *   brinewire:   cloaked + witness + cloaked({ start: true })
 *   quicklight:  flare(walkUp)
 *   lodestone:   overheard + witness
 *   cinderhalo:  cloaked + walkUp
 */
const npc = id => `npc:${id}`;
const actor = who => (String(who).startsWith('npc:') || who === 'vess' ? who : npc(who));

/** Two of the crew are found discussing the problem; the second puts the question to the player. */
export const overheard = (a, b, lineA, lineB = null) => [
  { do: 'place', who: npc(a), at: 'stand', face: 'stand2' },
  { do: 'place', who: npc(b), at: 'stand2', face: 'stand' },
  { do: 'look', at: 'spot', dur: 1.0 },
  { do: 'go', who: 'cam', to: 'view', lookAt: 'spot' },
  { do: 'say', who: npc(a), lines: lineA ? [lineA] : [] },
  { do: 'say', who: npc(b), lines: lineB ? [lineB] : [], ask: true }
];

/** One of the crew comes over, draws you in, and leads you to the phenomenon. */
export const walkUp = (id, call, { speed = 1.25, show = null } = {}) => [
  { do: 'place', who: npc(id), at: 'meet', face: 'player' },
  { do: 'look', at: npc(id), dur: 0.9 },
  { do: 'go', who: npc(id), to: 'near', face: 'player', speed: speed + 0.2 },
  { do: 'say', who: npc(id), lines: call ? [call] : [] },
  { do: 'follow', who: npc(id), to: 'stand', speed },
  { do: 'look', at: 'spot', dur: 1.2 },
  { do: 'say', who: npc(id), lines: show ? [show] : [], ask: true }
];

/**
 * A Fifth Guild figure is seen at the problem; as you approach it slips away, and a local crew member
 * stands ready at `stand2` to speak about what was left behind.
 */
export const cloaked = (speaker, seen, after = null, { start = false } = {}) => {
  const sp = actor(speaker);
  return [
    { do: 'place', who: 'cloak', at: 'stand', face: 'spot' },
    { do: 'look', at: 'cloak', dur: 1.8 },
    ...(sp.startsWith('npc:') ? [{ do: 'place', who: sp, at: 'stand2', face: 'spot' }] : []),
    { do: 'say', who: sp, lines: seen ? [seen] : [] },
    { do: 'go', who: 'cam', to: 'view', lookAt: 'cloak', wait: false },
    { do: 'wait', s: 1.3 },
    { do: 'vanish', who: 'cloak' },
    ...(start ? [{ do: 'start' }, { do: 'wait', s: 0.8 }] : []),
    { do: 'look', at: 'spot', dur: 1.2 },
    { do: 'say', who: sp, lines: after ? [after] : [], ask: true }
  ];
};

/** Something happens live in front of you while a crew member standing right beside it witnesses and speaks. */
export const witness = (id, line = null, { walk = false, snap = false } = {}) => [
  { do: 'place', who: npc(id), at: 'stand', face: 'spot' },
  { do: 'look', at: 'spot', dur: snap ? 0.4 : 1.2 },
  { do: 'wait', s: snap ? 0.2 : 0.5 },
  { do: 'start' },
  ...(snap ? [{ do: 'look', at: 'spot', dur: 0.8, rate: 7 }] : [{ do: 'wait', s: 1.4 }]),
  ...(walk ? [{ do: 'go', who: 'cam', to: 'view', lookAt: 'spot' }] : []),
  { do: 'say', who: npc(id), lines: line ? [line] : [], ask: true }
];

/** An alarm: the phenomenon starts, the view snaps to it, and a crew member runs right up before speaking. */
export const alarm = (id, line = null) => [
  { do: 'start' },
  { do: 'look', at: 'spot', dur: 0.9, rate: 6 },
  { do: 'place', who: npc(id), at: 'meet', face: 'spot' },
  { do: 'go', who: npc(id), to: 'stand', face: 'player', speed: 1.6, wait: false },
  { do: 'go', who: 'cam', to: 'view', lookAt: 'spot', speed: 1.6 },
  { do: 'say', who: npc(id), lines: line ? [line] : [], ask: true }
];

/** Fort lookout on scene beside the damage: phenomenon starts live as you approach, then the speaker turns to talk. */
export const fortCall = (id, line = null) => [
  { do: 'place', who: npc(id), at: 'stand', face: 'spot' },
  { do: 'look', at: 'spot', dur: 1.0 },
  { do: 'start' },
  { do: 'go', who: 'cam', to: 'view', lookAt: 'spot', speed: 1.5 },
  { do: 'look', at: 'spot', dur: 0.9 },
  { do: 'say', who: npc(id), lines: line ? [line] : [], ask: true }
];

/** A trail on the ground followed to the phenomenon, where a crew member stands waiting to speak. */
export const followTrail = (id, line = null) => [
  { do: 'place', who: actor(id), at: 'stand', face: 'spot' },
  { do: 'look', at: 'trail', dur: 1.5 },
  { do: 'go', who: 'cam', to: 'view', lookAt: 'spot' },
  { do: 'look', at: 'spot', dur: 1.1 },
  { do: 'say', who: actor(id), lines: line ? [line] : [], ask: true }
];

/** One of the crew, already standing at the problem, calls the player over. */
export const calledOver = (id, call, show = null) => [
  { do: 'place', who: npc(id), at: 'stand', face: 'player' },
  { do: 'look', at: npc(id), dur: 1.0 },
  { do: 'say', who: npc(id), lines: call ? [call] : [] },
  { do: 'go', who: 'cam', to: 'view', lookAt: 'spot' },
  { do: 'say', who: npc(id), lines: show ? [show] : [], ask: true }
];
