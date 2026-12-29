const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('y1', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 1200);
  U.say(await U.peek(() => { const f = window.__flow, E = f.E, d = JSON.parse(JSON.stringify(f.M())), id = 'zz';
    const go = (ops) => { const q = E.applyOps(d, ops, { mutate: true }); return q.problems; }; const out = [];
    out.push(go([{ op: 'add_room', id: id, name: 'ZZ', at: { x: 0, z: 90000 } }, { op: 'place_lane', room: id }]));
    const t = d.types.find((x) => /Floor-fed|Group/.test(x.name)) || d.types[0]; out.push(t.name);
    out.push(go([{ op: 'add_run', room: id, lane: 'A', type: t.id, n: 2 }, { op: 'set_pen_size', room: id, lane: 'A', run: 0, w: 455, l: 600 }, { op: 'place_lane', room: id, beside: 'A', side: 'right' }, { op: 'fill_lane', room: id, lane: 'B', like: 'A' }, { op: 'place_lane', room: id, end: 'door' }, { op: 'add_run', room: id, lane: 'C', type: t.id, n: 2 }, { op: 'set_pen_size', room: id, lane: 'C', run: 0, w: 600, l: 260 }]));
    out.push(go([{ op: 'set_room_size', room: id, w: 1200, l: 1290 }, { op: 'fit_walkways', room: id }])); const r = d.rooms.find((x) => x.id === id), say = () => { const g = E.roomGeom(r, E.typesMap(d)); return [JSON.stringify(r.aisle), JSON.stringify(r.ends.map((e) => [e.gap, e.gapAuto])), g.dL, g.v0, g.ends[0].v0]; }; out.push(say());
    out.push(go([{ op: 'set_walkway', room: id, lane: 'C', side: 'front', to: 120 }, { op: 'fit_walkways', room: id, out: true }])); out.push(say()); out.push(go([{ op: 'set_walkway', room: id, lane: 'C', side: 'lanes', to: 0 }, { op: 'fit_walkways', room: id, out: true }])); out.push(say()); return out; })); });
