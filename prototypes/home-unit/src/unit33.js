/* =====================================================================
   UNIT · the unit map, round 8 · actions in any task, and which way the room points · interactive prototype · Sentri · 9 Dec 2026
   Round 7's to-do, task card and details are unchanged. New in this round:
   - Actions: the round button by the search swaps the bottom card for a drawer. No shade: the map and everything above stay as
     they are and still move. The drawer lists the room's actions by area (Home's hues on the icons); it scrolls
   - an action asks which pigs on the same map: the bottom card says "Select pigs / for treatment", then "3 selected".
     Only pigs the action fits lift. The pig you stood at comes in already picked
   - turning: one button turns the room half a circle; a walk turns it by itself at the end of a lane. Doors are landmarks, named for where they lead.
     The door button asks which door you are at and turns the room (ROOMS holds both ways round; ROOM is the one in use).
     "Turn round" at the far end of a walk turns it too
   C = numbers, STR = words, ROOMS, DOORS, TASKS and ACTIONS = fixture, pure view maths, one state object + events, render functions.
   ===================================================================== */
const C = { W: 390, H: 844, TOP: 96, GLIDE: 560, STEP: 380, TOAST: 2200, FAR: 0.68, PEN_S: 2.1, TARGET: 5, FLOAT: 62, DOOR: 104, AHEAD: 0.6, GAP: 14,
  SHEET: { sow: 216, loose: 200 }, CARD: 72, CHIPS: 58, NEXT: 68, LIST_TOP: 40, LIST_ROW: 56, LIST_MAX: 4, LIST_PEEK: 30, DOTS: 26, MORE: { head: 80, label: 36, kpi: 96, row: 52, job: 64, foot: 84 }, MENU: { grab: 14, head: 56, rail: 44, first: 26, label: 34, grid: 92, who: 108, peek: 46, peekC: 56, pad: 4, gap: 12, one: 208 }, DOORS: { head: 52, row: 56, pad: 8 }, BAR: { head: 48, row: 54, pad: 6, line: 30, gap: 8 }, PEN: { top: 92, row: 56, pad: 22 }, SOLO: { head: 56, row: 54, strip: 46, gap: 10, pad: 14 }, SPIN: 200, SWIPE: 40, BATCH: { heat: 6, of: 14 } };
const STR = {
  search: 'Pig or pen', roomName: 'Gestation 2', about: 'B45 · Gestating · 31d', toCheck: 'to check', inHeat: 'in heat', heatOf: (a, b) => `${a} of ${b} in heat`,
  pigs: (n) => (n === 1 ? '1 pig' : `${n} pigs`), loose: 'Loose', stalls: 'Stalls', heat: 'In heat', signs: 'Signs', done: 'Done',
  door: 'Door', leave: 'Leave Gestation 2', leaveNote: (t) => (t ? `Prototype: Home opens. ${t} stays in progress there` : 'Prototype: Home opens'), zoomOut: 'Zoom out', closeDrawer: 'Close', stall: (p, n) => `${p}, stall ${n}`,
  actions: 'Actions', special: 'Only for some pigs', goOn: (name, n) => `${name}: go on with ${n} selected`, noneHere: (name, who) => `${name}: no ${who} pigs in this room`, scan: 'Scan', next: 'Next', back: 'Back', turn: 'Turn round', turnRoom: 'Turn the room round', turnNote: 'Prototype: the room turns with you here, as in the app today', profile: 'Pig profile', profileNote: 'Prototype: the pig\u2019s profile opens here. Not designed yet',
  looseN: (n) => `${n} loose`, signsYesterday: 'Signs yesterday', identify: 'Identify', count: 'Count',
  ownPage: (t) => `Prototype: the ${t} record opens here, not drawn in this round. Marked done`, fewer: 'One fewer', oneMore: 'One more',
  toDoHere: 'To do here', closeTask: (t) => `Close ${t}`, overview: 'Overview', less: 'Less', notInHeat: 'Not in heat', target: (n) => `target ${n}`, doneHere: 'Done here', toDo: (n) => `<b>${n}</b> to do`, allChecked: 'All checked', allDone: 'All done',
  jobs: (n) => `<b>${n}</b> ${n === 1 ? 'job' : 'jobs'} to do`, jobsLeft: (n) => `<b>${n}</b> ${n === 1 ? 'job' : 'jobs'} left`, few: (n) => `<b>${n}</b> left`, fromAgent: 'From the agent', signsOf: (n) => `${n} ${n === 1 ? 'sign' : 'signs'}`,
  thisUnit: 'This unit', batchAll: 'Batch 34 · all units', inHeatTarget: 'In heat · target', signsLook: 'Signs, look again', leftUntil: 'Left · until Fri', weanToHeat: 'Weaning to heat', taskOverview: 'Task overview', sopEnd: 'SOP, End task',
  overviewNote: 'Prototype: the task\u2019s own page opens here. It is designed with the task, not with the unit', jobsLabel: 'Jobs', showOnMap: (n) => `Show ${n} on the map`, tickJob: (n) => `${n}, done`,
  closeActions: 'Close Actions', selectPigs: 'Select pigs', selected: (n) => `${n} selected`, selectedB: (n) => `<b>${n}</b> selected`, cont: 'Continue', cancelAct: (n) => `Cancel ${n}`,
  pensLeft: (n) => `${n} ${n === 1 ? 'pen' : 'pens'} left`, markAll: 'Mark done', markAllDone: 'Mark all done', askTitle: 'Ask', anyPigs: 'any pigs', anyPigsCap: 'Any pigs', ofPigs: (a, b) => `${a} of ${b} pigs`, pickFor: (w) => `${w}: pick the pigs`, openDetails: (w) => `${w}: open the details`, closeTask: (w) => `Close ${w}`, foldTask: 'Minimise', backToTask: (w) => `Back to ${w}`, tickAsk: 'Ask done', roomNote: (w) => `${w} done`, today: 'Today', backToday: 'Back to today’s tasks', openToDo: 'Open the to-do', foldToDo: 'Minimise the to-do', asks: (n) => (n === 1 ? 'Ask' : 'Asks'), askOpen: (w) => `Ask from ${w}, read it`, toRecord: 'To record', toTick: 'To tick off', leftN: (n) => `${n} left`, showAll: 'Show everything again', showLeft: 'show what is left on the map', doneOpen: 'Done: open the checklist', closeList: 'Close', things: (n) => `${n} things`, homeNote: (t) => `Prototype: back to Home. ${t} is done for Gestation 2`,
  pensLook: (n) => `<b>${n}</b> ${n === 1 ? 'pen' : 'pens'} to look at`, pensSeen: 'Every pen looked at', nothingHere: 'Nothing waits here', inRoom: 'In this room today', wholeRoom: 'Whole room', pensN: (n) => `${n} ${n === 1 ? 'pen' : 'pens'}`,
  fillNote: (t) => `Prototype: the ${t} record opens here, not drawn in this round. Filled in`, openLeft: (t, n, w) => `${t} is done here. ${n} ${w} not measured`,
  openTask: (t) => `Open ${t}`, markDone: (t) => `${t}, done here`, ofDone: (a, b) => `${a} of ${b} done`, ofSaid: (a, b, w) => `${a} of ${b} ${w.toLowerCase()}`, all: 'All', pigsMarked: (n) => `${n} pigs marked on the map`,
  doneNote: (t) => `${t} is done here`, roundNote: (t) => `${t}: this round is done here`, here: 'Here', going: 'Going on', aboutTask: 'About', howTo: 'How to do it', pigsInHeat: 'Pigs in heat', backTo: 'Back to Gestation 2',
  pnote: { list: 'Prototype: the list of pigs in heat opens here', sop: 'Prototype: the task\u2019s steps open here', end: 'Prototype: End task opens here. It is a placeholder on the Home board' },
  whichDoor: 'Which door are you at?', closeDoors: 'Close', aisle: (l) => `Aisle ${l.join('\u2013')}`, doorFor: (d) => `${d}, door`,
  actNote: (name, who) => `Prototype: the ${name} form opens here for ${who}. Then you are back here`, notDoneYet: 'Mark not done', closeDetails: 'Close the details', details: 'Details',
};
const HUE = { ground: '#e4ebdb', floor: '#edf1e7', aisle: '#dde6d2', dot: '#c2cdb5', pen: '#f6f8f1', edge: '#c9d2bd', wall: '#9fac8f', flat: '#e6ebdd', flatEdge: '#d2dac6', empty: '#d9e0cf', ink: '#20291f', quiet: '#657060',
  go: '#276640', wall: '#cfd8c3', dash: '#b9c4ab' };
// only two answers get a mark on the map: one hue each. "Not in heat" gets none
const SAID = { heat: { wash: '#dcebd3', edge: '#b3d2a5', ink: '#285a35' }, signs: { wash: '#f6ecd2', edge: '#e2cf9c', ink: '#7a5a12' } };
const MARK = { Wrench: 'M14.6 6.2a4.2 4.2 0 0 0-5.3 5.3L4 16.8V20h3.2l5.3-5.3a4.2 4.2 0 0 0 5.3-5.3l-2.6 2.6-2.3-.6-.6-2.3z', Tag: 'M4.5 4.5h6.6l8.4 8.4-6.6 6.6-8.4-8.4zM8.6 8.6v.01', Tally: 'M6 6v12M10 6v12M14 6v12M18 6v12M3.5 15.5l17-7', Foster: 'M6.5 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.5 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.5 11.5a5.5 5.5 0 0 1 11 0M15 9.6l2.5 1.9 1.9-2.5', Award: 'M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM9 13.2L7.5 20l4.5-2.5 4.5 2.5-1.5-6.8', Door: 'M4.5 20h15M7 20V5.5A1.5 1.5 0 0 1 8.5 4h7A1.5 1.5 0 0 1 17 5.5V20M13.6 11.5v1.6', Flag: 'M6.5 21V4M6.5 5h11l-2.2 3.5 2.2 3.5h-11', Heart: 'M12 19.5s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 7 2.3c0 5.1-7 9.4-7 9.4z',
  Resolve: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.3 12.4l2.6 2.6 4.8-5.4', Temp: 'M10 5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0zM12 9.5v7', Weight: 'M6 8h12l1.5 11.5h-15zM12 8V5M9 5h6M9.2 13.5a2.8 2.8 0 0 1 5.6 0', Gauge: 'M4 16.5a8 8 0 0 1 16 0M12 16.5l3.6-5M7 16.5h.1M17 16.5h.1',
  Layers: 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4', Missing: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.9M12 16.6v.2', Cull: 'M4 12h10M10.5 8l4 4-4 4M19 5v14',
  Move: 'M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4', Note: 'M5 5h14v10H10l-5 4zM9 9h6M9 12h4', Death: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM6 18L18 6', Mating: 'M9 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM15 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z', Abortion: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 9l6 6M15 9l-6 6', Return: 'M8 20h6a5 5 0 0 0 0-10H5M9 6l-4 4 4 4',
  Eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', Treat: 'M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z', Feed: 'M4 11h16l-1.4 6.6a2 2 0 0 1-2 1.6H7.4a2 2 0 0 1-2-1.6zM9 7.5l1.3-3M14 7.5l1-3',
  Measure: 'M3 15.5L15.5 3 21 8.5 8.5 21zM7.5 11l2 2M10.5 8l2 2M13.5 5l2 2', Water: 'M12 3.5c3 3.8 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0c0-3.4 2.5-6.2 5.5-10z', Heat: 'M12 3c1 3.5 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.6 2 2.5 2.3C11.2 8 11.3 5.5 12 3z', Signs: 'M3 13c2.2-3.6 5-3.6 7.2 0s5 3.6 7.2 0c.8-1.3 1.7-2.1 2.6-2.5', search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5L20 20', scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', arrowUp: 'M12 19V5M6 11l6-6 6 6', arrowDown: 'M12 5v14M6 13l6 6 6-6', arrowLeft: 'M19 12H5M11 6l-6 6 6 6', arrowRight: 'M5 12h14M13 6l6 6-6 6', turn: 'M7 20V9a5 5 0 0 1 10 0v6M13 11l4 4 4-4', tick: 'M5 12.5l4.5 4.5L19 7', close: 'M6 6l12 12M18 6L6 18', minus: 'M5 12h14', plus: 'M12 5v14M5 12h14',
  zoomOut: 'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5', Morning: 'M9 4h6v3H9zM8 5.5H6.5A1.5 1.5 0 0 0 5 7v11.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V7a1.5 1.5 0 0 0-1.5-1.5H16M9 13l2 2 4-4', Jobs: 'M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z', Preg: 'M3 12h4l2-5 4 10 2-5h6' };

/* ---------- fixture: Gestation 2. Two aisles off one corridor; the door at the bottom, stall 1 by the door ---------- */
const ROOM0 = (() => {
  const LW = 152, PITCH = 72, BASE = 14 * PITCH + 16, pens = [], lanes = [];   // a stall is 64 tall: room for her tag, the pen number and a status line
  const STATUS = ['Weaned 4d', 'Pregnant 47d', 'Bred 19d', 'Pregnant 82d', 'Weaned 5d', 'Gilt 235d', 'Pregnant 61d', 'Bred 21d', 'Pregnant 33d', 'Weaned 3d', 'Pregnant 96d', 'Gilt 228d'];
  const due = (s) => /^(Weaned|Gilt)|^Bred (1[89]|2[0-4])d/.test(s);
  // the one fact a heat check turns on: how long since what makes her due (weaning, service, her last heat)
  const why = (s, k) => { const d = +s.match(/\d+/)[0];
    if (/^Weaned/.test(s)) return [`Weaned ${d} days ago`, `Weaned ${d}d`];
    if (/^Bred/.test(s)) return [`Served ${d} days ago`, `Served ${d}d`];
    if (/^Gilt/.test(s)) return k % 2 ? [`Last heat ${17 + (k % 5)} days ago`, `Last heat ${17 + (k % 5)}d`] : ['No heat yet', 'No heat yet'];
    return [s, s]; };
  const tagOf = (i) => { const t = 120000 + ((i * 7919 + 4567) % 870000); return String(t % 10000 ? t : t + 3167); };   // six digits: the longest tag the app takes today
  // one sow from her place in the herd list, so each lane keeps its sows whatever the pens beside it hold
  const sowAt = (k) => { const s = STATUS[(k * 5) % STATUS.length], w = why(s, k), d = due(s);
    return { tag: tagOf(k), status: s, due: d, why: w[0], short: w[1], last: d && k % 4 === 0 ? 'signs' : null }; };
  let lk = 0; const looseSows = (n, d) => Array.from({ length: n }, (_, i) => { const isDue = i < d, s = isDue ? ['Weaned 4d', 'Bred 19d', 'Gilt 235d', 'Weaned 5d'][(lk + i) % 4] : ['Pregnant 47d', 'Pregnant 82d', 'Pregnant 61d'][i % 3], w = why(s, lk + i);
    return { tag: tagOf(500 + lk++), status: s, due: isDue, why: w[0], short: w[1], last: isDue && i === 1 ? 'signs' : null }; });
  // lane A: loose pens; lane B: group pens (stalls 1–4 at the far wall, 5–8 at the near one, loose floor between) and one loose pen; C, D: stalls
  const A = { id: 'A', x: 12, w: LW, alley: 0, gate: 'r' }, B = { id: 'B', x: 226, w: LW, alley: 0, gate: 'l' }, Cc = { id: 'C', x: 442, w: LW, alley: 1, gate: 'r' }, D = { id: 'D', x: 656, w: LW, alley: 1, gate: 'l' };
  lanes.push(A, B, Cc, D);
  const APART = 24;   // between two pens of a lane
  [[6, 2], [5, 0], [7, 3], [4, 1], [6, 0]].forEach(([n, d], i) => pens.push({ code: 'A0' + (i + 1), kind: 'loose', lane: 'A', box: { x: A.x, y: BASE - 182 - i * (182 + APART), w: LW, h: 182 }, n, due: d, loose: looseSows(n, d) }));
  // a group pen: stalls stand against its far and near walls ('v'); some pens also have stalls lying in the middle ('h').
  // What is left between them is floor, where its loose pigs are. Stalls are numbered the way you walk them
  let gk = 0, seat = 0;
  // a group pen: stalls along both walls, or with two more rows back to back in the middle. The walkway inside a pen is narrower than the gap
  // between two pens, so a pen with many rows never reads as its neighbours
  const WALK = 18, SIMPLE = 164 + WALK, ISLAND = 318 + 2 * WALK;
  const groupPen = (code, y, n, d, island) => {
    const h = island ? ISLAND : SIMPLE, box = { x: B.x, y, w: LW, h }, stalls = [], sw = (box.w - 12) / 4;
    const row = (y) => { for (let c = 0; c < 4; c++) add({ x: box.x + 6 + c * sw + 1.5, y: box.y + y, w: sw - 3, h: 76 }); };   // every row is numbered left to right
    const add = (b) => stalls.push({ n: stalls.length + 1, box: b, sow: seat++ % 7 === 3 ? null : sowAt(gk++) });
    row(6);
    if (island) { row(82 + WALK); row(160 + WALK); }
    row(h - 82);
    pens.push({ code, kind: 'group', lane: 'B', box, stalls, n, due: d, loose: looseSows(n, d) });
  };
  groupPen('B01', BASE - SIMPLE, 6, 3, false); groupPen('B02', BASE - SIMPLE - ISLAND - APART, 5, 0, true); groupPen('B03', BASE - 2 * SIMPLE - ISLAND - 2 * APART, 4, 2, false);
  pens.push({ code: 'B04', kind: 'loose', lane: 'B', box: { x: B.x, y: 16, w: LW, h: BASE - 2 * SIMPLE - ISLAND - 3 * APART - 16 }, n: 8, due: 2, loose: looseSows(8, 2) });
  let ck = 21;
  for (const L of [Cc, D]) for (let i = 0; i < 14; i++) {
    const n = i + 1; pens.push({ code: L.id + String(n).padStart(2, '0'), kind: 'stall', lane: L.id, box: { x: L.x, y: BASE - (i + 1) * PITCH + 6, w: LW, h: PITCH - 8 }, sow: (n * 3 + L.id.charCodeAt(0)) % 11 === 0 ? null : sowAt(ck++) });
  }
  const lane = (id) => lanes.find((l) => l.id === id);
  return { box: { x: 4, y: 8, w: 812, h: BASE }, bottom: BASE + 8, lanes, lane, pens, alleys: [{ x: 168, w: 54 }, { x: 598, w: 54 }], wall: { x: 398, w: 24 },
    views: [{ x: 0, lanes: ['A', 'B'] }, { x: 430, lanes: ['C', 'D'] }], pen: (c) => pens.find((p) => p.code === c) };
})();
// the room's doors, as the farm layout has them: which aisle each opens on, and at which end. far: the end away from stall 1
const DOORS = [{ id: 'cor', name: 'Corridor', alley: 0, far: false }, { id: 'g1', name: 'Gestation 1', alley: 1, far: false }, { id: 'g3', name: 'Gestation 3', alley: 1, far: true }];   // rooms in series: a door is named for the room it leads to
// the same room seen from its far end: every place turned half a circle about the room's middle. Pens and stalls keep their codes and
// their pigs; only where they are drawn changes. Their order follows the eye again: the door end first, a pen's stalls row by row from the left
const turnRoom = (R) => { const X = 2 * R.box.x + R.box.w, Y = 2 * R.box.y + R.box.h, fb = (b) => ({ x: X - b.x - b.w, y: Y - b.y - b.h, w: b.w, h: b.h });
  const lanes = R.lanes.map((l) => ({ ...l, x: X - l.x - l.w, gate: l.gate === 'r' ? 'l' : 'r' }));
  const pens = R.pens.map((p) => ({ ...p, box: fb(p.box), ...(p.stalls ? { stalls: p.stalls.map((q) => ({ ...q, box: fb(q.box) })).sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x) } : {}) })).reverse();
  return { ...R, lanes, lane: (id) => lanes.find((l) => l.id === id), pens, pen: (c) => pens.find((p) => p.code === c),
    alleys: R.alleys.map((a) => ({ ...a, x: X - a.x - a.w })), wall: { ...R.wall, x: X - R.wall.x - R.wall.w }, views: R.views.map((v) => ({ ...v, x: X - v.x - C.W })) }; };
