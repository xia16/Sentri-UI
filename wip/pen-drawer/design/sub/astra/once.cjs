// Alternative examples for A03, Friday 25 December 2026 at 07:10.
// Shift the window in the edge cases so the current date stays fixed.
const { C, el, pen, TASKS, widget, card, phone, WAIT } = require('../../widget.cjs');
const { ink, quiet, pale, late, lateInk, map } = C;
const white = '#FFFFFF';

// Which decision can the header help with?
// Pregnancy: can the check wait? Is it a recheck? Leave outcomes to the recording sheet.
// Sow check: how many alive and dead? Last day takes priority over that split.
// Weaning: how many to account for? Origin is a subset. Lateness takes priority.
// The pen above already has the sow ID and days since mating / farrowing.
const examples = {
  pregnancy: [
    { name: 'usual', start: 25 },
    { name: 'recheck', start: 25, repeat: true },
    { name: 'last day', start: 23 },
    { name: 'upcoming', start: 29, when: 'In 4 days' },
  ],
  sow: [
    { name: 'usual', live: 12, dead: 1, start: 25 },
    { name: 'last day', live: 12, dead: 1, start: 23 },
    { name: 'three dead', live: 11, dead: 3, start: 25 },
    // Illustrative day zero. Days 1–3 start the morning after farrowing.
    { name: 'upcoming', live: 12, dead: 1, start: 26, when: 'Tomorrow' },
  ],
  weaning: [
    { name: 'usual', count: 12 },
    { name: 'late', count: 12, overdue: 2 },
    { name: 'mixed litter', count: 9, foster: 3 },
    { name: 'upcoming', count: 12, when: 'In 3 days' },
  ],
};
const today = 25;
const weekday = (d,full=false) => {
  const name = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][(d+1)%7];
  return full?name:name.slice(0,3);
};
const end = s => s.start + 2;
const isLast = s => end(s) === today;
const deadline = s => isLast(s) ? 'Last day' : 'By ' + weekday(end(s)) + ' ' + end(s);
const remaining = s => Math.min(3, end(s) - today + 1);
const seq = (n, draw) => Array.from({length: n}, (_,i) => draw(i)).join('');
const at = (x,y,html,extra = {}) => el('div', { position:'absolute', left:x, top:y, ...extra }, html);
const type = (x,y,t,sz=16,wt=600,col=ink,w=0,align='left') => at(x,y,t,{
  color:col, whiteSpace:'nowrap', fontSize:sz, fontWeight:wt, lineHeight:(sz+4)+'px',
  letterSpacing:sz >= 32 ? -1.5 : sz >= 22 ? -.7 : -.2, ...(w ? { width:w, textAlign:align } : {}),
});
const mid = (x,y,w,t,sz,wt,col) => type(x,y,t,sz,wt,col,w,'center');
const right = (y,t,sz,wt,col) => type(0,y,t,sz,wt,col,326,'right');
const svg = (w,h,body) => `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">${body}</svg>`;
const draw = (x,y,w,h,body) => at(x,y,svg(w,h,body));
const box = (x,y,w,h,r,fill=ink) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x,y,r,c=ink,stroke='none',width=0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${width}"/>`;
const path = (d,fill=ink,stroke='none',width=0) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const stroke = (d,w,c=ink) => path(d,'none',c,w);
const point = (x,y,r,a) => [x+r*Math.sin(a*Math.PI/180),y-r*Math.cos(a*Math.PI/180)];
const arc = (x,y,r,a,b,w,c) => stroke(`M${point(x,y,r,a)}A${r},${r} 0 ${b-a>180?1:0} 1 ${point(x,y,r,b)}`,w,c);
const ray = (x,y,r1,r2,a,w,c) => stroke(`M${point(x,y,r1,a)}L${point(x,y,r2,a)}`,w,c);
const normal = (own,bg) => ({ own, bg });
const tall = (own,bg) => ({ own, bg, tall:true });
const surface = s => s.when ? WAIT : white;
const disc = (x,y,w,t,size,bg) => at(x,y,mid(0,(w-size-4)/2,w,t,size,700,white),
  {background:bg,width:w,height:w,borderRadius:'50%'});

