/* The rooms. First the farm's own rooms, on a normal day. Then the hard rooms: every row of foundation/work.tsv has to stand somewhere here.
   Days count from today (0). A sow weaned 4 days ago has since: -4. */
const seq = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => l + pad(a + i));
const tagNo = (i, base) => '10' + String(1000 + ((i * 7919 + base) % 9000));
let JID = 1;
const J = (kind, o) => Object.assign({ id: 'j' + JID++, kind }, o);
const lame = (o) => J('watch', Object.assign({ title: 'Lame', line: 'Left hind' }, o));
const off = (o) => J('watch', Object.assign({ title: 'Off feed', line: 'Left half her feed' }, o));
const amox = (o) => J('treat', Object.assign({ title: 'Amoxicillin 10 mL', of: 3, n: 1, how: 'injection' }, o));
const melo = (o) => J('treat', Object.assign({ title: 'Meloxicam 5 mL', of: 2, n: 1, how: 'injection' }, o));
const fix = (title, o) => J('fix', Object.assign({ title }, o));
function room(o) { const R = Object.assign({ jobs: [], vac: [], pigs: {}, near: 'Corridor' }, o); M.rooms[R.id] = R; return R; }
function sow(R, place, i, base, x) { const p = Object.assign({ tag: tagNo(i, base), place, parity: (i * 7) % 6 + 1 }, x); if (p.batch === '48' || p.batch === '49') p.dose = ['JY001', 'JY001', 'JY002', 'JY001', 'JY003'][i % 5]; const k = place + (p.slot ? '.' + p.slot : '') + (p.loose || p.slot ? '#' + last4(p.tag) : ''); R.pigs[k] = p; return k; }
const weaned = (d, b, o) => ({ batch: b, base: Object.assign({ phase: 'open', since: -d }, o) });
const bred = (d, b, o) => ({ batch: b, base: Object.assign({ phase: 'bred', since: -d, m: [at(-d, '08:00'), at(-d + 1, '08:00')] }, o) });
const preg = (d, b, o) => ({ batch: b, base: Object.assign({ phase: 'preg', since: -d }, o) });

