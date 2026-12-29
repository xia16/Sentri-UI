// 02: a water line for several lanes, on the map: a + on every lane it does not serve while its card is open, a tick to take one off, a drag over lanes takes them all
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('f02', async (U) => {
  await U.farm(); await U.edit(); await U.tag('Gestation 2', 'room', 1500);
  const pen = (c) => U.peek((c) => { const f = window.__flow, r = f.flRoom(), rm = f.flRm(), p = f.Dv().room[r.id].pens.find((x) => x.code === c), q = f.flScr(rm, p.u, p.v), b = f.flEl.getBoundingClientRect(); return { x: q.x + b.left, y: q.y + b.top }; }, c);
  const last = () => U.peek(() => { const f = window.__flow, d = f.Dv().room[f.flRoom().id].devices.slice(-1)[0]; return d.kind + ' ' + f.penRanges(d.pens); }), chips = () => U.peek(() => [...document.querySelectorAll('[data-panel] [data-fl^="dvlane:"], [data-scroll] [data-fl^="dvlane:"]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent).join(''));
  const marks = () => U.peek(() => [...document.querySelectorAll('[data-flow] [data-lanemark]')].map((b) => b.getAttribute('aria-label')).join(' | ')), lanes = async () => (await last()).replace(/^\S+ /, '').split(', ').map((x) => x[0]).join('');
  const mark = async (t) => { const l = U.A.locator('[data-lanemark][aria-label="' + t + '"]'); if (!(await l.count())) return U.ok(false, 'no mark ' + t); const b = await l.boundingBox(); await U.at(b.x + b.width / 2, b.y + b.height / 2, 700); return true; };
  await U.press('Add device'); await U.tap('[data-fl="devk:water"]', 600); await U.tap('[data-fl="devlane:1"]', 900); U.say(await marks()); await U.shot('one');
  U.ok((await marks()) === 'Add lane A | Add lane C | Add lane D', 'on lane B: the other three keep their +: ' + (await marks()));
  await mark('Add lane C'); U.ok((await lanes()) === 'BC' && (await chips()) === 'BC', 'a click on the + of C: map ' + (await lanes()) + ', letters ' + (await chips())); await U.shot('two');
  await mark('Add lane D'); await mark('Add lane A'); U.ok((await lanes()) === 'ABCD', 'all four, one click each: ' + (await last())); await U.shot('four');
  await mark('Take lane C off'); U.ok((await lanes()) === 'ABD' && (await chips()) === 'ABD', 'a click on the tick of C takes it off');
  await U.tap('[data-scroll] [data-fl="dvlane:0"]', 600); U.ok((await lanes()) === 'BD' && /Add lane A/.test(await marks()), 'a letter in the card, and the map follows: ' + (await marks()));
  await U.key('ControlOrMeta+z', 600); U.ok((await lanes()) === 'ABD', 'Undo is one lane at a time: ' + (await lanes()));
  await mark('Take lane A off'); await mark('Take lane B off'); U.ok((await lanes()) === 'D' && !/off/.test(await marks()), 'the last lane has no tick, it serves one at least: ' + (await marks()));
  // Esc closes the card: no marks stay behind
  await U.key('Escape', 500); U.ok((await marks()) === '', 'the card closed: no + is left on the map');
  // a drag over lanes while it is added
  await U.press('Add device'); await U.tap('[data-fl="devk:water"]', 600); await U.drag(await pen('A9'), await pen('C9'), { mid: 'drag' }); U.ok((await lanes()) === 'ABC', 'dragged from A over B to C: ' + (await last()));
  await U.press('Add device'); await U.tap('[data-fl="devk:water"]', 600); await U.drag(await pen('D3'), await pen('D9')); U.ok((await last()) === 'water D3–D9', 'dragged along one lane: only those pens: ' + (await last())); await U.shot('some');
  // and from a + of the open card
  { const l = U.A.locator('[data-lanemark="0"]'), b = (await l.count()) ? await l.boundingBox() : null; if (b) { await U.drag({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, await pen('B9')); } U.ok((await last()) === 'water A1–A' + (await U.peek(() => window.__flow.Dv().room[window.__flow.flRoom().id].pens.filter((p) => p.lane === 0).length)) + ', B1–B' + (await U.peek(() => window.__flow.Dv().room[window.__flow.flRoom().id].pens.filter((p) => p.lane === 1).length)) + ', D3–D9', 'dragged from the + of A to B: both lanes come to it: ' + (await last())); }
  await U.press('Plan', 1200); await U.shot('plan'); U.ok(/Add lane C/.test(await marks()), 'Plan: the + are there too'); await mark('Add lane C'); U.ok((await lanes()) === 'ABCD', 'and work: ' + (await last()));
  await U.tap('[data-scroll] [data-fl="dvlane:3"]', 600); U.ok((await lanes()) === 'ABC', 'a lane served in part comes off with one click on its letter, as with the tick: ' + (await last()));
  await U.tap('[data-scroll] [data-fl="dvlane:3"]', 600); U.ok((await lanes()) === 'ABCD' && !/D3/.test(await last()), 'and comes on whole: ' + (await last()));
});
