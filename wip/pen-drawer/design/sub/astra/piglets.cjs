'use strict';

const { C, WAIT, TASKS, widget, card, phone, pen, el } = require('../../widget.cjs');
const { ink, quiet, pale, late, lateInk, map, rowkey, low } = C;
const white = '#FFFFFF';

// At a pen, put the first jobs to expire and their deadline together.
// Group equal windows. Drop birth date, litter age (on the map), completed
// job details and piglet counts. Before opening, show the first jobs.
// Day 5 with a missed deadline assumes no other records for this litter.
const work = [
  ['Iron', 2, 4], ['Tails', 2, 4], ['Coccidiosis', 3, 5],
  ['Castrate', 3, 7], ['ID', 3, 7],
].map(([name, start, end], id) => ({ name, start, end, id }));
const dayName = d => ['Fri','Sat','Sun','Mon','Tue','Wed','Thu'][(d + 7) % 7];
const range = n => Array.from({length: n}, (_, i) => i);
const join = (items, draw) => items.map(draw).join('');

function state(n, day, done = []) {
  const jobs = work.filter(j => !done.includes(j.name));
  const groups = [...new Set(jobs.map(j => j.end))].map(end => {
    const set = jobs.filter(j => j.end === end);
    return { set, end, start: set[0].start, name: set.map(j => j.name).join(' & ') };
  });
  const first = groups[0];
  const wait = day < first.start;
  const delta = first.end - day;
  const when = wait ? 'Up first' : delta < 0 ? '1 day late' : delta === 0 ? 'Last day' : 'By tomorrow';
  return { n, day, jobs, groups, first, wait, when, delta, overdue: delta < 0, paper: wait ? WAIT : white };
}
const usual = state('Day 3 · all open', 3);
const lastDay = state('Day 5 · three done', 5, ['Iron', 'Tails', 'Castrate']);
const missed = state('Day 5 · late', 5);
const tomorrow = state('Day 1 · opens tomorrow', 1);
const states = [usual, lastDay, missed, tomorrow];

const label = (s, x, y, size = 16, weight = 600, color = ink, more = {}) =>
  el('span', {position: 'absolute', left: x, top: y, fontSize: size, fontWeight: weight,
    letterSpacing: size >= 20 ? -0.7 : -0.15, lineHeight: (size + 5) + 'px',
    color, whiteSpace: 'nowrap', ...more}, s);
const center = (s,x,y,size,weight,color,background) =>
  label(s,x,y,size,weight,color,{transform: 'translateX(-50%)',background:background || 'transparent'});
const right = (s,y,size,weight,color) => label(s,326,y,size,weight,color,{transform:'translateX(-100%)'});
const warning = (s,x,y) => label(s.when,x,y,16,700,lateInk,
  {background:late,borderRadius:7,padding:'2px 9px 3px'});