/* Service 1: stalls. One batch weaned 5 days ago, part of it bred yesterday */
(function () {
  const R = room({ id: 's1', name: 'Service 1', far: 'Service 2', lanes: [{ id: 'A', runs: [['stall', 15]] }, { id: 'B', runs: [['stall', 15]] }, { id: 'C', runs: [['stall', 15]] }, { id: 'D', runs: [['stall', 9]] }] });
  const m1 = { A01: '08:20', A04: '08:31', A07: '06:55', A10: '09:02', A13: '09:10', B02: '08:44', B05: '07:05', B08: '08:50', B12: '09:15', C03: '09:20', C07: '14:26', C11: '05:10', D03: '14:31', D06: '14:40' };
  const later = { A06: 3, A11: 3, B14: 2, C09: 3, C14: 2, D02: 3, D05: 3 };
  ['A', 'B', 'C', 'D'].flatMap((l) => seq(l, 1, l === 'D' ? 9 : 15)).forEach((s, i) => {
    if (s === 'C13') return;
    if (m1[s]) sow(R, s, i, 4700, { batch: '48', base: { phase: 'bred', since: -1, m: [at(-1, m1[s])] } });
    else sow(R, s, i, 4700, weaned(later[s] || 5, '48', s === 'A03' ? { signs: at(-1, '14:20') } : s === 'B09' ? { since: -7, exp: -2 } : i % 4 === 1 ? { exp: 1 } : {}));
  });
  R.jobs.push(lame({ pig: 'A05', since: -2 }), fix('Drinker not working', { place: 'B11', since: -1, line: 'Reported by Lena' }), off({ pig: 'B02', since: 0 }), amox({ pig: 'D04', n: 2, since: -1 }), J('note', { pig: 'B02', title: 'Ear tag torn. Check it holds.', line: 'Marta', since: -1 }),
    J('feed', { title: '3.6 to 2.4 kg', why: 'Bred, so less feed again', places: Object.keys(m1), since: 0, ex: { A10: '2.8 kg, thin' } }));
})();
/* Service 2: the same batch round as Gestation barn and Gestation 3 */
(function () {
  const R = room({ id: 's2', name: 'Service 2', near: 'Service 1', far: 'Gestation 1', lanes: [{ id: 'A', runs: [['stall', 14]] }, { id: 'B', runs: [['stall', 14]] }] });
  ['A', 'B'].flatMap((l) => seq(l, 1, 14)).forEach((s, i) => { if (s === 'A09') return; const b46 = i < 17; sow(R, s, i, 4500, b46 ? bred(20, '46') : s === 'B13' ? bred(32, '45') : s === 'B14' ? preg(41, '44') : bred(28, '45')); });
  R.jobs.push(amox({ pig: 'A07', n: 2 }), lame({ pig: 'A07', since: -1, line: 'Right front, on treatment' }), J('watch', { pig: 'B06', title: 'Thin', line: 'Feed +15%', since: -5 }), fix('Feeder blocked', { place: 'B11', line: 'Reported by Tom', since: 0 }), melo({ pig: 'A12' }));
})();
/* Gestation 1: four rows of 50 stalls and six boars */
(function () {
  const R = room({ id: 'g1', name: 'Gestation 1', far: 'Yard', lanes: ['A', 'B', 'C', 'D'].map((l) => ({ id: l, runs: [['stall', 50]] })).concat([{ id: 'E', runs: [['boar', 6]] }]), vac: [{ batch: '38', what: 'E. coli, 2 mL' }] });
  ['A', 'B', 'C', 'D'].flatMap((l) => seq(l, 1, 50)).forEach((s, i) => { if (s === 'C14' || s === 'D33') return; sow(R, s, i, 3, i < 34 ? bred(21, '47') : i < 66 ? bred(i === 40 || i === 51 ? 32 : 28, '45') : i < 100 ? preg(42, '43') : i < 130 ? preg(56, '41') : i < 168 ? preg(85, '38') : preg(110, '37')); });
  ['2051', '2063', '2047', '2038', '', '2072'].forEach((t, i) => { if (t) R.pigs['E' + pad(i + 1)] = { tag: '10' + t, place: 'E' + pad(i + 1), boar: 1, batch: '', base: { phase: 'boar', since: 0 } }; });
  R.jobs.push(lame({ pig: 'A12', since: -1, line: 'Right front' }), off({ pig: 'C09', since: 0 }), off({ pig: 'D41', since: -1 }), J('watch', { pig: 'B20', title: 'Thin', since: 0, line: 'Body score 2' }), J('watch', { pig: 'B31', title: 'Thin', since: -1, line: 'Body score 2' }), amox({ pig: 'A27' }), fix('Drinker not working', { place: 'C22', since: -1, line: 'Reported by Lena' }), J('note', { pig: 'E03', title: 'Trim his feet this week', line: 'Marta', since: -1 }),
    J('feed', { title: '2.4 to 2.6 kg', why: 'Batch 41, week 8', places: seq('C', 1, 13).concat(seq('C', 15, 30)), since: 0, ex: { C05: '2.8 kg, thin', C18: '2.2 kg, fat' } }), J('feed', { title: '2.6 to 3.0 kg', why: 'Batch 38, last month before birth', places: seq('C', 31, 50).concat(seq('D', 1, 18)), since: 0, ex: { D02: '3.2 kg, thin' } }));
})();
/* Gestation 3: pens with stalls inside, then stalls; stalls, then small pens */
(function () {
  const R = room({ id: 'g3', name: 'Gestation 3', far: 'Gestation 2', lanes: [{ id: 'A', runs: [['pen', 3, { size: 10, stalls: 10 }], ['stall', 12]] }, { id: 'B', runs: [['stall', 18], ['pen', 4, { size: 6 }]] }] });
  const slots = [3, 8, 1, 0, 6, 10, 2, 0, 5, 9]; let n = 0;
  seq('A', 1, 3).forEach((p, j) => slots.forEach((s, i) => sow(R, p, n++, 3100, Object.assign({ slot: s || undefined, loose: !s }, i < 2 || (j === 1 && i === 3) ? bred(20, '46') : preg(48, '42')))));
  seq('A', 4, 15).forEach((s, i) => { if (i !== 7) sow(R, s, n++, 3100, preg(62, '41')); });
  seq('B', 1, 18).forEach((s, i) => sow(R, s, n++, 3100, weaned(i % 7 === 5 ? 2 : 4, '49', { exp: [2, 3, 10].includes(i) ? 0 : 1, signs: i === 7 ? at(-1, '14:40') : null })));
  seq('B', 19, 22).forEach((p) => { for (let i = 0; i < 6; i++) sow(R, p, n++, 3100, Object.assign({ loose: 1 }, preg(70, '40'))); });
  R.jobs.push(lame({ pig: 'B04', since: 0, line: 'Left front' }), fix('Gate does not close', { place: 'A02', slot: 4, line: 'Stall 4, reported by Tom', since: -1 }), J('feed', { title: '2.4 to 2.6 kg', why: 'Batch 40, week 10', places: seq('B', 19, 22), since: 0 }));
})();
/* Gestation barn: twenty group pens, all sows loose */
(function () {
  const R = room({ id: 'gb', name: 'Gestation barn', far: 'Yard', lanes: [{ id: 'A', runs: [['pen', 10, { size: 14 }]] }, { id: 'B', runs: [['pen', 10, { size: 14 }]] }] }); let n = 0;
  seq('A', 1, 10).concat(seq('B', 1, 10)).forEach((p, j) => { const c = j === 12 ? 11 : 14; for (let i = 0; i < c; i++) { const k = sow(R, p, n++, 1310, Object.assign({ loose: 1 }, i < 4 && j < 14 ? bred(29, '44') : i < 3 ? bred(20, '46') : preg(j < 10 ? 58 : 79, j < 10 ? '42' : '39')));
    if (p === 'A07' && i === 6) R.jobs.push(lame({ pig: k, since: -1 })); if (p === 'A07' && i === 9) R.jobs.push(melo({ pig: k, n: 2 })); if (p === 'A02' && i === 5) R.jobs.push(J('watch', { pig: k, title: 'Thin', line: 'Pushed off the feed', since: -5 })); } });
  R.jobs.push(fix('Feeder blocked', { place: 'B03', line: 'Reported by Tom', since: 0 }), J('feed', { title: '2.4 to 2.7 kg', why: 'Batch 39, week 11', places: seq('B', 1, 10), since: 0 }));
})();
/* Farrowing 1: one side farrows, the other has litters of 1 to 5 days */
(function () {
  const R = room({ id: 'f1', name: 'Farrowing 1', far: 'Wash room', lanes: [{ id: 'A', runs: [['crate', 24]] }, { id: 'B', runs: [['crate', 24]] }] });
  const ages = [3, 3, 3, 4, 3, 3, 2, 3, 3, 4, 3, 5, 3, 3, 3, 2, 3, 0, 3, 3, 4, 3, 3, 6], now = { 2: [8, '05:40', '06:58'], 9: [3, '06:35', '06:52'], 17: [12, '04:10', '06:15'] };
  seq('A', 1, 24).forEach((s, i) => { if (i < 22) sow(R, s, i, 901, preg(now[i] ? 115 : 114 - (i % 4), '37', now[i] ? { farStart: at(0, now[i][1]), born: now[i][0], lastB: at(0, now[i][2]) } : {})); });
  seq('B', 1, 24).forEach((s, i) => sow(R, s, i + 30, 901, { batch: '36', litter: 11 + (i * 5) % 5, base: { phase: 'lact', since: -ages[i], proc: ages[i] > 4 && i !== 23 ? { iron: 1, cast: 1 } : ages[i] > 3 ? { iron: 1 } : {} } }));
  R.jobs.push(fix('Heat lamp out', { place: 'A07', line: 'Reported by Lena', since: 0 }), J('treat', { pig: 'B09', title: 'Oxytocin 2 mL', of: 2, n: 2, how: 'injection' }), off({ pig: 'B20', since: 0 }),
    amox({ pig: 'B12', n: 1 }), off({ pig: 'B12', since: 0 }), J('watch', { pig: 'B12', title: 'Scours', line: '3 piglets', since: 0 }), fix('Heat lamp out', { place: 'B12', line: 'Reported by Tom', since: 0 }), J('note', { pig: 'B12', title: 'Foster 2 piglets to B14', foster: { to: 'B14', n: 2 }, line: 'Marta', since: 0 }), J('watch', { pig: 'B15', title: 'Scours', line: '4 piglets', since: 0 }));
})();
/* Nursery 1: pens of 26 without ear tags */
(function () {
  const R = room({ id: 'n1', name: 'Nursery 1', far: 'Nursery 2', lanes: [{ id: 'A', runs: [['nurs', 24]] }, { id: 'B', runs: [['nurs', 24]] }], vac: [{ batch: '30', what: 'Circovirus, 1 mL' }] });
  seq('A', 1, 24).concat(seq('B', 1, 24)).forEach((s, i) => { if (i === 47) return; R.pigs[s] = { tag: '', n: i % 9 === 4 ? 25 : 26, place: s, batch: i < 32 ? '30' : '31', base: { phase: 'grow', since: i < 32 ? -21 : -12 } }; });
  R.jobs.push(J('watch', { pig: 'A08', title: 'Coughing', num: 3, line: '', since: -1 }), J('watch', { pig: 'A09', title: 'Coughing', num: 1, line: '', since: 0 }), J('treat', { pig: 'A05', title: 'Amoxicillin 1 mL', of: 3, n: 2, num: 2, paint: 'Blue', how: 'injection', since: -1 }), fix('Drinker leaking', { place: 'B06', line: 'Reported by Tom', since: -1 }), J('treat', { pig: 'B19', title: 'Amoxicillin in water', of: 5, n: 2, how: 'whole pen' }), fix('Fan 2 stopped', { place: null, line: 'Whole room, reported by Lena', since: 0 }));
})();
/* Quarantine 1: gilts. No daily work at all here */
(function () {
  const R = room({ id: 'q1', name: 'Quarantine 1', near: 'Yard', far: 'Loading', lanes: [{ id: 'A', runs: [['pen', 6, { size: 8 }]] }], vac: [{ batch: 'G8', what: 'Parvo, 2 mL' }] }); let n = 0;
  seq('A', 1, 6).forEach((p, j) => { for (let i = 0; i < 8; i++) sow(R, p, n++, 6100, Object.assign({ loose: 1 }, { parity: 0, batch: j < 4 ? 'G7' : 'G8', base: j < 4 ? { phase: 'open', gilt: 1, since: -205, heats: [1, 0, 2, 1, 0, 0, 2, 0][i] } : { phase: 'open', gilt: 1, young: 1, since: -1, heats: 0 } })); });
})();
/* Sick room: no production task */
(function () {
  const R = room({ id: 'sk', name: 'Sick room', far: 'Yard', lanes: [{ id: 'A', runs: [['sick', 3]] }, { id: 'B', runs: [['sick', 3]] }] }); let n = 0;
  [['A01', 2], ['A02', 1], ['A03', 4], ['B01', 2], ['B03', 1]].forEach(([p, c]) => { for (let i = 0; i < c; i++) { const k = sow(R, p, n, 8100, Object.assign({ loose: 1, home: ['gb', 'A' + pad(n % 9 + 1)] }, preg(40 + n * 3, '4' + (n % 3 + 1)))); if (n % 2 === 0) R.jobs.push(n % 4 ? melo({ pig: k }) : amox({ pig: k, n: 2 })); if (n % 3) R.jobs.push(lame({ pig: k, since: -n, line: 'Moved here for rest' })); n++; } });
})();

