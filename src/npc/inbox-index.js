/**
 * inbox-index.js — Lightweight metadata index for post-completion crew messages.
 * Pure data & helpers with ZERO imports so the first-load bundle never pulls message bodies.
 * Message bodies live under src/npc/messages/ and load lazily on #/inbox.
 */

export const INBOX_INDEX = Object.freeze([
  {
    "id": "unit01/q1-grain",
    "questKey": "unit01/q1-grain",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "Atoms, Elements and Mixtures",
    "fromId": "tallow-clerk",
    "fromName": "Tomas Ilve",
    "fromRole": "Lab clerk",
    "subject": "My job is safe"
  },
  {
    "id": "unit01/q2-core",
    "questKey": "unit01/q2-core",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "Atomic Structure",
    "fromId": "tallow-yard-a",
    "fromName": "Jory Pell",
    "fromRole": "Yard hand",
    "subject": "Our salt buyer called back"
  },
  {
    "id": "unit01/q3-catalogue",
    "questKey": "unit01/q3-catalogue",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "The Periodic Table",
    "fromId": "tallow-belt",
    "fromName": "Rena Kask",
    "fromRole": "Belt hand",
    "subject": "Mina got her school spot"
  },
  {
    "id": "unit01/q4-ledger",
    "questKey": "unit01/q4-ledger",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "Isotopes and Ions",
    "fromId": "tallow-fitter",
    "fromName": "Abel Mott",
    "fromRole": "Fitter",
    "subject": "Steam is back on"
  },
  {
    "id": "unit01/q5-assay",
    "questKey": "unit01/q5-assay",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "Atomic Mass",
    "fromId": "tallow-watch",
    "fromName": "Orrin Sabe",
    "fromRole": "Night watch",
    "subject": "They tore up my warning"
  },
  {
    "id": "unit01/q6-weigh",
    "questKey": "unit01/q6-weigh",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "Molar Mass",
    "fromId": "tallow-foreman",
    "fromName": "Dario Venn",
    "fromRole": "Shift foreman",
    "subject": "Paychecks went through"
  },
  {
    "id": "unit01/boss-hopper",
    "questKey": "unit01/boss-hopper",
    "worldId": "unit01",
    "worldName": "Tallow",
    "questTitle": "The Hopper",
    "fromId": "tallow-foreman",
    "fromName": "Dario Venn",
    "fromRole": "Shift foreman",
    "subject": "The salt flat is quiet tonight"
  },
  {
    "id": "unit02/q1-wave",
    "questKey": "unit02/q1-wave",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Light as a Wave",
    "fromId": "lanternfall-fitter",
    "fromName": "Bram Okoro",
    "fromRole": "Lamp fitter",
    "subject": "Towers are working right again"
  },
  {
    "id": "unit02/q2-photon",
    "questKey": "unit02/q2-photon",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Photons",
    "fromId": "lanternfall-keeper",
    "fromName": "Ines Halloran",
    "fromRole": "Lighthouse keeper",
    "subject": "Liv has her medicine"
  },
  {
    "id": "unit02/q3-lines",
    "questKey": "unit02/q3-lines",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Line Spectra",
    "fromId": "lanternfall-lenses",
    "fromName": "Selwyn Dace",
    "fromRole": "Lens grinder",
    "subject": "Saved my spare glass"
  },
  {
    "id": "unit02/q4-cloud",
    "questKey": "unit02/q4-cloud",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Orbitals",
    "fromId": "lanternfall-pilot",
    "fromName": "Tavi Rourke",
    "fromRole": "Sled pilot",
    "subject": "Landed clean between the flags"
  },
  {
    "id": "unit02/q5-numbers",
    "questKey": "unit02/q5-numbers",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Quantum Numbers",
    "fromId": "lanternfall-watch",
    "fromName": "Mara Quill",
    "fromRole": "Signal watcher",
    "subject": "My desk is tidy again"
  },
  {
    "id": "unit02/q6-filling",
    "questKey": "unit02/q6-filling",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Electron Configuration",
    "fromId": "lanternfall-hand",
    "fromName": "Edvin Sorell",
    "fromRole": "Camp hand",
    "subject": "Heaters stayed warm all night"
  },
  {
    "id": "unit02/q7-pes",
    "questKey": "unit02/q7-pes",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Photoelectron Spectroscopy",
    "fromId": "lanternfall-watch",
    "fromName": "Mara Quill",
    "fromRole": "Signal watcher",
    "subject": "Back on watch tonight"
  },
  {
    "id": "unit02/q8-trends",
    "questKey": "unit02/q8-trends",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Periodic Trends",
    "fromId": "lanternfall-fitter",
    "fromName": "Bram Okoro",
    "fromRole": "Lamp fitter",
    "subject": "The cold-weather part held"
  },
  {
    "id": "unit02/q9-absorb",
    "questKey": "unit02/q9-absorb",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Absorption Spectroscopy",
    "fromId": "lanternfall-lenses",
    "fromName": "Selwyn Dace",
    "fromRole": "Lens grinder",
    "subject": "Shop tank is clean again"
  },
  {
    "id": "unit02/q10-wavefunctions",
    "questKey": "unit02/q10-wavefunctions",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Wavefunctions",
    "fromId": "lanternfall-pilot",
    "fromName": "Tavi Rourke",
    "fromRole": "Sled pilot",
    "subject": "Clear radio the whole way"
  },
  {
    "id": "unit02/q11-hydrogen",
    "questKey": "unit02/q11-hydrogen",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Hydrogen's Levels",
    "fromId": "lanternfall-fitter",
    "fromName": "Bram Okoro",
    "fromRole": "Lamp fitter",
    "subject": "The box has a label now"
  },
  {
    "id": "unit02/q12-exceptions",
    "questKey": "unit02/q12-exceptions",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "Trend Exceptions",
    "fromId": "lanternfall-hand",
    "fromName": "Edvin Sorell",
    "fromRole": "Camp hand",
    "subject": "The bottle lives in the snow now"
  },
  {
    "id": "unit02/boss-eater",
    "questKey": "unit02/boss-eater",
    "worldId": "unit02",
    "worldName": "Lanternfall",
    "questTitle": "The Lantern-Eater",
    "fromId": "lanternfall-keeper",
    "fromName": "Ines Halloran",
    "fromRole": "Lighthouse keeper",
    "subject": "Every lighthouse is lit tonight"
  },
  {
    "id": "unit03/q1-joins",
    "questKey": "unit03/q1-joins",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Chemical Bonds",
    "fromId": "ligar-chief",
    "fromName": "Hollis Brandt",
    "fromRole": "Rescue chief",
    "subject": "Braces held all night"
  },
  {
    "id": "unit03/q2-lattice",
    "questKey": "unit03/q2-lattice",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Lattices and Alloys",
    "fromId": "ligar-surveyor",
    "fromName": "Anselm Ruiz",
    "fromRole": "Surveyor",
    "subject": "Wall cover stayed cool"
  },
  {
    "id": "unit03/q3-distance",
    "questKey": "unit03/q3-distance",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Bond Energy",
    "fromId": "ligar-miner",
    "fromName": "Petra Vos",
    "fromRole": "Shift miner",
    "subject": "They knocked back loud"
  },
  {
    "id": "unit03/q4-dots",
    "questKey": "unit03/q4-dots",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Lewis Structures",
    "fromId": "ligar-medic",
    "fromName": "Nkem Ade",
    "fromRole": "Field medic",
    "subject": "Clean shift out of the tunnel"
  },
  {
    "id": "unit03/q5-resonance",
    "questKey": "unit03/q5-resonance",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Resonance",
    "fromId": "ligar-miner",
    "fromName": "Petra Vos",
    "fromRole": "Shift miner",
    "subject": "Air checks make sense now"
  },
  {
    "id": "unit03/q6-shape",
    "questKey": "unit03/q6-shape",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Molecular Shape",
    "fromId": "ligar-carter",
    "fromName": "Gus Tamm",
    "fromRole": "Ore carter",
    "subject": "Heard my boy whistle"
  },
  {
    "id": "unit03/q7-polarity",
    "questKey": "unit03/q7-polarity",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Polarity",
    "fromId": "ligar-guard",
    "fromName": "Ivo Strand",
    "fromRole": "Gate guard",
    "subject": "Lift lines are safe"
  },
  {
    "id": "unit03/q8-hybrid",
    "questKey": "unit03/q8-hybrid",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Hybridization",
    "fromId": "ligar-surveyor",
    "fromName": "Anselm Ruiz",
    "fromRole": "Surveyor",
    "subject": "Caught the weak rock early"
  },
  {
    "id": "unit03/q9-orbitals",
    "questKey": "unit03/q9-orbitals",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Molecular Orbitals",
    "fromId": "ligar-medic",
    "fromName": "Nkem Ade",
    "fromRole": "Field medic",
    "subject": "Fresh air is reaching them"
  },
  {
    "id": "unit03/q10-angles",
    "questKey": "unit03/q10-angles",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Odd Molecular Shapes",
    "fromId": "ligar-carter",
    "fromName": "Gus Tamm",
    "fromRole": "Ore carter",
    "subject": "I got the right drum this time"
  },
  {
    "id": "unit03/q11-deficient",
    "questKey": "unit03/q11-deficient",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Three-Center Bonds",
    "fromId": "ligar-guard",
    "fromName": "Ivo Strand",
    "fromRole": "Gate guard",
    "subject": "The floor’s clean"
  },
  {
    "id": "unit03/q12-unlike",
    "questKey": "unit03/q12-unlike",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Unlike-Atom Orbitals",
    "fromId": "ligar-chief",
    "fromName": "Hollis Brandt",
    "fromRole": "Rescue chief",
    "subject": "New filters on every line"
  },
  {
    "id": "unit03/q13-cells",
    "questKey": "unit03/q13-cells",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Metal Unit Cells",
    "fromId": "ligar-miner",
    "fromName": "Petra Vos",
    "fromRole": "Shift miner",
    "subject": "The pins are in"
  },
  {
    "id": "unit03/q14-ionic",
    "questKey": "unit03/q14-ionic",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Ionic Crystals",
    "fromId": "ligar-surveyor",
    "fromName": "Anselm Ruiz",
    "fromRole": "Surveyor",
    "subject": "I’m going to make another one"
  },
  {
    "id": "unit03/boss-warden",
    "questKey": "unit03/boss-warden",
    "worldId": "unit03",
    "worldName": "Ligar",
    "questTitle": "Basalt Warden",
    "fromId": "ligar-chief",
    "fromName": "Hollis Brandt",
    "fromRole": "Rescue chief",
    "subject": "Every last miner is out"
  },
  {
    "id": "unit04/q1-knocks",
    "questKey": "unit04/q1-knocks",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "Pressure and Temperature",
    "fromId": "bellows-gauges",
    "fromName": "Yusra Malik",
    "fromRole": "Gauge clerk",
    "subject": "My watch notes are trusted again"
  },
  {
    "id": "unit04/q2-laws",
    "questKey": "unit04/q2-laws",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "The Gas Laws",
    "fromId": "bellows-valves",
    "fromName": "Kasimir Lund",
    "fromRole": "Valve hand",
    "subject": "Three stuck valves loosened safely"
  },
  {
    "id": "unit04/q3-ideal",
    "questKey": "unit04/q3-ideal",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "The Ideal Gas Law",
    "fromId": "bellows-master",
    "fromName": "Odile Farrow",
    "fromRole": "Deck master",
    "subject": "First fuel deliveries made it down"
  },
  {
    "id": "unit04/q4-mixtures",
    "questKey": "unit04/q4-mixtures",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "Partial Pressures",
    "fromId": "bellows-rigger",
    "fromName": "Corin Hale",
    "fromRole": "Rigger",
    "subject": "North cables cleared before the wind"
  },
  {
    "id": "unit04/q5-speed",
    "questKey": "unit04/q5-speed",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "Effusion and Diffusion",
    "fromId": "bellows-firewatch",
    "fromName": "Dace Morrow",
    "fromRole": "Fire watch",
    "subject": "Finally put the extinguisher down"
  },
  {
    "id": "unit04/q6-real",
    "questKey": "unit04/q6-real",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "Real Gases",
    "fromId": "bellows-courier",
    "fromName": "Lennart Voss",
    "fromRole": "Cargo pilot",
    "subject": "Valley drop went smooth"
  },
  {
    "id": "unit04/boss-compressor",
    "questKey": "unit04/boss-compressor",
    "worldId": "unit04",
    "worldName": "Bellows",
    "questTitle": "The Compressor",
    "fromId": "bellows-master",
    "fromName": "Odile Farrow",
    "fromRole": "Deck master",
    "subject": "Towns below are warm tonight"
  },
  {
    "id": "unit05/q1-flow",
    "questKey": "unit05/q1-flow",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Heat and Temperature",
    "fromId": "ember-fitter",
    "fromName": "Ruben Acker",
    "fromRole": "Pipe fitter",
    "subject": "Heat pipes are warm again"
  },
  {
    "id": "unit05/q2-calorimetry",
    "questKey": "unit05/q2-calorimetry",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Calorimetry",
    "fromId": "ember-geologist",
    "fromName": "Theo Mbeki",
    "fromRole": "Vent geologist",
    "subject": "Town calmed down and my work is safe"
  },
  {
    "id": "unit05/q3-enthalpy",
    "questKey": "unit05/q3-enthalpy",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Enthalpy of Reaction",
    "fromId": "ember-cook",
    "fromName": "Wren Oduya",
    "fromRole": "Shelter cook",
    "subject": "Two hot pots bubbling tonight"
  },
  {
    "id": "unit05/q4-bonds",
    "questKey": "unit05/q4-bonds",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Bond Enthalpies",
    "fromId": "ember-heatcrew",
    "fromName": "Lars Brennan",
    "fromRole": "Heat crew",
    "subject": "Safe repairs on the ridge"
  },
  {
    "id": "unit05/q5-hess",
    "questKey": "unit05/q5-hess",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Hess's Law and Formation",
    "fromId": "ember-fitter",
    "fromName": "Ruben Acker",
    "fromRole": "Pipe fitter",
    "subject": "Cut that side pipe free cleanly"
  },
  {
    "id": "unit05/q6-entropy",
    "questKey": "unit05/q6-entropy",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Entropy",
    "fromId": "ember-pumps",
    "fromName": "Silas Grey",
    "fromRole": "Pump keeper",
    "subject": "East pump sounds smooth"
  },
  {
    "id": "unit05/q7-gibbs",
    "questKey": "unit05/q7-gibbs",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Free Energy",
    "fromId": "ember-warden",
    "fromName": "Agnes Thorne",
    "fromRole": "Shelter warden",
    "subject": "Families are back in their own beds"
  },
  {
    "id": "unit05/q8-work",
    "questKey": "unit05/q8-work",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Heat and Work",
    "fromId": "ember-pumps",
    "fromName": "Silas Grey",
    "fromRole": "Pump keeper",
    "subject": "The frost is gone"
  },
  {
    "id": "unit05/q9-lattice",
    "questKey": "unit05/q9-lattice",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "Building a Crystal",
    "fromId": "ember-geologist",
    "fromName": "Theo Mbeki",
    "fromRole": "Vent geologist",
    "subject": "What was in the cask"
  },
  {
    "id": "unit05/boss-crucible",
    "questKey": "unit05/boss-crucible",
    "worldId": "unit05",
    "worldName": "Ember Reach",
    "questTitle": "The Crucible",
    "fromId": "ember-warden",
    "fromName": "Agnes Thorne",
    "fromRole": "Shelter warden",
    "subject": "Warm roofs, mixed feelings"
  },
  {
    "id": "unit06/q1-states",
    "questKey": "unit06/q1-states",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "States of Matter",
    "fromId": "mirrowen-barge",
    "fromName": "Pim Doorn",
    "fromRole": "Boatman",
    "subject": "My boat is still solid wood"
  },
  {
    "id": "unit06/q2-grip",
    "questKey": "unit06/q2-grip",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Intermolecular Forces",
    "fromId": "mirrowen-cutter",
    "fromName": "Ragna Holt",
    "fromRole": "Ice cutter",
    "subject": "Now I see why my blades broke"
  },
  {
    "id": "unit06/q3-boil",
    "questKey": "unit06/q3-boil",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Vapor Pressure",
    "fromId": "mirrowen-crane",
    "fromName": "Joss Kell",
    "fromRole": "Crane driver",
    "subject": "First crane test went smoothly"
  },
  {
    "id": "unit06/q4-solids",
    "questKey": "unit06/q4-solids",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Types of Solids",
    "fromId": "mirrowen-dockwatch",
    "fromName": "Bertil Moss",
    "fromRole": "Dock watch",
    "subject": "Walkway swept safe"
  },
  {
    "id": "unit06/q5-crossing",
    "questKey": "unit06/q5-crossing",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Phase Changes",
    "fromId": "mirrowen-cutter",
    "fromName": "Ragna Holt",
    "fromRole": "Ice cutter",
    "subject": "Opened a path past the bend"
  },
  {
    "id": "unit06/q6-solution",
    "questKey": "unit06/q6-solution",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Solutions and Solubility",
    "fromId": "mirrowen-chemist",
    "fromName": "Elif Sander",
    "fromRole": "Water chemist",
    "subject": "First clear map of the spill"
  },
  {
    "id": "unit06/q11-measure",
    "questKey": "unit06/q11-measure",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Measuring and Making",
    "fromId": "mirrowen-chemist",
    "fromName": "Elif Sander",
    "fromRole": "Water chemist",
    "subject": "A bottle I can trust"
  },
  {
    "id": "unit06/q7-separate",
    "questKey": "unit06/q7-separate",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Separating Mixtures",
    "fromId": "mirrowen-chemist",
    "fromName": "Elif Sander",
    "fromRole": "Water chemist",
    "subject": "Drinking water passed clean"
  },
  {
    "id": "unit06/q10-closed",
    "questKey": "unit06/q10-closed",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Closed Containers",
    "fromId": "mirrowen-crane",
    "fromName": "Joss Kell",
    "fromRole": "Crane driver",
    "subject": "Nothing else has gone off"
  },
  {
    "id": "unit06/q8-fraction",
    "questKey": "unit06/q8-fraction",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Mole Fraction and Vapor",
    "fromId": "mirrowen-barge",
    "fromName": "Pim Doorn",
    "fromRole": "Boatman",
    "subject": "The stove on the boat"
  },
  {
    "id": "unit06/q9-particles",
    "questKey": "unit06/q9-particles",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "Counting Particles",
    "fromId": "mirrowen-dockwatch",
    "fromName": "Bertil Moss",
    "fromRole": "Dock watch",
    "subject": "Dry boots"
  },
  {
    "id": "unit06/boss-undertow",
    "questKey": "unit06/boss-undertow",
    "worldId": "unit06",
    "worldName": "Mirrowen",
    "questTitle": "The Undertow",
    "fromId": "mirrowen-harbour",
    "fromName": "Lise Arden",
    "fromRole": "Harbourmaster",
    "subject": "The medicine boat is in"
  },
  {
    "id": "unit07/q2-names",
    "questKey": "unit07/q2-names",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Names and Formulas",
    "fromId": "kettle-clerk",
    "fromName": "Felix Ambry",
    "fromRole": "Night clerk",
    "subject": "Shipping sheets make sense again"
  },
  {
    "id": "unit07/q3-change",
    "questKey": "unit07/q3-change",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Physical or Chemical",
    "fromId": "kettle-loader",
    "fromName": "Nils Corran",
    "fromRole": "Ore loader",
    "subject": "Loading ramp is open again"
  },
  {
    "id": "unit07/q4-balance",
    "questKey": "unit07/q4-balance",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Balancing Equations",
    "fromId": "kettle-assayer",
    "fromName": "Hana Ostrova",
    "fromRole": "Lab tester",
    "subject": "They accepted my backup notes"
  },
  {
    "id": "unit07/q5-ionic",
    "questKey": "unit07/q5-ionic",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Net Ionic Equations",
    "fromId": "kettle-furnace",
    "fromName": "Toma Grieg",
    "fromRole": "Furnace hand",
    "subject": "Found out what turned the water yellow"
  },
  {
    "id": "unit07/q6-stoich",
    "questKey": "unit07/q6-stoich",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Stoichiometry",
    "fromId": "kettle-weigh",
    "fromName": "Aurelio Benn",
    "fromRole": "Weighmaster",
    "subject": "The charges are dropped"
  },
  {
    "id": "unit07/q8-kinds",
    "questKey": "unit07/q8-kinds",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Reaction Types",
    "fromId": "kettle-furnace",
    "fromName": "Toma Grieg",
    "fromRole": "Furnace hand",
    "subject": "Found which batches cracked the walls"
  },
  {
    "id": "unit07/q12-predict",
    "questKey": "unit07/q12-predict",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Predicting Products",
    "fromId": "kettle-boss",
    "fromName": "Magda Rusk",
    "fromRole": "Furnace boss",
    "subject": "Every drum is empty"
  },
  {
    "id": "unit07/q11-leftover",
    "questKey": "unit07/q11-leftover",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "After the Reaction",
    "fromId": "kettle-furnace",
    "fromName": "Toma Grieg",
    "fromRole": "Furnace hand",
    "subject": "The rinse water is safe to let go"
  },
  {
    "id": "unit07/q10-formula",
    "questKey": "unit07/q10-formula",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Finding a Formula",
    "fromId": "kettle-loader",
    "fromName": "Nils Corran",
    "fromRole": "Ore loader",
    "subject": "We know what the black dust is"
  },
  {
    "id": "unit07/q9-hsab",
    "questKey": "unit07/q9-hsab",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Hard–Soft Ions",
    "fromId": "kettle-assayer",
    "fromName": "Hana Ostrova",
    "fromRole": "Lab tester",
    "subject": "Saved the mixed metal batch"
  },
  {
    "id": "unit07/q13-colors",
    "questKey": "unit07/q13-colors",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Colors of Ions",
    "fromId": "kettle-loader",
    "fromName": "Nils Corran",
    "fromRole": "Ore loader",
    "subject": "It was barium"
  },
  {
    "id": "unit07/q14-tests",
    "questKey": "unit07/q14-tests",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Naming an Unknown",
    "fromId": "kettle-assayer",
    "fromName": "Hana Ostrova",
    "fromRole": "Lab tester",
    "subject": "What was on my floor"
  },
  {
    "id": "unit07/q15-metals",
    "questKey": "unit07/q15-metals",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Reactions of Metals",
    "fromId": "kettle-boss",
    "fromName": "Magda Rusk",
    "fromRole": "Furnace boss",
    "subject": "The night man is back"
  },
  {
    "id": "unit07/q16-nonmetals",
    "questKey": "unit07/q16-nonmetals",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Reactions of Nonmetals",
    "fromId": "kettle-clerk",
    "fromName": "Felix Ambry",
    "fromRole": "Night clerk",
    "subject": "The washroom is open again"
  },
  {
    "id": "unit07/boss-golem",
    "questKey": "unit07/boss-golem",
    "worldId": "unit07",
    "worldName": "Kettle",
    "questTitle": "Recipe Golem",
    "fromId": "kettle-boss",
    "fromName": "Magda Rusk",
    "fromRole": "Furnace boss",
    "subject": "Keys are back in our hands"
  },
  {
    "id": "unit08/q1-both",
    "questKey": "unit08/q1-both",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Dynamic Equilibrium",
    "fromId": "teeter-warden",
    "fromName": "Abram Fisk",
    "fromRole": "Pond warden",
    "subject": "We get to keep our house"
  },
  {
    "id": "unit08/q2-k",
    "questKey": "unit08/q2-k",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Equilibrium Constant",
    "fromId": "teeter-sampler",
    "fromName": "Ottilie Brand",
    "fromRole": "Brine sampler",
    "subject": "Inspectors signed without a mark"
  },
  {
    "id": "unit08/q3-q",
    "questKey": "unit08/q3-q",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Reaction Quotient",
    "fromId": "teeter-surveyor",
    "fromName": "Hugo Lantz",
    "fromRole": "Terrace surveyor",
    "subject": "The stone wall held dry"
  },
  {
    "id": "unit08/q4-properties",
    "questKey": "unit08/q4-properties",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Manipulating $K$",
    "fromId": "teeter-surveyor",
    "fromName": "Hugo Lantz",
    "fromRole": "Terrace surveyor",
    "subject": "My wall map is checked"
  },
  {
    "id": "unit08/q5-ice",
    "questKey": "unit08/q5-ice",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Equilibrium Concentrations",
    "fromId": "teeter-sampler",
    "fromName": "Ottilie Brand",
    "fromRole": "Brine sampler",
    "subject": "Found the pond making extra salt"
  },
  {
    "id": "unit08/q6-lean",
    "questKey": "unit08/q6-lean",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Le Chatelier’s Principle",
    "fromId": "teeter-pumps",
    "fromName": "Cass Okafor",
    "fromRole": "Pump mechanic",
    "subject": "Pump motors stayed cool all night"
  },
  {
    "id": "unit08/q7-dissolve",
    "questKey": "unit08/q7-dissolve",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Solubility Equilibria",
    "fromId": "teeter-raker",
    "fromName": "Jonah Wick",
    "fromRole": "Salt raker",
    "subject": "Lightest shift all month"
  },
  {
    "id": "unit08/q8-free",
    "questKey": "unit08/q8-free",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Free Energy and $K$",
    "fromId": "teeter-oldhand",
    "fromName": "Ezra Pine",
    "fromRole": "Retired raker",
    "subject": "Still leaving the porch lamp lit"
  },
  {
    "id": "unit08/q9-slope",
    "questKey": "unit08/q9-slope",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "$\\Delta G$ at Any Moment",
    "fromId": "teeter-surveyor",
    "fromName": "Hugo Lantz",
    "fromRole": "Terrace surveyor",
    "subject": "The corner stones are set"
  },
  {
    "id": "unit08/q10-pressure",
    "questKey": "unit08/q10-pressure",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Pressure Constants",
    "fromId": "teeter-pumps",
    "fromName": "Cass Okafor",
    "fromRole": "Pump mechanic",
    "subject": "The tank is where it should be"
  },
  {
    "id": "unit08/q11-select",
    "questKey": "unit08/q11-select",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "Selective Precipitation",
    "fromId": "teeter-raker",
    "fromName": "Jonah Wick",
    "fromRole": "Salt raker",
    "subject": "A clean bucket at last"
  },
  {
    "id": "unit08/boss-tipper",
    "questKey": "unit08/boss-tipper",
    "worldId": "unit08",
    "worldName": "Teeter",
    "questTitle": "The Tipper",
    "fromId": "teeter-warden",
    "fromName": "Abram Fisk",
    "fromRole": "Pond warden",
    "subject": "Hidden pumps are quiet"
  },
  {
    "id": "unit09/q1-handover",
    "questKey": "unit09/q1-handover",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Proton Transfer",
    "fromId": "verdigris-guide",
    "fromName": "Tobiah Reed",
    "fromRole": "Marsh guide",
    "subject": "Town hall finally listened"
  },
  {
    "id": "unit09/q2-scale",
    "questKey": "unit09/q2-scale",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "pH and pOH",
    "fromId": "verdigris-intake",
    "fromName": "Kofi Mensah",
    "fromRole": "Intake engineer",
    "subject": "Catching surges before high tide"
  },
  {
    "id": "unit09/q3-weak",
    "questKey": "unit09/q3-weak",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Weak Acids and Bases",
    "fromId": "verdigris-rigger",
    "fromName": "Matthias Kern",
    "fromRole": "Mast rigger",
    "subject": "Tower three anchor is solid"
  },
  {
    "id": "unit09/q4-structure",
    "questKey": "unit09/q4-structure",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Acid Strength and Structure",
    "fromId": "verdigris-guide",
    "fromName": "Tobiah Reed",
    "fromRole": "Marsh guide",
    "subject": "Found the harshest runoff pipe"
  },
  {
    "id": "unit09/q5-salts",
    "questKey": "unit09/q5-salts",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Neutralization and Salts",
    "fromId": "verdigris-medic",
    "fromName": "Rhea Lund",
    "fromRole": "Fort medic",
    "subject": "Empty clinic beds today"
  },
  {
    "id": "unit09/q9-titrate",
    "questKey": "unit09/q9-titrate",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Titration",
    "fromId": "verdigris-medic",
    "fromName": "Rhea Lund",
    "fromRole": "Fort medic",
    "subject": "Every barrel is labeled accurately"
  },
  {
    "id": "unit09/q6-titrate",
    "questKey": "unit09/q6-titrate",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Titration Curves",
    "fromId": "verdigris-sentry",
    "fromName": "Sigurd Vale",
    "fromRole": "Fort sentry",
    "subject": "Gate path is safe again"
  },
  {
    "id": "unit09/q7-buffer",
    "questKey": "unit09/q7-buffer",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Buffers",
    "fromId": "verdigris-intake",
    "fromName": "Kofi Mensah",
    "fromRole": "Intake engineer",
    "subject": "My kids drank clean water tonight"
  },
  {
    "id": "unit09/q8-capacity",
    "questKey": "unit09/q8-capacity",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Buffer Capacity",
    "fromId": "verdigris-rigger",
    "fromName": "Matthias Kern",
    "fromRole": "Mast rigger",
    "subject": "Storm safety margin is set"
  },
  {
    "id": "unit09/q10-polyprotic",
    "questKey": "unit09/q10-polyprotic",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Polyprotic Acids",
    "fromId": "verdigris-medic",
    "fromName": "Rhea Lund",
    "fromRole": "Fort medic",
    "subject": "He can see again"
  },
  {
    "id": "unit09/q11-solids",
    "questKey": "unit09/q11-solids",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "Solubility and pH",
    "fromId": "verdigris-intake",
    "fromName": "Kofi Mensah",
    "fromRole": "Intake engineer",
    "subject": "Water on my street"
  },
  {
    "id": "unit09/boss-leach",
    "questKey": "unit09/boss-leach",
    "worldId": "unit09",
    "worldName": "Verdigris",
    "questTitle": "The Leach",
    "fromId": "verdigris-radio",
    "fromName": "Delphine Aske",
    "fromRole": "Radio operator",
    "subject": "All three villages came in clear"
  },
  {
    "id": "unit10/q1-halves",
    "questKey": "unit10/q1-halves",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Oxidation & Redox",
    "fromId": "brinewire-lineman",
    "fromName": "Dorian Platt",
    "fromRole": "Lineman",
    "subject": "Tower four feels solid again"
  },
  {
    "id": "unit10/q2-activity",
    "questKey": "unit10/q2-activity",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Balancing Redox",
    "fromId": "brinewire-pools",
    "fromName": "Wendel Graf",
    "fromRole": "Pool keeper",
    "subject": "Everyone stopped muttering about magic mud"
  },
  {
    "id": "unit10/q3-galvanic",
    "questKey": "unit10/q3-galvanic",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Activity & Galvanic",
    "fromId": "brinewire-cells",
    "fromName": "Arun Sethi",
    "fromRole": "Cell technician",
    "subject": "Clinic backups are all green"
  },
  {
    "id": "unit10/q4-potential",
    "questKey": "unit10/q4-potential",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Cell Potential",
    "fromId": "brinewire-meter",
    "fromName": "Noor Haddad",
    "fromRole": "Meter reader",
    "subject": "Town bills got fixed this morning"
  },
  {
    "id": "unit10/q5-load",
    "questKey": "unit10/q5-load",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Nernst Equation",
    "fromId": "brinewire-patrol",
    "fromName": "Ambrose Tull",
    "fromRole": "Night patrol",
    "subject": "Radio held clear till sunrise"
  },
  {
    "id": "unit10/q6-electrolysis",
    "questKey": "unit10/q6-electrolysis",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Electrolysis",
    "fromId": "brinewire-super",
    "fromName": "Ilse Varga",
    "fromRole": "Grid supervisor",
    "subject": "Clinics have steady power again"
  },
  {
    "id": "unit10/q7-agents",
    "questKey": "unit10/q7-agents",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Redox in Depth",
    "fromId": "brinewire-pools",
    "fromName": "Wendel Graf",
    "fromRole": "Pool keeper",
    "subject": "The brown pool"
  },
  {
    "id": "unit10/q8-compete",
    "questKey": "unit10/q8-compete",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Which Ion Goes First",
    "fromId": "brinewire-cells",
    "fromName": "Arun Sethi",
    "fromRole": "Cell technician",
    "subject": "The two crates"
  },
  {
    "id": "unit10/q9-ladder",
    "questKey": "unit10/q9-ladder",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Reduction Ladders",
    "fromId": "brinewire-lineman",
    "fromName": "Dorian Platt",
    "fromRole": "Lineman",
    "subject": "The south side is wired"
  },
  {
    "id": "unit10/q10-meter",
    "questKey": "unit10/q10-meter",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "Cells as Instruments",
    "fromId": "brinewire-meter",
    "fromName": "Noor Haddad",
    "fromRole": "Meter reader",
    "subject": "The clinic has its answer"
  },
  {
    "id": "unit10/boss-clamp",
    "questKey": "unit10/boss-clamp",
    "worldId": "unit10",
    "worldName": "Brinewire",
    "questTitle": "The Clamp",
    "fromId": "brinewire-super",
    "fromName": "Ilse Varga",
    "fromRole": "Grid supervisor",
    "subject": "Bought pastries for the morning crew"
  },
  {
    "id": "unit11/q1-watch",
    "questKey": "unit11/q1-watch",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Reaction Rates",
    "fromId": "quicklight-control",
    "fromName": "Mirela Pask",
    "fromRole": "Control operator",
    "subject": "Back on solo night watch"
  },
  {
    "id": "unit11/q2-law",
    "questKey": "unit11/q2-law",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "The Rate Law",
    "fromId": "quicklight-tanker",
    "fromName": "Bastian Rowe",
    "fromRole": "Tanker driver",
    "subject": "Made it home for pancakes"
  },
  {
    "id": "unit11/q3-time",
    "questKey": "unit11/q3-time",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Integrated Rate Laws",
    "fromId": "quicklight-weather",
    "fromName": "June Arkwright",
    "fromRole": "Weather watch",
    "subject": "Storm timing is locked in"
  },
  {
    "id": "unit11/q4-collide",
    "questKey": "unit11/q4-collide",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Activation Energy",
    "fromId": "quicklight-radio",
    "fromName": "Caspar Lind",
    "fromRole": "Radio clerk",
    "subject": "Still listening on the quiet line"
  },
  {
    "id": "unit11/q5-steps",
    "questKey": "unit11/q5-steps",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Reaction Mechanisms",
    "fromId": "quicklight-sweeper",
    "fromName": "Lio Danek",
    "fromRole": "Vent sweeper",
    "subject": "Breathing cleaner today"
  },
  {
    "id": "unit11/q6-shortcut",
    "questKey": "unit11/q6-shortcut",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Catalysts",
    "fromId": "quicklight-chief",
    "fromName": "Ottavio Brask",
    "fromRole": "Tower chief",
    "subject": "My crew is cleared"
  },
  {
    "id": "unit11/q7-orders",
    "questKey": "unit11/q7-orders",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Rate Laws in the Lab",
    "fromId": "quicklight-weather",
    "fromName": "June Arkwright",
    "fromRole": "Weather watch",
    "subject": "The spare tank has a time now"
  },
  {
    "id": "unit11/q9-paths",
    "questKey": "unit11/q9-paths",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "Competing Reactions",
    "fromId": "quicklight-tanker",
    "fromName": "Bastian Rowe",
    "fromRole": "Tanker driver",
    "subject": "It was never my delivery"
  },
  {
    "id": "unit11/q8-steady",
    "questKey": "unit11/q8-steady",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "A Steady Middle",
    "fromId": "quicklight-control",
    "fromName": "Mirela Pask",
    "fromRole": "Control operator",
    "subject": "I can read that alarm now"
  },
  {
    "id": "unit11/boss-flare",
    "questKey": "unit11/boss-flare",
    "worldId": "unit11",
    "worldName": "Quicklight",
    "questTitle": "The Flare",
    "fromId": "quicklight-chief",
    "fromName": "Ottavio Brask",
    "fromRole": "Tower chief",
    "subject": "That note will stay with me"
  },
  {
    "id": "unit12/q1-dblock",
    "questKey": "unit12/q1-dblock",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "The d-Block",
    "fromId": "lodestone-assay",
    "fromName": "Saskia Imre",
    "fromRole": "Ore tester",
    "subject": "The truck left on time"
  },
  {
    "id": "unit12/q2-charges",
    "questKey": "unit12/q2-charges",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Oxidation States",
    "fromId": "lodestone-tally",
    "fromName": "Remy Osei",
    "fromRole": "Shipping clerk",
    "subject": "My retirement savings are safe"
  },
  {
    "id": "unit12/q3-complex",
    "questKey": "unit12/q3-complex",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Complex Ions",
    "fromId": "lodestone-hauler",
    "fromName": "Yara Solis",
    "fromRole": "Hauler driver",
    "subject": "Every truck ran today"
  },
  {
    "id": "unit12/q4-shapes",
    "questKey": "unit12/q4-shapes",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Shapes and Isomers",
    "fromId": "lodestone-crane",
    "fromName": "Hal Brody",
    "fromRole": "Crane rigger",
    "subject": "Buyers cleared our loading area"
  },
  {
    "id": "unit12/q5-colour",
    "questKey": "unit12/q5-colour",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Color From Split Orbitals",
    "fromId": "lodestone-guard",
    "fromName": "Pavel Oster",
    "fromRole": "Gate guard",
    "subject": "They threw out my write-up"
  },
  {
    "id": "unit12/q6-spin",
    "questKey": "unit12/q6-spin",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Magnetism",
    "fromId": "lodestone-foreman",
    "fromName": "Teodor Valk",
    "fromRole": "Canyon foreman",
    "subject": "Our contract is safe"
  },
  {
    "id": "unit12/q7-isomers",
    "questKey": "unit12/q7-isomers",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Isomers of Complexes",
    "fromId": "lodestone-tally",
    "fromName": "Remy Osei",
    "fromRole": "Shipping clerk",
    "subject": "The two drums"
  },
  {
    "id": "unit12/q8-field",
    "questKey": "unit12/q8-field",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Reading the Field",
    "fromId": "lodestone-assay",
    "fromName": "Saskia Imre",
    "fromRole": "Ore tester",
    "subject": "The heavy load"
  },
  {
    "id": "unit12/q9-bands",
    "questKey": "unit12/q9-bands",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "Bands and Semiconductors",
    "fromId": "lodestone-hauler",
    "fromName": "Yara Solis",
    "fromRole": "Hauler driver",
    "subject": "I drove all the way up"
  },
  {
    "id": "unit12/boss-coil",
    "questKey": "unit12/boss-coil",
    "worldId": "unit12",
    "worldName": "Lodestone",
    "questTitle": "The Coil",
    "fromId": "lodestone-foreman",
    "fromName": "Teodor Valk",
    "fromRole": "Canyon foreman",
    "subject": "Our canyon is ours again"
  },
  {
    "id": "unit13/s1-basics",
    "questKey": "unit13/s1-basics",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "The Basics",
    "fromId": "thornmere-guide",
    "fromName": "Morwen Ashby",
    "fromRole": "Swamp guide",
    "subject": "People stopped fearing shadows"
  },
  {
    "id": "unit13/s2-nucleophiles",
    "questKey": "unit13/s2-nucleophiles",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "Nucleophilic Attacks",
    "fromId": "thornmere-reeds",
    "fromName": "Elias Fenn",
    "fromRole": "Reed cutter",
    "subject": "Good reeds for the last roof"
  },
  {
    "id": "unit13/s3-groups",
    "questKey": "unit13/s3-groups",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "Functional Groups",
    "fromId": "thornmere-chemist",
    "fromName": "Ivo Kalnins",
    "fromRole": "Field chemist",
    "subject": "Found the weak spot in the plastic"
  },
  {
    "id": "unit13/s4-stereo",
    "questKey": "unit13/s4-stereo",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "Stereochemistry and Regioselectivity",
    "fromId": "thornmere-salvage",
    "fromName": "Brann Hollow",
    "fromRole": "Salvager",
    "subject": "My back is healing up"
  },
  {
    "id": "unit13/s5-rings",
    "questKey": "unit13/s5-rings",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "Rings",
    "fromId": "thornmere-lookout",
    "fromName": "Gideon Marsh",
    "fromRole": "Lookout",
    "subject": "Nora is weaving baskets again"
  },
  {
    "id": "unit13/s6-spectra",
    "questKey": "unit13/s6-spectra",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "Spectroscopy",
    "fromId": "thornmere-chemist",
    "fromName": "Ivo Kalnins",
    "fromRole": "Field chemist",
    "subject": "Named the exact solvent in the water"
  },
  {
    "id": "unit13/s7-biochem",
    "questKey": "unit13/s7-biochem",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "Biochemistry",
    "fromId": "thornmere-medic",
    "fromName": "Tamsin Orr",
    "fromRole": "Camp medic",
    "subject": "The clinic felt calm tonight"
  },
  {
    "id": "unit13/boss-carapace",
    "questKey": "unit13/boss-carapace",
    "worldId": "unit13",
    "worldName": "Thornmere",
    "questTitle": "The Carapace",
    "fromId": "thornmere-guide",
    "fromName": "Morwen Ashby",
    "fromRole": "Swamp guide",
    "subject": "Thick lead behind the plastic"
  },
  {
    "id": "unit14/q1-still-warm",
    "questKey": "unit14/q1-still-warm",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "Radioactive Decay",
    "fromId": "cinderhalo-ranger",
    "fromName": "Aldo Penhale",
    "fromRole": "Crater ranger",
    "subject": "Everyone moved behind the safe line"
  },
  {
    "id": "unit14/q2-what-comes-off",
    "questKey": "unit14/q2-what-comes-off",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "Types of Radiation",
    "fromId": "cinderhalo-monitor",
    "fromName": "Oskar Thale",
    "fromRole": "Radiation monitor",
    "subject": "Clean badges tonight"
  },
  {
    "id": "unit14/q3-equations",
    "questKey": "unit14/q3-equations",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "Nuclear Equations",
    "fromId": "cinderhalo-veteran",
    "fromName": "Benedikt Aro",
    "fromRole": "Retired operator",
    "subject": "Found two of my old apprentices"
  },
  {
    "id": "unit14/q4-stability",
    "questKey": "unit14/q4-stability",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "Nuclear Stability",
    "fromId": "cinderhalo-fire",
    "fromName": "Marek Calder",
    "fromRole": "Fire crew",
    "subject": "Steam is thinning on the lake"
  },
  {
    "id": "unit14/q5-half-gone",
    "questKey": "unit14/q5-half-gone",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "Half-Life",
    "fromId": "cinderhalo-envoy",
    "fromName": "Nadia Ferro",
    "fromRole": "Guild envoy",
    "subject": "Sent three copies of the truth"
  },
  {
    "id": "unit14/q6-shortfall",
    "questKey": "unit14/q6-shortfall",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "Binding Energy",
    "fromId": "cinderhalo-engineer",
    "fromName": "Agathe Rennick",
    "fromRole": "Reactor engineer",
    "subject": "No more guessing on the cooling log"
  },
  {
    "id": "unit14/boss-core",
    "questKey": "unit14/boss-core",
    "worldId": "unit14",
    "worldName": "Cinder Halo",
    "questTitle": "The Transmutation Core",
    "fromId": "cinderhalo-engineer",
    "fromName": "Agathe Rennick",
    "fromRole": "Reactor engineer",
    "subject": "The reactor is cool and they are coming home"
  },
  {
    "id": "unit15/l01-standard",
    "questKey": "unit15/l01-standard",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Two Solutions of Copper",
    "fromId": "touchstone-head",
    "fromName": "Beatrix Colm",
    "fromRole": "Head chemist",
    "subject": "Your flask has a label now"
  },
  {
    "id": "unit15/l02-color",
    "questKey": "unit15/l02-color",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Copper in Brass",
    "fromId": "touchstone-head",
    "fromName": "Beatrix Colm",
    "fromRole": "Head chemist",
    "subject": "The brass fitting"
  },
  {
    "id": "unit15/l03-titrate",
    "questKey": "unit15/l03-titrate",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Titrating Vinegar",
    "fromId": "touchstone-glass",
    "fromName": "Hesper Doyle",
    "fromRole": "Glass keeper",
    "subject": "About that vinegar"
  },
  {
    "id": "unit15/l04-heat",
    "questKey": "unit15/l04-heat",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "A Salt for a Hand Warmer",
    "fromId": "touchstone-boiler",
    "fromName": "Garrick Stroud",
    "fromRole": "Boiler keeper",
    "subject": "Warm hands"
  },
  {
    "id": "unit15/l05-gravimetric",
    "questKey": "unit15/l05-gravimetric",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Sulfate by Mass",
    "fromId": "touchstone-weigher",
    "fromName": "Tadeo Lunn",
    "fromRole": "Weigher",
    "subject": "The mass did not change"
  },
  {
    "id": "unit15/l06-rate",
    "questKey": "unit15/l06-rate",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "The Fading Violet",
    "fromId": "touchstone-boiler",
    "fromName": "Garrick Stroud",
    "fromRole": "Boiler keeper",
    "subject": "The violet stain"
  },
  {
    "id": "unit15/l07-spots",
    "questKey": "unit15/l07-spots",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Dyes in a Drink",
    "fromId": "touchstone-carrier",
    "fromName": "Nell Farraday",
    "fromRole": "Sample carrier",
    "subject": "Two dyes, not one"
  },
  {
    "id": "unit15/l08-purify",
    "questKey": "unit15/l08-purify",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Cleaning a Crude Acid",
    "fromId": "touchstone-weigher",
    "fromName": "Tadeo Lunn",
    "fromRole": "Weigher",
    "subject": "White crystals"
  },
  {
    "id": "unit15/l09-peroxide",
    "questKey": "unit15/l09-peroxide",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Peroxide from the Drugstore",
    "fromId": "touchstone-glass",
    "fromName": "Hesper Doyle",
    "fromRole": "Glass keeper",
    "subject": "The old bottle"
  },
  {
    "id": "unit15/l10-clock",
    "questKey": "unit15/l10-clock",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "The Iodine Clock",
    "fromId": "touchstone-glass",
    "fromName": "Hesper Doyle",
    "fromRole": "Glass keeper",
    "subject": "It went blue"
  },
  {
    "id": "unit15/l11-iodometry",
    "questKey": "unit15/l11-iodometry",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Copper by Iodine",
    "fromId": "touchstone-glass",
    "fromName": "Hesper Doyle",
    "fromRole": "Glass keeper",
    "subject": "The blue that goes away"
  },
  {
    "id": "unit15/l12-buffer",
    "questKey": "unit15/l12-buffer",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "A Buffer to Order",
    "fromId": "touchstone-head",
    "fromName": "Beatrix Colm",
    "fromRole": "Head chemist",
    "subject": "It held"
  },
  {
    "id": "unit15/l13-bottles",
    "questKey": "unit15/l13-bottles",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Six Bottles",
    "fromId": "touchstone-carrier",
    "fromName": "Nell Farraday",
    "fromRole": "Sample carrier",
    "subject": "Six labels, tied with wire"
  },
  {
    "id": "unit15/l14-shell",
    "questKey": "unit15/l14-shell",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Calcium Carbonate in Eggshell",
    "fromId": "touchstone-weigher",
    "fromName": "Tadeo Lunn",
    "fromRole": "Weigher",
    "subject": "The hens are fine"
  },
  {
    "id": "unit15/l15-mixture",
    "questKey": "unit15/l15-mixture",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "Two Solids, One Jar",
    "fromId": "touchstone-carrier",
    "fromName": "Nell Farraday",
    "fromRole": "Sample carrier",
    "subject": "Two jars now"
  },
  {
    "id": "unit15/l16-two-ways",
    "questKey": "unit15/l16-two-ways",
    "worldId": "unit15",
    "worldName": "Touchstone",
    "questTitle": "One Molar Mass, Two Ways",
    "fromId": "touchstone-head",
    "fromName": "Beatrix Colm",
    "fromRole": "Head chemist",
    "subject": "Signed"
  }
].map(m => Object.freeze(m)));

