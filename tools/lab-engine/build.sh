#!/usr/bin/env bash
# build.sh <reaction-chamber checkout>: the laboratory's chemistry engine, slimmed, compiled and put where the game loads it.
# Needs Rust with the wasm32-unknown-unknown target and wasm-bindgen-cli 0.2.100. See README.md here.
set -euo pipefail
SRC="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"; WORK="$(mktemp -d)"
python3 "$HERE/slim.py" "$SRC/engine" "$WORK/engine"
(cd "$WORK/engine" && cargo build --release --target wasm32-unknown-unknown --target-dir "${LAB_TARGET:-$WORK/target}")
wasm-bindgen --target web --out-dir "$WORK/out" "${LAB_TARGET:-$WORK/target}"/wasm32-unknown-unknown/release/reaction_chamber_engine.wasm
mkdir -p "$ROOT/public/lab"
cp "$WORK/out/reaction_chamber_engine_bg.wasm" "$ROOT/public/lab/engine.wasm"
COMMIT="$(git -C "$SRC" rev-parse HEAD)"
python3 "$HERE/glue.py" "$WORK/out/reaction_chamber_engine.js" "$ROOT/src/learn/lab/engine-glue.js" "$COMMIT"
echo "built from $COMMIT"; ls -l "$ROOT/public/lab/engine.wasm"
