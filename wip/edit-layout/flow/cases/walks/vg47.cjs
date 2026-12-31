// faults 47 and 57: an action for picked pigs says what it did; Select counts the pens that have pigs, and offers nothing for no pigs. Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg47', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), said = () => U.peek(() => { const t = window.__l3.ui().toast, m = /[^\n]*preview: nothing is sent[^\n]*/.exec(document.body.innerText); return t && m ? m[0].trim() : ''; }), acts = () => U.peek(() => [...document.querySelectorAll('[data-a^="act:"]')].length);
  await U.farm(); await V.room('g1'); await U.press('Select', 1200);
  for (const c of ['A3', 'A4', 'A5']) await V.pen(c, 700);
  await U.press('Move', 400); await U.shot('moved'); const m = await said(); U.ok(m === 'Move for 3 sows (preview: nothing is sent)', 'the message says it: ' + m); U.ok(!(await U.peek(() => window.__l3.ovS().selecting)), 'Select is over');
  await U.wait(1500); U.ok((await said()) !== '', 'and it stays long enough to be read');
  await U.press('Select', 1200); await U.tag('E', 'lane', 900); let b = await V.bar(); await U.shot('boars'); U.ok(/4 boars from 4 pens/.test(b), 'boars and their pens: ' + b);
  await U.press('Cancel', 900); await V.room('fr4'); await U.press('Select', 1200); await U.tag('B', 'lane', 900); b = await V.bar(); await U.shot('empty'); U.ok(/26 empty pens No pigs to act on/.test(b) && (await acts()) === 0, 'an empty lane: nothing to do for 0 pigs: ' + b);
  await U.press('Treatment', 500); U.ok((await V.bar()).includes('No pigs to act on') && !(await said()), 'the grey action does nothing');
  await U.tag('A', 'lane', 900); b = await V.bar(); U.ok(/26 sows from 26 pens/.test(b) && (await acts()) > 0, 'with a lane of sows as well: ' + b);
});
