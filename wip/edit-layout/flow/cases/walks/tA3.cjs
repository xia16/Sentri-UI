// A3 and A7: a new room always gets a free name of its own, and no room that is there opens in its place. PART=1..4: the four ways in
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const PART = +(process.env.PART || 1);
walk('tA3_' + PART, async (U) => { const H = require(process.env.FLOW + '/cases/zone_hand.cjs')(U); await U.farm(); await U.edit(); const n0 = (await H.st()).rooms.length;
  const made = async (w) => { const s = await H.st(); await U.shot('made'); const nm = s.at[3], low = s.rooms.map((r) => r.n.toLowerCase()); U.say(w, s.at, s.toast); U.ok(s.rooms.length === n0 + 1, w + ': there is one room more'); U.ok(s.at[0] === 'room' && s.rooms[s.rooms.length - 1].n === nm, w + ': the new one is open (' + nm + ')'); U.ok(new Set(low).size === low.length, w + ': no name twice'); U.ok(/New room/.test(await U.panel()), w + ': its card is there'); return s; };
  if (PART === 1) { // the Nursery section is emptied, and gets a first room
    await U.tag('Nursery', 'sec', 1800); await U.press('Section details: name, code, rooms, delete', 900); await U.press('Add or take out rooms', 1200); await U.tag('Nursery 1', 'room', 1500); await U.tag('Nursery 2', 'room', 1500); await U.press('Back', 1500); await U.press('Close', 1500);
    await U.press('Add the first room', 2400); const s = await made('first room of Nursery'); U.ok(s.rooms[s.rooms.length - 1].sec === 'Nursery', 'it is in Nursery');
    await U.key('Escape', 800); await U.press('Undo', 1500); U.ok((await H.st()).rooms.length === n0, 'one Undo takes it back'); await U.press('Redo', 1500); U.ok((await H.st()).rooms.length === n0 + 1, 'Redo brings it');
  }
  if (PART === 2) { // a second section called Nursery, in another zone
    await U.press('Add zone', 1200); await U.drag({ x: 330, y: 640 }, { x: 560, y: 790 }, { ms: 2500 }); await U.key('Enter', 800); await U.key('Escape', 1000); await U.press('Add section', 1500); await U.drag({ x: 480, y: 400 }, { x: 640, y: 520 }, { ms: 2500 }); await U.page.keyboard.press('Meta+a'); await U.type('Nursery'); await U.key('Enter', 900);
    U.say((await H.st()).secs.map((x) => x.n + '/' + x.zone)); await U.press('Close', 1200).catch(() => 0); await U.press('Add the first room', 2400); await made('second Nursery');
    await U.key('Escape', 800);
  }
  if (PART === 3) { // the only room of a zone is taken out, then the first room
    await U.tag('Isolation Zone', 'zone'); await U.press('Zone details: name, rooms, delete'); await U.press('Add or take out rooms'); await U.tag('Quarantine 1', 'room', 1800); await U.key('Escape', 900); await U.key('Escape', 1000); await U.press('Add the first room', 2400); const s = await made('emptied zone'); U.ok(s.rooms[s.rooms.length - 1].zone === 'Isolation Zone', 'it is in Isolation Zone');
  }
  if (PART === 4) { // Add room in a section that holds a room of another one: the name at the pointer is the name it gets
    await U.tag('Nursery', 'sec', 1800); await U.press('Section details: name, code, rooms, delete', 900); await U.press('Add or take out rooms', 1200); await U.tag('Nursery 1', 'room', 1500); await U.tag('Nursery 2', 'room', 1500); await U.tag('Gestation 1', 'room', 1500); await U.key('Escape', 900); await U.key('Escape', 900);
    await U.press('Add room', 900); await U.hover({ x: 700, y: 250 }, 800); const g = (await U.tags('ghost'))[0]; await U.shot('ghost'); await H.click({ x: 700, y: 250 }, 2400); const s = await made('Add room'); U.ok(g && g.text.indexOf(s.at[3]) === 0, 'the name at the pointer was the one it got: ' + (g && g.text));
  }
});