// low: the door is at the bottom of the screen, where you stand
const seen = (R, turned) => ({ ...R, turned, doors: DOORS.map((d) => ({ ...d, low: d.far === turned })) });
const ROOMS = [seen(ROOM0, false), seen(turnRoom(ROOM0), true)];
let ROOM = ROOMS[0];
// every entry point (a draw, a tap, a drag) first takes the room its own phone is looking at
let MANY = false, KSET = null, KONLY = null;
const use = (st) => { ROOM = ROOMS[st.turned ? 1 : 0]; MANY = !!st.many; KSET = st.kset; KONLY = st.only || null; };
const active = (q) => (KSET ? KSET.includes(q.id) : MANY || !q.extra);
// today's tasks in this room, in the plan's order. Heat check is drawn in full; the others only mark their pigs on the map.
// A task may have jobs: each is its own layer of pigs on the map and a chip on the task's card. A job with a note is a reminder: only words.
// agent: the farm's agent asked for it
const TASKS = [
  { id: 'morning', name: 'Morning check', icon: 'Morning', how: 'Check drinkers in C and D', parts: [
    { id: 'monitor', kind: 'note', hue: 'health', name: 'Monitor', icon: 'Eye', left: (n) => `<b>${n}</b> to look at`, about: 'Lame, off feed, thin', spots: { C08: 'Lame · day 2', D07: 'Off feed · day 1', 'B03:2': 'Thin · day 3' }, loose: {} },
    { id: 'feed', kind: 'note', hue: 'routine', short: 'Feed', name: 'Feed change', icon: 'Feed', left: (n) => `<b>${n}</b> to change`, about: 'From 2.5 to 3.0 kg', spots: { C04: '2.5 to 3.0 kg', C05: '2.5 to 3.0 kg', D05: '2.5 to 3.0 kg' }, loose: {} },
    { id: 'backfat', kind: 'request', hue: 'measure', verb: 'Measure', val: '17 mm', said: 'Measured', name: 'Backfat', icon: 'Measure', agent: true, auto: true, left: (n) => `<b>${n}</b> to measure`, about: 'A sample, any pigs', need: 5, spots: {}, loose: {} },
    { id: 'water', kind: 'ask', hue: 'plain', name: 'Ask', icon: 'Note', from: 'M. Jansen', when: 'Yesterday 16:40', note: 'Check every drinker in lanes C and D. Two were dripping yesterday. Tag any that still leak so maintenance can find them.', spots: {}, loose: {} },
    { id: 'ask2', extra: true, kind: 'ask', hue: 'plain', name: 'Ask', icon: 'Note', from: 'M. Jansen', when: 'Today 06:10', note: 'Leave the lights on in lane A. The electrician comes at nine.', spots: {}, loose: {} },
    { id: 'bcs', extra: true, kind: 'request', verb: 'Score', val: '3', said: 'Scored', hue: 'measure', name: 'Body score', short: 'Score', icon: 'Gauge', about: 'A sample, any pigs', need: 3, spots: {}, loose: {} },
    { id: 'weight', extra: true, kind: 'request', verb: 'Weigh', val: '212 kg', said: 'Weighed', hue: 'measure', name: 'Weight', icon: 'Weight', about: 'A sample, any pigs', need: 3, spots: {}, loose: {} },
    { id: 'temp', extra: true, kind: 'note', hue: 'health', name: 'Temperature', short: 'Temp', icon: 'Temp', about: 'Marked by the vet', spots: { C03: 'Temperature', D06: 'Temperature' }, loose: {} },
    { id: 'pnote', extra: true, kind: 'note', hue: 'routine', name: 'Note', icon: 'Note', about: 'From the last shift', spots: { C07: 'Note' }, loose: {} },
    { id: 'dose', extra: true, kind: 'note', hue: 'health', name: 'Dose', icon: 'Treat', about: '', spots: { D10: 'Dose' }, loose: {} },
    { id: 'care', extra: true, kind: 'note', hue: 'health', name: 'Care', icon: 'Heart', about: '', spots: { D10: 'Care' }, loose: {} },
  ] },
  { id: 'heat', name: 'Heat check', icon: 'Heat', day: 'Day 2 of 3', how: 'Stand-test with the boar · until Fri' },
  { id: 'preg', name: 'Pregnancy check', icon: 'Preg', said: 'Checked', left: (n) => `<b>${n}</b> to check`, spots: { C09: 'Served 28d', C11: 'Served 29d', C13: 'Served 28d', D06: 'Served 30d', D08: 'Served 28d', D11: 'Served 29d' }, loose: {} },
  // a prescribed course: every dose after the first is planned work, so it is a task of its own, never a job inside Morning check
  { id: 'treat', name: 'Treatment', icon: 'Treat', said: 'Treated', left: (n) => `<b>${n}</b> ${n === 1 ? 'dose' : 'doses'} due`, spots: { C06: 'Amoxicillin · 2 of 3', D09: 'Amoxicillin · 2 of 3', 'B03:3': 'Amoxicillin · 2 of 3', C10: 'Meloxicam · 1 of 1' }, loose: { A02: 1 } },
  { id: 'move', name: 'Transfer to Farrowing 1', icon: 'Move', said: 'Moved', left: (n) => `<b>${n}</b> to move`, spots: { C12: 'Farrows in 5d', C14: 'Farrows in 5d', D13: 'Farrows in 6d' }, loose: {} },
  { id: 'vacc', name: 'Vaccination', icon: 'Jobs', said: 'Vaccinated', total: 12, left: (n) => `<b>${n}</b> to vaccinate`, spots: {}, loose: {} },
];
// every ad hoc action, all shown in every room, in one list. hue: its kind, on the icon only. for: how the card ends "Select pigs ..."
// who: the production status an action is gated by; fits: the statuses it applies to. Those sit in a second box, and a pig one does not fit cannot be picked
// note: it has no pigs to pick here, or is not designed yet: the prototype only says so
const AREA = { health: ['#f7dfe0', '#8a2f3a'], breed: ['#dcebd3', '#285a35'], routine: ['#efe6d3', '#6a5124'], measure: ['#dde7ee', '#2f4f66'], plain: ['#e9ece4', '#20291f'] };
const ALL = [
  { id: 'treat', name: 'Treatment', icon: 'Treat', hue: 'health', for: 'for treatment' }, { id: 'symptom', name: 'Symptom', icon: 'Flag', hue: 'health', for: 'with a symptom' }, { id: 'care', name: 'Care level', icon: 'Heart', hue: 'health', for: 'for a care level' }, { id: 'resolve', name: 'Resolve', icon: 'Resolve', hue: 'health', for: 'that are well again' },
  { id: 'temp', name: 'Temperature', icon: 'Temp', hue: 'health', for: 'for temperature' }, { id: 'move', name: 'Move', icon: 'Move', hue: 'routine', for: 'to move' }, { id: 'note', name: 'Note', icon: 'Note', hue: 'routine', for: 'for a note' }, { id: 'feed', name: 'Feed', icon: 'Feed', hue: 'routine', for: 'for a feed change' },
  { id: 'fault', name: 'Fault', icon: 'Wrench', hue: 'routine', note: 'Prototype: Report a fault opens here. It is about the room, so no pigs are picked. Not designed yet' },
  { id: 'count', name: 'Count', icon: 'Tally', hue: 'routine', note: 'Prototype: Count opens here. Walk the room and scan or type ear tags, so every pig’s place is right. Not designed yet' },
  { id: 'identity', name: 'Identity', icon: 'Tag', hue: 'routine', note: 'Prototype: Identity opens here. Add an electronic tag or a farm tag to a pig. Not designed yet' },
  { id: 'weight', name: 'Weight', icon: 'Weight', hue: 'measure', for: 'to weigh' }, { id: 'backfat', name: 'Backfat', icon: 'Measure', hue: 'measure', for: 'for backfat' }, { id: 'bcs', name: 'Body score', icon: 'Gauge', hue: 'measure', for: 'for a body score' },
  { id: 'missing', name: 'Missing', icon: 'Missing', hue: 'plain', for: 'that are missing' }, { id: 'cull', name: 'Cull', icon: 'Cull', hue: 'plain', for: 'to cull' }, { id: 'death', name: 'Death', icon: 'Death', hue: 'plain', for: 'that died' },
  { id: 'heat', name: 'Heat', icon: 'Heat', hue: 'breed', for: 'in heat', who: 'Open', fits: ['open'] }, { id: 'return', name: 'Returned', icon: 'Return', hue: 'breed', for: 'back in heat', who: 'Bred', fits: ['served'] }, { id: 'abortion', name: 'Abortion', icon: 'Abortion', hue: 'breed', for: 'that aborted', who: 'Pregnant', fits: ['served'] }, { id: 'foster', name: 'Foster', icon: 'Foster', hue: 'breed', for: 'to foster', who: 'Lactating', fits: ['lactating'] },
  { id: 'breeder', name: 'Breeder', icon: 'Award', hue: 'breed', for: 'to keep as breeders', who: 'Growing', fits: ['growing'] },
];
const actionOf = (id) => ALL.find((x) => x.id === id);
// the statuses of the pigs in this room: a gated action none of them can take is grey in its place, and cannot be pressed
const HERE = ['open', 'served'];
const offered = (x) => !x.fits || x.fits.some((q) => HERE.includes(q));
const statusOf = (sow) => (sow.due ? 'open' : 'served');
const fitsAct = (st, sow) => { const x = actionOf(st.act); return !!sow && (!x.fits || x.fits.includes(statusOf(sow))); };
const picked = (st) => Object.values(st.apicks).filter(Boolean).length;
const taskOf = (id) => TASKS.find((t) => t.id === id);
// keys: "C07" a stall on its own, "B03:2" stall 2 in group pen B03, "B03~2" the third loose sow in B03
const sKey = (p, st) => (st ? `${p.code}:${st.n}` : p.code);
const lKey = (p, i) => `${p.code}~${i}`;
const sowOf = (p, st) => (st ? st.sow : p.sow);
const stallIn = (p, n) => (n ? p.stalls.find((q) => q.n === n) : null);
const last4 = (tag) => tag.slice(-4);
const same = (a, b) => !!a && !!b && a.pen === b.pen && (a.n || null) === (b.n || null);

