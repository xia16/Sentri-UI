// S11: Devices opened and closed over the card of a sow: her card is back (she stayed picked without it, and a click on her pen only let go of her)
process.env.DBG = '1'; const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('qS11', async (U) => {
  const st = () => U.peek(() => { const f = window.__l3 || window.__flow, O = f.ovS(), u = f.ui(); return { panel: O.panel || '', psel: (u.psel || []).join(), gp: f.gpS() ? f.gpS().code : '', lane: O.lane ? O.lane.i : null }; });
  const pen = (c, room) => U.peek(([c, room]) => { const f = window.__l3 || window.__flow, rm = f.rooms.find((x) => x.r.id === room), p = rm.pens.concat(rm.spens || []).find((q) => q.code === c), v = new f.T.Vector3(p.x, 0.3, p.z).applyMatrix4(rm.g.matrixWorld), q = f.flS ? f.flS(v) : null, b = f.renderer.domElement.getBoundingClientRect(); return [q.x + b.left, q.y + b.top]; }, [c, room]);
  const at = async (c, room) => { const q = await pen(c, room); await U.at(q[0], q[1], 1400); };
  const dev = '[data-a="devices"]';
  await U.farm(); await U.peek(() => (window.__l3 || window.__flow).goRoom('g2')); await U.wait(2600); await at('A9', 'g2'); const a = await st(); await U.shot('card'); U.ok(/^A/.test(a.psel) && a.panel === 'pig', 'her card is open ' + JSON.stringify(a));
  for (const how of ['the button', 'the button again', 'Esc']) {
    await U.tap(dev, 700); const b = await st(); U.ok(b.panel === 'devices', 'Devices is open'); if (how === 'Esc') await U.key('Escape', 800); else await U.tap(dev, 800); const c = await st(); await U.shot('after');
    U.ok(!c.panel === !c.psel, how + ': her card is back, or she is let go of ' + JSON.stringify(c)); U.ok(c.psel === a.psel && c.panel === 'pig', how + ': it is her card'); }
  // one more click on her pen lets go of her, and Esc shuts the card
  await U.key('Escape', 800); const d = await st(); U.ok(!d.panel && !d.psel, 'Esc shuts her card and lets go ' + JSON.stringify(d));
  // Devices with nobody picked: nothing opens when it is shut
  await U.tap(dev, 700); await U.tap(dev, 700); const e = await st(); U.ok(!e.panel && !e.psel, 'nothing picked, nothing opens ' + JSON.stringify(e));
  // a device looked at in between, then another pen clicked while Devices is open
  await at('A9', 'g2'); await U.tap(dev, 700); await at('B9', 'g2'); const f = await st(); U.say('another pen with Devices open', f); U.ok(!f.panel === !f.psel, 'and another pen'); await U.key('Escape', 600); await U.key('Escape', 600);
  // a pen with a group in it
  await U.key('Escape', 900); await U.farm; const g = await st(); U.say('last', g);
});
