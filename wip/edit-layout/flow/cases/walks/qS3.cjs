// S3: Another kind of pen has Custom pen at its foot, as Add pens has: the pen made there is in the list, and a click on it puts it in the place of the pens
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes_lib.cjs');
walk('qS3', async (U) => {
  const steps = () => U.peek(() => window.__flow.hist.past.length), pk = () => U.peek(() => { const F = window.__flow.FL; return { pick: F.pick || null, sel: F.sel, np: !!F.np, ed: !!F.ed }; }), runs = async () => (await U.peek(() => { const f = window.__flow, r = f.flRoom(); return r.lanes.map((l) => l.runs.map((q) => q.n + ' ' + (f.M().types.find((t) => t.id === q.type) || {}).name).join('+')); }));
  await U.farm(); await U.edit(); await U.tag('Nursery 2', 'room', 2600); await U.tag('A', 'lane', 1000); const r0 = await runs(), n0 = await steps(); U.say(r0);
  await U.tap('[data-fl^="swap:"]', 900); await U.shot('list'); const has = await U.peek(() => [...document.querySelectorAll('[data-flow] button')].some((b) => /^Custom pen/.test(b.textContent.trim()) && b.getBoundingClientRect().width > 0)); U.ok(has, 'Custom pen is at the foot of Another kind of pen'); if (!has) return;
  // looked at and left again: the list is back, nothing changed
  await U.press('Custom pen', 1400); await U.press('Cancel', 1200); const a = await pk(); U.ok(!a.np && !a.ed && a.sel, 'Cancel comes back ' + JSON.stringify(a)); U.ok(JSON.stringify(await runs()) === JSON.stringify(r0), 'nothing changed'); if (!a.pick) await U.tap('[data-fl^="swap:"]', 900);
  await U.press('Custom pen', 1400); await U.tap('[data-fl="np:pick:nurs"]', 1600).catch(() => U.tap('[data-fl^="np:pick:"]', 1600)); await U.shot('editor'); await U.tap('[data-fl-in="edname"]', 300); await U.type('Tall nursery'); await U.key('Enter', 400); U.ok(await U.peek(() => document.activeElement.tagName === 'BODY'), 'Enter leaves the name of a pen type'); await U.press('Save', 1500); const b = await pk(); await U.shot('saved'); U.say('after Save', b, await runs(), await U.panel());
  const nm = 'Tall nursery';
  if (b.np || b.ed) { await U.shot('still'); U.ok(false, 'still in the editor'); return; }
  if (JSON.stringify(await runs()) === JSON.stringify(r0)) { U.ok(!!b.pick && b.pick.swap != null, 'the list Another kind of pen is there again'); await U.peek((nm) => { [...document.querySelectorAll('[data-flow] [data-pre]')].find((b) => b.textContent.indexOf(nm) >= 0).setAttribute('data-q3', '1'); }, nm); await U.tap('[data-q3]', 1500); }
  const r1 = await runs(); await U.shot('changed'); U.ok(r1[0].indexOf(nm) >= 0 && r1[1] === r0[1], 'the pens of lane A are the new pen ' + JSON.stringify(r1)); await U.key('Meta+z', 900); U.ok((await runs())[0] === r0[0], 'Undo brings the old pens back');
});
