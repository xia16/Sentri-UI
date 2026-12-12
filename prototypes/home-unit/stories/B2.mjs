import {open,snap,show,end,tap,tapL} from './lib.mjs';
const S=await open('pR.html','B2');
await tapL(S,'[data-act=pick][data-a=heat]'); await snap(S,'heat check card');
await tapL(S,'[data-act=jmore]'); await snap(S,'overview'); show(S);
await tapL(S,'[data-act=subopen][data-a=end]'); await snap(S,'End heat check page'); show(S);
await tapL(S,'[data-act=endtask]'); await snap(S,'confirm End heat check'); show(S);
await S.pg.waitForTimeout(2500); await snap(S,'later');
await end(S);
