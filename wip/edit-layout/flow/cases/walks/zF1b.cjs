// round 42, F1, the other fields of the pen editor: the name of a new pen type and the numbers: an input method, Esc, Tab, nothing, a lot, marks of HTML
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF1b', async (U) => {
  const c = await U.page.context().newCDPSession(U.page), Q = (k) => '[data-fl-in="' + k + '"]', val = (k) => P.val(U, k);
  const ime = async (steps, word) => { for (const s of steps) { await c.send('Input.imeSetComposition', { text: s, selectionStart: s.length, selectionEnd: s.length }); await U.wait(200); } await c.send('Input.insertText', { text: word }); await U.wait(600); };
  const st = () => U.peek(() => { const e = window.__flow.FL.ed; return e ? { w: e.w, l: e.l, per: e.per, steps: e.hist.length, msg: e.msg, err: e.err, name: e.nameTxt } : null; });
  await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'grow');
  // Name: Esc drops what was typed, the pen stays open
  await U.tap(Q('edname'), 300); await U.type('Abc', 300); await U.key('Escape', 700); let s = await st(); U.ok(!!s && (await val('edname')) === '' && !s.name, 'Name, Esc: nothing stays of what was typed: ' + (await val('edname')) + ' / ' + (s && s.name));
  await U.tap(Q('edname'), 300); await U.type('One', 300); await U.key('Tab', 400); U.ok((await val('edname')) === 'One', 'Name, Tab takes it: ' + (await val('edname')));
  await U.tap(Q('edname'), 300); await U.key('ControlOrMeta+a', 80); await U.type('Two', 300); await U.key('Escape', 700); U.ok((await val('edname')) === 'One' && (await st()).name === 'One', 'Name, Esc: the name before it is back: ' + (await val('edname')) + ' / ' + (await st()).name);
  // the pigs and the sizes, typed with an input method, nothing, letters, far too much
  const per = (await st()).per, h0 = (await st()).steps; const pk = await U.peek(() => { const e = [...document.querySelectorAll('[data-edcard] input')].map((q) => q.getAttribute('data-fl-in')); return e; }); U.say('fields', pk);
  const pf = pk.find((k) => /per/.test(k)); if (pf) {
    await U.tap(Q(pf), 300); await U.key('ControlOrMeta+a', 80); await ime(['1', '12'], '12'); await U.key('Enter', 700); s = await st(); U.ok(s.per === 12 && (await val(pf)) === '12', 'pigs with an input method: ' + s.per);
    await U.tap(Q(pf), 300); await U.key('ControlOrMeta+a', 80); await ime(['\uFF11\uFF15'], '\uFF11\uFF15'); await U.key('Enter', 700); s = await st(); U.ok(s.per === 15 && (await val(pf)) === '15', 'wide digits: ' + s.per + ' / ' + (await val(pf)));
    for (const v of ['', 'abc', '-3', '0', '99999']) { const b = await st(); await U.tap(Q(pf), 300); await U.key('ControlOrMeta+a', 80); if (v) await U.type(v, 200); else await U.key('Backspace', 200); await U.key('Enter', 700); s = await st(); U.ok(String(s.per) === (await val(pf)) && s.per >= 1 && s.per <= 3000 && s.steps === b.steps + (b.per === s.per ? 0 : 1), 'pigs, "' + v + '": the field says ' + (await val(pf)) + ', the pen has ' + s.per + ' ' + s.msg); }
  }
  await U.tap('[data-fl="ed:exact"]', 700); const zf = await U.peek(() => [...document.querySelectorAll('[data-edcard] input')].map((q) => q.getAttribute('data-fl-in')).filter((k) => !/name|per/.test(k))); U.say('sizes', zf);
  for (const k of zf) for (const v of ['', 'abc', '0', '-2', '9999']) { const b = await st(); await U.tap(Q(k), 300); const t0 = await val(k); await U.key('ControlOrMeta+a', 80); if (v) await U.type(v, 200); else await U.key('Backspace', 200); await U.key('Tab', 700); s = await st(); const t1 = await val(k); U.ok(t1 !== '' && !isNaN(+t1) && (s.steps === b.steps ? t1 === t0 : t1 !== t0), k + ', "' + v + '": ' + t0 + ' > ' + t1 + ' steps ' + (s.steps - b.steps) + ' ' + s.msg); await U.wait(200); }
  await U.shot('sizes');
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
