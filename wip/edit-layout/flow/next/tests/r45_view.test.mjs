// round 45, Farm view, on the whole page without a browser: one Esc takes one card, her card in Compare, picking and what stands beside it, Search in plain words, cards with nothing in them, a floor that serves part of a lane, and every sentence of the Log against the card of the same pig
//   node --test tests/r45_view.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../../tools/headless.mjs';

// Farm view of the sample farm, opened by clicks: V.room(id), V.pen(code), V.act(name of a button), V.esc(), V.txt() is what the card says
async function farm() {
  const H = await open(), P = H.P, V = { H, P };
  V.find = (q) => H.controls().filter((c) => c.v === q || c.t === q || c.k + ':' + c.v === q);
  V.act = async (q) => { const c = V.find(q)[0], e = c ? c.e : P.ovBody && P.ovBody.querySelector('[data-a="' + q + '"]'); if (!e) throw new Error('not there: ' + q); await H.click(e); await H.tick(900); };
  V.has = (q) => V.find(q).length > 0;
  V.top = async () => { for (let i = 0; i < 6 && V.has('up'); i++) await V.act('up'); };
  V.room = async (id) => { await V.top(); await V.act('room:' + id); };
  // (a spot in the pen on the side away from its number: in a row that runs across the screen the number of the next one reaches over)
  V.at = (c) => { const rm = P.rooms.find((r) => r.id === P.ui().roomId), q = P.penByCode(rm, c), w = new P.T.Vector3(q.x + q.sx * (q.lx > q.x ? -0.2 : 0.2), P.Y.YF, q.z).applyMatrix4(rm.g.matrixWorld).project(P.camera), b = P.renderer.domElement.getBoundingClientRect(); return [b.left + (w.x + 1) / 2 * b.width, b.top + (1 - w.y) / 2 * b.height]; };
  V.pen = async (c) => { const p = V.at(c); await H.map(p[0], p[1]); await H.tick(900); };
  V.esc = async () => { await H.key('Escape'); await H.tick(900); };
  V.txt = () => { const p = P.ovBody.querySelector('[data-zone="panel"]'); return p ? p.textContent.replace(/\s+/g, ' ').trim() : ''; };
  V.shut = async () => { for (let i = 0; i < 9 && P.ovS().panel; i++) await V.esc(); };
  await V.act('vw:modeToggle'); await H.tick(1500); return V;
}
const V = await farm(), { P, H } = V, O = () => P.ovS(), plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const compare = async () => { await V.shut(); await V.room('fr2'); await V.pen('A9'); await V.act('Batch 32'); await V.act('dates'); await V.act('donetask'); await V.act('compare'); assert.equal(O().panel, 'compare'); };

test('Compare: Esc closes the card of the sow, then Compare, then one card at a time', async () => {
  await compare(); await V.pen('A7'); assert.equal(O().her, 'A7'); const l = []; for (let i = 0; i < 6; i++) { await V.esc(); l.push(O().panel + (O().her && O().panel === 'compare' ? '+' + O().her : '')); }
  assert.deepEqual(l, ['compare', 'done', 'dates', 'batch', 'pig', '']);
});
test('Compare: after the X on her card a click on the same sow opens it again', async () => {
  await compare(); await V.pen('A7'); await V.act('herclose'); assert.equal(O().her, ''); assert.equal(O().panel, 'compare'); await V.pen('A7'); assert.equal(O().her, 'A7'); await V.shut();
});
test('Compare: Select takes the sow of the card, and Compare stays beside it', async () => {
  await compare(); await V.pen('A7'); await V.act('select'); assert.deepEqual([O().selecting, O().picked.join(), O().panel], [true, 'A7', 'compare']); await V.act('selectcancel').catch(() => V.act('Cancel')); await V.shut();
});
test('Select on the card of a sow that lies over a batch brings the batch back', async () => {
  await V.shut(); await V.room('fr2'); await V.pen('A9'); await V.act('Batch 32'); await V.pen('A10'); assert.equal(O().panel, 'pig'); await V.act('select'); assert.equal(!!P.ui().bv, !!O().panel, 'a batch that is on has its card'); await V.act('Cancel'); await V.shut();
});

