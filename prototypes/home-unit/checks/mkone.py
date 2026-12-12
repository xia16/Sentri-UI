# one phone, no wrapper: python -I mkone.py out.html start
import io, re, subprocess, sys
out, start = sys.argv[1], sys.argv[2]
subprocess.check_call([sys.executable, '-I', 'mkpage.py', '_one.html', start], stdout=subprocess.DEVNULL)
s = io.open('_one.html', encoding='utf-8').read()
a = re.search(r'<div style="display:flex;gap:40px;padding:30px;flex-wrap:wrap;width:\d+px"><div style="width:390px;flex:none"><p[^>]*>[^<]*</p>', s)
assert a
s = s[:a.start()] + '<div style="display:flex;width:390px"><div style="width:390px;flex:none">' + s[a.end():]
io.open(out, 'w', encoding='utf-8', newline='\n').write(s)
