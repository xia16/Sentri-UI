// eyes_hand.cjs: what the walks w… of round 43 (eyes) share: a farm of real rooms (tools/planfarms.cjs), its rooms opened by a click on their name, and what the net of audit.cjs says of what one sees
//   process.env.AUDIT = '1' stands before farmer.cjs is loaded: only then the page can be looked into in Farm view too
module.exports = (U) => {
  const H = {}, { look } = require('../tools/audit.cjs'), P = U.page;
  H.load = async (n, o) => { const d = (await require('../tools/planfarms.cjs').farms(o))[n - 1]; if (!H.on) { await U.farm(); await U.edit(); H.on = true; } else { await H.out(); if ((await U.peek(() => window.__audApp.ui().vm)) !== 'edit') await U.press('Edit layout', 2000); } await U.peek((d) => { const f = window.__audApp, M = f.M(); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.roomsIn = JSON.parse(JSON.stringify(M.rooms)); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, d); await U.wait(1500); };
  H.out = async () => { for (let k = 0; k < 6 && (await U.peek(() => window.__audApp.ui().view)) === 'room'; k++) await U.key('Escape', 900); };
  // the room with this id, by a click on its name on the farm
  H.open = async (id) => { await H.out(); if (await U.has('[data-a="vw:fit"]')) await U.tap('[data-a="vw:fit"]', 1200); const t = (await U.tags('room')).find((q) => q.room === id); if (!t) throw new Error('no name on the farm for ' + id); await U.at(t.x, t.y, 2600); const at = await U.peek(() => window.__audApp.ui().roomId); if (at !== id) throw new Error('opened ' + at + ', wanted ' + id); };
  H.faults = async (rules) => { const one = async () => (await U.A.evaluate(look, {})).faults.filter((f) => rules.includes(f.rule)).map((f) => f.rule + ': ' + f.what); const a = await one(); await P.waitForTimeout(500); const b = await one(); return b.filter((x) => a.includes(x)); };
  H.none = async (what, rules) => { const l = await H.faults(rules); U.ok(!l.length, what + (l.length ? ' -> ' + l.slice(0, 3).join(' | ') : '')); return l; };
  return H;
};
