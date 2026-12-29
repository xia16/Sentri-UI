// uD21.cjs (D21): the pen editor gives the room back turned and as near as it was left: after Done, after Cancel and after a change
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uD21', async (U) => {
  const cam = () => U.peek(() => { const f = window.__flow, c = f.tw ? f.tw.to : f.cam; return [c.dist, c.yaw, c.tx, c.tz]; }), near = (a, b) => Math.abs(a[0] / b[0] - 1) < 0.02 && Math.cos(a[1] - b[1]) > 0.999 && Math.hypot(a[2] - b[2], a[3] - b[3]) < 0.5, s = (a) => a.map((x) => x.toFixed(2)).join(' ');
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2000); await U.tag('E', 'lane', 1500);
  await U.press('More view', 600); await U.press('Turn left', 1500); await U.press('Turn left', 1500); await U.press('More view', 600); await U.press('Zoom in', 1200);
  const c0 = await cam(); await U.shot('before');
  await U.press('Edit pen', 2500); await U.press('Done', 2500); let c = await cam(); await U.shot('done'); U.ok(near(c, c0), 'after Done nothing moved: ' + s(c0) + ' > ' + s(c));
  await U.press('Edit pen', 2500); await U.key('Escape', 2500); c = await cam(); U.ok(near(c, c0), 'after Esc: ' + s(c));
  await U.press('Edit pen', 2500); await U.press('Exact sizes', 700); await U.tap('[data-fl-in="edl"]', 400); await U.key('Meta+a', 80); await U.type('2.4', 200); await U.key('Enter', 700); await U.press('Done', 3000); c = await cam(); await U.shot('changed'); U.ok(Math.cos(c[1] - c0[1]) > 0.999, 'after a change it is turned as it was: ' + s(c));
  await U.press('Plan', 1800); const p0 = await cam(), plan = () => U.peek(() => window.__flow.cam.pitch); const q0 = await plan(); await U.press('Edit pen', 2500); await U.press('Done', 2500); c = await cam(); await U.shot('plan'); U.ok(near(c, p0) && Math.abs((await plan()) - q0) < 0.02, 'in Plan it is the plan again: ' + s(p0) + ' > ' + s(c));
});
