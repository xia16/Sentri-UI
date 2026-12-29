// uD1.cjs (D1, D32): a pen type is not saved under the name of a pen of the list, however it is written; under a name of its own it is in the list, also when its id would be one of the list's
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD1', async (U) => {
  const err = () => U.peek(() => (window.__flow.FL.ed || {}).err || ''), name = async (t) => { await U.tap('[data-fl-in="edname"]', 300); await U.key('Meta+a', 80); await U.type(t, 200); await U.press('Save', 2200); };
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room'); await U.tag('A', 'lane', 1200); await U.press('Add pens', 1200);
  await U.tap('[data-fl="np:open"]', 1500); await U.tap('[data-fl="np:pick:nurs"]', 1500);
  for (const t of ['Flat-deck nursery', ' FLAT-DECK   nursery ']) { await name(t); U.ok((await U.peek(() => !!window.__flow.FL.ed)) && /There is a pen type with that name/.test(await err()), 'refused: "' + t + '", ' + (await err())); }
  await U.shot('refused'); await name('Crate'); await U.shot('list'); // (its id would be the one of the farrowing crate of the list)
  U.ok(!(await U.peek(() => !!window.__flow.FL.ed)) && (await U.peek(() => [...document.querySelectorAll('[data-panel] [data-fl^="pickt:"]')].some((e) => /Crate/.test(e.textContent) && !/arrow/.test(e.textContent)))), 'saved as Crate: it is in the list');
  const last = () => U.peek(() => { const f = window.__flow, L = f.flRoom().lanes[0], u = L.runs[L.runs.length - 1], t = f.M().types.find((x) => x.id === u.type); return [L.runs.length, t.name, t.w, t.l].join(' '); }), w0 = await last();
  await U.tap('[data-fl="pickt:flatdeck"]', 2500); await U.shot('placed'); U.ok((await last()) !== w0 && /Flat-deck nursery 240 240/.test(await last()), 'the pen of the list is put in: ' + w0 + ' > ' + (await last()));
});
