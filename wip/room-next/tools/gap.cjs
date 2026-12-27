// node tools/gap.cjs : after a real tap on a task or a kind, how much bare ground lies between the door and the tools, and how far the pens moved
const { chromium } = require('../../room-flow/tools/playwright'), { resolve } = require('path'), { pathToFileURL } = require('url');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 1000 } }); await p.goto(pathToFileURL(resolve('out/dev.html')).href);
  const o = await p.evaluate(async () => {
    const out = [], wait = () => new Promise((r) => setTimeout(r, 60)), m = () => { const d = [...document.querySelectorAll('.map .door')].map((x) => x.getBoundingClientRect().bottom), t = document.querySelector('.tools').getBoundingClientRect().top, l = document.querySelector('.map .pl').getBoundingClientRect().top; return { gap: Math.round(t - Math.max(...d)), top: Math.round(l) }; };
    for (const r of Object.keys(M.rooms)) { __go(r); await wait(); const a = m(), ts = tasks(M.rooms[r]).filter((t) => t.left).map((t) => t.id), ks = kindsIn(M.rooms[r]).map((x) => x.k);
      for (const t of ts) { __go(r); await wait(); run('task', t); await wait(); const c = m(); out.push(`${r} task ${t}: bare ${a.gap} > ${c.gap}, pens moved ${c.top - a.top}`); }
      for (const t of ks) { __go(r); await wait(); run('kind', t); await wait(); const c = m(); out.push(`${r} kind ${t}: bare ${a.gap} > ${c.gap}, pens moved ${c.top - a.top}`); } }
    return out; });
  console.log(o.join('\n')); await b.close();
})();
