# python -I findtxt.py <transcript.jsonl> <outDir>: every assistant text over 1500 chars that carries a round report, the case matrix or the options, one file each
import io, json, sys, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
keys = ['Case matrix', 'Round 1 report', 'Round 2 report', 'Round 3 report', 'Round 4 report', 'Options first', 'three options', 'Three options']
n = 0
for i, line in enumerate(io.open(src, encoding='utf-8', errors='replace')):
    try: o = json.loads(line)
    except Exception: continue
    m = o.get('message') or {}
    if m.get('role') != 'assistant': continue
    c = m.get('content')
    if not isinstance(c, list): continue
    for b in c:
        if b.get('type') == 'text' and len(b.get('text', '')) > 1500 and any(k in b['text'] for k in keys):
            n += 1
            hit = [k for k in keys if k in b['text']]
            io.open(os.path.join(out, 't%03d.md' % n), 'w', encoding='utf-8', newline='\n').write(b['text'])
            print(n, i, len(b['text']), hit)
