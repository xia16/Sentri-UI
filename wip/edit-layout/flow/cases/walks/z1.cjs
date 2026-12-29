const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('z1', async (U) => { await U.farm(); await U.edit();
  const set = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 200); await U.type(String(v), 60); await U.key('Enter', 500); };
  await U.press('Add room', 700); await U.at(1010, 760, 2300); await U.type('R', 60); await U.key('Enter', 420); await U.press('Add the first lane', 900); await U.press('Add pens', 500); await U.press('Grow-finish pen', 700); await U.type('2', 60); await U.key('Enter', 450);
  await set('pz:w:0', 30); await set('pz:l:0', 15); await U.tap('[data-fl^="ed:edit:"]', 1900);
  U.say(await U.peek(() => { const f = window.__flow, ed = f.FL.ed, g = f.flE.group.position, o = []; for (const q of [[0, 0], [13.4, -5.9], [13, 5], [-13, 0], [10, -5]]) { const s = f.flS(new f.T.Vector3(g.x + q[0], 0.06, g.z + q[1])), v = f.flEl.getBoundingClientRect(), x = s.x + v.left, y = s.y + v.top, p = f.flEdPt(x, y); o.push([q, Math.round(x), Math.round(y), p && [Math.round(p.x), Math.round(p.z)], f.renderer.domElement.getBoundingClientRect().left]); } return [innerWidth, ed.w, ed.l, o]; }));
});