/* ---- hard rooms ---- */
/* h1: a bad day in 200 stalls. 9 faults, 12 watched, 4 doses of 2 medicines, feed in pieces, three things and more on one sow, 5 tasks */
(function () {
  const R = room({ id: 'h1', hard: 1, name: 'Hard: 200 stalls', far: 'Yard', lanes: ['A', 'B', 'C', 'D'].map((l) => ({ id: l, runs: [['stall', 50]] })), vac: [{ batch: '38', what: 'E. coli, 2 mL' }] });
  ['A', 'B', 'C', 'D'].flatMap((l) => seq(l, 1, 50)).forEach((s, i) => { if (i % 23 === 11) return; sow(R, s, i, 57, i < 40 ? weaned(i % 9 === 3 ? 7 : i % 5 === 0 ? 4 : 5, '49') : i < 52 ? { batch: '49', base: { phase: 'bred', since: -1, m: [at(-1, pad(5 + i % 6) + ':20')] } } : i < 90 ? bred(21, '47') : i < 124 ? bred(i % 11 === 0 ? 33 : 28, '45') : i < 160 ? preg(85, '38') : preg(60, '41')); });
  const g = (s) => s; ['A02', 'A47', 'B04', 'B05', 'B33', 'C05', 'C29', 'D22', 'D48'].forEach((p, i) => R.jobs.push(fix(['Drinker not working', 'Feeder blocked', 'Gate does not close'][i % 3], { place: p, since: -i % 5, line: 'Reported by ' + ['Lena', 'Tom'][i % 2] })));
  ['A03', 'A04', 'A08', 'A21', 'B06', 'B17', 'B18', 'B41', 'C02', 'C38', 'D09', 'D40'].forEach((p, i) => R.jobs.push(i % 3 ? lame({ pig: g(p), since: -(i * 7) % 40 }) : off({ pig: g(p), since: -i % 3 })));
  R.jobs.push(amox({ pig: 'A08' }), amox({ pig: 'B17', n: 2 }), melo({ pig: 'A08' }), melo({ pig: 'C38' }), J('watch', { pig: 'A08', title: 'Fever 40.1', line: 'Measured at 06:20', since: 0 }), J('note', { pig: 'A08', title: 'Do not move her this week. Stiff leg.', line: 'Marta', since: 0 }), fix('Drinker not working', { place: 'A08', since: 0, line: 'Reported by Tom' }), J('ask', { place: null, title: 'Backfat of 5 pigs, batch 41', line: 'Marta: to set their feed', since: 0, sample: { what: 'fat', n: 5, batch: '41' } }),
    J('feed', { title: '2.4 to 2.6 kg', why: 'Batch 41, week 8', places: [].concat(seq('D', 11, 19), seq('D', 21, 28), ['D30'], seq('D', 33, 42), seq('D', 45, 50)), since: 0, ex: { D13: '2.8 kg, thin', D24: '2.2 kg, fat' } }));
})();
/* h2: group housing. 50 loose, 10 stalls and 50 loose, 60 stalls, 2 loose, 130 loose, 7 with something after mixing */
(function () {
  const R = room({ id: 'h2', hard: 1, name: 'Hard: group pens', far: 'Yard', lanes: [{ id: 'A', runs: [['pen', 1, { size: 50 }], ['pen', 1, { size: 60, stalls: 10 }], ['pen', 1, { size: 8 }]] }, { id: 'B', runs: [['pen', 1, { size: 58, stalls: 60 }], ['pen', 1, { size: 30, stalls: 30 }], ['pen', 1, { size: 130 }]] }], vac: [{ batch: '38', what: 'E. coli, 2 mL' }] }); let n = 0;
  const putIn = (p, c, slots, f) => { const out = []; for (let i = 0; i < c; i++) out.push(sow(R, p, n++, 2203, Object.assign(i < slots ? { slot: i + 1 } : { loose: 1 }, f(i)))); return out; };
  const a1 = putIn('A01', 50, 0, (i) => i < 3 ? bred(29, '44') : preg(48, '42')), a2 = putIn('A02', 58, 8, () => bred(28, '45')); putIn('A03', 2, 0, () => preg(70, '40'));
  putIn('B01', 58, 45, (i) => i % 9 === 0 ? bred(20, '46') : preg(62, '41')); const b2 = putIn('B02', 30, 22, () => preg(33, '43')); putIn('B03', 130, 0, () => preg(85, '38'));
  R.jobs.push(lame({ pig: a1[9], since: -1 }), amox({ pig: a1[9], n: 2 }), off({ pig: a1[31], since: 0 }), fix('Gate does not close', { place: 'A02', slot: 4, line: 'Stall 4', since: -1 }), fix('Drinker not working', { place: 'A02', line: 'Loose area', since: 0 }), lame({ pig: a2[3], since: 0 }));
  [1, 5, 9, 14, 23, 26, 28].forEach((i, j) => R.jobs.push(j % 3 === 2 ? off({ pig: b2[i], since: 0 }) : lame({ pig: b2[i], since: -1, line: 'After mixing' })));
})();
Object.values(M.rooms).forEach(build);
/* Somebody else in the room. Tom starts at the far end of the walk, needs a minute for a place, and records what a person would find */
function joins(who, R, task, from, start, lag) {   // lag: he records a minute after he came to the pen
  const id = task || (tasks(R).find((t) => TASK[t.id].search || t.left) || {}).id; if (!id) return; let t = (from == null ? M.now : from), n = 0; const put = (e) => M.log.push(Object.assign({ id: M.seq++, who, room: R.id, t }, e));
  R.order.slice().reverse().slice(start || 0, (start || 0) + 40).forEach((p) => { t++; put({ do: 'walk', task: id, place: p }); pigsIn(R, p).forEach((k) => { const x = inTask(R, k, id); if (!OPEN[x.c]) return; n++; if (id === 'heat' || id === 'ret') { if (n % 7 === 3) put({ do: id, pig: k, a: 'in' }); else if (n % 7 === 6) put({ do: id, pig: k, a: 'signs' }); } else if (id === 'preg') put({ do: 'preg', pig: k, a: n % 8 === 5 ? 'no' : 'yes', t: t + (lag || 0) }); else if (id === 'vac') put({ do: 'vac', pig: k }); }); jobsAt(R, p).filter((j) => j.kind === 'treat' && j.open).forEach((j) => put({ do: 'did', job: j.id })); });
  t++; put({ do: 'visit' }); fresh();
}
/* what others do on this farm this morning */
function early() { joins('Tom', M.rooms.s2, 'preg', at(0, '07:06'), 0, 1); }   // at 07:10 he stands at B04, the first pen of his check
const FARM = ['s1', 's2', 'g1', 'g3', 'gb', 'f1', 'n1', 'q1', 'sk'];
