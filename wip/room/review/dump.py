# python -I dump.py <journal.jsonl> <out.txt>: the reviewers' defects from a review workflow's journal, grouped by sheet.
import io, json, sys
started, results = {}, []
for l in io.open(sys.argv[1], encoding='utf8'):
    try: d = json.loads(l)
    except Exception: continue
    if d.get('type') == 'started': started[d.get('agentId') or d.get('key')] = d.get('label'); started[d.get('key')] = d.get('label')
    if d.get('type') == 'result': results.append(d)
rows, read = [], []
for d in results:
    label = started.get(d.get('agentId')) or started.get(d.get('key')) or '?'
    r = d.get('result')
    if isinstance(r, str):
        try: r = json.loads(r)
        except Exception: r = {'sheets': []}
    who = label.replace('reviewer ', 'R').replace(' part ', '.')
    read.append('%s read %s images' % (who, r.get('images_read')))
    for sh in r.get('sheets', []):
        for i, x in enumerate(sh.get('defects', [])):
            rows.append((sh.get('sheet', '?').split()[0].strip(':='), who, i + 1, x.get('severity', ''), x.get('specimen', ''), x.get('image', ''), x.get('rubric', ''), x.get('what', ''), x.get('fix', '')))
order = ['O', 'A', 'B', 'C', 'D', 'E', 'E2', 'F', 'G', 'F1', 'F2']
rows.sort(key=lambda t: (order.index(t[0]) if t[0] in order else 99, t[1], t[2]))
out = ['; '.join(sorted(read)), '%d reports, %d defects, %d serious' % (len(results), len(rows), sum(1 for t in rows if t[3] == 'serious')), '']
cur = None
for t in rows:
    if t[0] != cur: cur = t[0]; out.append('=== sheet %s' % cur)
    out.append('[%s #%d %s] %s (%s, rubric %s): %s || FIX: %s' % (t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8]))
io.open(sys.argv[2], 'w', encoding='utf8', newline='\n').write('\n'.join(out) + '\n')
print(out[0]); print(out[1])
