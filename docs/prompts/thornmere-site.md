# Prompt: build one of Thornmere's seven sites

Send to a fresh agent as: **"Follow `docs/prompts/thornmere-site.md` for site `{site}`."**
(`{site}` is one of `s1-basics`, `s2-nucleophiles`, `s3-groups`, `s4-stereo`, `s5-rings`, `s6-spectra`, `s7-biochem`. One site per session, in
that order. `s1-basics` is the example the others copy, so the owner plays it before `s2-nucleophiles` starts.)

---

You are building site **`{site}`** of Thornmere, the organic chemistry world of Avalon, a chemistry game for ages 12 to 17. The engine, the
site's place in the world, its routes, its saving and its checks are built. You write the stages: 50 to 80 of them, most of them practice,
played on molecules by hand. Do the whole site in one run. Ask anything you need to know before you start; after that, stop only if the plan and `PRODUCT.md`
contradict each other or a section cannot be taught with what the chamber can show.

## Why (the owner's words)

> "I am planning on completely changing up Thornmere, since organic chemistry is such a big subject. […] The benches will not be typical
> learn benches, but rather Erebus style benches."

On practice, which matters most: "Emphasize the importance of having lots of practice stages so the user can actually remember the content;
not every stage has to introduce new content (but no stage can be a duplicate; use different molecules but still same principle)."

On names: "The app must never overuse organic names, because that can quickly overwhelm the user. Names should be introduced slowly and used
sparingly; diagrams are better." And after seeing a plan that cut too many: "It is still important to teach names for big things like enolates
but don't go too much."

On depth, the owner chose beginner to Olympiad.

## Done means

The owner plays `{site}` from its first station to its small boss, as a student who has done only the sites before it, and finds:

- every stage can be worked out from what is on the screen and what earlier stages taught. Nothing is needed that was never explained;
- a term is explained once, where it is first used, in plain words and with its real name;
- no answer is given away by a title, a prompt, a hint, a color or the opening view;
- a wrong answer gets the reason that answer is wrong, not a general remark;
- most stages are practice. An idea is taught once, worked again at least twice on other molecules, and comes back in a later section, so by the
  boss the student uses it without help;
- no stage is a copy of another. Each new molecule changes something that matters, and each section ends on a case that is hard for a good student;
- the student leaves knowing the big names on your site's list (`BIG_NAMES` in `src/learn/glossary/thornmere.js`) and has used each one often;
- single molecules are drawn. The student never has to read a molecule's name to know which one is meant;
- no chemistry is false, including in a wrong answer's reason and in a reward;
- it plays the same at 3D On, at 3D Off and on a phone.

## Read first, in this order

1. `CLAUDE.md`, whole.
2. `docs/plans/thornmere-mega-world.md`: sections 1 and 3, and your site's part of section 4. That part is your list of stages.
3. `PRODUCT.md`: the teaching principles, and the pitfalls under "Thornmere". Do not read it whole.
4. `src/learn/sites/_template/` and the header comments of `chamber.js`, `site.js`, `grade.js`, `scene.js` and `chem.js` in
   `src/learn/chamber/`. They are the reference for the stage format.
5. From `s2-nucleophiles` on: `src/learn/sites/s1-basics/`, for its standard and tone, and the `terms.js` of every earlier site, so you know
   which words the student has.

Do not read `archive/`, old feedback files or other worlds' benches.

## What you make

