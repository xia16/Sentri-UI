// E13: the same in a turned room in Plan, a part that stands out, the Delete key, the front wall with the door in the notch, and paths at that door
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('yE13b', async (U) => { const H = require(process.env.FLOW + '/tools/farmat.cjs')(U);
  const S = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), d = f.Dv().room[r.id].doors.find((x) => x.main); return { n: (r.outline || []).length, door: [d.side, Math.round(d.u), Math.round(d.v)].join(), past: f.hist.past.length }; });
  const dots = async () => { const f = await H.fr(); return (await U.peek(() => [...document.querySelectorAll('[data-pull]')].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-pull'), x: b.x + b.width / 2, y: b.y + b.height / 2 }; }))).map((d) => ({ k: d.k, x: f.x + d.x * f.k, y: f.y + d.y * f.k })); };
  const steps = async () => (await dots()).filter((d) => /^step:/.test(d.k)); const at = async (d) => { await U.hover(d, 200); await U.page.mouse.down(); await U.page.waitForTimeout(200); await U.page.mouse.up(); await U.wait(900); };
  await U.farm(); await U.edit(); await U.press('Plan', 1500); await U.tag('Gestation 2', 'room', 1800); await U.tap('[data-fl="rsz:open"]', 900); await U.press('Turn the room', 1500); await U.tap('[data-fl="shape:open"]', 900); const s0 = await S(); const rm = (await U.state()).room;
  for (const m of [0, 1, 2, 3]) {
    // each wall: its + clicked makes a notch, or pulled out a part that stands out
    let d = (await dots()).find((q) => q.k.indexOf('mid:' + m) === 0); if (!d) { U.say('no + on wall ' + m); continue; } await at(d); let s = await S(); if (m === 0) await U.shot('1notch'); if (s.n !== 8 && s.n !== 6) { U.ok(false, 'wall ' + m + ': ' + JSON.stringify(s)); await U.key('Meta+z', 900); continue; }
    const c = await steps(); await at(c[s.n === 6 ? 0 : m % 2 ? 1 : 2]); await U.key('Delete', 1300); s = await S(); if (m === 0) await U.shot('2gone'); U.ok(s.n <= 4 && s.door === s0.door, 'wall ' + m + ': the notch is gone, the door as before ' + JSON.stringify(s)); await U.key('Meta+z', 900); await U.key('Meta+z', 900); U.ok((await S()).n === s0.n, 'back');
  }
  await U.key('Escape', 700); await U.key('Escape', 700); await U.shot('3end');
});
