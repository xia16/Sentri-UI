// node parts/build.mjs  ->  parts/index.html and parts/cases.tsv. The cases live in cases.mjs.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { GROUPS, CASES, FIELDS } from './cases.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)), rd = (f) => fs.readFileSync(path.join(D, f), 'utf8');
fs.writeFileSync(path.join(D, 'cases.tsv'), [['group', ...FIELDS].join('\t'), ...CASES.map((c) => [c.group, ...FIELDS.map((f) => c[f])].join('\t'))].join('\n') + '\n');
const fonts = (rd('../../room-flow/out/build/see.html').match(/@font-face\s*{[^}]*}/g) || []).join('\n');
const IC = new Function(rd('../src/icons.js') + ';return IC')();
const ic = (n, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${[].concat(IC[n]).map((d) => `<path d="${d}"/>`).join('')}</svg>`;
const SIGN = { E: 'Eye', T: 'Treat', F: 'Tool', B: 'Feed', N: 'Note' };
const signs = (s) => (s.match(/[A-Z]|\+\d/g) || []).map((x) => x[0] === '+' ? `<em>${x}</em>` : ic(SIGN[x], 15)).join('');
const lines = (t) => t.split(' / ').map((x) => `<span>${x}</span>`).join('');
const pen = (c, inTask) => { const words = inTask && c.task !== '=' ? c.task : c.general, sf = inTask ? c.surface : 'p';
  return `<span class="pen ${c.shape} ${sf}"><span class="r"><b>${c.left}</b><i>${signs(c.signs)}</i><u>${c.right === 'none' ? '' : c.right}</u></span>${lines(words)}</span>`; };
const wall = GROUPS.map(([g, note]) => { const cs = CASES.filter((c) => c.group === g), one = g === 'Stage', daily = g === 'Daily work';
  return `<section class="grp${one ? ' one' : ''}"><h3>${g}</h3>${note ? `<p>${note}</p>` : ''}<div class="cells">${cs.map((c) => `<button class="cell" data-id="${c.id}"><small>${c.case}</small><span class="pair">${pen(c, false)}${one ? '' : pen(c, true)}</span></button>`).join('')}</div>${one ? '' : `<p class="key">Left: general map. Right: ${daily ? 'that kind of work is on' : 'its task is on'}.</p>`}</section>`; }).join('');

/* one drawer, four areas */
const row = (n, name, body, cls = '') => `<div class="ar ${cls}"><span class="an">${n}</span><div class="ab">${body || `<span class="nil">${name}: nothing</span>`}</div></div>`;
const drawer = (who, sub, daily, prod, keys, move) => `<div class="dr">${row(1, 'Stage', `<b class="hd">${who}</b>${sub ? `<small>${sub}</small>` : ''}`)}${row(2, 'Daily work', daily.length ? `<span class="tags">${daily.map((t) => `<span class="tag">${t}</span>`).join('')}</span>` : '')}${row(3, 'Production', (prod || '') + (keys.length ? `<span class="keys">${keys.map((k, i) => `<span class="k${i ? '' : ' main'}">${k}</span>`).join('')}</span>` : ''))}${row(4, 'Move', move)}</div>`;
const prod = (what, when, tone, go) => `<span class="pr ${tone}"><b>${what}</b><small>${when}</small>${go ? ic('right', 18) : ''}</span>`;
const stepper = (id, pn) => `<span class="mv"><span class="st">${ic('down', 18)}</span><span><b>${id}</b><small>${pn}</small></span><span class="st">${ic('up', 18)}</span></span>`;
const A13 = (keys) => drawer('Bred 1 day', 'Batch 48 · Parity 1', ['Feed 2.4 kg'], prod('2nd mating', '09:10, in 2 h · dose JY002', 'n', !keys.length), keys, stepper('1728', 'A13'));
const crop = (x, marks, y = 612, h = 268) => `<div class="crop" style="--x:${x};--y:${y};--h:${h}"><i></i>${marks.map(([l, t, w, hh]) => `<em style="left:${l / 3.9}%;top:${t / h * 100}%;width:${w / 3.9}%;height:${hh / h * 100}%"></em>`).join('')}</div>`;

const parts = [
  ['Room drawer', 'What can I do in this room?', 'Nothing in hand, no task on.', drawer('Batch 48', '37 pigs', ['Treat 1', 'Fix 1', 'Feed 14', 'Watch 4'], prod('Morning heat check', '37 pigs', 'n', true) + prod('Breeding', '9 pigs', 'n', true), [], '<span class="keys"><span class="k">Finish room</span></span>'), 'One tag for each kind, all alike. Fix has no ring and no first place.'],
  ['Task drawer', 'How far am I?', 'A task on, nothing in hand.', drawer('Morning heat check', 'Batch 48', [], prod('20 expected today', '37 pigs · 3 in heat', 'n'), [], '<span class="keys"><span class="k">Finish heat check</span></span>'), 'No rows with places. The map shows them.'],
  ['Kind drawer', 'What do I bring?', 'Treat, Fix or Feed on, nothing in hand.', drawer('Treat', '3 pigs', ['Amoxicillin · 2 pigs · 20 mL', 'Meloxicam · 1 pig · 5 mL'], '', [], '<span class="keys"><span class="k">Close Treat</span></span>'), 'Only what the map cannot show: medicines to bring, or a fan for the whole room.'],
  ['Job sheet', 'What exactly, and who is different?', 'One daily job tapped.', `<div class="dr">${row('What', 'What', '<b class="hd">3.6 to 2.4 kg</b>')}${row('Where', 'Where', '14 pens · Batch 48')}${row('Why', 'Why', 'Bred, back to the low step')}${row('Different', 'Different', '<span class="tags"><span class="tag">A10 · 2.8 kg · thin</span></span>')}${row('Act', 'Act', '<span class="keys"><span class="k main">Changed in all 14</span><span class="k">Not in all</span></span>')}</div>`, 'The one that differs has its own place. It no longer looks like a second reason.', 'words'],
  ['Finish sheet', 'What will be saved?', 'Only when finishing a check saves something.', `<div class="dr">${row('Found', 'Found', '<b class="hd">3 in heat, 1 with signs</b>')}${row('Saved', 'Saved', 'No heat seen for 33 pigs')}${row('Act', 'Act', '<span class="keys"><span class="k main">Finish heat check</span></span>')}</div>`, 'Finishing a room saves nothing about a pig. So: no sheet, only a message with Undo.', 'words'],
];
const FX = [
  ['Pen number', 'top right', 'area 4', 'area 4', '', ''], ['Pig', 'top left', 'area 4', 'on the open pen', '', ''], ['Stage', 'second line', 'area 1', 'area 1', '', ''],
  ['Production task', 'second line, only in its task', 'area 3', 'area 3', 'area 3', 'area 3'], ['Answer keys', '', 'area 3, only in its task', '', '', ''], ['Daily work', 'signs', 'area 2', 'area 2', 'area 2', ''],
  ['Batch, parity', '', 'area 1, small', 'area 1, small', 'area 1, small', 'area 1, small'], ['How far', '', '', '', '', 'area 3'],
];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Parts and areas</title>
<meta name="claude:search" content="A working page for a barn app. It lists every case of a pen card on the room map and shows the drawer with four fixed areas for the pen you tap.">
<style>${fonts}
:root{color-scheme:light;--bg:#f6f7f1;--floor:#e4ebd9;--ink:#20291f;--ink2:#465143;--line:#d5dccb;--green:#276640;--wash:#dcebd6;--amb:#7a4f00;--ambw:#fbeec8;--ambe:#d29a1e;--hot:#b3261e}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Plus Jakarta Sans",system-ui,sans-serif}
main{max-width:1180px;margin:0 auto;padding:28px 20px 80px}h1{font-size:34px;line-height:1.08;margin:0 0 10px;letter-spacing:-.01em;text-wrap:balance}h2{font-size:25px;line-height:1.15;margin:60px 0 8px}h3{font-size:18px;margin:0}p{margin:0 0 12px;max-width:66ch}small{font-size:13px;color:var(--ink2)}
svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}.three h3{font-size:16px}.lbl{grid-column:1/-1;font-weight:700;margin:10px 0 -4px}
.crop{position:relative;overflow:hidden;border-radius:12px;border:1px solid var(--line);aspect-ratio:390/var(--h);container-type:inline-size}.crop i{position:absolute;inset:0;background:url(../shots/case-a.png) no-repeat;background-size:calc(2046/390*100cqw) auto;background-position:calc(var(--x)/390*-100cqw) calc(var(--y)/390*-100cqw)}.crop em{position:absolute;border:3px solid var(--hot);border-radius:8px}
.dr{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}.ar{display:flex;border-top:1px solid var(--line);min-height:52px}.ar:first-child{border-top:0}.an{flex:0 0 30px;background:var(--floor);display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--ink2)}.words .an{flex-basis:74px;font-weight:600}
.ab{flex:1;padding:9px 11px;display:flex;flex-direction:column;justify-content:center;gap:6px;overflow:hidden}.hd{font-size:18px;line-height:1.2}.nil{color:#7f8a78;font-size:13px}.ab>small{margin-top:-4px}
.tags{display:flex;gap:6px;overflow:hidden}.tag{flex:none;border:1px solid var(--line);border-radius:9px;padding:4px 9px;font-size:14px;font-weight:600;white-space:nowrap}.wrap .tags{flex-wrap:wrap}
.pr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px}.pr small{grid-row:2}.pr svg{grid-row:1/3;grid-column:2}.pr.f b{color:#67735f;font-weight:600}.pr.l small{color:var(--amb);font-weight:700}.pr.d b{color:var(--green)}
.keys{display:flex;gap:6px;flex-wrap:wrap}.k{flex:1 1 0;text-align:center;background:#eef1e9;border-radius:10px;padding:10px 6px;font-size:14px;font-weight:700;white-space:nowrap}.k.main{background:var(--green);color:#fff}
.mv{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;text-align:center}.mv b,.mv small{display:block;line-height:1.25}.st{background:#eef1e9;border-radius:9px;display:grid;place-items:center;height:36px}
.fig{display:flex;gap:28px;flex-wrap:wrap;margin:20px 0 4px}.fig div{flex:1 1 240px}.fig b{display:block;font-size:34px;line-height:1.1}
.rules{padding-left:1.2em;margin:12px 0;max-width:70ch}.rules li{margin:7px 0}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px;background:#fff;border:1px solid var(--line)}th,td{text-align:left;padding:8px 10px;border-top:1px solid var(--line);vertical-align:top}th{background:var(--floor);font-size:13px}
.anat{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:26px;align-items:center;background:var(--floor);border-radius:16px;padding:22px;margin:16px 0}.anat dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:15px}.anat dt{font-weight:700}.anat dd{margin:0}
.big .pen{width:306px;height:128px;border-radius:20px;padding:10px 20px;transform:none}.big .pen b{font-size:32px}.big .pen u{font-size:32px}.big .pen span{font-size:26px}.big svg{width:30px;height:30px}.big .pen{border-width:2px}
.pen{display:flex;flex-direction:column;justify-content:center;width:153px;height:64px;border-radius:10px;border:1.5px solid var(--line);background:#fff;padding:4px 9px 4px 10px;text-align:left;font-size:13px;line-height:1.3;color:var(--ink2)}.pen .r{display:flex;align-items:center;gap:4px;color:var(--ink)}.pen .r b{font-size:16px;white-space:nowrap}.pen .r i{display:flex;gap:3px;margin-left:auto;align-items:center}.pen .r em{font-style:normal;font-size:13px;font-weight:700}.pen u{text-decoration:none;font-size:16px;white-space:nowrap}.pen>span:not(.r){white-space:nowrap;font-weight:500}
.pen.g .r u{font-size:13px}.pen.o{background:#dbe4cd;border-color:transparent}.pen.w{border-color:#8b9a7f}.pen.w>span:not(.r){color:var(--ink);font-weight:600}.pen.good,.pen.g.good{background:var(--wash)}.pen.a{background:var(--ambw);border-color:transparent}.pen.a>span:not(.r),.pen.l>span:not(.r){color:var(--amb);font-weight:700}.pen.l{border:2px solid var(--ambe)}.pen.x{border-style:dashed;background:transparent;border-color:#a9b59c}
.work{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;align-items:start;margin-top:14px}.grp{background:var(--floor);border-radius:16px;padding:16px;margin-bottom:14px}.grp p{font-size:14px;margin:2px 0 0}.key{color:var(--ink2);margin-top:10px!important}
.cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(322px,1fr));gap:12px;margin-top:12px}.one .cells{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}.cell{font:inherit;color:inherit;text-align:left;background:none;border:0;padding:4px;border-radius:14px;cursor:pointer}.cell small{display:block;margin:0 0 4px 3px;color:var(--ink)}.pair{display:flex;gap:8px}.cell[aria-pressed=true]{background:#20291f1c;outline:2px solid var(--ink)}.cell:focus-visible{outline:3px solid var(--green)}
.side{position:sticky;top:14px;max-height:calc(100vh - 28px);overflow:auto}.side h3{margin-bottom:2px}.side .dr{margin:6px 0 14px}.nav{display:flex;gap:8px;margin:2px 0 8px}.nav button{font:inherit;font-weight:700;font-size:14px;flex:1;height:44px;border-radius:11px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}
.parts{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:22px;margin-top:16px}.parts h3+p{margin:0;font-weight:600}.parts .dr{margin:8px 0}.parts>div>small{display:block;margin-bottom:2px}.parts p.nt{font-size:14px}
.ask li{margin:12px 0;max-width:68ch}.ask b{display:block}
@media(max-width:900px){.work{grid-template-columns:1fr}.side{position:sticky;top:auto;bottom:0;order:2;background:var(--bg);border-top:1px solid var(--line);padding:10px 0 12px;max-height:56vh;z-index:3}.side .gen{display:none}.side p{display:none}}
@media(max-width:640px){.three{grid-template-columns:1fr}.anat{grid-template-columns:1fr;padding:16px}.big .pen{width:100%}h1{font-size:28px}.cells{grid-template-columns:1fr}}
</style></head><body><main>
<h1>One sow said “2nd mating” in three different places</h1>
<p>You were right. I had one drawer for “everything about the room, the task or the pig”. Every fault I found became one more text, and it went where there was room. No kind of fact had its own place.</p>
<div class="three"><p class="lbl">Today. Sow 1728, 07:10, three views</p>
${crop(16, [[22, 128, 330, 46]])}${crop(422, [[20, 72, 182, 44]])}${crop(828, [[20, 6, 110, 32]])}
<small>General map: a row</small><small>Heat check: a tag</small><small>Breeding: the headline</small>
<p class="lbl">With four fixed areas. The same sow, the same views</p>
<div>${A13([])}</div><div>${A13([])}</div><div>${A13(['Record 2nd mating', 'Not standing'])}</div>
<small>General map</small><small>Heat check: identical, she is not in it</small><small>Breeding: identical, plus the keys</small></div>
<div class="fig"><div><b>15 to 35</b>kinds of text in the one line of a pen on the general map, round 1 to round 5</div><div><b>4 to 53</b>kinds of tags in the drawer of a pig during a task</div></div>
<p><small>Counted over 11 rooms. A part of the growth comes from more test cases in later rounds.</small></p>

<h2>The rules that were missing</h2>
<ol class="rules"><li><b>One area, one kind of fact.</b> An area with nothing to say stays empty. It is not lent to another fact.</li><li><b>Too much goes one tap deeper</b>, never into another area.</li><li><b>The map says where.</b> The drawer never lists places. It has a row only for what has no place on the map.</li><li><b>General map: her stage, always.</b> “Weaned 5 d”, “Bred 1 d”. Task words stand only in that task.</li><li><b>One fact, one form.</b> Same words, same area, in every view.</li><li><b>All daily work is equal.</b> Fix has no ring, no banner, no first place.</li></ol>

<h2>Pen card</h2><p>What is here, and does it need me?</p>
<div class="anat"><div class="big">${pen(CASES.find((c) => c.id === 'D06'), false)}</div><dl><dt>Top left</dt><dd>the pig. On a group pen: the code</dd><dt>Signs</dt><dd>daily work only, up to 3, then +n</dd><dt>Top right</dt><dd>the pen. On a group pen: how many pigs</dd><dt>Second line</dt><dd>her stage. In a task: what that task wants to know</dd><dt>Surface</dt><dd>speaks only in a task: white to do, flat not now, green good, amber needs somebody, amber edge late</dd></dl></div>

<h2>All ${CASES.length} cases</h2><p>Tap a pen. You see its drawer, always with the same four areas. Plain boxes on purpose: this is about what stands where, not about the looks.</p>
<div class="work"><div>${wall}</div><aside class="side" aria-live="polite"><div id="side"></div></aside></div>

<h2>The other drawers</h2><p>Each one has one question. A fact that does not answer it stays out.</p>
<div class="parts">${parts.map(([n, q, w, d, t, cls]) => `<div class="${cls || ''}"><h3>${n}</h3><p>${q}</p><small>${w}</small>${d}<p class="nt">${t}</p></div>`).join('')}</div>

<h2>Compared: where each fact stands</h2>
<div class="scroll"><table><tr><th>Fact</th><th>Pen card</th><th>Pig drawer</th><th>Pen drawer</th><th>Room drawer</th><th>Task drawer</th></tr>${FX.map((r) => `<tr>${r.map((x, i) => i ? `<td>${x || '–'}</td>` : `<th>${x}</th>`).join('')}</tr>`).join('')}</table></div>
<!--ASK-->
</main><script>{
const C=${JSON.stringify(CASES)},side=document.getElementById('side'),cells=[...document.querySelectorAll('.cell')];
const IC=${JSON.stringify({ right: ic('right', 18), up: ic('up', 18), down: ic('down', 18) })};
const row=${row.toString()};
const prod=(what,when,tone,go)=>what?'<span class="pr '+tone+'"><b>'+what+'</b><small>'+when+'</small>'+(go?IC.right:'')+'</span>':'';
const dr=(c,on)=>{const keys=on&&c.keys?c.keys.split(', '):[],tags=c.daily?c.daily.split(', '):[],grp=c.shape==='g',done=c.tone==='d';
const go=!on&&(c.tone==='n'||c.tone==='l');
return '<div class="dr">'+row(1,'Stage','<b class="hd">'+c.stage+'</b><small>'+(c.shape==='x'?'':grp?'Batch 48':'Batch 48 · Parity 1')+'</small>')+row(2,'Daily work',tags.length?'<span class="tags">'+tags.map(t=>'<span class="tag">'+t+'</span>').join('')+'</span>':'')+row(3,'Production',prod(c.what,c.when,c.tone,go)+(keys.length?'<span class="keys">'+keys.map((k,i)=>'<span class="k'+(i||done?'':' main')+'">'+k+'</span>').join('')+'</span>':''))+row(4,'Move','<span class="mv"><span class="st">'+IC.down+'</span><span><b>'+(c.left||c.right)+'</b><small>'+(c.left?(c.right==='none'?'No pen yet':c.right):'')+'</small></span><span class="st">'+IC.up+'</span></span>')+'</div>'};
let at=0;const show=(i,jump)=>{at=(i+C.length)%C.length;const c=C[at],same=!c.keys;cells.forEach((b,j)=>b.setAttribute('aria-pressed',j===at));
side.innerHTML='<h3>'+c.case+'</h3><small>'+c.group+' · '+(at+1)+' of '+C.length+'</small><div class="nav"><button data-n="-1">Previous</button><button data-n="1">Next</button></div>'+(same?'<small>In every view</small>'+dr(c,false):'<div class="gen"><small>General map</small>'+dr(c,false)+'</div><small>'+(c.group==='Daily work'?'Work switched on':'Its task is on')+'</small>'+dr(c,true));if(jump)cells[at].scrollIntoView({block:'nearest'})};
cells.forEach((b,i)=>b.onclick=()=>show(i));side.onclick=e=>{const b=e.target.closest('[data-n]');if(b)show(at+ +b.dataset.n,true)};
window.__show=show;show(C.findIndex(c=>c.id==='B04'));
}</script></body></html>`;
const ask = fs.existsSync(path.join(D, 'ask.html')) ? rd('ask.html') : '';
fs.writeFileSync(path.join(D, 'index.html'), html.replace('<!--ASK-->', ask).replace(/class="pen (\w) g"/g, 'class="pen $1 good"')); console.log(CASES.length, 'cases,', Math.round(fs.statSync(path.join(D, 'index.html')).size / 1024), 'KB');
