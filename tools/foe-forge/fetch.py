"""Fetch the CC0 scans and tiles named in kit.json from Poly Haven into WORK/ph/<id>/ (run with python3 -I)."""
import json, os, sys, urllib.request, concurrent.futures as cf

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get('WORK') or os.path.join(HERE, '.work')
UA = {'User-Agent': 'foe-forge/1.0'}


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except Exception as e:
            err = e
    raise RuntimeError(f'{url}: {err}')


def save(url, path):
    root = os.path.realpath(os.path.join(WORK, 'ph'))
    path = os.path.realpath(path)
    if not path.startswith(root + os.sep):
        raise RuntimeError('a file outside its own folder: ' + path)
    if os.path.exists(path):
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = get(url)
    with open(path + '.part', 'wb') as f:
        f.write(data)
    os.replace(path + '.part', path)


def model(id, res):
    g = json.loads(get(f'https://api.polyhaven.com/files/{id}'))['gltf']
    g = (g.get(res) or g['1k'])['gltf']
    d = os.path.join(WORK, 'ph', id)
    save(g['url'], os.path.join(d, 'model.gltf'))
    for rel, f in g['include'].items():
        save(f['url'], os.path.join(d, rel))


def tile(id, res):
    files = json.loads(get(f'https://api.polyhaven.com/files/{id}'))
    d = os.path.join(WORK, 'ph', id)
    for key, name in (('Diffuse', 'color'), ('nor_gl', 'normal'), ('Rough', 'rough'), ('Displacement', 'height'), ('Metal', 'metal')):
        m = files.get(key) or files.get(key.lower())
        if m:
            f = m.get(res) or m['1k']
            save((f.get('jpg') or f['png'])['url'], os.path.join(d, name + '.jpg'))


def sky(id, res):
    f = json.loads(get(f'https://api.polyhaven.com/files/{id}'))['hdri'][res]['hdr']
    save(f['url'], os.path.join(WORK, 'ph', id, 'sky.hdr'))


kit = json.load(open(os.path.join(HERE, 'kit.json')))
jobs = [(model, *kv) for kv in kit['models'].items()] + [(tile, *kv) for kv in kit['textures'].items()] + [(sky, *kv) for kv in kit['hdris'].items()]
bad = 0
with cf.ThreadPoolExecutor(8) as ex:
    for (fn, id, res), fut in [(j, ex.submit(j[0], j[1], j[2])) for j in jobs]:
        try:
            fut.result()
        except Exception as e:
            bad += 1
            print('FAIL', id, repr(e)[:160])
print(len(jobs) - bad, 'of', len(jobs), 'fetched into', os.path.join(WORK, 'ph'))
sys.exit(bool(bad))
