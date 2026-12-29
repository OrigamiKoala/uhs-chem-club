/**
 * tour-lanternfall.js — the Tour's words for Lanternfall's instruments and pieces (kits `optics`, `cloud`, `shells`, `pes`, `trends`, `cuvette`).
 *
 * Merged into the shared tables by `tour.js`. Keys are `<kit>:<kind>`. Each step is in the Tour's three beats (what it is, what to do
 * with it, what it tells you), in everyday words, and says how a tool works and never which move solves a stage. A word a quest has not
 * earned by the stage the step is shown on is not used (`verify:table` checks), so a step that is shown early says "the distance from one
 * crest to the next" and not "wavelength".
 */

export const LANTERNFALL_TOUR = {
  fixtures: {
    /* ---- optics ---- */
    'optics:wave': { title: 'Screen', text: 'Drag a lamp into the mount to draw its light wave.', dials: false },
    'optics:ruler': { title: 'Ruler', text: 'Drag a source into the mount to mark its wavelength.' },
    'optics:pulse': { title: 'Pulse timer', text: 'Place a lamp and two detectors on the rail, then press "{run}".', dials: false },
    'optics:band': { title: 'Prism & band', text: 'Drag a source into the socket to spread its light into a band.' },
    'optics:cell': { title: 'Photocell', text: 'Turn the dials to change the light and watch the electron readings.' },
    'optics:ladder': { title: 'Energy ladder', text: 'Drag the electron between rungs; drops record light on the strip.', dials: false },
    'optics:lines': { title: 'Lines strip', text: 'Records the light given out when the electron drops.', dials: false },
    'optics:marker': { title: 'Reading', text: 'Drag the dial to your answer.', dials: false },

    /* ---- cloud ---- */
    'cloud:cloud': { title: 'Plate', text: 'Choose the number of measurements and press "{run}" to map where the electron lands.', dials: false },
    'cloud:view': { title: 'View & slice', text: 'Drag to turn the cloud; toggle "Slice" to cut through the middle.', dials: false },
    'shells:shelf': { title: 'Orbital ladder', text: 'Orbitals stacked by energy, lowest at the bottom.', dials: false },
    'shells:finder': { title: 'Quantum selector', text: 'Turn the n, l, and ml dials to highlight an orbital.', dials: false },
    'shells:well': { title: 'Energy well', text: 'Press "{run}" to test whether a different arrangement has lower energy.', dials: false },
    'shells:magnet': {
      title: f => (f.props?.sample != null ? 'Sample magnet' : f.props?.rack ? 'Rack magnet' : 'Magnet'),
      text: () => 'Press "{run}" to measure the magnetic attraction.',
      dials: false
    },
    'shells:pairs': { title: 'Same-spin pairs', text: 'A copy of the 3d subshell. Each arc links two electrons that share the same spin direction, and the counter adds up those pairs.', dials: false },
    'shells:reach': { title: 'Time near the nucleus', text: 'Shows how much time an electron in each subshell spends close to the nucleus, where inner electrons shield it less.', dials: false },
    'shells:marker': { title: 'Dial', text: 'Drag the dial to your count.', dials: false },
    'pes:pes': { title: 'Chamber & strip', text: 'Place a specimen in the mount, then press "{run}".', dials: false },
    'pes:peel': { title: 'Comparison atom', text: 'A neighboring element with its shells drawn. Turn "Removed" up to take its electrons off one at a time, the outermost first. Each line gives that electron\'s measured cost and the shell it came from.', dials: false },
    'pes:iebars': { title: 'Ionization energy chart', text: 'Plots the energy needed to remove each electron one by one, so a sudden jump stands out.', dials: false },
    'pes:build': { title: 'Build an atom', text: 'Set Protons and Electrons to overlay outlines on the strip.', dials: false },
    'pes:writer': { title: 'Subshell counts', text: 'Set each dial to the number of electrons in that subshell.', dials: false },
    'trends:spring': {
      title: 'Force meter',
      text: f => (f.props?.show?.tug
        ? 'Drag an atom into the mount and pick an electron. The lines run from the nucleus to that electron, one for each unit of charge it feels, drawn at its real distance.'
        : 'Place an atom, pick an electron, and press "{run}" to measure attraction.'),
      dials: false
    },
    'trends:shield': { title: 'Shielding model', text: 'Turn the Nucleus protons and Inner electrons dials to see how inner electrons cancel part of the nuclear pull on the outer electron.', dials: false },
    'trends:reach': { title: 'Time near the nucleus', text: 'Shows how much time an electron in each subshell spends close to the nucleus, where inner electrons shield it less.', dials: false },
    'trends:sizer': { title: 'Radius meter', text: 'The radius meter measures an atom from its nucleus to the outer edge of its electrons. Drag an atom into the mount. The reading, in picometers, is its radius.', dials: false },
    'trends:gain': { title: 'Atom analyzer', text: 'Place an atom in the mount and press "{run}".', dials: false },
    'trends:strip': { title: 'Electron Remover', text: 'Place an atom and press "{run}" to remove its outer electron.', dials: false },
    'cuvette:spectro': { title: 'Spectrometer', text: 'Slide a cuvette into the beam to read it.', dials: false },
    'cuvette:marker': { title: 'Reading', text: 'Drag the dial to your answer.', dials: false },
    'trends:levels': { title: 'Subshell ladder', text: 'Compares 1s, 2s, and 2p levels; outer electrons are amber.', dials: false },
    'cloud:wavestrip': { title: 'Wavefunction strip', text: 'Drag the Probe dial to read ψ and dot counts along the line.', dials: false },
    'cloud:wavering': { title: 'Ring track', text: 'Drag a wave onto the ring to see if its laps stay in step.' }
  },
  pieces: {
    /* ---- optics ---- */
    'optics:lamp': ['Lamps', 'Drag a lamp into a mount to switch it on.'],
    'optics:source': ['Sources', 'Drag a source into the mount to test its waves.'],
    'optics:detector': ['Detectors', 'Drag two detectors onto rail marks to time a pulse.'],
    'optics:plate': ['Metal plates', 'Drag a plate into the photocell mount.'],
    'optics:tube': ['Gas tubes', 'Drag a tube into the socket to see its light.'],
    'optics:filament': ['Filament', 'Drag the filament into the socket to light it.'],
    'optics:cell': ['Gas cells', 'Drag a cell into the mount in front of the filament.'],
    'optics:strip': ['Reference strips', 'Drag a strip into the reference slot beside the band to match lines.'],
    'optics:chip': ['Spectral line cards', 'Drag a card into the probe slot to test it.'],
    'optics:electron': ['Electron', 'Drag the electron up or down the ladder.'],

    /* ---- cloud ---- */
    'cloud:cloud': ['Clouds', 'Turn the View to inspect, then sort the cloud.'],
    'shells:box': null,
    'shells:up': ['Add Up', 'Drag or tap onto an orbital box to add an up electron.'],
    'shells:down': ['Add Down', 'Drag or tap onto an orbital box to add a down electron.'],
    'shells:lift': ['Remove', 'Drag or tap onto an orbital box to remove an electron.'],
    'shells:etok': ['Electron cards', 'Drag onto the diagram to place in its orbital.'],
    'shells:ccard': null,
    'pes:spec': ['Specimens', 'Drag into the mount and fire; the card keeps its strip.'],
    'trends:atom': ['Atom cards', 'Drag into a meter, onto the rail, or into a tray.'],
    'trends:electron': ['Add Electron', 'Drag onto an atom card to add one electron.'],
    'cuvette:cuvette': ['Cuvettes', 'Slide a cuvette into the optical beam to read it.'],
    'cuvette:chip': ['Wavelength filters', 'Drag a filter into the slot to identify absorbed light.'],
    'cuvette:dropper': ['Cu²⁺ Stock', 'Lay this over a cuvette to add 2.0 mmol/L solute.'],
    'cuvette:rinse': ['Rinse', 'Lay this over a cuvette to rinse it to 0.0 mmol/L.'],
    'cloud:tile': ['Waves', 'Drag a wave onto the ring track to see whether it reinforces or cancels.'],
    'cloud:film': ['Films', 'Place on the plate to count dots inside its outline.']
  }
};
