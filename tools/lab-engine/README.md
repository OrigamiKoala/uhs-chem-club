# The laboratory's chemistry engine

`public/lab/engine.wasm` is the engine of [`reaction-chamber`](https://github.com/OrigamiKoala/reaction-chamber), the owner's own simulator, compiled from commit
`dee0f66c67a3894afbaebf7bf9dfee892cb81850` with the tables no lab reads taken out. It works out what is in a vessel: pH, temperature, color, what has dissolved,
what has settled, and how far a reaction has gone.

- `build.sh <checkout>` slims, compiles and installs it. Needs Rust with `wasm32-unknown-unknown` and `wasm-bindgen-cli` 0.2.100.
- `slim.py` cuts the data down and removes every table whose license that project's `docs/data-licences.md` marks as not reviewed.
- `glue.py` keeps wasm-bindgen's loader and drops its guess at where the file is.
- What the labs need beyond it (the peroxide and permanganate reaction, crystal violet and so on) is registered when it loads, from `src/learn/lab/reagents.js`, each
  constant with its source.

The file is fetched only when a lab opens. Every lab's numbers are compared with a hand calculation by `npm run verify:labs`.
`wasm-opt -Oz` makes the file smaller on disk and larger over the wire (1.24 MB against 1.14 MB compressed), so it is not run.
