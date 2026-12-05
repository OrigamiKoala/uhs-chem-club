# Side leads: patterns (copy these for every world)

The worked example is Tallow: `src/npc/leads/tallow.js` (both leads), `src/npc/checks/tallow-rations.js` (its field check).
Spec: `docs/plans/side-leads-plan.md`. Story: `docs/story/bible.md` §9 and `src/story/threads.js` (read-only for world builders).

## Files a world builder touches

`src/npc/leads/<world>.js` (your leads), `src/npc/checks/<world>-<name>.js` (your field check), `src/npc/crews/<world>.js`
(pointer lines; empty its `TASKS` and drop the giver's `task:` field once your story lead grows from it), and
`docs/plans/side-leads/<world>.md`. Anything else (threads, the step machine, a new prop look, a kit) goes under "For phase 3".

## The data shape

Lead ids are `<world>-story` and `<world>-check` (the ids `threads.js` names). Steps: `talk` (who, say), `find` (item: id, kind,
label, pos), `deliver` (to, say), `inspect` (prop, say), `choose` (options: prop, right | miss; say on the right one), `check` (prop,
check). Any step may add `requires`, `remind` (the giver, while it is open) and `wait` (the giver, while its `requires` are unmet).
`verb` overrides the [E] word (TAKE, LOOK AT, CHOOSE, WORK AT). 2 to 4 steps; step 1 is the giver's ask.

```js
'tallow-check': {
  id: 'tallow-check', worldId: 'unit01', kind: 'check', giver: 'tallow-foreman',
  requires: { benches: ['unit01/q6-weigh'] },
  props: { 'ration-crate': { look: 'ration-scale', label: 'Ration Crate', near: 'loadout', pos: [-22.75, 20.25], yaw: -1.62 } },
  steps: [
    { do: 'talk', who: 'tallow-foreman', say: ['The raiders broke open our ration crate as well as the salt drums.',
      'Nobody counted the packs before the raid. Can you work out how many they took?'] },
    { do: 'check', prop: 'ration-crate', check: 'tallow-rations', remind: ['The ration crate is on the stores scale by the loadout.'] },
    { do: 'talk', who: 'tallow-foreman', say: ['Thirty-six packs is food for a whole crew, not something you steal to sell.',
      'Whoever raided us was feeding people.'] }
  ],
  pieces: ['tallow-rations'],
  note: { title: 'Tallow · The Ration Crate', speaker: 'Dario Venn',
    text: 'The raiders took thirty-six ration packs as well as salt. That is food for a crew, not cargo to sell.' }
}
```

**The story lead grows from the old task.** Copy the task's `ask` into step 1 (talk, giver), its item into step 2 (find; keep the
item's `pos`, add `id`), its return into step 3 (deliver to the giver, with new lines that show what the object now reveals), then one
more step that files the piece. Set `fromTask: '<task id>'` and `taskNote: <the task's note>`; a saved task flag carries over, and
the old note keeps resolving. Then empty the crew file's `TASKS` and remove the giver's `task:` (`verify:npc` expects one or the other).

## Gating

- The lead's `requires` decides when it is offered; a step's `requires` holds that step (with a `wait` line from the giver, in world:
  "Come back when you know who signs their messages."). Bench keys are full: `'unit01/q6-weigh'`.
- Story words: bible §9 gating table ("Catalyst" needs `clue_quicklight_flare`; "nuclear"/"radiation" need `clue_thornmere_carapace`
  or `unit14/q1-still-warm`; "half-life" `unit14/q5-half-gone`; "reactor"/"uranium"/"fission" `unit14/q6-shortfall`).
- Your world's glossary terms only after the bench that defines them; `verify:leads` reads `src/learn/glossary/<world>.js`.
- A field check's lead requires its gating bench. Worlds open in any order: no line may lean on another world's piece.

## Placing props and items

1. Give each prop a `look` from `src/three/npc/lead-props.js` (`ledger`, `ration-scale`) or ask for a new one under "For phase 3"
   (describe it: a stamped steel tag on a hook board, a tarp with a stencil, a cistern with a valve). Never a coloured box.
2. Add `near: '<post id>'` (a crew post from your crew file; where the player would look for it) and any `pos`.
3. `node tools/npc/pick-lead-spots.mjs <world> --write` places it about 5 m of walking from that post on clear, flat, reachable ground,
   off bays, benches, the arena, the landing, posts and problem props, 12 m or more from the spawn, facing the post.
4. A found item keeps the old task's spot unless you add `near` to it.

## A field check from a kit

One stage built from the gating bench's own kit, in `src/npc/checks/<id>.js`. Copy `tallow-rations.js`: `meta.gate`, `BUILDS_ON`,
one `STAGES` entry (`noTour: true`, `widget: { type: 'table' }`, `table: <kit>Table(...)`), `SOLUTIONS`, `MISSES` and
`MORE_MISSES` (every slip a student makes), and `mount(container, ctx, { onFinish })`. Rules (`PRODUCT.md` 2, 3, 4, 7, 12, 17, 21):

- A new case: no sample, number or answer from any stage of the gating bench (`verify:leads` compares typed answers).
- The prompt is one question, at most 25 words, saying what to find. One decision. Nothing on the table the answer does not use.
- Evidence is measured, not printed: if a label gives the answer away, remove the label.
- Three one-sentence hints: where to look, what to compare, how to reason; never the answer.
- Every miss says what the table shows that disagrees. The reward (at most 40 words) confirms; no new idea.
- If no kit fits honestly, make the world story only and say why in your progress file. Do not build a new instrument.

## Copy

At most 25 words a line and two sentences a card; plain names; no quest, level, button, game, menu, user, XP, player; no atom that
wants or is happy; no euphemism ("push" for pressure, "weight" for mass); no route hint toward a bench answer; nobody dies or is shown
hurt. Every lead's last line says what the player now knows. Digits only in codes (DC-7, Manifest 30-A).

Good: "Scorched along one edge, and under the soot there is a stencil: DC-7." (shows the object, one new fact)
Good: "Whoever raided us was feeding people." (the lead's conclusion, in the giver's words)
Bad: "Great job! You completed the side quest and earned a clue." (non-diegetic, says nothing)
Bad: "Bismuth has 83 protons, so the Fifth made it in a reactor." (a bench answer and a word before it is earned)

Crew pointer lines go in the crew file's `default` or `afterBench` sets and must stay true after the lead is done ("Orrin was on
watch the night of the raid. He saw them closer than anyone did."), since a talk set cannot see lead state.

## Checks to run

`npm run verify:leads <world>` (data, spots, overlaps, copy, threads, step machine, field checks, no XP), `verify:npc <world>`,
`verify:story`, `verify:teaching`, `verify:table` (field checks get the bench table rules), `verify:intros`, and `verify:<world>`.
`npm run verify` and `npm run build` only with `dist/art` copied out first. Then read every line you wrote against the pitfalls in
`docs/side-leads-prompt.md`.
