'use strict';

const { TASKS, C, WAIT, card, widget, phone, el } = require('../../widget.cjs');

// Only the observation window belongs here. Pen, sow and days since weaning
// or mating are on the map. A sign or a gap changes how closely to look.
// Positions count scheduled checks, including the missed one.
const white = '#FFFFFF';
const { ink, quiet, pale, late, lateInk } = C;
const dates = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'];
const repeat = (length, draw) => Array.from({ length }, (_, i) => draw(i)).join('');
const svg = (w, h, art, alt) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block" role="img" aria-label="${alt}">${art}</svg>`;
const rect = (x,y,w,h,r,fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x,y,r,fill,stroke='none',width=0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const path = (d,fill,stroke='none',width=0) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const stroke = (d,color,width) => path(d,'none',color,width);
const at = (left, top, content, extra = {}) =>
  el('div', { position:'absolute', left, top, ...extra }, content);
const label = (x, y, text, size=16, color=ink, weight=600, align='left', extra={}) =>
  at(x, y, text, { fontSize:size, color, fontWeight:weight, whiteSpace:'nowrap',
    letterSpacing:size>=24 ? -0.8 : size>=16 ? -0.3 : 0,
    lineHeight:(size+4)+'px', transform:`translate(${{left:0,center:-50,right:-100}[align]}%,-50%)`, ...extra });
const band = (art, alt, h=58) => at(0,0,svg(326,h,art,alt));
const pair = (a,b) => label(0,12,a,20,ink,700) + label(0,46,b,15,quiet,500);
const usual = t => t==='heat' ? 'Expected today' : 'Morning check';
const zone = (own, bg='', tall=false) => ({own, bg, tall});

// The active slot is either due (a central point) or upcoming (a ring).
// Friday at 07:10 is the default. The final check is Tuesday afternoon.
const checks = {
  usual:  { name:'Morning', slot:4 },
  signs:  { name:'Signs yesterday', slot:4, signs:true },
  missed: { name:'Missed PM', slot:4, missed:3 },
  last:   { name:'Last check', slot:13 },
  wait:   { name:'Nothing due', slot:5, wait:true },
  first:  { name:'First morning', slot:0 },
  lastAM: { name:'Last morning', slot:12 },
};

function headline(task, state) {
  switch (state) {
    case 'signs':  return 'Signs yesterday';
    case 'missed': return 'Missed check';
    case 'first':  return 'First check';
    case 'lastAM': return 'Last day';
    case 'last':   return 'Last check';
    default:       return task==='heat' ? 'Expected today' : 'Day 3 of 7';
  }
}

function facts(task, state) {
  const {slot, wait, missed, signs} = checks[state];
  const day = Math.floor(slot/2);
  const isPM = slot%2 === 1;
  const period = isPM ? 'Afternoon' : 'Morning';
  const main = headline(task, state);
  const detail = wait ? '' : missed ? 'Yesterday PM' : isPM ? 'Day 7 of 7' : 'Next 16:00';
  const alt = period+' check, day '+(day+1)+' of 7'+(wait?' upcoming':' due')+
    (missed ? '. Yesterday afternoon missed' : '');
  return {slot, day, isPM, main, detail, alt, wait, missed, signs,
    paper:wait?WAIT:white, future:wait?white:pale};
}

function cross(x, y, r) {
  return stroke(`M${x-r} ${y-r}L${x+r} ${y+r}M${x+r} ${y-r}L${x-r} ${y+r}`, lateInk, 2);
}

function twinTracks(t, f) {
  const {slot,wait,missed,main,detail,future,paper,alt,isPM} = f;
  const marks = repeat(14,i=>{
    const x=196+20*Math.floor(i/2), y=i%2 ? 45 : 15;
    if(i===missed) return dot(x,y,9.5,late)+cross(x,y,3);
    if(i===slot) return wait ? dot(x,y,8,paper,quiet,2) : dot(x,y,9.5,ink)+dot(x,y,3.5,white);
    return dot(x,y,6.5,i<slot?quiet:future);
  });
  const summary=wait ? label(0,29,main,17,ink,700) :
    label(0,15,main,17,ink,700)+label(0,45,detail,15,quiet,500);
  return zone(summary+
    label(176,15,'AM',13,isPM?quiet:ink,isPM?500:700,'right') +
    label(176,45,'PM',13,isPM?ink:quiet,isPM?700:500,'right') + band(marks,alt));
}

function calendar(t) {
  const week = repeat(7,i=>{
    const x=19+48*i;
    const disc = i===2 ? {background:ink,borderRadius:'50%',width:36,lineHeight:'36px',textAlign:'center'} : {};
    return label(x,44,dates[i],14,i===2?ink:quiet,600,'center') +
      label(x,81,23+i,18,i===2?white:ink,700,'center',disc);
  });
  return zone(label(0,14,usual(t),20,ink,700)+label(326,16,'Next 16:00',16,quiet,600,'right')+week,'',true);
}

function daybreak(t, f) {
  const { day, isPM, main, wait, missed, future, alt, detail } = f;
  const rays = repeat(7,i=>{
    const h = i===day ? 20 : 13;
    const color = missed && i===day-1 ? late : i<=day ? ink : future;
    return '<g transform="rotate('+(i-3)*25+' 273 124)">'+rect(268,77-h,10,h,5,color)+'</g>';
  });
  const fill = wait?quiet:ink;
  const sun = dot(273,124,40,fill);
  const time = label(251,48,isPM?'PM':'AM',17,white,700,'center',{background:fill});
  const summary=wait ? label(0,29,main,20,ink,700) : pair(main,detail);
  return zone(summary+time,svg(370,124,rays+sun,alt));
}

function checkDial(t, f) {
  const ticks = repeat(14,i=>{
    const mark = dot(270,64,i===f.slot?6:4.5,i<=f.slot?ink:pale)+
      (i===f.slot?dot(270,64,2.5,white):'');
    return `<g transform="rotate(${i*360/14} 270 90)">${mark}</g>`;
  });
  return zone(pair('Check 5 of 14','Next 16:00')+label(248,36,'AM',15,ink,700,'center'),
    svg(370,124,ticks,f.alt));
}

function nextStop(t) {
  const route=stroke('M15 56H309',pale,7)+dot(15,56,15,ink)+dot(15,56,5,white)+dot(309,56,10,white,quiet,3);
  return zone(label(0,14,usual(t),22,ink,700)+band(route,'Morning now, afternoon still ahead',100)+
    label(0,90,'Morning',16,ink,700)+label(326,90,'16:00',16,quiet,600,'right'),'',true);
}

function foldedCount() {
  const page=path('M212 124L264 60H370V124Z',ink);
  return zone(pair('Morning check','Next 16:00')+label(195,22,'5',36,ink,700,'center')+
    label(266,37,'14',32,white,600,'center',{background:ink}),svg(370,124,page,'Check number out of 14'));
}

// Read the watch across, one day per column, AM above PM. A sign is
// known only to the day, so it never gets assigned to one of the slots.
function phaseHalf(f,x,index) {
  const pm = index%2===1;
  const y = pm?64:45;
  const selected = index===f.slot;
  const fill = index===f.missed ? late :
    selected && !f.wait ? ink : index<f.slot ? quiet : f.future;
  const shape = pm ?
    'M-15 56H15v2a15 15 0 0 1-30 0Z' :
    'M-15 53H15v-2a15 15 0 0 0-30 0Z';
  const mark = index===f.missed ? cross(x,y,3) : !selected ? '' :
    f.wait ? dot(x,y,4.25,white,quiet,2) : dot(x,y,4.25,white);
  return '<g transform="translate('+x+' 0)">'+path(shape,fill)+'</g>'+mark;
}
function signDay(x) {
  const lens = path('M-11 0Q0 -14 11 0Q0 14 -11 0Z',white)+dot(0,0,4,ink);
  return rect(x-15,36,30,37,15,ink)+'<g transform="translate('+x+' 54.5)">'+lens+'</g>';
}
function splitWeek(t, f) {
  const position = i => 51+43*i;
  const phases = repeat(7,i=>{
    const x=position(i);
    if(f.signs && i===f.day-1) return signDay(x);
    return phaseHalf(f,x,i*2)+phaseHalf(f,x,i*2+1);
  });
  const days = repeat(7,i=>label(position(i),91,dates[i],14,i===f.day?ink:quiet,i===f.day?700:500,'center'));
  const title = f.missed ? 'Missed yesterday' : f.main;
  const next = f.isPM || f.signs || f.missed ? '' : label(326,16,'Next 16:00',16,quiet,600,'right');
  return zone(label(0,14,title,20,ink,700) + next +
    label(0,42,'AM',13,f.isPM?quiet:ink,f.isPM?500:700)+
    label(0,67,'PM',13,f.isPM?ink:quiet,f.isPM?700:500)+
    band(phases,f.alt,100)+days,'',true);
}

function clockHands() {
  const face=dot(268,90,32,ink)+repeat(12,i=>
    `<g transform="rotate(${i*30} 268 90)">${rect(267,62,2,i%3?3:5,1,pale)}</g>`) +
    stroke('M268 70V90L281 97.5',white,3)+dot(268,90,3,white);
  return zone(pair('Morning check','Next 16:00'),svg(370,124,face,'Next check at four in the afternoon'));
}

function dayPin(t) {
  const track=rect(0,62,326,4,2,pale)+rect(0,62,112,4,2,ink);
  const pin=path('M112 58C106 51 92 40 92 29a20 20 0 1 1 40 0c0 11-14 22-20 29Z',ink);
  return zone(band(track+pin,'Third day of seven',100)+label(112,29,'25',17,white,700,'center',{background:ink})+
    label(0,88,'23 Dec',14,quiet)+label(326,88,'29 Dec',14,quiet,600,'right')+
    label(326,26,usual(t),20,ink,700,'right'),'',true);
}

function pageStack() {
  const pages=repeat(5,i=>rect(216+16*(4-i),55+3*(4-i),68,64-6*(4-i),10,white)+
    rect(218+16*(4-i),57+3*(4-i),64,60-6*(4-i),9,i===4?ink:pale));
  return zone(pair('Morning check','Through 29 Dec')+label(228,15,'FRI',13,white,700,'center',{background:ink})+
    label(228,45,'25',22,white,700,'center',{background:ink}),svg(370,124,pages,'Five days including today'));
}

function checkRibbon(t, f) {
  // Each long/short pair marks one day. The dark field ends at this slot.
  const base = f.wait?quiet:ink;
  const cut = 19 + (f.slot+1)*24;
  const field = path('M0 89H'+cut+'V124H0Z',base);
  const ticks = repeat(14, i=>{
    const x = 31+i*24;
    const y = i%2 ? 110 : 101;
    const missed = i===f.missed;
    const tone = i<=f.slot ? white : f.wait ? white : C.rowkey;
    if(missed) return rect(x-5,95,10,34,4,late);
    const bar = rect(x-2.5,y,5,32,2.5,tone);
    if(i!==f.slot) return bar;
    return bar + path('M'+(x-7)+' 89h14l-7 7Z',f.paper);
  });
  const title = f.missed?'Missed yesterday PM':f.main;
  const n = (f.wait?'Next ':'Check ')+(f.slot+1)+' of 14';
  return zone(label(0,14,title,19,ink,700)+label(326,15,n,16,quiet,600,'right'),
    svg(370,124,field+ticks,f.alt));
}

function dailyBars(t, f) {
  // Scheduled checks through the current one. No outcome is inferred.
  const guide = repeat(2,i=>
    '<path d="M138 '+(12+30*i)+'H326" stroke="'+pale+'" stroke-width="2" stroke-dasharray="3 4"/>');
  const bars = repeat(7,i=>{
    const count = Math.max(0,Math.min(2, f.slot+1-2*i));
    const x = 149+27*i;
    if (!count) return rect(x-8,68,16,4,2,pale);
    return rect(x-8,72-count*30,16,count*30,5,i===f.day?ink:quiet);
  });
  const days = repeat(7,i=>label(149+27*i,90,dates[i][0],13,i===f.day?ink:quiet,600,'center'));
  return zone(label(0,25,'Check 5',24,ink,700)+label(0,62,'of 14',16,quiet)+
    label(125,12,'2',13,quiet,500,'right')+label(125,42,'1',13,quiet,500,'right')+
    band(guide+bars,'Checks scheduled through this morning by day',100)+days,'',true);
}

function timeArch(t, f) {
  // The arc spans one day, with noon at its apex.
  const point = h => [163-157*Math.cos(Math.PI*h/24),95-55*Math.sin(Math.PI*h/24)];
  const now=point(7+10/60), next=point(16);
  const last=f.slot===13;
  const shade=f.wait?quiet:ink;
  const arc=stroke('M6 95A157 55 0 0 1 320 95',f.future,8)+
    stroke('M6 95A157 55 0 0 1 '+(last?next:now),shade,8)+
    (last?'':dot(...now,12,shade)+dot(...now,4.5,white))+
    (last?dot(...next,12,ink)+dot(...next,4.5,white):dot(...next,8.5,f.paper,shade,3));
  const first=last?'':label(now[0],16,'Now',16,shade,700,'center');
  const second=label(next[0],16,last?'Now':f.wait?'Next':'16:00',16,last?ink:quiet,600,'center');
  const notice=f.missed ? {background:late,borderRadius:5,padding:'1px 5px 2px'} : {};
  return zone(band(arc,f.alt,100)+first+second+
    label(163,85,f.missed?'Missed yesterday PM':f.main,f.missed?18:20,f.missed?lateInk:ink,700,'center',notice),'',true);
}

function watchLens() {
  const iris=repeat(7,i=>dot(203+i*20,88,i===2?15:4,i===2?ink:i<2?quiet:pale)) + dot(243,88,5,white);
  const lens=stroke('M182 88Q263 28 344 88Q263 148 182 88Z',ink,5)+iris;
  return zone(pair('Day 3 of 7','Morning check'),svg(370,124,lens,'Third of seven days on watch'));
}

const ideas = [
  ['heat', 'Twin tracks', twinTracks],   ['return', 'Week calendar', calendar],
  ['heat', 'Seven rays', daybreak],       ['return', 'Check dial', checkDial],
  ['heat', 'Next stop', nextStop],        ['return', 'Folded count', foldedCount],
  ['heat', 'Split week', splitWeek],      ['return', 'Clock hands', clockHands],
  ['heat', 'Day pin', dayPin],            ['return', 'Page stack', pageStack],
  ['heat', 'Check ribbon', checkRibbon],  ['return', 'Daily bars', dailyBars],
  ['heat', 'Time arch', timeArch],        ['return', 'Watch lens', watchLens],
];

function sample(v, name, task, draw, state = 'usual', inDrawer = false) {
  const f = facts(task, state);
  const {own, bg, tall} = draw(task, f);
  const shared = f.wait ? {t:TASKS[task].t, wait:true, when:'16:00'} : TASKS[task];
  const html = widget({...shared, bg, tall}, own);
  const n = TASKS[task].t + ' · ' + name;
  if (inDrawer) return {v, n, w:390, h:520, m:phone(html, {tall, wait:f.wait})};
  const h = tall ? 206 : 164;
  return {v, n, w:410, h, m:card(html, h)};
}

function bothTasks(v, draw, states = ['usual','missed','wait']) {
  return ['heat','return'].flatMap(task =>
    states.map(state => sample(v, checks[state].name, task, draw, state)));
}

module.exports = [
  ...ideas.map(([task, name, draw]) => sample('EXPLORED', name, task, draw)),
  ...bothTasks('PICK Split week', splitWeek, Object.keys(checks)),
  sample('PICK in the drawer', 'Morning', 'heat', splitWeek, 'usual', true),
  ...bothTasks('Second Seven rays', daybreak),
  ...bothTasks('Third Twin tracks', twinTracks),
  ...bothTasks('Fourth Time arch', timeArch),
];
