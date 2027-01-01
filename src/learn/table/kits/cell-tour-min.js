/**
 * kits/cell-tour-min.js — the words of Brinewire's Tour, as short as they can be (<= 12 words each).
 * Loaded after every `cell-<name>-tour.js`, so these replace theirs.
 */
import { addTourText } from '../tour.js';

const f = (title, text) => ({ title, text, dials: false });

addTourText({
  'cell:cellmicro': f('Close-up', 'Inspect atoms, ions, and moving electrons up close.'),
  'cell:cellpickgrid': f('Selector', 'Tap each matching card to highlight it, then press Submit.'),
  'cell:cellledger': f('Half-reaction board', 'Use + and − buttons to balance atoms and charge.'),
  'cell:celltally': f('Electron balance', 'Shows total electrons emitted and electrons absorbed.'),
  'cell:cellscene': f('Model', 'Live 3D view of atoms, ions, and moving electrons.'),
  'cell:cellredox': f('Beaker', 'Compare Before and After: solid spheres are atoms, rings are ions.'),
  'cell:cellprobe': f('Number probe', 'Drag a card into the slot to read oxidation numbers.'),
  'cell:celldip': f('Dip rack', 'Drag a metal bar directly into a 3D beaker.'),
  'cell:celldipnails': f('Nails in brine', 'Press Leave a Week, then inspect each nail.'),
  'cell:cellgalv': f('Cell', 'Place any loose parts, then press Run to test the cell.'),
  'cell:cellgalvplot': f('Current plot', 'Plots electric current in amperes over time.'),
  'cell:cellgalvbal': f('Balance', 'Drag a strip onto the pan to measure its mass.'),
  'cell:cellboard': f('Potential board', 'Drag an electrode into the slot to read its voltage.'),
  'cell:cellrig': f('Cell', 'Press Run to wire the cell and check the indicator.'),
  'cell:cellloadrun': f('Cell under load', 'Press Run to watch the voltage fall and ions change.'),
  'cell:cellloadread': f('Voltmeter', 'Set the concentration dial, then press Run to read voltage.'),
  'cell:cellloadcc': f('Two beakers', 'Press Run to see which electrode electrons leave.'),
  'cell:cellsupply': f('Power supply', 'Set voltage and electron direction dials, then press Run.'),
  'cell:oxcount': f('Bond electrons', 'Tap a molecule to see which atom counts each bond\'s electrons.'),
  'cell:oxmean': f('Two sulfur ions', 'Tap an ion to count its oxygen and sulfur atoms.'),
  'cell:oxbase': f('Two halves', 'Tap a number to take that half-reaction that many times.'),
  'cell:oxboth': f('Chlorine in base', 'Tap "After" and follow each chlorine on the ladder.'),
  'cell:oxready': f('Three solutions', 'Compare how much acid or base each purple solution holds.'),
  'cell:oxmedium': f('Permanganate', 'Tap a solution to see what permanganate turns into there.'),
  'cell:oxburet': f('Burette', 'Tap a volume to run permanganate in. Stop when pink stays.'),
  'cell:cathready': f('Mixed bath', 'This shows the three ions before the supply is turned on.'),
  'cell:onecath': f('One cathode', 'Tap a potential to see which metals coat the plate.'),
  'cell:leftover': f('Silver left', 'The line shows silver\'s potential as its ions run out.'),
  'cell:inwater': f('Four baths', 'Tap a salt to read what came off its cathode.'),
  'cell:coating': f('Copper bath', 'Read the current, the time and the copper on the plate.'),
  'cell:leadacid': f('Battery cell', 'Tap a state to see the plates and the liquid.'),
  'cell:twocans': f('Two cans', 'Tap an hour to read both voltages at the same load.'),
  'cell:fuels': f('Fuel cell', 'Tap a fuel to read its free energy.'),
  'cell:lightcell': f('Light cells', 'Tap a lamp and read the voltage of each cell.'),
  'cell:selector': f('Answer panel', 'Turn the dial or tap an option to answer.')
}, {
  celldipstrip: ['Metal strip', 'Drag into a beaker to test (or rail to rank).'],
  cellgalvtube: ['Salt tube', 'Drag into the slot between beakers, then press Run.'],
  cellgalvrod: ['Glass rod', 'Drag into the slot between beakers to test it.'],
  cellgalvwire: ['Second wire', 'Drag into the slot between beakers to test it.'],
  cellgalvstrip: ['Metal strip', 'Drag onto the balance pan or into a beaker slot.'],
  cellelectrode: ['Metal electrode', 'Drag into the board slot to read its voltage.'],
  cellsupplypack: ['Zn–Cu cell', 'Drag into the chain slots to stack voltage.'],
  cellsupplyplate: ['Plated strip', 'Drag onto the balance pan to measure the plated mass.'],
  cellgas: ['Gas bubble', 'Drag under a matching gas tube.'],
  cellcan: ['Cell can', 'Drag onto the rail from lowest to highest voltage.'],
  'cell:tag': ['Name card', 'Drag into the matching slot.'],
  'cell:note': ['Prediction card', 'Choose an option below, then press Submit.'],
  'cell:chip': ['Notation token', 'Drag onto the rail in cell-notation order.']
});
