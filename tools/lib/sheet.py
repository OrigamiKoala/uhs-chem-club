"""Lay stills in a grid with their names: python3 -I sheet.py out.jpg cols cellwidth a.jpg b.jpg ..."""
import sys, os
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = [(os.path.splitext(os.path.basename(p))[0], Image.open(p).convert('RGB')) for p in sys.argv[4:]]
h = round(w * ims[0][1].height / ims[0][1].width)
S = Image.new('RGB', (cols * w, -(-len(ims) // cols) * h))
for i, (n, im) in enumerate(ims):
    im = im.resize((w, h), Image.LANCZOS); ImageDraw.Draw(im).text((6, 4), n, fill=(255, 60, 60)); S.paste(im, ((i % cols) * w, (i // cols) * h))
S.save(out, quality=88)
