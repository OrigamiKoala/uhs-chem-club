/**
 * Unit 8 · Bench 11 — Which Solid Forms First (q11-select), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, TEE-3).
 *
 * Solids that compete for one ion, and ligands that take the ion away. Eight stages:
 *   1  TYPED: the solubility of a salt with two and three ions
 *   2  two ions, one precipitant: which solid forms first?                 -> not simply the smaller Ksp
 *   3  TYPED: how much of the first ion is left when the second solid starts
 *   4  TYPED: K for one solid turning into another                         -> a ratio of two Ksp
 *   5  TYPED: how little free metal ion a ligand leaves (what a ligand and K_f are)
 *   6  three silver solids in ammonia: which one dissolves completely?     -> Ksp × Kf
 *   7  TYPED: how much ammonia clears a given amount of solid
 *   8  SEALED, TYPED: chloride first drives silver out of solution, then takes it back; where is least of it dissolved?
 *
 * Every number is `engine/eqdata-select.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { stmt } from '../../table/kits/heat.js';
import { pansTable } from '../../table/kits/pans.js';
import { slsaltFixture, sldripFixture, slswapFixture, slligandFixture, slleastFixture } from '../../table/kits/pans-select.js';
import { OXALATE, S_OXALATE, PAIR, AG_FOR_CL, AG_FOR_CRO4, CL_LEFT, SCALE, K_SWAP, KF_AMMINE, AG_FREE, HALIDES, NH3_FREE, NH3_NEEDED, CL_LEAST, KF_CHLORO } from '../../engine/eqdata-select.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bligands?\b/i, introducedAt: 5 }
];

export const BUILDS_ON = ['unit08/q7-dissolve', 'unit08/q4-properties'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => pansTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });

const first = choiceShape(stmt, [['cl', '$\\ce{AgCl}$, white'], ['cro4', '$\\ce{Ag2CrO4}$, red'], ['both', 'Both at once']]);
const clears = choiceShape(stmt, [['AgCl', '$\\ce{AgCl}$'], ['AgBr', '$\\ce{AgBr}$'], ['AgI', '$\\ce{AgI}$']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-salt',
    title: 'Two Ions and Three',
    briefing: {
      speaker: SPEAKER,
      body: 'When $s$ moles of a salt dissolve in each liter, its ions appear in the ratio of its formula. Each concentration goes into $K_{sp}$ with its own power.',
      worked: {
        find: 'the solubility of $\\ce{Ag2SO4}$, where $K_{sp} = 1.2 \\times 10^{-5}$',
        steps: [
          { tex: '[\\ce{Ag+}] = 2s \\qquad [\\ce{SO4^2-}] = s', say: 'Each formula unit gives two silver ions and one sulfate.' },
          { tex: 'K_{sp} = (\\hl{2s})^2(\\hl{s}) = 4s^3', say: 'The 2 is squared along with the $s$.' },
          { tex: 's = \\sqrt[3]{\\frac{\\hl{1.2 \\times 10^{-5}}}{\\hl{4}}} = \\hl{0.014\\text{ M}}', say: 'Divide first, then take the cube root.' }
        ]
      }
    },
    prompt: 'What is the molar solubility of lanthanum oxalate?',
    entry: { id: 's', label: 'Solubility (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(slsaltFixture('salt', TYPED_AT)),
    hints: [
      'Read from the equation how many of each ion one formula unit gives.',
      'Compare the power on each concentration with the number in front of its $s$.',
      'Multiply the numbers out first, and the powers of $s$ add up to one power to undo.'
    ],
    check: typedCheck('s', S_OXALATE, {
      ask: 'Type the solubility.', tol: 0.04,
      misses: [
        [OXALATE.ksp ** (1 / 5), 'The numbers in front of $s$ are missing. Each concentration, $2s$ and $3s$, is raised to its power as a whole.'],
        [(OXALATE.ksp / 6) ** (1 / 5), 'The 2 and the 3 are raised to a power along with the $s$.'],
        [Math.sqrt(OXALATE.ksp), 'That would be a salt with one ion of each kind. This one gives five ions.'],
        [2 * S_OXALATE, 'That is $[\\ce{La^3+}]$. Each formula unit gives two of those.'],
        [3 * S_OXALATE, 'That is $[\\ce{C2O4^2-}]$. Each formula unit gives three of those.']
      ],
      other: 'Write $K_{sp} = (2s)^2(3s)^3$, multiply out the numbers, and take the fifth root.'
    }),
    reward: {
      log: '$K_{sp} = (2s)^2(3s)^3 = 108\\,s^5$.',
      title: 'A Fifth Root',
      body: 'With five ions, $K_{sp}$ is $108\\,s^5$. A $K_{sp}$ as small as $10^{-27}$ still leaves micromoles in every liter, so compare solubilities, not $K_{sp}$ values, when the formulas differ.',
      math: {
        find: 'the solubility of $\\ce{La2(C2O4)3}$',
        steps: [
          { tex: '[\\ce{La^3+}] = \\hl{2s} \\qquad [\\ce{C2O4^2-}] = \\hl{3s}', say: 'Two lanthanum ions and three oxalate ions come from each formula unit.' },
          { tex: 'K_{sp} = (\\hl{2s})^2(\\hl{3s})^3 = 4s^2 \\times 27s^3 = 108\\,s^5', say: 'Raise each whole concentration to its power.' },
          { tex: 's = \\sqrt[5]{\\frac{\\hl{2.5 \\times 10^{-27}}}{\\hl{108}}} = \\hl{1.9 \\times 10^{-6}\\text{ M}}', say: 'Divide by 108, then take the fifth root.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-first',
    title: 'Two Ions, One Silver',
    choice: first.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Silver ions are about to go into this beaker a little at a time. Chloride and chromate each form a solid with silver.'
    },
    prompt: 'Which solid forms first as $[\\ce{Ag+}]$ climbs from zero?',
    widget,
    table: pansTable({ pieces: first.pieces, zones: first.zones, fixtures: [sldripFixture('drip', CHOICE_AT, 'which')] }, CHOICE_BOUNDS),
    hints: [
      'Find the silver concentration at which each solid is just saturated.',
      'Compare those two silver concentrations, not the two values of $K_{sp}$.',
      'A solid starts when its $Q$ reaches its $K_{sp}$, and silver is squared in only one of the two.'
    ],
    check: choiceCheck('cl', {
      cro4: 'Its $K_{sp}$ is smaller, but silver is squared in it. Solve each $K_{sp}$ for the $[\\ce{Ag+}]$ it takes.',
      both: 'Solve each $K_{sp}$ for the $[\\ce{Ag+}]$ it takes. The two are thousands of times apart.'
    }, 'Choose which solid forms first.'),
    reward: {
      log: '$\\ce{AgCl}$ starts at $[\\ce{Ag+}] = 1.8 \\times 10^{-9}$ M, $\\ce{Ag2CrO4}$ at $1.0 \\times 10^{-5}$ M.',
      title: 'Not the Smaller $K_{sp}$',
      body: 'Silver chloride starts at a silver concentration almost six thousand times lower, although its $K_{sp}$ is the larger one. The formulas differ, so the $K_{sp}$ values cannot be compared directly.',
      math: {
        find: 'the $[\\ce{Ag+}]$ at which each solid starts',
        steps: [
          { tex: '\\ce{AgCl}\\text{: } [\\ce{Ag+}] = \\frac{K_{sp}}{[\\ce{Cl-}]} = \\frac{\\hl{1.8 \\times 10^{-10}}}{\\hl{0.10}} = 1.8 \\times 10^{-9}\\text{ M}', say: 'One silver ion for each chloride, so divide.' },
          { tex: '\\ce{Ag2CrO4}\\text{: } [\\ce{Ag+}] = \\sqrt{\\frac{K_{sp}}{[\\ce{CrO4^2-}]}} = \\sqrt{\\frac{\\hl{1.1 \\times 10^{-12}}}{\\hl{0.010}}} = 1.0 \\times 10^{-5}\\text{ M}', say: 'Silver is squared here, so divide and take the square root.' },
          { tex: '\\hl{1.8 \\times 10^{-9}} < 1.0 \\times 10^{-5}', say: 'The solid that needs less silver comes first.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-pure',
    title: 'How Clean the Cut Is',
    briefing: {
      speaker: SPEAKER,
      body: 'Silver now goes in, and the table keeps what is left in solution at each stop. At stop 5 the first red solid appears on top of the white.'
    },
    prompt: 'What is $[\\ce{Cl-}]$ at the moment the red solid appears?',
    entry: { id: 'cl', label: '$[\\ce{Cl-}]$ (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(sldripFixture('drip', TYPED_AT, 'drip')),
    hints: [
      'Read the silver concentration in the row whose chloride is missing.',
      'Compare the product of silver and chloride in any two earlier rows that have white solid.',
      'White solid is still lying there at stop 5, so its $K_{sp}$ still holds.'
    ],
    check: typedCheck('cl', CL_LEFT, {
      ask: 'Type $[\\ce{Cl-}]$ at stop 5.', tol: 0.05,
      misses: [
        [PAIR.cl, 'That is how much there was at the start. Most of it has left as white solid.'],
        [AG_FOR_CRO4, 'That is $[\\ce{Ag+}]$ at this stop. Use it with the $K_{sp}$ of silver chloride.'],
        [PAIR.kCro4 / AG_FOR_CRO4, 'That uses the $K_{sp}$ of the red solid. Chloride is held by the white one.']
      ],
      other: 'Silver and chloride multiply to $1.8 \\times 10^{-10}$ in every row with white solid. Use the silver at stop 5.'
    }),
    reward: {
      log: '$[\\ce{Cl-}]$ is down to $1.7 \\times 10^{-5}$ M: 99.98% has left.',
      title: 'Fractional Precipitation',
      body: 'Before any red solid appears, 99.98% of the chloride is already in the white one. Stopping there and filtering separates the two ions, which is called fractional precipitation.',
      math: {
        find: 'the chloride left at stop 5',
        steps: [
          { tex: '[\\ce{Ag+}] = \\hl{1.0 \\times 10^{-5}}\\text{ M}', say: 'This is the silver at which silver chromate starts.' },
          { tex: '[\\ce{Cl-}] = \\frac{K_{sp}}{[\\ce{Ag+}]} = \\frac{\\hl{1.8 \\times 10^{-10}}}{\\hl{1.05 \\times 10^{-5}}} = \\hl{1.7 \\times 10^{-5}\\text{ M}}', say: 'The white solid is still there, so its product still holds.' },
          { tex: '\\frac{1.7 \\times 10^{-5}}{\\hl{0.10}} \\times 100\\% = 0.017\\%', say: 'Only this share of the chloride is still dissolved.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-swap',
    title: 'One Solid Becomes Another',
    briefing: {
      speaker: SPEAKER,
      body: 'Boiler scale made of calcium sulfate is hard to remove, since acid does not touch it. Soaked in washing soda, it slowly turns into calcium carbonate, which acid does dissolve.'
    },
    prompt: 'What is $K$ for scale turning into calcium carbonate?',
    entry: { id: 'k', label: '$K$ (e.g. 2.0e3)', unit: '' },
    widget,
    table: typedTable(slswapFixture('swap', TYPED_AT)),
    hints: [
      'Write the equation for each solid dissolving, and look for the ion they share.',
      'Compare the direction in which each solid appears in the overall reaction with its $K_{sp}$ equation.',
      'Calcium ions leave one solid and enter the other, so one of the two equations runs backward.'
    ],
    check: typedCheck('k', K_SWAP, {
      ask: 'Type $K$.', tol: 0.04,
      misses: [
        [1 / K_SWAP, 'That is $K$ for the carbonate turning back into scale.'],
        [SCALE.caso4 * SCALE.caco3, 'One of the two solids forms here instead of dissolving, so its $K_{sp}$ is divided.']
      ],
      other: 'Add calcium sulfate dissolving to calcium carbonate forming. The calcium ions cancel.'
    }),
    reward: {
      log: '$K = \\frac{K_{sp}(\\ce{CaSO4})}{K_{sp}(\\ce{CaCO3})} = 1.4 \\times 10^{4}$.',
      title: 'Toward the Less Soluble',
      body: 'Carbonate takes calcium ions out of solution, so more scale dissolves to replace them. The ratio of the two $K_{sp}$ values says how far that goes, and here it goes nearly all the way.',
      math: {
        find: '$K$ for $\\ce{CaSO4(s) + CO3^2- <=> CaCO3(s) + SO4^2-}$',
        steps: [
          { tex: '\\ce{CaSO4(s) <=> Ca^2+ + SO4^2-} \\qquad \\hl{4.9 \\times 10^{-5}}', say: 'The scale dissolves, with its own $K_{sp}$.' },
          { tex: '\\ce{Ca^2+ + CO3^2- <=> CaCO3(s)} \\qquad \\frac{1}{\\hl{3.4 \\times 10^{-9}}}', say: 'The carbonate forms, so its $K_{sp}$ is turned over.' },
          { tex: 'K = \\frac{\\hl{4.9 \\times 10^{-5}}}{\\hl{3.4 \\times 10^{-9}}} = \\hl{1.4 \\times 10^{4}}', say: 'Add the equations and multiply their constants.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-ligand',
    title: 'Silver Held by Ammonia',
    briefing: {
      speaker: SPEAKER,
      body: 'A ligand is a molecule or ion that bonds to a metal ion through a lone pair. Two ammonia molecules hold one silver ion, and $K_f$, the formation constant, is $K$ for that reaction.'
    },
    prompt: 'What is the concentration of free $\\ce{Ag+}$ in this beaker?',
    entry: { id: 'ag', label: '$[\\ce{Ag+}]$ (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(slligandFixture('nh3', TYPED_AT, 'free')),
    hints: [
      'Write the expression for $K_f$ from the equation on the bench.',
      'Compare the size of $K_f$ with 1 to see which form nearly all of the silver is in.',
      'If almost every silver ion is held, the concentration of the held form is already known.'
    ],
    check: typedCheck('ag', AG_FREE, {
      ask: 'Type $[\\ce{Ag+}]$.', tol: 0.04,
      misses: [
        [0.010, 'That is all of the silver together. With a $K_f$ of $10^7$, nearly all of it is held by ammonia.'],
        [1 / AG_FREE, 'That is upside down. The free silver stands below the fraction in $K_f$.'],
        [KF_AMMINE * 0.010, '$K_f$ is large because free silver is small. Solve $K_f$ for $[\\ce{Ag+}]$.']
      ],
      other: 'Take $[\\ce{Ag(NH3)2+}]$ as 0.010 M, and solve $K_f$ for $[\\ce{Ag+}]$.'
    }),
    reward: {
      log: 'With 1.0 M $\\ce{NH3}$, free $\\ce{Ag+}$ is $5.9 \\times 10^{-10}$ M.',
      title: 'Still There, Not Free',
      body: 'All 0.010 M of the silver is still in the beaker, but the ligand leaves only about one ion in seventeen million free. A solid that needs free silver ions now has almost none.',
      math: {
        find: 'the free silver in 1.0 M ammonia',
        key: [['K_f', 'formation constant'], ['[\\ce{Ag(NH3)2+}]', 'silver held by ammonia, in M']],
        steps: [
          { tex: 'K_f = \\frac{[\\ce{Ag(NH3)2+}]}{[\\ce{Ag+}][\\ce{NH3}]^2}', say: 'Write the expression for the ion forming.' },
          { tex: '[\\ce{Ag(NH3)2+}] \\approx \\hl{0.010}\\text{ M}', say: '$K_f$ is so large that nearly all of the silver is held.' },
          { tex: '[\\ce{Ag+}] = \\frac{\\hl{0.010}}{\\hl{1.7 \\times 10^{7}} \\times \\hl{1.0}^2} = \\hl{5.9 \\times 10^{-10}\\text{ M}}', say: 'Solve for the free silver.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-clears',
    title: 'Solids in Ammonia',
    choice: clears.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Ammonia takes up free silver, so more of a silver solid can dissolve to replace it. Each beaker holds the same amount of a different solid in the same ammonia.'
    },
    prompt: 'Which solid dissolves completely?',
    widget,
    table: pansTable({ pieces: clears.pieces, zones: clears.zones, fixtures: [slligandFixture('nh3', CHOICE_AT, 'three')] }, CHOICE_BOUNDS),
    hints: [
      'Add the solid dissolving to the silver being taken up, and see what is left over.',
      'Compare $K$ for the whole reaction across the three solids.',
      'Dissolving 0.010 mol makes 0.010 M of each product, so see which $K$ is large enough to allow that.'
    ],
    check: choiceCheck('AgCl', {
      AgBr: 'Its $K$ in ammonia is $K_{sp} \\times K_f = 9 \\times 10^{-6}$. Work out $Q$ with 0.010 M of each product.',
      AgI: 'This one has the smallest $K_{sp}$ of the three, so ammonia can do the least with it.'
    }, 'Choose a solid.'),
    reward: {
      log: '$K = K_{sp} \\times K_f$: $\\ce{AgCl}$ clears, $\\ce{AgBr}$ and $\\ce{AgI}$ do not.',
      title: 'Two Constants Multiplied',
      body: 'For silver chloride, $K_{sp} \\times K_f$ is $3.1 \\times 10^{-3}$, enough for 0.010 mol to dissolve. For the bromide and the iodide it is far too small, which is how a chemist tells these three apart.',
      math: {
        find: 'whether 0.010 M of each product is possible',
        steps: [
          { tex: '\\ce{AgCl(s) + 2 NH3 <=> Ag(NH3)2+ + Cl-} \\qquad K = K_{sp} \\times K_f', say: 'Free silver cancels when the two equations are added.' },
          { tex: 'Q = \\frac{\\hl{0.010} \\times \\hl{0.010}}{\\hl{0.98}^2} = 1.0 \\times 10^{-4}', say: 'This is $Q$ with all of a solid dissolved; two ammonia molecules are used for each silver ion.' },
          { tex: '\\ce{AgCl}\\text{: } \\hl{3.1 \\times 10^{-3}} \\quad \\ce{AgBr}\\text{: } 9.2 \\times 10^{-6} \\quad \\ce{AgI}\\text{: } 1.4 \\times 10^{-9}', say: 'Only the chloride has a $K$ above that $Q$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-dose',
    title: 'Just Enough Ammonia',
    briefing: {
      speaker: SPEAKER,
      body: 'Ammonia is used up by the silver it holds, and more must stay free to keep the silver held. Both have to be counted.'
    },
    prompt: 'What total concentration of ammonia just dissolves all of the $\\ce{AgCl}$?',
    entry: { id: 'nh3', label: 'Ammonia in all', unit: 'M' },
    widget,
    table: typedTable(slligandFixture('nh3', TYPED_AT, 'dose')),
    hints: [
      'Write down the two product concentrations when the last solid has gone.',
      'Compare the ammonia that $K$ gives you with the ammonia that is already holding silver.',
      '$K$ fixes only the free ammonia, so ask how much more is tied up.'
    ],
    check: typedCheck('nh3', NH3_NEEDED, {
      ask: 'Type the total ammonia.', tol: 0.03,
      misses: [
        [NH3_FREE, 'That is the free ammonia. The 0.020 M that holds the silver has to be added.', 0.02],
        [NH3_FREE + 0.010, 'Each silver ion holds two ammonia molecules, not one.', 0.01],
        [0.020, 'That is only the ammonia holding the silver. Some must stay free to satisfy $K$.'],
        [NH3_FREE ** 2, 'Take the square root: ammonia is squared in $K$.']
      ],
      other: 'Put 0.010 M for both products into $K$, solve for free $[\\ce{NH3}]$, then add what the silver holds.'
    }),
    reward: {
      log: '0.18 M free and 0.020 M held: 0.20 M in all.',
      title: 'Free and Held',
      body: 'Most of the ammonia is not holding any silver at all. It has to be there because $K$ is small, and only a large amount of free ammonia keeps the silver from going back to the solid.',
      math: {
        find: 'the ammonia that just dissolves 0.010 mol of $\\ce{AgCl}$ in 1.0 L',
        steps: [
          { tex: '\\frac{[\\ce{Ag(NH3)2+}][\\ce{Cl-}]}{[\\ce{NH3}]^2} = 3.1 \\times 10^{-3}', say: 'Write $K$ for the whole reaction.' },
          { tex: '[\\ce{NH3}] = \\frac{\\hl{0.010}}{\\sqrt{\\hl{3.1 \\times 10^{-3}}}} = 0.18\\text{ M}', say: 'Both products are 0.010 M when the last solid has gone.' },
          { tex: '0.18 + 2 \\times \\hl{0.010} = \\hl{0.20\\text{ M}}', say: 'Add the ammonia that is holding silver.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-least',
    title: 'The Brine Settling Tank',
    briefing: {
      speaker: SPEAKER,
      body: 'This tank recovers silver as $\\ce{AgCl}$ by adding salt. Chloride is a ligand for silver as well, so past some point more salt dissolves the solid again.'
    },
    prompt: 'At what $[\\ce{Cl-}]$ is the least silver left in solution?',
    entry: { id: 'cl', label: '$[\\ce{Cl-}]$ (e.g. 2.0e-2)', unit: 'M' },
    widget,
    table: typedTable(slleastFixture('graph', TYPED_AT)),
    hints: [
      'Follow each line, and see which one holds most of the silver at the left and at the right.',
      'Compare the two lines where they meet with the total on either side of that point.',
      'On both sides of the crossing one form is growing faster than the other shrinks, so set the two amounts equal.'
    ],
    check: typedCheck('cl', CL_LEAST, {
      ask: 'Type $[\\ce{Cl-}]$.', tol: 0.12,
      misses: [
        [Math.sqrt(PAIR.kCl), 'That is $\\ce{AgCl}$ in pure water. The second form of silver has to be counted as well.'],
        [1 / KF_CHLORO, 'Chloride is squared in $K_f$, so a square root is needed.'],
        [Math.sqrt(KF_CHLORO), 'That is upside down. A stronger ligand turns the curve at a lower concentration.']
      ],
      other: 'Find where $\\ce{Ag+}$ and $\\ce{AgCl2-}$ are equal, from the graph or by setting $\\frac{K_{sp}}{[\\ce{Cl-}]} = K_{sp}K_f[\\ce{Cl-}]$.'
    }),
    reward: {
      log: 'Least dissolved silver at $[\\ce{Cl-}] = 3.0 \\times 10^{-3}$ M.',
      title: 'Too Much of a Good Thing',
      body: 'Below 0.003 M chloride, more salt puts silver into the solid. Above it, chloride holds more silver in solution than it drives out, so a pinch of salt recovers more than a shovelful.',
      math: {
        find: 'the chloride at which least silver is dissolved',
        steps: [
          { tex: '[\\ce{Ag+}] = \\frac{K_{sp}}{[\\ce{Cl-}]} \\qquad [\\ce{AgCl2-}] = K_{sp}K_f[\\ce{Cl-}]', say: 'One form falls as chloride is added, and the other grows.' },
          { tex: '\\frac{K_{sp}}{[\\ce{Cl-}]} = K_{sp}K_f[\\ce{Cl-}] \\;\\Rightarrow\\; \\hl{[\\ce{Cl-}]^2 = \\frac{1}{K_f}}', say: 'Their sum is least where the two are equal.' },
          { tex: '[\\ce{Cl-}] = \\frac{1}{\\sqrt{\\hl{1.1 \\times 10^{5}}}} = \\hl{3.0 \\times 10^{-3}\\text{ M}}', say: 'Put in $K_f$ and take the square root.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Which Solid Forms First Settled',
  body: 'The solid that needs the least of the added ion forms first, whatever the size of its $K_{sp}$. A ligand takes free metal ions away, so $K_{sp} \\times K_f$ says how much of a solid it can dissolve.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [typed('s', '1.9e-6')],
  [put('cl')],
  [dial('drip', 'stop', 5), typed('cl', '1.7e-5')],
  [typed('k', '14400')],
  [typed('ag', '5.9e-10')],
  [put('AgCl')],
  [typed('nh3', '0.20')],
  [typed('cl', '3.0e-3')]
];

export const MISSES = [
  [typed('s', '4.8e-6')],
  [put('cro4')],
  [typed('cl', '0.10')],
  [typed('k', '6.9e-5')],
  [typed('ag', '0.010')],
  [put('AgI')],
  [typed('nh3', '0.181')],
  [typed('cl', '1.34e-5')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { S_OXALATE, AG_FOR_CL, AG_FOR_CRO4, CL_LEFT, K_SWAP, AG_FREE, NH3_NEEDED, CL_LEAST, HALIDES };
