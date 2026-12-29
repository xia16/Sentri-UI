# python rg_crop.py out.png x0 y0 x1 y1 scale img1 [img2 ...]  -> side-by-side zoomed crops with labels
import sys
from PIL import Image, ImageDraw
out = sys.argv[1]; x0, y0, x1, y1, s = map(int, sys.argv[2:7]); ims = sys.argv[7:]
cr = [Image.open(p).convert('RGB').crop((x0, y0, x1, y1)).resize(((x1 - x0) * s, (y1 - y0) * s), Image.NEAREST) for p in ims]
W = sum(c.width for c in cr) + 10 * (len(cr) - 1); H = max(c.height for c in cr) + 18
o = Image.new('RGB', (W, H), 'white'); x = 0; d = ImageDraw.Draw(o)
for p, c in zip(ims, cr):
    o.paste(c, (x, 18)); d.text((x + 2, 2), p.replace('\\', '/').split('/')[-2] + '/' + p.replace('\\', '/').split('/')[-1][:40], fill='black'); x += c.width + 10
o.save(out)
