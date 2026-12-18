// node tests.mjs: the room's logic, with no DOM. Prints one line per test and a total.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'room.js'), 'utf8');
const api = new Function('DCLogic', src + '\nreturn { C, ROOMS, initState, reduce, prodState, walkWords, walkJobs, isStop, isAhead, nextStop, ahead, behind, implicit, taskLeft, finishLists, staysOpen, unmarked, curTask, order, lay, formOk, ACT, ACTS, KIND, chipWord, Stall, reoffer, restStop, jobRow, RoomBar, SheetHTML, PenCard };')(class {});
const { ROOMS, initState, reduce, prodState, walkJobs, nextStop, ahead, behind, implicit, taskLeft, finishLists, unmarked, curTask, order, lay, formOk, ACT, ACTS, KIND, chipWord, Stall, reoffer, restStop, jobRow, RoomBar, SheetHTML, PenCard } = api;
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('ok    ' + name); } catch (e) { fail++; console.log('FAIL  ' + name + ' :: ' + e.message); } };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' got ' + JSON.stringify(a) + ' want ' + JSON.stringify(b)); };
const run = (o, evs) => { const st = initState(o); evs.forEach((e) => reduce(st, e[0], e[1])); return st; };
const S1 = ROOMS.s1, S2 = ROOMS.s2;
const words = (R, st, s) => prodState(R, st, s).w, cls = (R, st, s) => prodState(R, st, s).c;
const titles = (l) => l.map((x) => x.title);

t('Service 1 holds 54 pigs: 38 in the heat check, 14 waiting for mating 2, 2 for mating 3', () => {
  const ks = Object.values(S1.pigs).map((p) => p.prod.k); eq(ks.length, 54); eq(ks.filter((k) => k === 'heat').length, 38); eq(ks.filter((k) => k === 'm2').length, 14); eq(ks.filter((k) => k === 'm3').length, 2); });
t('every tag shows four different digits per stall (no two stalls read the same)', () => {
  [S1, S2].forEach((R) => { const l4 = Object.values(R.pigs).map((p) => p.tag.slice(-4)); eq(new Set(l4).size, l4.length); }); });
t('status at 07:10: due today, due later, mating waiting, due now, late', () => {
  const st = initState({ room: 's1' });
  eq([words(S1, st, 'A02'), cls(S1, st, 'A02')], ['Heat due today', 'due']); eq([words(S1, st, 'A06'), cls(S1, st, 'A06')], ['Heat due in 2 d', 'wait']);
  eq([words(S1, st, 'A01'), cls(S1, st, 'A01')], ['Mating 2 at 08:20', 'wait']); eq([words(S1, st, 'B05'), cls(S1, st, 'B05')], ['Mating 2 due now', 'due']);
  eq([words(S1, st, 'C11'), cls(S1, st, 'C11')], ['Mating 2 late 2 h', 'late']); eq([words(S1, st, 'C13'), cls(S1, st, 'C13')], ['Mating 3 at 09:45', 'wait']); eq([words(S1, st, 'D08'), cls(S1, st, 'D08')], ['Mating 3 due now', 'due']); });
t('a waiting mating becomes due when its time comes', () => { const st = initState({ room: 's1', time: '08:25' }); eq(cls(S1, st, 'A01'), 'due'); reduce(st, 'time', '09:50'); eq(cls(S1, st, 'A01'), 'late'); });
t('the first stop is the first pen in walking order that is due', () => { eq(nextStop(S1, initState({ room: 's1' })), 'B01'); });
t('Next only moves: stepping past a heat pig records nothing and her stall still says due', () => {
  const st = run({ room: 's1' }, [['next']]); eq(st.open, 'B01'); eq(implicit(S1, st, 'B01'), null); reduce(st, 'next');
  eq(st.rec.B01, undefined); eq([words(S1, st, 'B01'), cls(S1, st, 'B01')], ['Heat due today', 'due']); eq(st.open, 'A02'); });
t('(options sheet only) variant B records the no on the pen it leaves', () => {
  const st = run({ room: 's1', opt: { rail: 'rec' } }, [['next']]); eq(implicit(S1, st, 'B01').cap, 'No heat'); reduce(st, 'next'); eq(st.rec.B01.heat.a, 'no'); });
t('in heat reads as ready to breed and stays to do; mating 1 moves it to waiting', () => {
  const st = run({ room: 's1' }, [['stall', 'A02'], ['heat', 'in']]); eq([words(S1, st, 'A02'), cls(S1, st, 'A02')], ['Ready to breed', 'due']);
  reduce(st, 'mate', '1'); eq([words(S1, st, 'A02'), cls(S1, st, 'A02')], ['Mating 2 in 1 d', 'wait']); eq(st.rec.A02.m1.semen, 'Duroc'); });
