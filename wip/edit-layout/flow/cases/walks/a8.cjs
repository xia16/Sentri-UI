const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('a8', async (U) => { await U.farm(); await U.edit(); await U.tag('Room 2', 'room', 1300); await U.tag('A', 'lane', 900); await U.tap('[data-fl^="ed:edit:"]', 1900); await U.shot('pen');
  U.say(await U.peek(() => window.__flow.FL.ed.parts.map((p) => p.kind + ' ' + JSON.stringify(p.opt || {}))));
  const i = await U.peek(() => window.__flow.FL.ed.parts.findIndex((p) => p.kind === 'box')); if (i < 0) { await U.exact('[data-edpart="box"]'); const h = await U.A.locator('[data-edpart="box"]').boundingBox(); await U.drag({ x: h.x + 60, y: h.y + 20 }, { x: 640, y: 470 }); await U.wait(900); } else await U.tap('[data-fl="ed:part:' + i + '"]', 900);
  await U.shot('box'); await U.tap('[data-fl="ed:shape:tri"]', 900); await U.shot('tri'); });
