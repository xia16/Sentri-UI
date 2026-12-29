// Suggest paths pressed again when nothing changes says so, and offers no Undo that would take back something else
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tA17', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), toast = () => U.peek(() => { const t = window.__flow.ui().toast; return t ? t.text : ''; }), undo = () => U.peek(() => { const t = window.__flow.ui().toast; return [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Undo' && b.getBoundingClientRect().width > 1) && !!t; }), steps = () => U.peek(() => window.__flow.hist.past.length), names = () => U.peek(() => window.__flow.M().rooms.map((r) => r.name).join()), paths = () => U.peek(() => JSON.stringify(window.__flow.pathDoc()));
  const sug = async () => { await U.press('Add path', 900); await U.press('Suggest paths', 1300); };
  await U.farm(); await U.edit(); await sug(); U.say(await toast()); U.ok(/paths added/.test(await toast()) && (await undo()), 'the first time: ' + (await toast())); await H.home();
  await U.tag('Nursery 2', 'room', 2400); await U.press('Room details', 800); await U.tap('[data-fl-in="rmname"]', 200); await U.key('ControlOrMeta+a', 80); await U.type('Weaners'); await U.key('Enter', 900); await H.home(); U.ok(/Weaners/.test(await names()), 'a room gets another name');
  const p = await paths(), n = await steps(); await sug(); await U.shot('second'); U.ok((await paths()) === p && (await steps()) === n, 'the second time nothing changes'); U.ok(/^No new paths/.test(await toast()), 'and that is what it says: ' + (await toast())); U.ok(!(await undo()), 'with no Undo');
  await U.key('ControlOrMeta+z', 900); U.ok(/Nursery 2/.test(await names()) && (await paths()) === p, 'Undo takes back the name, as it is the last step');
  await U.key('ControlOrMeta+z', 900); U.ok((await paths()) === '[]' || !JSON.parse(await paths()).length, 'and then the paths'); await sug(); U.ok(/paths added/.test(await toast()) && (await undo()), 'suggested anew: ' + (await toast()));
});
