// puts flow.ui.js after the class Component in ActLayout3JS (idempotent)
// Lines that hold only a comment, remarks in the form /* (...) */ and the indentation stay behind in the source files: the canvas does not show a file over 2 MiB (it stays blank, with no
// message), and on 25 Dec 2026 the page was 14 KB over it. build.sh checks the size.
// (safe line by line because the flow files have no template literals; it stops when one comes in)
const strip=(t,f)=>{const o=t.replace(/^[ \t]*\/\/.*(\r?\n|$)/gm,'').replace(/ ?\/\* \([^*]*\) \*\/ ?/g,' ').replace(/^[ \t]+/gm,'');if(/\\\r?\n/.test(o))throw new Error(f+' has a string over two lines: its indentation would be lost');if(o.includes('`'))throw new Error(f+' has a template literal: a line in it could look like a comment');return o;};
const fs=require('fs'),path=require('path');const dir=process.argv[2];
const pf=path.join(dir,'ActLayout3JS.dc.html');let s=fs.readFileSync(pf,'utf8');
const ui='// Pasted in by tools/flowui.cjs from flow.*.js: edit those files, a change in here is lost with the next build\n'+['flow.ui.js','flow.deco.js','flow.ed.js','flow.net.js','flow.names.js','flow.guide.js','flow.shape.js','flow.twins.js','flow.devs.js','flow.focus.js','flow.keys.js','flow.seat.js','flow.edge.js','flow.wheel.js','flow.yard.js','flow.paths.js','flow.drag3d.js'].filter((f)=>fs.existsSync(path.join(dir,f))).map((f)=>strip(fs.readFileSync(path.join(dir,f),'utf8'),f)).join('\n');
const B='// FLOW-UI-BEGIN\n',E='\n// FLOW-UI-END\n';
const a=s.indexOf(B);
if(a>=0){const b=s.indexOf(E,a);s=s.slice(0,a)+B+ui+s.slice(b);}
else{const i=s.lastIndexOf('\n</script>');s=s.slice(0,i)+'\n'+B+ui+E+s.slice(i);}
fs.writeFileSync(pf,s);console.log('flow ui in');