t('an answer is taken back with Undo, never by a second tap', () => {
  const st = run({ room: 's1' }, [['stall', 'A02'], ['heat', 'signs'], ['heat', 'signs']]); eq(st.rec.A02.heat.a, 'signs'); reduce(st, 'undo', 'heat'); eq(st.rec.A02.heat, undefined); eq(words(S1, st, 'A02'), 'Heat due today'); });
t('the stepper reaches every due pen once and then stops (it never loops)', () => {
  const st = initState({ room: 's1' }); const seen = []; let n = 0; while (n++ < 200) { const before = st.open; reduce(st, 'next'); if (st.open === before) break; seen.push(st.open); }
  eq(new Set(seen).size, seen.length, 'no pen twice'); eq(seen.length, 35, 'pens'); eq(ahead(S1, st), null); eq(Object.keys(st.rec).length, 0, 'nothing recorded by stepping'); });
t('the walk snakes: up the first alley, back down the second, and the room turns itself', () => {
  const st = initState({ room: 's1' }); let n = 0; while (st.alley === 0 && n++ < 60) reduce(st, 'next'); eq(st.alley, 1); eq(st.flip, true); eq(st.open, 'C15');
  reduce(st, 'next'); eq(st.open, 'C12', 'the second alley is walked back toward the corridor');
  const one = run({ room: 's2' }, [['next'], ['stall', 'A10']]); n = 0; while (!one.flip && n++ < 40) reduce(one, 'next'); eq(one.flip, true, 'a one-alley room is walked back'); eq(+one.open.slice(1) < 10, true, 'to a pen that was left behind'); });
t('the room is one map: every alley side by side; turned, the whole room is rotated half a turn', () => {
  const a = lay(S1, false), b = lay(S1, true); eq(a.cols.map((c) => c.left + c.right), ['AB', 'CD']); eq(b.cols.map((c) => c.left + c.right), ['DC', 'BA']);
  eq([a.rows[0], a.rows[14]], [15, 1]); eq([b.rows[0], b.rows[14]], [1, 15]); eq([a.far, a.near, b.far, b.near], ['Service 2', 'Corridor', 'Corridor', 'Service 2']);
  eq(order(S1, 0, false).slice(0, 2), ['A01', 'B01']); eq(order(S1, 0, true).slice(0, 2), ['B15', 'A15']); eq(order(S1, 1, true).slice(0, 2), ['D15', 'C15']); });
t('Previous goes back through the pens visited; with none, to the nearest pen behind that needs something', () => {
  const st = run({ room: 's1' }, [['next'], ['next'], ['next'], ['back']]); eq(st.open, 'A02'); reduce(st, 'back'); eq(st.open, 'B01');
  const b = run({ room: 's1' }, [['stall', 'A03']]); eq(behind(S1, b), 'A02'); reduce(b, 'back'); eq(b.open, 'A02'); eq(behind(S1, run({ room: 's1' }, [['next']])), null); });
t('a tap on the map closes the pen card; Back in a form opened from Actions goes up a level', () => {
  const st = run({ room: 's1' }, [['stall', 'A03'], ['actions'], ['act', 'condition']]); eq(st.sheet.t, 'form'); reduce(st, 'sheetBack'); eq(st.sheet.t, 'actions'); reduce(st, 'sheetX'); eq(st.sheet, null); eq(st.open, 'A03'); reduce(st, 'close'); eq(st.open, null); });
t('a pen is offered once per status: left ready to breed, she is not offered again until Finish is turned down or done', () => {
  const st = run({ room: 's1' }, [['next'], ['next'], ['heat', 'in']]); let n = 0; const seen = []; while (n++ < 200) { const b = st.open; reduce(st, 'next'); if (st.open === b) break; seen.push(st.open); }
  eq(seen.includes('A02'), false); reduce(st, 'finish'); reduce(st, 'sheetX'); eq(nextStop(S1, st) !== null, true, 'closing Finish offers what stays open again'); });
t('finish records every pig not marked as not in heat, and lists what stays open', () => {
  const st = run({ room: 's1' }, [['stall', 'A02'], ['heat', 'in'], ['close'], ['finish']]); const L = finishLists(S1, st);
  eq(L.records.map((x) => x.title), ['30 as not in heat', 'You did not open any of the 30']); eq(titles(L.open), ['1 ready to breed', '3 due for mating 2', '1 due for mating 3', '12 matings later today']);
  eq(unmarked(S1, st).length, 30); reduce(st, 'finishGo'); eq(!!st.fin.heat, true); eq(unmarked(S1, st).length, 0); eq(words(S1, st, 'A03'), 'Heat due 15:30'); eq(st.rec.A03.heat.by, 'finish'); eq(st.sheet, null);
  eq(nextStop(S1, st) !== null, true, 'what stays open is still offered after Finish'); });
