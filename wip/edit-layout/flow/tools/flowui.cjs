// puts flow.ui.js after the class Component in ActLayout3JS (idempotent)
const fs=require('fs'),path=require('path');const dir=process.argv[2];
const pf=path.join(dir,'ActLayout3JS.dc.html');let s=fs.readFileSync(pf,'utf8');
const ui=['flow.ui.js','flow.deco.js','flow.ed.js','flow.net.js','flow.names.js','flow.guide.js','flow.paths.js','flow.drag3d.js'].filter((f)=>fs.existsSync(path.join(dir,f))).map((f)=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
const B='// FLOW-UI-BEGIN\n',E='\n// FLOW-UI-END\n';
const a=s.indexOf(B);
if(a>=0){const b=s.indexOf(E,a);s=s.slice(0,a)+B+ui+s.slice(b);}
else{const i=s.lastIndexOf('\n</script>');s=s.slice(0,i)+'\n'+B+ui+E+s.slice(i);}
fs.writeFileSync(pf,s);console.log('flow ui in');
