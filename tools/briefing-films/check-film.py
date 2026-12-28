#!/usr/bin/env python3
"""Look over finished briefing films for what a still cannot show. Needs ffmpeg and numpy.

  python3 tools/briefing-films/check-film.py unit07 [more ids]     (no id: every film)
  python3 tools/briefing-films/check-film.py path/to/video.mp4      (any other video: light and flashes only)

For each film it writes a contact sheet, three frames from each shot, to tools/briefing-films/.work/sheets/<id>.jpg, and prints:
  light    how bright the picture is on average, 0 to 255. Under about 40, look at it on a phone.
  jumps    frames where a fifth of the picture changes at once and unlike the frames either side. Lightning, sparks and somebody
           crossing the lens are fine; in a quiet shot it means haze or a light is popping. Look at that frame and the one before.
  flashes  the most flashes in any one second over a quarter of the picture. More than 3 can set off a seizure, so the film
           fails (WCAG 2.3.1) and this exits with an error.
"""
import json, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
spec = json.load(open(os.path.join(ROOT, 'src/ui/cutscene/films.json'))); FILMS, FPS = spec['films'], spec['fps']
W, H = 64, 36


def flashes(F):
    """Opposing swings of a tenth of full brightness or more, counted place by place, in the busiest second."""
    lum = (F / 255) ** 2.2; lo, hi, way = lum[0].copy(), lum[0].copy(), np.zeros(W * H); swing = np.zeros(F.shape, bool)
    for t in range(1, len(F)):
        x = lum[t]; hi = np.maximum(hi, x); lo = np.minimum(lo, x)
        up = (x - lo >= .1) & (lo < .8) & (way <= 0); down = (hi - x >= .1) & (x < .8) & (way >= 0); both = up | down
        swing[t] = both; way[up] = 1; way[down] = -1; hi[both] = lo[both] = x[both]
    return max(np.sort(swing[t:t + FPS].sum(0))[-W * H // 4] for t in range(len(F))) / 2


bad = False
for id in sys.argv[1:] or FILMS:
    film = id if id.endswith('.mp4') else os.path.join(ROOT, 'public/briefings', id + '.mp4')
    if not os.path.exists(film): print(f'{id}: not made yet'); continue
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-vf', f'scale={W}:{H}:flags=area,format=gray16le', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    F = np.frombuffer(raw, '<u2').reshape(-1, W * H) / 257
    if id.endswith('.mp4'):
        fl = flashes(F); bad |= fl > 3; print(f"{os.path.basename(id)}: light {F.mean():.0f}, flashes {fl:.1f} a second{' TOO MANY' if fl > 3 else ''}"); continue
    start, jumps, pick = 0, [], []
    for n, s in enumerate(FILMS[id]['shots'], 1):
        m = round(s['dur'] * FPS); d = np.diff(F[start:start + m], axis=0)
        near = np.array([np.median(d[max(0, i - 3):i + 4], axis=0) for i in range(len(d))]); e = np.sort(abs(d - near), axis=1)[:, -W * H // 5]
        if (e > 2.5).any(): i = int(e.argmax()); jumps.append(f'shot {n} at {(i + 1) / FPS:.2f} s, frame s{n}_{i + 1:04d} ({int((e > 2.5).sum())} in all)')
        pick += [start + int(m * q) for q in (0.12, 0.5, 0.88)]; start += m
    out = os.path.join(HERE, '.work', 'sheets'); os.makedirs(out, exist_ok=True); sheet = os.path.join(out, id + '.jpg')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', film, '-vf', f"select={'+'.join(f'eq(n,{p})' for p in pick)},scale=640:-1,tile=3x{len(pick) // 3}:padding=4".replace(',', r'\,', 0).replace('eq(n,', r'eq(n\,'), '-fps_mode', 'passthrough', '-frames:v', '1', '-q:v', '3', '-update', '1', sheet], check=True)
    fl = flashes(F); bad |= fl > 3
    print(f"{id}: light {F.mean():.0f}, flashes {fl:.1f} a second{' TOO MANY' if fl > 3 else ''}, jumps: {'; '.join(jumps) or 'none'}")
sys.exit(1 if bad else 0)
