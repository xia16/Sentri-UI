# python3 page-sheet.py <out> step11 : one page of the canvas as one picture
import json,sys
from PIL import Image, ImageDraw, ImageFont
def font(n):
    for p in ('/System/Library/Fonts/Helvetica.ttc','arial.ttf','DejaVuSans.ttf'):
        try: return ImageFont.truetype(p,n)
        except OSError: pass
    return ImageFont.load_default(n)
d,pg=sys.argv[1:3]; c=json.load(open(d+'/project/canvas.json')); B={k:v for k,v in c['boards'].items() if v['page']==pg}
Wm=max(b['x']+b['w'] for b in B.values()); Hm=max(b['y']+b['h'] for b in B.values()); top=250
o=Image.new('RGB',(Wm+80,Hm+top+40),(236,238,236)); dr=ImageDraw.Draw(o)
f=font(56); g=font(22)
for k,b in B.items():
    i=Image.open(d+'/look/'+k.replace('.dc.html','.png')).convert('RGB').resize((b['w'],b['h']),Image.LANCZOS); o.paste(i,(b['x']+40,b['y']+top)); dr.text((b['x']+40,b['y']+top-30),b['title'],(60,64,64),font=g)
for n in c['notes'].values():
    if n.get('page')==pg: dr.text((40,n['y']+top+20),n['text'],(30,34,34),font=f)
o.save(d+f'/look/{pg}.png'); print(o.size)
