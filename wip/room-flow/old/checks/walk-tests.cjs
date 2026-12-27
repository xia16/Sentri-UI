// Run with node walk-tests.cjs. Uses the same fixtures, transitions and renderers as see.html.
// Camera coordinates and hit targets need separate browser checks.
'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const source = readFileSync(join(__dirname, 'room.js'), 'utf8');
const api = new Function('DCLogic', source + '\nreturn {ROOMS, initState, reduce, Parts, PanelHTML, ToastHTML, SheetHTML, walkJobs, walkLeft, activeTag, isOpen, todo, walkGroups, penFace, prodState, now, feedEx, floorFor};')(class {});
const { ROOMS, initState, reduce, Parts, PanelHTML, ToastHTML, SheetHTML, walkJobs, walkLeft, activeTag, isOpen, todo, walkGroups, penFace, prodState, now, feedEx, floorFor } = api;
const plain = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
function visit(room) {
  const R = ROOMS[room], st = initState({room});
  st.w = 390;
  const panel = () => PanelHTML(R, st) + (st.sheet ? SheetHTML(R,st) : '') + ToastHTML(st);
  return {
    R, st,
    tap: (type, value) => reduce(st, type, value),
    panel, text: () => plain(panel()),
    counts: () => walkLeft(R, st),
    position: () => [st.open, st.pos, st.flip, st.z, st.near, floorFor(R, st).drawing],
    matches: () => Object.keys(R.plan.at).filter(p => todo(R, st, p)).sort(),
    tags: pig => walkJobs(R, st, pig).filter(activeTag).map(j => j.title).sort(),
    job: (pig, id) => walkJobs(R, st, pig).find(j => j.id === id),
  };
}

test('A31 stays selected when changing overlays, and arrows require a selection', () => {
  const {tap, position, panel, st} = visit('g1');
  assert.doesNotMatch(panel(), /data-act="(next|back)"/);
  const overview = position();
  tap('kind','dose');
  assert.deepEqual(position(), overview);
  tap('kind','');
  tap('enter','ret');
  assert.deepEqual(position(), overview);
  tap('turn');
  tap('stall','A31');
  assert.match(panel(), /data-act="next"/);
  const here = position();
  for (const [type, value] of [['layers'], ['kind','watch'], ['kind','feed'], ['why','b41'], ['locateFeed','C18'], ['kind',''], ['enter','preg'], ['exit']]) {
    tap(type,value);
    assert.deepEqual(position(), here, type + ' ' + (value || ''));
  }
  tap('stall','B12');
  assert.equal(st.open, 'B12');
  tap('close');
  assert.doesNotMatch(panel(), /data-act="(next|back)"/);
});

test('Sick room groups doses by medicine, with matching locations and no jump to a pig', () => {
  const {tap, R, st, matches, position, text} = visit('sk');
  const start = position();
  tap('kind','dose');
  const groups = walkGroups(R,st);
  assert.equal(groups.length, 2);
  const group = groups.find(g => g.title === 'Amoxicillin');
  assert.equal(new Set(group.live.map(row=>row.s)).size, 3);
  assert.match(text(), /3 pigs/);
  tap('filter',group.id);
  assert.deepEqual(position(), start);
  assert.deepEqual(matches(), ['A01','B01','C01']);
  tap('stall','A01');
  assert.equal(st.open,'A01');
  const pig = group.live.find(row => row.s.startsWith('A01#')).s;
  tap('stall',pig);
  assert.equal(st.open,pig);
  assert.match(text(),/Amoxicillin/);
  tap('close');
  assert.equal(st.filter,group.id);
  tap('filter',group.id);
  assert.deepEqual(matches(), ['A01','A02','B01','C01']);
});

for (const [room,kind,pen,id,answer] of [
  ['s1','fault','B09','f1','Not yet'], ['s2','dose','A07','d1','Not given']
]) {
  test(kind + ' remains outstanding after deferral, clears on confirmation and reopens on Undo', () => {
    const {tap, counts, job, matches, text} = visit(room);
    const initial = counts().kinds[kind];
    tap('kind',kind);
    tap('stall',pen);
    assert.ok(text().includes(answer));
    tap('how', id + '|' + answer);
    assert.ok(isOpen(job(pen,id)));
    assert.equal(counts().kinds[kind],initial);
    tap('close');
    assert.ok(matches().includes(pen));
    assert.doesNotMatch(text(), /All done/);
    tap('stall',pen);
    tap('tick',id);
    assert.equal(counts().kinds[kind] || 0, initial - 1);
    assert.ok(!matches().includes(pen));
    tap('next');
    tap('back');
    assert.match(text(),/Undo/);
    tap('untick',id);
    assert.equal(counts().kinds[kind],initial);
    assert.ok(isOpen(job(pen,id)));
  });

  test(kind + ' immediate feedback stays visible on the same pig', () => {
    const {tap, panel, text} = visit(room);
    tap('kind',kind);
    tap('stall',pen);
    tap('how',id+'|'+answer);
    assert.match(text(),/Undo/);
    assert.match(panel(),/data-act="tick"/);
    tap('tick',id);
    assert.match(text(),/Undo/);
  });
}