// Pregnancy
const byDay = s => isLast(s) ? 'Last day' : 'By '+weekday(end(s),true);
function week(s) {
  const first = end(s)>27 ? today : 21;
  const x = d => 25 + (d-first)*46;
  const ribbon = at(x(s.start)-20.5,56,'',{
    width:133,height:41,borderRadius:21,background:s.when?white:pale,
  });
  return tall(type(0,1,s.repeat?'Recheck':byDay(s),20,700)+ribbon+
    seq(7,i=>{
      const d = first+i, now = d===today, inside = s.start<=d && d<=end(s);
      const date = now ? disc(x(d)-20.5,56,41,d,18,map) :
        mid(x(d)-20,65.5,40,d,18,inside?700:500,inside?ink:quiet);
      return mid(x(d)-20,32,40,weekday(d),14,inside?700:500,inside?ink:quiet)+date;
    }));
}
function dial(s) {
  const a = -60+60*(today-s.start);
  const face = seq(3,i=>arc(77,76,62,-82+i*60,-38+i*60,16,i+s.start===today?map:s.when?white:pale));
  const hand = s.when?'':ray(77,76,0,43,a,5,ink)+dot(77,76,8);
  const caption = s.repeat ? 'Recheck' : s.when || isLast(s) ? 'One check' : 'Day '+(today-s.start+1)+' of 3';
  return tall(type(0,16,caption,16,600,quiet) +
    type(0,47,deadline(s),28,700) + draw(172,6,154,90,face+hand));
}
function paper(s) {
  // The number of pages is the available days, counting today. Front page is the deadline.
  const pages = remaining(s);
  const layer = i => at((pages-1-i)*14,5+i*9,'',{
    width:98,height:108-i*9,borderRadius:'17px 17px 0 0',background:i?C.rowkey:s.when?white:pale,
  });
  const date = at(0,23,
    mid(0,10,98,'DEC',14,700,white)+mid(0,36,98,end(s),36,700,white)+
    draw(0,0,98,24,dot(18,19,3.5,white)+dot(80,19,3.5,white)),
    {width:98,height:90,borderRadius:'17px 17px 0 0',background:s.when?quiet:map});
  return tall(type(152,21,s.repeat?'Recheck by':isLast(s)?'Last day':'Window ends',16,600,quiet)+
    type(152,53,weekday(end(s),true),28,700), at(22,53,seq(pages-1,layer)+date));
}
function rail(s) {
  const x = i=>22+61*i;
  const station = i => i+s.start===today ? dot(x(i),13,12)+dot(x(i),13,4,white) :
    dot(x(i),13,6,surface(s),quiet,3);
  const lead = s.repeat ? 'Recheck' : byDay(s);
  return normal(type(0,17,lead,22,700) +
    draw(160,5,166,26,stroke('M22 13H144',3,quiet)+seq(3,station))+
    seq(3,i=>mid(160+x(i)-22,38,44,weekday(i+s.start),15,i+s.start===today?700:500,i+s.start===today?ink:quiet)));
}
function mini(s) {
  // One bound strip. The dark section moves from the first date to the last.
  const page = seq(3,i=>{
    const d = s.start+i, current = d===today;
    const fill = current?map:s.when?white:pale;
    const text = current?white:d<today?quiet:ink;
    const date = mid(0,12,55,d,21,700,text);
    return at(161+i*55,11,date,{width:55,height:46,background:fill,
      borderRadius:i===0?'12px 0 0 12px':i===2?'0 12px 12px 0':0});
  });
  const wire = seq(3,i=>stroke(`M${27.5+55*i} 2v9`,4,quiet));
  return normal(type(0,19,s.repeat?'Recheck':byDay(s),22,700)+page+draw(161,7,165,14,wire));
}
function hem(s) {
  const w = 370/3;
  return normal(type(0,8,s.repeat?'Recheck':'One check',18,600,quiet)+right(6,deadline(s),22,700),
    svg(370,124,seq(3,i=>box(i*w+1,98,w-2,32,3,i+s.start===today?map:pale))));
}
function falling(s) {
  const bar = i => box(3+59*i,62-(3-i)*20,47,(3-i)*20,7,i+s.start===today?ink:pale);
  return tall(type(0,15,s.repeat?'Recheck':'One check',16,600,quiet)+
    type(0,46,deadline(s),30,700)+draw(155,0,171,64,seq(3,bar))+
    seq(3,i=>mid(155+i*59,74,53,weekday(s.start+i),15,600,quiet)));
}
function span(s) {
  const track = stroke('M9 12H147',3,quiet) + stroke('M138 4L147 12L138 20',3,quiet);
  return normal(type(0,4,weekday(s.start),14,600,quiet) + type(0,32,s.start+' Dec',22,700)+
    draw(85,32,156,24,track + dot(9,12,8)) + right(4,weekday(end(s)),14,600,quiet) +
    right(32,end(s)+' Dec',22,700) + mid(85,4,156,s.repeat?'Recheck':'One check',15,700));
}