/* ---------- state ---------- */
// task: the task open, or null (the to-do shows). part: the job whose chip is on. more: the details are open. menu: the Actions drawer is open (it takes the bottom card's place). act: the action that is asking which pigs; apicks: the pigs picked for it
// turned: the room is drawn from its far end. held: the turn, stopped half way (a board frame)
// fin: tasks marked done in this room. pdone: jobs ticked. did: pigs done in the tasks this round does not draw. v: how the to-do is laid out ('A' rows, 'B' two across)
// level: 'room' (widest) | 'aisle' | 'pen'. tab: 'stalls' | 'loose' inside a pen. card: 'task' (only the floating card) | 'sow' | 'loose' (a drawer)
// ans: 'heat' | 'signs' | 'no' by key. counted: a pen's loose sows are passed (true, or a tally { heat, signs }). picks: loose sows ticked
function initial(start = '', v = 'A') {
  const st = { v, task: 'heat', part: {}, more: false, cv: 'A', tc: false, bv: 'A', page: null, before: {}, seen: {}, solo: false, fold: true, pv: 'V2', many: false, kset: null, tick: {}, only: null, ask: null, got: {}, rv: null, sv: false, src: 'home', via: 'home', lmin: false, menu: false, menuEnd: false, mv: 'two', area: 'general', menuTo: null, act: null, apicks: {}, turned: false, held: false, listEnd: false, fin: { vacc: true }, pdone: {}, did: {}, level: 'room', alley: 0, pen: null, tab: 'stalls', card: 'task', at: null, from: null, focusY: null, focus: null, ans: {}, counted: {}, picks: [], counting: false, tally: { heat: 0, signs: 0 }, view: null, framed: 0 };
  st.ans['C03'] = 'heat'; st.ans['D02'] = 'no'; st.ans['B02:5'] = 'heat'; st.ans['C02'] = 'no'; st.ans['A01~0'] = 'heat'; st.counted['A01'] = true; st.ans['D04'] = 'signs'; st.ans['C01'] = 'signs';   // earlier this morning
  const [a, b] = start.split(':');
  const stand = (code) => { const [pc, n] = code.split('.'); st.at = { pen: pc, n: n ? +n : null }; st.card = 'sow'; st.level = n ? 'pen' : 'aisle'; st.pen = n ? pc : null; st.alley = /^[CD]/.test(pc) ? 1 : 0; };
  if (a === 'none' || a === 'list') st.task = null;
  if (a === 'task') st.task = b;
  if (a === 'taskc') { st.task = b || 'heat'; st.tc = true; }
  if (a === 'page') { st.task = b || 'heat'; st.page = 'task'; }
  if (a === 'last') { st.task = 'morning'; st.pdone.monitor = true; st.pdone.feed = true; st.pdone.backfat = true; }   // one job left: its ring ends the task here
  if (a === 'sroom') { st.task = null; st.sv = true; st.src = start.includes('home') ? 'home' : 'room'; st.lmin = start.includes('bar'); st.pv = 'N'; st.rv = 'A'; if (b === 'fin') { st.fin.morning = true; st.tick = { monitor: true, feed: true, water: true }; st.got = { backfat: 5 }; } }
  if (a === 'finm') { st.task = null; st.fin.morning = true; ['monitor', 'feed', 'backfat', 'water'].forEach((q) => (st.pdone[q] = true)); }
  const see = (...ks) => ks.forEach((k) => (st.seen[k] = true)), fill = (...ks) => ks.forEach((k) => { st.seen[k] = true; st.did['backfat/' + k] = true; });
  if (a === 'solo') { st.task = 'morning'; st.solo = true; const tk = start.split(':'); st.rv = tk.includes('rv0') ? null : tk.includes('rvB') ? 'B' : tk.includes('rvC') ? 'C' : 'A'; st.more = tk.includes('check') || tk.includes('ask'); if (tk.includes('ask')) st.ask = 'water'; if (tk.includes('askd')) st.tick = { water: true }; if (tk.includes('rec')) st.got = { backfat: 2, bcs: 3, weight: 1 }; if (tk.includes('full')) st.got = { backfat: 5, bcs: 3, weight: 3 }; if (tk.includes('pick')) { st.act = 'backfat'; st.apicks = { C06: true }; } if (tk.includes('rec')) ['backfat/C02', 'backfat/C08', 'bcs/C06', 'bcs/D08', 'bcs/C08', 'weight/D02'].forEach((k) => (st.did[k] = true)); if (tk.includes('alltick') || tk.includes('full')) st.tick = { monitor: true, feed: true, water: true }; if (tk.includes('onlyw')) st.only = 'weight'; if (tk.includes('full')) MORN.parts.forEach((q) => Object.keys(q.spots).forEach((k) => (st.did[`${q.id}/${k}`] = true))); if (tk.includes('mid')) { st.tick = { monitor: true }; ['backfat/C02', 'backfat/C08', 'bcs/C06', 'bcs/D08', 'bcs/C08', 'weight/D02'].forEach((k) => (st.did[k] = true)); } st.kset = tk.includes('m2') ? ['monitor', 'feed'] : tk.includes('a2') ? ['monitor', 'feed', 'backfat', 'water', 'ask2'] : tk.includes('a0') ? ['monitor', 'feed', 'backfat'] : tk.includes('k8') ? ['monitor', 'feed', 'backfat', 'water', 'bcs', 'weight', 'temp', 'pnote'] : tk.includes('k0') ? [] : tk.includes('k1') ? ['monitor'] : tk.includes('k6') ? ['monitor', 'feed', 'backfat', 'water', 'bcs', 'weight'] : null; st.pv = ['V1', 'V2', 'V3', 'L', 'M', 'N'].find((x) => tk.includes(x)) || 'V2'; st.many = tk.includes('many'); if (tk.includes('near')) { st.level = 'aisle'; st.alley = 1; st.focusY = 520; } if (b === 'near') { st.level = 'aisle'; st.alley = 1; st.focusY = 520; } if (b === 'some') { st.level = 'aisle'; st.alley = 1; st.focusY = 520; fill('C08'); see('C04', 'D07'); } if (b === 'open') st.fold = false; if (tk.includes('S')) { st.sv = true; st.src = tk.includes('room') ? 'room' : 'home'; st.via = st.src; if (!tk.includes('min') && !st.act) st.more = true; } }
  if (a === 'mnear') { st.task = 'morning'; st.level = 'aisle'; st.alley = 1; st.focusY = 520; }
  if (a === 'mpen' || a === 'mfill') { st.task = 'morning'; stand(b); see(b.replace('.', ':')); if (a === 'mfill') fill(b.replace('.', ':')); }
  if (a === 'mhalf') { st.task = 'morning'; st.level = 'aisle'; st.alley = 1; st.focusY = 520; fill('C08'); see('C04', 'C05', 'D05', 'D07'); }
  if (a === 'mlast') { st.task = 'morning'; see('C04', 'C05', 'D05', 'D07', 'B03:2'); fill('C08', 'C02', 'D04', 'D10'); }
  if (a === 'mall') { st.task = 'morning'; see('C04', 'C05', 'D05', 'D07', 'B03:2'); fill('C08', 'C02', 'D04', 'D10', 'B01:6'); }
  if (start.split(':').includes('tabs')) st.bv = 'B';
  if (a === 'part') { st.task = 'morning'; st.part.morning = b; }
  if (a === 'more') { st.task = b || 'heat'; st.more = true; }
  if (a === 'refin') { st.task = 'heat'; st.fin.heat = true; }
  if (a === 'pdone') { st.task = 'morning'; st.pdone.monitor = true; st.pdone.water = true; }
  if (a === 'near') { st.task = 'morning'; st.part.morning = b; st.level = 'aisle'; st.alley = 1; st.focusY = 520; }
  if (a === 'aisle') { st.level = 'aisle'; st.alley = +b || 0; }
  if (a === 'walk') stand(b || 'C01');
  if (a === 'loose') { st.level = 'pen'; st.pen = b; st.tab = 'loose'; st.card = 'loose'; st.alley = 0; st.ans[lKey(ROOM.pen(b), 0)] = 'heat'; st.picks = [1]; }
  if (a === 'listend') { st.task = null; st.listEnd = true; }
  if (a === 'menu') st.menu = true;
  if (a === 'menuend') { st.menu = true; st.menuEnd = true; }
  if (a === 'acts') { const c = start.split(':')[2]; st.menu = true; st.mv = b || 'two'; if (c === 'end') st.menuEnd = true; else if (c) { st.area = c; st.menuTo = c; } }
  if (a === 'pigmenu') { stand(b || 'C05'); st.menu = true; }
  if (a === 'act') st.act = b || 'treat';
  if (a === 'acting') { st.act = b || 'treat'; st.level = 'aisle'; st.alley = 1; st.focusY = 520; st.apicks = b === 'heat' ? { C05: true } : { C08: true, D07: true }; }
  if (a === 'pigact') { stand(b || 'C05'); st.act = 'treat'; st.apicks = { [b || 'C05']: true }; }
  if (a === 'actpen') { const c = b || 'A02'; st.act = 'move'; st.level = 'pen'; st.pen = c; st.tab = 'loose'; st.alley = 0; st.apicks = { [`${c}~0`]: true, [`${c}~2`]: true, [`${c}~3`]: true }; }
  if (a === 'turning') st.held = true;
  if (a === 'turned') { st.turned = true; st.level = 'aisle'; st.alley = 1; }
  if (a === 'walkend' || a === 'walked') { const due = ROOM0.pens.filter((q) => q.kind === 'stall' && q.lane === 'C' && q.sow && q.sow.due); due.slice(0, -1).forEach((q) => (st.ans[q.code] = st.ans[q.code] || 'no')); stand(due[due.length - 1].code); }
  if (a === 'fin') { st.task = null; st.fin.heat = true; }
  if (start.split(':')[2] === 'B' && (a === 'act' || a === 'acting' || a === 'pigact')) st.cv = 'B';
  { const tk = start.split(':'); if (tk.includes('S')) { st.sv = true; if (tk.includes('room')) { st.src = 'room'; st.via = 'room'; } } }
  use(st); st.view = target(st, true); st.framed = dock(st);
  if (a === 'walked') { Object.assign(st, reduce(st, 'next')[0]); use(st); st.view = target(st, true); st.framed = dock(st); }   // one Next on: the room has turned
  return st;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a pig's drawer steps aside while the bottom belongs to Actions, or to an action picking its pigs; it comes back after
const drawer = (st) => !st.menu && !st.act && st.card in C.SHEET;
// the floating card's height at rest, and what the bottom of the screen holds: the drawer, or that card
const listH = (st) => st.sv && st.lmin ? 64 : (st.sv ? 64 : C.LIST_TOP) + Math.min(TASKS.length, C.LIST_MAX) * C.LIST_ROW + (TASKS.length > C.LIST_MAX ? (st.v === 'B' ? C.DOTS : C.LIST_PEEK) : 8);   // four rows; the fifth is cut so it reads as more
const kOf = (st) => MORN.parts.filter((q) => (st.kset ? st.kset.includes(q.id) : !q.extra));
const kReq = (st, q) => { if (q.need) return { all: q.need, done: Math.min(q.need, st.got[q.id] || 0) }; const ks = Object.keys(q.spots); return { all: ks.length, done: ks.filter((k) => st.did[`${q.id}/${k}`]).length }; };
const kOpen = (st, q) => (q.kind === 'request' ? kReq(st, q).done < kReq(st, q).all : !st.tick[q.id]);
const nH = (st) => { const ks = kOf(st), rec = ks.filter((q) => q.kind === 'request'), tk = ks.filter((q) => q.kind !== 'request'), btn = tk.some((q) => !st.tick[q.id]) || !rec.some((q) => kOpen(st, q));
  if (st.more && st.ask) return 120;   // the ask's drawer takes its text's height once it is drawn
  if (st.more) return (st.sv ? 70 : 76) + (rec.length ? 30 + rec.length * 62 : 0) + (tk.length ? 30 + tk.length * 62 : 0) + (rec.length && tk.length ? 10 : 0) + (btn ? 88 : 20);
  if (st.sv) { const op = ks.filter((q) => kOpen(st, q)), ni = op.filter((q) => q.kind !== 'ask').length + (op.some((q) => q.kind === 'ask') ? 1 : 0); const rows = Math.ceil(ni / 2); return 64 + (ni ? 24 + rows * 24 + (rows - 1) * 12 + 10 : 0); } if (st.only) return 72; const open = ks.filter((q) => kOpen(st, q)), asks = open.filter((q) => q.kind !== 'note').length, n = open.length - asks, rows = Math.ceil(n / 2);
  const rq = !asks ? 0 : st.rv === 'C' ? 8 + 88 + (n ? 12 : 4) : st.rv ? 4 + asks * 60 + (n ? 4 : 0) : 9 + asks * 48; return 64 + rq + (n ? (asks ? 1 : 9) + 12 + rows * 24 + (rows - 1) * 12 + 14 : 8); };
const soloH = (st) => { const n = MORN.parts.filter((q) => (st.kset ? st.kset.includes(q.id) : !q.extra)).length, rows = n > 4 ? 2 : 1; return st.more ? 18 + 60 + n * 62 + 88 : 64 + (n ? 9 + 12 + rows * 24 + (rows - 1) * 12 + 14 : 8); };
const hoverH = (st) => { if (st.act) return C.CARD; if (st.sv && st.task && !st.solo) return hoverH({ ...st, sv: false }) + 20; const t = taskOf(st.task), B = C.BAR; return !t ? listH(st) : t.id === 'morning' && st.solo ? (st.pv === 'N' ? nH(st) : st.pv === 'M' ? soloH(st) : st.pv === 'L' ? (st.more ? 18 + 60 + 4 * 62 + 88 : 112) : st.pv === 'V1' ? 144 : st.pv === 'V2' ? 148 : 56 + 9 + 4 * 50 + 12) : t.id === 'morning' ? B.head + B.row + MORN.parts.filter((q) => q.kind !== 'note').length * B.line + B.gap + B.pad : t.parts && st.bv === 'B' ? B.head + C.CHIPS + B.row + B.pad : B.head + (t.parts ? Math.min(t.parts.length, 4) : 1) * B.row + B.pad; };
// its details are a drawer over the map: the map does not move for it
const moreH = (st) => { const t = taskOf(st.task), M = C.MORE; return M.head + M.label + (t.parts ? t.parts.length * M.job : t.id === 'heat' ? M.kpi + M.label + 3 * M.row : M.row) + M.foot; };
// Actions: two groups show whole, the third is cut so it reads as more; the rest scroll
const menuH = () => { const M = C.MENU; return M.grab + M.head + M.pad + 3 * M.grid + M.peek; };
const shownH = (st) => (st.menu ? menuH(st) : hoverH(st));
// the Actions drawer is docked like a pig's drawer: the map and the row by the thumb ride above it
const penDrawer = (st) => st.card === 'sow' && st.task === 'morning' && !!st.at;
const sheetH = (st) => sheetH0(st) - (st.sv ? 22 : 0);
const sheetH0 = (st) => (penDrawer(st) ? C.PEN.top + Math.max(1, atPen(keyAt(st.at)).length) * C.PEN.row + C.PEN.pad : C.SHEET[st.card]);
const dock = (st) => (drawer(st) ? sheetH(st) : st.menu ? menuH(st) : C.GAP + hoverH(st)) + (st.sv && (drawer(st) || st.menu) ? C.GAP : 0);
const winBottom = (st) => C.H - dock(st);
const floatTop = (st) => winBottom(st) - C.FLOAT;
// how far the map may go. The widest view stops where pen numbers still read: the room is wider than the screen, you pan
// an aisle with a door at its far end lets the map go a little past the wall, so the door's name can be read
const topY = (st) => (ROOM.doors.some((d) => d.alley === st.alley && !d.low) ? -48 : 0);
function bounds(st, s) { const r = ROOM.box;
  if (st.level === 'room') { const x0 = r.x - 12 / s, x1 = Math.max(x0, r.x + r.w + 12 / s - C.W / s), y1 = ROOM.bottom + 44 - (floatTop(st) - C.TOP) / s, y0 = Math.min(r.y - (ROOM.doors.some((d) => !d.low) ? 50 : 10) / s, y1); return [x0, x1, y0, y1]; }
  if (st.level === 'aisle') { const x = ROOM.views[st.alley].x; return [x, x, topY(st), ROOM.bottom + C.DOOR - (winBottom(st) - C.TOP)]; }
  const t = target(st, true); return [t.x - 50, t.x + 50, t.y - 70, t.y + 70]; }
// where the map looks. Widest: the door end first, or where you just were. An aisle fills the width; a pen fills the window.
// In the aisle, where you stand sits low in the window so the way ahead shows above it
function target(st, reset) {
  const top = C.TOP, bot = floatTop(st), win = bot - top;
  if (st.level === 'room') { const s = C.FAR, [x0, x1, y0, y1] = bounds(st, s), f = st.focus, keep = !reset && st.view && st.view.s === s;
    return { s, x: clamp(keep ? st.view.x : f ? f.x - C.W / 2 / s : x0, x0, x1), y: clamp(keep ? st.view.y : f ? f.y - win / 2 / s : y1, y0, y1) }; }
  if (st.level === 'pen') {
    const p = ROOM.pen(st.pen), s = C.PEN_S, half = win / 2 / s; let cy = p.box.y + p.box.h / 2;
    if (st.at && st.at.n && half * 2 < p.box.h) { const b = stallIn(p, st.at.n).box; cy = clamp(b.y + b.h / 2, p.box.y + half - 4, p.box.y + p.box.h - half + 4); }
    else if ((st.tab === 'loose' || p.kind === 'loose') && half * 2 < p.box.h + 8) cy = p.box.y - 5 + half;   // its loose sows start at the top
    return { s, x: p.box.x + p.box.w / 2 - C.W / 2 / s, y: cy - ((top + bot) / 2 - C.TOP) / s };
  }
  const v = ROOM.views[st.alley], max = ROOM.bottom + C.DOOR - (winBottom(st) - C.TOP);   // the door end in sight: you walk in from the bottom
  const here = !reset && st.view && st.view.s === 1 && st.view.x === v.x;
  let y = here ? st.view.y + dock(st) - st.framed : st.focusY != null ? st.focusY - win / 2 : max;
  if (st.card === 'sow' && st.at) { const b = ROOM.pen(st.at.pen).box; y = b.y + b.h / 2 - win * C.AHEAD; }
  else if (st.from) { const b = ROOM.pen(st.from).box; y = clamp(y, b.y + b.h + 8 - win, b.y - 8); }
  return { s: 1, x: v.x, y: clamp(y, topY(st), max) };
}
const sx = (v, fx) => (fx - v.x) * v.s, sy = (v, fy) => (fy - v.y) * v.s + C.TOP;
const lerp = (a, b, t) => ({ s: a.s + (b.s - a.s) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// how much detail a depth shows: pen numbers from the widest view on, each sow's fact as you come close. It follows the zoom, so nothing pops
const nearAisle = (v) => clamp((v.s - C.FAR) / (1 - C.FAR), 0, 1), nearPen = (v) => clamp((v.s - 1.25) / 0.6, 0, 1);

/* ---------- what the task wants, counts, the walk (pure) ---------- */
const stallsOf = (p) => (p.kind === 'group' ? p.stalls.map((s) => [p, s]) : p.kind === 'stall' ? [[p, null]] : []);
// what the open task wants at a stall: nothing, or the answer so far (heat check) and the line under her tag
// what the map shows for the open task: the task itself, or the part of it that is picked
const partOf = (st, t) => (t && t.parts ? t.parts.find((q) => q.id === st.part[t.id]) || null : null);
// the layers the map shows for the open task: the task itself; or the job whose chip is on; or, with no chip on, every job not ticked yet
const layers = (st) => { const t = taskOf(st.task); if (!t) return []; if (!t.parts) return [t]; const q = partOf(st, t); return (q ? [q] : t.parts).filter((x) => !st.pdone[x.id]); };
/* ---------- Morning check is one walk. What waits at a pen is a note (something to know: nothing comes back, never ticked) or a request (a value comes back: it marks itself done).
   An ask is for the whole room and lives on the bar. The map only says that a pen has something; the pen says what ---------- */
const MORN = TASKS.find((t) => t.id === 'morning');
const atPen = (key) => MORN.parts.filter((q) => q.spots[key] && active(q) && (!KONLY || q.id === KONLY)).map((q) => ({ q, text: q.spots[key] }));
const mornKeys = [...new Set(MORN.parts.filter((q) => !q.extra).flatMap((q) => Object.keys(q.spots)))];
const reqOpen = (st, key) => atPen(key).some((h) => h.q.kind === 'request' && !st.did[`${h.q.id}/${key}`]);
// a note's mark clears once its pen was opened; a request's when its value is in
const mornClear = (st, key) => (st.pv === 'N' ? atPen(key).every((h) => (h.q.kind === 'request' ? st.did[`${h.q.id}/${key}`] : st.tick[h.q.id])) : !!st.seen[key] && !reqOpen(st, key));
const mornLeft = (st) => mornKeys.filter((k) => !mornClear(st, k)).length;
const reqs = (st) => MORN.parts.filter((q) => q.kind === 'request').map((q) => { const ks = Object.keys(q.spots); return { q, all: ks.length, done: ks.filter((k) => st.did[`${q.id}/${k}`]).length }; });
const waits = (st, x) => { const p = ROOM.pen(x.pen), k = sKey(p, stallIn(p, x.n)); return atPen(k).length > 0 && !mornClear(st, k); };
const kindB = (q) => `<u class="k-b" style="background:${AREA[q.hue][0]};color:${AREA[q.hue][1]}">${svg(MARK[q.icon], 14, 'currentColor', 2.1)}</u>`;
const kindLeft = (st, q) => Object.keys(q.spots).filter((k) => (q.kind === 'request' ? !st.did[`${q.id}/${k}`] : !st.seen[k])).length;
function mark(st, p, s) { const sow = sowOf(p, s), key = sKey(p, s); if (!sow) return null;
  if (st.act) return fitsAct(st, sow) ? { a: st.apicks[key] ? 'pick' : 'can', html: `<i>${sow.short}</i>` } : null;   // an action asking which pigs: the pigs it fits lift, the others lie flat
  if (!st.task) return null;
  if (st.task === 'heat') return sow.due ? { a: st.ans[key], html: says(sow, st.ans[key]) } : null;
  if (st.task === 'morning' && st.solo) { const here = atPen(key); if (!here.length) return null; const clear = mornClear(st, key), seen = clear ? 'seen' : '';
    const some = (max) => { const list = here.length > max ? here.slice(0, max - 1) : here; return list.map((h) => kindB(h.q)).join('') + (here.length > max ? `<em class="k-more">+${here.length - list.length}</em>` : ''); };
    return { a: clear ? 'did' : null, html: here.length > 1 ? `<i class="k-l multi ${seen}">${some(5)}</i>` : `<i class="k-l ${seen}">${kindB(here[0].q)}<span>${here[0].text}</span></i>`, big: `<i class="k-l multi ${seen}">${some(4)}</i>`, dots: clear ? '' : some(2) }; }
  if (st.task === 'morning') return atPen(key).length ? { a: mornClear(st, key) ? 'did' : null, html: `<i>${sow.short}</i>` } : null;   // only that something waits here, never which kind
  for (const L of layers(st)) { const f = (L.spots || {})[key]; if (f) return { a: st.did[`${L.id}/${key}`] ? 'did' : null, html: `<i>${f}</i>`, L }; } return null; }
function looseMark(st, p, i) { const sow = p.loose[i]; if (st.act) return fitsAct(st, sow) ? { a: st.apicks[lKey(p, i)] ? 'pick' : 'can', html: '' } : null; if (!st.task) return null;
  if (st.task === 'heat') { if (!sow.due) return null; const a = st.ans[lKey(p, i)] || (st.counted[p.code] ? 'no' : undefined); return { a, html: says(sow, a) }; }
  for (const L of layers(st)) if (i < ((L.loose || {})[p.code] || 0)) return { a: st.did[`${L.id}/${lKey(p, i)}`] ? 'did' : null, html: `<i>${Object.values(L.spots)[0]}</i>`, L }; return null; }
const stallsLeft = (st, p) => stallsOf(p).filter(([q, s]) => { const m = mark(st, q, s); return m && !m.a; }).length;
const looseLeft = (st, p) => (p.loose ? p.loose.filter((_, i) => { const m = looseMark(st, p, i); return m && !m.a; }).length : 0);
const dueIn = (st, p) => stallsLeft(st, p) + looseLeft(st, p);
const left = (st) => ROOM.pens.reduce((a, p) => a + dueIn(st, p), 0);
// what a job still has: its pigs, or 1 for a reminder; nothing once it is ticked
const partLeft = (st, t, q) => (st.pdone[q.id] ? 0 : q.note ? 1 : left({ ...st, task: t.id, part: { ...st.part, [t.id]: q.id } }));
const leftOf = (st, id) => { const t = taskOf(id); return id === 'morning' ? mornLeft(st) : t.parts ? t.parts.reduce((a, q) => a + partLeft(st, t, q), 0) : left({ ...st, task: id }); };
const inHeat = (st) => Object.values(st.ans).filter((a) => a === 'heat').length + Object.values(st.counted).reduce((a, c) => a + (c.heat || 0), 0);
const heatIn = (st, p) => (p.loose ? p.loose.filter((_, i) => st.ans[lKey(p, i)] === 'heat').length + ((st.counted[p.code] || {}).heat || 0) : 0);
const doneNow = (st) => !!st.task && leftOf(st, st.task) === 0;
const notHeat = (st) => Object.values(st.ans).filter((a) => a === 'no').length + ROOM.pens.reduce((a, p) => a + (p.loose && st.counted[p.code] ? p.loose.filter((w, i) => w.due && !st.ans[lKey(p, i)]).length - ((st.counted[p.code].heat || 0) + (st.counted[p.code].signs || 0)) : 0), 0);
const signsN = (st) => Object.values(st.ans).filter((a) => a === 'signs').length + Object.values(st.counted).reduce((a, c) => a + (c.signs || 0), 0);
// the sows of this check on the side you are walking, door first
function side(st) { const p = ROOM.pen(st.at.pen);
  if (st.at.n) return p.stalls.filter((s) => s.sow && s.sow.due).map((s) => ({ pen: p.code, n: s.n }));
  return ROOM.pens.filter((q) => q.kind === 'stall' && q.lane === p.lane && q.sow && q.sow.due).map((q) => ({ pen: q.code, n: null })); }
const keyAt = (at) => { const p = ROOM.pen(at.pen); return sKey(p, stallIn(p, at.n)); };
// what the button on the right does next: the next sow still to check, the pen's loose sows, out of the pen, or turn round at the far end
function ahead(st) { const s = side(st), i = s.findIndex((x) => same(x, st.at)), to = s.slice(i + 1).find((x) => !st.ans[keyAt(x)]);
  if (to) return { to };
  if (st.at.n) { const n = looseLeft(st, ROOM.pen(st.at.pen)); return n ? { loose: n } : { out: true }; }
  return { turn: true }; }
// the walk's two arrows are always a pair: left and right along a row of stalls in a pen, down and up along the alley.
// They never mix, also when the next pig stands in another row
const way = (st, back) => (st.at && st.at.n ? (back ? 'Left' : 'Right') : back ? 'Down' : 'Up');
function behind(st) { const s = side(st), i = s.findIndex((x) => same(x, st.at)); return i > 0 ? s[i - 1] : null; }
// work waiting off the screen, by the side it is on: the built app's chips. Up and down stand in the alley; left and right at the top, off the pens
function beyond(st) { const out = { left: 0, right: 0, up: 0, down: 0 }; if (!st.task || st.level === 'pen') return out; const v = st.view, bot = floatTop(st);
  for (const p of ROOM.pens) { const n = dueIn(st, p); if (!n) continue; const cx = sx(v, p.box.x + p.box.w / 2), cy = sy(v, p.box.y + p.box.h / 2);
    if (cx < 0) out.left += n; else if (cx > C.W) out.right += n; else if (cy < C.TOP - 6) out.up += n; else if (cy > bot + 6) out.down += n; }
  return out; }

/* ---------- render ---------- */
const svg = (d, size, col, w = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const at = (x, y, w, h, style, inner = '', attrs = '') => `<div ${attrs} style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${inner}</div>`;
// the pin on a pen: its code, then how many pigs wait there
const pin = (place, n, on, k, o = 1) => `<span class="p-pin ${on ? 'on' : ''}" style="transform:scale(${(0.88 + 0.12 * k).toFixed(3)});margin-bottom:${(7 * k).toFixed(1)}px;opacity:${o}"><b>${place}</b><i>${n}</i><u style="opacity:${k}"></u></span>`;
// what a sow in the check says under her tag: what you answered, or what she showed yesterday, or the one fact that makes her due
function says(sow, a) {
  if (a === 'heat') return `<i class="heat">${svg(MARK.Heat, 13, SAID.heat.ink, 2.2)}${STR.heat}</i>`;
  if (a === 'signs') return `<i class="signs">${svg(MARK.Signs, 13, SAID.signs.ink, 2.4)}${STR.signs}</i>`;
  return sow.last ? `<i class="signs">${STR.signsYesterday}</i>` : `<i>${sow.short}</i>`;
}
// a stall, alone in the aisle or inside a group pen. Its number always reads. A pig the task still wants lifts it white;
// In heat and Signs colour it; everything else lies flat. Close up, her tag and her fact appear
function cell(st, p, s, x, y, w, h, k, live, op = 1) {
  const sow = sowOf(p, s), m = mark(st, p, s), a = m && m.a, mine = !!m, due = mine && (!a || a === 'can' || a === 'pick');
  const me = !st.act && st.card === 'sow' && same(st.at, { pen: p.code, n: s ? s.n : null }), big = !!s, rad = Math.min(big ? 13 : 10, h * 0.28, w * 0.2), label = s ? s.n : p.code;
  let bg = HUE.flat, sh = `inset 0 0 0 1px ${HUE.flatEdge}`;
  if (!sow) { bg = 'transparent'; sh = `inset 0 0 0 1px ${HUE.empty}`; }
  else if (a === 'heat' || a === 'signs') { bg = SAID[a].wash; sh = `inset 0 0 0 1px ${SAID[a].edge}`; }
  else if (due) { bg = '#fff'; sh = `0 ${(1 + k).toFixed(1)}px ${(2 + 6 * k).toFixed(1)}px rgba(20,28,18,.17),0 0 0 1px rgba(20,28,18,.07)`; }
  if (me || a === 'pick') sh += `,0 0 0 3px ${HUE.go}`;
  const tick = a === 'pick' ? `<span class="l-tick">${svg(MARK.tick, 15, '#fff', 3)}</span>` : '';
  let inner = '';
  if (big && k > 0.02) {   // a stall inside a pen is narrow: its number, then her tag and her line, stacked
    const who = mine && a !== 'no' ? `<span class="c-who"><b>${last4(sow.tag)}</b>${m.big || m.html}</span>` : '';
    inner = `<div class="c-in big" style="opacity:${k.toFixed(2)}"><span class="c-code ${due ? 'due' : ''}">${label}</span>${who}</div>`;
  } else if (!big) {
    // far away only the pen number, in the middle (it still reads when the screen's edge cuts the lane); close up it moves to the top right corner and her tag and status come in beside and under it
    const kw = clamp((k - 0.45) / 0.55, 0, 1), who = mine && a !== 'no' && kw > 0.02 ? `<span class="c-who" style="opacity:${kw.toFixed(2)}"><b>${last4(sow.tag)}</b>${m.html}</span>` : '';   // her tag comes in once the pen number has moved out of its way
    const far = (a === 'heat' || a === 'signs') && k < 0.98 ? `<span class="c-mark" style="opacity:${(1 - k).toFixed(2)}">${svg(a === 'heat' ? MARK.Heat : MARK.Signs, 16, SAID[a].ink, 2.2)}</span>` : '';
    const codeAt = m && m.dots ? `right:calc(${((1 - k) * 50).toFixed(1)}% + ${(12 * k - 7 * (1 - k)).toFixed(1)}px);transform:translateX(${((1 - k) * 50).toFixed(1)}%);` : `right:calc(${((1 - k) * 50).toFixed(1)}% + ${(12 * k).toFixed(1)}px);transform:translateX(${((1 - k) * 50).toFixed(1)}%);`;   // a marked pen far away: its number moves right, its icons take the left
    const dots = m && m.dots && k < 0.98 ? `<span class="k-far" style="opacity:${(1 - k).toFixed(2)}">${m.dots}</span>` : '';
    inner = `<div class="c-in">${who}${far}${dots}<span class="c-code ${due ? 'due' : ''}" style="${codeAt}top:${((h - 16) / 2 * (1 - k) + 10 * k).toFixed(1)}px;font-size:${(12 + k).toFixed(1)}px">${label}</span></div>`;
  }
  return at(x, y, w, h, `border-radius:${rad}px;background:${bg};box-shadow:${sh};opacity:${op};${me ? 'z-index:2;' : ''}`, inner + tick,
    sow && live ? `class="c" data-act="stall" data-pen="${p.code}" data-n="${s ? s.n : ''}" role="button" aria-label="${s ? STR.stall(p.code, s.n) : p.code}${mine ? ', ' + sow.tag : ''}"` : 'class="c"');
}
// a pen's loose sows, each a key, two to a row (the built app's Loose tab). Tick the ones showing heat, then answer
function keys(st, p, w, h, o) {
  const n = p.loose.length, rows = Math.ceil(n / 2), pad = 12, gap = 8, kh = Math.min(68, (h - pad * 2 - (rows - 1) * gap) / rows), kw = (w - pad * 2 - gap) / 2, heat = st.task === 'heat'; let out = '';
  p.loose.forEach((sow, i) => { const m = looseMark(st, p, i), a = m && m.a, on = (st.card === 'loose' && st.picks.includes(i)) || a === 'pick', due = m && (!a || a === 'can' || a === 'pick');
    let bg = HUE.flat, sh = `inset 0 0 0 1px ${HUE.flatEdge}`;
    if (a === 'heat' || a === 'signs') { bg = SAID[a].wash; sh = `inset 0 0 0 1px ${SAID[a].edge}`; } else if (due) { bg = '#fff'; sh = '0 2px 8px rgba(20,28,18,.17),0 0 0 1px rgba(20,28,18,.07)'; }
    if (on) sh += `,0 0 0 3px ${HUE.go}`;
    out += at(pad + (i % 2) * (kw + gap), pad + Math.floor(i / 2) * (kh + gap), kw, kh, `border-radius:14px;background:${bg};box-shadow:${sh}`,
      `<b class="${m ? '' : 'off'}">${last4(sow.tag)}</b>${m && a !== 'no' ? m.html : ''}${on ? `<span class="l-tick">${svg(MARK.tick, 15, '#fff', 3)}</span>` : ''}`,
      `class="l-key" ${m ? `data-act="tick" data-pen="${p.code}" data-n="${i + 1}" role="button" aria-pressed="${on}" aria-label="${sow.tag}"` : ''}`); });
  return `<div style="position:absolute;inset:0;opacity:${o}">${out}</div>`;
}

function renderMap(st) {
  const v = st.view, k = nearAisle(v), kp = nearPen(v), r = ROOM.box, open = st.pen || st.from, away = 1 - kp; let h = '';
  if (away > 0.02) {
    // the room drawn as a plan: one floor, the wall between its aisles, each aisle a textured walk with a door at its foot
    h += at(sx(v, r.x), sy(v, r.y), r.w * v.s, r.h * v.s, `border-radius:${18 * Math.min(1, v.s + 0.2)}px;background:${HUE.floor};box-shadow:inset 0 0 0 1.5px #fff,0 1px 0 ${HUE.edge};opacity:${away}`);
    h += at(sx(v, ROOM.wall.x), sy(v, r.y + 10), ROOM.wall.w * v.s, (r.h - 20) * v.s, `border-radius:6px;background:${HUE.wall};opacity:${away}`);
    ROOM.alleys.forEach((a, ai) => {
      // an aisle runs out through the wall where it has a door, and stops short of the wall where it has none
      const cx = sx(v, a.x + a.w / 2), d = Math.max(5, 9 * v.s), lo = ROOM.doors.find((q) => q.alley === ai && q.low), hi = ROOM.doors.find((q) => q.alley === ai && !q.low);
      const ya = hi ? r.y : r.y + 6, yb = lo ? r.y + r.h : r.y + r.h - 6, rt = hi ? 0 : 6 * v.s, rb = lo ? 0 : 6 * v.s;
      h += at(sx(v, a.x + 3), sy(v, ya), (a.w - 6) * v.s, (yb - ya) * v.s, `border-radius:${rt}px ${rt}px ${rb}px ${rb}px;background-color:${HUE.aisle};background-image:radial-gradient(${HUE.dot} ${Math.max(0.6, 0.9 * v.s)}px,transparent ${Math.max(0.8, 1.1 * v.s)}px);background-size:${d}px ${d}px;opacity:${away}`);
      h += at(cx, sy(v, 30), 0, (ROOM.bottom - 60) * v.s, `border-left:1.5px dashed ${HUE.dash};opacity:${away * 0.8}`);
      for (const y of [ROOM.bottom - 136, ROOM.bottom / 2, 140]) h += at(cx - 11, sy(v, y), 22, 22, `border-radius:50%;background:${HUE.aisle};display:grid;place-items:center;opacity:${away}`, svg(MARK.up, 18, '#8b977e', 2.2));
      // each door is named for where it leads; the one you said you are at reads a little stronger
      const tag = (q, y) => at(cx - 60, y, 120, 24, `text-align:center;font-size:13px;line-height:24px;white-space:nowrap;color:${HUE.quiet};opacity:${away}`, q.name, 'class="m-door"');
      if (lo) h += tag(lo, sy(v, ROOM.bottom) + 6); if (hi) h += tag(hi, sy(v, r.y) - 30);
    });
  }
  for (const p of ROOM.pens) {
    const mineOp = p.code === open ? 1 : away; if (mineOp < 0.02) continue;   // inside a pen, only that pen
    const x = sx(v, p.box.x), y = sy(v, p.box.y), w = p.box.w * v.s, hh = p.box.h * v.s;
    if (x > C.W || x + w < 0 || y > C.H || y + hh < 0) continue;
    if (p.kind === 'stall') { h += cell(st, p, null, x, y, w, hh, k, st.level === 'aisle', mineOp); continue; }
    const d = dueIn(st, p), inside = st.level === 'pen' && st.pen === p.code, lk = inside && st.tab === 'loose' ? kp : 0, heat = st.task === 'heat' && heatIn(st, p);
    const cap = (o) => (o < 0.02 ? '' : `<span class="p-cap ${heat ? 'heat' : ''}" style="opacity:${o};height:${(16 * o).toFixed(1)}px">${heat ? `${svg(MARK.Heat, 13, SAID.heat.ink, 2.2)}${heat} ${STR.inHeat}` : STR.pigs(p.n)}</span>`);
    const name = (t) => `<span class="p-code" style="font-size:${(13 + 2 * k).toFixed(1)}px">${t}</span>`;
    const gate = ROOM.lane(p.lane).gate, g = 15 * v.s;   // the gate swings into the aisle: a plan's door arc
    let inner = `<svg class="p-gate" width="${g}" height="${g}" viewBox="0 0 15 15" style="${gate === 'r' ? 'right' : 'left'}:${-g}px;top:${hh / 2 - (ROOM.turned ? 0 : g)}px;transform:scale(${gate === 'l' ? -1 : 1},${ROOM.turned ? -1 : 1});opacity:${k}" aria-hidden="true"><path d="M0 15V0A15 15 0 0 1 15 15z" fill="${HUE.floor}" stroke="${HUE.dash}" stroke-width="1.2"/></svg>`;
    if (p.kind === 'group' && lk < 0.98) {
      for (const s of p.stalls) inner += cell(st, p, s, sx(v, s.box.x) - x, sy(v, s.box.y) - y, s.box.w * v.s, s.box.h * v.s, kp, inside, 1 - lk);
      // from outside, the pin says how many wait in the pen. Inside there is no label on the floor: the tabs at the top carry Loose
      if (kp < 0.98) inner += `<div class="p-mid over" style="opacity:${1 - kp}">${d ? pin(p.code, d, false, k) : name(p.code)}</div>`;
    } else if (p.kind === 'loose') {
      inner += `<i class="p-hatch" style="${ROOM.turned ? 'bottom:auto;top:5px;border-radius:8px 8px 0 0;' : ''}height:${Math.round(13 * v.s)}px;opacity:${(0.5 + 0.5 * k) * (1 - kp)}"></i><div class="p-mid" style="opacity:${1 - kp}">${d ? pin(p.code, d, false, k) : name(p.code)}${cap(k)}</div>`;
    }
    const kk = p.kind === 'loose' ? kp : lk; if (inside && kk > 0.02) inner += keys(st, p, w, hh, kk);
    h += at(x, y, w, hh, `border-radius:${Math.min(14, 12 * v.s)}px;background:${HUE.pen};box-shadow:inset 0 0 0 1.5px ${HUE.wall},inset 0 0 0 ${(1.5 + 2.5 * Math.min(1, v.s)).toFixed(1)}px #fff;opacity:${mineOp}`,
      inner, `class="p-pen" data-act="${st.level === 'aisle' ? 'open' : ''}" data-pen="${p.code}" ${st.level === 'aisle' ? `role="button" aria-label="${p.code}${d ? `, ${d} ${STR.toCheck}` : ''}"` : ''}`);
  }
  return h;
}

// the top says where you are: the room, which leaves it; or the pen you went into, with its Stalls | Loose.
// By the thumb, on the map: one round button (closes the drawer, or zooms out; never Home), search with scan, Actions. Beside the room's name: the door you are at
function renderChrome(st) {
  const v = st.view, top = floatTop(st), kp = nearPen(v), inPen = st.level === 'pen', p = ROOM.pen(st.pen || st.from || 'B01'), n = (x) => (x ? `<span class="u-n">${x}</span>` : svg(MARK.tick, 16, SAID.heat.ink, 2.8));
  const tab = (id, word, c) => `<button class="u-tab ${st.tab === id ? 'on' : ''}" data-act="tab" data-a="${id}" role="tab" aria-selected="${st.tab === id}">${word}${st.task && !st.act ? n(c) : ''}</button>`;
  const head = p.kind === 'group' ? `<div class="u-tabs" role="tablist">${tab('stalls', STR.stalls, stallsLeft(st, p))}${tab('loose', STR.loose, looseLeft(st, p))}</div>` : `<i>${STR.pigs(p.n)}${st.task && looseLeft(st, p) ? ` · ${looseLeft(st, p)} ${STR.toCheck}` : ''}</i>`;
  const room = `<button class="u-room" data-act="leave" aria-label="${st.sv && st.src === 'home' ? STR.backToday : STR.leave}" style="opacity:${clamp(1 - kp * 2.5, 0, 1)};${inPen ? 'pointer-events:none' : ''}">${svg(MARK.left, 22, HUE.ink, 2.2)}${st.solo && (st.pv === 'V1' || st.pv === 'L') ? `<span class="u-rt"><b>${taskOf(st.task).name}</b><i>${STR.roomName}</i></span>` : st.sv && st.src === 'home' ? STR.today : STR.roomName}</button>`;
  const door = true ? `<button class="u-turn" data-act="turn" aria-label="${STR.turnRoom}" style="opacity:${clamp(1 - kp * 2.5, 0, 1)};${inPen ? 'pointer-events:none' : ''}">${svg(MARK.turn, 22, 'currentColor', 2.1)}</button>` : '';
  const pen = kp > 0.5 ? `<div class="u-penhead" style="opacity:${(kp - 0.5) * 2};${inPen ? '' : 'pointer-events:none'}"><b>${p.code}</b>${head}</div>` : '';
  const b = beyond(st), alley = ROOM.alleys.map((a) => sx(v, a.x + a.w / 2)).filter((x) => x > 40 && x < C.W - 40).sort((x, y) => Math.abs(x - C.W / 2) - Math.abs(y - C.W / 2))[0] ?? C.W / 2;
  const edge = (dir, x, y, vert) => (b[dir] ? `<button class="u-edge u-fl ${vert ? 'v' : ''}" data-act="edge" data-a="${dir}" aria-label="${b[dir]} ${STR.toCheck}, ${dir}" style="left:${x}px;top:${y}px">${dir === 'left' || dir === 'up' ? svg(MARK[dir], 16, '#fff', 2.8) : ''}${b[dir]}${dir === 'right' || dir === 'down' ? svg(MARK[dir], 16, '#fff', 2.8) : ''}</button>` : '');
  const edges = edge('left', C.W - (b.right ? 132 : 68), 41) + edge('right', C.W - 68, 41) + edge('up', alley - 22, C.TOP + 2, true) + edge('down', alley - 22, top - 62, true);
  const step = drawer(st) ? `<button class="hf-mapback u-fl" data-act="dismiss" aria-label="${STR.closeDrawer}" style="top:${top}px">${svg(MARK.close, 22, HUE.ink, 2.2)}</button>`
    : st.level !== 'room' ? `<button class="hf-mapback u-fl" data-act="back" aria-label="${STR.zoomOut}" style="top:${top}px">${svg(MARK.zoomOut, 22, HUE.ink, 2.2)}</button>` : '';
  return `<div class="u-topfill"></div><div class="u-botfill" style="top:${top - 22}px;height:${C.H - top + 22}px"></div><div class="hf-status">7:40</div><div class="u-toprow">${room}${door}</div>${pen}${edges}${step}
    <div class="u-search u-fl" role="button" style="top:${top}px;left:${step ? 76 : 14}px">${svg(MARK.search, 20, HUE.ink)}<span>${STR.search}</span><span role="button" aria-label="${STR.scan}" class="u-scan">${svg(MARK.scan, 22, HUE.ink)}</span></div>
    <button class="u-more u-fl ${st.menu ? 'on' : ''}" data-act="menu" aria-label="${STR.actions}" aria-pressed="${st.menu}" style="top:${top}px">···</button>`;
}

/* ---------- the bottom card: the room's to-do, or the task you are on; and its details ---------- */
const ttl = (st, w) => `<span class="q-ttl"><b>${w}</b>${st.src === 'home' ? `<small>${STR.roomName}</small>` : ''}</span>`;   // the room is named once: in the top left when you walked in, under the name when you came from the day's tasks
const tile = (t, fin, small) => `<span class="h-tile ${fin ? 'fin' : ''} ${small ? 'sm' : ''}">${svg(fin ? MARK.tick : MARK[t.icon], small ? 19 : 22, '#285a35', fin ? 2.4 : 1.9)}</span>`;
// to-do first, in the plan's order; what is done here sinks to the end
const ordered = () => TASKS;
// one line under the task's name. Heat check: its result against the target, never "to check" (it does not ask for an answer on every pig).
// A chip does not change the line (the chip says its own number); a reminder's words show here, having no pigs to mark
function line(st, t) { const q = partOf(st, t), n = leftOf(st, t.id), fin = !!st.fin[t.id], lead = fin ? `${STR.done} · ` : '';
  if (t.id === 'heat') { const sg = signsN(st); return `${lead}<b>${inHeat(st)}</b> ${STR.inHeat} · ${STR.target(C.TARGET)}${sg ? ` · ${STR.signsOf(sg)}` : ''}`; }
  if (q && q.note && !st.pdone[q.id]) return q.note;
  if (t.parts) { const k = t.parts.filter((x) => partLeft(st, t, x)).length; return k ? lead + (fin ? STR.jobsLeft(k) : STR.jobs(k)) : STR.allDone; }
  return n ? lead + (fin ? STR.few(n) : t.left(n)) : STR.allDone; }
const totalOf = (t) => t.total ?? Object.keys(t.spots).length + Object.values(t.loose).reduce((a, b) => a + b, 0);
// one mark for done, everywhere: a ring. It fills as records come in, and a tap finishes it. A dashed ring fills only by its records and cannot be tapped
const ringSvg = (done, frac, auto) => `<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">${done
  ? `<circle cx="14" cy="14" r="13" fill="#2f6b3f"/><path d="M8.6 14.4l3.6 3.6 7.2-7.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
  : `<circle cx="14" cy="14" r="12" fill="none" stroke="#7f8b72" stroke-width="2" ${auto ? 'stroke-dasharray="3.2 3.08"' : ''}/>${frac > 0 ? `<circle cx="14" cy="14" r="12" fill="none" stroke="#2f6b3f" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="${(frac * 75.4).toFixed(1)} 75.4" transform="rotate(-90 14 14)"/>` : ''}`}</svg>`;
const ring = (act, arg, label, done, frac, auto) => (auto
  ? `<span class="h-ring auto" role="img" aria-label="${label}">${ringSvg(done, frac, true)}</span>`
  : `<button class="h-ring" data-act="${act}" data-a="${arg}" role="checkbox" aria-checked="${!!done}" aria-label="${label}">${ringSvg(done, frac, false)}</button>`);
// a task that records every pig ends by its records; Heat check and a checklist end by the worker's word
const autoT = (t) => !t.parts && t.id !== 'heat' && Object.keys(t.spots || {}).length > 0;
const partAll = (q) => Object.keys(q.spots).length + Object.values(q.loose).reduce((a, b) => a + b, 0);
const partFrac = (st, t, q) => { const all = partAll(q); return st.pdone[q.id] ? 1 : all ? (all - partLeft(st, t, q)) / all : 0; };
const partsDone = (st, t) => t.parts.filter((q) => !partLeft(st, t, q)).length;
const taskFrac = (st, t) => (t.id === 'morning' ? (mornKeys.length - mornLeft(st)) / mornKeys.length : t.parts ? partsDone(st, t) / t.parts.length : autoT(t) ? (totalOf(t) - leftOf(st, t.id)) / totalOf(t) : 0);
function renderHover(st) {
  const x = (act, label) => `<button class="u-x" data-act="${act}" aria-label="${label}">${svg(MARK.close, 22, HUE.ink, 2)}</button>`;
  const grab = `<div class="h-grab" aria-hidden="true"><i></i></div>`;
  const sqr = (act, label, mark) => `<button class="q-x2" data-act="${act}" aria-label="${label}">${svg(MARK[mark], 22, HUE.ink, 2)}</button>`;   // only drawers have the bar: they swipe down
  if (st.menu) {   // Actions: a drawer where the card was. One list of every action; the ones a production status gates are in a second box under a subtitle, each saying who it is for
    // a gated action this room has no pig for is grey in its place and cannot be pressed; its reason is in its name for a screen reader
    const tile = (a) => { const h = AREA[a.hue], off = !offered(a);
      return `<button class="a-tile" ${off ? `disabled aria-label="${STR.noneHere(a.name, a.who.toLowerCase())}"` : `data-act="act" data-a="${a.id}"`}><span class="a-ic" style="background:${h[0]};color:${h[1]}">${svg(MARK[a.icon], 24, 'currentColor', 1.9)}</span><span class="a-name">${a.name}</span>${a.who ? `<span class="a-who">${a.who}</span>` : ''}</button>`; };
    const grid = (list, who) => `<div class="h-white a-grid${who ? ' two' : ''}" style="height:${Math.ceil(list.length / 4) * (who ? C.MENU.who : C.MENU.grid)}px">${list.map(tile).join('')}</div>`;
    return `${grab}<div class="a-head"><span class="hf-t">${STR.actions}</span>${x('less', STR.closeActions)}</div><div class="a-body">${grid(ALL.filter((a) => !a.who))}<div class="h-label">${STR.special}</div>${grid(ALL.filter((a) => a.who), true)}</div>`;
  }
  if (st.act) {   // an action asks which pigs, on the same map: the card guides, then counts. With a pig picked the count gets the arrow a task's name has, and a tap on the card opens the action's form. Its close mark cancels the action
    const a = actionOf(st.act), n = picked(st), close = x('actx', STR.cancelAct(a.name));
    const words = (arrow) => `<span class="hf-grow"><span class="hf-t">${n ? STR.selected(n) : STR.selectPigs}${arrow && n ? svg(MARK.right, 16, '#8b977e', 2.4) : ''}</span><span class="h-sub">${a.for}</span></span>`;
    const card = (inner) => (n ? `<button class="h-open go" data-act="actgo" aria-label="${STR.goOn(a.name, n)}">${inner}</button>` : `<div class="h-open still">${inner}</div>`);
    if (st.cv === 'B') return `<div class="h-cardrow sel">${close}${card(words(false) + (n ? `<span class="h-next">${svg(MARK.arrowRight, 24, HUE.ink, 2.4)}</span>` : ''))}</div>`;
    const named = `<span class="hf-grow hug"><span class="hf-t">${a.name}</span><span class="h-sub">${n ? STR.selectedB(n) : STR.selectPigs}</span></span>${n ? `<span class="h-chev">${svg(MARK.right, 18, '#8b977e', 2.4)}</span>` : ''}`;
    return `<div class="h-cardrow named">${card(`<span class="h-tile" style="background:${AREA[a.hue][0]};color:${AREA[a.hue][1]}">${svg(MARK[a.icon], 22, 'currentColor', 1.9)}</span>` + named)}${close}</div>`;
  }
  if (!st.task) {   // no task open: the room's to-do, as the day's plan has it. A row opens its task; its ring marks it done here, and a tap on a full ring takes that back
    const row = (t) => { const fin = !!st.fin[t.id];
      return `<div class="h-item ${fin ? 'fin' : ''}"><button class="h-pick" data-act="pick" data-a="${t.id}" aria-label="${STR.openTask(t.name)}">${tile(t, false, true)}<span class="hf-t">${t.name}</span><span class="h-gap"></span>${svg(MARK.right, 18, '#8b977e', 2.2)}</button>${ring('tfin', t.id, STR.markDone(t.name), fin, taskFrac(st, t), autoT(t))}</div>`; };
    const rows = ordered(st).map(row);
    if (st.sv) { const sq = (act, label, mark) => `<button class="q-x2" data-act="${act}" aria-label="${label}">${svg(MARK[mark], 22, HUE.ink, 2)}</button>`, head = `<div class="q-head2 bar"><span></span>${ttl(st, STR.toDoHere)}${st.lmin ? sq('lopen', STR.openToDo, 'up') : sq('lfold', STR.foldToDo, 'down')}</div>`;
      return st.lmin ? head : `${head}<div class="h-list">${rows.join('')}</div>`; }
    if (st.v === 'B') { const pages = []; for (let i = 0; i < rows.length; i += C.LIST_MAX) pages.push(rows.slice(i, i + C.LIST_MAX));
      return `<div class="h-top">${STR.toDoHere}</div><div class="h-pages">${pages.map((pg) => `<div class="h-pg">${pg.join('')}</div>`).join('')}</div><div class="h-dots" aria-hidden="true">${pages.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`; }
    return `<div class="h-top">${STR.toDoHere}</div><div class="h-list">${rows.join('')}</div>`;
  }
  // a task is open: its bar. A head (the name opens the task's own page; the close mark goes back to the to-do), then what is left as rows, each ending in its ring.
  // A checklist task lists its jobs: a row shows that job's pigs on the map (again: all jobs), its ring ticks it. The last ring ends the task here
  const t = taskOf(st.task), cur = partOf(st, t), fin = !!st.fin[t.id], auto = autoT(t);
  const stat = fin ? STR.done : t.id === 'morning' ? '' : t.parts ? STR.ofDone(partsDone(st, t), t.parts.length) : t.id === 'heat' ? t.day : auto ? STR.ofSaid(totalOf(t) - leftOf(st, t.id), totalOf(t), t.said) : '';
  const head = st.sv && !st.solo ? `<div class="q-head2 bar">${sqr('close', STR.closeTask(t.name), 'close')}<button class="m-title" data-act="more" aria-label="${t.name}, ${STR.details}"><span class="q-ttl"><b>${t.name}</b>${[st.src === 'home' ? STR.roomName : '', auto ? '' : stat].filter(Boolean).length ? `<small>${[st.src === 'home' ? STR.roomName : '', auto ? '' : stat].filter(Boolean).join(' · ')}</small>` : ''}</span></button><span></span></div>` : `<div class="b-head"><button class="b-name" data-act="more" aria-label="${t.name}, ${STR.details}">${tile(t, false, true)}<span class="hf-t">${t.name}${svg(MARK.right, 16, '#8b977e', 2.4)}</span></button><span class="b-stat">${stat}</span>${x('close', STR.closeTask(t.name))}</div>`;
  if (t.id === 'morning' && st.solo) {   // in from Home, straight into this one task. One white card, nothing to open or shut: every kind with its icon (the one the pens carry) and how many are left; the room-wide ask is one of them
    const kinds = t.parts.filter((q) => (st.kset ? st.kset.includes(q.id) : !q.extra)), done = (cls) => `<button class="s-done ${cls}" data-act="sdone">${STR.done}</button>`;
    const reqLines = (st, asks) => { const rv = st.rv; if (!rv) return `<div class="a-asks">${asks.map((q) => (q.kind === 'request' ? `<button class="a-ask" data-act="act" data-a="${q.id}" aria-label="${STR.pickFor(q.name)}">${bdg(q, 'md')}<span class="a-t"><b>${q.short || q.name}</b><i> · ${STR.anyPigs}</i></span><span class="a-n"><b>${kReq(st, q).done}</b>/${kReq(st, q).all}</span>${svg(MARK.right, 18, '#566052', 2.2)}</button>` : `<button class="a-ask" data-act="askopen" data-a="${q.id}" aria-label="${STR.askOpen(q.from)}">${bdg(q, 'md')}<span class="a-t">${q.note}</span>${svg(MARK.right, 18, '#566052', 2.2)}</button>`)).join('')}</div>`;
      const chev = svg(MARK.right, 18, '#7c8577', 2.2), cnt = (q) => { const r = kReq(st, q); return `<span class="a-n"><b>${r.done}</b>/${r.all}</span>`; };
      const pick = (q) => `data-act="act" data-a="${q.id}" aria-label="${STR.pickFor(q.name)}, ${STR.ofPigs(kReq(st, q).done, kReq(st, q).all)}"`, read = (q) => `data-act="askopen" data-a="${q.id}" aria-label="${STR.askOpen(q.from)}"`;
      if (rv === 'C') { const xs = [...asks.filter((q) => q.kind === 'request'), ...asks.filter((q) => q.kind !== 'request')];
        return `<div class="a-line">${xs.map((q) => (q.kind === 'request' ? `<button class="r-tile" ${pick(q)}><span class="a-top">${bdg(q, 'xl')}${cnt(q)}</span><b class="a-m">${q.short || q.name}</b></button>` : `<button class="r-tile wide" ${read(q)}><span class="a-top">${bdg(q, 'xl')}<i class="a-s">${q.from}</i></span><span class="a-x">${q.note}</span></button>`)).join('')}</div>`; }
      const pips = (q) => { const r = kReq(st, q); return r.all > 8 ? `<i class="a-s">${STR.ofPigs(r.done, r.all)}</i>` : `<span class="a-pips" aria-hidden="true">${Array.from({ length: r.all }, (_, k) => `<i class="${k < r.done ? 'on' : ''}"></i>`).join('')}</span>`; };
      return `<div class="a-asks rv">${asks.map((q) => (q.kind === 'request' ? `<button class="a-ask" ${pick(q)}>${bdg(q, 'xl')}<span class="a-two"><b class="a-m">${q.short || q.name}</b>${rv === 'B' ? pips(q) : `<i class="a-s">${STR.anyPigsCap}</i>`}</span>${rv === 'A' ? cnt(q) : ''}${chev}</button>` : `<button class="a-ask" ${read(q)}>${bdg(q, 'xl')}<span class="a-two"><span class="a-m">${q.note}</span><i class="a-s">${q.from} · ${q.when}</i></span>${chev}</button>`)).join('')}</div>`; };
    const bdg = (q, c) => `<span class="k-b ${c}" style="background:${AREA[q.hue][0]};color:${AREA[q.hue][1]}">${svg(MARK[q.icon], c === 'lg' ? 20 : 17, 'currentColor', 2)}</span>`;
    if (st.pv === 'N') {   // round 22. Counted things close by themselves; "Mark all done" only ticks what we cannot count. What is still open is what the legend and the map go on showing
      const fig = (q) => { const r = kReq(st, q); return `<b>${r.done}</b>/${r.all}`; };
      const sq = (act, label, mark) => `<button class="q-x2" data-act="${act}" aria-label="${label}">${svg(MARK[mark], 22, HUE.ink, 2)}</button>`;
      if (st.sv && !st.more) { const open = kinds.filter((q) => kOpen(st, q)), asks = open.filter((q) => q.kind === 'ask');   // folded: the same head, over a legend of what is still open. X closes the task; the arrow, the name and the legend open the details
        const key = (q, w, n) => `<span class="l-k">${bdg(q, 'md')}${w}<b>${n}</b></span>`;
        const its = [...open.filter((q) => q.kind === 'request').map((q) => key(q, q.short || q.name, `${kReq(st, q).done}/${kReq(st, q).all}`)), ...open.filter((q) => q.kind === 'note').map((q) => key(q, q.short || q.name, Object.keys(q.spots).length)), ...(asks.length ? [key(asks[0], STR.asks(asks.length), asks.length)] : [])];
        return `<div class="q-head2 bar">${sq('tclose', STR.closeTask(t.name), 'close')}<button class="m-title" data-act="sdone" aria-label="${STR.openDetails(t.name)}">${ttl(st, t.name)}</button>${sq('sdone', STR.openDetails(t.name), 'up')}</div>`
          + (its.length ? `<button class="l-grid c2 m-leg" data-act="sdone" aria-label="${STR.openDetails(t.name)}">${its.join('')}</button>` : ''); }
      if (!st.more && st.only) { const q = kinds.find((z) => z.id === st.only), r = kReq(st, q);
        return `<div class="j-head alone">${bdg(q, 'lg')}<span class="j-say"><b class="j-n">${q.short || q.name}</b><small class="j-d">${STR.leftN(r.all - r.done)}</small></span>${x('kall', STR.showAll)}</div>`; }
      if (st.more && st.ask) { const q = kinds.find((z) => z.id === st.ask);   // the whole ask: what was written, who wrote it and when; it is ticked from here
        return `<div class="q-grab" aria-hidden="true"><i></i></div><div class="q-head2">${st.sv ? sq('askback', STR.backToTask(t.name), 'left') : sq('less', STR.closeList, 'close')}<b>${STR.askTitle}</b><span></span></div><div class="h-white q-ask"><p>${q.note}</p><small>${q.from} · ${q.when}</small></div><div class="q-foot"><button class="s-done wide" data-act="askdone" data-a="${q.id}">${STR.markAll}</button></div>`; }
      if (!st.more) { const open = kinds.filter((q) => kOpen(st, q)), asks = open.filter((q) => q.kind !== 'note'), marks = open.filter((q) => q.kind === 'note'), n = marks.length;
        const go = open.length ? `<button class="s-done go" data-act="sdone" aria-label="${STR.doneOpen}">${STR.done}${svg(MARK.right, 18, '#fff', 2.4)}</button>` : `<button class="s-done" data-act="sfin">${STR.done}</button>`;
        return `<div class="j-head ${open.length ? '' : 'alone'}">${tile(t, false, false)}<span class="j-say"><b class="j-n">${t.name}</b></span>${go}</div>`
          + (asks.length ? reqLines(st, asks) : '')
          + (n ? `<div class="l-grid ${n < 2 ? 'few' : 'c2'}">${marks.map((q) => `<span class="l-k">${bdg(q, 'md')}${q.short || q.name}<b>${q.kind === 'request' ? `${kReq(st, q).done}/${kReq(st, q).all}` : Object.keys(q.spots).length}</b></span>`).join('')}</div>` : asks.length ? '<div class="q-pad"></div>' : ''); }
      if (!st.more) { const open = kinds.filter((q) => kOpen(st, q)), n = open.length;
        const go = n ? `<button class="s-done go" data-act="sdone" aria-label="${STR.doneOpen}">${STR.done}${svg(MARK.right, 18, '#fff', 2.4)}</button>` : `<button class="s-done" data-act="sfin">${STR.done}</button>`;
        return `<div class="j-head ${n ? '' : 'alone'}">${tile(t, false, false)}<span class="j-say"><b class="j-n">${t.name}</b></span>${go}</div>` + (n ? `<div class="l-grid ${n < 2 ? 'few' : 'c2'}">${open.map((q) => `<span class="l-k">${bdg(q, 'md')}${q.short || q.name}<b>${q.kind === 'request' ? `${kReq(st, q).done}/${kReq(st, q).all}` : q.kind === 'ask' ? q.where : Object.keys(q.spots).length}</b></span>`).join('')}</div>` : ''); }
      const low = (w) => w.charAt(0).toLowerCase() + w.slice(1), say = (q, sub) => `${bdg(q, 'lg')}<span class="s-say"><span class="s-n">${q.short || q.name}</span><span class="h-sub">${sub}</span></span>`;
      const rec = kinds.filter((q) => q.kind === 'request'), tk = kinds.filter((q) => q.kind !== 'request'), btn = tk.some((q) => !st.tick[q.id]) || !rec.some((q) => kOpen(st, q));
      // a counted thing that is not all in opens the map on its pens; one that is all in is only a fact
      const recRow = (q) => (kOpen(st, q) ? `<button class="q-row" data-act="act" data-a="${q.id}" aria-label="${STR.pickFor(q.name)}">${say(q, q.about)}<span class="q-fig"><span>${fig(q)}</span>${svg(MARK.right, 18, '#566052', 2.2)}</span></button>`
        : `<div class="q-row">${say(q, q.about)}<span class="q-fig">${svg(MARK.tick, 18, '#2f6b3f', 2.8)}<span>${fig(q)}</span></span></div>`);
      const tkRow = (q) => { const on = !!st.tick[q.id]; if (st.sv && q.kind === 'ask') return `<div class="q-row q-tick q-two ${on ? 'on' : ''}"><button class="q-open" data-act="askopen" data-a="${q.id}" aria-label="${STR.askOpen(q.from)}">${bdg(q, 'lg')}<span class="s-say"><span class="s-n">${q.note}</span><span class="h-sub">${q.from} · ${q.when}</span></span></button><button class="q-tap" data-act="ktick" data-a="${q.id}" role="checkbox" aria-checked="${on}" aria-label="${STR.tickAsk}"><i class="q-box">${on ? svg(MARK.tick, 17, '#fff', 3) : ''}</i></button></div>`;
        return `<button class="q-row q-tick ${on ? 'on' : ''}" data-act="ktick" data-a="${q.id}" role="checkbox" aria-checked="${on}">${say(q, q.kind === 'ask' ? q.note : `${STR.pensN(Object.keys(q.spots).length)} · ${low(q.about)}`)}<i class="q-box">${on ? svg(MARK.tick, 17, '#fff', 3) : ''}</i></button>`; };
      return `<div class="q-grab" aria-hidden="true"><i></i></div><div class="q-head2">${st.sv ? sq('tclose', STR.closeTask(t.name), 'close') : sq('less', STR.closeList, 'close')}${st.sv ? ttl(st, t.name) : `<b>${t.name}</b>`}${st.sv ? sq('less', STR.foldTask, 'down') : '<span></span>'}</div>`
        + (rec.length ? `<div class="q-lab">${STR.toRecord}</div><div class="h-white">${rec.map(recRow).join('')}</div>` : '') + (tk.length ? `<div class="q-lab">${STR.toTick}</div><div class="h-white">${tk.map(tkRow).join('')}</div>` : '')
        + (btn ? `<div class="q-foot"><button class="s-done wide" data-act="sfin">${STR.markAllDone}</button></div>` : '<div class="q-end"></div>');
    }
    if (st.pv === 'L' || st.pv === 'M') {   // the bottom is a legend for someone browsing the map: each mark and its word, nothing counted. Done opens the checklist; the check is completed there, as a whole
      if (!st.more && st.pv === 'M') { const n = kinds.length;   // the job card: its name, and Done. With things to check, Done opens the checklist and says so with its arrow; with none, it is the walk alone and Done ends it
        const go = n ? `<button class="s-done go" data-act="sdone" aria-label="${STR.doneOpen}">${STR.done}${svg(MARK.right, 18, '#fff', 2.4)}</button>` : `<button class="s-done" data-act="sfin">${STR.done}</button>`;
        return `<div class="j-head ${n ? '' : 'alone'}">${tile(t, false, false)}<span class="j-say"><b class="j-n">${t.name}</b></span>${go}</div>` + (n ? `<div class="l-grid ${n === 4 ? 'four' : n < 4 ? 'few' : 'c' + Math.ceil(n / 2)}">${kinds.map((q) => `<span class="l-k">${bdg(q, 'md')}${q.short || q.name}</span>`).join('')}</div>` : ''); }
      if (!st.more) return `<div class="l-row">${kinds.map((q) => `<span class="l-k">${bdg(q, 'md')}${q.short || q.name}</span>`).join('')}</div><div class="t-foot">${done('wide')}</div>`;
      const low = (w) => w.charAt(0).toLowerCase() + w.slice(1);
      // a thing that comes back as data shows its count and is never ticked by hand; a thing we cannot track has a ring the worker ticks
      const line = (q) => { const r = q.kind === 'request' && reqs(st).find((z) => z.q === q), say = (sub) => `${bdg(q, 'lg')}<span class="s-say"><span class="s-n">${q.short || q.name}</span><span class="h-sub">${sub}</span></span>`;
        if (r) return `<div class="q-row">${say(q.about)}<span class="q-fig">${r.done === r.all ? svg(MARK.tick, 18, '#2f6b3f', 2.8) : ''}<span><b>${r.done}</b>/${r.all}</span></span></div>`;
        const on = !!st.tick[q.id];
        return `<button class="q-row q-tick ${on ? 'on' : ''}" data-act="ktick" data-a="${q.id}" role="checkbox" aria-checked="${on}">${say(q.kind === 'ask' ? q.note : `${STR.pensN(Object.keys(q.spots).length)} · ${low(q.about)}`)}<i class="q-ring">${on ? svg(MARK.tick, 18, '#fff', 3) : ''}</i></button>`; };
      return `<div class="q-grab" aria-hidden="true"><i></i></div><div class="q-head"><span class="q-say"><b>${t.name}</b><small>${STR.roomName}</small></span>${x('less', STR.closeList)}</div><div class="h-white">${kinds.map(line).join('')}</div><div class="q-foot"><button class="s-done wide" data-act="sfin">${STR.markAll}</button></div>`;
    }
    const head = `<div class="j-head">${tile(t, false, false)}<span class="j-say"><b class="j-n">${t.name}</b></span>${done('')}</div>`;
    const val = (q) => { if (q.kind === 'ask') return q.where; const k = kindLeft(st, q); return k ? String(k) : svg(MARK.tick, 20, '#2f6b3f', 2.8); };
    const tiles = `<div class="t-row">${kinds.map((q) => `<div class="t-cell"><span class="t-top">${bdg(q, 'xl')}<b class="${q.kind === 'ask' ? 'w' : ''}">${val(q)}</b></span><i>${q.short || q.name}</i></div>`).join('')}</div>`;
    if (st.pv === 'V1') return tiles + `<div class="t-foot">${done('wide')}</div>`;
    if (st.pv === 'V2') return head + tiles;
    const row = (q) => { const k = kindLeft(st, q);
      return `<div class="s-row">${bdg(q, 'lg')}<span class="s-say"><span class="s-n">${q.name}</span><span class="h-sub">${q.note || q.about}</span></span><span class="s-where">${q.kind === 'ask' ? STR.wholeRoom : k ? STR.pensN(k) : svg(MARK.tick, 20, '#2f6b3f', 2.6)}</span></div>`; };
    return head + `<div class="s-list">${kinds.map(row).join('')}</div>`;
  }
  if (t.id === 'morning') {   // one walk: how many pens are left to look at, with the ring for the whole check; then the room's asks as plain words, and how far each request is
    const n = mornLeft(st), all = mornKeys.length;
    const lineOf = (icon, words, right, agent, ok) => `<div class="b-line"><span class="b-li">${svg(MARK[icon], 18, 'currentColor', 1.9)}</span><span class="b-lw">${words}</span>${agent ? `<em class="ag">${STR.fromAgent}</em>` : ''}${right ? `<em class="${ok ? 'ok' : ''}">${right}${ok ? svg(MARK.tick, 16, '#2f6b3f', 2.8) : ''}</em>` : ''}</div>`;
    return head + `<div class="b-rows"><div class="b-row one"><span class="b-say"><span class="hf-t">${fin ? STR.allDone : n ? STR.pensLook(n) : STR.pensSeen}</span></span>${ring(fin ? 'unfin' : 'finish', t.id, STR.markDone(t.name), fin, (all - n) / all, false)}</div>
      <div class="b-lines">${t.parts.filter((q) => q.kind === 'ask').map((q) => lineOf(q.icon, q.note, '')).join('')}${reqs(st).map((r) => lineOf(r.q.icon, r.q.name, STR.ofSaid(r.done, r.all, r.q.said), false, r.done === r.all)).join('')}</div></div>`;
  }
  if (t.parts) {
    const jring = (q) => ring('ptick', q.id, STR.tickJob(q.name), !partLeft(st, t, q), partFrac(st, t, q), !!q.auto);
    if (st.bv === 'B') {   // the other way to hold the jobs: tabs, and one row for the tab that is on
      const tab = (id, icon, name, n, on, end) => `<button class="h-chip ${on ? 'on' : ''} ${end ? 'fin' : ''}" data-act="part" data-a="${id}" role="tab" aria-selected="${on}">${icon ? svg(MARK[icon], 18, 'currentColor', 1.9) : ''}${name}${end ? svg(MARK.tick, 16, 'currentColor', 2.8) : n ? `<b>${n}</b>` : ''}</button>`;
      const tabs = `<div class="h-chips" role="tablist">${tab('all', null, STR.all, 0, !cur, false)}${t.parts.map((q) => { const m = partLeft(st, t, q); return tab(q.id, q.icon, q.name, q.note ? 0 : m, q === cur, !m); }).join('')}</div>`;
      const m = cur ? partLeft(st, t, cur) : 0, k = t.parts.length - partsDone(st, t);
      const one = cur ? `<div class="b-row ${m ? '' : 'fin'}"><span class="b-pick still"><span class="b-ic">${svg(MARK[cur.icon], 18, 'currentColor', 1.9)}</span><span class="b-say"><span class="hf-t">${cur.note ? cur.name : m ? cur.left(m) : cur.name}</span><span class="h-sub">${cur.note || cur.about}</span></span></span>${jring(cur)}</div>`
        : `<div class="b-row one"><span class="b-say"><span class="hf-t">${k ? STR.jobs(k) : STR.allDone}</span><span class="h-sub">${STR.pigsMarked(left({ ...st, part: { ...st.part, [t.id]: null } }))}</span></span></div>`;
      return head + tabs + one;
    }
    const job = (q) => { const m = partLeft(st, t, q), on = q === cur;
      return `<div class="b-row ${m ? '' : 'fin'} ${on ? 'on' : ''}"><button class="b-pick" data-act="part" data-a="${q.id}" aria-pressed="${on}" aria-label="${STR.showOnMap(q.name)}"><span class="b-ic">${svg(MARK[q.icon], 18, 'currentColor', 1.9)}</span><span class="b-say"><span class="hf-t">${q.name}${q.agent ? `<em>${STR.fromAgent}</em>` : ''}</span><span class="h-sub">${q.note || (m ? `${q.left(m)} · ${q.about}` : q.about)}</span></span></button>${jring(q)}</div>`; };
    return head + `<div class="b-rows">${t.parts.map(job).join('')}</div>`;
  }
  const n = leftOf(st, t.id), sg = signsN(st);
  const title = t.id === 'heat' ? `<b>${inHeat(st)}</b> ${STR.inHeat}` : fin ? STR.allDone : auto ? (n ? t.left(n) : STR.allDone) : t.left(totalOf(t));
  const sub = t.id === 'heat' ? `${STR.target(C.TARGET)}${sg ? ` · ${STR.signsOf(sg)}` : ''}` : '';
  return head + `<div class="b-rows"><div class="b-row one"><span class="b-say"><span class="hf-t">${title}</span>${sub ? `<span class="h-sub">${sub}</span>` : ''}</span>${ring(fin ? 'unfin' : 'finish', t.id, STR.markDone(t.name), fin, taskFrac(st, t), auto)}</div></div>`;
}

/* ---------- the task's own page: it belongs to the task, not to the room, so it pushes in over the unit and Back returns. Nothing is recorded on it ---------- */
const PAGES = {
  heat: { sub: 'Batch 34 · Day 2 of 3 · until Fri', rooms: 'Rooms, this round', other: [['Gestation 1', '<b>6</b> in heat · target 5', 'Done 07:52']],
    about: [['Runs', 'Wed to Fri · 08:00 and 14:00'], ['Last check', 'Yesterday 14:10 · G.H']], end: 'End heat check…' },
  morning: { sub: 'Every day · from 07:30', rooms: 'Rooms, today', other: [['Gestation 1', '<b>8</b> of 8 pens looked at', 'Done 07:20'], ['Farrowing 1', '<b>12</b> pens to look at', 'Not yet']],
    about: [['Comes from', 'The room’s plan, the agent']] },
};
function renderPage(st) {
  const t = taskOf(st.task); if (!t) return '';
  const P = PAGES[t.id] || { sub: STR.roomName, rooms: 'Rooms, today', other: [], about: [] }, fin = !!st.fin[t.id];
  const label = (w) => `<div class="h-label">${w}</div>`, chev = svg(MARK.right, 18, '#566052', 2.2);
  const hh = inHeat(st), sg = signsN(st), all = C.BATCH.heat + hh;
  const here = t.id === 'heat' ? `<b>${hh}</b> ${STR.inHeat} · ${STR.target(C.TARGET)}${sg ? ` · ${STR.signsOf(sg)}` : ''}` : t.id === 'morning' ? (mornLeft(st) ? STR.pensLook(mornLeft(st)) : STR.pensSeen) : t.parts ? `<b>${partsDone(st, t)}</b> of ${t.parts.length} jobs` : autoT(t) ? STR.ofSaid(totalOf(t) - leftOf(st, t.id), totalOf(t), t.said) : t.left(totalOf(t));
  const room = (name, line, state, me) => `<div class="g-row"><span class="g-grow"><span class="g-n">${name}${me ? `<i class="g-here">${STR.here}</i>` : ''}</span><span class="h-sub">${line}</span></span><em>${state}</em></div>`;
  const hero = t.id === 'heat' ? `<div class="h-white"><div class="g-fig"><b>${all}</b><span>of ${C.BATCH.of} ${STR.inHeat}</span><em>${STR.target(10)}</em></div><div class="g-bar" aria-hidden="true"><i style="width:${Math.min(100, all / C.BATCH.of * 100).toFixed(0)}%"></i><u style="left:${(10 / C.BATCH.of * 100).toFixed(0)}%"></u></div>
    <div class="h-row"><span>${STR.weanToHeat}</span><b>5.2 d</b><em>${STR.target(5)}</em></div>
    <button class="h-row" data-act="pnote" data-a="list"><span>${STR.pigsInHeat}</span><b>${all}</b>${chev}</button></div>` : '';
  const kindRow = (q) => { const r = q.kind === 'request' && reqs(st).find((x) => x.q === q);
    return `<div class="g-row"><span class="g-grow"><span class="g-n">${q.name}${q.agent ? `<i class="g-here ag">${STR.fromAgent}</i>` : ''}</span><span class="h-sub">${q.note || q.about}</span></span><em>${q.kind === 'ask' ? STR.wholeRoom : r ? STR.ofSaid(r.done, r.all, q.said) : STR.pensN(Object.keys(q.spots).length)}</em></div>`; };
  const today = t.id === 'morning' ? label(STR.inRoom) + `<div class="h-white">${t.parts.map(kindRow).join('')}</div>` : '';
  return `<div class="g-status">7:40</div><div class="g-top"><button class="g-back" data-act="pageback" aria-label="${STR.backTo}">${svg(MARK.left, 24, HUE.ink, 2.2)}</button><div class="g-title"><span class="g-h">${t.name}</span><span class="g-sub">${P.sub}</span></div></div>
    ${hero}${today}${label(P.rooms)}<div class="h-white">${room(STR.roomName, here, fin ? STR.done : STR.going, true)}${P.other.map((r) => room(r[0], r[1], r[2], false)).join('')}</div>
    ${label(STR.aboutTask)}<div class="h-white"><button class="h-row" data-act="pnote" data-a="sop"><span>${STR.howTo}</span>${chev}</button>${P.about.map((r) => `<div class="h-row"><span>${r[0]}</span><em>${r[1]}</em></div>`).join('')}</div>
    ${P.end ? `<div class="g-foot"><button class="u-keep" data-act="pnote" data-a="end">${P.end}</button></div>` : '<div class="g-foot"></div>'}`;
}

// the drawer: the sow you stand at, with the walk's two arrows; or the pen's loose sows
// what waits at this pen, under her tag: a note is words to read, with nothing to press; a request has its one button, then shows its value
function penRows(st, p, s) { const key = sKey(p, s), here = atPen(key);
  if (!here.length) return `<div class="w-none">${STR.nothingHere}</div>`;
  return `<div class="w-rows">${here.map((h) => { const q = h.q, done = st.did[`${q.id}/${key}`];
    const say = `<span class="b-ic">${svg(MARK[q.icon], 18, 'currentColor', 1.9)}</span><span class="b-say"><span class="hf-t">${q.name}</span>${q.kind === 'request' ? '' : `<span class="h-sub">${h.text}</span>`}</span>`;
    if (q.kind !== 'request') return `<div class="w-row">${say}</div>`;
    return `<div class="w-row">${say}${done ? `<span class="w-val"><b>${q.val}</b>${svg(MARK.tick, 18, '#2f6b3f', 2.8)}</span>` : `<button class="w-do" data-act="fill" data-a="${q.id}">${q.verb}${svg(MARK.right, 18, HUE.ink, 2.2)}</button>`}</div>`; }).join('')}</div>`; }
function renderCard(st) {
  const p = ROOM.pen(st.card === 'sow' ? st.at.pen : st.pen);
  const ans = (id, cls, on, off) => `<button class="u-ans ${cls} ${on ? 'on' : ''}" data-act="answer" data-a="${id}" ${off ? 'disabled' : ''}>${on ? svg(MARK.tick, 18, 'currentColor', 2.6) : ''}${STR[id]}</button>`;
  if (penDrawer(st)) { const s = stallIn(p, st.at.n), sow = sowOf(p, s);
    return `<div class="hf-card u-walk w-pen"><div class="w-head"><button class="w-who" data-act="profile" aria-label="${STR.profile}, ${last4(sow.tag)}"><span class="u-sowtag">${last4(sow.tag)}${svg(MARK.right, 18, '#8a9484', 2.4)}</span><span class="u-why">${sow.why}</span></button><span class="w-code">${s ? `${p.code} · ${s.n}` : p.code}</span></div>${penRows(st, p, s)}</div>`; }
  if (st.card === 'sow') {
    const s = stallIn(p, st.at.n), sow = sowOf(p, s), a = st.ans[sKey(p, s)], nx = ahead(st), bk = behind(st);
    const label = nx.loose ? STR.looseN(nx.loose) : nx.out ? STR.done : '';
    const next = label ? `<button class="u-arrow word" data-act="next">${svg(nx.out ? MARK.tick : MARK.arrowUp, 18, '#fff', 2.4)}${label}</button>`
      : `<button class="u-arrow" data-act="next" data-way="${way(st, false)}" aria-label="${STR.next}">${svg(MARK['arrow' + way(st, false)], 26, HUE.ink, 2.4)}</button>`;
    return `<div class="hf-card u-walk"><div class="u-steps"><button class="u-arrow" data-act="prev" data-way="${way(st, true)}" aria-label="${STR.back}" ${bk ? '' : 'disabled'}>${svg(MARK['arrow' + way(st, true)], 26, HUE.ink, 2.4)}</button>
      <button class="u-who" data-act="profile" aria-label="${STR.profile}, ${last4(sow.tag)}"><span class="u-sowtag">${last4(sow.tag)}${svg(MARK.right, 18, '#8a9484', 2.4)}</span><span class="u-why">${sow.why}</span>${sow.last ? `<span class="u-last">${STR.signsYesterday}</span>` : ''}</button>${next}</div>
      <div class="u-two">${ans('heat', 'go', a === 'heat')}${ans('signs', '', a === 'signs')}</div></div>`;
  }
  // loose sows, as the app has them: tick who shows heat and answer, or only count them; Done passes the rest
  const tally = (id) => `<div class="u-tally ${id}"><button class="t-less" data-act="tminus" data-a="${id}" aria-label="${STR.fewer}, ${STR[id]}">${svg(MARK.minus, 20, 'currentColor', 2.6)}</button><button class="t-more" data-act="tplus" data-a="${id}" aria-label="${STR.oneMore}, ${STR[id]}"><b>${st.tally[id]}</b><i>${STR[id]}</i>${svg(MARK.plus, 20, 'currentColor', 2.6)}</button></div>`;
  const none = !st.picks.length, mode = (c, word) => `<button class="u-tab ${st.counting === c ? 'on' : ''}" data-act="mode" data-a="${c ? 'count' : 'identify'}" role="tab" aria-selected="${st.counting === c}">${word}</button>`;
  return `<div class="hf-card u-walk"><div class="u-two">${st.counting ? tally('heat') + tally('signs') : ans('heat', 'go', false, none) + ans('signs', '', false, none)}</div>
    <div class="u-steps low"><div class="u-tabs" role="tablist">${mode(false, STR.identify)}${mode(true, STR.count)}</div><button class="u-arrow word" data-act="looseDone">${svg(MARK.tick, 18, '#fff', 2.4)}${STR.done}</button></div></div>`;
}

/* ---------- events (pure): what a tap does to the state. Returns [patch, 'reset' | 'keep' | null, note?] or null ---------- */
// done with a request still open: nothing blocks, the note says what stays open
const mornNote = (st, t) => { const open = t.id === 'morning' ? reqs(st).reduce((a, r) => a + r.all - r.done, 0) : 0; return open ? STR.openLeft(t.name, open, 'backfat') : STR.doneNote(t.name); };
function reduce0(st, a, pen, n, arg, tap) {
  if (st.menu && (a === 'stall' || a === 'tick')) return [{ menu: false }, 'keep'];   // a tap on a pig puts the drawer or the question away, and does nothing else. The map still moves and zooms under them
  if (st.act || st.menu) st = { ...st, task: null };   // while Actions is open or an action asks which pigs, no task answers a tap on a pig
  const rest = { card: 'task', at: null, picks: [] }, v = st.view, mid = { x: v.x + C.W / 2 / v.s, y: v.y + (floatTop(st) - C.TOP) / 2 / v.s };
  if (a === 'zoom') return [{ level: 'aisle', alley: (tap.fx < ROOM.wall.x + ROOM.wall.w / 2) !== !!ROOM.turned ? 0 : 1, pen: null, from: null, focusY: tap.fy, ...rest }, 'reset'];   // a tap on the widest view: come closer, there
  if (a === 'back') return st.level === 'pen' ? [{ level: 'aisle', pen: null, from: st.pen, focusY: null, ...rest }, 'reset'] : st.level === 'aisle' ? [{ level: 'room', from: null, focus: mid, ...rest }, 'reset'] : null;
  if (a === 'edge') { const win = (floatTop(st) - C.TOP) / v.s, dx = arg === 'left' ? -1 : arg === 'right' ? 1 : 0, dy = arg === 'up' ? -1 : arg === 'down' ? 1 : 0;
    if (st.level === 'room') return [{ focus: { x: mid.x + dx * C.W * 0.62 / v.s, y: mid.y + dy * win * 0.62 } }, 'reset'];
    return dx ? [{ alley: 1 - st.alley, from: null, focusY: mid.y }, 'reset'] : [{ from: null, focusY: mid.y + dy * win * 0.7 }, 'reset']; }
  if (a === 'open' && st.task === 'morning') { const p = ROOM.pen(pen), s = p.stalls && p.stalls.find((q) => q.sow && waits(st, { pen, n: q.n }));   // into a pen: the first pig with something waiting has her drawer up
    return [{ level: 'pen', pen, from: null, tab: p.kind === 'loose' ? 'loose' : 'stalls', counting: false, ...(s ? { card: 'sow', at: { pen, n: s.n }, picks: [], seen: { ...st.seen, [sKey(p, s)]: true } } : rest) }, 'keep']; }
  if (a === 'open') { const p = ROOM.pen(pen), heat = st.task === 'heat', s = heat && p.stalls && p.stalls.find((q) => q.sow && q.sow.due && !st.ans[sKey(p, q)]), loose = p.kind === 'loose' || (!s && heat && looseLeft(st, p) > 0);
    return [{ level: 'pen', pen, from: null, tab: loose ? 'loose' : 'stalls', counting: false, tally: { heat: 0, signs: 0 }, ...(s && !loose ? { card: 'sow', at: { pen, n: s.n }, picks: [] } : heat && loose && looseLeft(st, p) ? { card: 'loose', at: null, picks: [] } : rest) }, 'keep']; }
  if (a === 'tab') { const p = ROOM.pen(st.pen), heat = st.task === 'heat', s = heat && p.stalls.find((q) => q.sow && q.sow.due && !st.ans[sKey(p, q)]);
    return arg === 'loose' ? [{ tab: 'loose', ...(heat && looseLeft(st, p) ? { card: 'loose', at: null, picks: [] } : rest) }, 'keep'] : [{ tab: 'stalls', ...(s ? { card: 'sow', at: { pen: p.code, n: s.n }, picks: [] } : rest) }, 'keep']; }
  if (st.act && (a === 'stall' || a === 'tick')) { const p = ROOM.pen(pen), key = a === 'stall' ? sKey(p, stallIn(p, n)) : lKey(p, n - 1); if (!fitsAct(st, a === 'stall' ? sowOf(p, stallIn(p, n)) : p.loose[n - 1])) return null; return [{ apicks: { ...st.apicks, [key]: !st.apicks[key] } }, null]; }   // a tap picks a pig for the action, or lets her go
  if (a === 'stall') { const p = ROOM.pen(pen), m = mark(st, p, stallIn(p, n)); if (!m) return null;   // a pig the task does not want: nothing to open
    if (st.task === 'heat') return [{ card: 'sow', at: { pen, n }, from: null, picks: [] }, 'keep'];
    if (st.task === 'morning') return [{ card: 'sow', at: { pen, n }, from: null, picks: [], seen: { ...st.seen, [sKey(p, stallIn(p, n))]: true } }, 'keep'];   // opening the pen is the look: its note is known from here on
    return [{ did: { ...st.did, [`${m.L.id}/${sKey(p, stallIn(p, n))}`]: true } }, null, STR.ownPage(m.L.name)]; }
  if (a === 'tick') { const p = ROOM.pen(pen), i = n - 1, key = lKey(p, i); if (st.task !== 'heat') return [{}, null, STR.ownPage(taskOf(st.task).name)];
    if (st.ans[key]) return [{ ans: { ...st.ans, [key]: undefined }, card: 'loose', counted: { ...st.counted, [p.code]: undefined } }, 'keep'];   // tap an answered sow to take the answer back
    return [{ card: 'loose', counting: false, picks: st.picks.includes(i) ? st.picks.filter((x) => x !== i) : [...st.picks, i] }, 'keep']; }
  if (a === 'answer' && st.card === 'loose') { const p = ROOM.pen(st.pen), ans = { ...st.ans }; st.picks.forEach((i) => (ans[lKey(p, i)] = arg)); return [{ ans, picks: [] }, null]; }
  if (a === 'answer') { const k = keyAt(st.at); return [{ ans: { ...st.ans, [k]: st.ans[k] === arg ? undefined : arg } }, null]; }
  if (a === 'mode') return [{ counting: arg === 'count', picks: [] }, null];
  if (a === 'tplus' || a === 'tminus') { const p = ROOM.pen(st.pen), t = { ...st.tally }; t[arg] = clamp(t[arg] + (a === 'tplus' ? 1 : -1), 0, p.due - t[arg === 'heat' ? 'signs' : 'heat']); return [{ tally: t }, null]; }
  if (a === 'looseDone') { const p = ROOM.pen(st.pen), counted = { ...st.counted, [p.code]: st.counting ? { ...st.tally } : true }, s = p.stalls && p.stalls.find((q) => q.sow && q.sow.due && !st.ans[sKey(p, q)]);   // Done passes the rest: not in heat
    return s ? [{ counted, tab: 'stalls', card: 'sow', at: { pen: p.code, n: s.n }, picks: [] }, 'keep'] : [{ counted, level: 'aisle', pen: null, from: p.code, focusY: null, ...rest }, 'reset']; }
  if (a === 'next') { const k = keyAt(st.at), ans = st.ans[k] ? st.ans : { ...st.ans, [k]: 'no' }, nx = ahead(st);   // stepping on means "not in heat"
    if (nx.to) return [{ ans, at: nx.to }, 'keep'];
    if (nx.loose) return [{ ans, tab: 'loose', card: 'loose', at: null, picks: [], counting: false }, 'keep'];
    if (nx.out) return [{ ans, level: 'aisle', pen: null, from: st.pen, focusY: null, ...rest }, 'reset'];
    // the far end: you turn round to walk back, and the room turns by itself. The walk goes on down the other side, which is now ahead of you
    const lane = ROOM.pen(st.at.pen).lane, other = ROOM.lanes.find((l) => l.alley === ROOM.lane(lane).alley && l.id !== lane).id;
    const to = ROOMS[st.turned ? 0 : 1].pens.filter((q) => q.kind === 'stall' && q.lane === other && q.sow && q.sow.due).find((q) => !ans[q.code]);
    return [{ ans, turned: !st.turned, from: null, focusY: null, ...(to ? { at: { pen: to.code, n: null } } : rest) }, 'turn']; }
  if (a === 'prev') { const b = behind(st); return b ? [{ at: b }, 'keep'] : null; }
  if (a === 'dismiss') return [rest, 'keep'];
  if (a === 'pick' && arg === 'morning' && st.sv) return [{ task: arg, solo: true, pv: 'N', via: 'room', more: true, ask: null, act: null, ...rest }, 'keep'];
  if (a === 'tclose') return [{ task: null, solo: false, more: false, ask: null, lmin: true }, 'keep'];
  if (a === 'lopen') return [{ lmin: false }, 'keep'];
  if (a === 'lfold') return [{ lmin: true }, 'keep'];
  if (a === 'askback') return [{ ask: null }, null];
  if (a === 'pick') { const t = taskOf(arg); if (!t) return null; return [{ task: arg, more: false, ...rest }, 'keep']; }   // its marks come up; what you recorded in the others stays. A done task opens again
  if (a === 'close') return [{ task: null, more: false, lmin: !!st.sv, ...rest }, 'keep'];   // back to the room's to-do. Nothing is lost: the task opens again where it was
  if (a === 'part') { const cur = st.part[st.task] || null, to = arg === 'all' ? null : st.bv === 'B' ? arg : cur === arg ? null : arg; return [{ part: { ...st.part, [st.task]: to } }, 'keep']; }   // a chip is a toggle: on, only that job's pigs; off, every job's
  if (a === 'fill') { const q = MORN.parts.find((x) => x.id === arg); return [{ did: { ...st.did, [`${arg}/${keyAt(st.at)}`]: true } }, null, STR.fillNote(q.name)]; }   // a request: its value comes back, and it is done by that
  if (a === 'fold') return [{ fold: !st.fold }, 'keep'];
  if (a === 'sdone') return st.pv === 'L' || st.pv === 'M' || st.pv === 'N' ? [{ more: true }, null] : [{}, null, STR.homeNote(taskOf(st.task).name)];   // Done opens the checklist; nothing is marked yet
  if (a === 'ktick') return [{ tick: { ...st.tick, [arg]: !st.tick[arg] } }, 'keep'];
  if (a === 'askopen') return [{ more: true, ask: arg }, null];
  if (a === 'askdone') return [{ more: !!st.sv, ask: null, tick: { ...st.tick, [arg]: true } }, null];
  if (a === 'konly') return [{ more: false, only: arg }, null];   // the map goes to that one thing's pens
  if (a === 'kall') return [{ only: null }, null];
  if (a === 'sfin' && st.pv === 'N') { const ks = kOf(st), tick = { ...st.tick }; ks.filter((q) => q.kind !== 'request').forEach((q) => (tick[q.id] = true));   // ticks what cannot be counted; the check ends only if nothing counted is still open
    return ks.some((q) => q.kind === 'request' && kOpen(st, q)) ? [{ more: false, tick }, null] : st.sv && st.via === 'room' ? [{ more: false, tick, task: null, solo: false, lmin: false, fin: { ...st.fin, morning: true } }, 'keep', STR.roomNote(taskOf(st.task).name)] : [{ more: false, tick }, null, STR.homeNote(taskOf(st.task).name)]; }
  if (a === 'sfin') return [{ more: false }, null, STR.homeNote(taskOf(st.task).name)];
  if (a === 'more') return [{ page: 'task' }, null];   // the task's own page pushes in; the unit stays as it is under it
  if (a === 'pageback') return [{ page: null }, null];
  if (a === 'pnote') return [{}, null, STR.pnote[arg]];
  if (a === 'tfin') { const t = taskOf(arg), on = !st.fin[arg], was = st.before[arg], pd = { ...st.pdone }; if (t.parts && on) t.parts.forEach((q) => (pd[q.id] = true));   // the to-do's ring: the whole task done here, as on the day's plan. Again takes it back, to what was ticked before
    return on ? [{ fin: { ...st.fin, [arg]: true }, pdone: pd, before: { ...st.before, [arg]: { pdone: st.pdone, did: st.did } } }, null, t.id === 'heat' ? STR.roundNote(t.name) : mornNote(st, t)]
      : [{ fin: { ...st.fin, [arg]: false }, ...(was && t.parts ? { pdone: was.pdone, did: was.did } : {}) }, null]; }
  if (a === 'less') return [{ more: false, ask: null, menu: false, area: 'general' }, st.menu ? 'keep' : null];
  if (a === 'jsel') return [{ part: { ...st.part, [st.task]: arg }, more: false }, 'keep'];   // a job tapped in the details: the drawer closes and the map shows that job
  if (a === 'overview') return [{}, null, STR.overviewNote];
  if (a === 'menu') return [{ menu: !st.menu, more: false, area: 'general' }, 'keep'];   // the round button opens Actions where the card was, and closes it again
  // an action first asks which pigs, on the same map. The pig you stand at is already picked if the action fits her. The open task waits under it
  if (a === 'act' && actionOf(arg).note) return [{}, null, actionOf(arg).note];
  if (a === 'act') { const pre = {}; if (st.card === 'sow' && st.at) { const p = ROOM.pen(st.at.pen); if (fitsAct({ act: arg }, sowOf(p, stallIn(p, st.at.n)))) pre[keyAt(st.at)] = true; }
    return [{ menu: false, more: false, act: arg, apicks: pre }, 'keep']; }
  // turn round: the room is drawn from its other end. The place you were looking at stays in the middle of the screen
  if (a === 'turn') { const win = floatTop(st) - C.TOP, Y = 2 * ROOM0.box.y + ROOM0.box.h, loose = st.level === 'aisle' && !(st.card === 'sow' && st.at);
    return [{ turned: !st.turned, from: null, focus: null, ...(loose ? { focusY: Y - (st.view.y + win / 2) } : {}) }, 'turn']; }
  if (a === 'actx') return [{ act: null, apicks: {} }, 'keep'];
  if (a === 'actgo') { const k = Object.values(st.apicks).filter(Boolean).length; const rq = st.solo && MORN.parts.find((q) => q.id === st.act && q.need); return k ? [{ act: null, apicks: {}, ...(rq ? { got: { ...st.got, [st.act]: (st.got[st.act] || 0) + k } } : {}) }, 'keep', STR.actNote(actionOf(st.act).name, STR.pigs(k))] : null; }
  if (a === 'ptick') { const t = taskOf(st.task), q = t.parts.find((x) => x.id === arg), on = !!partLeft(st, t, q), did = { ...st.did }; if (!on) Object.keys(did).forEach((k) => { if (k.startsWith(arg + '/')) delete did[k]; });   // tick a job, or take the tick back
    return [{ pdone: { ...st.pdone, [arg]: on }, did, fin: { ...st.fin, [st.task]: false } }, null]; }   // tick a job, or take the tick back
  if (a === 'finish') return [{ fin: { ...st.fin, [st.task]: true }, task: null, more: false, ...rest }, 'keep', st.task === 'heat' ? STR.roundNote(taskOf(st.task).name) : mornNote(st, taskOf(st.task))];   // one tap, nothing asked: what is left stays as it is and the task opens again from the to-do
  if (a === 'unfin') return [{ fin: { ...st.fin, [st.task]: false }, more: false }, null];

  if (a === 'profile') return [{}, null, STR.profileNote];
  if (a === 'leave') return [{}, null, STR.leaveNote(st.task && !doneNow(st) ? taskOf(st.task).name : '')];
  return null;
}

/* ---------- mount ---------- */
// after any tap: a job whose pigs are all seen to drops its place on the map; a task whose jobs are all ticked, or whose pigs are all recorded, ends here by itself and the to-do comes back
function reduce(st, a, pen, n, arg, tap) { const r = reduce0(st, a, pen, n, arg, tap); if (!r) return r;

  const nx = { ...st, ...r[0] }, t = taskOf(nx.task);
  if (!t || st.act || st.menu || nx.fin[t.id] || !('did' in r[0] || 'pdone' in r[0])) return r;
  const q = partOf(nx, t); if (q && !partLeft(nx, t, q)) { r[0] = { ...r[0], part: { ...nx.part, [t.id]: null } }; r[1] = r[1] || 'keep'; }
  const over = t.id === 'morning' ? false : t.parts ? t.parts.every((x) => !partLeft(nx, t, x)) : autoT(t) && leftOf(nx, t.id) === 0;
  return over ? [{ ...r[0], before: { ...st.before, [t.id]: { pdone: st.pdone, did: st.did } }, fin: { ...nx.fin, [t.id]: true }, task: null, more: false, card: 'task', at: null, picks: [] }, 'keep', STR.doneNote(t.name)] : r; }
function mountUnit(host) {
  const st = initial(host.getAttribute('data-start') || '', host.getAttribute('data-v') || 'A');
  host.innerHTML = `<div class="hf u v${st.v}"><div class="hf-map"></div><div class="hf-chrome"></div><div class="u-scrim" data-act="less"></div><div class="u-hover"></div><div class="hf-sheet"><div class="hf-grab"><div class="hf-handle"></div></div><div class="hf-body"></div></div><div class="u-page"></div><div class="hf-toast" hidden></div></div>`;
  const el = { root: host.firstChild, map: host.querySelector('.hf-map'), chrome: host.querySelector('.hf-chrome'), hover: host.querySelector('.u-hover'), sheet: host.querySelector('.hf-sheet'), body: host.querySelector('.hf-body'), toast: host.querySelector('.hf-toast'), page: host.querySelector('.u-page') };
  let raf = 0, toastT = 0;
  const draw = () => { use(st); el.map.innerHTML = renderMap(st); el.chrome.innerHTML = renderChrome(st); };
  const drawCard = () => { use(st); const d = drawer(st);
    el.sheet.style.height = (d ? sheetH(st) : 0) + 'px'; el.sheet.classList.toggle('shut', !d); if (d) el.body.innerHTML = renderCard(st);
    el.hover.classList.toggle('away', d); el.hover.style.height = shownH(st) + 'px'; const was = el.hover.querySelector('.h-chips'), chipX = was ? was.scrollLeft : 0, wasL = el.hover.querySelector('.h-list'), listY = wasL ? wasL.scrollTop : st.listEnd ? 1e4 : 0; st.listEnd = false; const wasA = el.hover.querySelector('.a-body'), actY = wasA ? wasA.scrollTop : st.menuEnd ? 1e4 : 0; st.menuEnd = false; el.hover.innerHTML = renderHover(st); if (st.more && st.ask) { const m = document.createElement('p'); m.style.cssText = 'position:absolute;visibility:hidden;width:330px;margin:0;font-size:16px;line-height:24px'; m.textContent = (MORN.parts.find((q) => q.id === st.ask) || {}).note || ''; el.root.appendChild(m); const th = m.offsetHeight; m.remove(); el.hover.style.height = ((st.sv ? 200 : 222) + th) + 'px'; }   // the ask's drawer is as tall as its text, measured at the drawer's full width
    el.page.classList.toggle('on', !!st.page); if (st.page) el.page.innerHTML = renderPage(st);
    // only a task's details shade the map. Actions is a drawer with no shade: everything above it stays as it is
    const acts = st.menu, det = !st.menu && !st.act && !!st.task && st.more; el.root.classList.toggle('listing', det); el.root.classList.toggle('w1', !!st.sv); el.hover.classList.toggle('sheet', det || acts); el.hover.classList.toggle('acts', acts); el.hover.setAttribute('data-mv', acts ? 'L' : '');
    const ab = el.hover.querySelector('.a-body'); if (ab) { if (!wasA) hold = null; ab.scrollTop = actY; const secs = [...ab.querySelectorAll('[data-sec]')], top = (q) => q.offsetTop - ab.offsetTop - C.MENU.pad;
      if (st.menuTo) { const q = secs.find((k) => k.getAttribute('data-sec') === st.menuTo); if (q) ab.scrollTop = top(q); hold = st.menuTo; st.menuTo = null; }
      // the bar marks the area at the top of the list; after a tap on it, the area tapped, until the list is moved by hand
      const ends = () => { ab.classList.toggle('top', ab.scrollTop < 2); ab.classList.toggle('end', ab.scrollTop + ab.clientHeight > ab.scrollHeight - 2);
        if (secs.length) { let id = secs[0].getAttribute('data-sec'); secs.forEach((q) => { if (top(q) <= ab.scrollTop + 50) id = q.getAttribute('data-sec'); }); markArea(hold || id); } };
      ab.onscroll = ends; ab.onpointerdown = ab.onwheel = ab.ontouchstart = () => { hold = null; }; ends(); }
    // the chips stay where the thumb left them, and the one that is on is never off the edge
    const ls = el.hover.querySelector('.h-list'); if (ls) { ls.scrollTop = listY; const ends = () => { ls.classList.toggle('top', ls.scrollTop < 2); ls.classList.toggle('end', ls.scrollTop + ls.clientHeight > ls.scrollHeight - 2); }; ls.onscroll = ends; ends(); }   // a list that goes on fades at that edge
    const pg = el.hover.querySelector('.h-pages'); if (pg) pg.onscroll = () => { const i = Math.round(pg.scrollLeft / pg.clientWidth); el.hover.querySelectorAll('.h-dots i').forEach((d, j) => d.classList.toggle('on', i === j)); };
    const cs = el.hover.querySelector('.h-chips'); if (cs) { cs.scrollLeft = chipX; const on = cs.querySelector('.on'); if (on) { const a = on.offsetLeft - cs.offsetLeft - 12, b = a + on.offsetWidth + 24 - cs.clientWidth; if (cs.scrollLeft > a) cs.scrollLeft = a; else if (cs.scrollLeft < b) cs.scrollLeft = b; } } };
  const say = (t) => { el.toast.textContent = t; el.toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.toast.hidden = true), C.TOAST); };
  // one glide for every move: a zoom between depths takes longer than a step along the aisle
  function glide(reset) { use(st); cancelAnimationFrame(raf); const from = st.view, to = target(st, reset), t0 = performance.now(), ms = from.s === to.s ? C.STEP : C.GLIDE; st.framed = dock(st);
    const step = (now) => { const t = Math.min(1, (now - t0) / ms); st.view = lerp(from, to, ease(t)); draw(); if (t < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
  // the room turns: the map swings away, is drawn again from the other end, and swings in. Nothing else on the screen moves
  let spinT = 0, spinning = false;
  function spin(patch, note) { cancelAnimationFrame(raf); clearTimeout(spinT); spinning = true; el.map.classList.remove('in', 'back', 'held'); el.map.classList.add('out');
    Object.assign(st, patch); use(st); st.view = target(st, true); st.framed = dock(st); drawCard(); el.chrome.innerHTML = renderChrome(st);
    spinT = setTimeout(() => { draw(); el.map.classList.remove('out'); el.map.classList.add('in'); void el.map.offsetWidth; el.map.classList.add('back'); el.map.classList.remove('in'); spinning = false;
      spinT = setTimeout(() => el.map.classList.remove('back'), 320); if (note) say(note); }, C.SPIN); }
  function act(a, node, tap, arg) {
    use(st); if (spinning) return;
    const r = reduce(st, a, node && node.getAttribute('data-pen'), node ? +node.getAttribute('data-n') || null : null, arg || (node && node.getAttribute('data-a')), tap);
    if (!r) return; if (r[1] === 'turn') return spin(r[0], r[2]); Object.assign(st, r[0]); drawCard(); if (r[1]) glide(r[1] === 'reset'); else draw(); if (r[2]) say(r[2]);
  }
  // drag pans the map; a still press is a tap. On the widest view a tap comes closer, to the aisle under it
  let down = null;
  el.map.addEventListener('pointerdown', (e) => { if (spinning) return; const b = host.getBoundingClientRect(); down = { x: e.clientX, y: e.clientY, k: b.width / C.W, v: st.view, moved: false, box: b }; el.map.setPointerCapture(e.pointerId); });
  el.map.addEventListener('pointermove', (e) => { if (!down) return; use(st); const dx = (e.clientX - down.x) / down.k, dy = (e.clientY - down.y) / down.k;
    if (!down.moved && Math.hypot(dx, dy) < 6) return; down.moved = true; cancelAnimationFrame(raf); const [x0, x1, y0, y1] = bounds(st, down.v.s);
    st.view = { ...down.v, x: clamp(down.v.x - dx / down.v.s, x0, x1), y: clamp(down.v.y - dy / down.v.s, y0, y1) }; draw(); });
  el.map.addEventListener('pointerup', (e) => { const was = down; down = null; if (!was || was.moved) return; use(st);
    if (st.level === 'room') { const v = st.view, px = (e.clientX - was.box.left) / was.k, py = (e.clientY - was.box.top) / was.k, tap = { fx: px / v.s + v.x, fy: (py - C.TOP) / v.s + v.y };
      if (tap.fx > ROOM.box.x && tap.fx < ROOM.box.x + ROOM.box.w && tap.fy > 0 && tap.fy < ROOM.bottom + 40) act('zoom', null, tap); return; }
    const t = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest && n.closest('[data-act]')).find((n) => n && host.contains(n)); if (t && t.getAttribute('data-act')) act(t.getAttribute('data-act'), t); });
  el.map.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); if (spinning) return; use(st); cancelAnimationFrame(raf); const [x0, x1, y0, y1] = bounds(st, st.view.s);
    st.view = { ...st.view, x: clamp(st.view.x + e.deltaX / st.view.s, x0, x1), y: clamp(st.view.y + e.deltaY / st.view.s, y0, y1) }; draw(); }, { passive: false });
  // the details go away with a swipe down, as any drawer
  let pull = null;
  el.hover.addEventListener('pointerdown', (e) => { const sc = e.target.closest('.a-body'); pull = (st.more || st.menu) && !(sc && sc.scrollTop > 0) ? e.clientY : null; });   // a list that is scrolled down scrolls back first
  el.hover.addEventListener('pointerup', (e) => { const k = host.getBoundingClientRect().width / C.W; if (pull !== null && (e.clientY - pull) / k > C.SWIPE) { swipedAt = performance.now(); act('less'); } pull = null; });
  // the bar of areas (order A): a tap brings that area to the top of the list
  let hold = null;
  const markArea = (id) => { st.area = id; el.hover.querySelectorAll('.a-chip').forEach((c) => { const on = c.getAttribute('data-jump') === id; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); };
  const jump = (id) => { const ab = el.hover.querySelector('.a-body'), q = ab && ab.querySelector(`[data-sec="${id}"]`); if (!q) return; hold = id; markArea(id); ab.scrollTo({ top: q.offsetTop - ab.offsetTop - C.MENU.pad, behavior: 'smooth' }); };
  let swipedAt = -1e9;   // the lift that ends a swipe is not a tap
  const onClick = (e) => { if (performance.now() - swipedAt < 350) return; const j = e.target.closest('[data-jump]'); if (j) return jump(j.getAttribute('data-jump')); const a = e.target.closest('[data-act]'); if (!a || el.map.contains(a) || a.disabled) return; act(a.getAttribute('data-act'), a); };
  host.addEventListener('click', onClick);
  draw(); drawCard(); if (st.held) el.map.classList.add('held');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (host.getAttribute('data-init')) drawCard(); });   // widths settle with the font: the chip that is on is brought in again
  host.__kill = () => { cancelAnimationFrame(raf); clearTimeout(toastT); clearTimeout(spinT); host.removeEventListener('click', onClick); host.removeAttribute('data-init'); host.innerHTML = ''; };
  return () => host.__kill && host.__kill();
}

class Component extends DCLogic {
  renderVals() { return {}; }
  componentDidMount() { this.bt = setTimeout(() => this.boot(), 0); }
  componentWillUnmount() { clearTimeout(this.bt); (this.kills || []).forEach((k) => k()); }
  boot() { const hosts = [...document.querySelectorAll('.hf-host')].filter((h) => !h.getAttribute('data-init'));
    this.kills = hosts.map((h) => { h.setAttribute('data-init', '1'); return mountUnit(h); }); }
}
