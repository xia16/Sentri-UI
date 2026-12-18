// node words.mjs: every distinct status line and stage line the two rooms can show at rest, by colour class
import fs from 'node:fs';
const src = fs.readFileSync('room.js', 'utf8');
const api = new Function('DCLogic', src + '\nreturn { ROOMS, initState, reduce, prodState, walkWords, walkJobs, everyStall, kindOf, KIND, ACTS };')(class {});
const { ROOMS, initState, prodState, walkWords, walkJobs, everyStall, kindOf, KIND, ACTS } = api;
for (const id of ['s1', 's2']) { const R = ROOMS[id], st = initState({ room: id }); const by = {}, wk = new Set(), jobs = {};
  for (const s of everyStall(R, st)) { const p = prodState(R, st, s); (by[p.c] = by[p.c] || new Set()).add(p.w); wk.add(walkWords(R, st, s)); for (const j of walkJobs(R, st, s)) (jobs[kindOf(j)] = jobs[kindOf(j)] || new Set()).add(j.title + ' | ' + j.desc); }
  console.log('== ' + id + ' ' + R.name + ' · tasks: ' + R.tasks.map((t) => t.name + ' [' + t.desc + ']').join(' ; '));
  for (const c in by) console.log('  ' + c + ': ' + [...by[c]].join(' / '));
  console.log('  walk words: ' + [...wk].join(' / '));
  for (const k in jobs) console.log('  job ' + k + ' (' + KIND[k].n + (KIND[k].must ? ', must' : '') + '): ' + [...jobs[k]].join(' ;; '));
  console.log('  asks: ' + R.asks.map((q) => q.text).join(' ;; ') + ' · sample: ' + JSON.stringify(R.sample || R.req || null)); }
console.log('actions: ' + JSON.stringify(ACTS).slice(0, 900));
