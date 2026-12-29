const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('a3', async (U) => { await U.farm(); await U.edit(); await U.tag('Room 2', 'room', 1300); const pg = U.page, b = await (await U.A.frameElement()).boundingBox();
  const cam = () => U.peek(() => { const c = window.__flow.cam; return Object.keys(c).filter((k) => typeof c[k] === 'number').map((k) => k + ' ' + c[k].toFixed(2)).join(' '); });
  const c0 = await cam(); await U.press('Add lane', 900); const c1 = await cam(); await U.key('Escape', 1000); const c2 = await cam(); U.say(c0 === c1 ? 'view did not move' : 'view made space', c0 === c2 ? 'and came back' : 'DID NOT COME BACK ' + c0 + ' / ' + c2);
  await U.press('Add lane', 900); await U.press('Cancel', 1000); U.say('cancel', (await cam()) === c0);
  const pts = await U.peek(() => { const f = window.__flow, g = f.flGeom(), rm = f.flRm(); return f.flWalkList(g).map((w) => { const s = f.flScr(rm, (w.q[0] + w.q[1]) / 2, (w.q[2] + w.q[3]) / 2, 0), v = f.flEl.getBoundingClientRect(); return [w.name, s.x + v.left, s.y + v.top]; }); }).catch((e) => String(e));
  U.say(pts); const k = await U.peek(() => [innerWidth]); const z = b.width / k[0];
  for (const p of pts) { await pg.mouse.move(b.x + p[1] * z, b.y + p[2] * z, { steps: 3 }); await U.wait(200); U.say(p[0], await U.peek(() => [JSON.stringify(window.__flow.FL.hov), window.__flow.renderer.domElement.style.cursor])); }
  await U.shot('hov'); });
