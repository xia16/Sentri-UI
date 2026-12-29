// F13, F31: Farm view, a click on a pen's number opens that pen, also where the sow of the next pen lies under it, or the walkway does
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const room = async (U, id) => { const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name for ' + id); await U.at(t.x, t.y, 2400); };
const open = (U) => U.peek(() => (window.__l3.ui().psel || []).join());
walk('zF13', async (U) => {
  await U.farm();
  const back = async () => { await U.press('Up one level', 1800); };
  const no = async (t, how) => { const T = (await U.tags('pen')).find((q) => q.text === t); if (!T) { U.ok(false, 'the number ' + t + ' is on the map'); return; }
    await U.page.mouse.move(T.x + 60, T.y + 60); await U.wait(200); await U.page.mouse.move(T.x, T.y); await U.wait(500); await U.page.mouse.move(T.x + 1, T.y); await U.wait(300);
    const tip = await U.peek(() => { const e = window.__l3.tipEl; return e && e.style.display !== 'none' ? e.innerText.split(/\s/)[0] : ''; });
    if (how === 'shot') await U.shot('hover_' + t);
    U.clicks++; await U.page.mouse.down(); await U.wait(150); await U.page.mouse.up(); await U.wait(1300);
    U.ok(tip === t, 'over the number ' + t + ' the box says ' + tip); U.ok((await open(U)) === t, 'a click on ' + t + ' opens ' + (await open(U) || 'nothing')); if (how === 'shot') await U.shot('open_' + t); await U.key('Escape', 1300); };
  await U.tag('Gestation', 'sec'); await room(U, 'g1');
  await no('A17', 'shot'); for (const t of ['A40', 'A45', 'B45', 'A5', 'B10']) await no(t);
  await back(); await room(U, 'g2');
  for (const t of ['A25', 'C30', 'D50']) await no(t);
  await back(); await U.key('Escape', 1500); await room(U, 'sick'); await no('C1', 'shot');
  await U.press('Plan', 1800); await no('C1');
});
