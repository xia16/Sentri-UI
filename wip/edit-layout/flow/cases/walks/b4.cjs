const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('b4', async (U) => { await U.farm(); await U.edit();
  const st = () => U.peek(() => { const f = window.__flow, r = f.flRoom(), dv = f.Dv().room[r.id]; return [JSON.stringify(r.devices), JSON.stringify(dv.devices || dv.devs || Object.keys(dv)).slice(0, 700), [...f.labels.values()].filter((L) => L.kind === 'device' && L.roomId === r.id).map((L) => [L.key, L.text, Math.round(L.sx), Math.round(L.sy), L.vis])]; });
  const set = async (k, v) => { await U.tap('[data-fl-in="' + k + '"]', 200); await U.type(String(v), 60); await U.key('Enter', 700); };
  await U.tag('Room 2', 'room', 1300); U.say(await st()); await U.tap('[data-fl="rsz:open"]', 700); await set('rmw', 9.3); U.say('sized', await st()); await U.key('Escape', 800); await U.tag('B', 'lane', 900); await U.tap('[data-fl="duplane"]', 1300); U.say('full', await st()); });
