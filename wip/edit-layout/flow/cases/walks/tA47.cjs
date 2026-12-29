// round 38, A47 B6 B11 B13: Delete and Backspace take the picked part out of the pen, Undo brings it back; in a field they stay with the text
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('tA47', async (U) => { const n = async () => { const e = await H.ed(U); return e ? e.parts.length : -1; };
  await H.open(U, 'Sick room', 'A'); const n0 = await n();
  for (const k of ['Delete', 'Backspace']) { await U.tap('[data-fl="ed:part:1"]', 900); await U.key(k, 900); U.ok((await n()) === n0 - 1, k + ' takes the picked part out'); await U.shot(k); await U.key('Meta+z', 900); U.ok((await n()) === n0, 'Undo brings it back'); }
  if ((await U.peek(() => window.__flow.FL.ed.sel)) != null) await U.key('Escape', 500); await U.key('Delete', 600); U.ok((await n()) === n0, 'nothing picked: the key does nothing');
  await U.tap('[data-fl="ed:part:1"]', 900); await U.tap('[data-fl="ed:exact"]', 700); const f = await U.peek(() => { const i = [...document.querySelectorAll('[data-fl-in^="ed"]')].find((x) => x.getBoundingClientRect().width > 1 && !/^(edw|edl|edper|edname)$/.test(x.getAttribute('data-fl-in'))); return i ? i.getAttribute('data-fl-in') : null; });
  if (f) { await U.tap('[data-fl-in="' + f + '"]', 400); await U.key('Backspace', 500); await U.key('Delete', 500); U.ok((await n()) === n0, 'with the cursor in ' + f + ' the part stays'); await U.shot('field'); }
});
