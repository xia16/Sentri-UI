// 14: a new door catches opposite the door of the room next door; a thin line shows while it is held
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f14b', async (U) => {
  const sites = (id) => U.peek((id) => { const f = window.__flow; return f.E.doorSites(f.M(), [id]).map((s) => [Math.round(s.x), Math.round(s.z)]); }, id);
  const line = () => U.peek(() => { const e = document.querySelector('[data-doorline]'); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; }), id = () => U.peek(() => window.__flow.flRoom().id);
  const put = async (u, v, off) => { await U.press('Add door', 700); const p = await U.pt(u, v); await U.page.mouse.move(p.x, p.y - 60, { steps: 4 }); await U.page.mouse.move(p.x, p.y + (off || 0), { steps: 6 }); await U.wait(250); const l = await line(); await U.at(p.x, p.y + (off || 0), 900); return l; };
  const up = async () => { for (let i = 0; i < 6 && !(await U.tags('room')).length; i++) await U.key('Escape', 1300); };
  await U.farm(); await U.edit();
  // the room next door: a door in the right wall of Gestation 1, then one opposite it in the left wall of Gestation 2
  await U.tag('Gestation 1', 'room', 1600); await U.press('Plan', 900); let g = (await U.state()).room; const g1 = g.id; await put(g.w, 1410); const s1 = (await sites(g1))[1]; U.say('Gestation 1, door 2 at', s1);
  await up(); await U.tag('Gestation 2', 'room', 1600); await U.press('Plan', 900); g = (await U.state()).room; const v = -s1[1] - 20 + (await U.peek(() => { const f = window.__flow, q = f.fp(f.flRoom()); return Math.round(q.z1 * 100); })); await U.press('Add door', 700); const p = await U.pt(0, v + 12); await U.page.mouse.move(p.x + 40, p.y - 50, { steps: 4 }); await U.page.mouse.move(p.x, p.y, { steps: 8 }); await U.wait(300); const l = await line(); await U.shot('next'); await U.at(p.x, p.y, 900); const s2 = (await sites(g.id))[1]; U.say('Gestation 2, door 2 at', s2);
  U.ok(!!l, 'a line to the door of the next room while it is held'); U.ok(s2 && Math.abs(s2[1] - s1[1]) <= 1, 'the new door stands opposite the one in Gestation 1'); await U.shot('done');
});
