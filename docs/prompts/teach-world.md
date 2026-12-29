# Prompt: make one world teach clearly

Send to a fresh agent as: **"Follow `docs/prompts/teach-world.md` for world `{world}`."**
(`{world}` is a unit key, `unit01` … `unit14`. The list is in `src/learn/curriculum.js`. For `unit13`, read "If the world is Thornmere" first.)

---

You are fixing how world **`{world}`** of this repo teaches (Avalon, a chemistry game for ages 12–17). Do the whole world, boss,
practice questions and story text included, in one run. You may rewrite any text, and add, split, reorder or replace stages.

Stop to ask only if a fix needs a new bench (a new place in the 3D world), or if the chart's topics themselves would have to change.

## Why (the owner's words)

> "The game's teaching often feels confusing at times, because it assumes the user knows information they don't, or it explains things
> using nonstandard English grammar and word choice. […] I understand chemistry well and even I am confused sometimes."

> "Another problem is the user doesn't see the connections between the different ideas - they just get a bunch of facts/formulas thrown
> at them."

> "This tour is confusing - provide an example. Also, the player should discover why this is true (molecules have to collide to react ->
> double the concentration, double the rate)." (`docs/feedback-12-29.md`)

Earlier passes edited these stages one at a time, passed every check, and did not cure this. The faults are mostly **between** stages:
what comes before what, and whether one thing leads to the next. So fix the order and the links first, and the wording second.

## Done means

A student who knows only what the game has shown them so far plays `{world}` from its first stage, and at every stage:

1. knows every word, symbol, unit and skill it uses, because the game taught it earlier or teaches it on this stage before asking;
2. can say why this stage follows from the one before;
3. can work out the answer by thinking, not by guessing, elimination or copying a formula;
4. can say afterwards **why** the answer is true, and where the formula came from;
5. meets each idea again on different cases until it is familiar;
6. never reads a sentence twice to understand it.

The owner, who knows chemistry well, finds nothing confusing, nothing false and no answer given away.

## Read first (in this order)

1. `CLAUDE.md`: doctrine and hard rules. No browser testing, except screenshots with `tools/bench-shots.mjs`.
2. `PRODUCT.md`: "Principles", "Hint ladder" and "The standard of a stage that teaches". Then its pitfall list, your world's part only.
3. The newest `docs/feedback-*.md`, your world's items first. Every item about `{world}` is on your list. Read the other worlds' items
   for the kind of thing the owner objects to, and look for the same fault in yours.
4. `src/learn/quests/_template.js`, then `docs/teaching-pass/PATTERNS.md` for ways to redesign a weak stage.
5. Your world's chart (`src/learn/worlds/{world}-*.js`) and glossary (`src/learn/glossary/`).

Do not read whole: `docs/archive/`, `docs/teaching-pass/worlds/`, `docs/teaching-pass/PROGRESS.md`.

## Rules this brief changes

Where these differ from `PRODUCT.md` or `CLAUDE.md`, this brief wins for your world. All other rules stand.

- **Teach over several cards.** "A briefing is at most two sentences" now means two sentences **per card**. Use `briefing.parts`: one
  idea a card, in order, each with its own picture (`see`) where a picture helps. The player sees `parts` in place of `body`; keep a
  `body` of one or two sentences that says the same, because several checks read only `body`.
- **Use as many stages as the ideas need.** "Eight is the norm" and "a stage that merely repeats another is cut" no longer limit you.
  Practice on a different case is not repetition. The same case with new numbers is.
- **Teach before asking.** A term, rule or formula never appears for the first time in a hint, an error message or a reward card if the
  student needed it to answer. A reward card may name something the student has just seen happen.

## What is wrong: twelve faults to hunt

Each was found in several worlds. The examples show the kind; search `{world}` for all of them.

1. **The student needs something never taught.** Verdigris says "As in Teeter, when $Q$ is below $K$ the reaction runs forward", but every world is open from the
   start, so the student may never have been there. "Builds on: …" links do not teach anything.
2. **Facts with no thread.** Quicklight's "Integrated Rate Laws" bench gives equal halvings, then `ln`, then a table of which plot is straight for
   which order, then $k = \frac{0.693}{t_{1/2}}$, and never says that all of them follow from one thing: how the rate depends on how
   much reactant is left. Only the last stage's third hint and reward come near it.
