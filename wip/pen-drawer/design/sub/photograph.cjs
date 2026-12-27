// node sub/photograph.cjs <root> : photographs every <root>/<part>/<round>/cards.json (data only, no code of others is run) and writes done.txt beside it. Ends after 60 min.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), root = process.argv[2], end = Date.now() + 3600e3;
const ls = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => path.join(d, x.name)); } catch { return []; } };
(async () => { while (Date.now() < end && !fs.existsSync(path.join(root, 'STOP'))) { for (const p of ls(root)) for (const r of ls(p)) { const c = path.join(r, 'cards.json'), d = path.join(r, 'done.txt'); if (!fs.existsSync(c) || fs.existsSync(d)) continue;
  const x = spawnSync(process.execPath, [path.join(__dirname, '..', 'try.cjs'), c, r], { encoding: 'utf8', timeout: 80000, cwd: path.join(__dirname, '..') }); fs.writeFileSync(d, (x.stdout || '') + (x.status ? '\nFAILED ' + (x.stderr || '').slice(0, 600) : '')); console.log(new Date().toISOString().slice(11, 19), r, x.status); }
  await new Promise((f) => setTimeout(f, 700)); } })();