// Sow check
const split = s => s.live / (s.live+s.dead);
const stackedCounts = (s,x=0) => type(x,0,s.live+' alive',23,700) + type(x,37,s.dead+' dead',16,600,quiet);
const endNote = s => right(16,deadline(s),17,isLast(s)?700:600,isLast(s)?ink:quiet);
function census(s) {
  const grid = (n,col,open) => seq(n,i=>{
    const x = 8 + i%col*19, y = 9 + Math.floor(i/col)*19;
    return open ? dot(x,y,6.2,'none',quiet,2.4)+stroke(`M${x-4} ${y+4}l8 -8`,2,quiet) : dot(x,y,7.5,map);
  });
  return normal(draw(0,0,76,56,grid(s.live,4,false))+
    draw(85,0,17,56,grid(s.dead,1,true))+stackedCounts(s,120)+endNote(s));
}
function donut(s) {
  // One arc per piglet, starting at the top. Leave a narrow cut between adjacent arcs.
  const n = s.live+s.dead, step = 360/n;
  const ring = seq(n,i=>{
    const a = step*i+1.8, b = step*(i+1)-1.8;
    const col = i<s.live ? s.when?quiet:map : s.when?white:pale;
    return path(`M${point(45,45,44,a)} A44 44 0 0 1 ${point(45,45,44,b)}
      L${point(45,45,26,b)} A26 26 0 0 0 ${point(45,45,26,a)}Z`,col);
  });
  const counts = type(0,13,s.live+' alive',26,700)+type(117,16,s.dead+' dead',22,600,quiet);
  const due = type(0,58,byDay(s),19,isLast(s)?700:600,isLast(s)?ink:quiet);
  return tall(counts+due+draw(234,8,90,90,ring));
}
function share(s) {
  const w = split(s)*326;
  const bar = box(0,0,w-2,19,6,s.when?quiet:map)+box(w+2,0,324-w,19,6,s.when?white:pale);
  return tall(type(0,4,s.live+' alive',26,700)+right(7,s.dead+' dead',22,600,quiet)+
    draw(0,45,326,19,bar)+type(0,76,deadline(s),17,isLast(s)?700:600,isLast(s)?ink:quiet));
}
function stems(s) {
  const bars = [s.live,s.dead].map((n,i)=>box(0,7+i*45,n*11,17,8.5,i?C.rowkey:ink)).join('');
  return tall(type(0,8,s.live+' alive',22,700)+type(0,53,s.dead+' dead',22,600,quiet)+
    draw(102,6,138,72,bars)+right(12,deadline(s),15,600,quiet));
}
function area(s) {
  const small = 48*Math.sqrt(s.dead/s.live);
  return tall(at(0,2,mid(0,16,96,s.live,33,700,white)+mid(0,62,96,'alive',15,600,white),
      {width:96,height:96,borderRadius:'50%',background:map})+
    disc(148-small,50-small,2*small,s.dead,17,quiet)+mid(112,78,72,'dead',15,600,quiet)+
    right(36,deadline(s),20,700));
}
function crest(s) {
  const hill = (x,r,bg,label) => at(x-r,166-r,label,{
    width:2*r,height:r,background:bg,borderRadius:`${r}px ${r}px 0 0`,
  });
  const r = 100*Math.sqrt(s.dead/s.live);
  const live = mid(0,14,200,s.live,34,700,white)+mid(0,61,200,'alive',16,600,white);
  return tall(mid(206,3,120,deadline(s),16,isLast(s)?700:600,isLast(s)?ink:quiet)+
    mid(206,33,120,s.dead+' dead',18,700),
    hill(100,100,s.when?quiet:map,live)+hill(288,r,s.when?white:pale,''));
}
function rays(s) {
  const n = s.live+s.dead;
  const marks = seq(n,i=>ray(82,84,59,77,-85+i*170/(n-1),9,i<s.live?map:pale));
  return tall(draw(0,7,164,90,marks)+mid(0,34,164,s.live,30,700)+mid(0,77,164,'alive',15,600)+
    type(194,19,s.dead+' dead',23,700)+type(194,59,deadline(s),17,600,quiet));
}

