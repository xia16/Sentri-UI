// Add path with no point placed: the Undo arrow does what the keys do there, it lets go of the tool. Nothing of the farm is undone
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB57', async (U) => {
  const H = require('../../tools/farmat.cjs')(U), st = () => U.peek(() => { const f = window.__flow, b = [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 1 && /^(undo|cancel add path)/i.test(e.getAttribute('aria-label') || e.title || '')).pop(); return { draw: !!f.pathDraw, pts: f.pathDraw ? f.pathDraw.pts.length : -1, n: f.hist.past.length, doc: f.hjson().length, label: b ? b.getAttribute('aria-label') || b.title : '', off: !b || b.disabled || b.getAttribute('aria-disabled') === 'true', at: b ? (() => { const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })() : null }; });
  const arrow = async (ms) => { const q = (await st()).at; await U.at(q.x, q.y, ms || 800); };
  await U.farm(); await U.edit(); await H.draw([[20, 12], [60, 12]]); await U.key('Escape', 500); const a = await st(); U.ok(a.n === 1, 'one step on the farm');
  for (const how of ['the arrow', 'the keys']) {
    const go = () => (how === 'the arrow' ? arrow() : U.key('ControlOrMeta+z', 800)); await U.press('Add path', 900); let q = await st(); U.ok(q.draw && !q.pts && !q.off && /Cancel Add path/.test(q.label), how + ', no point yet: the arrow is active: ' + JSON.stringify(q)); await U.hover((await st()).at, 900); await U.shot(how.replace(' ', '_'));
    await go(); q = await st(); U.ok(!q.draw && q.n === a.n && q.doc === a.doc, how + ': the tool is let go, the farm is as it was: ' + JSON.stringify(q)); await U.press('Add path', 900); await H.click(await H.scr(40, 16), 600); await H.click(await H.scr(80, 16), 600); q = await st(); U.ok(q.pts === 2 && /last point/.test(q.label), 'two points: ' + q.label);
    await go(); await go(); q = await st(); U.ok(q.draw && q.pts === 0 && !q.off, how + ' twice: no point left, the tool is still there'); await go(); q = await st(); U.ok(!q.draw && q.n === a.n && q.doc === a.doc, how + ' once more: it is let go');
  }
  await arrow(900); U.ok((await st()).n === 0, 'and then the arrow undoes the path of before');
});
