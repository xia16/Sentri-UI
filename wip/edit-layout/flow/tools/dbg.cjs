const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require(process.env.PW);
const root=process.env.ROOT;const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(b);});});
srv.listen(0,async()=>{const br=await chromium.launch({args:['--use-angle=d3d11','--enable-gpu']});const p=await br.newPage({viewport:{width:1360,height:830}});
p.on('console',m=>console.log('[c]',m.text().slice(0,300)));p.on('pageerror',e=>console.log('[pe]',e.message));
await p.goto(`http://localhost:${srv.address().port}/${process.argv[2]}.dc.html`);await p.waitForTimeout(2500);
const out=await p.evaluate(process.argv[3]);console.log(JSON.stringify(out));await br.close();srv.close();});
