// audit_tour.cjs: a tour through the states of the map for the net of audit.cjs: every card, tool and list, in 3D and Plan. It looks for nothing itself; what the net says is the result.
//   AUDIT=1 PART=farm|room|room2|view|undo [ROOM='Gestation 1'] [VW=1280 VH=720] PW=... PWEXE=... ROOT=<one dir> OUT=<dir> node audit_tour.cjs
const { walk } = require('./farmer.cjs'), P = process.env.PART || 'farm', room = process.env.ROOM || 'Gestation 2';
walk('tour_' + P + (process.env.VW || ''), async (U) => {
  const go = async (n, f) => { try { await f(); } catch (e) { U.say('--', n, String(e.message || e).slice(0, 120)); } }, open = () => U.peek(() => { const f = window.__flow, F = f && f.FL, u = f && f.ui(); return !f || u.vm !== 'edit' || u.view !== 'room' || !!(F && (F.add || F.sel || F.pk || F.pick || F.ed || F.choice || F.np || F.xw || document.querySelector('[data-flow] [data-panel]'))); }), esc = async (n) => { for (let i = 0; i < (n || 2) && await open(); i++) await U.key('Escape', 350); }; // (in a room with nothing open Esc would leave it)
  const t0 = async (k, i, ms) => { const l = await U.tags(k); if (!l.length) throw new Error('no ' + k); const t = l[Math.min(i || 0, l.length - 1)]; await U.at(t.x, t.y, ms || 900); }, plan = (on) => U.press(on ? 'Plan' : '3D', 1500);
  const mid = async (fx, fy) => { const v = U.page.viewportSize(); return { x: v.width * fx, y: v.height * fy }; };
  await U.farm();
  if (P === 'view') {
    for (const pl of [0, 1]) { if (pl) await go('plan', () => plan(1));
      await go('pigs', () => U.tap('[data-a="pigspanel"]', 700)); await go('devices', () => U.tap('[data-a="devices"]', 700)); for (const k of ['kd:climate', 'kd:feeder', 'kd:camera']) await go(k, async () => { await U.tap('[data-a="' + k + '"]', 700); }); await esc(3);
      await go('view menu', () => U.tap('[data-a="viewmenu"]', 600)); await esc(1); await go('select', () => U.tap('[data-a="select"]', 600)); await go('cancel', () => U.tap('[data-a="selcancel"]', 600)); await go('out', async () => { await U.tap('[data-a="vw:zoomOut"]', 700); await U.tap('[data-a="vw:zoomOut"]', 700); }); await go('fit', () => U.tap('[data-a="vw:fit"]', 900)); }
    await go('3d', () => plan(0)); await go('zone', () => t0('zone', 0, 1600)); await go('section', () => t0('sec', 1, 1600)); await esc(2); await go('fit', () => U.tap('[data-a="vw:fit"]', 900));
    await go('room', () => t0('room', 1, 2600)); await go('pigs in a room', () => U.tap('[data-a="pigspanel"]', 700)); await go('devices in a room', () => U.tap('[data-a="devices"]', 700)); await esc(1); await go('pen', () => t0('pen', 5, 1500)); await go('log', () => U.press('Log', 800)); await go('tasks', () => U.press('Her tasks', 800)); await esc(2); await go('plan', () => plan(1)); await go('pen', () => t0('pen', 9, 1500));
  }
  if (P === 'farm') { await U.edit();
    for (const pl of [0, 1]) { if (pl) await go('plan', () => plan(1));
      await go('details', async () => { await U.tap('[aria-label^="Farm details"]', 700); }); await esc(1);
      await go('add zone', () => U.press('Add zone', 700)); await go('drag', async () => U.hover(await mid(0.5, 0.8))); await esc(2); await go('add room', () => U.press('Add room', 700)); await go('pointer', async () => U.hover(await mid(0.4, 0.8))); await go('duplicate', () => U.press('Duplicate a room', 700)); await esc(3);
      await go('add path', () => U.press('Add path', 700)); await go('suggest', () => U.press('Suggest paths', 1500)); await go('undo', () => U.tap('[aria-label^="Undo"]', 900)); await esc(2);
      await go('zone', () => t0('zone', 0, 1500)); await go('zone details', () => U.tap('[aria-label^="Zone details"]', 700)); await esc(1); await go('section', () => t0('sec', 0, 1500)); await go('section details', () => U.tap('[aria-label^="Section details"]', 700)); await esc(3); await go('fit', () => U.tap('[data-a="vw:fit"]', 900)); for (let i = 0; i < 2; i++) await go('up', () => U.tap('[data-a="up"]', 1200));
      await go('second zone', () => t0('zone', 1, 1500)); await go('up', () => U.tap('[data-a="up"]', 1200)); }
    await go('add a room', async () => { await U.press('Add room', 700); const m = await mid(0.5, 0.85); await U.at(m.x, m.y, 2600); }); await go('its list', () => U.press('Add lane', 900)); await esc(1); await go('back', () => U.press('Back', 1800));
  }
  if (/^room/.test(P)) { await U.edit(); await U.tag(room, 'room', 2400);
    for (const pl of P === 'room2' ? [1] : [0]) { if (pl) await go('plan', () => plan(1));
      await go('details', () => U.tap('[data-fl="rsz:open"]', 800)); await go('sizes', () => U.press('Exact sizes', 600)); await go('like', () => U.press('Make this like another room', 900)); await esc(3); await go('walls', async () => { await U.tap('[data-fl="rsz:open"]', 700); await U.press('Reshape walls', 900); }); await esc(3);
      for (const a of ['Add lane', 'Add door', 'Add space']) { await go(a, () => U.press(a, 800)); await esc(2); }
      for (const k of ['climate', 'fan', 'temp', 'heat', 'feeder', 'water', 'camera', 'scale']) { await go(k, async () => { await U.press('Add device', 600); await U.tap('[data-fl="devk:' + k + '"]', 800); }); await esc(3); }
      await go('lane', () => t0('lane', 1)); await go('sizes', () => U.press('Exact sizes', 600)); await go('change', () => U.press('Change', 700)); await esc(1); await go('add pens', async () => { await t0('lane', 1); await U.press('Add pens', 700); }); await esc(3);
      await go('pen', async () => { const t = (await U.tags('pen'))[2]; await U.at(t.x, t.y, 800); await U.at(t.x, t.y, 800); }); await esc(3); await go('door', () => t0('door', 0)); await go('its sizes', () => U.press('Exact sizes', 600)); await esc(2);
      for (const i of [0, 4, 9]) { await go('device ' + i, () => t0('device', i)); await go('sizes', () => U.press('Exact sizes', 500)); await esc(2); }
      await go('pen editor', async () => { await t0('lane', 0); await U.press('Edit pen', 1600); }); await go('add part', () => U.tap('[data-fl="ed:addpart"]', 700)); await esc(1); await go('its sizes', () => U.press('Exact sizes', 600)); await esc(3); }
  }
  if (P === 'undo') { await U.edit(); await U.tag(room, 'room', 2400); const undo = async (n) => { for (let i = 0; i < n; i++) await U.tap('[data-fl="undo"]', 700); for (let i = 0; i < n; i++) await U.tap('[data-fl="redo"]', 700); };
    await go('turn', async () => { await t0('lane', 1); await U.press('Turn the pens around', 900); }); await go('duplicate lane', async () => { await U.press('Duplicate lane', 1200); }); await go('undo', () => undo(2)); await esc(2);
    await go('delete lane', async () => { await t0('lane', 0); await U.press('Delete lane', 1200); }); await go('undo', () => undo(1)); await esc(2); await go('turn the room', async () => { await U.tap('[data-fl="rsz:open"]', 700); await U.press('Turn the room', 1300); }); await go('undo', () => undo(2)); await go('duplicate room', async () => { await U.press('Duplicate room', 2600); }); await esc(2); await go('undo on the farm', async () => { await U.tap('[aria-label^="Undo"]', 1200); await U.tap('[aria-label^="Redo"]', 1200); });
  }
}, process.env.VW ? { vw: +process.env.VW, vh: +process.env.VH } : undefined);