test('Watch persists without a rating or new record and stays out of unfinished lane work', () => {
  const {R,st,tap,counts,panel,tags} = visit('s1');
  const before = JSON.stringify(st.rec);
  tap('kind','watch');
  tap('stall','A05');
  assert.doesNotMatch(panel(), /Better|Same|Worse|How does she/);
  tap('next');
  tap('close');
  assert.equal(JSON.stringify(st.rec),before);
  assert.deepEqual(tags('A05'),['Lame · day 3']);
  assert.equal(counts().kinds.watch,2);
  tap('kind','');
  tap('stall','A15');
  tap('next');
  assert.ok(st.end);
  assert.doesNotMatch(plain(panel()),/Still open.*Lame/i);
});

test('Adding, removing and restoring a Watch tag affects only the chosen condition', () => {
  const {tap,tags,counts,text} = visit('s1');
  tap('stall','B02');
  tap('record');
  tap('act','condition|Thin');
  assert.deepEqual(tags('B02'),['Off feed · day 1','Thin · day 1']);
  tap('issue','w4');
  tap('untag','w4');
  assert.deepEqual(tags('B02'),['Thin · day 1']);
  assert.equal(counts().kinds.watch,2);
  assert.match(text(),/Undo/);
  tap('untick','w4');
  assert.equal(tags('B02').length,2);
  assert.equal(counts().kinds.note,1);
});

test('Completed Note stays on the selected issue even when a Watch tag remains', () => {
  const {tap,st,text,tags,counts,panel} = visit('s1');
  tap('kind','note');
  tap('stall','B02');
  tap('tick','n1');
  assert.match(text(),/Undo/);
  tap('next');
  tap('back');
  assert.equal(st.kind,'note');
  assert.match(text(),/Undo/);
  assert.doesNotMatch(panel(),/data-act="untag"/);
  assert.equal(tags('B02').length,1);
  tap('untick','n1');
  assert.equal(counts().kinds.note,1);
});

test('Reading Asks is passive and completing an individual request is reversible', () => {
  const {tap,R,counts,text} = visit('s1');
  const before = counts().asks;
  tap('kind','asks');
  assert.ok(text().includes(R.asks[0].text));
  assert.equal(counts().asks,before);
  tap('ask',R.asks[0].id);
  assert.equal(counts().asks,before-1);
  tap('ask',R.asks[0].id);
  assert.equal(counts().asks,before);
});

test('Sampling preserves batch context, rejects ineligible and duplicate pigs, and counts distinct readings', () => {
  const {tap,R,st,text,matches,counts} = visit('g1');
  tap('kind','asks');
  tap('req');
  const {batch,n} = R.reqs[0];
  assert.ok(text().includes('Batch '+batch));
  const eligible = matches();
  assert.ok(eligible.length>=n && eligible.every(s=>R.pigs[s].batch===batch));
  tap('stall','A01');
  assert.ok(!st.sheet && st.toast);
  for(const [i,s] of eligible.slice(0,n).entries()){
    tap('stall',s);
    assert.ok(st.sheet);
    tap('key','1');tap('key','7');tap('save');
    assert.equal(st.req.bf,i+1);
    if(i===0){
      assert.ok(!matches().includes(s));
      tap('stall',s);
      assert.ok(!st.sheet && st.toast);
      assert.equal(st.req.bf,1);
    }
  }
  assert.ok(!st.pick);
  assert.equal(counts().asks,0);
});

test('A group opens its interior first. Quarantine history stays under Heat check for the individual gilt', () => {
  for(const [room,pen] of [['g3','A01'],['q1','A03'],['sk','A02']]){
    const {R,st,tap} = visit(room);
    tap('stall',pen);
    assert.equal(st.open,pen);
    const inside = Parts(R,st)['.rm-inside'];
    for(const key of R.in[pen])assert.ok(inside.includes(key));
    if(room==='q1'){
      assert.doesNotMatch(plain(inside), /heat seen|no heat yet|prior heat/i);
      assert.equal((plain(inside).match(/205/g)||[]).length,R.in[pen].length);
      tap('enter','heat');
      assert.match(plain(Parts(R,st)['.rm-inside']),/prior heat/i);
    }
    tap('stall',R.in[pen][0]);
    assert.equal(st.open,R.in[pen][0]);
    tap('parentPen');
    assert.equal(st.open,pen);
  }
});

test('While recording a production check, the pig’s actual daily issue stays visible', () => {
  for (const [room,pen,task,label] of [
    ['s1','B09','heat',/Drinker not working/i],
    ['g1','A12','ret',/Lame.*day 2/i],
  ]){
    const {tap,text,st}=visit(room);
    tap('enter',task);
    tap('stall',pen);
    assert.match(text(),label);
    assert.match(text(),/In heat/i);
    assert.match(text(),/Signs/i);
    assert.equal(st.open,pen);
  }
});

