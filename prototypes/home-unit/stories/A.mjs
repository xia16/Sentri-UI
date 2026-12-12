import {open,snap,show,end,tap,tapL} from './lib.mjs';
const S=await open('pR.html','A');
const q=(s)=>S.pg.evaluate((s)=>{const live=(e)=>{for(let p=e;p&&p.nodeType===1;p=p.parentElement){if(p.classList.contains('away'))return false;if(getComputedStyle(p).opacity==='0')return false;}return true;};return [...document.querySelectorAll(s)].filter(live).length;},s);
await snap(S,'list');
await tap(S,'[data-act=pick][data-a=walk]'); await snap(S,'tap Room walk box -> walk card on map');
const u=await S.pg.$('.u'); const bb=await u.boundingBox();
await S.pg.mouse.click(bb.x+205,bb.y+215); await S.pg.waitForTimeout(900); await snap(S,'tap lane C on map -> zoom in');
await tap(S,'[data-act=stall][data-pen=C10]'); await snap(S,'tap pen C10 (Backfat badge)');
await tapL(S,'[data-act=wdo][data-a=bf]'); await snap(S,'tap the Backfat row (into its form, a placeholder)'); show(S);
await tapL(S,'.u-steps.low [data-act=prev]'); await snap(S,'back one stop (C08)');
await tapL(S,'.u-steps.low [data-act=prev]'); await snap(S,'back one more (C05: Backfat and Feed change)'); show(S);
await tapL(S,'[data-act=wdo][data-a=feedc]'); await snap(S,'tick Feed change');
await tapL(S,'[data-act=wdo][data-a=feedc]'); await snap(S,'untick Feed change');
await tapL(S,'[data-act=wdo][data-a=feedc]'); await snap(S,'tick Feed change again');
for(let i=0;i<7;i++){ const dis=await S.pg.evaluate(()=>{const live=(e)=>{for(let p=e;p&&p.nodeType===1;p=p.parentElement){if(p.classList.contains('away'))return false;}return true;};const b=[...document.querySelectorAll('.u-steps.low [data-act=next]')].filter(live)[0]; return b?b.disabled:'none';});
  if(dis===true||dis==='none'){console.log('NEXT DISABLED/none at i',i,dis);break;}
  await S.pg.evaluate(()=>{const live=(e)=>{for(let p=e;p&&p.nodeType===1;p=p.parentElement){if(p.classList.contains('away'))return false;}return true;};[...document.querySelectorAll('.u-steps.low [data-act=next]')].filter(live)[0].click();}); await S.pg.waitForTimeout(800); await snap(S,'next #'+(i+1)); }

await tap(S,'[data-act=dismiss]'); await snap(S,'tap X (dismiss) -> back to walk card'); show(S);
await tapL(S,'[data-act=jmore]'); await snap(S,'tap the strip: the primer opens again'); show(S);
await tapL(S,'.pr-thing[data-a=bf]'); await snap(S,'tap Backfat in the primer (how it is done)'); show(S);
await tapL(S,'[data-act=subback]'); await snap(S,'close how: the primer is back');
await tapL(S,'.jh-x[data-act=less]'); await snap(S,'close the primer'); show(S);
await tap(S,'[data-act=finish]'); await snap(S,'tap Finish'); show(S);
await S.pg.waitForTimeout(2500); await snap(S,'list after toast gone'); await tap(S,'[data-act=pick][data-a=walk]'); await snap(S,'tap Room walk box again after Finish'); show(S);
await end(S);
