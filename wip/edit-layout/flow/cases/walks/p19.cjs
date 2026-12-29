// 19: the pen editor always has its direction line, whichever way one comes in
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('p19', async (U) => {
  const line = async () => { await U.wait(900); return U.peek(() => [...document.querySelectorAll('[data-hint],[data-guide]')].filter((h) => +getComputedStyle(h).opacity > 0.1 && getComputedStyle(h).visibility !== 'hidden').map((h) => h.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ')); };
  const inEd = () => U.peek(() => !!(window.__flow.FL && window.__flow.FL.ed)), out = async () => { for (let i = 0; i < 6 && await U.peek(() => { const F = window.__flow.FL; return !!(F && (F.ed || F.sel || F.pk || F.pick || F.add)); }); i++) await U.key('Escape', 700); };
  const START = 'Click the pen to start from', EDIT = /^Drag a (part to move it|dot to change the size of the pen)/; // (a single stall has no part that can be dragged)
  const start = async (how) => { const l = await line(); U.ok((await inEd()) && l === START, how + ', the list to start from: ' + (l || '(no line)')); }, edit = async (how) => { const l = await line(); U.ok((await inEd()) && EDIT.test(l), how + ', the pen: ' + (l || '(no line)')); };
  await U.farm(); await U.edit();
  // a lane that has pens
  await U.tag('Gestation 1', 'room', 2200); await U.tag('B', 'lane', 1000); await U.press('Add pens', 800); await U.press('Custom pen', 1600); await start('Add pens in a lane with pens'); await U.shot('start');
  await U.at(560, 480, 700); U.ok((await line()) === START, 'also after a click into the empty middle'); await U.press('Sick pen, large', 1800); await edit('a type of the farm'); await U.shot('picked');
  await U.press('Cancel', 1500); if (await inEd()) await U.press('Cancel', 1500); await U.shot('back');
  // a lane without pens, and Edit pen
  await out(); await U.tag('B', 'lane', 1000); await U.press('Edit pen', 2000); await edit('Edit pen'); await U.key('Escape', 1500); await out(); for (let i = 0; i < 3 && await U.peek(() => window.__flow.ui().view === 'room'); i++) await U.key('Escape', 1200);
  await U.tag('Sick', 'room', 2000); await U.press('Add lane', 1100); await U.tap('[data-fl^="spot:"], [data-fl^="endrow:"]', 1200); await U.press('Custom pen', 1600); await start('a new lane'); await U.press('Cancel', 1300);
});