test('A12 retains the independent Watch marker after a recorded return to heat', () => {
  const {R,st,tap,matches} = visit('g1');
  tap('enter','ret');
  tap('stall','A12');
  assert.match(penFace(R,st,'A12').words,/check/i);
  tap('ret','returned');
  assert.ok(!matches().includes('A12'));
  tap('close');
  tap('exit');
  const face = penFace(R,st,'A12');
  assert.equal(face.mark,'');
  assert.deepEqual(face.jobs.map(j=>j.k),['watch']);
  assert.match(face.words,/Returned to heat/i);
  const tile=Parts(R,st)['.rm-pl'].split('<button ').find(s=>s.includes('data-a="A12"'));
  assert.ok(tile.includes('data-kind="watch"'));
  assert.doesNotMatch(tile,/data-response=|Returned to heat/);
  tap('enter','ret');
  tap('stall','A12');
  assert.match(plain(PanelHTML(R,st)), /Returned to heat/);
});

test('A06 forecast does not postpone a current check, but a genuinely future pregnancy check stays scheduled', () => {
  const heat = visit('s1');
  heat.tap('enter','heat');
  heat.tap('stall','A06');
  assert.ok(now(prodState(heat.R,heat.st,'A06')));
  assert.ok(heat.matches().includes('A06'));
  assert.match(heat.text(),/2 days/);
  assert.match(heat.panel(),/data-act="heat"/);
  const preg=visit('s2');
  preg.tap('enter','preg');
  assert.ok(preg.matches().includes('B06'));
  assert.ok(!preg.matches().includes('B12'));
  preg.tap('stall','B12');
  assert.match(preg.text(),/2 days|2 d/);
});

test('Feed shows only summaries until one batch expands, and targets a single exception without moving', () => {
  const {R,st,tap,panel,text,counts,matches,position}=visit('g1');
  const [a,b]=R.feed;
  tap('kind','feed');
  assert.doesNotMatch(panel(),/data-act="fed"|data-act="locateFeed"/);
  const before=position();
  tap('why',a.id);
  const ex=feedEx(R,st,a);
  assert.equal((panel().match(/data-act="fed"/g)||[]).length,1);
  assert.ok(text().includes(ex[0].f.line));
  tap('locateFeed',ex[0].s);
  assert.deepEqual(matches(),[ex[0].s]);
  assert.deepEqual(position(),before);
  tap('why',b.id);
  assert.ok(matches().every(s=>b.at.includes(s)));
  assert.equal(counts().kinds.feed,2);
  tap('fed',b.id);
  assert.equal(counts().kinds.feed,1);
  assert.ok(!st.fed[a.id]);
  assert.match(text(),/Undo/);
  tap('fed',b.id);
  assert.equal(counts().kinds.feed,2);
});

test('Removing the final tag in one Watch group reveals the remaining groups without moving', () => {
  const {R,st,tap,matches,position,text} = visit('g1');
  tap('kind','watch');
  tap('filter',walkGroups(R,st).find(g=>g.title==='Lame').id);
  assert.deepEqual(matches(),['A12']);
  tap('stall','A12');
  const here=position();
  tap('untag','w1');
  assert.match(text(),/Removed.*Undo/);
  assert.deepEqual(position(),here);
  tap('close');
  assert.equal(st.filter,'');
  assert.deepEqual(matches(),['B20','B31','C09','D41']);
  assert.doesNotMatch(text(),/Lame/);
});

test('Reading a ration and stepping past the next pen leave the batch open', () => {
  const {tap,matches,st}=visit('g1');
  tap('kind','feed');tap('why','b41');
  const original=matches();
  tap('stall','C05');tap('next');tap('close');
  assert.deepEqual(matches(),original);
  assert.deepEqual(st.fed,{});
  tap('fed','b41');
  assert.deepEqual(matches(),[]);
  tap('fed','b41');
  assert.deepEqual(matches(),original);
});

test('The room-walk pig summary keeps the production status without a result badge', () => {
  const {tap,text,panel}=visit('g1');
  tap('enter','ret');tap('stall','A12');tap('ret','returned');tap('walk');
  assert.match(text(),/Returned to heat/);
  assert.match(text(),/Lame/);
  assert.doesNotMatch(panel(),/data-past|class="outcome"/);
});

test('Record can add several tags without replacing the active heat check', () => {
  const {tap, st, text, panel, position} = visit('s1');
  tap('enter','heat');
  tap('stall','A05');
  const here = position();
  for (const tag of ['Thin', 'Off feed']) {
    tap('record');
    tap('act','condition|' + tag);
    assert.deepEqual(position(),here);
    assert.equal(st.task,'heat');
    assert.equal(st.sheet,null);
    assert.ok(text().includes(tag));
    assert.match(panel(), /data-act="heat"/);
    assert.match(text(),/In heat.*Signs/);
  }
});
