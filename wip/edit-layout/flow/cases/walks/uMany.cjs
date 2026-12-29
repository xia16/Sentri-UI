// A hall with 14 lanes: where the letters do not all fit some are left out evenly, and the ones that show stand in one row, each at its own lane; with room details open too
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), look = require(process.env.K39 || '../../tools/letters39.cjs');
walk('uMany', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 2', 'room', 2200);
 for (let i = 0; i < 10; i++) { await U.peek(() => { const f = window.__flow; f.flSelect({ lane: 0, run: null }); f.flDupLane(); }); await U.wait(250); } await U.peek(() => window.__flow.flSelect(null)); await U.wait(500); await U.press('Fit', 1200).catch(() => 0);
 const see = async (t) => { await U.wait(500); await U.shot(t); const q = await look(U), n = Object.keys(q.at).length; U.say(t, 'lanes', q.n, 'letters', n, 'tight', q.tight, look.say(q)); U.ok(q.n >= 14, 'fourteen lanes: ' + q.n); U.ok(n >= 3 && !q.row.length && !q.far.length && !q.dot.length, t + ': ' + n + ' letters, in one row, at their own lanes'); };
 for (const v of ['3D', 'Plan']) { await U.press(v, 1300); await see(v); await U.tap('[data-fl="rsz:open"]', 1300); await see(v + '_details'); await U.tap('[data-fl="selback"]', 800); await U.press('+', 700).catch(() => 0); }
}, process.env.CHAT ? { vw: 1280, vh: 720 } : undefined);
