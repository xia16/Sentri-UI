// round 38, B7 B44: the word Front of the pen editor stands clear of the direction line, in a wide and in a low window
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
const [vw, vh] = (process.env.VP || '1280x720').split('x').map(Number);
walk('tB7', async (U) => { const q = async (n) => { const h = await H.hint(U), f = h.front, d = h.line; await U.shot(n); U.say(n, h); U.ok(f, n + ': the word is there'); U.ok(!f || !d || f[3] <= d[1] || f[1] >= d[3] || f[2] <= d[0] || f[0] >= d[2], n + ': not under the direction line'); };
  await H.open(U, 'Gestation 1'); await q('stalls'); await U.press('Cancel', 1200).catch(() => {}); for (let i = 0; i < 3; i++) await U.key('Escape', 600); await U.tag('Nursery 2', 'room', 2000); await U.tag('A', 'lane', 1000); await U.press('Edit pen', 2000); await q('nursery'); await U.tap('[data-fl="ed:floorcard"]', 900); await q('floor'); await U.key('Escape', 700); await H.set(U, 'edw', '1'); await q('small'); await H.set(U, 'edl', '9'); await q('deep'); await H.set(U, 'edw', '12'); await q('wide');
}, { vw, vh });
