/**
 * quest-story.js — the one story animation a quest ends on, and only that one. It is Vess's debrief.
 *
 * PURE DATA. Each entry carries:
 *   - scene: a 2D canvas scene painter in ui/story-scenes.js
 *   - role: 'Direct Clue' | 'Station Fix' | 'Toolkit' | 'Boss Payoff'
 *   - mystery (omitted on Toolkit quests): the question the quest answers, put to the player by Vess on a card when the
 *     quest opens and kept as the lead line on its stage 1 card. It sets the scene (what was found, what is wrong) and ends
 *     on a question; it never gives the answer.
 *   - beats: 3 to 5 short lines reviewing what the bench showed (to rises from 0 to < 1)
 *   - pin (omitted on Toolkit quests): the answer to `mystery`, a short Case Pin stamped to the Case Board. The debrief
 *     shows the mystery again above it, so it reads as the answer to a question the player was given at the start.
 *
 * Rules, held by `verify:story`:
 *   - at most ONE animation per quest, keyed `<world>/<quest>`;
 *   - 3 to 5 beats, each at most 2 sentences and 36 words, no emoji, no "!";
 *   - non-Toolkit quests carry a `mystery` (at most 2 sentences and 25 words, ending on "?") and a concise `pin`
 *     (at most 16 words, no "Filed:" prefix); neither carries an emoji or "!";
 *   - beats and pin use only words the quest itself has earned, and none introduced by a later bench of the world; the
 *     mystery is read before the bench, so it uses none of the quest's own new terms either.
 */

