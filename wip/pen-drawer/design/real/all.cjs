// The one set: every state of info/states.cjs with its drawing, taken from the five files of the designers. HEAD['Breeding'].waitStart = { m, h } without the gray around it.
const { TASKS } = require('../info/states.cjs'), P = require('../parts.cjs'), X = require('./kit.cjs').X;
const FILE = { Heat: 'heat', Return: 'heat', Breeding: 'breeding', Pregnancy: 'carry', 'Farrowing, before the first piglet': 'carry', 'Farrowing, running': 'birth', 'Sow check': 'birth', 'Piglet processing': 'litter', Weaning: 'litter' };
// the end of a task is the first state of the next one: the same drawing
const SAME = { 'Breeding/done': 'Return/before', 'Return/over': 'Pregnancy/before', 'Return/returned': 'Breeding/first', 'Farrowing, running/finished': 'Sow check/before', 'Piglet processing/done': 'Weaning/before', 'Weaning/done': 'Heat/before' };
const HEAD = {}, MISSING = [], bare = (c) => { const i = c.m.indexOf('<section'), j = c.m.lastIndexOf('</section>') + 10; return { m: c.m.slice(i, j), h: c.h - 40 }; };
for (const t of TASKS) { const k = t.task + (t.part ? ', ' + t.part : ''), rows = require(`./${FILE[k]}.cjs`); HEAD[k] = {};
  for (const s of t.states) { const to = SAME[k + '/' + s.id]; if (to) { const [a, b] = to.split('/'), q = require(`./${FILE[a]}.cjs`).find((r) => r.n === b && r.v.startsWith(a)); HEAD[k][s.id] = bare(q); continue; }
    const c = rows.find((r) => r.n === s.id && r.v.startsWith(t.task)); if (c) HEAD[k][s.id] = bare(c); else MISSING.push(k + ' / ' + s.id); } }
const rows = TASKS.flatMap((t) => { const k = t.task + (t.part ? ', ' + t.part : ''); return t.states.filter((s) => HEAD[k][s.id]).map((s) => { const h = HEAD[k][s.id]; return { v: k, n: s.id, w: 410, h: h.h + 40, m: `<div style="width:410px;height:${h.h + 40}px;box-sizing:border-box;padding:20px;background:${X.ground}">${h.m}</div>` }; }); });
module.exports = rows; module.exports.HEAD = HEAD; module.exports.MISSING = MISSING; module.exports.SAME = SAME;
if (require.main === module) console.log(rows.length + ' drawn', MISSING.length ? 'missing: ' + MISSING.join(', ') : 'none missing');
