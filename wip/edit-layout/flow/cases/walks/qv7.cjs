// round 37, V7: the arrows beside the row of actions have a name and 44 px, and so has the cross of the cards in Farm view; what is seen of them and what stands beside them stays
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('qv7', async (U) => { const H = require(process.env.FLOW + '/tools/viewhands.cjs')(U);
  const by = (n) => U.peek((n) => { const e = document.querySelector('[aria-label="' + n + '"]'); if (!e) return null; const b = e.getBoundingClientRect(); return { w: b.width, h: b.height, x: b.left + b.width / 2, y: b.top + b.height / 2, hit: [[1, 1], [b.width - 1, 1], [1, b.height - 1], [b.width - 1, b.height - 1]].map((q) => { const h = document.elementFromPoint(b.left + q[0], b.top + q[1]); return !!h && e.contains(h); }) }; }, n);
  const acts = () => U.peek(() => [...document.querySelectorAll('[data-a^="act:"],[data-a="noop"]')].map((e) => e.innerText.trim()));
  await U.farm(); await H.room('g2'); await U.press('Devices', 1200); const x = await by('Close'); U.ok(!!x && x.w >= 44 && x.h >= 44 && x.hit.every(Boolean), 'the cross of a card: ' + JSON.stringify(x)); await U.shot('card');
  { const f = await (await U.A.frameElement()).boundingBox(), k = f.width / 1440; if (x) { await U.at(f.x + (x.x + 20) * k, f.y + (x.y - 20) * k, 900); U.ok(!(await H.txt()), 'a click at its corner closes the card'); } }
  await U.press('Select', 1200); await U.tag('A', 'lane', 900); await U.shot('row'); const p = await by('Previous action'), n = await by('Next action'); U.ok(!!p && !!n, 'both arrows have a name'); if (!p || !n) return; U.ok([p, n].every((q) => q.w >= 44 && q.h >= 44), 'and 44 px: ' + [p.w, p.h, n.w, n.h].join());
  const a = await acts(); await U.press('Next action', 600); const b = await acts(); U.ok(b[0] !== a[0] && b[0] === a[1], 'Next action: ' + a.join(', ') + ' > ' + b.join(', ')); await U.press('Previous action', 600); U.ok((await acts()).join() === a.join(), 'Previous action: as it was'); await U.press('Treatment', 700);
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