const shape = (body, info = '', w = 326, h = 100) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0" ${info ? 'role="img" aria-label="'+info+'"' : 'aria-hidden="true"'}>${body}</svg>`;
const rect = (x,y,w,h,r,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path = (d, fill, stroke = 'none', width = 0) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line = (d, stroke, width) => path(d, 'none', stroke, width);

function windows(s) {
  const x = d => 134 + 30 * (d-1);
  const y = i => s.groups.length === 2 ? 47 + i*32 : 40 + i*26;
  const days = range(7).map(i => i + 1);
  const plot = rect(x(s.day)-12, 1, 24, 99, 12, s.wait ? white : pale) +
    join(s.groups, (g,i) => {
      const fill = g.end < s.day ? late : i ? rowkey : map;
      const inWindow = g.start <= s.day && g.end >= s.day;
      return rect(x(g.start)-10,y(i)-7,30*(g.end-g.start)+20,14,7,fill) +
        (inWindow ? dot(x(s.day), y(i), 3.5, white) : '');
    });
  const hint = s.overdue ? s.when : s.delta === 0 ? 'Last day' : '';
  return { own: shape(plot, 'December windows, '+jobInfo(s)) +
    (hint ? label(hint,0,4,14,700,ink) : '') +
    join(days, d => center(25 + d - s.day, x(d), 4, 14, d === s.day ? 700 : 500, d === s.day ? ink : quiet)) +
    join(s.groups, (g,i) => label(g.name,0,y(i)-10,15,i ? 500 : 700,i ? quiet : ink)) };
}

// Tool silhouettes share a 48 px grid, a rounded nib and open counters.
const drawings = [
  'M5 43l9-9m-3-3 5 5 3-3m-6-5 16-16 7 7-16 16zM25 8l15 15M32 4l12 12m-12 0 6-6M22 19l3 3m-8 2 3 3',
  'M20 33a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm20 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM18 29 37 7Q40 13 26 24m4 5L11 7Q8 13 19 23',
  'M24 4Q10 21 10 29a14 14 0 0 0 28 0Q38 21 24 4ZM17 29q0 6 6 7',
  'M6 41q-2-2 0-4L23 20l5 5-17 17q-3 2-5-1ZM26 17 39 4q5 10-8 17Zm-7 9 3 3m-7 1 3 3',
  'M6 21V9a3 3 0 0 1 3-3h13l20 20q2 2 0 4L30 42q-2 2-4 0L6 22ZM18 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
];
const glyph = (id,x,y,size,c,w = 3) => `<g transform="translate(${x} ${y}) scale(${size/48})">${line(drawings[id],c,w)}</g>`;

function jobInfo(s) {
  return work.map(j => {
    const status = !s.jobs.includes(j) ? 'done' : s.day < j.start ? 'opens '+dayName(j.start-s.day)
      : j.end < s.day ? '1 day late' : j.end === s.day ? 'last day' : 'by '+dayName(j.end-s.day);
    return j.name+' '+status;
  }).join(', ');
}

// One arc per eligible day. Dark arcs count down including today.
// White arcs on the waiting plate indicate windows that have not opened.
function jobRing(s,j) {
  const x = 27 + j.id*68, y = 35;
  if (!s.jobs.includes(j)) return dot(x,y,24,pale)+line(`M${x-8} ${y}l6 6 11-12`,quiet,3);
  if (j.end < s.day) return dot(x,y,26,late) + glyph(j.id,x-17,y-17,34,lateInk,3.2);
  const first = s.first.set.includes(j);
  const days = j.end-j.start+1;
  const remaining = j.end-s.day+1;
  const radius = first ? 24 : 23;
  const gap = first ? 9 : 7;
  const dial = join(range(days),t => {
    const color = s.wait ? white : t >= remaining ? pale : first ? map : quiet;
    return arc(x,y,radius,t*360/days+gap,(t+1)*360/days-gap,color,first ? 4.5 : 3);
  });
  const face = first ? dot(x,y,19,s.wait ? white : map) : '';
  const color = first ? (s.wait ? ink : white) : quiet;
  const size = first ? 28 : 31;
  return dial + face + glyph(j.id,x-size/2,y-size/2,size,color,first ? 3.3 : 3.1);
}
function batteries(s) {
  const strip = shape(join(work,j=>jobRing(s,j)),jobInfo(s));
  const when = s.overdue ? warning(s,234,73) : right(s.wait ? '2 of 5 jobs' : s.when,74,18,600,quiet);
  return {own:strip + label(s.first.name,0,70,23,700,ink) + when};
}

function arc(x,y,r,from,to,col,weight) {
  const at = a => [x + Math.sin(a*Math.PI/180)*r, y - Math.cos(a*Math.PI/180)*r].join(' ');
  return line(`M${at(from)}A${r} ${r} 0 ${to-from>180?1:0} 1 ${at(to)}`,col,weight);
}

function wheel(s) {
  const dial = join(range(5), i => arc(47,50,39,72*i+7,72*i+65, i < s.first.set.length ? map : pale, 12));
  return { own: shape(dial,'Jobs with the nearest deadline out of five') +
    center(s.jobs.length,47,19,29,700,ink) + center('jobs',47,54,14,600,quiet) +
    label(s.first.name,117,16,26,700,ink) + label(s.when,117,61,18,600,quiet) };
}

function stacks(s) {
  const start = s.day - (s.overdue ? 1 : 0);
  const x = d => 176 + 34*(d-start);
  const groups = s.wait ? [s.first, {set:s.jobs.slice(2),start:3}] : s.groups;
  const bars = join(groups,(g,i) => join(g.set,(j,k) => {
    const cx = x(s.wait ? g.start : g.end);
    const cy = 51 - k*18;
    return i ? dot(cx,cy,7.5,quiet) + dot(cx,cy,5,s.paper) : dot(cx,cy,7.5,s.overdue ? late : map);
  }));
  const timing = s.overdue ? warning(s,0,56) : label(s.wait ? 'First to open' : s.when,0,56,17,600,quiet);
  return {own: shape(bars, s.wait ? 'Start dates' : 'Last dates') +
    label(s.first.name,0,16,23,700) + timing +
    join(range(5),i => {
      const d = start+i;
      if (d!==s.day) return center(25+d-s.day,x(d),70,15,600,quiet);
      return label(25,x(d)-14,66,15,600,white,{background:map,width:28,lineHeight:'28px',textAlign:'center',borderRadius:14});
    })};
}

function banner(s) {
  const portion = 65.2;
  const strip = join(s.groups, (g,i) => rect(g.set[0].id*portion,39,g.set.length*portion-3,22,6,[map,rowkey,pale][i]));
  return {own: shape(strip,'Relative numbers of jobs by deadline') + label('5 jobs open',0,0,20,700,ink) +
    join(s.groups, (g,i) => {
      const mid = (g.set[0].id+g.set.length/2)*portion-1.5;
      return center(g.set.length+' by '+dayName(g.end-s.day),mid,74,15,600,i ? quiet : ink);
    }) };
}

function cliff(s) {
  const days = range(5).map(i => s.day+i);
  const active = d => s.jobs.filter(j => j.start<=d && j.end>=d).length;
  const bg = shape(path('M140 166' + join(days,d => 'V'+(147-15*active(d))+'h46')+'V166Z',map),
    'Jobs in their window by date',370,166);
  return {bg, own: label(active(s.day),0,4,44,700) + label('jobs open',0,67,17,600,quiet) +
    join(days, (d,i)=> center(25+i,138+44*i,80,14,600,white,map))};
}

function calendar(s) {
  const top = s.overdue ? late : map;
  const leaf = rect(0,11,94,88,17,s.wait ? white : pale)+path('M0 41V27Q0 11 16 11H78Q94 11 94 27V41Z',top)+
    [24,70].map(x=>rect(x-5,2,10,17,5,s.paper)+rect(x-3,3,6,14,3,map)).join('');
  const d = s.wait ? s.first.start-s.day : s.delta;
  const sub = s.wait ? 'First jobs' : s.delta > 0 ? 'Due first' : s.when;
  const note = s.wait ? '3 more on Sun' : s.overdue ? 'Coccidiosis ends today' :
    s.delta === 0 ? 'ID by Sun' : '3 other jobs open';
  return {own: shape(leaf) +
    center(dayName(d),47,16,15,700,s.overdue ? lateInk : white,top) + center(25+d,47,44,40,700,ink) +
    label(sub,116,4,16,600,quiet) + label(s.first.name,116,36,24,700) +
    label(note,116,77,16,500,quiet) };
}

function files(s) {
  const page = (w,y,col) => path(`M0 173V${y+14}q0 -14 14 -14H${w-18}q18 0 18 18v105Z`,col);
  const bg = shape(page(373,62,pale)+page(291,72,low)+page(207,82,map),'Three deadlines in December',370,166);
  return { bg, own: label(s.first.name,0,39,22,700,white,{background:map}) + label('By tomorrow',0,77,16,500,white,{background:map}) +
    center('Sun',227,27,15,500,white,low) + center('27',227,57,24,700,white,low) +
    center('Tue',307,17,15,500,ink) + center('29',307,47,24,700,ink) };
}

function bubbles(s) {
  const points = [[208,51],[257,27],[292,66]];
  const discs = [...s.groups].reverse().map((g,i) => {
    const [x,y] = points[2-i], r = 22*Math.sqrt(g.set.length);
    return dot(x,y,r+3,white)+dot(x,y,r,[low,pale,map][i]);
  }).join('');
  return {own: shape(discs, 'Jobs grouped by last day') +
    label('5 jobs open',0,11,16,500,quiet) + label(s.first.name,0,39,23,700) + label(s.when,0,78,16,600,quiet) +
    join(points,([x,y],i) => center(dayName(s.groups[i].end-s.day),x,y-10,15,600,i===1 ? ink : white,[map,pale,low][i]))};
}

function fork(s) {
  const stems = line('M36 22h62c24 0 16 28 42 28h12M36 78h62c24 0 16-28 42-28',ink,3);
  return {own: shape(stems+dot(152,50,6,map) + glyph(0,0,3,38,map)+glyph(1,0,59,38,map)) +
    label('Iron',46,8,18,700,ink,{background:white,padding:'0 7px 3px'}) +
    label('Tails',46,64,18,700,ink,{background:white,padding:'0 7px 3px'}) +
    label('First deadline',172,19,15,500,quiet)+label('Tomorrow',172,51,25,700)};
}

function tools(s) {
  const art = glyph(0,182,3,86,map,2.5) + glyph(1,258,26,70,low,2.5);
  return {own: shape(art, 'Iron and tail processing tools') + label(s.when,0,6,16,600,quiet) +
    label(s.first.name,0,34,27,700) + label('+ 3 more jobs',0,78,15,500,quiet)};
}

function ruler(s) {
  const x = day => 6 + (day-1)*52;
  const ticks = join(range(7),i => rect(x(i+1)-1.5,68,3,30,1.5, i+1<s.day ? pale : quiet));
  const minor = join(range(24).filter(i=>i%4),i => rect(5+i*13,85,2,13,1, i < 8 ? pale : rowkey));
  const pointer = path('M101 55h18l-9 10z',map);
  const end = rect(x(s.first.end)-6,62,12,36,6,map);
  return {own: shape(ticks+minor+pointer+end, 'First seven days, today and first deadline') +
    label(s.first.name,0,7,25,700)+right('By tomorrow',13,18,600,quiet)};
}

// Similar triangles let the area of the sand show whole days left and elapsed.
function hourglass(s) {
  const days = s.first.end - s.first.start + 1;
  const fraction = (s.delta + 1) / days;
  const glass = line('M5 8h72M5 95h72M11 9c0 27 25 31 25 43S11 69 11 94M71 9c0 27-25 31-25 43s25 17 25 42',map,5);
  const sand = (top,r) => {
    const side = 29 * Math.sqrt(r);
    const peak = top ? 46 : 87-side;
    const bottom = top ? 46-side : 87;
    return path(`M41 ${peak}L${41-side*.78} ${bottom}h${side*1.56}Z`,top ? map : rowkey);
  };
  return {own: shape(glass+sand(true,fraction)+sand(false,1-fraction),'Two of three days remaining') +
    label(s.first.name,109,16,26,700) + label(s.when,109,61,18,600,quiet)};
}

const ideas = [
  ['Window lanes',windows], ['Tool rings',batteries], ['Priority dial',wheel],
  ['Deadline dots',stacks], ['Job shares',banner], ['Closing staircase',cliff],
  ['Desk calendar',calendar], ['Deadline folders',files], ['Workload bubbles',bubbles],
  ['Shared deadline',fork], ['First tools',tools], ['Day ruler',ruler], ['Window hourglass',hourglass]
];

function render(draw,s) {
  const { own, bg, plate } = draw(s);
  return widget({...TASKS.piglets, wait:s.wait, when:'Tomorrow', tall:true, bg, plate},own);
}
function sample(v,n,draw,s) {
  return {v,n,w:410,h:206,m:card(render(draw,s),206)};
}
function drawer(draw,s) {
  const pens = r => [
    pen(10,r(-1),'A04','2457','Weaned 7 d'),
    pen(10,r(0),'A03','3538','Litter '+s.day+' d',[['fix',1],['dose',1]],1),
    pen(10,r(1),'A02','4619','Weaned 3 d'),
    pen(211,r(-1),'B04','4242','Preg 116 d',[['eye',0]]),
    pen(211,r(0),'B03','5323','Farrowing 1 h',[['warn',0]]),
    pen(211,r(1),'B02','6404','Farrowing 3 h')
  ];
  return {v:'PICK in the drawer',n:s.n,w:390,h:520,m:phone(render(draw,s),{tall:true,pens})};
}
const listed = ideas.map(([name,draw]) => sample('EXPLORED',name,draw,usual));
function series(rank, name, draw, examples) {
  return examples.map(s => sample(rank+' '+name,s.n,draw,s));
}
module.exports = [
  ...listed,
  ...series('PICK','Tool rings',batteries,states),
  drawer(batteries,usual),
  ...series('Second','Window lanes',windows,[usual,missed,tomorrow]),
  ...series('Third','Desk calendar',calendar,[usual,lastDay,tomorrow]),
  ...series('Fourth','Deadline dots',stacks,[usual,missed,tomorrow])
];
