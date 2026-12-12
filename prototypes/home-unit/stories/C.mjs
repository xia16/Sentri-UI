import {open,snap,show,end,tap,tapL} from './lib.mjs';
const S=await open('pR2.html','C');
await snap(S,'list (Gestation 2)');
await tapL(S,'[data-act=pick][data-a=walk]'); await snap(S,'tap Room walk box');
await S.pg.mouse.click(70,270); await S.pg.waitForTimeout(900); await snap(S,'tap map near A03 -> aisle zoom');
await tapL(S,'[data-act=open][data-pen=A03]'); await snap(S,'tap pen A03'); show(S);
await tapL(S,'[data-act=wdo]'); await snap(S,'tick the pen feed change'); show(S);
for (const w of ['next','next','prev','prev','next']) { await tapL(S,`.u-steps.low [data-act=${w}]`); await snap(S,w); }
await tapL(S,'[data-act=dismiss]'); await snap(S,'X back to walk card'); show(S);
await tapL(S,'[data-act=jmore]'); await snap(S,'the primer again, as far as it is now'); show(S);
await tapL(S,'.jh-x[data-act=less]'); await snap(S,'close the primer');
await end(S);
