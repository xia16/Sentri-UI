// C18: Suggest paths again says how many paths are new, not how many there are
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC18', async (U) => {
  const H = require(process.env.FLOW + '/tools/farmat.cjs')(U), n = () => U.peek(() => window.__flow.pathDoc().length); await U.farm(); await U.edit(); await U.press('Plan', 1500);
  const sug = async (s) => { await U.press('Add path', 900); await U.press('Suggest paths', 1500); const t = await H.text(); U.say(s, t); await U.shot(s); return t; };
  let t = await sug('first'); const n1 = await n(); U.ok(new RegExp('^' + n1 + ' paths added').test(t), 'the first time all are new: ' + n1);
  U.ok(/^No new paths/.test(await sug('second')), 'the second time none');
  await U.press('Add room', 900); await H.click(await H.scr(70, -70), 1500); await U.key('Escape', 600); await H.home(); await U.wait(800); const n2 = await n();
  t = await sug('third'); const n3 = await n(), m = /^(\d+) paths? added/.exec(t); U.ok(m ? +m[1] <= Math.max(1, n3 - n1 + 1) : /^No new paths/.test(t), 'with one more room: ' + [n1, n2, n3] + ' paths, the message: ' + t.slice(0, 60)); U.ok(!/for \d+ rooms/.test(t), 'and no number of rooms that had their path already');
  U.ok(/^No new paths/.test(await sug('fourth')), 'and once more: none');
}, { vw: 1280, vh: 720 });