// what is picked, and the card that stands beside it (Undo of the message is drawn by the frame of the page, which is not here: what it does is called)
const undo = async () => { P.ovPickBack(); await H.tick(1200); };
test('Undo of pens no longer picked leaves the task or the batch open that was there', async () => {
  await V.shut(); await V.room('fr2'); await V.pen('A9'); await V.act('Batch 32'); await V.act('select'); await V.pen('B8'); await V.pen('B4'); assert.equal(O().picked.length, 2); await V.act('up'); assert.equal(P.ui().toast.text, '2 pens no longer picked');
  await undo(); assert.deepEqual([P.ui().roomId, O().picked.join(), O().panel, (P.ui().bv || {}).id], ['fr2', 'B8,B4', 'batch', '32']); await V.act('Cancel'); assert.equal(O().panel, 'batch'); await V.shut();
});
test('as many pens no longer picked as the bar said, and Undo brings them all back', async () => {
  await V.shut(); await V.room('g2'); await V.act('select'); P.vlToggle(P.vlPens(P.roomById('g2'), 1)); await H.tick(300); assert.equal(O().picked.length, 50); assert.match(plain(P.ovPickCount(O(), P.ui())[0]), /^45 sows/); await V.act('up'); assert.equal(P.ui().toast.text, '45 pens no longer picked');
  await undo(); assert.equal(O().picked.length, 50); await V.act('Cancel');
});
test('a room that Search goes to is opened with Select still on; a pen ends it', async () => {
  const go = async (q) => { await V.act('find'); P.fdType(q); P.fdGo(0); await H.tick(1500); };
  await V.shut(); await V.room('g2'); await V.act('select'); await go('gestation 1'); assert.deepEqual([P.ui().roomId, O().selecting], ['g1', true]); await go('gestation 1'); assert.deepEqual([P.ui().roomId, O().selecting], ['g1', true]);
  await go('g2 a5'); assert.deepEqual([P.ui().roomId, !!O().selecting, O().panel], ['g2', false, 'pig']); await V.shut();
});

// Search: what somebody types, and what every line of the answer has to be
test('Search: a number beside the word pen, crate or stall is the number of the pen', async () => {
  await V.shut(); await V.top(); await V.act('find'); const find = (q) => { P.fdType(q); return P.fdL.list.map((x) => ({ k: x.k, name: x.name, sub: x.sub })); }, all = (q, f) => { const l = find(q); assert.ok(l.length, q + ' finds something'); l.forEach((x) => assert.ok(f(x), q + ': ' + JSON.stringify(x))); };
  const pen = (n, re) => (x) => x.k === 'pen' && new RegExp('^Pen [A-Z]+' + n + '$').test(x.name) && (!re || re.test(x.sub));
  ['14', 'pen 14', 'pens 14', '14 pen', 'PEN 14', 'pen14', 'Pen: 14'].forEach((q) => all(q, pen(14))); all('pen 3', pen(3)); all('pen 1', pen(1));
  ['pen 14 gestation 2', 'g2 pen 14', 'gestation 2 pen 14', '14 gestation 2', 'gestation 2 14'].forEach((q) => all(q, pen(14, /^Gestation 2/)));
  all('crate 14', pen(14, /^Farrowing/)); all('stall 14', pen(14, /^Gestation/)); all('pen b14', (x) => x.name === 'Pen B14'); all('pen 14 lane b', (x) => x.name === 'Pen B14'); all('lane b 14', (x) => x.name === 'Pen B14');
  ['lane B', 'LANE b', 'b lane', 'row b'].forEach((q) => all(q, (x) => x.k === 'lane' && x.name === 'Lane B')); all('lane b gestation 2', (x) => x.k === 'lane' && x.name === 'Lane B' && /^Gestation 2/.test(x.sub));
  ['sow 205708', '205708 sow', 'SOW 205708'].forEach((q) => all(q, (x) => x.k === 'pig' && x.name === '205708')); all('room 3', (x) => x.k === 'room' && / 3$/.test(x.name)); all('boar', (x) => x.k === 'pig' && /^Boar/.test(x.sub)); all('camera 2', (x) => x.name === 'Camera 2');
  await V.shut();
});

