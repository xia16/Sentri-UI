# python3 pairs.py <out> 1,2,3,4 <picture> : the phones before (top) and now (below)
import sys
from PIL import Image, ImageDraw, ImageFont
def font(n):
    for p in ('/System/Library/Fonts/Helvetica.ttc','arial.ttf','DejaVuSans.ttf'):
        try: return ImageFont.truetype(p,n)
        except OSError: pass
    return ImageFont.load_default(n)
S=sys.argv[1]+'/look/'; f=font(30); T=['Heat','Breeding, waiting','Breeding, 2nd due','Return','Farrowing, waiting','Farrowing, running','Piglet processing']
pick=[int(x) for x in sys.argv[2].split(',')]; out=sys.argv[3]
W,H=585,870; n=len(pick); o=Image.new('RGB',(n*W+(n+1)*36,2*(H+86)+30),'#ECEEEC'); d=ImageDraw.Draw(o)
for k,p in enumerate(pick):
    x=36+k*(W+36)
    for r,(pre,lab) in enumerate((('h-old-','Before: '),('h-phone-','Now: '))):
        y=20+r*(H+86); d.text((x,y+8),lab+T[p-1],(60,64,64),font=f); o.paste(Image.open(f'{S}{pre}{p}.png').convert('RGB'),(x,y+54))
o.save(out); print(o.size)
