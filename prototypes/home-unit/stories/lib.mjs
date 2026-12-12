import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1');
const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
export const here = path.dirname(new URL(import.meta.url).pathname).replace(/^\//,'');
export async function open(file, story){
  const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:600,height:1000}});
  const errs=[]; pg.on('pageerror',e=>errs.push('pageerror: '+e.message)); pg.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()); });
  await pg.goto(pathToFileURL(path.join(here,file)).href); await pg.waitForTimeout(1500);
  const S={b,pg,errs,story,n:0,log:[]};
  return S;
}
export const LIST = () => { const live=(e)=>{{const ub=(document.querySelector('.u')||document.body).getBoundingClientRect(); const rr=e.getBoundingClientRect(); if(rr.top>=ub.bottom-1||rr.bottom<=ub.top||rr.left>=ub.right-1) return false;} for(let p=e;p&&p.nodeType===1;p=p.parentElement){if(p.classList&&p.classList.contains('away'))return false;if(getComputedStyle(p).opacity==='0')return false;}return true;}; const out=[]; document.querySelectorAll('[data-act]').forEach(e=>{ const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); if(r.width<1||r.height<1||cs.visibility==='hidden'||cs.display==='none'||!live(e)) return; const ph=document.querySelector('.u')||document; out.push({act:e.dataset.act,a:e.dataset.a||null,cls:(e.className&&e.className.baseVal===undefined?e.className:'').toString().slice(0,40),txt:(e.innerText||'').replace(/\s+/g,' ').slice(0,40),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),fs:cs.fontSize}); }); return out; };
export const CHECK = () => {
  const live=(e)=>{{const ub=(document.querySelector('.u')||document.body).getBoundingClientRect(); const rr=e.getBoundingClientRect(); if(rr.top>=ub.bottom-1||rr.bottom<=ub.top||rr.left>=ub.right-1) return false;} for(let p=e;p&&p.nodeType===1;p=p.parentElement){if(p.classList&&p.classList.contains('away'))return false;if(getComputedStyle(p).opacity==='0')return false;}return true;};
  const res={arrows:null,small:[],tiny:[],bad:[],clip:[],done:[],text:''};
  const ar=[...document.querySelectorAll('.u-steps.low .u-arrow')].filter(live).map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};});
  res.arrows=ar;
  const low=[...document.querySelectorAll('.u-steps.low')].filter(live)[0];
  if(low){ const dr=low.closest('.u-hover')||low.parentElement; const lr=low.getBoundingClientRect(); res.lowBottom=lr.bottom; res.drBottom=dr.getBoundingClientRect().bottom; 
    // anything after low or below it
    let last=null; dr.querySelectorAll('*').forEach(e=>{ if(low.contains(e)||e===low) return; const r=e.getBoundingClientRect(); if(r.height>0&&r.bottom>lr.bottom+0.5&&getComputedStyle(e).position!=='absolute') res.clip.push('below-arrows:'+e.className+':'+Math.round(r.bottom-lr.bottom)); }); }
  document.querySelectorAll('[data-act]').forEach(e=>{ const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); if(r.width<1||r.height<1||cs.visibility==='hidden'||cs.display==='none'||!live(e)) return;
    if(Math.min(r.width,r.height)<44) res.small.push(`${e.dataset.act}/${e.dataset.a||''} "${(e.innerText||'').trim().slice(0,20)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    if(parseFloat(cs.fontSize)<13 && (e.innerText||'').trim()) res.tiny.push(`TAPPABLE ${cs.fontSize} "${(e.innerText||'').trim().slice(0,20)}"`); });
  const root=document.querySelector('.u')||document.body;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const seen=new Set();
  while(n=w.nextNode()){ const t=n.textContent.trim(); if(!t) continue; const p=n.parentElement; const cs=getComputedStyle(p); const r=p.getBoundingClientRect(); if(r.width<1||r.height<1||cs.visibility==='hidden'||!live(p)) continue; const fs=parseFloat(cs.fontSize); if(fs<11&&!seen.has(t+fs)){seen.add(t+fs);res.tiny.push(`${fs}px "${t.slice(0,25)}"`);} }
  document.querySelectorAll('.u-hover, .u-hover *, .hf-sheet, .hf-sheet *').forEach(e=>{ if(!live(e)) return; if(e.scrollHeight>e.clientHeight+1&&e.clientHeight>0){ const o=getComputedStyle(e).overflowY; res.clip.push(`${e.className.toString().slice(0,30)} sh${e.scrollHeight}>ch${e.clientHeight} ov:${o}`);} if(e.scrollWidth>e.clientWidth+1&&e.clientWidth>0){res.clip.push(`${e.className.toString().slice(0,30)} sw${e.scrollWidth}>cw${e.clientWidth}`);} });
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let tn,parts=[]; while(tn=tw.nextNode()){const t=tn.textContent.trim(); if(t&&live(tn.parentElement)&&tn.parentElement.getBoundingClientRect().height>0) parts.push(t);} const txt=parts.join(' '); res.text=txt.slice(-330);
  if(/undefined|NaN|\[object/.test(txt)) res.bad.push('BADTEXT');
  document.querySelectorAll('.u-hover button, .hf-sheet button, .jh button, [data-act]').forEach(e=>{ if(!live(e)) return; if(/^\s*done\s*$/i.test(e.innerText)) res.done.push(e.innerText); });
  return res; };
export async function snap(S,label){ S.n++; const nn=String(S.n).padStart(2,'0'); const f=`${S.story}-${nn}.png`; const el=await S.pg.$('.u'); await (el||S.pg).screenshot({path:path.join(here,f)});
  const c=await S.pg.evaluate(CHECK); const l=await S.pg.evaluate(LIST);
  console.log(`\n#${nn} ${label} -> ${f}`); console.log(' text:',c.text); const a=c.arrows; console.log(' arrows:',JSON.stringify(a.map(r=>[r.x,r.y,r.w,r.h].map(v=>Math.round(v*10)/10))),'lowBottom',c.lowBottom,'drBottom',c.drBottom);
  if(c.small.length) console.log(' SMALL:',c.small.join(' | ')); if(c.tiny.length) console.log(' TINY:',c.tiny.join(' | ')); if(c.clip.length) console.log(' CLIP:',c.clip.join(' | ')); if(c.bad.length) console.log(' BAD:',c.bad.join(',')); if(c.done.length) console.log(' DONE-LABEL:',c.done);
  S.last=l; return {c,l}; }
export async function tap(S,sel,label){ const el=await S.pg.$(sel); if(!el){console.log(' !! NOT FOUND',sel); return false;} await el.scrollIntoViewIfNeeded().catch(()=>{}); await el.click({timeout:3000}).catch(e=>console.log(' !! click fail',sel,e.message.slice(0,80))); await S.pg.waitForTimeout(700); return true; }
export function show(S){ console.log(S.last.map(e=>`${e.act}/${e.a||''}[${e.txt}] ${e.x},${e.y} ${e.w}x${e.h} ${e.fs}`).join('\n')); }
export async function end(S){ console.log('ERRORS:',S.errs.length?S.errs.join('\n'):'none'); await S.b.close(); }
export async function tapL(S,sel,label){ const ok=await S.pg.evaluate((sel)=>{const live=(e)=>{for(let p=e;p&&p.nodeType===1;p=p.parentElement){if(p.classList.contains('away'))return false;if(getComputedStyle(p).opacity==='0')return false;}const ub=document.querySelector('.u').getBoundingClientRect();const r=e.getBoundingClientRect();return r.top<ub.bottom-1;};const b=[...document.querySelectorAll(sel)].filter(live)[0]; if(!b) return false; const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};},sel); if(!ok){console.log(' !! NOT FOUND (live)',sel);return false;} await S.pg.mouse.click(ok.x,ok.y); await S.pg.waitForTimeout(700); return true; }
