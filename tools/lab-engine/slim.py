#!/usr/bin/env python3
"""slim.py <engine source> <out dir>: the chemistry engine of `OrigamiKoala/reaction-chamber`, cut down to what the laboratory needs.

It copies the engine's source and empties the data tables no lab reads (NMR, mass spectra, organic reactivity, vapor-liquid data) and every table whose
source the engine's own ledger (`docs/data-licences.md`) marks as not reviewed: Mayr's reactivity parameters, the OBIGT rows from CHNOSZ (GPL-3), the
LLNL and Thermoddem rows, NMRShiftDB2, Mabey and Mill. Nothing is added here. What a lab needs beyond the rest is registered when the
engine is loaded, from `src/learn/lab/reagents.js`, where each constant carries its own source.
"""
import json, shutil, sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
if out.exists(): shutil.rmtree(out)
shutil.copytree(src, out, ignore=shutil.ignore_patterns('target', '.DS_Store', 'tests', 'examples'))
D = out / 'data'
ELEMENTS = {'H', 'O', 'C', 'N', 'S', 'Cl', 'I', 'Br', 'Na', 'K', 'Li', 'Mg', 'Ca', 'Ba', 'Cu', 'Ag', 'Mn', 'Fe', 'Zn', 'Ni', 'Co', 'Pb', 'Al', 'P'}
CLEAR = ('llnl', 'Thermoddem')


def elements(f):
    got, i = set(), 0
    f = f.split('(s)')[0]
    while i < len(f):
        if f[i].isupper():
            j = i + 1
            while j < len(f) and f[j].islower(): j += 1
            got.add(f[i:j]); i = j
        else: i += 1
    return got


def edit(name, fn):
    p = D / f'{name}.json'
    d = json.loads(p.read_text()); fn(d); p.write_text(json.dumps(d, separators=(',', ':')))


def empty(*keys):
    def go(d):
        for k in keys: d[k] = type(d[k])()
    return go


ours = lambda r, f: not any(c in r.get('source', '') for c in CLEAR) and elements(f) <= ELEMENTS
edit('nmr_hose_c13', empty('codes')); edit('nmr_hose_h1', empty('codes'))
edit('mayr_parameters', empty('parameters')); edit('mayr_nucleofugality', empty('electrofuges', 'nucleofuges', 'table_s1_halides'))
edit('rates_measured', empty('organic', 'redox')); edit('reaction_templates', empty('templates'))
edit('species_tabulated', empty('rows', 'left_as_seeded')); edit('ion_data_tabulated', empty('ion_size_angstrom', 'ion_size_source', 'ion_volume_v0_cm3_mol'))
edit('hydration_measured', empty('compounds')); edit('vapor_pressure_measured', empty('compounds'))
edit('excess_enthalpy', empty('pairs')); edit('excess_volume', empty('pairs')); edit('unifac_vle', empty('a_mn', 'a_mn_lle')); edit('solubility_points', empty('compounds'))
edit('solubility', lambda d: d.update(minerals=[m for m in d['minerals'] if ours(m, m['formula'])], equilibria=[e for e in d['equilibria'] if not any(c in e.get('source', '') for c in CLEAR)]))
# Basic copper sulfates take days to form, and the persulfate and iodide row is an unchecked guess some five times too fast: the lab registers its own.
edit('solubility', lambda d: d.update(minerals=[m for m in d['minerals'] if not any(n in json.dumps(m) for n in ('Brochantite', 'Antlerite'))]))
edit('core_reactions', lambda d: d.update(kinetics=[r for r in d['kinetics'] if r['id'] != 'iodine_clock_slow']))
edit('complexes', lambda d: d.update(complexes=[c for c in d['complexes'] if ours(c, str(c.get('product') or ''))]))
toml = out / 'Cargo.toml'
toml.write_text(toml.read_text().replace('opt-level = 3', 'opt-level = "s"\nstrip = true\npanic = "abort"', 1))
print('data now', sum(p.stat().st_size for p in D.glob('*.json')) // 1024, 'kB')