const BY_QUEST = new Map(INBOX_INDEX.map(m => [m.questKey, m]));
const ORDER_BY_QUEST = new Map(INBOX_INDEX.map((m, i) => [m.questKey, i]));

/** Metadata for the message sent when questKey is completed, or null. */
export function inboxMetaForQuest(questKey) {
  return BY_QUEST.get(questKey) || null;
}

/** Unlocked message metadata, newest first by completion timestamp (road-order tie-breaker). */
export function unlockedInboxMeta(learnMap) {
  const out = [];
  if (!learnMap || typeof learnMap !== 'object') return out;
  for (const m of INBOX_INDEX) {
    const rec = learnMap[m.questKey];
    if (rec && rec.completedAt) {
      out.push({ ...m, completedAt: rec.completedAt });
    }
  }
  out.sort((a, b) => {
    const ta = String(a.completedAt || '');
    const tb = String(b.completedAt || '');
    if (ta !== tb) return tb.localeCompare(ta);
    return (ORDER_BY_QUEST.get(b.questKey) || 0) - (ORDER_BY_QUEST.get(a.questKey) || 0);
  });
  return out;
}

/** Count of unlocked messages not yet marked read. */
export function unreadInboxCount(learnMap, readIds) {
  if (!learnMap || typeof learnMap !== 'object') return 0;
  const read = new Set(Array.isArray(readIds) ? readIds : []);
  let n = 0;
  for (const m of INBOX_INDEX) {
    if (learnMap[m.questKey]?.completedAt && !read.has(m.id)) n++;
  }
  return n;
}
