const {chromium}=require('./tools/playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const routes=[
 "s1","s2","g1","g3","sk","f1","gb","n1","q1",
 "s1 stall:B02","s1 stall:A01","s1 stall:A06","s1 stall:B09","s1 enter:heat stall:B09",
 "s1 enter:heat stall:A05","s1 enter:heat stall:A06","s1 enter:heat stall:B09 heat:signs",
 "s1 enter:breed stall:A01","s1 enter:breed stall:B02","s1 kind:note stall:B02",
 "s1 kind:fault stall:B09","s1 kind:watch stall:B02","s1 stall:B02 side:n1",
 "s1 stall:A15 next","s1 stall:B02 record","s1 stall:A01 profile",
 "s2 kind:dose stall:A07","s2 enter:preg stall:B06","s2 enter:preg stall:B12",
 "s2 enter:preg stall:B06 preg:no","s2 enter:preg stall:B06 preg:recheck",
 "s2 enter:preg stall:B06 preg:yes","sk kind:dose","sk kind:dose stall:C01","sk kind:dose stall:C01 stall:C01#4928",
 "sk kind:watch stall:C01","g1 kind:note","g1 kind:watch","g1 kind:feed","g1 kind:feed why:b41",
 "g1 kind:feed stall:C05","g1 kind:feed stall:C01","g1 kind:feed stall:C09","g1 kind:asks",
 "g1 kind:asks req","g1 enter:ret","g1 enter:ret stall:A12","g1 enter:ret stall:A12 ret:returned",
 "g1 enter:ret stall:A12 side:w1","g1 enter:ret stall:A12 layers kind:watch",
 "q1 stall:A01","q1 enter:heat stall:A01","q1 enter:heat stall:A01 stall:A01#1832",
 "q1 enter:heat stall:A01 stall:A01#7589","g3 stall:A01","g3 enter:ret stall:A01",
 "g3 enter:ret stall:A01 stall:A01#3807","f1 enter:proc stall:B03","f1 enter:far stall:A02",
 "n1 enter:vac stall:A02","s1 kind:asks","s1 stall:A06 lookup"
];
(async()=>{
 const b=await chromium.launch();let problems=0;
 try {
  for(const [width,height] of [[320,640],[360,740],[390,844],[412,915]]){
   const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'});
   await p.goto(pathToFileURL(resolve(__dirname,'out/astra/see.html')).href);
   if(process.argv[2] && width!==Number(process.argv[2])){await p.close();continue}
   const issues=await p.evaluate(async routes=>{
    await document.fonts.ready;
    const fail=[];
    for(const route of routes){
      const [id,...acts]=route.split(' ');show(id);
      const h=document.querySelector('.rm-host');
      const issue=m=>fail.push([route,m]);
      acts.forEach(a=>h.__do(...a.split(':')));
      const q=s=>h.querySelector(s), box=e=>e.getBoundingClientRect();
      const root=box(h), panel=box(q('.rm-pn'));
      const all=s=>[...h.querySelectorAll(s)].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility==='visible');
      const top=box(q('.rm-hd')).bottom, tools=q('.rm-tools'), bottom=tools?box(tools).top:panel.top;
      if(root.bottom>innerHeight+1||root.right>innerWidth+1)issue('page exceeds viewport');
      if(!h.__st.sheet&&bottom-top<86)issue('no space to see pen');
      const words=el=>el.innerText.trim().slice(0,48).replaceAll('\n',' ');
      for(const el of all('.rm-pn .rm-stp button,.rm-pn .rm-ks button,.rm-sh .rm-ks button,.rm-rail button,.rm-tools button,.rm-hd button,.rm-kd,.animal-cell,.rm-place,.rm-strip button,.daily-tag')){
       const r=box(el);
       if(r.width<43.9||r.height<43.9)issue('small '+el.dataset.act+' '+words(el)+' '+r.width+'x'+r.height);
       if(el.scrollWidth>el.clientWidth+2 || el.scrollHeight>el.clientHeight+2)issue('overflow '+el.dataset.act+' '+words(el));
       if(el.closest('.rm-pn')&&!el.closest('.rm-strip,.tag-track,.rm-bd')&&!h.__st.sheet){
         if(r.right>root.right+1||r.left<root.left-1||r.bottom>root.bottom+1)issue('clipped '+words(el));
         if(el.matches('.rm-key,.rm-b,[data-act=pdays]')&&!el.disabled&& !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issue('blocked '+el.dataset.act+' by '+document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.className);
       }
      }
      for(const el of all('.rm-pn h2,.rm-pn .rm-tt2,.rm-st-ln>span,.rm-st-id,.rm-hd h1,.rm-sh .side-caption, .rm-pn .job-body, .rm-pn .pig-content')){
        if(el.scrollWidth>el.clientWidth+2 && el.clientWidth>0)issue('wide '+(el.scrollWidth-el.clientWidth)+' '+el.className+' '+words(el));
      }
      for(const el of all('.rm-hd button, .rm-mini')){
       const r=box(el);
       if(r.right>root.right+1)issue('offscreen header');
       if(!el.matches('.rm-mini')&&q('.rm-mini')&&box(q('.rm-mini')).width>0&&getComputedStyle(q('.rm-mini')).visibility==='visible'&&r.right>box(q('.rm-mini')).left)issue('header overlap');
      }
    }
    return fail;
   },routes);
   const summary=new Set(issues.map(([r,m])=>r+' '+m));
   console.log(width,routes.length,'states',summary.size,'findings',Array.from(summary).slice(0,24));
   problems+=summary.size;
   await p.close();
  }
 }finally{await b.close()}
 if(problems)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
