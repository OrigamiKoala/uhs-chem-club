"""Cut Ember Reach's glasshouse leaves (`vine_c`, eight in a row, 256 px each) from Verdigris's sheet of photographed plants.

  python3 tools/scans/prep_ember_vine.py        (needs Pillow; run it again if `prep_verdigris.py plants` is)
"""
from PIL import Image

T = 'public/textures'
row = Image.open(f'{T}/verdigris/real/plants.webp').convert('RGBA').crop((0, 1024, 2048, 1280))   # its colour is already bled past every edge
row.save(f'{T}/ember/real/vine_c.webp', quality=86, exact=True, method=6)
row.resize((1024, 128), Image.LANCZOS).save(f'{T}/ember/real/small/vine_c.webp', quality=84, exact=True, method=6)