export const QUEST_STORY = {
  /* ---- Cinder Halo: what is the Fifth doing to the nucleus, and how is it powered? ---- */
  'unit14/q1-still-warm': {
    scene: 'ch-warm',
    role: 'Direct Clue',
    mystery: 'These sealed metal drums stay warm in freezing air with no fire nearby. What keeps them warm?',
    beats: [
      { to: 0.32, say: 'Ore A counted far above the empty counter, while Ore B and Ore C matched it. Only Ore A is radioactive.' },
      { to: 0.65, say: 'A uranium nucleus ejected 2 protons and 2 neutrons, leaving 90 protons: thorium.' },
      { to: 0.96, say: 'Hot or cold, the ore counted the same. Temperature does not reach inside the nucleus.' }
    ],
    pin: 'Radioactive ore decays on its own, and radiation stopping inside the walls keeps them warm.'
  },
  'unit14/q2-what-comes-off': {
    scene: 'ch-rays',
    role: 'Direct Clue',
    mystery: 'A detector clicks fast beside the sealed drums. What is passing through the walls, and what stops it?',
    beats: [
      { to: 0.32, say: 'Charged plates sorted three radiations: alpha bent slightly toward negative, beta sharply toward positive, and gamma went straight.' },
      { to: 0.65, say: 'Alpha stopped in paper and beta stopped in aluminum. Uncharged gamma passed both and slowed only in thick lead.' },
      { to: 0.96, say: 'Inside the body, alpha dumps its energy into the first two cells, breaking 26 molecules.' }
    ],
    pin: 'Source M emits alpha and gamma rays; only thick lead slowed the gamma rays.'
  },
  'unit14/q3-equations': {
    scene: 'ch-equations',
    role: 'Direct Clue',
    mystery: 'Leftover dust from the hot drums holds metals nobody ever put in. Where did they come from?',
    beats: [
      { to: 0.32, say: 'Uranium-238 lost 2 protons and 2 neutrons, balancing both numbers: $238 = 234 + 4$ and $92 = 90 + 2$.' },
      { to: 0.65, say: 'In beta decay, a neutron turned into a proton, changing thorium-234 into protactinium-234 with the same mass number.' },
      { to: 0.96, say: 'Eight alpha decays and six beta decays stepped uranium-238 all the way down to lead-206.' }
    ],
    pin: 'Uranium decayed into them step by step through alpha and beta decay.'
  },
  'unit14/q4-stability': {
    scene: 'ch-stability',
    role: 'Direct Clue',
    mystery: 'The stored samples hold many kinds of atoms. Which ones last, and which keep breaking down?',
    beats: [
      { to: 0.32, say: 'Up to calcium, stable nuclei sit along the equal-number line with roughly equal protons and neutrons.' },
      { to: 0.65, say: 'Heavier stable nuclei need extra neutrons, like lead-208 with 126 neutrons and 82 protons, to add strong nuclear force hold without adding repulsion.' },
      { to: 0.96, say: 'Carbon-14 sits above the band of stability and undergoes beta decay to reach stable nitrogen-14.' }
    ],
    pin: 'Nuclei with too many or too few neutrons decay toward the band of stability.'
  },
  'unit14/q5-half-gone': {
    scene: 'ch-halflife',
    role: 'Direct Clue',
    mystery: 'The old camp left no dated logs. Can its decaying samples tell us how long workers stayed here?',
    beats: [
      { to: 0.32, say: 'In 8 days, half of the 256 iodine-131 nuclei decayed, leaving 128.' },
      { to: 0.65, say: 'In the next 8 days, half of those 128 decayed, leaving 64, one quarter of the starting sample.' },
      { to: 0.96, say: 'Crater charcoal counted 1.9 against 15.3 in living wood: three half-lives, or about 17,190 years.' }
    ],
    pin: 'Half-lives act as clocks: crater charcoal is 17,190 years old, while the 6-hour vial is fresh.'
  },
  'unit14/q6-shortfall': {
    scene: 'ch-shortfall',
    role: 'Direct Clue',
    mystery: 'This old station gives off huge energy with no fuel pipe going in. Where does the energy come from?',
    beats: [
      { to: 0.32, say: 'Helium-4 has 0.0304 u less mass than its four separate parts, equal to 28.3 MeV of binding energy.' },
      { to: 0.65, say: 'When uranium-235 split after absorbing a neutron, the products had 0.186 u less mass, releasing 173 MeV.' },
      { to: 0.96, say: 'Each fission frees three neutrons. Absorbing two kept the chain reaction steady, while absorbing none tripled it every step.' }
    ],
    pin: 'Hidden uranium powers the reactor: fission turns a tiny mass loss into huge energy.'
  },
  'unit14/boss-core': {
    scene: 'ch-core',
    role: 'Boss Payoff',
    mystery: 'Rumors say the Fifth Guild magically turns one element into another. What is actually happening inside the hot core?',
    beats: [
      { to: 0.3, say: 'The frozen can counted far above background, and the leaking cask emitted both beta and gamma radiation.' },
      { to: 0.62, say: 'Sodium-24 coolant turned into magnesium-24 by beta decay, and the cobalt-60 source dropped to one eighth in 15.8 years.' },
      { to: 0.96, say: 'Each fission released 173 MeV. Lowering the control rods slowed the chain reaction until the core cooled.' }
    ],
    pin: 'Nuclear decay and fission change elements naturally, not magic; the reactor is now safe.'
  },
  /* ---- Quicklight: why are the storm-belt cracking towers spiking? ---- */
  'unit12/q1-dblock': {
    scene: 'lode-dblock',
    role: 'Direct Clue',
    mystery: 'Every drum is labeled iron, yet one sealed drum holds a different metal with a +3 charge. Which metal is it?',
    beats: [
      { to: 0.34, say: 'Neutral iron fills $4s$ first, then places six electrons into $3d$: five singly, then one pair.' },
      { to: 0.7, say: 'Once iron carries a positive charge, $3d$ drops below $4s$, so the two $4s$ electrons leave first to form $\\ce{Fe^{2+}}$.' },
      { to: 0.97, say: 'Removing one $3d$ electron leaves $\\ce{Fe^{3+}}$ (iron(III)) with five $3d$ electrons, matching the sealed drum.' }
    ],
    pin: 'Iron loses $4s$ before $3d$, leaving $\\ce{Fe^{3+}}$ with five $3d$ electrons: the drum holds iron(III).'
  },
  'unit12/q2-charges': {
    scene: 'lode-charges',
    role: 'Direct Clue',
    mystery: 'Two drums hold the exact same metal, yet one is marked +2 and one +3. Can one metal form both?',
    beats: [
      { to: 0.32, say: 'Calcium loses two outer electrons at low energy, but the third comes from the inner shell and takes four times as much energy.' },
      { to: 0.64, say: 'Manganese climbs in steady steps through seven outer electrons, letting it form oxidation states from $+2$ to $+7$.' },
      { to: 0.95, say: '$\\ce{Fe^{2+}}$ loses its next electron for $2{,}957\\text{ kJ/mol}$, less than $\\ce{Mn^{2+}}$\'s $3{,}248$, because its paired $3d$ electron is repelled by its partner.' }
    ],
    pin: 'Yes: $4s$ and $3d$ electrons leave in steady steps, so iron forms both $\\ce{Fe^{2+}}$ and $\\ce{Fe^{3+}}$.'
  },
  'unit12/q3-complex': {
    scene: 'lode-complex',
    role: 'Direct Clue',
    mystery: 'Ammonia spilled into a pale blue liquid and turned it deep ink blue. What changed inside the liquid?',
    beats: [
      { to: 0.3, say: 'Ammonia replaced four water molecules around each copper(II) ion, turning the pale blue solution deep blue.' },
      { to: 0.62, say: 'Copper kept all nine $3d$ electrons, while each nitrogen donated its lone pair to form a coordinate bond.' },
      { to: 0.95, say: 'Coordination number counts bonded donor atoms: six $\\ce{H2O}$ on $\\ce{Fe^{3+}}$, four larger $\\ce{Cl-}$ on $\\ce{Cu^{2+}}$, and three two-bond en ligands on $\\ce{Ni^{2+}}$.' }
    ],
    pin: 'Ammonia bonded as a ligand around each copper ion, forming a deep blue complex ion.'
  },
  'unit12/q4-shapes': {
    scene: 'lode-shapes',
    role: 'Direct Clue',
    mystery: 'Two reagent flasks share the exact same formula yet behave differently. How can one formula make two different substances?',
    beats: [
      { to: 0.3, say: 'Six ligands spread $90^\\circ$ apart into an octahedron; four form a tetrahedron or, on $\\ce{Pt^{2+}}$, a flat square.' },
      { to: 0.62, say: 'Around $\\ce{Pt^{2+}}$, two $\\ce{NH3}$ and two $\\ce{Cl-}$ formed two distinct isomers that no rotation or flip could match.' },
      { to: 0.95, say: 'With the two chloride ions side by side the isomer is cis; across from each other it is trans.' }
    ],
    pin: 'The same atoms arranged differently in 3D form different substances called isomers (cis and trans).'
  },
  'unit12/q5-colour': {
    scene: 'lode-colour',
    role: 'Direct Clue',
    mystery: 'The labels burned off, leaving only colored liquids behind. Can a liquid\'s color tell us what metal is inside?',
    beats: [
      { to: 0.3, say: 'The blue copper solution absorbed orange and red from white light, so the remaining light looked blue.' },
      { to: 0.62, say: 'Six ligands split the five d orbitals into two levels; a photon is absorbed only when its energy lifts a d electron across that gap.' },
      { to: 0.95, say: 'Swapping water for ammonia widened the gap, so the complex absorbed higher-energy orange light instead of red, and let red pass through.' }
    ],
    pin: 'Yes: color shows the d-orbital gap; ions with no or full d orbitals stay colorless.'
  },
  'unit12/q6-spin': {
    scene: 'lode-spin',
    role: 'Direct Clue',
    mystery: 'A giant magnet lifts some metal drums straight off the line and ignores others. Why does it pull only certain ones?',
    beats: [
      { to: 0.32, say: 'Unpaired electrons create a magnetic pull: water left iron(II) with four unpaired electrons, while cyanide paired all six.' },
      { to: 0.65, say: 'When the d-orbital gap is wider than the pairing cost, electrons pair in the lower three orbitals first (low spin).' },
      { to: 0.95, say: 'More unpaired electrons create a stronger magnetic pull, and both color and magnetism come from the same d-orbital gap.' }
    ],
    pin: 'The magnet pulls only drums whose metal ion has unpaired d electrons.'
  },
  'unit12/q7-isomers': {
    scene: 'two-drums-one-label',
    role: 'Station Fix',
    mystery: "Two drums carry the same formula, atom for atom. Why is one salt violet and the other red?",
    beats: [
      { to: 0.3, say: "A complex has a metal with ligands bonded to it, and other ions outside that only balance the charge." },
      { to: 0.62, say: "In the violet salt bromide is bonded to cobalt and sulfate is loose. In the red salt they have traded places." },
      { to: 0.95, say: "The atoms are the same and the bonds are not, so the light they absorb is different. The label should say what is inside the bracket." }
    ],
    pin: "Bromide and sulfate traded places around the cobalt: same formula, new color."
  },
  'unit12/q8-field': {
    scene: 'the-heavy-twin',
    role: 'Station Fix',
    mystery: "A load of zirconium passed every chemical test, yet it weighed far more than it should. What was hiding in it?",
    beats: [
      { to: 0.3, say: "Hafnium sits right below zirconium. It has the same charge and nearly the same size, so it goes wherever zirconium goes." },
      { to: 0.62, say: "It should be larger, with one more shell. But fourteen elements come just before it, and each one adds a proton that its electrons shield poorly." },
      { to: 0.95, say: "Those fourteen small steps shrink hafnium to zirconium's size. An atom weighs twice as much, and only the scale could tell." }
    ],
    pin: "The load held hafnium: the same size as zirconium, at twice the mass."
  },
  'unit12/q9-bands': {
    scene: 'band-gap',
    role: 'Station Fix',
    mystery: "A solar panel gives nothing under six hot lamps. What does it need that the lamps do not give?",
    beats: [
      { to: 0.32, say: "Put more and more atoms together and their levels close up into a band. Sodium fills half of its band, so its electrons are free to move." },
      { to: 0.64, say: "In silicon a gap lies over the full band. It is narrow, so heat lifts a few electrons across it, and silicon conducts better when it is warm." },
      { to: 0.95, say: "Light has to cross the gap as well. Past about 1110 nm a photon carries too little energy, and a heat lamp gives mostly longer waves than that." }
    ],
    pin: "Most of a heat lamp's light is too long to lift an electron over silicon's gap."
  },
  'unit12/boss-coil': {
    scene: 'lode-coil',
    role: 'Boss Payoff',
    mystery: 'This giant magnet sorts every drum by charge, color, and pull. Can you prove what each drum holds and shut it down?',
    beats: [
      { to: 0.35, say: 'Manganese lost both $4s$ electrons to become $\\ce{Mn^{2+}}$, and the sealed metal\'s ionization jump after five electrons showed vanadium reaches $+5$.' },
      { to: 0.70, say: 'Adding the ligands\' charges to cobalt\'s gave $\\ce{[Co(NH3)5Cl]^{2+}}$ a charge of $+2$, and a complex absorbing blue looks orange.' },
      { to: 0.95, say: '$\\ce{[Fe(H2O)6]^{3+}}$ (narrow gap, five unpaired electrons) pulled far harder than $\\ce{[Fe(CN)6]^{3-}}$, whose electrons paired across the wide gap.' }
    ],
    pin: 'Every drum is identified by d electrons, ligands, color, and pull; the Coil is shut down.'
  },
  'unit11/q1-watch': {
    scene: 'rate-watch',
    role: 'Direct Clue',
    mystery: 'Two tanks burn the exact same fuel, yet one finished much sooner and overheated. What was different?',
    beats: [
      { to: 0.24, say: 'Both vessels ended at $0.40\\,\\frac{\\text{mol}}{\\text{L}}$ of product, yet Vessel 2 climbed steeper and finished sooner.' },
      { to: 0.48, say: 'Every run starts fastest. As the reactant is used up, reactions come less often and the curve flattens.' },
      { to: 0.72, say: 'In $\\ce{2A -> B}$, two A are used for every B made, so A drops twice as fast as B rises.' },
      { to: 0.96, say: 'More A, higher temperature and a powdered solid speed up a reaction. A powder leaves far more of the solid open to hits.' }
    ],
    pin: 'The tower flared because the same fuel burned faster, releasing its heat all at once.'
  },
  'unit11/q2-law': {
    scene: 'rate-law',
    role: 'Direct Clue',
    mystery: 'Three reactants (A, B, and C) flow into the overheating reactor. Which ones change how fast it burns?',
    beats: [
      { to: 0.32, say: 'Twice the A gave twice as many reactions each second, so the rate doubled. The order in A is 1.' },
      { to: 0.64, say: 'B reacts when two B meet. Twice the B gave about four times the meetings, so the order in B is 2.' },
      { to: 0.96, say: 'Twice the C changed nothing, so the order in C is 0 and C drops out: $\\text{rate} = k[\\ce{A}][\\ce{B}]^2$. Only measuring found this; the equation did not.' }
    ],
    pin: 'Only reactants A and B change the rate; reactant C makes no difference.'
  },
  'unit11/q3-time': {
    scene: 'rate-time',
    role: 'Direct Clue',
    mystery: 'The fuel breaks down steadily over time. Does losing half of what is left take the same time each round?',
    beats: [
      { to: 0.32, say: 'In the first-order tank, half of what was left reacted every 20 s. That fixed time is the half-life.' },
      { to: 0.64, say: 'Each halving lowers $\\ln[\\ce{A}]$ by the same 0.693, so a first-order reaction plots as a straight $\\ln[\\ce{A}]$ line.' },
      { to: 0.96, say: 'In a second-order reaction each halving takes twice as long, because fewer particles left meet far less often.' }
    ],
    pin: 'Yes. It loses half in equal times (first order), so the half-life stays constant.'
  },
  'unit11/q4-collide': {
    scene: 'rate-collide',
    role: 'Direct Clue',
    mystery: 'Cold fuel sits safely in storage while warm fuel bursts into flame. What does heat change?',
    beats: [
      { to: 0.24, say: 'The slow pair bounced apart. Only a collision with at least the activation energy, $E_a$, broke the old bond.' },
      { to: 0.48, say: 'At the same speed, only the pair whose reactive ends met head-on reacted.' },
      { to: 0.72, say: 'Warming from 300 K to 360 K left $E_a$ where it was and pushed about twice as many particles past it.' },
      { to: 0.96, say: 'Of two paths from the same start, the lower hill made product faster, even though the other path ended lower.' }
    ],
    pin: 'Cold fuel sits safely because few collisions clear the energy hill; warming lifts more over.'
  },
  'unit11/q5-steps': {
    scene: 'rate-steps',
    role: 'Direct Clue',
    mystery: 'The fuel burns in several steps, one after another. Which step decides how fast the whole burn goes?',
    beats: [
      { to: 0.35, say: 'Two $\\ce{NO2}$ made $\\ce{NO3}$, and the next collision used it up. Added together, the steps give the overall equation.' },
      { to: 0.70, say: 'The whole reaction can go no faster than its slowest step, so that step\'s collision sets the rate law.' },
      { to: 0.95, say: 'Each hill is one step. Few particles get over the tall first hill, and each one that does crosses the low second hill at once.' }
    ],
    pin: 'The slowest step sets the pace of the whole burn.'
  },
  'unit11/q6-shortcut': {
    scene: 'rate-shortcut',
    role: 'Direct Clue',
    mystery: 'Yellow dust spilled in the air vents makes the fuel burn much faster. What is it doing?',
    beats: [
      { to: 0.35, say: 'The catalyst gives the reaction a lower hill. More particles have enough energy to get over it, so the reaction speeds up.' },
      { to: 0.70, say: 'Each reactant particle is held on a catalyst particle and leaves as product. The catalyst is free again, so none of it is used up.' },
      { to: 0.95, say: 'A solid catalyst works where the gas touches it: the top layer of its atoms.' }
    ],
    pin: 'The yellow dust is a catalyst: it lowers the energy hill and comes back unchanged.'
  },
  'unit11/q7-orders': {
    scene: 'orders-by-number',
    role: 'Station Fix',
    mystery: "The storm took the gauge out before the tank was empty. How much fuel is left when nobody can read it?",
    beats: [
      { to: 0.3, say: "Plot the readings three ways and only one comes out straight. That line shows the order, its slope gives k, and it runs on past the last reading." },
      { to: 0.6, say: "Flood one reactant and its concentration hardly moves, so the run seems to follow the other one alone." },
      { to: 0.95, say: "A graph of log k against pH that slopes and then levels off shows two paths: one needs acid and one does not." }
    ],
    pin: "The straight plot runs on past the last reading, so the empty tank had a time."
  },
  'unit11/q9-paths': {
    scene: 'two-ways-on',
    role: 'Station Fix',
    mystery: "The same load went into two tanks, one cold and one hot. Why did two different fuels come out?",
    beats: [
      { to: 0.26, say: "Two reactions share one reactant. Warming speeds up both, and the one with the higher activation energy gains more." },
      { to: 0.52, say: "Cold, the product that forms fastest collects. Hot, that product can go back, and the more stable one collects instead." },
      { to: 0.95, say: "When one reaction supplies the next, the middle product rises to a peak, where it is made as fast as it is used, and then falls." }
    ],
    pin: "Same load, different tank: the temperature picked which product collected."
  },
  'unit11/q8-steady': {
    scene: 'level-in-the-middle',
    role: 'Station Fix',
    mystery: "The ozone alarm jumped, then sat at one reading all night with the leak still running. Why did it stop climbing?",
    beats: [
      { to: 0.32, say: "An intermediate climbs only until it is used as fast as it is made. After that its level holds still." },
      { to: 0.64, say: "Set the rate of making equal to the rate of using, and the level comes out. The rate law of the whole reaction follows from it." },
      { to: 0.95, say: "An enzyme has a top speed for the same kind of reason. Once every active site is full, more substrate just waits." }
    ],
    pin: "The reading held because the gas was being used up as fast as it leaked in."
  },
  'unit11/boss-flare': {
    scene: 'rate-flare',
    role: 'Boss Payoff',
    mystery: 'Yellow dust made this fuel tower flare out of control. What sped up the burn, and who left it here?',
    beats: [
      { to: 0.19, say: 'The vent gas fell from $0.50$ to $0.20\\,\\frac{\\text{mol}}{\\text{L}}$ in 10 s, a rate of $0.030\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.' },
      { to: 0.38, say: 'Doubling A made the reaction four times as fast and doubling B made it twice as fast, so $\\text{rate} = k[\\ce{A}]^2[\\ce{B}]$.' },
      { to: 0.57, say: 'Half the core reacted every 12 s, so after four half-lives $\\frac{1}{16}$ of it was left.' },
      { to: 0.76, say: 'To ignite, the fuel had to climb an $80\\,\\frac{\\text{kJ}}{\\text{mol}}$ hill.' },
      { to: 0.95, say: 'A fast step $\\ce{2X <=> X2}$, then a slow step $\\ce{X2 + Y -> Z}$, gives $\\text{rate} = k[\\ce{X}]^2[\\ce{Y}]$. That mechanism shut the flare down.' }
    ],
    pin: 'The yellow dust is a catalyst, left by workers the Four Guilds cut off.'
  },
  /* ---- Brinewire: the Fifth cut the marsh's power; what do its cells actually do? ---- */
  'unit10/q5-load': {
    scene: 'load-down',
    role: 'Station Fix',
    mystery: 'The backup batteries lose voltage the longer they run. Why do they fade?',
    beats: [
      { to: 0.26, say: 'Under load, the tin and lead cell dropped from 0.012 V to 0 V as tin ions built up and lead ions fell.' },
      { to: 0.5, say: 'It stopped with 72 tin ions and 28 lead ions still left. So a dead battery has reached balance, even before running empty.' },
      { to: 0.74, say: 'Tin ions divided by lead ions was 2.6, matching K = 2.5. As Q rises toward K, cell voltage drops to 0 V.' },
      { to: 0.94, say: 'Zinc 1.0 M with copper 0.0010 M (Q = 1000) reads 1.01 V. At 0.010 M vs 1.0 M (Q = 0.01), copper reads 0.059 V and silver reads 0.12 V.' }
    ],
    pin: 'As they run, their ion concentrations shift toward balance, and the voltage falls.'
  },
  'unit10/q6-electrolysis': {
    scene: 'electrolysis-push',
    role: 'Direct Clue',
    mystery: 'Cables from a power line run straight into a salty pool, and metal appears. What is the electricity making?',
    beats: [
      { to: 0.22, say: 'Driven at 1.50 V against its own 1.10 V, the zinc–copper cell ran backwards and plated 4.1 mg onto the zinc strip. Electrolysis forces a reaction in reverse.' },
      { to: 0.44, say: 'In molten sodium chloride, 6 sodium ions took 6 electrons at the cathode to form sodium, while chloride ions gave electrons at the anode to form chlorine.' },
      { to: 0.64, say: 'One ampere for 30 s passed 30 C and 2 A for 10 s passed 20 C, while 0.5 A for 100 s passed 50 C and plated the most silver.' },
      { to: 0.80, say: 'Two cells in series split water into hydrogen and oxygen gas. In salty brine, because of overpotential, chloride reacts instead of water to make chlorine gas.' },
      { to: 0.94, say: '2.00 A for 1800 s passed 3600 C, or 0.0373 mol of electrons. At two electrons per copper atom, that makes 0.0187 mol, or 1.19 g of copper by Faraday\'s law.' }
    ],
    pin: 'The stolen electricity is plating pure copper out of the marsh pools.'
  },
  'unit10/q2-activity': {
    scene: 'dip-order',
    role: 'Direct Clue',
    mystery: 'How do you track every atom and electron when redox reactions run in acid or base?',
    beats: [
      { to: 0.26, say: 'Splitting a redox reaction into half-reactions makes every electron visible. Zinc emits 2 electrons and copper(II) absorbs 2 electrons, balancing charge on both sides.' },
      { to: 0.50, say: 'Electrons cannot disappear. Aluminum emits 3 electrons and copper absorbs 2, so scaling by 2 and 3 matches 6 electrons emitted and 6 electrons absorbed.' },
      { to: 0.74, say: 'In acid, balance oxygen with H₂O, hydrogen with H⁺, and charge with e⁻. Permanganate absorbs 5 electrons from 5 iron(II) ions, with charge +17 on both sides.' },
      { to: 0.94, say: 'In base, add OH⁻ to both sides to neutralize H⁺ into water and cancel extra H₂O. That turns permanganate into MnO₄⁻ + 2 H₂O + 3 e⁻ → MnO₂ + 4 OH⁻.' }
    ],
    pin: 'Every electron emitted by oxidation must be absorbed by reduction, in acid or base.'
  },
  'unit10/q1-halves': {
    scene: 'half-join',
    role: 'Direct Clue',
    mystery: 'Where two different metals are bolted together, the joint is rotting away. What is passing between them?',
    beats: [
      { to: 0.26, say: 'OIL RIG means oxidation loses electrons and reduction gains them. In zinc with copper(II), zinc goes from 0 to +2 and copper goes from +2 to 0.' },
      { to: 0.50, say: 'Oxidation numbers add up to overall charge. With oxygen at −2, carbon in neutral CO₂ is +4 and manganese in MnO₄⁻ is +7.' },
      { to: 0.76, say: 'The reducing agent loses electrons (is oxidized) and causes its partner to be reduced. The oxidizing agent gains electrons (is reduced) and causes its partner to be oxidized.' },
      { to: 0.94, say: 'Reactions A and C changed oxidation numbers (redox), while B and D kept every element unchanged.' }
    ],
    pin: 'Electrons are moving between the two metals, and that is what corrodes the pylons.'
  },
  'unit10/q3-galvanic': {
    scene: 'cell-open',
    role: 'Station Fix',
    mystery: 'Which metal gives up electrons, and why did the battery die when the connector was cut?',
    beats: [
      { to: 0.24, say: 'A more active metal displaces a less active one, never the reverse. Without a salt bridge, current fell to zero at 3 s; with one, it held at 0.50 A for 10 s.' },
      { to: 0.48, say: 'In the zinc and copper galvanic cell, 4 electrons crossed the wire as Zn²⁺ rose from 8 to 10 at the anode and Cu²⁺ fell from 8 to 6 at the cathode.' },
      { to: 0.72, say: 'Negative ions from the salt bridge moved toward the anode beaker and positive ions toward the cathode beaker. Four ions moved each way to keep both solutions neutral.' },
      { to: 0.94, say: 'Cell notation writes the cell from anode to cathode with || for the salt bridge, so zinc and copper is written Zn | Zn²⁺ || Cu²⁺ | Cu.' }
    ],
    pin: 'The more active metal is the anode; a salt bridge balances charge so current flows.'
  },
  'unit10/q4-potential': {
    scene: 'cell-gap',
    role: 'Station Fix',
    mystery: 'The dead power bank needs its strongest batteries back. Which pair of metals gives the highest voltage?',
    beats: [
      { to: 0.22, say: 'Against the hydrogen reference (0 V), magnesium read −2.37 V, zinc −0.76 V, copper +0.34 V, and silver +0.80 V. Each reading is that metal\'s E°.' },
      { to: 0.44, say: 'A cell takes its voltage from the gap between two readings, so silver minus magnesium is 3.17 V. A positive gap lights the lamp.' },
      { to: 0.66, say: 'Doubled, the zinc and copper cell moved twice as many electrons and released twice the energy, yet the voltmeter still read 1.10 V.' },
      { to: 0.82, say: 'Energy released follows $\\Delta G^\\circ = -nFE^\\circ$. For magnesium with copper ($n = 2$, $E^\\circ = 2.71\\text{ V}$), $\\Delta G^\\circ = -523\\text{ kJ}$.' },
      { to: 0.95, say: 'Equilibrium follows $\\log K = \\frac{nE^\\circ}{0.0592}$. For zinc with silver ($E^\\circ = 1.56\\text{ V}$), $\\log K = 52.7$, so $K$ is near $10^{53}$.' }
    ],
    pin: 'Magnesium paired with silver gives the highest voltage (3.17 V) for Brinewire\'s grid.'
  },
  /* ---- Brinewire: the Clamp's five cells, read the way every cell on the road was ---- */
  'unit10/q7-agents': {
    scene: 'purple-to-mud',
    role: 'Station Fix',
    mystery: "Purple permanganate went into a pool of plating waste, and by morning the pool was brown mud. Where did the purple go?",
    beats: [
      { to: 0.3, say: "Permanganate takes electrons from the waste and destroys it. What it turns into depends on the water it is in." },
      { to: 0.62, say: "In acid it would have taken five electrons and ended nearly colorless. This pool was neutral, so it stopped at three and left a brown solid." },
      { to: 0.95, say: "The brown mud is manganese dioxide. The purple did its work, and each ion did three fifths of what it could have done in acid." }
    ],
    pin: "In neutral water permanganate stops at manganese dioxide, which is the brown mud."
  },
  'unit10/q8-compete': {
    scene: 'two-crates-of-light',
    role: 'Station Fix',
    mystery: "Two crates of flashlights went out, both running on zinc. Why had one crate faded by midnight?",
    beats: [
      { to: 0.3, say: "Each battery has zinc on one side and manganese dioxide on the other. They start at the same voltage." },
      { to: 0.62, say: "In the dry cells, zinc ions and ammonia built up in the paste as they ran. That raised $Q$, and the voltage slid down." },
      { to: 0.95, say: "In the alkaline cells nothing dissolved is left over. $Q$ stays the same, so the light stays bright until the zinc is gone." }
    ],
    pin: "Dissolved products pulled the dry cells' voltage down. The alkaline cells make only solids."
  },
  'unit10/q9-ladder': {
    scene: 'ladder-to-map',
    role: 'Station Fix',
    mystery: "Two iron piles stand in the same sea. Why does one of them crumble while the other stays whole?",
    beats: [
      { to: 0.32, say: "Along a ladder it is energy that adds up, not voltage. Plot it for each state, and the slope between two states is the voltage of that step." },
      { to: 0.62, say: "The voltage of oxygen falls 0.059 V for each unit of pH. In the sea it is 0.82 V, still far above iron." },
      { to: 0.95, say: "Put pH on one axis and voltage on the other, and iron gets a map. Hold a pile below the lowest line and it stays metal." }
    ],
    pin: "A wire held one pile at a voltage where iron stays metal."
  },
  'unit10/q10-meter': {
    scene: 'volts-tell',
    role: 'Station Fix',
    mystery: "The test lab lost every gauge it had, and one voltmeter still works. What can a voltage tell about the water?",
    beats: [
      { to: 0.32, say: "Each time the silver gets ten times thinner, the reading grows by 0.059 V. A few ions too few to weigh still give a clear number." },
      { to: 0.64, say: "Run cerium into iron and the voltage jumps where the last iron is used up. The jump marks the end point without any color." },
      { to: 0.95, say: "Warm a cell and watch its voltage move. The slope of that line gives the entropy change, and with one reading, the heat as well." }
    ],
    pin: "Two strips and a voltmeter found the silver that no scale could weigh."
  },
  'unit10/boss-clamp': {
    scene: 'clamp-open',
    role: 'Boss Payoff',
    mystery: 'Electricity has been pulling pure copper out of these salty pools. How much copper was taken?',
    beats: [
      { to: 0.2, say: 'Iron got coated in 3 of the other 3 solutions, nickel in 2, tin in 1, and silver in none. More coatings mean a metal gives electrons more readily.' },
      { to: 0.4, say: 'The ammeter read 1.44 A and electrons moved toward the silver beaker, so they left through magnesium. Magnesium is the anode.' },
      { to: 0.6, say: 'Iron read −0.44 V and silver +0.80 V, giving a gap of 1.24 V. Voltage is energy per electron, so scaling the equation does not change it.' },
      { to: 0.78, say: 'Beakers of 0.010 M and 1.0 M zinc read 0.059 V, with electrons leaving the electrode in the dilute beaker: the anode.' },
      { to: 0.94, say: '1.50 A for 1200 s passed 1800 C, or 0.0187 mol of electrons. At two electrons per copper atom, that plated 0.59 g of pure copper from the pool.' }
    ],
    pin: 'Each clamp plates 0.59 g of copper per 20 minutes; they are wiring something huge.'
  },
  /* ---- Verdigris: the Fifth calls the marsh water acid; what kind, and how much? ---- */
  'unit09/q2-scale': {
    scene: 'scale',
    role: 'Direct Clue',
    mystery: 'Some water tanks barely sting while others corrode metal fast. How do we measure how acidic a tank is?',
    beats: [
      { to: 0.26, say: 'Each tenfold dilution of hydrochloric acid raised the pH by 1 (1.00, 2.00, 3.00), so each step down means ten times more $\\ce{H3O+}$.' },
      { to: 0.52, say: 'On sodium hydroxide, pOH measures hydroxide the way pH measures hydronium. Because $K_w = 1.0 \\times 10^{-14}$, the two always add to 14.00 at $25\\,^{\\circ}\\text{C}$.' },
      { to: 0.78, say: 'Diluting $1.0 \\times 10^{-6}\\text{ M}$ hydrochloric acid gave pH 6.00, 6.79, 6.98 and 7.00, because water’s own hydronium ions keep the pH from passing 7.' },
      { to: 0.94, say: 'Water at $50\\,^{\\circ}\\text{C}$ reads 6.63 yet still holds equal $\\ce{H3O+}$ and $\\ce{OH-}$. Neutral means equal amounts of both ions, which is 7 only at $25\\,^{\\circ}\\text{C}$.' }
    ],
    pin: 'pH measures how much $\\ce{H3O+}$ an acid makes; each pH step is a tenfold change.'
  },
  'unit09/q1-handover': {
    scene: 'handover',
    role: 'Direct Clue',
    mystery: 'Bright green runoff is corroding straight through solid steel pipes. What is it doing to the water?',
    beats: [
      { to: 0.26, say: 'Every $\\ce{HCl}$ handed its hydrogen, as a proton, to a water molecule, making hydronium ($\\ce{H3O+}$). A proton donor is a Brønsted–Lowry acid.' },
      { to: 0.52, say: 'Ammonia has no $\\ce{OH-}$, yet it took a proton from water, leaving $\\ce{OH-}$ behind. A proton acceptor is a Brønsted–Lowry base.' },
      { to: 0.78, say: 'Take one proton off an acid and what is left is its conjugate base. Water gave a proton here and took one before, so it is amphoteric.' },
      { to: 0.94, say: 'Even pure water does this to itself now and then. The two ions it makes always multiply to the same number, $K_w$.' }
    ],
    pin: 'The runoff donates protons to the water: it is acid waste.'
  },
  'unit09/q8-capacity': {
    scene: 'capacity',
    role: 'Station Fix',
    mystery: 'The steady water mix cannot handle acid forever. How much acid can it take before it fails?',
    beats: [
      { to: 0.33, say: 'At a low pH acetate picks up $\\ce{H+}$, and at a high pH acetic acid loses it. The two are equal when the pH is the $\\text{p}K_a$.' },
      { to: 0.66, say: 'The same acid went into both buffers. The small one ran out of acetate, so the $\\ce{H3O+}$ stayed, while the large one still had acetate left.' },
      { to: 0.94, say: '$\\ce{OH-}$ in a solid takes $\\ce{H+}$, so acid dissolves $\\ce{Mg(OH)2}$. $\\ce{Cl-}$ does not, so $\\ce{AgCl}$ stays solid.' }
    ],
    pin: 'It can take 0.60 mol of acid before its acetate is gone.'
  },
  'unit09/q7-buffer': {
    scene: 'buffers',
    role: 'Station Fix',
    mystery: 'Acid keeps splashing into the clean drinking water tank. What can we add to keep the water steady?',
    beats: [
      { to: 0.26, say: 'In plain water the added $\\ce{H3O+}$ had nothing to react with, so the pH fell a lot. In the buffer, acetate took its $\\ce{H+}$.' },
      { to: 0.5, say: 'A buffer holds a weak acid and its conjugate base. The base takes $\\ce{H+}$ from added acid, and the acid gives $\\ce{H+}$ to added base.' },
      { to: 0.76, say: 'You also made a buffer from acetic acid alone. $\\ce{OH-}$ turned half of it into acetate, and with equal amounts the pH was the $\\text{p}K_a$.' },
      { to: 0.94, say: 'Ammonium and ammonia do the same two jobs, but near pH 9.26. The $\\text{p}K_a$ of the acid sets the pH a buffer holds.' }
    ],
    pin: 'A weak acid with its conjugate base keeps the water’s pH steady.'
  },
  'unit09/q3-weak': {
    scene: 'weak-windows',
    role: 'Direct Clue',
    mystery: 'Two tanks hold the same amount of acid, yet one corrodes steel and the other barely stains it. Why?',
    beats: [
      { to: 0.26, say: 'At the same 0.10 M concentration, hydrochloric acid donated every proton while acetic acid donated only a few: pH 1.00 against 2.88.' },
      { to: 0.54, say: 'Diluting acetic acid makes a larger share of it ionize: 3 of 200 molecules at 0.10 M, 8 at 0.010 M and 25 at 0.0010 M.' },
      { to: 0.76, say: '$\\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}$ equals the same constant $K_a$ in every flask, at every concentration.' },
      { to: 0.94, say: 'For any acid and its conjugate base, $K_a \\times K_b = 1.0 \\times 10^{-14}$, so a larger $K_a$ always means a smaller $K_b$.' }
    ],
    pin: 'The harsh tank holds a strong acid (ionizes completely); weak acids ionize only partly.'
  },
  'unit09/q6-titrate': {
    scene: 'titration-curves',
    role: 'Station Fix',
    mystery: 'An indicator only flashes at the end of a titration. How does the pH change along the whole curve?',
    beats: [
      { to: 0.2, say: 'The pH climbs slowly while $\\ce{H3O+}$ is left, then jumps when the last of it is gone. That jump marks the equivalence point.' },
      { to: 0.4, say: 'Acetic acid needed the same volume, but its flask read 8.72 at the jump, because acetate takes $\\ce{H+}$ from water and makes $\\ce{OH-}$.' },
      { to: 0.6, say: 'Halfway to the jump, acetic acid and acetate are equal, so the pH equals the $\\text{p}K_a$. That lets a curve reveal an unknown $K_a$.' },
      { to: 0.8, say: 'Sulfurous acid is polyprotic, so it gives up one $\\ce{H+}$ and then a second, making two jumps on its curve.' },
      { to: 0.95, say: 'Ammonia is a base, so adding acid makes its curve fall below 7, because $\\ce{NH4+}$ gives $\\ce{H+}$ to water.' }
    ],
    pin: 'A titration curve maps equivalence, pKa halfway, and which indicator fits the jump.'
  },
  'unit09/q4-structure': {
    scene: 'race-pairs',
    role: 'Direct Clue',
    mystery: 'Different acid molecules do very different damage to metal. What in their shape makes one stronger?',
    beats: [
      { to: 0.28, say: 'From $\\ce{HF}$ to $\\ce{HCl}$ to $\\ce{HBr}$ the halogen gets bigger, so its bond to H weakens and the larger ion holds charge better.' },
      { to: 0.54, say: 'From $\\ce{CH4}$ to $\\ce{HF}$ the atom holding H is more electronegative, so it holds the negative charge better after the proton leaves.' },
      { to: 0.78, say: 'In $\\ce{ClO-}$ one oxygen carries the charge, but in $\\ce{ClO4-}$ four oxygens share it, so $\\ce{HClO4}$ is far stronger.' },
      { to: 0.94, say: 'Acetate shares its charge between two oxygens by resonance, whereas ethanol keeps it on one, so acetic acid is stronger.' }
    ],
    pin: 'The faster acid is stronger: its conjugate base holds the negative charge better.'
  },
  'unit09/q5-salts': {
    scene: 'salt-reads',
    role: 'Station Fix',
    mystery: 'Someone neutralized the worst waste tank and called it done. Is the water left behind actually safe?',
    beats: [
      { to: 0.32, say: 'With acid and base used up, $\\ce{NaCl}$ read 7.00, while sodium acetate read 8.72 and $\\ce{NH4Cl}$ read 5.28 because their ions react with water.' },
      { to: 0.64, say: 'Ions from strong acids and bases leave water alone, while ions from weak acids make water basic and weak-base ions make it acidic.' },
      { to: 0.94, say: 'When one reactant runs out first, the leftover sets the pH. Two $\\ce{OH-}$ used up only two of three $\\ce{H3O+}$, leaving pH 1.70.' }
    ],
    pin: 'Not always: it is neutral only if both were strong and neither was left over.'
  },
  /* ---- Verdigris: the Fifth called the marsh water acid and measured nothing ---- */
  'unit09/q10-polyprotic': {
    scene: 'proton-by-proton',
    role: 'Station Fix',
    mystery: "Three drums of phosphate lost their labels, and an eye rinse needs the right two. Which form of it is which?",
    beats: [
      { to: 0.32, say: "Phosphoric acid gives up its protons one at a time. As the pH passes each pKa, one form gives way to the next." },
      { to: 0.64, say: "With two acids in one flask, the base takes the strong acid first. The curve jumps once for each of them." },
      { to: 0.95, say: "Thin an acid far enough and its pH settles just under 7. Water brings ions of its own, so an acid never turns basic." }
    ],
    pin: "The pH shows which form of phosphate is in a drum: each pKa is a border."
  },
  'unit09/q11-solids': {
    scene: 'acid-lets-go',
    role: 'Station Fix',
    mystery: "Acid cleared the crust from one pipe and did nothing in the next. What decides whether a solid dissolves?",
    beats: [
      { to: 0.32, say: "Fluoride comes from a weak acid, so acid takes it away and more of the solid dissolves. Iodide comes from a strong acid and stays as it is." },
      { to: 0.64, say: "The pH controls how much sulfide a metal can find. Between two pH values, zinc leaves as a solid and iron stays behind." },
      { to: 0.95, say: "Zinc hydroxide dissolves in acid and again in strong base, where hydroxide holds the zinc. In between, most of it is a white solid." }
    ],
    pin: "Acid dissolves a crust only if the crust holds the ion of a weak acid."
  },
  'unit09/boss-leach': {
    scene: 'leach-open',
    role: 'Boss Payoff',
    mystery: 'Every tank here is stamped "acid" with no real measurement. What is actually inside each tank?',
    beats: [
      { to: 0.20, say: 'The first tank was neutral. At 60 °C, water with equal $\\ce{H3O+}$ and $\\ce{OH-}$ reads pH 6.51, not 7.' },
      { to: 0.40, say: 'The second tank held weak acids. The one with the most $\\ce{H3O+}$ had the lowest pH, and that depends on both the concentration and the share ionized.' },
      { to: 0.60, say: 'The third tank held salts. $\\ce{NH4+}$ gives $\\ce{H+}$ to water and makes it acidic, while $\\ce{CO3^{2-}}$ takes $\\ce{H+}$ from water and makes it basic.' },
      { to: 0.80, say: 'The fourth tank was ammonia, a base. Methyl red changes color where its pH drops, which is below 7 because $\\ce{NH4+}$ is left.' },
      { to: 0.94, say: 'The last was a buffer. With 3 ammonia for every ammonium it holds pH 9.73, so it is basic too.' }
    ],
    pin: 'Only one tank held just acid; the others held water, salts, a base and a buffer.'
  },
  /* ---- Teeter: is a pan the Fifth calls finished really finished? ---- */
  'unit08/q9-slope': {
    scene: 'heat-from-a-line',
    role: 'Station Fix',
    mystery: "The wall needs fresh lime, and the kiln has gone cold. How hot must it be before the stone turns to lime?",
    beats: [
      { to: 0.3, say: "ΔG changes as a reaction runs. It is negative while Q is below K, zero at equilibrium, and positive past it." },
      { to: 0.62, say: "Measure K at a few temperatures and plot ln K against 1/T. The slope gives ΔH° and the intercept gives ΔS°." },
      { to: 0.95, say: "For limestone, ΔG° falls as it gets hotter and reaches zero at 1111 K. There K is 1, and the gas can leave the stone." }
    ],
    pin: "Above 1111 K the limestone lets go of its gas, so the wall gets its lime."
  },
  'unit08/q10-pressure': {
    scene: 'split-gas',
    role: 'Station Fix',
    mystery: "A sealed gas tank gained pressure overnight with its valve shut. Where did the extra gas come from?",
    beats: [
      { to: 0.3, say: "One gas molecule can split into two. In a sealed tank that raises the pressure, and the rise tells how much has split." },
      { to: 0.62, say: "Add argon to a tank with fixed walls and nothing shifts. Add it under a piston and the gases spread out, so more of the first one splits." },
      { to: 0.95, say: "While some solid is left, the gas over it keeps one pressure at any volume. Once the solid is gone, the pressure falls." }
    ],
    pin: "Some of the gas split in two, and that raised the pressure behind a shut valve."
  },
  'unit08/q11-select': {
    scene: 'first-to-fall',
    role: 'Station Fix',
    mystery: "One bag of salt went in and two solids came down together. How can just one of them be made to fall?",
    beats: [
      { to: 0.3, say: "Two ions share one partner. The solid that needs less of it falls first, and almost all of it is out before the second one starts." },
      { to: 0.6, say: "Ammonia holds silver ions so well that hardly any stay free. That lets some silver solids dissolve and leaves others alone." },
      { to: 0.95, say: "Chloride brings silver down, and a lot of chloride lifts it back up. In between there is a point where the least silver stays dissolved." }
    ],
    pin: "Add the salt slowly and the first solid is nearly pure before the second begins."
  },
  'unit08/boss-tipper': {
    scene: 'tipper-open',
    role: 'Boss Payoff',
    mystery: 'These ponds look abandoned on top, yet they never stop producing salt. What is really happening?',
    beats: [
      { to: 0.25, say: 'On every test vessel, the ratio Q compared to K showed which way the mixture would move.' },
      { to: 0.5, say: 'As the mixture settled, Q reached K and the amounts leveled off, even when the two sides held different amounts.' },
      { to: 0.76, say: 'Behind the Tipper sits the Fifth Guild\'s final pond. Started from butane alone or isobutane alone, a reversible vessel settles to the same ratio.' },
      { to: 0.94, say: 'Its particles keep reacting in both directions at equal rates, and a drain pump pulling product out keeps it making more.' }
    ],
    pin: 'A pond that looks still can run both ways; a drain pump keeps it making product.'
  },
  'unit08/q4-properties': {
    scene: 'k-rewrite',
    role: 'Direct Clue',
    mystery: 'When you flip, double, or combine a balanced chemical equation, how does its settled ratio change?',
    beats: [
      { to: 0.3, say: 'Flip a reaction around and the same settled vessel gives 1 over the old K. The constant depends on how the equation is written.' },
      { to: 0.58, say: 'Double every coefficient in the equation and K gets squared, because every amount in the ratio is raised to the power of two.' },
      { to: 0.92, say: 'When two reactions add up to a third, the shared substance cancels and their K values multiply. Combine flipping and doubling one step at a time.' }
    ],
    pin: 'Flipping inverts K, doubling squares K, and adding reactions multiplies their K values.'
  },
  'unit08/q5-ice': {
    scene: 'ice-bars',
    role: 'Direct Clue',
    mystery: 'A sealed tank starts with known amounts and settles over time. How much product ends up inside?',
    beats: [
      { to: 0.32, say: 'In an ICE table, each substance changes by x times its coefficient, so HI rises twice as much as H₂ falls.' },
      { to: 0.64, say: 'With a small K, very little reactant turns into product. K is a ratio of equilibrium amounts, not a fixed percentage.' },
      { to: 0.94, say: 'When the starting concentration is very small, a larger fraction reacts, so the small-x shortcut fails (over 5%) and you need the full equation.' }
    ],
    pin: 'Tracking initial, change, and equilibrium amounts shows how much product each settled vessel holds.'
  },
  'unit08/q1-both': {
    scene: 'pan-both-ways',
    role: 'Direct Clue',
    mystery: 'This salt pond looks completely still and dead on top. Is anything still reacting inside?',
    beats: [
      { to: 0.3, say: 'Start a vessel with only butane and the amounts level off with some butane still left. The flat graph looks like the reaction stopped.' },
      { to: 0.66, say: 'Star a few particles and they keep switching between butane and isobutane at about the same rate. That steady two-way traffic is dynamic equilibrium.' },
      { to: 0.9, say: 'Start from isobutane alone and the vessel settles at about the same amounts, because a reversible reaction reaches balance from either side.' }
    ],
    pin: 'Yes. A pond that looks still can keep reacting both ways at equal rates.'
  },
  'unit08/q6-lean': {
    scene: 'lean-push',
    role: 'Direct Clue',
    mystery: 'Every quiet salt pond stopped except the one with a drain pump. Why does that one keep making salt?',
    beats: [
      { to: 0.25, say: 'Add H₂ to a settled vessel and Q drops below K, so the reaction uses up N₂ and makes more NH₃ until Q returns to K.' },
      { to: 0.48, say: 'Compress the vessel and Q drops below K again, shifting the reaction to make more NH₃ and fewer total gas molecules.' },
      { to: 0.68, say: 'Add inert argon and total pressure rises, but the amount of each reacting gas stays the same, so Q stays on K.' },
      { to: 0.88, say: 'Only temperature changes K itself. Removing NH₃ lowers Q below K, so the vessel keeps making more NH₃.' }
    ],
    pin: 'The drain pump keeps removing product, lowering Q below K so the pond keeps making more.'
  },
  'unit08/q2-k': {
    scene: 'ratio-holds',
    role: 'Direct Clue',
    mystery: 'Three sealed vessels started with very different amounts. What do they share once each one settles?',
    beats: [
      { to: 0.33, say: 'Three vessels of butane and isobutane started with different amounts and finished with different amounts, yet isobutane over butane matched on all three.' },
      { to: 0.68, say: 'Two HI molecules must collide to react back, so HI squared divided by H₂ times I₂ matches on every vessel.' },
      { to: 0.92, say: 'That fixed ratio is K. A large K means mostly products at equilibrium, and a small K means mostly reactants.' }
    ],
    pin: 'Every vessel of the same reaction settles to the same product-to-reactant ratio, K.'
  },
  'unit08/q3-q': {
    scene: 'needle-to-k',
    role: 'Direct Clue',
    mystery: 'A fresh salt solution was added to a vessel. Which way will it react next?',
    beats: [
      { to: 0.33, say: 'A mixture with too much isobutane has a current ratio Q above K, so it shifts toward butane until Q drops to K.' },
      { to: 0.66, say: 'For K = 2.0, equal amounts give Q = 1.0, below K, so the vessel shifts toward isobutane. The ratio, not which side has more moles, sets the direction.' },
      { to: 0.92, say: 'When Q already equals K, nothing shifts. With Q below K a reaction makes products; with Q above K it makes reactants.' }
    ],
    pin: 'Comparing the current ratio Q to K shows which way the tank mix will move.'
  },
  'unit08/q8-free': {
    scene: 'free-k',
    role: 'Direct Clue',
    mystery: 'Some reactions stop with mostly reactants while others make mostly product. What explains the difference?',
    beats: [
      { to: 0.26, say: 'Settle three vessels and the more negative ΔG° is, the more product each holds. Even a vessel with positive ΔG° holds a little product.' },
      { to: 0.52, say: 'Graphing product against ΔG° gives one smooth curve: ΔG° = 0 means K = 1 (equal amounts), and negative ΔG° means K > 1.' },
      { to: 0.76, say: 'A salt can dissolve even while cooling the water: ΔG = ΔH − TΔS turns negative whenever entropy (TΔS) outweighs the heat absorbed (ΔH).' },
      { to: 0.92, say: 'Pair a reaction that cannot run alone with one that can, and their ΔG° values add. When the sum is negative, the coupled pair runs.' }
    ],
    pin: 'Free energy ΔG° sets K; coupling a positive-ΔG° step with a negative one makes it run.'
  },
  'unit08/q7-dissolve': {
    scene: 'solubility-trade',
    role: 'Station Fix',
    mystery: 'Hard white crust keeps choking the water pipes. How can we pull it out before it clogs them?',
    beats: [
      { to: 0.26, say: 'Add solid CaF₂ to water and the ion meters rise, until adding more changes nothing. The water is saturated, and extra solid stays on the bottom.' },
      { to: 0.5, say: 'Even then, ions keep leaving the solid and returning at about the same rate. That balance is why Ksp, the product of ion concentrations, stays fixed.' },
      { to: 0.76, say: 'Ksp alone does not rank solubility across different formulas. Ag₂CrO₄ has a smaller Ksp yet dissolves more: 6.5 × 10⁻⁵ mol/L vs 1.3 × 10⁻⁵ mol/L for AgCl.' },
      { to: 0.94, say: 'Adding a common ion lowers solubility: with 0.10 mol/L sulfate already present, dissolved BaSO₄ drops from 1.0 × 10⁻⁵ to 1.1 × 10⁻⁹ mol/L.' }
    ],
    pin: 'Adding a common ion raises Q above Ksp, forcing scale to precipitate before the pipes.'
  },
  /* ---- Tallow: did the Fifth Guild turn salt into gold? ---- */
  'unit01/q1-grain': {
    scene: 'grain-resolve',
    role: 'Direct Clue',
    mystery: 'Dark grit appeared mixed through pure white salt in a broken bin. What is this sample really made of?',
    beats: [
      { to: 0.22, say: 'Zoom in on the sample from Tallow\'s raided salt bin and it stops being smooth. Matter is made of tiny atoms.' },
      { to: 0.46, say: 'A substance made of one kind of atom is an element. Different atoms sitting together without joining make a mixture.' },
      { to: 0.70, say: 'Atoms that are joined make a molecule. The bonds in a molecule can break, but a single atom never splits.' },
      { to: 0.90, say: 'Join different atoms and you get a compound, like Tallow\'s salt. None of this explains how a heavy chunk showed up in the bin.' }
    ],
    pin: 'The sample is pure salt with a separate heavy substance mixed in, not bonded.'
  },
  'unit01/q2-core': {
    scene: 'beam-foil',
    role: 'Direct Clue',
    mystery: 'Rumors say the Fifth Guild turned white salt into gold. What decides which element an atom really is?',
    beats: [
      { to: 0.24, say: 'Fire a beam at a thin foil and nearly every fast positive particle passes straight through. An atom is mostly empty space, with a tiny dense center, the nucleus.' },
      { to: 0.50, say: 'The nucleus holds protons, each +1, and neutrons, which carry no charge. The electrons, each -1, sit far outside it in shells.' },
      { to: 0.74, say: 'The protons decide which element an atom is. The electrons in the outer shell, the valence electrons, decide how it reacts.' },
      { to: 0.90, say: 'To turn salt into gold, the Fifth Guild would have to change the protons in the nucleus. Ordinary chemistry cannot reach that deep.' }
    ],
    pin: 'Its proton count. Ordinary chemistry cannot change protons, so salt stays salt.'
  },
  'unit01/q3-catalogue': {
    scene: 'chart-fill',
    role: 'Direct Clue',
    mystery: 'Dozens of different elements turned up in the records. Is there a pattern that helps us predict how they behave?',
    beats: [
      { to: 0.24, say: 'Line up atoms by their proton count, the atomic number, and their properties repeat in a steady pattern: the periodic table.' },
      { to: 0.48, say: 'Each row, or period, ends when a shell fills up. Each column, or group, shares the same outer-shell count and behaves alike.' },
      { to: 0.74, say: 'Metals on the left give up electrons, and nonmetals on the right take them. Noble gases on the far right have full shells and rarely react.' },
      { to: 0.90, say: 'That is why salt pairs sodium with chlorine: one gives an electron and one takes it. With this chart we can check any shipping log.' }
    ],
    pin: 'Grouping elements by proton count builds the periodic table, where properties repeat in patterns.'
  },
  'unit01/q4-ledger': {
    scene: 'three-numbers',
    role: 'Direct Clue',
    mystery: 'Someone scraped the label right off this heavy tank. How can we tell what is inside without a label?',
    beats: [
      { to: 0.24, say: 'Three numbers describe any atom: its protons, its neutrons and its charge. Protons plus neutrons is the mass number.' },
      { to: 0.48, say: 'Change the protons and it is a different element. Change only the neutrons and it is an isotope, which behaves exactly the same.' },
      { to: 0.74, say: 'Remove electrons and the atom is a cation; add some and it is an anion. One $\\ce{Mg^{2+}}$ and two $\\ce{Cl-}$ cancel to zero, forming $\\ce{MgCl2}$.' },
      { to: 0.90, say: 'A label can claim anything, but the counts cannot be argued with. I will run the unlabeled salt tanks through the same check.' }
    ],
    pin: 'Neutrons change an atom\'s mass, not its element: the tank still holds sodium chloride.'
  },
  'unit01/q5-assay': {
    scene: 'balance-bins',
    role: 'Direct Clue',
    mystery: 'People worry the Fifth Guild replaced normal chlorine in the salt with something else. Did its atoms change?',
    beats: [
      { to: 0.24, say: 'A real sample of an element is a mixture of isotopes, in proportions that are fixed. Here, three chlorine atoms in four are chlorine-35.' },
      { to: 0.50, say: 'The listed mass is an average over that mixture, weighted by how common each isotope is, so it leans toward the common one.' },
      { to: 0.74, say: 'Any single atom has a whole-number mass, but an average rarely does. The decimal tells you how the mix sits: 35.5 is nearer 35 than 37.' },
      { to: 0.90, say: 'Natural chlorine always balances at 35.5, because three quarters of its atoms have mass 35 and one quarter have mass 37.' }
    ],
    pin: 'No. Its chlorine averages 35.5, the same as natural chlorine.'
  },
  'unit01/q6-weigh': {
    scene: 'scale-count',
    role: 'Station Fix',
    mystery: 'These sealed salt drums feel much lighter than before. How can we count what is inside without opening them?',
    beats: [
      { to: 0.24, say: 'Nobody can count atoms directly, so we measure their mass. Atoms of one element share the same mass, so equal masses hold equal numbers.' },
      { to: 0.50, say: 'The listed mass of a substance, in grams, is one mole of it. One mole always holds $6.02 \\times 10^{23}$ atoms or molecules, whatever it is made of.' },
      { to: 0.76, say: 'If there are 72 grams of water and each mole has a mass of 18 grams, then there are 4 moles of water.' },
      { to: 0.90, say: 'So a sealed drum can be counted without opening it, and nothing in the stores can hide inside one. The sealed drums on the dock are next.' }
    ],
    pin: 'Measuring a sealed sample\'s mass gives its moles, so we can count what is inside.'
  },
  /* ---- Ligar (2026-10-23 rollout): the blast at the rescue pass, and what held the rock together ---- */
  'unit03/q1-joins': {
    scene: 'bond-pairs',
    role: 'Station Fix',
    mystery: 'Some broken rock crumbles in your hand while other rock will not chip. Why does it hold together differently?',
    beats: [
      { to: 0.25, say: 'Two atoms form a chemical bond when coming together lowers their energy, because each nucleus attracts both electrons. Atoms with full outer shells (2 in the first shell, 8 in the next) do not bond.' },
      { to: 0.55, say: 'When electronegativities differ greatly, one atom takes electrons and the oppositely charged ions attract in an ionic bond. When electronegativities are similar, atoms share electron pairs in a covalent bond.' },
      { to: 0.85, say: 'Ionic bonds between attracting ions hold solids together much more strongly than separate covalent molecules. Next, we test how those different bonds shape whole solid blocks.' }
    ],
    pin: 'Ionic bonds hold far more strongly than separate covalent molecules, explaining the mixed rubble.'
  },
  'unit03/q2-lattice': {
    scene: 'liner-heat',
    role: 'Station Fix',
    mystery: 'A tunnel support must survive extreme heat without carrying electricity. What kind of solid can do both?',
    beats: [
      { to: 0.25, say: 'Molecular solids are held together by weak forces between molecules, so they melt at low temperatures and never conduct electricity.' },
      { to: 0.5, say: 'Ionic solids lock ions in a rigid lattice, so they melt at high temperatures, shatter when a layer shifts, and conduct only when melted.' },
      { to: 0.75, say: 'Metals have free-moving outer electrons, so they conduct electricity cold and bend easily unless alloy atoms block the rows.' },
      { to: 0.95, say: 'Covalent networks are bonded all the way through, so they survive $900^\\circ\\text{C}$ and carry no current. Next, we measure how much energy breaks a single bond.' }
    ],
    pin: 'A covalent network survives the heat and carries no current.'
  },
  'unit03/q3-distance': {
    scene: 'well-depth',
    role: 'Direct Clue',
    mystery: 'Solid rock here was sliced as smooth as glass. How much energy does it take to pull bonded atoms apart?',
    beats: [
      { to: 0.4, say: 'Two atoms settle where attraction and repulsion balance, at the lowest point of their potential energy curve. That distance is the bond length, and its depth below zero is the bond energy.' },
      { to: 0.65, say: 'Sharing more electron pairs (higher bond order) and having smaller atoms with fewer shells both pull bonded nuclei closer and deepen the energy well.' },
      { to: 0.85, say: 'For ionic solids, Coulomb\'s law says larger ion charges and shorter center-to-center distances give higher lattice energy. Next, we map where every outer-shell electron sits inside a molecule.' }
    ],
    pin: 'Stronger bonds hold atoms closer and require enormous energy to pull apart.'
  },
  'unit03/q4-dots': {
    scene: 'lewis-count',
    role: 'Station Fix',
    mystery: 'Carbon dioxide is leaking out of a fresh crack in the rock. How do its atoms share electrons?',
    beats: [
      { to: 0.26, say: 'Count valence electrons from the periodic table columns first, adjusting for any overall ion charge. Carbon brings 4 and each oxygen brings 6, giving 16 electrons for $\\ce{CO2}$.' },
      { to: 0.48, say: 'Two single bonds use 4 electrons, and filling each oxygen to 8 with lone pairs uses the remaining 12.' },
      { to: 0.72, say: 'Because carbon still has only 4 electrons, each oxygen shares a lone pair to form a double bond ($\\ce{O=C=O}$), giving every atom 8.' },
      { to: 0.92, say: 'Some molecules break the octet rule: $\\ce{BF3}$ stops at 6, period 3+ atoms like $\\ce{SF4}$ hold more than 8, and odd counts leave a free radical. Next, we test what happens when two valid drawings exist.' }
    ],
    pin: 'Carbon dioxide is $\\ce{O=C=O}$, with each oxygen sharing two pairs so every atom has 8.'
  },
  'unit03/q5-resonance': {
    scene: 'resonance-hybrid',
    role: 'Direct Clue',
    mystery: 'On paper a molecule has one short bond and one long bond, yet measurements show both match. Why?',
    beats: [
      { to: 0.28, say: 'Ozone can be drawn with a double bond on the left and a single bond on the right, or the other way round. Either drawing predicts one short bond and one long one.' },
      { to: 0.52, say: 'Yet both bonds measure $128\\text{ pm}$, halfway between single and double (bond order $1.5$). The molecule is not flipping between drawings.' },
      { to: 0.78, say: 'It is one steady average of the drawings, with each outer oxygen carrying a formal charge of $-\\frac{1}{2}$ and shared pairs spread evenly across equal bonds.' },
      { to: 0.92, say: 'When candidate structures differ, the more stable one keeps formal charges closest to zero and puts negative charge on the more electronegative atom. Next, we turn flat drawings into 3D shapes.' }
    ],
    pin: 'Shared electrons spread evenly across equal bonds, making one real average structure.'
  },
  'unit03/q6-shape': {
    scene: 'domain-shapes',
    role: 'Direct Clue',
    mystery: 'Two gases have the same number of atoms, yet they act completely differently. How do they arrange in 3D space?',
    beats: [
      { to: 0.27, say: 'Electron domains repel to spread as far apart as possible. Two domains are linear ($180^\\circ$), three are trigonal planar ($120^\\circ$), and four leave the flat plane into a tetrahedron ($109.5^\\circ$).' },
      { to: 0.5, say: 'A lone pair spreads wider than a bond and repels more strongly, narrowing four-domain shapes to trigonal pyramidal ($107^\\circ$) and bent ($104.5^\\circ$).' },
      { to: 0.76, say: 'Five and six domains add trigonal bipyramidal and octahedral shapes, placing lone pairs where they have the most space. Next, 3D shape decides whether a molecule has a positive side and a negative side.' }
    ],
    pin: 'Electron domains repel in 3D, setting each molecule\'s true shape and bond angle.'
  },
  'unit03/q8-hybrid': {
    scene: 'hybrid-mix',
    role: 'Direct Clue',
    mystery: 'A single bond twists freely, yet a double bond snaps if you twist it. What locks it in place?',
    beats: [
      { to: 0.26, say: 'Carbon\'s unmixed $2s$ and $2p$ orbitals form only two bonds at $90^\\circ$, which does not match tetrahedral methane.' },
      { to: 0.5, say: 'Mixing orbitals gives one identical hybrid orbital per electron domain: $sp^3$ for four, $sp^2$ for three (with 1 leftover $p$), and $sp$ for two (with 2 leftover $p$).' },
      { to: 0.76, say: 'A double bond combines one head-on sigma bond with one side-by-side pi bond from the leftover $p$ orbitals.' },
      { to: 0.92, say: 'A single sigma bond rotates freely, while twisting a double bond breaks its pi overlap. Next, we test a property of $\\ce{O2}$ that even Lewis structures miss.' }
    ],
    pin: 'Mixed orbitals form head-on sigma bonds and side-by-side pi bonds that lock double bonds.'
  },
  'unit03/q7-polarity': {
    scene: 'field-swing',
    role: 'Station Fix',
    mystery: 'Some leaking gases cling to charged metal tools while others drift straight past. Why do only some cling?',
    beats: [
      { to: 0.25, say: 'Unequal sharing across an electronegativity difference gives partial charges ($\\delta^-, \\delta^+$) and a bond dipole.' },
      { to: 0.8, say: '3D shape decides whether the whole molecule is polar: bent $\\ce{H2O}$ turned in the electric field, while linear $\\ce{CO2}$ stayed straight because its two equal opposite dipoles canceled.' },
      { to: 0.9, say: 'Comparing a bond\'s measured dipole with a full-transfer dipole gives percent ionic character ($18\\%$ for $\\ce{HCl}$). Next, we look at the atomic orbitals behind these bonds.' }
    ],
    pin: 'Polar gases cling to charged gear, and nonpolar gases drift past.'
  },
  'unit03/q9-orbitals': {
    scene: 'magnet-pull',
    role: 'Station Fix',
    mystery: 'This sealed pipe should carry breathable air. How can a simple magnet tell whether oxygen is inside?',
    beats: [
      { to: 0.25, say: 'When two atoms meet, their orbitals combine into molecular orbitals. Same wave signs add between nuclei to make a lower-energy bonding orbital; opposite signs cancel at a node to make a higher-energy antibonding orbital.' },
      { to: 0.5, say: 'Electrons fill from lowest energy up, giving bond order $\\frac{\\text{bonding } e^- - \\text{antibonding } e^-}{2}$, and placing one electron in each equal-energy orbital before pairing.' },
      { to: 0.75, say: 'That leaves two unpaired electrons in $\\ce{O2}$ ($\\pi^*_{2p}$) and in $\\ce{B2}$ ($\\pi_{2p}$ below $\\sigma_{2p}$), explaining why both are paramagnetic. Ligar\'s final guard waits ahead.' }
    ],
    pin: 'Oxygen is attracted to a magnet and nitrogen is not, because $\\ce{O2}$ has two unpaired electrons.'
  },
  'unit03/q10-angles': {
    scene: 'hidden-ions',
    role: 'Station Fix',
    mystery: "A drum sold as simple molecules would not melt like them. What are the pieces in the solid?",
    beats: [
      { to: 0.3, say: "With nothing left on nitrogen, its two oxygens stand opposite each other. One electron narrows the angle, and a lone pair narrows it more." },
      { to: 0.6, say: "Fluorine holds the bonding pairs far from nitrogen, where they crowd each other less. So the lone pair closes the angle further than in ammonia." },
      { to: 0.95, say: "In the solid, one unit gives a chloride ion to the next. Four chlorines stay on one phosphorus, and the other holds six." }
    ],
    pin: "The solid is made of ions: one phosphorus with four chlorines, and one with six."
  },
  'unit03/q11-deficient': {
    scene: 'shared-by-three',
    role: 'Station Fix',
    mystery: "Two gas lines leak near each other, and a white solid grows between them. What joins the two gases?",
    beats: [
      { to: 0.3, say: "Boron trifluoride has an empty orbital, and ammonia has a lone pair to put in it. The two gases join into one white solid." },
      { to: 0.64, say: "Diborane has too few electrons for a pair in every link. Each bridge spreads one pair over three atoms, so a link there is half a bond." },
      { to: 0.95, say: "Aluminum chloride is short of electrons too, but its chlorines have pairs to spare. Each bridge in the vapor is two whole bonds." }
    ],
    pin: "Ammonia put its lone pair in boron's empty orbital, and the two gases became a solid."
  },
  'unit03/q12-unlike': {
    scene: 'whose-pair',
    role: 'Station Fix',
    mystery: "A gas with no color carries nickel out of an air filter. Which end of its molecule takes hold of the metal?",
    beats: [
      { to: 0.32, say: "Oxygen holds its electrons lower in energy than carbon does. The bonding level lies near oxygen's, so that pair spends most of its time there." },
      { to: 0.64, say: "Count the bonding electrons, take away the antibonding ones, and halve it. Carbon monoxide gets 3, and nitric oxide gets stronger when it loses an electron." },
      { to: 0.95, say: "The highest filled orbital of carbon monoxide is mostly carbon's, and it points outward. So carbon is the end that bonds to nickel." }
    ],
    pin: "Carbon monoxide took the nickel, and it held on by its carbon end."
  },
  'unit03/q13-cells': {
    scene: 'cell-count',
    role: 'Station Fix',
    mystery: "Three metal bars lost their tags and look alike. How can X-rays tell which metal is which?",
    beats: [
      { to: 0.32, say: "A cell owns an eighth of each corner atom and half of each atom on a face. For copper that makes four atoms in all." },
      { to: 0.64, say: "Copper atoms touch along the diagonal of a face, and that line is four radii long. So the edge of the cell gives the size of the atom." },
      { to: 0.95, say: "X-rays measure the edge of a cell, and the kind of cell tells how many atoms are in it. Mass over volume is then the density." }
    ],
    pin: "The cell gave each bar a density, and the density gave it a name."
  },
  'unit03/q14-ionic': {
    scene: 'holes-filled',
    role: 'Station Fix',
    mystery: "A crystal that floated over a magnet has lost its formula. Can the picture of its cell give it back?",
    beats: [
      { to: 0.32, say: "A small cation fits between four anions, a larger one between six, and the largest between eight. Its size against the anion's decides." },
      { to: 0.64, say: "Count the ions in a cell by their shares, as you did the metal atoms. In table salt that gives four of each, so the formula is one to one." },
      { to: 0.95, say: "A corner counts an eighth, a face a half, and the middle counts one. That gives one magnesium, one carbon and three nickels." }
    ],
    pin: "The cell held one magnesium, one carbon and three nickels: a formula with no chemistry done."
  },
  'unit03/boss-warden': {
    scene: 'warden-cut',
    role: 'Boss Payoff',
    mystery: 'Solid dark rock was melted glass-smooth along the wall. What could produce that much heat?',
    beats: [
      { to: 0.25, say: 'Testing lattice energy, triple bonding, 3D bond angles, polarity, and magnetism took the Basalt Warden apart phase by phase.' },
      { to: 0.5, say: 'The warden crumbled back into ordinary rock, revealing a quarry slab sliced completely smooth through every crystal bond.' },
      { to: 0.75, say: 'No normal torch gets hot enough to melt solid volcanic rock like glass. We logged the slab in the Case File.' }
    ],
    pin: 'No normal torch could cut volcanic rock like that. The Fifth has extreme heat.'
  },

  'unit01/boss-hopper': {
    scene: 'hopper-fall',
    role: 'Boss Payoff',
    mystery: 'The salt bin held only pure salt, yet heavy gray metal turned up inside. What is it?',
    beats: [
      { to: 0.26, say: 'Using everything from the refinery benches, we broke the Hopper down and shut off its sorting chute.' },
      { to: 0.50, say: 'The machine collapsed into cold metal, leaving behind a heavy gray lump that nobody on Tallow mined.' },
      { to: 0.74, say: 'Tests show it is bismuth. Salt holds only sodium and chlorine, so ordinary chemistry could never create bismuth here.' },
      { to: 0.90, say: 'The metal chunk goes into the Case File. Next, Lanternfall\'s dark towers await.' }
    ],
    pin: 'It is bismuth, a heavy metal that ordinary chemistry cannot make from salt.'
  },

  /* ---- Bellows: gas pressure, gas laws, ideal gas law, mixtures, speed/effusion, real gases, and the Compressor ---- */
  'unit04/q1-knocks': {
    scene: 'gauge-walls',
    role: 'Station Fix',
    mystery: 'A sealed tank\'s meter keeps climbing even though no gas was added. What is happening inside?',
    beats: [
      { to: 0.25, say: 'Pressure meters on the roof, side wall, and floor of a sealed box all read the same because gas particles collide equally with every wall.' },
      { to: 0.5, say: 'Heating spreads particle speeds higher and cools them toward absolute zero ($-273\\,^\\circ\\text{C}$, or $0\\text{ K}$), where the kelvin scale begins.' },
      { to: 0.75, say: 'Temperature measures average kinetic energy, while compressing a gas at fixed temperature raises wall collisions and pressure ($P_1 V_1 = P_2 V_2$).' }
    ],
    pin: 'Particles hitting tank walls cause pressure; heat makes them hit harder and faster.'
  },
  'unit04/q2-laws': {
    scene: 'cold-tank',
    role: 'Direct Clue',
    mystery: 'This sealed tank sat in freezing wind all night, yet its pressure never fell. What should the cold have done?',
    beats: [
      { to: 0.25, say: 'At constant pressure, gas volume scales directly with kelvin temperature (Charles\'s law), and at constant volume, pressure does too (Gay-Lussac\'s law).' },
      { to: 0.5, say: 'Cool a sealed tank from $293\\text{ K}$ to $243\\text{ K}$ and its kelvin temperature drops by about a sixth ($17\\%$), so its pressure drops by about a sixth too.' },
      { to: 0.75, say: 'Combining Boyle\'s, Charles\'s, and Gay-Lussac\'s laws lets volume and temperature changes multiply together ($\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}$).' }
    ],
    pin: 'Cold drops a sealed tank\'s pressure; steady pressure means something inside makes heat.'
  },
  'unit04/q3-ideal': {
    scene: 'equal-rooms',
    role: 'Station Fix',
    mystery: 'Opening a pressurized tank could make it burst. How can we find how much gas is inside from outside?',
    beats: [
      { to: 0.25, say: 'At the same temperature and pressure, a gas\'s volume depends on how many moles of particles it holds, not which gas it is.' },
      { to: 0.5, say: 'One mole of helium and one mole of carbon dioxide fill the same volume ($22.4\\text{ L}$ at $0\\,^\\circ\\text{C}$ and $1\\text{ atm}$), even though each carbon dioxide molecule is eleven times heavier.' },
      { to: 0.75, say: 'Putting all four laws together gives $PV = nRT$, so pressure, volume, and kelvin temperature reveal the moles inside without opening the tank.' }
    ],
    pin: 'Finding the pressure, volume, and kelvin temperature gives the moles of gas without opening the tank.'
  },
  'unit04/q4-mixtures': {
    scene: 'mix-share',
    role: 'Direct Clue',
    mystery: 'A second gas leaked into a sealed tank and pressure jumped. How much pressure comes from each gas?',
    beats: [
      { to: 0.25, say: 'Each gas in a mixture keeps the same pressure it would have alone, and the total pressure is the sum of those partial pressures.' },
      { to: 0.5, say: 'Each gas\'s share of the total pressure equals its mole fraction (its moles divided by total moles), not its mass in grams.' },
      { to: 0.75, say: 'When a gas is collected over water, subtracting the water vapor pressure leaves the pressure of the dry gas alone.' }
    ],
    pin: 'Each gas adds its own partial pressure: its mole fraction times the total.'
  },
  'unit04/q5-speed': {
    scene: 'leak-race',
    role: 'Direct Clue',
    mystery: 'Invisible gas is hissing out of a pinhole in this pipe. How can we tell which gas is escaping?',
    beats: [
      { to: 0.25, say: 'Lighter gas particles move faster at the same temperature, so they escape faster through a pinhole into a vacuum (effusion) and spread faster through air (diffusion).' },
      { to: 0.5, say: 'The pipe leak emptied at the same pace as krypton, showing the escaping gas has krypton\'s molar mass ($84\\text{ g/mol}$).' },
      { to: 0.75, say: 'Because kinetic energy depends on $m v^2$, half-empty time scales with the square root of molar mass (Graham\'s law).' }
    ],
    pin: 'The vent is leaking a gas with krypton\'s molar mass (84 g/mol).'
  },
  'unit04/q6-real': {
    scene: 'crowd-and-pull',
    role: 'Station Fix',
    mystery: 'A gas compressed into a small volume shattered its tank even though simple gas math said it was safe. Why?',
    beats: [
      { to: 0.25, say: 'At high pressure, real gas particles take up a noticeable share of the volume, leaving less empty space and raising the pressure above the ideal gas law.' },
      { to: 0.5, say: 'When a real gas is cold, attractions between neighboring particles pull them back from the walls, lowering the pressure below the ideal gas law.' },
      { to: 0.75, say: 'A real gas behaves closest to ideal at low pressure (large volume) and high temperature, where particle size and attractions fade.' }
    ],
    pin: 'Compressed gas reads high from particle volume; cold gas reads low from attractions.'
  },
  'unit04/boss-compressor': {
    scene: 'warm-cylinder',
    role: 'Boss Payoff',
    mystery: 'This sealed cylinder stayed hot at high pressure for 12 days in freezing air. What could keep it warm?',
    beats: [
      { to: 0.25, say: 'With every gas tank balanced and vented, the Compressor finally shut down.' },
      { to: 0.5, say: 'Inside its vault sits a sealed cylinder that held steady pressure for twelve days while the air outside stayed freezing.' },
      { to: 0.75, say: 'Gay-Lussac\'s law shows a sealed gas would lose pressure in the cold unless something inside keeps making heat. We logged the cylinder in the Case File.' }
    ],
    pin: 'No ordinary gas stays hot 12 days in freezing air. Something inside makes heat.'
  },
  /* ---- Ember Reach: the Fifth's manifold is frosted over, so what runs inside it takes heat in ---- */
  /* ---- Kettle: the forged ledger ---- */
  'unit07/q5-ionic': {
    scene: 'cloudy-pond',
    role: 'Station Fix',
    mystery: 'Two clear water streams meet in this pool and instantly turn cloudy yellow. What solid is forming?',
    beats: [
      { to: 0.2, say: 'One flask holds dissolved lead and nitrate ions; the other holds potassium and iodide ions. Mix them together and a yellow solid forms.' },
      { to: 0.5, say: 'Only lead and iodide ions lock together into a solid precipitate (PbI₂); potassium and nitrate ions stay dissolved as spectators.' },
      { to: 0.74, say: 'Solubility rules track which ions stay dissolved (like Na⁺, K⁺, NH₄⁺, NO₃⁻). Clear solutions can still react, like H⁺ and OH⁻ forming water.' },
      { to: 0.94, say: 'A complete ionic equation lists every dissolved ion; canceling the spectators on both sides leaves the net ionic equation.' }
    ],
    pin: 'Lead and iodide ions formed lead iodide (PbI₂), a yellow solid that clouds the pond.'
  },
  'unit07/boss-golem': {
    scene: 'golem-vault',
    role: 'Boss Payoff',
    mystery: 'The foundry log shows 50 tons of iron from 39.9 tons of ore. Where did the extra metal actually come from?',
    beats: [
      { to: 0.22, say: 'We checked all five of the Recipe Golem\'s tests: limiting reactant, compound labels, balanced equations, percent yield, and the shipping log.' },
      { to: 0.5, say: 'Every reaction obeyed conservation of mass and stoichiometry: once a limiting reactant runs out, production stops.' },
      { to: 0.7, say: 'With the golem dispersed, we compared the foundry\'s shipping log against the iron ore equation: 39.9 tons of ore in, 50.0 tons of iron claimed out.' },
      { to: 0.92, say: '39.9 tons of Fe₂O₃ ore can produce at most 27.9 tons of iron. Claiming 50.0 tons leaves 22.1 tons that could never have come from that ore.' }
    ],
    pin: '39.9 tons of ore give at most 27.9 tons; 22.1 tons came from outside scrap iron.'
  },
  'unit07/q4-balance': {
    scene: 'recipe-board',
    role: 'Station Fix',
    mystery: 'The furnace turns ore into solid iron. How do we write the equation so every atom matches on both sides?',
    beats: [
      { to: 0.22, say: 'The furnace equation lists the reactants, Fe₂O₃ and CO, and the products, Fe and CO₂. Count the atoms and the sides disagree: oxygen is 4 on the left and 2 on the right.' },
      { to: 0.48, say: 'A coefficient in front of a formula counts molecules, changing the atom counts while keeping each substance the same. Raise them one at a time until every row matches.' },
      { to: 0.72, say: 'At 1, 3, 2, and 3, every row matches: 2 iron, 3 carbon, and 6 oxygen on each side. State symbols (s), (l), (g), and (aq) record each substance\'s state.' },
      { to: 0.94, say: 'Groups that stay intact (like PO₄) can be counted as one piece, and conserving atoms even reveals the formula hidden inside sealed product bags.' }
    ],
    pin: 'Every atom must match on both sides; coefficients are how you change the count.'
  },
  'unit07/q2-names': {
    scene: 'crate-labels',
    role: 'Direct Clue',
    mystery: 'These crates have no normal names, only symbols and numbers on the side. How do formulas match real substances?',
    beats: [
      { to: 0.2, say: 'Ions carry charges and a compound carries none. One Mg²⁺ cancels two Cl⁻, so the ionic formula is MgCl₂.' },
      { to: 0.4, say: 'A two-element name keeps the metal and ends the nonmetal in -ide, as in magnesium oxide. In Fe₂O₃, three O²⁻ carry 6−, so each iron is 3+: iron(III) oxide.' },
      { to: 0.62, say: 'A polyatomic ion stays together with parentheses when repeated, as in Ca(NO₃)₂. In the shed drum, three SO₄²⁻ carry 6−, giving iron(III) sulfate.' },
      { to: 0.8, say: 'Two nonmetals form molecules, so molecular prefixes count atoms instead of charges: N₂O₄ is dinitrogen tetroxide.' },
      { to: 0.96, say: 'An acid releases H⁺ in water. Ions ending in -ide take hydro- and -ic, as in hydrochloric acid; ions ending in -ate drop hydro-, as in nitric acid.' }
    ],
    pin: 'The ore crates hold iron(III) oxide, Fe₂O₃, matching the foundry\'s iron ore.'
  },
  'unit07/q3-change': {
    scene: 'sealed-pot',
    role: 'Direct Clue',
    mystery: 'A foundry log claims more metal came out of the furnace than went in. Can a reaction ever create mass?',
    beats: [
      { to: 0.3, say: 'In an open vessel, burning iron pulls in oxygen from the air, so the mass increases.' },
      { to: 0.62, say: 'When burning produces gases that escape from an open vessel, those atoms leave, so the mass decreases.' },
      { to: 0.94, say: 'Seal the lid and nothing enters or leaves. The same iron and oxygen atoms form iron oxide, so the mass stays the same.' }
    ],
    pin: 'No, a reaction never creates mass. Either air entered the furnace, or the log is wrong.'
  },
  'unit07/q6-stoich': {
    scene: 'furnace-ledger',
    role: 'Direct Clue',
    mystery: 'Logs claim 40 tons of ore produced 50 tons of iron. How much iron can 40 tons actually make?',
    beats: [
      { to: 0.24, say: 'An equation counts molecules, not grams. Two H₂ molecules and one O₂ molecule make two H₂O molecules, and the masses still add to 36.0 g on both sides.' },
      { to: 0.5, say: 'To go from grams of one substance to grams or gas volume of another, convert through moles using molar mass and the equation\'s mole ratio.' },
      { to: 0.72, say: 'Combine two reactants and the reaction stops when the limiting reactant runs out; what remains is excess. Impurities also lower the measured element percent.' },
      { to: 0.94, say: 'Forty tons of ore can give at most 28.0 tons of iron (the theoretical yield), and a real furnace keeps only part of that.' }
    ],
    pin: 'No, this is not possible. 40 tons of ore make at most 28 tons of iron.'
  },
  'unit09/q9-titrate': {
    scene: 'titration',
    role: 'Station Fix',
    mystery: 'A flask holds clear acid of unknown concentration. How can we measure how much acid is dissolved?',
    beats: [
      { to: 0.24, say: 'Each $\\ce{OH-}$ from the burette takes one $\\ce{H+}$ from one $\\ce{H3O+}$. When the acid is exactly used up, the flask is at its equivalence point.' },
      { to: 0.5, say: 'Each $\\ce{H2SO4}$ releases two $\\ce{H+}$, so it needs twice as much base as $\\ce{HCl}$ of the same concentration.' },
      { to: 0.74, say: 'An indicator changes color when it loses its $\\ce{H+}$. Methyl orange loses it while $\\ce{H3O+}$ is still left, phenolphthalein only when it is gone.' },
      { to: 0.95, say: 'The base used gives the moles of acid. Divide by the volume of acid to get its concentration.' }
    ],
    pin: 'Add base of known concentration until the acid is used up: the sample is $0.180\\text{ M}$.'
  },
  'unit07/q8-kinds': {
    scene: 'furnace-log',
    role: 'Station Fix',
    mystery: 'Dozens of furnace runs sit in one messy logbook. How can we group chemical reactions by what they do?',
    beats: [
      { to: 0.20, say: 'Reactions are classified by what changes. In synthesis, two or more substances join into one, like H₂ and O₂ joining into H₂O.' },
      { to: 0.40, say: 'In decomposition, one substance breaks apart into two or more, like CaCO₃ splitting into CaO and CO₂.' },
      { to: 0.60, say: 'In combustion, a carbon compound burns in oxygen to produce carbon dioxide and water, like CH₄ burning in O₂.' },
      { to: 0.80, say: 'In an acid-base reaction, a proton (H⁺) transfers from an acid to a base, like HCl passing H⁺ to OH⁻ to make water.' },
      { to: 0.98, say: 'In a redox reaction, electrons transfer between atoms and oxidation numbers change, like Zn giving two electrons to Cu²⁺. One reaction can belong to multiple types at once.' }
    ],
    pin: 'Reactions are classified by joining, splitting, burning in O₂, proton transfer, or electron transfer.'
  },
  'unit07/q12-predict': {
    scene: 'drum-row',
    role: 'Station Fix',
    mystery: 'A row of takeover drums has to be emptied. How can we know what a mixture makes before we pour it?',
    beats: [
      { to: 0.24, say: 'Start with the ions. Calcium and carbonate ions lock into a solid, while sodium and chloride ions stay dissolved.' },
      { to: 0.49, say: 'If every new pair of ions stays dissolved, nothing reacts. The same four ions are there before and after.' },
      { to: 0.74, say: 'An acid on a carbonate makes water, a dissolved salt and carbon dioxide gas.' },
      { to: 0.96, say: 'A metal gives electrons to the ions of a less active metal. Zinc dissolves and copper metal is left behind.' }
    ],
    pin: 'Look up the ions and the metals first: they show whether anything will form.'
  },
  'unit07/q11-leftover': {
    scene: 'rinse-tank',
    role: 'Station Fix',
    mystery: 'We treated the rinse water and a blue solid sank. Is the water above it clean enough for the town stream?',
    beats: [
      { to: 0.24, say: 'Hydroxide takes copper out as a solid. When the hydroxide runs out, some copper ions stay in the water.' },
      { to: 0.49, say: 'Add more hydroxide than the copper needs, and every copper ion ends up in the solid.' },
      { to: 0.74, say: 'Dry that solid and measure it. Its mass counts the copper ions that were in the water.' },
      { to: 0.96, say: 'Gas leaves traces too. Carbon dioxide goes into the solution, and the gas that does not react passes through.' }
    ],
    pin: 'Find what was used up first. Whatever is left shares the whole volume.'
  },
  'unit07/q10-formula': {
    scene: 'black-dust',
    role: 'Station Fix',
    mystery: 'Black dust came in on the ore carts, and it is not our red ore. How can we find its formula?',
    beats: [
      { to: 0.24, say: 'Burn a solid of carbon and hydrogen. All its carbon leaves in carbon dioxide and all its hydrogen leaves in water.' },
      { to: 0.49, say: 'Heat a hydrate gently and its water leaves. The mass that is lost counts the water molecules.' },
      { to: 0.74, say: 'Hot hydrogen takes the oxygen out of an oxide as water, and only the metal is left.' },
      { to: 0.96, say: 'Do the same to the black dust. Three iron atoms stay for every four oxygen atoms that leave.' }
    ],
    pin: 'Find the mass of each element, turn it into moles, and compare.'
  },
  'unit07/q9-hsab': {
    scene: 'hsab-vat',
    role: 'Station Fix',
    mystery: 'Several dissolved metals sit mixed together in one clear tank. How can we pull them apart cleanly?',
    beats: [
      { to: 0.25, say: 'Hard ions are small and compact with tightly held electron clouds, while soft ions are large with clouds easily pulled out of shape.' },
      { to: 0.5, say: 'In the four test pairs, hard Ca²⁺ paired with hard F⁻ to form a solid, while the mismatched pairs stayed dissolved.' },
      { to: 0.75, say: 'Soft ions like Ag⁺ and Pb²⁺ pair with soft sulfide (S²⁻), held by attraction plus overlapping clouds, forming dark solids.' },
      { to: 0.95, say: 'This principle allows chemists to remove lead from wastewater while leaving magnesium behind.' }
    ],
    pin: 'Add sulfide: soft lead (Pb²⁺) drops out as a solid, while hard magnesium (Mg²⁺) stays dissolved.'
  },
  'unit07/q13-colors': {
    scene: 'flame-to-name',
    role: 'Station Fix',
    mystery: 'A sack with no label turned a flame green, and somebody swallowed the dust. What was in it?',
    beats: [
      { to: 0.3, say: 'Each metal holds its electrons at its own levels. An electron drops back, and the light it gives names the metal: yellow for sodium, violet for potassium, yellow-green for barium.' },
      { to: 0.62, say: 'In water, color needs an electron with an empty place to move to. An empty or a full $3d$ sublevel gives none.' },
      { to: 0.95, say: 'Group 2 sulfates dissolve less going down and hydroxides dissolve more. Barium is where sulfate holds on best, so sulfate takes barium out of water.' }
    ],
    pin: 'A flame names the metal, and a solid names its partner.'
  },
  'unit07/q14-tests': {
    scene: 'one-at-a-time',
    role: 'Station Fix',
    mystery: 'Two drums ran together and the water looks clean. Which metals are dissolved in it?',
    beats: [
      { to: 0.32, say: 'Chloride goes in first and takes silver out as a white solid. Barium and the rest stay dissolved.' },
      { to: 0.64, say: 'Sulfide in acid takes the soft ions next. Zinc stays dissolved, because acid leaves too few sulfide ions for it.' },
      { to: 0.95, say: 'Make the water basic and zinc falls with sulfide too. Each solid is filtered off before the next reagent goes in.' }
    ],
    pin: 'The reagent that takes the fewest ions goes in first.'
  },
  'unit07/q15-metals': {
    scene: 'metal-meets',
    role: 'Station Fix',
    mystery: 'Water made a metal fire worse. Which metals does water set off, and why?',
    beats: [
      { to: 0.32, say: 'An alkali metal gives its electrons to water, and hydrogen gas comes off. The lower its ionization energy, the faster it goes.' },
      { to: 0.64, say: 'Hot magnesium takes nitrogen out of the air as well as oxygen. Water then turns the nitride into ammonia.' },
      { to: 0.95, say: 'Aluminum dissolves even in strong base. Each atom gives up three electrons, so two atoms set free three molecules of hydrogen.' }
    ],
    pin: 'A metal that gives up electrons readily makes hydrogen from water, and hydrogen burns.'
  },
  'unit07/q16-nonmetals': {
    scene: 'electrons-taken',
    role: 'Station Fix',
    mystery: 'Two cleaning products gave off a gas that nobody could breathe. What did they make?',
    beats: [
      { to: 0.32, say: 'Chlorine takes electrons from iodide. The chlorine becomes chloride and the iodide becomes iodine.' },
      { to: 0.64, say: 'Nitrate in acid takes electrons from copper, which hydrogen ions cannot do. The nitrogen leaves as a gas.' },
      { to: 0.95, say: 'Bleach holds hypochlorite and chloride. Acid brings the two together, and chlorine gas comes off.' }
    ],
    pin: 'Never let bleach meet an acid or ammonia.'
  },
  'unit05/q1-flow': {
    scene: 'frost-manifold',
    role: 'Station Fix',
    mystery: 'Frost covers a pipe sitting right over hot volcano rock. Why is the warmth leaving the pipe?',
    beats: [
      { to: 0.34, say: 'Heat always flows from a hotter object to a colder one until both reach the same temperature.' },
      { to: 0.66, say: 'A thermometer reads the surroundings. When a water bath cools, heat is entering the process, so it is endothermic.' },
      { to: 0.95, say: 'Just like the cold pack in your cup, an endothermic process inside the Fifth Guild\'s pipe is pulling heat away from the colony shelters.' }
    ],
    pin: 'An endothermic process inside the Fifth Guild\'s pipe is pulling heat away from the shelters.'
  },
  'unit05/q2-calorimetry': {
    scene: 'heat-swap',
    role: 'Direct Clue',
    mystery: 'We found an unlabeled metal pipe piece near the shelter. Can water temperature changes identify which metal it is?',
    beats: [
      { to: 0.3, say: 'Drop a hot copper fitting into cool water, and heat flows from the metal into the water until both reach the same temperature.' },
      { to: 0.64, say: 'The heat lost by the metal equals the heat gained by the water. No energy is created or lost.' },
      { to: 0.86, say: 'Using $q = m c \\Delta T$, the water\'s temperature rise identifies the metal, while melting and boiling absorb heat without raising temperature.' }
    ],
    pin: 'The pipe fitting\'s specific heat capacity ($0.385\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$) matches copper.'
  },
  'unit05/q3-enthalpy': {
    scene: 'fuel-bars',
    role: 'Station Fix',
    mystery: 'A rescue craft can only carry a limited mass of fuel. Which fuel gives the most heat per gram?',
    beats: [
      { to: 0.3, say: 'The heat a reaction releases scales directly with the amount reacting. Twice the moles means twice the heat.' },
      { to: 0.6, say: 'Per mole, methane releases the most heat of these four fuels and hydrogen releases the least.' },
      { to: 0.85, say: 'Per gram, hydrogen wins by a wide margin. Because one mole of hydrogen has a mass of only 2 g, every gram packs far more moles.' }
    ],
    pin: 'Hydrogen powers the rescue craft because it releases the most heat per gram.'
  },
  'unit05/q4-bonds': {
    scene: 'bond-ledger',
    role: 'Direct Clue',
    mystery: 'Why do some chemical reactions release lots of heat while others grow icy cold?',
    beats: [
      { to: 0.2, say: 'Breaking a bond always absorbs energy. Pulling H–H apart costs 436 kJ per mole.' },
      { to: 0.4, say: 'Splitting Cl–Cl costs another 242 kJ, bringing the total energy put in to 678 kJ.' },
      { to: 0.78, say: 'Forming two H–Cl bonds releases 862 kJ, giving 184 kJ extra overall. In nitric oxide, new bonds returned less than breaking cost, making it endothermic.' }
    ],
    pin: 'Breaking bonds absorbs energy and forming bonds releases it: HCl releases 184 kJ overall.'
  },
  'unit05/q5-hess': {
    scene: 'two-routes',
    role: 'Direct Clue',
    mystery: 'The main heating pipe is sealed shut. Can we combine side-pipe measurements to find its heat?',
    beats: [
      { to: 0.25, say: 'A reaction\'s total enthalpy change depends only on its reactants and products, never the steps in between. This is Hess\'s law.' },
      { to: 0.5, say: 'Because enthalpy is a state function, you can reverse, duplicate, and add known reactions to find an unmeasured reaction\'s $\\Delta H$.' },
      { to: 0.75, say: 'Whether carbon burns directly to $\\ce{CO2}$ or goes through $\\ce{CO}$ in two steps, both routes release $-393.5\\text{ kJ}$ per mole.' }
    ],
    pin: 'By Hess\'s law, combining measured steps gives $-393.5\\text{ kJ/mol}$.'
  },
  'unit05/q6-entropy': {
    scene: 'spread-count',
    role: 'Station Fix',
    mystery: 'Open a gas tank into an empty room and the gas fills every corner, never gathering back. Why?',
    beats: [
      { to: 0.35, say: 'Remove the barrier and the gas spreads across the entire box, even though no force pushes it.' },
      { to: 0.65, say: 'There are 70 ways for 8 particles to split evenly (4 left, 4 right), compared to only 1 way for all 8 to stay on one side. Spreading out is far more likely.' },
      { to: 0.92, say: 'Entropy tracks how many ways particles and their energy can be arranged. With billions of molecules, gathering back on one side effectively never happens.' }
    ],
    pin: 'Gas spreads out because spread-out arrangements overwhelmingly outnumber crowded ones.'
  },
  'unit05/q7-gibbs': {
    scene: 'seal-crossing',
    role: 'Direct Clue',
    mystery: 'Ice melts on a warm table even though melting absorbs heat, yet freezes in a freezer. What decides?',
    beats: [
      { to: 0.25, say: 'Two factors decide whether a process happens on its own: heat change ($\\Delta H$) and entropy change ($\\Delta S$).' },
      { to: 0.5, say: 'Gibbs free energy ($\\Delta G = \\Delta H - T\\Delta S$) combines both. Raising temperature makes $T\\Delta S$ larger until even an endothermic process can run.' },
      { to: 0.75, say: 'Ice melts above 273 K (0 °C) where $T\\Delta S$ overtakes $\\Delta H$, and heating limestone decomposes above 1,113 K.' }
    ],
    pin: 'Limestone decomposes above 1,113 K, where $T\\Delta S$ overtakes $\\Delta H$.'
  },
  'unit05/q8-work': {
    scene: 'frost-on-the-cylinder',
    role: 'Station Fix',
    mystery: "A pump cylinder grew frost in a hot room, and nothing cold had touched it. What cooled it?",
    beats: [
      { to: 0.3, say: "High-pressure gas got into the cylinder and drove the piston out. It happened too fast for heat to get in through the wall." },
      { to: 0.62, say: "The gas had to pay for that push with its own energy. Its particles left the moving piston slower than they met it." },
      { to: 0.95, say: "Slower particles mean a colder gas, cold enough to freeze the damp air on the metal." }
    ],
    pin: "The gas pushed the piston with its own energy, and froze the cylinder."
  },
  'unit05/q9-lattice': {
    scene: 'steam-off-the-floor',
    role: 'Station Fix',
    mystery: "A cask of white salt split on a wet floor and the puddle steamed. Why does table salt not do that?",
    beats: [
      { to: 0.3, say: "Dissolving takes two steps. The crystal is pulled apart into ions, which costs energy, and water gathers round the ions, which gives energy out." },
      { to: 0.62, say: "For table salt the two are nearly equal, so the water hardly changes. This salt had smaller ions, and water gave out much more round them." },
      { to: 0.95, say: "The difference went into the puddle as heat, enough to make it steam." }
    ],
    pin: "Water gave out more energy round the ions than the crystal took to come apart."
  },
  'unit05/boss-crucible': {
    scene: 'crucible-open',
    role: 'Boss Payoff',
    mystery: 'All the volcano heat disappeared from the shelters overnight. Where is that heat going?',
    beats: [
      { to: 0.25, say: 'Measuring the jacket\'s heat, the coil\'s bond energies, the exchanger\'s Hess steps, the vent\'s entropy, and the seal\'s free energy broke the Crucible\'s grip.' },
      { to: 0.5, say: 'The machine opened to reveal a giant heat pipe carrying volcano heat underground away from the shelters.' },
      { to: 0.75, say: 'Below the manifold, a heavy pipe runs straight down into the crust. We logged the underground pipe in the Case File.' }
    ],
    pin: 'A hidden underground pipe is carrying volcano heat away to warm a shelter.'
  },
  /* ---- Lanternfall (unit02): who dimmed the beacons, and what is the Fifth lighting with a lens no guild lamp can make? ---- */
  'unit02/q1-wave': {
    scene: 'wave-beacon',
    role: 'Station Fix',
    mystery: 'Red and violet warning lamps flash at the exact same moment. Does one color of light travel faster?',
    beats: [
      { to: 0.25, say: 'Light travels as a wave, so a shorter wavelength always means a higher frequency because both trade against one fixed speed.' },
      { to: 0.5, say: 'Visible color is a thin slice of the electromagnetic spectrum. Radio masts, ovens, and X-ray tubes sit on that same scale, so $c = \\lambda f$ connects all of them.' },
      { to: 0.75, say: 'Red and violet crossed the same gap in the same time, so every color travels at $3.00 \\times 10^8$ meters per second.' }
    ],
    pin: 'No. Every color of light travels at the same speed, 3.00 × 10⁸ meters per second.'
  },
  'unit02/q2-photon': {
    scene: 'photon-plate',
    role: 'Direct Clue',
    mystery: 'A bright red lamp shines straight on a solar plate while a dim violet lamp runs nearby. Does bright red light make power?',
    beats: [
      { to: 0.25, say: 'Light arrives in separate packets called photons, and each photon carries energy $E = h f$ set by its frequency.' },
      { to: 0.5, say: 'An electron leaves a metal only when one photon exceeds the work function, so no number of weaker red photons can add up to remove it.' },
      { to: 0.75, say: 'Any energy left over becomes the electron\'s kinetic energy. Next, let us see how fixed energy packets appear in glowing gases.' }
    ],
    pin: 'One red photon carries too little energy to free an electron, however many arrive.'
  },
  'unit02/q3-lines': {
    scene: 'line-gas',
    role: 'Direct Clue',
    mystery: 'A glass tube left outside the dark tower glows when powered. What does a prism reveal inside its light?',
    beats: [
      { to: 0.2, say: 'Electrons inside an atom hold only fixed energy levels, in the ground state or an excited state, so light leaves or enters only at exact energy gaps.' },
      { to: 0.4, say: 'Because each element has its own gaps, glowing gases give unique bright emission spectra instead of a hot solid\'s continuous spectrum.' },
      { to: 0.6, say: 'A bigger energy drop emits a shorter-wavelength photon, and cool gas absorbs those exact same wavelengths as dark lines.' },
      { to: 0.8, say: 'The helium strip matched every line from the dark tower tube. Next we ask why electrons can hold only those fixed energies.' }
    ],
    pin: 'The glowing tube\'s emission lines match helium.'
  },
  'unit02/q4-cloud': {
    scene: 'cloud-ball',
    role: 'Direct Clue',
    mystery: 'Where around an atom\'s center does an electron actually live?',
    beats: [
      { to: 0.25, say: 'Five hundred position measurements of hydrogen\'s electron formed a dense ball, not a ring, so an electron has no fixed path.' },
      { to: 0.5, say: 'Because an electron acts as both a particle and a wave, only whole-number standing waves reinforce around the nucleus, explaining why atoms allow only fixed energy levels.' },
      { to: 0.75, say: 'In three dimensions, those standing waves form probability clouds called orbitals: round $s$, two-lobed $p$, and four-lobed or ringed $d$.' }
    ],
    pin: 'Electrons live in standing-wave probability clouds called orbitals, not circular tracks.'
  },
  'unit02/q5-numbers': {
    scene: 'rack-address',
    role: 'Direct Clue',
    mystery: 'An atom holds dozens of electrons around one tiny center. How do we tell every slot apart?',
    beats: [
      { to: 0.25, say: 'Three quantum numbers name each orbital: $n$ for shell, $\\ell$ for shape, and $m_\\ell$ for direction.' },
      { to: 0.5, say: 'A fourth number, spin, distinguishes two electrons inside the same orbital, and the Pauli exclusion principle forbids all four from matching.' },
      { to: 0.75, say: 'So each orbital holds at most two electrons, setting shell capacities of 2, 8, and 18 ($2n^2$).' }
    ],
    pin: 'Four quantum numbers give every electron its own address and set each shell\'s capacity.'
  },
  'unit02/q6-filling': {
    scene: 'rack-fill',
    role: 'Direct Clue',
    mystery: 'When an atom gains more electrons, which level do they go into first?',
    beats: [
      { to: 0.25, say: 'Electrons fill subshells from the lowest energy upward (aufbau) and spread singly with matching spins before pairing (Hund\'s rule).' },
      { to: 0.5, say: 'Because $4s$ spends more time close to the nucleus than $3d$, $4s$ sits slightly lower in potassium and fills first.' },
      { to: 0.75, say: 'Ions add electrons or lose them from the highest shell first, while chromium and copper shift one $4s$ electron into $3d$ to lower repulsion.' }
    ],
    pin: 'Electrons fill the lowest-energy subshells first and spread out before pairing.'
  },
  'unit02/q7-pes': {
    scene: 'peak-rows',
    role: 'Direct Clue',
    mystery: 'Unlabeled gray powder blew under the lighthouse door. Can ejecting electrons tell us which element it is?',
    beats: [
      { to: 0.25, say: 'High-energy light ejects electrons from every subshell, so a photoelectron spectrum shows one peak per subshell with height equal to electron count.' },
      { to: 0.5, say: 'More protons hold inner electrons tighter at higher binding energy, and a giant jump in the energy to remove each electron in turn counts valence electrons.' },
      { to: 0.75, say: 'The powder\'s peaks held 2, 2, and 4 electrons, matching oxygen. Next we follow nuclear pull across the periodic table.' }
    ],
    pin: 'Its photoelectron spectrum shows 2, 2, and 4 electrons, matching oxygen.'
  },
  'unit02/q8-trends': {
    scene: 'radii-row',
    role: 'Station Fix',
    mystery: 'A solar plate cracked right across and needs a replacement metal. Which metal lets go of electrons most easily?',
    beats: [
      { to: 0.25, say: 'Inner electrons shield part of the nuclear charge, so effective nuclear charge and shell distance together drive every periodic trend.' },
      { to: 0.5, say: 'Across a period, stronger pull shrinks atomic radius and raises ionization energy, electron affinity, and electronegativity; down a group, added shells reverse them.' },
      { to: 0.75, say: 'Losing an outer shell shrinks positive ions ($\\ce{Na+}$), while extra repulsion expands negative ions ($\\ce{Cl-}$).' }
    ],
    pin: 'A metal with low ionization energy releases electrons easily for the replacement plate.'
  },
  'unit02/q9-absorb': {
    scene: 'beam-dim',
    role: 'Direct Clue',
    mystery: 'Blue coolant is leaking from a copper pipe. How do we measure how much copper is dissolved in it?',
    beats: [
      { to: 0.25, say: 'Copper ions absorb orange light and let blue through, so the solution looks blue: the complementary color.' },
      { to: 0.5, say: 'Absorbance rises linearly with both concentration and path length ($A = \\varepsilon b c$), because the beam meets more absorbing ions.' },
      { to: 0.75, say: 'Known standards fixed the calibration line, so dividing the coolant\'s absorbance by the slope revealed how much copper leaked.' },
      { to: 0.9, say: 'Only the Lantern-Eater remains on the ice, feeding on the light from the glacier towers.' }
    ],
    pin: 'The blue tint is copper, and its absorbance along the calibration line gives the concentration.'
  },
  'unit02/q10-wavefunctions': {
    scene: 'cloud-ball',
    role: 'Direct Clue',
    mystery: 'Why are there empty gaps inside an atom\'s electron clouds where electrons never show up?',
    beats: [
      { to: 0.3, say: 'An orbital comes from a wavefunction ($\\psi$) with $+$ crests and $-$ troughs.' },
      { to: 0.65, say: 'Probability density goes as $\\psi^2$, so $+$ and $-$ regions hold dots alike, while zero crossings leave empty nodes.' },
      { to: 0.9, say: 'Radial nodes are empty spheres and angular nodes are empty planes; every orbital in shell $n$ has $n - 1$ nodes in all.' }
    ],
    pin: 'Electron waves cancel to zero at nodes, leaving empty shells and planes inside orbitals.'
  },
  'unit02/q11-hydrogen': {
    scene: 'one-electron',
    role: 'Station Fix',
    mystery: "A sealed lamp gives three lines that match no gas on the shelf. What is glowing inside it?",
    beats: [
      { to: 0.32, say: "Each level of an atom with one electron has an energy you can work out. The light it gives is the gap between two of them." },
      { to: 0.64, say: "More protons hold the electron tighter, and the energy goes up as the square of their number. Nine times the energy means three protons." },
      { to: 0.95, say: "Electrons travel as waves too. At this speed their wavelength is about the gap between atoms, so a crystal spreads them into rings." }
    ],
    pin: "The lamp holds lithium ions with one electron left on each."
  },
  'unit02/q12-exceptions': {
    scene: 'trend-breaks',
    role: 'Station Fix',
    mystery: "A bottle of yellow liquid got warm, and by morning it held white powder and green gas. What fell apart?",
    beats: [
      { to: 0.32, say: "A 2s electron spends a little of its time close to the nucleus, inside the inner shell. So it feels more charge than a 2p electron does." },
      { to: 0.64, say: "Oxygen's fourth 2p electron has to share a box, and the two repel. That is why oxygen gives one up more easily than nitrogen." },
      { to: 0.95, say: "Gallium's 3d electrons shield poorly, so its outer electron is held tightly. Lead often keeps its last two electrons and stops at a charge of 2+." }
    ],
    pin: "Lead kept its last two electrons, so the chloride with four chlorines fell apart."
  },
  'unit02/boss-eater': {
    scene: 'eater-lens',
    role: 'Boss Payoff',
    mystery: 'People report Fifth Guild ships flying right past dark lighthouses unseen. How?',
    beats: [
      { to: 0.25, say: 'Testing its emission line, photocell speed, unpaired spins, photoelectron peaks, and absorbance broke the Lantern-Eater\'s hold.' },
      { to: 0.5, say: 'The Lantern-Eater collapsed into ice, leaving behind a fluorite lens built for invisible ultraviolet light.' },
      { to: 0.75, say: 'No regular lighthouse uses wavelengths that short, so the Fifth Guild fitted these lenses to fly unseen.' },
      { to: 0.9, say: 'The UV lens goes into the Case File. Next, we head to Ligar\'s rock quarry.' }
    ],
    pin: 'The recovered lens works in ultraviolet light, letting Fifth Guild ships fly unseen.'
  },

  /* ---- Mirrowen: what is the canal ice made of, and why does it stay solid when the water beside it does not? ---- */
  'unit06/q2-grip': {
    scene: 'grip-bars',
    role: 'Direct Clue',
    mystery: 'This thick canal ice is hard to crack with a hammer. What holds water molecules together so tightly?',
    beats: [
      { to: 0.3, say: 'Larger electron clouds attract their neighbors more strongly: helium needs 0.08 kJ per mole to separate, while xenon needs 12.6 kJ.' },
      { to: 0.64, say: 'Water has a molar mass of 18 g/mol and hydrogen sulfide has a molar mass of 34 g/mol, yet water needs 40.7 kJ to separate versus 18.7 kJ. Hydrogen bonds are stronger than ordinary dipole-dipole forces.' },
      { to: 0.9, say: 'Even so, breaking every O-H bond inside a mole of water takes 926 kJ. Attractions between molecules are much weaker than bonds inside them.' }
    ],
    pin: 'Strong hydrogen bonds between water molecules hold the ice together.'
  },
  'unit06/q1-states': {
    scene: 'states-three',
    role: 'Direct Clue',
    mystery: 'Someone released a substance onto the harbor, and it froze hard overnight. Is the ice still water, or something new?',
    beats: [
      { to: 0.28, say: 'A solid keeps its shape, a liquid keeps its volume, and a gas fills its container. Each vessel holds the same eight molecules of water.' },
      { to: 0.62, say: 'Heat the water from solid to liquid to gas and the analyzer reads H₂O the whole way. The molecules only rearrange, so no bond breaks.' },
      { to: 0.9, say: 'A liter of liquid water has a mass about 1,700 times more than a liter of steam, so gas is mostly empty space. Phase changes overcome intermolecular forces, never internal bonds.' }
    ],
    pin: 'It is still water: the molecules stayed whole and were only locked in place.'
  },
  'unit06/q3-boil': {
    scene: 'boil-flask',
    role: 'Station Fix',
    mystery: 'Puddles in the harbor dry up even on cool days well below boiling. How does liquid escape?',
    beats: [
      { to: 0.32, say: 'In a sealed flask, molecules move from liquid to vapor and from vapor back to liquid. When both happen at the same rate, the number of vapor molecules stays steady, and so does the pressure.' },
      { to: 0.66, say: 'Warming the liquid sends more molecules into the vapor, so its vapor pressure climbs: water reaches 3.2 kPa at 25 °C and 47.3 kPa at 80 °C.' },
      { to: 0.92, say: 'A liquid boils when its vapor pressure reaches the outside air pressure. Water does that at 100 °C at sea level, and at 88 °C where the outside pressure is 65 kPa.' }
    ],
    pin: 'Water evaporates at any temperature; boiling happens when vapor pressure reaches outside pressure.'
  },
  'unit06/q4-solids': {
    scene: 'solid-order',
    role: 'Direct Clue',
    mystery: 'A saw skids straight off this clear frozen wall like glass. How can you tell ice apart from glass?',
    beats: [
      { to: 0.32, say: 'Iodine, naphthalene, and ice all melt below 115 °C while their molecules stay intact. Only the forces between molecules give way.' },
      { to: 0.7, say: 'Quartz stayed solid up to 1713 °C and then melted all at once. Fused silica glass, made of the same atoms, softened gradually from 1040 to 1585 °C.' },
      { to: 0.9, say: 'In a crystal every bond sits in a repeating pattern and breaks together. In glass the arrangement varies, so bonds give way gradually.' }
    ],
    pin: 'A crystal melts at one sharp temperature, whereas glass softens over a range.'
  },
  'unit06/q5-crossing': {
    scene: 'crossing-curve',
    role: 'Station Fix',
    mystery: 'Heat transfers into the frozen barrier, yet its temperature stops rising. Where is all that heat going?',
    beats: [
      { to: 0.3, say: 'A heating curve climbs as heat warms the ice, then stays flat at 0 °C while 6.01 kJ per mole goes into melting.' },
      { to: 0.62, say: 'That heat frees molecules from their fixed crystal spots, and boiling a mole of liquid water takes 40.65 kJ.' },
      { to: 0.9, say: 'Cool it back down and steam condenses and freezes, releasing the exact same 54.9 kJ of heat.' }
    ],
    pin: 'Melting uses heat to free the molecules, even while the temperature holds steady.'
  },
  'unit06/q6-solution': {
    scene: 'solution-drop',
    role: 'Direct Clue',
    mystery: 'Drums sit open beside the water, leaving spilled chemical residue. Did it dissolve, and how much is in each liter?',
    beats: [
      { to: 0.33, say: 'Dissolved salt does not vanish. Its ions leave the crystal one by one and spread through the water, each surrounded by water molecules.' },
      { to: 0.66, say: 'Four units of NaCl split into 8 ions, four of CaCl₂ into 12 ions, and four of sugar stay 4 molecules: so fewer CaCl₂ units give the same particle concentration.' },
      { to: 0.94, say: 'Adding water leaves the moles unchanged and spreads them over more liters: adding 75 mL of water to 25 mL of 2.00 M solution dilutes it to 100 mL of 0.500 M.' }
    ],
    pin: 'It dissolved into ions, and we measured its molarity (0.250 M) in moles per liter.'
  },
  'unit06/q11-measure': {
    scene: 'clean-flask',
    role: 'Station Fix',
    mystery: 'Elif compares every canal sample with a solution of known strength, and the last bottle is empty. How do we make one to trust?',
    beats: [
      { to: 0.25, say: 'The mass of the solid sets the moles, so none of it may be left behind on the paper.' },
      { to: 0.52, say: 'Part of the water goes in first, and the crystal comes apart into ions.' },
      { to: 0.75, say: 'Water then brings the level up to the mark, so the volume of the whole solution is exact.' },
      { to: 0.97, say: 'Turning the flask over spreads the ions evenly, so every drop has the same molarity.' }
    ],
    pin: 'An exact mass and an exact total volume give a solution of known strength.'
  },
  'unit06/q7-separate': {
    scene: 'pull-apart',
    role: 'Station Fix',
    mystery: 'The mystery chemical is completely dissolved in clear water. Can we get it back out, and how?',
    beats: [
      { to: 0.34, say: 'Filter paper traps solid chunks, but dissolved salt passes right through with the water. Filtering cannot remove a dissolved chemical.' },
      { to: 0.66, say: 'In paper chromatography, each dye climbs according to how strongly it clings to the paper versus the solvent, so different solvents separate dyes in opposite orders.' },
      { to: 0.9, say: 'In distillation, the liquid with the lowest boiling point boils off first: acetone, then ethanol, then water. Boiling the water away leaves the dissolved chemical behind.' }
    ],
    pin: 'Filtering fails, but boiling the water off leaves the dissolved chemical behind in the flask.'
  },
  'unit06/q10-closed': {
    scene: 'closed-water',
    role: 'Station Fix',
    mystery: "A sealed can left by the stove swelled until its seam split. Where did all that pressure come from?",
    beats: [
      { to: 0.3, say: "While liquid is left, heating a closed container turns more of it to vapor, so pressure climbs steeply. After the last drop is gone, it climbs slowly." },
      { to: 0.6, say: "Press a vapor and its pressure rises only as far as the vapor pressure. From there, vapor turns to liquid and the pressure stays level." },
      { to: 0.95, say: "Vapor pressures at a few temperatures make a straight line when ln P is plotted against 1/T, and its slope gives the heat of vaporization." }
    ],
    pin: "Liquid in a closed can keeps making vapor as it warms: that split the seam."
  },
  'unit06/q8-fraction': {
    scene: 'light-over-heavy',
    role: 'Station Fix',
    mystery: "A drum marked as heavy stove fuel caught fire at the lid, as light fuel does. What was burning?",
    beats: [
      { to: 0.3, say: "The drum was mostly heavy fuel, with a little light fuel poured in. Each of them gives off vapor in proportion to its mole fraction in the liquid." },
      { to: 0.62, say: "The light one evaporates more easily, so the vapor under the lid held far more of it than the liquid did." },
      { to: 0.95, say: "That is how the two can be parted again. Boil the mixture, condense the vapor, and boil it again: each time it comes off richer in the light fuel." }
    ],
    pin: "The drum held mostly heavy fuel, but the vapor above it was mostly light."
  },
  'unit06/q9-particles': {
    scene: 'two-cold-barrels',
    role: 'Station Fix',
    mystery: "Two barrels stood outside all night with equal moles dissolved in each. Why did only one of them freeze?",
    beats: [
      { to: 0.3, say: "Dissolved particles lower the freezing point of water, and it makes no difference what the particles are. Only their number counts." },
      { to: 0.62, say: "The sugar in one barrel stayed in whole molecules. The road salt in the other came apart into three ions from each unit." },
      { to: 0.95, say: "So the salt barrel held three times as many particles, and it needed a much colder night to freeze." }
    ],
    pin: "The salt barrel held three particles for every one in the sugar barrel."
  },
  'unit06/boss-undertow': {
    scene: 'undertow-finale',
    role: 'Boss Payoff',
    mystery: 'A thick chemical keeps the shipping boats locked in solid ice. Where did that substance come from?',
    beats: [
      { to: 0.3, say: 'Testing the ice\'s states, intermolecular forces, boiling points, and solutions broke the Undertow\'s hold on the canals.' },
      { to: 0.6, say: 'The Undertow slumped back into grey brine along the docks, freeing the trapped supply boats.' },
      { to: 0.85, say: 'The freezing chemical left behind does not occur naturally. Someone built a real chemical factory to make it.' }
    ],
    pin: 'The freezing chemical was made in a lab. The Fifth Guild has a real factory.'
  },
};

/** The question a quest opens on (`mystery`), or ''. */
export const mysteryFor = key => QUEST_STORY[key]?.mystery || '';

/** The story animation a quest ends on, or null. */
export const storyFor = key => QUEST_STORY[key] || null;

/** The session flag that records an animation as seen. It gates nothing: a quest ends on it every time. */
export const storyFlag = key => `storyAnim:${key}`;

/** The lines Vess says over a quest's scene, in order, each with the scene time its picture ends on. */
export function storyLines(story) {
  const base = story.beats.map((b, idx, arr) => ({
    say: b.say,
    to: (!story.pin && idx === arr.length - 1) ? 1 : b.to
  }));
  if (story.pin) base.push({ say: story.pin, to: 1, pin: true, ask: story.mystery || '' });
  return base;
}