test('the Pigs card of an empty room says that there is nobody', async () => {
  await V.shut(); await V.top(); await V.act('pigspanel'); await V.act('room:fr1'); assert.equal(O().panel, 'pigs'); assert.match(V.txt(), /^Pigs ?Farrowing Room 1 ?No pigs here$/); await V.act('up'); assert.match(V.txt(), /Show on the farm ?Sows ?76/); await V.shut();
});

test('a floor that serves part of a lane names its pens, one that serves the lane says lane', async () => {
  await V.shut(); await V.room('g2'); await V.act('devices'); await V.act('dv:g2-floor'); await V.act('fmode:1'); assert.match(V.txt(), /Run 12 pens/); assert.doesNotMatch(V.txt(), /lane/i); await V.act('pick:floor'); const bar = P.ovBarCtl(O()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); assert.match(bar, /Moving floor · C1–C12 · click pens/); await V.act('Cancel'); await V.shut();
  const r = P.roomById('g2'), c = (l, a, b) => Array.from({ length: b - a + 1 }, (_, i) => l + (a + i)); assert.equal(P.vdOf(r, c('C', 1, 50)), 'lane C'); assert.equal(P.vdOf(r, c('A', 1, 50).concat(c('B', 1, 50))), 'lanes A and B'); assert.equal(P.vdOf(r, []), ''); assert.equal(P.vdOf(r, ['A1', 'A3', 'A5', 'A7', 'B9', 'C11', 'C13', 'D20']), '8 pens');
});

