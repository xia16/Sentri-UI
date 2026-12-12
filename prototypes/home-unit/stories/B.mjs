import {open,snap,show,end,tap,tapL} from './lib.mjs';
const S=await open('pR.html','B');
await snap(S,'list');
await tap(S,'[data-act=pick][data-a=heat]'); await snap(S,'tap Heat check - Morning -> heat card on map');
await S.pg.mouse.click(240,260); await S.pg.waitForTimeout(900); await snap(S,'tap map block B03 -> aisle zoom');
await tap(S,'[data-act=open][data-pen=B03]'); await snap(S,'tap pen B03 -> pen with first sow 0866 drawer');
await tap(S,'[data-act=answer][data-a=heat]'); await snap(S,'answer In heat on 0866');
show(S);
await tapL(S,'.u-steps.low [data-act=next]'); await snap(S,'next (arrow) -> next sow');
await tapL(S,'[data-act=answer][data-a=signs]'); await snap(S,'answer Signs on this sow'); 
await tapL(S,'.u-steps.low [data-act=next]'); await snap(S,'next again');
await tapL(S,'.u-steps.low [data-act=prev]'); await snap(S,'prev');
await tapL(S,'.u-steps.low [data-act=prev]'); await snap(S,'prev again');
await tapL(S,'[data-act=dismiss]'); await snap(S,'X: back to heat check card'); show(S);
await tapL(S,'[data-act=jmore]'); await snap(S,'open overview (strip jmore)'); show(S);
await tapL(S,'.jh-q'); await snap(S,'tap ? in the overview head (how it is done)'); show(S);
await tapL(S,'[data-act=subback]'); await snap(S,'close how: the overview is back');

for (const [k,l] of [['end','End heat check']]) {
  await tapL(S,`[data-act=subopen][data-a="${k}"]`); await snap(S,'overview row: '+l); show(S);
  await tapL(S,'[data-act=subback]'); await snap(S,'Back from '+l);
}
await tapL(S,'.jh-x[data-act=less]'); await snap(S,'close overview (chevron)'); show(S);
await tapL(S,'[data-act=finish]'); await snap(S,'tap Finish'); show(S);
await S.pg.waitForTimeout(2500); await snap(S,'after Finish, toast gone');
await end(S);
