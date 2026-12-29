// C36: a space across the room, pressed on its middle and dragged, moves (to or from the door, which is all it can) and keeps its size; the line and the pointer say so. Its dots go on changing the size
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.FLOW + '/tools/lanes3_lib.cjs');
walk('uC36', async (U) => {
  const sp = async (nm) => { const q = await U.peek((nm) => { const f = window.__flow, r = f.flRoom(), s = (f.Dv().room[r.id].spaces || []).find((x) => x.name === nm); return s && { u: s.u, v: s.v, su: Math.round(s.su), sv: Math.round(s.sv) }; }, nm); return q && Object.assign(q, { p: await U.pt(q.u, q.v) }); };
  const v = async () => U.peek(() => { const f = window.__flow, s = f.flScale(f.flRm(), 800, 300); return { x: s.vx, y: s.vy, ux: s.ux, uy: s.uy }; });
  const cur = () => U.peek(() => { const e = document.querySelectorAll(':hover'), t = e[e.length - 1]; return t ? getComputedStyle(t).cursor : ''; });
  // (the + of a place shows under the pointer)
  const put = async (q) => { const b = await U.locBox(U.A.locator(q).first()), p = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; await U.hover(p, 500); await U.at(p.x, p.y, 1300); }, door = () => put('[data-fl="endrow:door"]');
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.press('Add space', 1000);
  await door(); await U.type('Office', 80); await U.key('Enter', 900); const a = await sp('Office'); U.say(a);
  for (const m of ['3D', 'Plan']) {
    await U.press(m, 1500); const s0 = await sp('Office'); await U.page.mouse.move(s0.p.x - 1, s0.p.y - 1); await U.hover(s0.p, 700); const l = await K.line(U), c = await cur(); await U.shot(m + '_hover');
    U.ok(/^Drag the space to or from the door/.test(l), m + ': the line says what a drag on it does: ' + l); U.ok(/resize/.test(c), m + ': the pointer is an arrow that way: ' + c);
    const d = await v(); await U.drag(s0.p, { x: s0.p.x - d.x * 1.2, y: s0.p.y - d.y * 1.2 }, { hold: 150, ms: 1200 }); const s1 = await sp('Office'); U.ok(s1.su === s0.su && s1.sv === s0.sv, m + ': the size stays: ' + s1.su + ' x ' + s1.sv); U.ok(s1.v < s0.v - 60, m + ': it moved nearer to the door: ' + Math.round(s0.v) + ' > ' + Math.round(s1.v)); await U.shot(m + '_moved'); await U.key('Meta+z', 1200); U.ok(Math.abs((await sp('Office')).v - s0.v) < 3, m + ': Undo');
    // sideways: nothing changes, the size least of all
    const s2 = await sp('Office'); await U.drag(s2.p, { x: s2.p.x - 70, y: s2.p.y - 70 * d.uy / d.ux }, { hold: 150, ms: 1000 }); const s3 = await sp('Office'); U.ok(s3.su === s0.su && s3.sv === s0.sv, m + ': sideways it keeps its size: ' + s3.su); while (Math.abs((await sp('Office')).v - s0.v) > 3) await U.key('Meta+z', 900);
    // its dot
    const w = (await K.dots(U, '[data-pull="wide"]'))[0]; if (U.ok(!!w, m + ': it has the dot for its width')) { await U.hover({ x: w.x + 2, y: w.y + 1 }, 700); U.ok(/^Drag the dot to make the space wider/.test(await K.line(U)), m + ': on the dot the line is about the dot: ' + (await K.line(U))); await U.drag({ x: w.x, y: w.y }, { x: w.x + d.ux, y: w.y + d.uy }, { ms: 1200 }); U.ok((await sp('Office')).su !== s0.su, m + ': the dot changes the size: ' + (await sp('Office')).su); await U.key('Meta+z', 1000); }
  }
  // not picked it is pulled as well
  await U.press('3D', 1300); await U.key('Escape', 700); const b = await sp('Office'), d = await v(); await U.drag(b.p, { x: b.p.x - d.x * 1.2, y: b.p.y - d.y * 1.2 }, { hold: 150, ms: 1500 }); const b1 = await sp('Office'); U.ok(b1.v < b.v - 60 && b1.su === b.su, 'not picked before: it moves too: ' + Math.round(b.v) + ' > ' + Math.round(b1.v)); await U.shot('4_unpicked');
});