// every pig of the farm that has a card of its own: what the Log says is what the card says
test('the Log against the card, over all pigs', async () => {
  await V.shut(); let seen = 0; const bad = [];
  for (const r of P.M().rooms) for (const code of Object.keys(P.IP.cell[r.id] || {})) {
    const c = P.IP.cell[r.id][code]; if (!c || !c.kind || P.gpGroupCell(r.id, code)) continue; seen++;
    const D = P.ovPigData(r.id, code), tip = D.tags.map((t, k) => plain(String(P.ovTips['tag-' + k]()))), card = plain(P.ovPanel2('pig', Object.assign({}, O(), { pig: { roomId: r.id, code } }), P.ui())); P.ovStory(D, r.id, code);
    const L = []; D.log.forEach((d) => d[1].forEach((x) => L.push({ day: d[0], time: x[0], what: x[1], sub: x[2] }))); const has = (w, s) => L.find((x) => (w.test ? w.test(x.what) : x.what === w) && (s == null || (s.test ? s.test(x.sub) : x.sub === s))), no = (t) => bad.push(r.name + ' ' + code + ': ' + t), day = (n) => { const d = new Date(Date.UTC(2026, 10, 3) - n * 864e5); return n ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] : 'Today'; };
    // the days run back from today, no line twice
    const key = L.map((x) => [x.day, x.time, x.what].join()); if (new Set(key).size !== key.length) no('a line twice'); L.forEach((x) => { if (!x.day || /undefined|NaN|null/.test([x.day, x.time, x.what, x.sub].join())) no('a line without a day or word: ' + JSON.stringify(x)); });
    // the sign: the same day, and a treatment only where the card counts one
    const ts = tip.find((t) => !/^Note/.test(t)) || '', dose = /Day (\d+) of 5/.exec(ts), st = L.find((x) => x.sub === 'Treatment started');
    if (!!dose !== !!st) no('treatment: card "' + ts + '", log ' + JSON.stringify(st)); if (dose && st && st.day !== day(+dose[1] - 1)) no('treatment day: card "' + ts + '", log ' + st.day);
    if (c.flag) { const f = has((c.flag.pig || c.flag.why).split(',')[0]), since = /Since (\w{3} \d+ \w{3}|Today)/.exec(ts); if (!f) no('the sign is not in the log'); else if (!since) no('since when: the log says ' + f.day + ', the card nothing'); else if ((since[1] === day(0) ? 'Today' : since[1]) !== f.day && !(f.day === 'Today' && since[1] === 'Tue 3 Nov')) no('since: card ' + since[1] + ', log ' + f.day); } else if (ts) no('a sign on a pig that is fine');
    if (/\bNote\b/.test(card) !== !!has('Note')) no('note');
    // her litter: born alive less those that died is what is with her
    const far = has('Farrowing finished'); if (!!D.litter !== !!far) no('farrowing'); if (far) { const n = +/^(\d+) born alive/.exec(far.sub)[1], b = +((/(\d+) born dead/.exec(far.sub) || [0, 0])[1]), d = has(/died/), dead = d ? +(/^\d+/.exec(d.what) || [1])[0] : 0, now = +(/Piglets (\d+)/.exec(card) || [])[1]; if (n - dead !== now) no(n + ' born, ' + dead + ' died, ' + now + ' on the card'); if (b !== D.litter.dead || n !== D.litters[D.litters.length - 1][1]) no('born against Performance'); if (far.day !== day(8)) no('day 9 of lactation, farrowed ' + far.day); }
    // her tasks: a state that was written down is in the log, one to do is not
    D.tasks.forEach((t) => { if (t[0] === 'Post-farrowing check') { const x = has(/^Post-farrowing check/); if (t[2] === 'To do' ? x : !x || x.what !== 'Post-farrowing check · ' + t[2]) no('check: card ' + t[2] + ', log ' + (x && x.what)); if (t[2] === 'Recheck' && t[4] && !new RegExp(x.sub, 'i').test(plain(card))) no('recheck: ' + x.sub); } if (t[0] === 'Breeding') { if ((t[2] === 'Bred') !== !!has('Breeding', 'Bred')) no('bred'); if (/^In heat/.test(t[2]) !== !!L.find((x) => x.day === 'Today' && x.what === 'Heat check' && x.sub === 'In heat')) no('in heat'); } if (/^Move into/.test(t[0]) && (t[2] === 'Moved in') !== !!has('Moved in · ' + r.name, 'Pen ' + code)) no('moved in'); });
    const g = /Gestation day (\d+) of 115/.exec(card); if (g && !(has('Breeding', 'Bred') || {}).day === day(+g[1])) no('bred ' + JSON.stringify(has('Breeding'))); if (g && (has('Breeding', 'Bred') || {}).day !== day(+g[1])) no('day ' + g[1] + ', bred ' + (has('Breeding') || {}).day);
    const mv = has(/^Moved in/); if (mv && (mv.what !== 'Moved in · ' + r.name || mv.sub !== 'Pen ' + code)) no('moved into ' + mv.what + ' ' + mv.sub); if (D.kind === 'boar' && L.some((x) => /Breeding|Pregnancy|Farrow|Weaned/.test(x.what))) no('a boar with a litter');
  }
  assert.equal(seen > 400, true, seen + ' pigs'); assert.deepEqual(bad, []);
});
test('the page made no error', () => assert.deepEqual(H.errs, []));

// Edit layout: every Esc is seen, and takes what lies on top
test('Edit layout: Esc shuts the menu of the view, and only the next one ends the path', async () => {
  const H = await open(), P = H.P, press = async (t) => { await H.click(H.controls().find((c) => c.t === t || c.v === t).e); await H.tick(900); }, esc = async () => { await H.key('Escape'); await H.tick(900); };
  await press('Add path'); await press('viewmenu'); assert.deepEqual([!!P.pathDraw, P.ovS().pop], [true, 'view']); await esc(); assert.deepEqual([!!P.pathDraw, P.ovS().pop], [true, '']); await esc(); assert.equal(!!P.pathDraw, false);
});
test('Edit layout: from a room that was just made one Esc closes its card and the next one leaves it', async () => {
  const H = await open(), P = H.P, esc = async () => { await H.key('Escape'); await H.tick(900); };
  await H.click(H.controls().find((c) => c.t === 'Add room').e); await H.tick(900); await H.map(700, 780); await H.tick(2500); assert.equal(H.doc.rooms.length, 12); await H.key('Enter'); await H.tick(900); await esc(); assert.deepEqual([P.ui().view, P.FL.pk], ['room', null]); await esc(); assert.equal(P.ui().view, 'farm');
});
