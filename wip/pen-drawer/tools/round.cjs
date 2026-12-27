// node tools/round.cjs <out> : everything one needs after a change, in about 20 seconds. Measures the current cards, builds the canvas, takes the pictures.
//   <out>/cards/sheet-*.png  all states, with every measured fault printed (must say 0 faults)
//   <out>/project/           the files of the canvas
//   <out>/look/h-*.png       the phones and strips of the newest page;  <out>/pairs-a.png, pairs-b.png : before and now (needs python3 with Pillow)
const { spawnSync } = require('child_process'), path = require('path'), out = process.argv[2] && path.resolve(process.argv[2]), at = (f) => path.join(__dirname, '..', f); if (!out) throw new Error('where to?');
const run = (cmd, args, must = 1) => { const r = spawnSync(cmd, args, { stdio: 'inherit' }); if (r.status && must) process.exit(r.status); return !r.status; };
run(process.execPath, [at('design/try.cjs'), at('design/h/set.cjs'), path.join(out, 'cards')]);
run(process.execPath, [at('design/canvas.cjs'), out]);
run(process.execPath, [at('tools/plain.cjs'), path.join(out, 'look'), '^h-', '1.5']);
for (const [n, p] of [['a', '1,2,3,4'], ['b', '5,6,7']]) if (!run('python3', [at('tools/pairs.py'), out, p, path.join(out, `pairs-${n}.png`)], 0)) { console.log('no pairs: python3 with Pillow is missing'); break; }
