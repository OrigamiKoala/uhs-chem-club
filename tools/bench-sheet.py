#!/usr/bin/env python3
"""bench-sheet.py — lay bench screenshots (from tools/bench-shots.mjs) out as one contact sheet.

    python3 tools/bench-sheet.py sheet.png shots/unit09-q1-*.png
    COLS=4 W=360 python3 tools/bench-sheet.py sheet.png shots/unit09-*.png    denser: a whole world on one sheet

Each tile is the shot below the HUD bar, scaled to W px wide, with its file name in the corner. Needs Pillow.
"""
import os
import sys
from PIL import Image, ImageDraw

out, files = sys.argv[1], sys.argv[2:]
if not files:
    sys.exit('usage: bench-sheet.py out.png shot.png ...')
cols = int(os.environ.get('COLS', 2))
W = int(os.environ.get('W', 720))
H = int(W * 840 / 1440)
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (W * cols, H * rows), 'black')
draw = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB')
    im = im.crop((0, 60, im.width, im.height)).resize((W, H))
    x, y = (i % cols) * W, (i // cols) * H
    sheet.paste(im, (x, y))
    draw.text((x + 6, y + 4), os.path.basename(f), fill='red')
sheet.save(out)
