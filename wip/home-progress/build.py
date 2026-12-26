"""Build the standalone review from the prototype and the repository's own fonts."""
from pathlib import Path
import os, base64, json, re, struct, subprocess
here = Path(__file__).resolve().parent
root = Path(os.environ.get('SENTRI_ROOT',here.parent.parent))
os.chdir(here)
vf = root / 'vendor' / 'fonts'
manifest = json.loads((vf/'manifest.json').read_text())
css = (vf/'css'/'6221cc784e65.css').read_text()
def font(match):
    return "url(data:font/woff2;base64,"+base64.b64encode((vf/manifest['files'][match[1]]).read_bytes()).decode()+")"
faces = []
for b in re.findall(r'@font-face\s*{[^}]*}',css):
    if 'U+0000-00FF' in b:
        block = re.sub(r'url\((https:[^)]+)\)',font,b)
        if block not in faces: faces.append(block)
js = '\n'.join(Path(file+'.js').read_text() for file in ['sample','plan','drawing','transport','state','stop','home','map','brief','floor','room','progress','app'])
spoken = subprocess.check_output(['node','-e',Path('sample.js').read_text()+'\n'+Path('plan.js').read_text()+'\nconsole.log(JSON.stringify([...new Set(scenarios.flatMap(s=>planFor(s.id).chapters.map(c=>c.text)))]))'])
Path('out').mkdir(exist_ok=True)
Path('out/speech.json').write_bytes(spoken)
sound = Path('out/audio.json')
# Preserve existing local narration when rebuilding the standalone file on another Mac or Linux.
audio = {}
previous = Path('Home.html')
if previous.is_file():
    embedded = re.search(r'^const narration=(.*);$', previous.read_text(), re.M)
    if embedded:
        audio.update(json.loads(embedded[1]))
if sound.exists():
    audio.update(json.loads(sound.read_text()))
stops = Path('out/stop.json')
if stops.exists() and stops.stat().st_size:
    audio.update(json.loads(stops.read_text()))

# The local encoder writes version-zero MP4 movie headers.
def seconds(clip):
    data = base64.b64decode(clip.split(',',1)[1])
    index = data.find(b'mvhd')
    if index < 0 or data[index+4] != 0:
        return 0
    scale, duration = struct.unpack_from('>II', data, index+16)
    return round(duration / scale, 2) if scale else 0
lengths = {k:seconds(v) for k,v in audio.items()}
styles=(root/'ux/design-system/tokens.css').read_text() + '\n'.join(faces)+'\n'.join(Path(f+'.css').read_text() for f in ['home','atlas','floor','rounds','field','spatial','progress'])
subprocess.run(['node','--check'],input=js,text=True,check=True)
page = Path('shell.html').read_text().replace('/* STYLE */',styles).replace('/* LOGIC */','const narration='+json.dumps(audio)+';\nconst lengths='+json.dumps(lengths)+';\n'+js)
Path('Home.html').write_text(page)
print(f"Built {len(page)/1024:.0f} KB · {len(audio)} audio segments · {len(json.loads(spoken))} brief chapters")
