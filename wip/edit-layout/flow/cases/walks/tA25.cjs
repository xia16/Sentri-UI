// A25, A32, A31: a second walkway across is offered where none is; a place that has one is not taken from the map, and a typed one says so; a number past the last pen shows where the walkway goes
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), K = require(process.env.K3 || '../../tools/lanes3_lib.cjs');
walk('tA25', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.tag('B', 'lane', 1200); let s = await K.see(U); const h0 = s.past, tot = K.lane(s, 'B').runs[0].n;
 await U.press('Add a walkway across', 1200); await U.press('This lane', 500); await U.press('Add the walkway', 1500); s = await K.see(U); U.ok(K.lane(s, 'B').runs.length === 2 && s.past === h0 + 1, 'the first walkway: ' + K.str(K.lane(s, 'B')));
 const cut = K.lane(s, 'B').runs[0].n;
 await U.press('Add a walkway across', 1200); s = await K.see(U); await U.shot('second'); U.ok(s.xw && s.xw.n !== cut, 'the second is offered elsewhere: after ' + (s.xw && s.xw.n) + ', the first is after ' + cut);
 await U.press('This lane', 500); await U.press('Add the walkway', 1500); s = await K.see(U); U.ok(K.lane(s, 'B').runs.length === 3 && s.past === h0 + 2, 'and it is added: ' + K.str(K.lane(s, 'B')));
 // the pointer on the walkway that is there: the line goes to a free place
 await U.press('Add a walkway across', 1200); const q = await U.peek((n) => { const f = window.__flow, g = f.flGeom(), i = g.lanes.findIndex((l) => l.name === 'B'), L = f.flLane(g, i); return [L.um, f.flXwAt(L, n)]; }, cut), p = await U.pt(q[0], q[1] + 40); await U.hover(p, 500); s = await K.see(U); U.ok(s.xw && s.xw.hv !== cut, 'over the walkway that is there the line stands at ' + (s.xw && s.xw.hv)); await U.shot('over');
 // typed: a place that has one says so, and the card stays; a number that is too large shows the last place
 await U.press('This lane', 500); await K.set(U, 'xwn', cut, false); await U.key('Enter', 900); s = await K.see(U); await U.shot('typed_same'); U.ok(!!s.xw && /already/.test(s.msg) && s.past === h0 + 2, 'typed on the walkway that is there: "' + s.msg + '"');
 await K.set(U, 'xwn', 60, false); s = await K.see(U); await U.shot('typed_60'); U.ok(s.xw && s.xw.n < tot, 'typed 60: the line stays where it was, after ' + (s.xw && s.xw.n) + ' of ' + tot); await U.key('Enter', 700); { const m = await U.peek(() => window.__flow.FL.msg || (window.__flow.ui().toast || {}).text || ''); U.ok(/49/.test(m), 'and Enter says what goes: ' + m); } await K.set(U, 'xwn', 49, false);
 await U.key('Enter', 1200); s = await K.see(U); U.ok(K.lane(s, 'B').runs.slice(-1)[0].n === 1, 'and there it goes: ' + K.str(K.lane(s, 'B')));
 await U.key('Meta+z', 900); await U.key('Meta+z', 900); await U.key('Meta+z', 900); s = await K.see(U); U.ok(s.past === h0 && K.lane(s, 'B').runs.length === 1, 'three steps back: ' + K.str(K.lane(s, 'B')));
});
