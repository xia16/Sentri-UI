const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require(process.env.PW);
const root=process.env.ROOT;const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(b);});});
srv.listen(0,async()=>{const br=await chromium.launch({args:['--use-angle=d3d11','--enable-gpu']});const p=await br.newPage({viewport:{width:1360,height:830}});
p.on('console',m=>console.log('[c]',m.text().slice(0,300)));p.on('pageerror',e=>console.log('[pe]',e.message));
await p.goto(`http://localhost:${srv.address().port}/W_lay_empty.dc.html`);await p.waitForTimeout(2500);
await p.evaluate(()=>{const c=window.__flow;const o=c.flowClick.bind(c);c.flowClick=function(e,d,h,g){const rm=c.flRm();console.log('flowClick',JSON.stringify(h&&{room:h.roomId,wall:h.wall,pen:!!h.pen}),JSON.stringify(g),rm&&c.inside(c.fp(rm.r),g&&g.x,g&&g.z));return o(e,d,h,g);};const g=c.goUp.bind(c);c.goUp=function(h){console.log('goUp',h,JSON.stringify(c.FL.sel));return g(h);};});
await p.mouse.click(740,640);await p.waitForTimeout(1200);console.log(JSON.stringify(await p.evaluate(()=>window.__flow.ui().view)));await br.close();srv.close();});