t('mating 2 with two planned is bred; with a third planned it waits for mating 3; mating 3 ends it', () => {
  const st = run({ room: 's1' }, [['stall', 'B05'], ['mate', '2']]); eq([words(S1, st, 'B05'), cls(S1, st, 'B05')], ['Bred · 2 matings', 'done']);
  reduce(st, 'stall', 'B08'); reduce(st, 'mate', '2'); eq([words(S1, st, 'B08'), cls(S1, st, 'B08')], ['Mating 3 in 1 d', 'wait']);
  reduce(st, 'stall', 'D08'); reduce(st, 'mate', '3'); eq(words(S1, st, 'D08'), 'Bred · 3 matings'); reduce(st, 'undo', 'm3'); eq(words(S1, st, 'D08'), 'Mating 3 due now'); });
t('the job header carries one figure: what is left to breed; the same words after Finish; with nothing due, when the next mating is', () => {
  const st = run({ room: 's1' }, [['stall', 'A02'], ['heat', 'in'], ['stall', 'A03'], ['heat', 'signs'], ['close']]); eq(taskLeft(S1, st, S1.tasks[0]), { n: 5, w: 'to breed' });
  reduce(st, 'finish'); reduce(st, 'finishGo'); eq(taskLeft(S1, st, S1.tasks[0]), { n: 5, w: 'to breed' });
  const d = run({ room: 's1' }, [['stall', 'B05'], ['mate', '2'], ['stall', 'A07'], ['mate', '2'], ['stall', 'C11'], ['mate', '2'], ['stall', 'D08'], ['mate', '3'], ['close'], ['finish'], ['finishGo']]); eq(taskLeft(S1, d, S1.tasks[0]), { at: '08:20', w: 'next mating' }); });
t('Service 2: the return check has no figure (nothing to count); the pregnancy check counts what is to check', () => {
  const st = initState({ room: 's2' }); eq(taskLeft(S2, st, S2.tasks[0]), null); eq(taskLeft(S2, st, S2.tasks[1]), { n: 9, w: 'to check' }); });
t('Service 2: two batches, the stepper stays in the task in hand', () => {
  const st = initState({ room: 's2' }); eq(curTask(S2, st).id, 'ret'); eq(nextStop(S2, st), 'A01'); const seen = []; let n = 0; while (n++ < 99) { const b = st.open; reduce(st, 'next'); if (st.open === b) break; seen.push(st.open); }
  eq(seen.every((s) => S2.pigs[s].prod.k === 'ret'), true); eq(seen.length, 16); eq(words(S2, st, 'A01'), 'Return check due'); });
t('Service 2: finishing one task records its unmarked pigs and hands over to the other; the map turns only when the worker sets off', () => {
  const st = run({ room: 's2' }, [['finish'], ['finishGo']]); eq(!!st.fin.ret, true); eq(st.task, 'preg'); eq(words(S2, st, 'B01'), 'Next check in 1 d'); eq(cls(S2, st, 'B05'), 'due'); eq(nextStop(S2, st), 'B04'); eq(st.flip, false);
  const end = run({ room: 's2' }, [...Array(16).fill(['next']), ['finish'], ['finishGo']]); eq(nextStop(S2, end), 'B13'); eq(end.flip, false, 'standing still, the map does not turn'); reduce(end, 'next'); eq([end.open, end.flip, end.turned], ['B13', true, true], 'batch 45 is walked back: the map turns as the worker sets off'); });
t('pregnancy check: three results, a no is a no, recheck carries days', () => {
  const st = run({ room: 's2' }, [['task', 'preg'], ['stall', 'B05'], ['preg', 'yes']]); eq([words(S2, st, 'B05'), cls(S2, st, 'B05')], ['Pregnant · day 28', 'done']); reduce(st, 'preg', 'recheck'); reduce(st, 'pdays', '1'); eq(words(S2, st, 'B05'), 'Recheck in 4 d');
  reduce(st, 'preg', 'no'); eq([words(S2, st, 'B05'), cls(S2, st, 'B05')], ['Not pregnant', 'no']); eq([words(S2, st, 'B13'), cls(S2, st, 'B13')], ['Preg check late', 'late']); eq(cls(S2, st, 'B12'), 'wait');
  reduce(st, 'stall', 'A02'); reduce(st, 'ret', 'returned'); eq([words(S2, st, 'A02'), cls(S2, st, 'A02')], ['Returned to heat', 'no']); });