// Weaning
const fostered = (s,i) => i >= s.count-(s.foster||0);
const lateLabel = s => s.overdue+' days late';
function amount(s,x=0,y=7) {
  return type(x,y,s.count,36,700) + type(x+(s.count>9?52:34),y+15,'piglets',18,600,quiet);
}
const source = s => 'including '+s.foster+' from another sow';
function weanWords(s) {
  if (s.overdue) return type(0,4,lateLabel(s),20,700,lateInk)+type(0,38,s.count+' piglets',16,600,lateInk);
  if (s.foster) return type(0,0,s.count+' piglets',22,700)+type(0,36,source(s),15,600,quiet);
  return amount(s);
}
const lateCorner = s => s.overdue ? svg(370,124,path('M0 53H119Q138 53 143 73L156 124H0Z',late)) : '';
function tally(s) {
  const size = s.foster ? 4 : 5, step = s.foster?10:12;
  const marks = seq(s.count,i=>{
    const pos = i%5, x = 8+(step*5+7)*Math.floor(i/5);
    const d = pos===4 ? `M${x-5} 35l${3*step+10} -22` : `M${x+pos*step+2} 6l-4 36`;
    return stroke(d,size,fostered(s,i)?C.rowkey:s.when?quiet:map);
  });
  const w = s.foster?102:160;
  return normal(weanWords(s)+draw(326-w,5,w,48,marks),lateCorner(s));
}
function matrix(s) {
  const cols = s.foster?3:6;
  const step = s.foster?18:28;
  const r = s.foster?7:10.5;
  const w = cols*step;
  const dots = seq(s.count,i=>{
    const x = step/2+step*(i%cols), y = 28+step*(Math.floor(i/cols)-(s.foster?1:.5));
    return fostered(s,i) ? dot(x,y,r-1.5,'none',quiet,2.8) : dot(x,y,r,s.when?quiet:map);
  });
  return normal(weanWords(s)+draw(326-w,2,w,56,dots),
    lateCorner(s));
}
function radial(s) {
  const marks = seq(s.count,i=>ray(50,50,32,44,i*360/s.count,10,fostered(s,i)?pale:s.when?quiet:map));
  const sub = s.overdue ? lateLabel(s) : s.foster ? source(s) : '';
  const bg = s.overdue ? svg(370,166,path('M370 103H162Q134 103 134 131V166H370Z',late)) : '';
  return tall(draw(0,0,100,100,marks)+mid(0,32,100,s.count,30,700)+
    type(127,sub?8:32,'piglets',26,600)+type(127,61,sub,s.foster?14:18,600,s.overdue?lateInk:quiet),bg);
}
function age(s) {
  const day = 21;
  const marks = seq(day,i=>box(2+15*i+Math.floor(i/7)*6,0,10,25,5,map));
  return tall(amount(s,0,0)+right(13,'Day '+day,17,600,quiet)+draw(0,62,326,25,marks));
}
function wire(s) {
  const beads = seq(s.count,i=>dot(8+i*13+11*Math.floor(i/5),13,6,ink));
  return normal(amount(s)+draw(144,14,182,26,stroke('M1 13H181',2,quiet)+beads));
}
function fan(s) {
  // Equal angles keep the fostered share true even where the card crops the fan.
  const x = s.foster ? 293 : 259;
  const step = s.foster ? 4.6 : 5.4;
  const marks = seq(s.count, i => {
    const a = (i-s.count/2)*step + .45, b = a+step-.9;
    const fill = fostered(s,i) ? C.rowkey : s.when ? quiet : map;
    return path(`M${point(x,236,169,a)} A169 169 0 0 1 ${point(x,236,169,b)} L${x} 236Z`,fill);
  });
  const bg = (s.overdue ? box(-20,53,174,90,16,late) : '')+marks;
  return normal(weanWords(s),svg(370,124,bg));
}
function scallop(s) {
  const step = 340/s.count;
  const marks = seq(s.count,i=>dot(15+(i+.5)*step,121,step/2-1.5,map));
  return normal(amount(s,0,0),svg(370,124,marks));
}