3. **A rule or formula with no reason.** "Each substance is raised to the power of its coefficient." Why?
4. **Too much on one card.** Tallow introduces the mole, $6.02 \times 10^{23}$, an atom counter, blocks worth a quarter mole and block
   height as atomic mass, in two sentences.
5. **An idea used once, then dropped.** In the 13 bench worlds, 228 of 369 glossary terms never appear outside the bench that introduces them.
6. **A prediction with nothing to reason from.** The student can only guess.
7. **A number to type with no example first.** 77 of the 114 typed stages outside bosses have none.
8. **One word, several meanings.** Quicklight uses "rate" for product appearing per second, for change in concentration over time, and for
   how often the reaction happens per second, without saying how the three are related.
9. **Question, action and answer do not match.** Tallow asks "Does a molecule of methane have the mass you predicted?" but grades a
   molecule the student builds.
10. **The card gives the answer, or only asks for reading.** Tallow says that protons carry a + charge, that neutrons carry
    none, and that only charged particles bend between the plates. Then it asks which particles are protons and which are neutrons.
11. **Hints and error messages that do not help.** They name a button, hand over the arithmetic, or say "check again". Each should
    address the misunderstanding that leads to that wrong answer.
12. **Wrong or misleading chemistry in the simplified wording.** For example: "nature tries to bounce back and undo the change", or
    dissolved particles that "crowd the water's surface". Check every "because" against a textbook-level source.

## Method

Keep `docs/plans/teach-{world}.md` current from the start: your notes from each part below, decisions, and what is done. A session that is cut off
resumes from it.

### 1. Read the world as the student meets it

```bash
node tools/bench-extract.mjs <dir> --world {world} --text-only
```

This writes one `.md` and one `.json` per bench: all cards, Tour steps, questions, choices, hints, error messages and rewards. Add
Vess's debriefs and mystery lines (your world's entries in `src/story/quest-story.js`; no tool prints the debriefs), the
words painted on the tables
(`node tools/bench-layout-report.mjs {world} --text`) and the practice bank (`src/learn/bank/{world}.json`). Read all of it, in play
order, before changing anything. Do not read from `tools/teaching-report.mjs`: it leaves out `briefing.parts`.

Then read it again **one stage at a time**, seeing only what the student sees before answering:

```bash
node -e 'const [f,n]=process.argv.slice(1),s=JSON.parse(require("fs").readFileSync(f)).stages[n-1];console.log(s.title);for(const t of s.tour)console.log("-",t.isBriefing?"":t.title+":",t.text);console.log("QUESTION:",s.prompt,s.choice||"")' <dir>/{world}-<bench>.json <stage>
```

For each stage write down your answer and the reasoning a beginner would need, before you look at the reward. If any step of the
reasoning relies on something the game has not said, that is a fault. You know chemistry, so you will fill gaps without noticing: check
each word against the list you make in part 2, not against your own sense of what is obvious.

### 2. List what the student knows at each stage

Make a table in play order: stage, what it uses (words, symbols, units, maths, how to read each graph or instrument, ideas), what it
teaches, and where each used item was taught. Assume a student who knows no chemistry and has done only the earlier benches of `{world}`.
Everyday words and school arithmetic are known. Logarithms, powers of ten, ratios, slopes and rearranging an equation are not.

Every item used but not yet taught gets fixed in one of three ways:
- **teach it here**, on a card or a stage of its own, before it is needed;
- **move** the stage that teaches it to before this one;
- **recap it in place**, if another world teaches it: one or two cards with an example. Never "as you saw in …" by itself. For a
  longer idea add a primer (`src/learn/engine/primers.js`, and `NEEDS` in your glossary) as well as the card.

### 3. Draw the chain of ideas

Write the world as a chain in which each link says **because** or **so**, never "also" or "next". This is the part that cures "a bunch of
facts". An example, for how a first-order reaction fades:

> Particles must collide to react → so in this reaction, twice the A gives twice the rate → so as A runs out, the reaction slows
> → when half of A is left the rate is half, and there is half as much to use up → so the second halving takes as long as the first:
> a constant half-life → so $\ln[\ce{A}]$ falls by the same amount in equal times → so its graph is a straight line, and the steepness
> of that line is $k$ → so $\ln[\ce{A}] = \ln[\ce{A}]_0 - kt$ → put in "half is left" and out comes $t_{1/2} = \frac{0.693}{k}$.

