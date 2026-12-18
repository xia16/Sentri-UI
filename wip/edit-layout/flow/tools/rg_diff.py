# python rg_diff.py dirA dirB [outdir]  -> per-file diff stats, writes diff masks for files that differ
import sys, os
from PIL import Image, ImageChops
import numpy as np
a, b = sys.argv[1], sys.argv[2]; out = sys.argv[3] if len(sys.argv) > 3 else None
for f in sorted(os.listdir(a)):
    if not f.endswith('.png'): continue
    pb = os.path.join(b, f)
    if not os.path.exists(pb): print('MISSING', f); continue
    A = np.asarray(Image.open(os.path.join(a, f)).convert('RGB')).astype(int); B = np.asarray(Image.open(pb).convert('RGB')).astype(int)
    if A.shape != B.shape: print('SHAPE', f, A.shape, B.shape); continue
    d = np.abs(A - B).max(axis=2)
    n = int((d > 0).sum()); n8 = int((d > 8).sum()); n32 = int((d > 32).sum())
    bb = ''
    if n:
        ys, xs = np.where(d > 0); bb = 'bbox x%d-%d y%d-%d' % (xs.min(), xs.max(), ys.min(), ys.max())
        if out:
            os.makedirs(out, exist_ok=True)
            m = np.zeros(A.shape, dtype=np.uint8); m[...] = (A * 0.3).astype(np.uint8); m[d > 8] = [255, 0, 0]; m[(d > 0) & (d <= 8)] = [255, 200, 0]
            Image.fromarray(m).save(os.path.join(out, 'diff_' + f[:40].replace('.png','') + '.png'))
    print(('SAME ' if n == 0 else 'DIFF ') + f, 'px>0:', n, 'px>8:', n8, 'px>32:', n32, 'max:', int(d.max()), bb)