const sketches = {
  pregnancy: [['Week ribbon',week],['Three dates',mini],['Day dial',dial],['Paper calendar',paper],['Check rail',rail],
    ['Window hem',hem],['Days left',falling],['Date span',span]],
  sow: [['Census',census],['Split ring',donut],['Share bar',share],['Twin bars',stems],
    ['Bubbles',area],['Peaks',crest],['Litter arc',rays]],
  weaning: [['Gate tally',tally],['Dot matrix',matrix],['Spokes',radial],['Litter age',age],
    ['Counting wire',wire],['Page fan',fan],['Scallops',scallop]],
};
function render(task,fn,s) {
  const {own,...opts} = fn(s);
  const cfg = {...TASKS[task],...opts,wait:!!s.when,when:s.when};
  return { html:widget(cfg,own), tall:!!opts.tall };
}
function tile(v,task,n,fn,s) {
  const {html,tall} = render(task,fn,s);
  const h = tall?206:164;
  return {v,n:TASKS[task].t+' · '+n,w:410,h,m:card(html,h)};
}
const explored = Object.entries(sketches).flatMap(([task,list])=>
  list.map(([n,fn])=>tile('EXPLORED',task,n,fn,examples[task][0])));
// Each option uses a separate drawing for each task. Keep all states of the pick
// and one revealing exception per task for the three shorter comparisons.
const choices = [
  ['PICK Calendar and tally', mini, donut, tally],
  ['Second Week and dots', week, census, matrix],
  ['Third Paper and peaks', paper, crest, fan],
  ['Fourth Dial and bars', dial, share, radial],
];
const tasks = Object.keys(examples);
function set([v,...drawings], exceptions) {
  return tasks.flatMap((task,i) => {
    const states = examples[task].filter(s => !exceptions || s.name === 'usual' || s.when || s.name === exceptions[i]);
    return states.map(s => tile(v,task,s.name,drawings[i],s));
  });
}
function drawer(task,i) {
  const s = examples[task][0], {html,tall} = render(task,choices[0][i+1],s);
  const states = ['Bred 28 d','Litter 1 d','Litter 21 d'];
  const pens = y => [
    pen(10,y(-2),'A05','1376','Weaned 4 d'),pen(10,y(-1),'A04','2457','Weaned 7 d'),
    pen(10,y(0),'A03','3538',states[i],[['fix',1],['dose',1]],1),
    pen(10,y(1),'A02','4619','Weaned 3 d'),pen(211,y(-2),'B05','3161','Preg 113 d',[['move',1]]),
    pen(211,y(-1),'B04','4242','Preg 116 d',[['eye',0]]),pen(211,y(0),'B03','5323','Farrowing 1 h',[['warn',0]]),
    pen(211,y(1),'B02','6404','Farrowing 3 h'),
  ];
  return {v:'PICK in the drawer',n:TASKS[task].t,w:390,h:520,m:phone(html,{tall,pens})};
}
module.exports = [
  ...explored,
  ...set(choices[0]),
  ...tasks.map(drawer),
  ...set(choices[1], ['last day', 'three dead', 'mixed litter']),
  ...set(choices[2], ['recheck', 'three dead', 'late']),
  ...set(choices[3], ['last day', 'three dead', 'late']),
];