The same thread then explains the other orders without new facts to memorize. If the rate never changes (zero order), the second halving
takes half as long, because there is half as much to use up. If halving A quarters the rate (second order), it takes twice as long.

Then make the links visible to the player:
- **Between stages:** the first card says what the last stage showed and what question that leaves open. "Twice the A gave twice the
  rate. So what happens to the rate as A gets used up?"
- **Between benches:** the first stage of a bench starts from the last bench's result. The story debrief says how the bench's ideas follow
  from one another, and which question is still open.
- **Between pictures, words and symbols:** show the same event as particles, as a graph and as an equation, and say which part of one
  matches which part of another ("the curve gets flatter here because fewer A are left to collide").
- **Between formulas:** a new formula is built from ones the student already has. Say what each symbol stands for in this experiment and
  what the formula says in words.
- **Across the world:** an idea from an early bench is needed again in a later one, and at least one stage in each later bench uses
  two earlier ideas together. The boss combines them.

If a fact does not fit anywhere in the chain, find what it follows from, or ask whether the world needs it. Do not drop a topic the
chart lists. If a rule truly has no reason a beginner can follow, say so plainly ("this comes from measurement") instead of
presenting it as obvious.

### 4. Rebuild the stages along the chain

For each idea, in this order:

1. **See it.** The student does something and watches the cause act (particles, charges, energy).
2. **Name it.** The real term, in one plain clause, next to the thing it names.
3. **Explain it.** Why it happens, in terms of what they just watched.
4. **Put it in symbols**, if it has a formula. Derive it one step at a time (`briefing.worked`, `reward.math`), on a neighbouring case
   and never with this stage's own numbers. Do not print the formula on the bench as something to copy. For a
   larger law, let the student find each piece on a stage of its own.
5. **Practice it** on at least two more cases that differ in kind: another substance, the question turned round, another
   representation, a case where the rule does not apply. State the limits ("only for first-order reactions").
6. **Bring it back** in a later bench.

One new idea per stage. A stage either teaches something new or practices something known, never both. Before a prediction, give the
student the piece of knowledge the prediction rests on. Before a typed number, show one worked case. Ask for exactly what is graded.

### 5. Rewrite the text

Every string the player reads: titles, cards, questions, choices, notes, labels, Tour steps, hints, error messages, rewards, maths
steps, captions, practice questions and explanations, glossary entries, the bench's mystery, lead line and debrief. Read each aloud.

- **Ordinary, correct English**, in complete sentences, as a good teacher would say it to a 13-year-old. One idea a sentence, usually
  under 20 words. Say who does what to what.
- **Use "because", "so", "but" and "when".** Two flat statements side by side leave the student to guess how they are related.
- **Check every colon.** An automatic edit replaced dashes with colons and broke sentences. A colon may introduce a list or an
  explanation. It may not stand in for a comma, and a sentence has at most one.
- **One meaning per word, one word per meaning**, across the whole world.
- **No image in place of the cause** ("nature bounces back", "the photon pays"), and no invented names for real things.
- **Do not trim until it is cryptic.** If a line is clear at 24 words and cryptic at 12, keep 24.

| Now | Problem | Better |
| --- | --- | --- |
| "Adding H₂ dropped Q below K, so the vessel made more NH₃: using up N₂: until Q returned to K." | Colons as commas | "Adding H₂ made Q smaller than K. The vessel then made more NH₃, which used up N₂, until Q was equal to K again." |
| "So the number of molecules, and thus the pressure, is about constant, that steady pressure is the vapor pressure." | Two sentences run together | "So the number of vapor molecules stays about the same, and so does the pressure. This steady pressure is called the vapor pressure." |
| "Always use kelvin, never Celsius, Celsius can be 0 or negative, which would give zero or negative values." | Run together; no reason | "Use kelvin, because volume is proportional to temperature only on a scale that starts at absolute zero. At 0 °C the gas still has a volume, but dividing by 0 would make no sense." |
| "Each green line is as thick as the charge pulling its electron in: the nucleus's charge less the electrons on the shells inside." | Three ideas packed into one clause | Card 1: "The nucleus attracts every electron. A thicker green line means a stronger attraction." Card 2: "Electrons in inner shells repel the outer ones, which cancels part of that attraction." |
| "Heat absorbed is $q = C \Delta T$, where heat capacity $C = m c$ uses specific heat capacity ($c$)." | A formula with no meaning | Let the student heat 1 g by 1 °C, then more grams, then more degrees. They build $q = mc\Delta T$ from "twice the water needs twice the heat". |

