# Site 5, Rings: stage plan and build record

Brief: `docs/prompts/thornmere-site.md`. Ideas and counts: `docs/plans/thornmere-mega-world.md` section 4. A session that is cut off resumes here.

**What the owner decided for this site (2026-12-23)**

| Question | Decision |
| --- | --- |
| Sites 2 to 4 | Built, or being built, in other checkouts. Site 5 is built on its own, with the shared parts it needs, and joined to them later (see the next section). |
| Look | Photorealistic. That covers the molecules at 3D On and their painted twins at 3D Off. Drawings and graphs stay flat, as in every site. |

## To reconcile with sites 2–4

This branch was cut before sites 2 to 4 were committed. When they arrive, go through these:

1. **Energy panel.** Site 4's plan has it built in `src/learn/chamber/`. This site needed it too and made `chamber/energy.js` (kind `energy`, and `energy:` on any stage or
   lead card). Keep one. If site 4's stays, the stages to convert are `diels-alder` 8, 9 and 10 and `boss` 5.
2. **Shared chamber files changed here:** `shape.js` (`embed` retries until a held chair matches, `turnAt`), `scene.js` (`with`/`under`/`clear`, columns in `stack`), `site.js`
   and `chamber.js` (`become` steps, `mark` on a card, `energy`), `view3d.js` and `view2d.js` (photorealistic materials, light, room), `chamber.css`, `tools/verify-chamber.mjs`. New: `ring.js`, `energy.js`, `energy-panel.js`.
3. **One line or one entry each, so expect a conflict in every one:** `glossary/thornmere.js` (`S5_TERMS`), `worlds/unit13-organic.js` (site 5 `live`), `bank/unit13.json`, `PRODUCT.md` counts,
   the progress table of the mega-world plan.
4. **Generated files:** take either side, then run `node tools/gen-thornmere-layout.mjs` and `node tools/gen-pixel-maps.mjs thornmere`.
5. **Words used here as already taught.** Site 5 does not explain them, so check each is a term of an earlier site: nucleophile, electrophile, leaving group, carbocation (site 2); alkene,
   ketone, aldehyde, ester, amide, acid chloride, enolate, aldol reaction, oxidation, reduction, hydride (site 3); stereocenter, E and Z, kinetic product, thermodynamic product, epoxide (site 4).
6. **Twice-taught words.** The check allows one entry a word. If an earlier site already has `axial`, `diene` or another of the 13 below, drop it from `s5-rings/terms.js`.
7. **Order.** A quest opens when the built one before it is done. While sites 2 to 4 are drafts here, site 5 opens straight after site 1; that ends when they are live.
8. **The Root Rings region** is a separate brief (`docs/prompts/thornmere-map-atv.md`) and is not built. The site's stations are reached from the world's quest list.

## Progress

- [x] Baseline `npm run verify`: all pass but `verify:thornmere` cost and `verify:docs` (it names previews that are not in git, so they are missing from a fresh clone)
- [x] Chamber: held chairs, two ends met at once, energy panel, chair flip
- [ ] Chamber: photorealistic view
- [ ] Sections
- [ ] Terms, practice problems
- [ ] Whole site read twice
- [ ] Live, layout, pixel map, docs, full verify

## What the chamber needs that it does not have

| Addition | Why |
| --- | --- |
| `chairOf`, `placesOf` (`ring.js`) | A ring of six must come out as a chair, in the form the stage asks for, and which places are axial is measured, not typed in. |
| `place: { with, under / clear }` | A diene and a dienophile meet at two ends at once, with a group folded in or pointing out. |
| `{ become: mols }` as a step of `play` | A chair flips: the same bonds, another shape. |
| `mark: [ids]` on a lead card | "Axial" is a set of places. The card has to show which. |
| `energy: {...}`, kind `energy` | Which product is there depends on temperature and time. The student sets the temperature and sees the mixture. |
| `stack: 2` | Five rings one under another are too small on a phone. Two columns. |
