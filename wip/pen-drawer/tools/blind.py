# python3 blind.py <out> <folder> [order] : the old and the new phones as pairs A and B, unlabelled, for readers who must not know which is which
import sys
from PIL import Image, ImageDraw, ImageFont
def font(n):
    for p in ('/System/Library/Fonts/Helvetica.ttc','arial.ttf','DejaVuSans.ttf'):
        try: return ImageFont.truetype(p,n)
        except OSError: pass
    return ImageFont.load_default(n)
import os
S=sys.argv[1]+'/look/'; O=sys.argv[2]; os.makedirs(O,exist_ok=True); f=font(34)
key=sys.argv[3] if len(sys.argv)>3 else 'NONNOON'  # which of the two stands on the left: N new, O old. Take another order for every new test
for i,k in enumerate(key,1):
    a,b=[Image.open(f'{S}h-{"phone" if x=="N" else "old"}-{i}.png').convert('RGB') for x in (k,'O' if k=='N' else 'N')]
    o=Image.new('RGB',(585*2+120,870+70),'#ECEEEC'); d=ImageDraw.Draw(o); d.text((40,16),'A',(60,64,64),font=f); d.text((665,16),'B',(60,64,64),font=f); o.paste(a,(40,60)); o.paste(b,(665,60)); o.save(f'{O}/pair-{i}.png')