### 6. Check it as a beginner

Run part 1's stage-by-stage reading again on the new text. If you can start a subagent, use a fresh one for each bench as the reader:
give it only the student's view, one stage at a time, and tell it to use no outside chemistry. At each stage it reports its answer, why it
thinks so, any word it had to guess at, and how the stage follows from the last. Fix what it stumbles on and repeat until a whole bench
goes through clean. Without subagents, do it yourself against the table from part 2 and say so when you hand back.

## When you add, split, remove or reorder stages

Many files refer to a stage by number. Update all of these, then search the repo for the bench id to find any others:

- the quest module: `meta.stageCount`, `STAGES`, `SOLUTIONS`, `MISSES`, `VOCABULARY` (its reward card must still say the term), `BUILDS_ON`
- the chart: `stageCount` in `src/learn/worlds/{world}-*.js`
- the glossary: each term's `quest` and `stage`, and `NEEDS`
- `src/story/quest-story.js` (mystery, beats, filed line), `src/learn/engine/stage-story.js`, and the bench's scene in `src/ui/`
- the practice bank: ids are never reused or renumbered. New questions get new ids. Rewrite any that ask for something no longer taught.
- stage-keyed lists in `tools/`: `verify-visuals.mjs`, `layout-fill.json` (below) and your world's own scripts. If a check holds an old
  stage number or a limit this brief lifts (`verify-cinderhalo.mjs` allows only 6 to 8 stages), update it to the new design. Never weaken
  a check of the chemistry, the grading or the answers.

A saved game stores stage numbers, so someone halfway through a changed bench may resume a stage early or late. Finished benches stay finished.

## If the world is Thornmere (`unit13`)

Its stages are in `src/learn/sites/`, not `src/learn/quests/`, and cards are lead cards. `bench-extract` does not cover
them: read `src/learn/sites/<site>/sections/*.js` and `terms.js` directly, and follow the rules in `docs/prompts/thornmere-site.md`. It already
practices each idea several times, so look hardest at the chain between sections and sites, assumed knowledge and wording. Checks:
`npm run verify:chamber`, `verify:sites`, `verify:thornmere`.

## Constraints

- **The chemistry is right.** Recompute every number. Real data only; never invent a reading.
- **Never give the answer away**, in a card, label, colour, hint or error message. Explaining the idea on another case is not giving it away.
- **What is drawn is what is graded**, at 3D On and 3D Off. New stages use the world's existing kits. If an idea cannot be seen with
  them, extend a kit your world alone uses. Before editing a shared kit or engine file, check who else uses it and re-run their checks.
- **Only necessary words, but all the necessary ones.** Teaching goes on cards, not printed on the table. No feature advertising.
- Learn stages pay no XP. LaTeX for all maths and chemistry. Hints stay at three, one sentence each. Questions stay one sentence, at most
  25 words. Rewards stay within 40 words, and explanations that need more go in `reward.math`, `reward.anim` or the next stage's cards.
- The repo has uncommitted work that is not yours. Do not revert it, commit, or switch branches. Stay out of other worlds' files.
- Archive, never delete, any whole file you retire (`archive/<date>/`, with a README line).
- One heavy job at a time (render, verify or build), or the Mac freezes.
- If you change anything under `src/three/`, follow the pixel-map and briefing-film rules in `CLAUDE.md`.

## Checks

While working: `npm run verify:learn`, `verify:table`, `verify:choice`, `verify:words`, `verify:concepts`, `verify:mathx`, your world's own
`verify:<world>`, and `verify:teaching` if it covers your world. Screenshot every stage whose table you changed
(`node tools/bench-shots.mjs <dir> {world}/<bench>:<stages>`, header for phone and 3D Off options) and look at each one.

At the end: `node tools/bench-layout-report.mjs --write --lower {world}` if stage counts changed, then `npm run verify` and `npm run build`.

These checks measure form: lengths, banned words, whether answers are graded. A green run says nothing about whether a student understands. Part 6 does.

## Hand back

1. The chain of ideas for the world, before and after, in a few lines.
2. How many of each of the twelve faults you found and fixed, and each owner feedback item with what was done.
3. Stages added, split, moved or removed, per bench.
4. Where you departed from this brief, and why.
5. The three to five stages the owner should play first, and why those.
6. What you did not see or could not check. There should be no list of remaining faults: fix them before you hand back.
