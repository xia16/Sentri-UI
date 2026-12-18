// node smoke.cjs: the engine renders every moment without throwing (no DOM)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'room.js'), 'utf8');
const api = new Function('DCLogic', src + '\nreturn { ROOMS, initState, reduce, PhoneHTML, PanelHTML, SheetHTML };')(class {});
const show = (o, evs, part) => { const st = api.initState(o); (evs || []).forEach((e) => api.reduce(st, e[0], e[1])); const R = api.ROOMS[st.room]; const h = api.PhoneHTML(R, st); if (part) console.log(api.PanelHTML(R, st).replace(/<svg.*?<\/svg>/g, '<svg/>')); return h.length; };
console.log(show({ room: 's1' }), show({ room: 's1', view: 'walk' }), show({ room: 's2' }), show({ room: 's2', view: 'walk' }));
console.log(show({ room: 's2' }, [['tasks']]), show({ room: 's1', view: 'walk' }, [['asks']]), show({ room: 's1' }, [['stall', 'B02']]), show({ room: 's1', view: 'walk' }, [['stall', 'B02']]));
show({ room: 's1' }, [], 1); show({ room: 's1', view: 'walk' }, [], 1); show({ room: 's2' }, [], 1);