t('nothing planned and an empty stall', () => { const st = initState({ room: 's2' }); eq(prodState(S2, st, 'B14'), { job: 'none', c: 'fact', w: 'Pregnant · day 41' }); eq(prodState(S2, st, 'A09').c, 'empty'); });
t('the walk stops once at every pen that carries something, in walking order', () => {
  const st = initState({ room: 's1', view: 'walk' }); const seen = []; let n = 0; while (n++ < 99) { const b = st.open; reduce(st, 'next'); if (st.open === b) break; seen.push(st.open); }
  eq(seen.slice(0, 4), ['A01', 'B02', 'A04', 'A05']); eq(seen.length, 18); eq(new Set(seen).size, 18); eq(seen[17], 'C03'); });
t('walk: a fault and a dose are ticked off; a dose not given stays open at Finish', () => {
  const st = run({ room: 's1', view: 'walk' }, [['stall', 'B09'], ['tick', 'f1']]); eq(walkJobs(S1, st, 'B09')[0].open, false);
  const s2 = run({ room: 's2', view: 'walk' }, [['stall', 'A07'], ['tick', 'd1'], ['close'], ['finish']]); eq(walkJobs(S2, s2, 'A07')[0].open, false); eq(titles(finishLists(S2, s2).open), ['Meloxicam 5 mL', 'Feeder blocked']); });
t('walk: feed is by exception: nothing to tick; the sheet holds reasons only; her own amount replaces the plan row; Finish confirms the rest once', () => {
  const st = run({ room: 's1', view: 'walk' }, [['stall', 'A01'], ['job', 'fd']]); eq(/A different amount/.test(SheetHTML(S1, st)), false, 'another amount is the Adjust feed action'); reduce(st, 'sheetX');
  reduce(st, 'actions'); reduce(st, 'act', 'feedadj'); reduce(st, 'step', 'v|1'); reduce(st, 'opt', 'days|7 days'); reduce(st, 'save'); eq(walkJobs(S1, st, 'A01').map((j) => [j.k, j.title]), [['watch', 'Feed 2.6 kg a day']], 'her own amount replaces the plan row'); eq(st.toast, null, 'the row on her open card is the confirmation');
  reduce(st, 'stall', 'A04'); reduce(st, 'job', 'fd'); reduce(st, 'save'); eq(st.sheet.t, 'feed', 'Record waits for a choice'); reduce(st, 'opt', 'pick|Feeder broken'); reduce(st, 'save'); eq(walkJobs(S1, st, 'A04').map((j) => j.k), ['feed', 'fault']);
  reduce(st, 'close'); eq(finishLists(S1, st).records.map((x) => x.title), ['14 feed changes']); });
t('walk finish lists open jobs, the sample and the ask', () => { const st = run({ room: 's1', view: 'walk' }, [['finish']]); eq(finishLists(S1, st).open.map((x) => x.i || x.ini), ['Note', 'Tool', 'Ruler', 'M']); reduce(st, 'sheetX'); reduce(st, 'ask', 'a1'); eq(!!st.asks.a1, true); eq(finishLists(S1, st).open.length, 3); });
t('an action from a pen needs no picking; from the room it picks pigs first; a form opens empty and Record waits', () => {
  const a = run({ room: 's1' }, [['stall', 'C04'], ['actions'], ['act', 'condition']]); eq([a.sheet.t, a.sheet.ss], ['form', ['C04']]); eq(formOk(ACT('condition'), a.sheet.val), false); reduce(a, 'save'); eq(a.sheet.t, 'form');
  const b = run({ room: 's1' }, [['actions'], ['act', 'condition'], ['stall', 'A03'], ['stall', 'B03'], ['pickGo'], ['opt', 'what|Off feed'], ['opt', 'care|Monitor'], ['save']]); eq(walkJobs(S1, b, 'A03')[0].title, 'Off feed · day 1'); eq(b.pick, null); });