| File | What goes in it |
| --- | --- |
| `src/learn/sites/{site}/index.js` | `SITE`, `meta` and `mount`, as in the template (no `CHART`; a real site's is in the world file) |
| `src/learn/sites/{site}/sections/<section>.js` | One file per section, ids and stage counts as in `src/learn/worlds/unit13-organic.js` |
| `src/learn/sites/{site}/terms.js` | The words this site explains, joined into `TERMS` in `src/learn/glossary/thornmere.js` |
| `src/learn/bank/unit13.json` | 12 practice problems under your site's id, two for each section before the boss (shape: any entry of `unit12.json`) |
| `src/learn/worlds/unit13-organic.js` | Your site's `status: 'live'` and `module`, last of all, when its checks pass |

If the plan's stage counts turn out wrong for the chemistry, change them in the plan and the world file together. Stay between 50 and 62, and never make room for a
new idea by cutting practice.

## How to write a stage

- **Decide the answer's form by what is learned.** Arrows for a reaction or a resonance structure, pick for a place, rank for a trend. Use a
  choice or a number only for what cannot be marked on a molecule; at most a third of the site.
- **Teach or practice, never both.** Every stage names its `idea`, one of `SITE.ideas`. The first stage of an idea explains it on lead cards.
  Later ones never explain it again, so the student recalls it; the hints are there if they cannot. A later stage has a card only for a fact its
  new molecule needs. Write the easiest case first and change one thing at a time: chain
  length, a ring, a second group that distracts, a case where the usual answer fails. Then mix ideas, so the student also has to see which applies.
- **Teach the big names.** Show the thing, give its name on a lead card, and use the name from then on. Do not talk round it: once taught, it is
  "the enolate", not "the ion with the charge beside the carbonyl".
- **Draw single molecules, do not name them.** Write "this molecule", "the carbon beside oxygen", "the ring". For a molecule
  or a group that needs describing, draw it in the sentence: `$\\smiles{CC(=O)C}$`, or `$\\smiles{*C(=O)O*}$` for a piece, with `*` where it joins the
  rest. Give a big name with its piece the first time: "An **ester** holds $\\smiles{*C(=O)O*}$." Skip it where the glass already shows the thing.
  When molecules are the answers, give drawings:
  `options: [{ id, mols: { a: 'CCO' } }]`. A section teaches at most one molecule name (listed in `SITE.names`, on a lead card with its drawing) and
  three new terms, big names included, and only what at least three stages will use. Never ask for a molecule's name. Small ions and reagents (hydroxide, bromide) may be
  named once they have been shown. The names in the plan are for you.
- **Predict, then see.** Where a reaction is new, ask what will happen first with `predict: true`. A prediction is never marked wrong.
- **Prompt:** one sentence, 25 words at most. It says what to find, not which buttons to press and not which rule to use.
- **Lead cards** teach what is needed first, one idea a card, each over a molecule that shows it. Use a neighboring molecule, never the
  stage's own answer.
- **Hints:** three, one sentence each: where to look, what to compare, how to reason. The third still leaves the last step to the student.
- **Misses:** list the wrong answers a student would really give and write each one's reason from what the screen shows. Put at least two of
  them in `slips`, so the check proves each gets its own reason.
- **Reward:** 40 words at most. It names what just happened and why. It never brings in a new idea.
- **Numbers** (a $\mathrm{p}K_\mathrm{a}$, a shift, a wavenumber) carry their source in a comment. If you are not sure of one, look it up.
- **Formulas** of small ions and reagents are LaTeX: `$\\ce{NaOH}$`. Structures are drawings: `$\\smiles{CBr}$`.

## Known pitfalls

- **Practice in name only.** Swapping chlorine for bromine, or adding a carbon far from the reaction, leaves the student nothing to decide.
- **A wall of names.** "Treat 2-bromo-2-methylbutane with sodium ethoxide" is unreadable to a beginner. Show both and ask about what happens.
- **Atoms are not people.** They do not want, like, prefer or try. `BANNED` in `glossary/thornmere.js` lists stand-in words; add to it.
- **The last stage's answer still on the screen.** Two stages in a row on one molecule often give the second away. Change the molecule.
- **A stage that color answers.** If the reddest spot is always right, the student stops thinking. Mix in cases where crowding, resonance or
  the leaving group decides.
- **A mechanism with a step skipped.** Draw proton transfers as their own step. Show the arrow that breaks a bond as well as the one that makes it.
- **An unrealistic molecule.** Use compounds that exist and conditions that work. `[OH-]` beside a strong acid is not a real flask.
- **One electron at a time.** A radical step is drawn with half arrows (site 4, `sections/radicals.js`, shows how). Do not fake one with a pair.
- **Several right answers.** The chamber treats matching hydrogens as equal. For any other second right answer, list it in `also`.
- **Hidden places.** A place the answer needs must be reachable on a phone. `verify:chamber` fails it if it is not; add `turn` or change `place`.

## Method

1. Write `docs/plans/thornmere-{site}.md`: one line a stage with its idea, whether it teaches or practices, the question, the
   molecule and what is different about it, the answer's form and any word it explains. Read it through as a student and fix the order before writing code. Keep it current; a session that is cut off resumes there.
2. Build the first section completely and run `node tools/verify-chamber.mjs {site}`. Fix the class of any fault, not the one stage.
3. Build the rest section by section, checking each.
4. Read the whole site in order, every string, once as a student who knows nothing and once as a chemist looking for something false.
5. Put the site live, then run the checks below.
6. Add what you learned to the pitfall table under "Thornmere" in `PRODUCT.md`, and update the plan's progress table.

If the chamber cannot show something your site needs, extend `src/learn/chamber/` in a way every site can use, and keep the template and the
demo passing. `s4-stereo` adds an `energy` panel (the plan says what it shows) and `s6-spectra` a `spectrum` panel, through
`addKind` and `addPanel`. Put `energy` in `src/learn/chamber/`, because site 5 uses it too.

## Rules

- Stay inside the files above, plus the chamber if you must extend it. Other sessions may be working in this checkout. Commit only if asked.
- Pay no XP. Nothing in `src/learn/` calls `addXp`, `gradeStage` or `completeQuest`.
- Do not test in the browser; the owner does that. Never delete code: move it to `archive/<date>/` with a line in its `README.md`.
- `npm run build` empties `dist/`, which holds only build output. Reference art lives in `assets-src/art/`.

## Checks when the site is live

```bash
node tools/gen-thornmere-layout.mjs
```
```bash
node tools/gen-pixel-maps.mjs thornmere
```
```bash
npm run verify
```

`verify:chamber` plays every stage with real touches, refuses copies, thin practice and untaught names (`tools/lib/site-rules.mjs`), and `verify:sites` opens and saves a site. `verify:docs` needs the new counts in
`PRODUCT.md`. Some checks of other worlds may already fail; run them before you start and say which.

## Hand back

- What was built: stages per section, and where you left the plan and why.
- What the scripts checked, and that no person has played it.
- What the owner should look at: the five stages you are least sure are clear, by name and address (`#/learn/unit13/{site}@2`).
- Nothing left to do. If something is weak, fix it before you hand back.
