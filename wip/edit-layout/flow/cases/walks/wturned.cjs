// A view that was turned stays turned, whatever is done at that level; only Fit and the buttons for 3D and Plan put it straight. And turning goes round the middle of what is seen. (round 45, 4b19 and 4b20)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), E = process.env;
walk('wturned', async (U) => {
  const cam = () => U.peek(() => { const l = window.__l3 || window.__flow, c = l.tw ? l.tw.to : l.cam; return { yaw: c.yaw, pitch: c.pitch, dist: c.dist }; }), PART = E.PART || '';
  const turn = async (n) => { if (!(await U.has('[data-a="vw:turnLeft"]'))) await U.press('More view', 500); for (let i = 0; i < n; i++) await U.press('Turn left', 900); await U.press('More view', 400); };
  const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  let y = null; const mark = async () => { y = await cam(); }, kept = async (w) => { const c = await cam(); U.ok(off(c.yaw, y.yaw) < 0.03 && Math.abs(c.pitch - y.pitch) < 0.03, w + ': the turn stays (' + y.yaw.toFixed(2) + ' ' + y.pitch.toFixed(2) + ' / ' + c.yaw.toFixed(2) + ' ' + c.pitch.toFixed(2) + ')'); };
  const spin = async (dx, dy) => { const p = { x: 330, y: 700 }; await U.page.mouse.move(p.x, p.y); await U.page.mouse.down({ button: 'right' }); for (let i = 1; i <= 12; i++) { await U.page.mouse.move(p.x + dx * i / 12, p.y + (dy || 0) * i / 12); await U.wait(16); } await U.page.mouse.up({ button: 'right' }); await U.wait(500); };
  await U.farm(); await U.edit();
  if (!PART || PART === 'farm') {
    await turn(2); await mark(); await U.press('Add room', 1200); await U.key('Escape', 1500); await kept('farm, Add room and Esc');
    const z = (await U.tags()).find((t) => /Isolation Zone/.test(t.text)); await U.drag(z, { x: z.x + 90, y: z.y + 30 }, { hold: 250, ms: 1800 }); await kept('farm, a zone dragged'); await U.shot('zone'); await U.press('Undo', 1500); await kept('farm, Undo');
    await U.press('Fit to the screen', 1500); U.ok(off((await cam()).yaw, 0.36) < 0.02, 'Fit puts it straight');
    await U.press('Plan', 1500); await turn(2); await mark(); await U.press('Add room', 1200); await U.key('Escape', 1500); await kept('farm in Plan, Add room and Esc'); await U.press('3D', 1500); await U.press('Fit to the screen', 1500);
  }
  if (!PART || PART === 'room') {
    await U.tag('Gestation 2', 'room', 2200); await spin(200, -40); await mark(); await U.shot('room');
    await U.tag('C', 'lane', 1800); await kept('a lane opened'); await U.key('Escape', 1800); await kept('Esc'); await U.tag('C', 'lane', 1800); await U.press('Duplicate lane', 2200); await kept('Duplicate lane'); await U.press('Undo', 1800); await kept('Undo');
    await U.press('Add lane', 1800); await kept('Add lane'); await U.key('Escape', 1500); await kept('Esc from Add lane');
    await U.tag('D', 'lane', 1800); await U.key('Delete', 2000); await kept('Delete lane'); await U.press('Undo', 1800); await kept('Undo again'); await U.shot('roomend');
    await U.press('Fit to the screen', 1500); const c = await cam(); U.ok(off(c.yaw, 0.36) < 0.02 && Math.abs(c.pitch - 0.9) < 0.02, 'Fit puts the room straight');
    await U.press('Plan', 1500); await turn(2); await mark(); await U.press('Add lane', 1800); await U.key('Escape', 1500); await kept('room in Plan, Add lane and Esc');
  }
  if (!PART || PART === 'pen') { if (PART) await U.tag('Gestation 1', 'room', 2200);
    // the pen stays in the free part beside the card, all the way round
    const inFree = () => U.peek(() => { const l = window.__l3 || window.__flow; l.flEdCam(); const f = l.fitOf, v = new l.T.Vector3(); l.applyCam(); l.camera.updateMatrixWorld(); return f.pts.every((p) => { v.copy(p).project(l.camera); const x = (v.x * 0.5 + 0.5) * l.W, y = (-v.y * 0.5 + 0.5) * l.H; return x > f.rect.l - 4 && x < f.rect.r + 4 && y > f.rect.t - 4 && y < f.rect.b + 4; }); });
    await U.press('3D', 1300); await U.press('Fit to the screen', 1300); await U.tag('B', 'lane', 2000); await U.press('Edit pen', 2500);
    for (let i = 1; i < 5; i++) { const p = { x: 330, y: 700 }; await U.drag(p, { x: p.x + 180, y: p.y }, { hold: 200, ms: 500 }); U.ok(await inFree(), 'pen editor, drag ' + i + ': the whole pen beside its card'); } await U.shot('pen');
  }
  U.ok(!U.errs.length, 'no errors');
}, { vw: +E.VW || 1440, vh: +E.VH || 900 });
