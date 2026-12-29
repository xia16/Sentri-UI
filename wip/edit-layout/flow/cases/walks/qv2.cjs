// round 37, V2: what one drags never ends under a bar: the dots of a zone after its edge was pulled up under the top bar, under the card or off the map
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), way = require(process.env.FLOW + '/tools/mapway.cjs'), over = require(process.env.FLOW + '/tools/over.cjs');
walk('qv2', async (U) => { const M = way(U), V = over(U), P = U.page;
  const dot = async (i) => { const f = await M.fr(), d = await U.peek((i) => { const e = document.querySelector('[data-py="' + i + '"]'), c = window.__l3 || window.__flow, s = c.labelsEl.parentNode.getBoundingClientRect(); if (!e) return null; const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, h = document.elementFromPoint(x, y); return { x: x, y: y, ok: !!h && e.contains(h), at: [Math.round(x - s.left), Math.round(y - s.top)] }; }, i); return d && { x: f.x + d.x * f.k, y: f.y + d.y * f.k, ok: d.ok, at: d.at, k: f.k }; };
  const all = async (n) => { const l = []; for (const i of [0, 1, 2, 3]) { const d = await dot(i); if (!d || !d.ok) l.push(['left', 'right', 'top', 'bottom'][i] + (d ? ' at ' + d.at.join() : ' is gone')); } U.ok(!l.length, n + ': every dot can be taken' + (l.length ? ', not: ' + l.join(' | ') : '')); };
  const size = () => U.peek(() => { const c = window.__l3 || window.__flow, z = c.yardOf(), r = z && c.rectOf('zone', z.id); return r ? [Math.round(r.x1 - r.x0), Math.round(r.z1 - r.z0)] : null; });
  await U.farm(); await U.edit();
  for (const chat of [0, 1]) for (const plan of [0, 1]) { const w = (chat ? 'chat open, ' : '') + (plan ? 'Plan' : '3D'); if (chat && !plan) await U.press('Chat', 1300); if (plan) await U.press('Plan', 1500);
    await U.press('Fit to the screen', 1200); await U.press('Add zone', 700); const f = await M.fr(), s = await M.spot('none'); if (!s) throw new Error('no free ground'); await P.mouse.move(s.x - 20, s.y); await U.at(s.x, s.y, 1900); await all(w + ', put down with a click'); await V.ok(w + ', nothing lies under a bar');
    // its top dot up under the bar, taken again, and once more
    for (let n = 0; n < 2; n++) { const a = await dot(2), z = await size(); if (!a) break; await U.drag(a, { x: a.x, y: f.y + 100 * f.k }, { ms: 1500 }); const q = await size(); U.ok(q[1] > z[1] + 3, w + ', pulled up: ' + z.join(' x ') + ' m, now ' + q.join(' x ')); await all(w + ', top dot let go under the bar' + (n ? ', again' : '')); if (!n) await U.shot('top' + chat + plan); }
    { const a = await dot(1); if (a) { const e = await U.peek(() => { const c = window.__l3 || window.__flow, b = c.renderer.domElement.getBoundingClientRect(); return b.right - 60; }); await U.drag(a, { x: f.x + e * f.k, y: a.y + (plan ? 0 : 60) * f.k }, { ms: 1500 }); await all(w + ', right dot let go under the card'); await V.ok(w + ', nothing lies under a bar then'); } }
    { const a = await dot(3); if (a) { await U.drag(a, { x: a.x, y: f.y + 860 * f.k }, { ms: 1500 }); await all(w + ', bottom dot let go at the bottom'); await U.shot('all' + chat + plan); } }
    await U.key('ControlOrMeta+z', 900); await all(w + ', and after Undo'); for (let n = 0; n < 7; n++) await U.key('ControlOrMeta+z', 200); await M.home(); if (plan) await U.press('3D', 1500);
  }
}, process.env.SMALL ? { vw: 1280, vh: 720 } : undefined);