t('a measurement is typed: digits, one point, a bound, backspace', () => {
  const st = run({ room: 's1' }, [['stall', 'C04'], ['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['key', '.'], ['key', '.'], ['key', '4'], ['key', '7']]); eq(st.sheet.val.v, '39.4'); eq(formOk(ACT('temp'), st.sheet.val), true);
  reduce(st, 'key', 'del'); eq(st.sheet.val.v, '39.'); eq(formOk(ACT('temp'), st.sheet.val), false); reduce(st, 'key', 'del'); reduce(st, 'key', 'del'); reduce(st, 'key', '9'); eq(st.sheet.val.v, '39'); eq(formOk(ACT('temp'), st.sheet.val), true);
  reduce(st, 'key', 'del'); reduce(st, 'key', 'del'); reduce(st, 'key', '9'); eq(formOk(ACT('temp'), st.sheet.val), false, '9 is under the lowest reading'); });
t('the backfat sample counts pigs the worker measures, five and it closes; any backfat counts', () => {
  const st = run({ room: 's1' }, [['req']]); ['A02', 'A03', 'B03', 'B04'].forEach((s) => { reduce(st, 'stall', s); reduce(st, 'key', '1'); reduce(st, 'key', '8'); reduce(st, 'save'); }); eq(st.req.bf, 4); eq(!!st.pick, true); reduce(st, 'pickX');
  reduce(st, 'stall', 'A05'); reduce(st, 'actions'); reduce(st, 'act', 'backfat'); reduce(st, 'key', '2'); reduce(st, 'key', '0'); reduce(st, 'save'); eq(st.req.bf, 5); });
t('every status line is short enough for a stall (18 characters or fewer)', () => {
  const all = new Set(); [['s1', [['stall', 'A02'], ['heat', 'in'], ['mate', '1'], ['stall', 'A03'], ['heat', 'signs'], ['stall', 'A05'], ['heat', 'in'], ['stall', 'B05'], ['mate', '2'], ['stall', 'B08'], ['mate', '2'], ['stall', 'D08'], ['mate', '3'], ['close'], ['finish'], ['finishGo']]], ['s1', []], ['s2', [['stall', 'A01'], ['ret', 'returned'], ['stall', 'A02'], ['ret', 'signs'], ['stall', 'B05'], ['preg', 'recheck'], ['stall', 'B06'], ['preg', 'no'], ['stall', 'B07'], ['preg', 'yes'], ['close'], ['finish'], ['finishGo']]], ['s2', []]].forEach(([room, evs]) => {
    const st = run({ room }, evs), R = ROOMS[room]; Object.keys(R.pigs).forEach((s) => all.add(prodState(R, st, s).w)); });
  const long = [...all].filter((w) => w.length > 18); eq(long, []); console.log('        ' + [...all].sort().join(' | ')); });
t('stage actions are greyed where no pig fits', () => { const ok = (a, p) => !a.fits || a.fits(p); eq(ACTS.filter((a) => a.stage && ok(a, S1.pigs.A02)).map((a) => a.id), ['heatseen', 'mating']); eq(ACTS.filter((a) => a.stage && ok(a, S2.pigs.B05)).map((a) => a.id), ['returned', 'abort']); });
t('leaving by option B (options sheet only) asks to finish first', () => { const st = run({ room: 's1', opt: { fin: 'leave' } }, [['exit']]); eq([st.sheet.t, st.sheet.leave], ['finish', 1]); });
t('a tick-off is a toggle: a second tap takes it back', () => { const st = run({ room: 's1', view: 'walk' }, [['stall', 'B09'], ['tick', 'f1']]); eq(walkJobs(S1, st, 'B09')[0].open, false); reduce(st, 'tick', 'f1'); eq(walkJobs(S1, st, 'B09')[0].open, true); });
t('finishing the walk confirms the feed changes: they are done, and only what stays open is offered', () => {
  const st = run({ room: 's1', view: 'walk' }, [['finish'], ['finishGo']]); const fd = walkJobs(S1, st, 'A01').find((j) => j.k === 'feed'); eq([!!fd.done, fd.open], [true, false]); eq(nextStop(S1, st), 'B02');
  const seen = []; let n = 0; while (n++ < 99) { const b = st.open; reduce(st, 'next'); if (st.open === b) break; seen.push(st.open); } eq(seen.every((x) => walkJobs(S1, st, x).some((j) => j.open)), true, 'every stop still has something open'); });
t('a record made today is taken back with Undo; a sample taken back is uncounted', () => {
  const st = run({ room: 's1', view: 'walk' }, [['req'], ['stall', 'A03'], ['key', '1'], ['key', '7'], ['save'], ['pickX']]); eq(st.req.bf, 1); const j = walkJobs(S1, st, 'A03').find((x) => /Backfat/.test(x.title)); eq(!!j, true);
  reduce(st, 'stall', 'A03'); reduce(st, 'unjob', j.id); eq(st.req.bf, 0); eq(walkJobs(S1, st, 'A03').some((x) => /Backfat/.test(x.title)), false); });
t('a one-pig feed deviation is watched: it is a Watch job, never a feed step', () => {
  const st = run({ room: 's1', view: 'walk' }, [['stall', 'A03'], ['actions'], ['act', 'feedadj'], ['step', 'v|1'], ['opt', 'days|7 days'], ['save']]); const j = walkJobs(S1, st, 'A03'); eq(j.map((x) => x.k), ['watch']); eq(/^Feed /.test(j[0].title), true); });
t('two batches: the header opens the room tasks; picking one closes the sheet', () => { const st = run({ room: 's2' }, [['tasks']]); eq(st.sheet.t, 'tasks'); reduce(st, 'task', 'preg'); eq([st.sheet, st.task], [null, 'preg']); });
t('what has no pen is behind one key: the asks sheet; a sample goes on to picking a pig', () => { const st = run({ room: 's1', view: 'walk' }, [['asks']]); eq(st.sheet.t, 'asks'); reduce(st, 'req'); eq([st.sheet, !!st.pick], [null, true]); });
t('the header is told when the room has just turned, and only then', () => { const st = run({ room: 's1' }, [['turn']]); eq(st.turned, true); reduce(st, 'view', 'walk'); eq(st.turned, false); });
t('a treatment dose comes with its medicine', () => { const st = run({ room: 's1' }, [['stall', 'C04'], ['actions'], ['act', 'treat']]); eq(!!st.sheet.val.med, false); eq(formOk(ACT('treat'), st.sheet.val), false); reduce(st, 'opt', 'med|Meloxicam'); eq(st.sheet.val.dose, 5); reduce(st, 'opt', 'med|Amoxicillin'); eq(st.sheet.val.dose, 10); });
t('only a dose and a fault must be done; a note, a watch and a feed change are to know about', () => { eq(Object.keys(KIND).filter((k) => KIND[k].must), ['fault', 'dose']); });
t('a chip in the Production pen card is a short word: the amount, the thing, the condition', () => {
  const w = (R, s) => walkJobs(R, initState({ room: R.id }), s).map(chipWord);
  eq(w(S1, 'B02'), ['Feed change', 'Note', 'Off feed']); eq(w(S1, 'B09'), ['Drinker not working']); eq(w(S2, 'A07'), ['Dose due', 'Lame']); });
t('a condition answered today keeps the answer and can be taken back', () => {
  const st = run({ room: 's1', view: 'walk' }, [['stall', 'A05'], ['job', 'w1'], ['opt', 'how|Better']]); let j = walkJobs(S1, st, 'A05')[0]; eq([j.ans, /^Better/.test(j.desc), !!j.done], [1, true, false]);
  reduce(st, 'unjob', 'w1'); j = walkJobs(S1, st, 'A05')[0]; eq([j.ans, j.desc], [undefined, 'Left hind · no treatment']);
  reduce(st, 'job', 'w1'); reduce(st, 'opt', 'how|Recovered'); j = walkJobs(S1, st, 'A05')[0]; eq([j.done, j.ans], [true, 1]); });
t('two batches: only the task in hand fills its due pens; the other task keeps its words on white', () => {
  const st = initState({ room: 's2' }), oth = (s, side) => /data-c="due"/.test(Stall(S2, st, s, side, null)) && / data-oth/.test(Stall(S2, st, s, side, null));
  eq([oth('B05', 'r'), oth('A02', 'l')], [true, false]); reduce(st, 'task', 'preg'); eq([oth('B05', 'r'), oth('A02', 'l')], [false, true]);
  eq(/ data-oth/.test(Stall(S1, initState({ room: 's1' }), 'A02', 'l', null)), false, 'one batch: never'); });
t('what must be done is never behind +N: it shows first, whatever is chosen in the key; two of them take both places', () => {
  const st = initState({ room: 's1', view: 'walk' }); reduce(st, 'stall', 'B02'); reduce(st, 'actions'); reduce(st, 'act', 'fault'); reduce(st, 'opt', 'dev|Drinker'); reduce(st, 'opt', 'how|Leaking'); reduce(st, 'save'); reduce(st, 'close');
  const first = (h) => /class="rm-cl"><span data-f="routine" data-must>/.test(h);
  let h = Stall(S1, st, 'B02', 'r', null); eq([first(h), /data-f="more">\+3</.test(h), /data-must>\+/.test(h)], [true, true, false]);
  reduce(st, 'chip', 'feed'); h = Stall(S1, st, 'B02', 'r', null); eq([first(h), /<span data-f="routine">/.test(h), /data-f="more"/.test(h)], [true, true, false], 'feed chosen: the fault still shows first, the feed bowl beside it, nothing folded');
  const two = initState({ room: 's2', view: 'walk' }); reduce(two, 'stall', 'A07'); reduce(two, 'actions'); reduce(two, 'act', 'fault'); reduce(two, 'opt', 'dev|Feeder'); reduce(two, 'opt', 'how|Blocked'); reduce(two, 'save'); reduce(two, 'close');
  h = Stall(S2, two, 'A07', 'l', null); eq([(h.match(/data-must>/g) || []).length, /\+\d</.test(h)], [2, false], 'a dose and a fault: both show, nothing is folded'); });
t('a feed change confirmed at Finish leaves the gate', () => {
  const st = run({ room: 's1', view: 'walk' }, [['finish'], ['finishGo']]); eq(/rm-cl/.test(Stall(S1, st, 'A01', 'l', null)), false); eq(walkJobs(S1, st, 'A01')[0].done, true); });
t('nothing ahead and the round not finished: the pens Finish would leave open are offered again', () => {
  const st = run({ room: 's1' }, [...Array(35).fill(['next']), ['close']]); eq(nextStop(S1, st), null); const again = restStop(S1, st); eq(again !== null && prodState(S1, st, again).job, 'mate');
  eq(/Go to /.test(RoomBar(S1, st)), true); eq(/class="rm-k go"/.test(RoomBar(S1, st)), false, 'Finish is not the dark key while a mating is left'); reduce(st, 'again'); eq(st.open, again);
  const none = run({ room: 's2' }, [...Array(16).fill(['next']), ['close']]); eq(restStop(S2, none), null, 'unmarked pens of a check are recorded by Finish, so nothing is offered'); eq([/class="rm-k go"/.test(RoomBar(S2, none)), /Room walk · 3 to do/.test(RoomBar(S2, none))], [false, true], 'the walk holds three must-do jobs: the main key goes there and Finish waits');
  [['view', 'walk'], ['stall', 'A07'], ['tick', 'd1'], ['stall', 'B11'], ['tick', 'f2'], ['stall', 'A12'], ['tick', 'd2'], ['close'], ['view', 'prod']].forEach((e) => reduce(none, e[0], e[1]));
  eq([/class="rm-k go"/.test(RoomBar(S2, none)), /class="rm-go"/.test(RoomBar(S2, none))], [true, false], 'nothing left to go to: Finish is the dark key'); });
t('Finish says how many of the pigs it records were never opened, and its key says what it records', () => {
  const st = run({ room: 's1' }, [['next'], ['next'], ['next'], ['close'], ['finish']]); const L = finishLists(S1, st);
  eq([L.records[0].title, L.records[1].title, !!L.records[1].warn, L.verb], ['31 as not in heat', 'You did not open 28 of the 31', true, 'Record 31 as not in heat']);
  const all = run({ room: 's2' }, [...Array(16).fill(['next']), ['close'], ['finish']]); const M = finishLists(S2, all); eq([M.records.length, M.records[0].desc, M.verb], [1, 'Every pig due today that is not marked', 'Record 16 as not returned']);
  const w = run({ room: 's1', view: 'walk' }, [['finish']]); eq(finishLists(S1, w).verb, 'Confirm 16 feed changes');
  const pg = run({ room: 's2', task: 'preg' }, [['finish']]); eq([finishLists(S2, pg).verb, finishLists(S2, pg).left, /data-hold/.test(SheetHTML(S2, pg)), /Finish with 9 open/.test(SheetHTML(S2, pg))], ['', 9, false, true], 'a round that records nothing is a plain key that says what it leaves open'); });
t('a record said back can be taken back from the notice; the next tap clears the notice', () => {
  const st = run({ room: 's1' }, [['stall', 'B02'], ['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['save']]); eq([st.toast, st.tsub, st.tundo.length, (st.added.B02 || []).length], ['Temperature 39 °C', '4829 · B02', 1, 1]);
  reduce(st, 'unsay'); eq([st.toast, st.tundo, (st.added.B02 || []).length], [null, null, 0]);
  const b = run({ room: 's1' }, [['stall', 'B02'], ['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['save'], ['next']]); eq([b.toast, b.tundo, (b.added.B02 || []).length], [null, null, 1]); });
t('semen changes every mating from here on, so it waits for its key', () => {
  const st = run({ room: 's1' }, [['stall', 'A02'], ['heat', 'in'], ['semen'], ['opt', 'semen|Landrace']]); eq([st.semen, st.sheet.val.pick], ['Duroc', 'Landrace']); eq(/Change to Landrace/.test(SheetHTML(S1, st)), true);
  reduce(st, 'save'); eq([st.semen, st.sheet], ['Landrace', null]); });
t('a job row has three shapes: a tick-off, a sheet behind a chevron, a record with Undo; a planned feed change has one key', () => {
  const st = initState({ room: 's1', view: 'walk' }), row = (s, id) => jobRow(S1, st, s, walkJobs(S1, st, s).find((j) => j.id === id));
  eq([/data-act="tick"/.test(row('B09', 'f1')), /rm-tk/.test(row('B09', 'f1')), /data-must/.test(row('B09', 'f1'))], [true, true, true]);
  eq([/data-act="job"/.test(row('A05', 'w1')), /class="ch"/.test(row('A05', 'w1'))], [true, true]);
  eq([/Feed 1\.2 kg × 2/.test(row('A01', 'fd')), /2\.4 kg a day · was 3\.6 kg/.test(row('A01', 'fd')), /Couldn’t/.test(row('A01', 'fd')), /rm-tk/.test(row('A01', 'fd'))], [true, true, true, false]);
  reduce(st, 'stall', 'B09'); reduce(st, 'tick', 'f1'); eq([/Fixed 07:/.test(row('B09', 'f1')), />Undo</.test(row('B09', 'f1')), /data-f="done"/.test(row('B09', 'f1'))], [true, true, true]); });
t('the return check asks the same two answers as the heat check', () => {
  const st = run({ room: 's2' }, [['stall', 'A02']]); eq(prodState(S2, st, 'A02').w, 'Return check due'); reduce(st, 'ret', 'returned'); eq(prodState(S2, st, 'A02').w, 'Returned to heat'); });
t('round 6: the key to the walk says in words what waits there', () => { const st = initState({ room: 's1' }); eq(/Room walk<small>1 to do<\/small>/.test(RoomBar(S1, st)), true); eq(/rm-bd/.test(RoomBar(S1, st)), false); });
t('round 6: a no has a next step on her card, and Finish leaves its record there', () => {
  const st = run({ room: 's2' }, [['stall', 'A02'], ['ret', 'returned']]); eq([/Returned to heat/.test(PenCard(S2, st, 'A02')), /Rebreed queued/.test(PenCard(S2, st, 'A02')), /Out of batch 46/.test(PenCard(S2, st, 'A02'))], [true, true, true]);
  const f = run({ room: 's1' }, [['finish'], ['finishGo'], ['stall', 'B01']]); eq([/Not in heat/.test(PenCard(S1, f, 'B01')), /at Finish/.test(PenCard(S1, f, 'B01')), /data-a="in"/.test(PenCard(S1, f, 'B01'))], [true, true, true], 'still answerable'); });
t('round 6: a record that is a row on the open walk card needs no notice; elsewhere the notice carries Undo', () => {
  const w = run({ room: 's1', view: 'walk' }, [['stall', 'C04'], ['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['save']]); eq([w.toast, (w.added.C04 || []).length], [null, 1]);
  const p = run({ room: 's1' }, [['stall', 'C04'], ['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['save']]); eq([p.toast, /Temp 39 °C/.test(PenCard(S1, p, 'C04'))], [null, true], 'Production: her card names it on its walk row');
  const q = run({ room: 's1' }, [['stall', 'B02'], ['actions'], ['act', 'temp'], ['key', '3'], ['key', '9'], ['save']]); eq([q.toast, !!q.tundo, /Temp 39/.test(PenCard(S1, q, 'B02'))], ['Temperature 39 °C', true, false], 'three open jobs come first, so the notice says it');
  eq([/data-hi="health"/.test(Stall(S1, Object.assign(initState({ room: 's1', view: 'walk' }), { hi: 'watch' }), 'A05', 'l', null)), / data-sel/.test(Stall(S1, Object.assign(initState({ room: 's1', view: 'walk' }), { hi: 'watch' }), 'A05', 'l', null))], [true, false], 'a chosen kind tints its pen and never marks it open'); });
t('round 6: the stamp says finished only when nothing is left; a handover is said once, with what was left', () => {
  const open = run({ room: 's1' }, [['stall', 'A02'], ['heat', 'in'], ['close'], ['finish'], ['finishGo']]); eq([/Round ended/.test(RoomBar(S1, open)), /Round finished/.test(RoomBar(S1, open)), open.toast], [true, false, null]);
  const s2 = run({ room: 's2', task: 'preg' }, [['finish'], ['finishGo']]); eq([s2.task, s2.toast, s2.tsub, s2.ticon], ['ret', 'Pregnancy check ended', '9 to check', 'flag']);
  const r = run({ room: 's2' }, [['finish'], ['finishGo']]); eq([r.task, r.toast, r.ticon], ['preg', 'Return check finished', 'tick']); });
t('round 6: in the Production card the walk is one row under her job', () => { const st = run({ room: 's2' }, [['stall', 'A07']]); const h = PenCard(S2, st, 'A07'); eq([/rm-rows al/.test(h), /Dose due · Lame/.test(h), /Room walk/.test(h), /rm-kr/.test(h), h.indexOf('rm-ans') < h.indexOf('rm-rows al')], [true, true, true, false, true]); });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
