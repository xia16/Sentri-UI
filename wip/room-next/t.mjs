import fs from 'fs'; import vm from 'vm';
const c = vm.createContext({ console }); const run = (s) => vm.runInContext(s, c);
run(['model', 'rooms'].map((f) => fs.readFileSync(new URL('src/' + f + '.js', import.meta.url), 'utf8')).join('\n') + ';globalThis.X={M,tasks,taskOf,taskLine,taskSide,taskName,kindsIn,stops,status,inTask,dueTask,nextTask,jobsOf,placeIn,shared,lookup,setNow,at,add,undo,S,finishRound,batchRooms,leftIn,FARM}');
const X = c.X;
for (const R of Object.values(X.M.rooms)) { console.log('\n' + R.name, 'scale', R.scale.toFixed(2), 'px', Math.round(R.len * R.scale), 'stops', X.stops(R).length, 'pigs', Object.keys(R.pigs).length);
  X.tasks(R).forEach((t) => { const s = X.taskSide(R, t); console.log('  ', X.taskName(t.id), '|', X.taskLine(R, t), '|', s.w, s.late || '', s.tick ? 'DONE' : '', '| found', JSON.stringify(t.found), 'look', t.look.length, t.common ? 'COMMON' : '', JSON.stringify(t.bring)); }); console.log('  ', X.kindsIn(R).map((k) => k.k + ' ' + k.n).join(', ')); }
