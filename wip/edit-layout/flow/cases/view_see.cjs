// view_see.cjs: what a person reads in Farm view, for the walks of round 38: the place in the bar, the card, the line above the chat, the pen with the outline
//   const { V, see, chip } = require('../view_see.cjs')(U);   (DBG=1)
module.exports = (U) => {
  const V = require('../tools/viewhands.cjs')(U);
  const chip = () => U.page.evaluate(() => { const f = (d) => (d.body ? d.body.innerText : '').match(/Looking at\s*([^\n]*)/), out = [f(document)]; document.querySelectorAll('iframe').forEach((i) => { try { out.push(f(i.contentDocument)); } catch (e) { /* another place */ } }); const m = out.find(Boolean); return m ? m[1].trim() : ''; });
  const see = async () => ({ bar: (await V.bar()).split(' /// ')[0], foot: (await V.bar()).split(' /// ').slice(1).join(' | '), card: await V.txt(), chip: await chip(), pick: await U.peek(() => (window.__l3.ui().psel || []).join(',')), batch: await U.peek(() => { const b = window.__l3.ui().bv; return b ? b.id + '/' + (b.task || '') : ''; }), view: await V.view() });
  const say = (n, s) => U.say(n + ' | ' + s.bar.slice(0, 40) + ' | card: ' + s.card.slice(0, 60) + ' | chat: ' + s.chip + ' | picked: ' + s.pick + ' | batch: ' + s.batch + ' | ' + s.view);
  return { V: V, see: async (n) => { const s = await see(); if (n) say(n, s); return s; }, chip: chip };
};
