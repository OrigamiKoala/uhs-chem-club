#!/usr/bin/env python3
"""glue.py <wasm-bindgen js> <out js> <commit>: wasm-bindgen's loader, less its own guess at where the .wasm lies (the game fetches it: `lab/engine.js`)."""
import re, sys
src = open(sys.argv[1]).read()
src = re.sub(r"if \(typeof module_or_path === 'undefined'\) \{\s*module_or_path = new URL\([^)]*\);\s*\}", "", src)
assert 'import.meta' not in src
head = f"""/* eslint-disable */
// Written by wasm-bindgen; do not edit. The laboratory's chemistry engine, from OrigamiKoala/reaction-chamber at {sys.argv[3]}.
// Rebuild with tools/lab-engine/build.sh.
"""
open(sys.argv[2], 'w').write(head + src)
