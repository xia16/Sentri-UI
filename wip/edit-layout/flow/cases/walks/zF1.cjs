// round 42, F1: names written with a Chinese input method in the pen editor, and what else is typed there: in the middle, with marks of HTML, Esc, Enter, Tab, Undo, nothing, a lot
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('zF1', async (U) => {
  const c = await U.page.context().newCDPSession(U.page), A = '[data-fl-in="edarea"]', N = '[data-fl-in="edname"]';
  const val = (q) => U.peek((q) => { const e = document.querySelector(q); return e && e.value; }, q), sel = (q) => U.peek((q) => { const e = document.querySelector(q); return e && document.activeElement === e ? [e.selectionStart, e.selectionEnd] : null; }, q);
  const ime = async (steps, word, ms) => { for (const s of steps) { await c.send('Input.imeSetComposition', { text: s, selectionStart: s.length, selectionEnd: s.length }); await U.wait(ms || 250); } await c.send('Input.insertText', { text: word }); await U.wait(700); };
  const st = () => U.peek(() => { const e = window.__flow.FL.ed; return { names: e.parts.filter((p) => /area|thing/.test(p.kind)).map((p) => p.opt.name || ''), steps: e.hist.length }; }), head = () => U.peek(() => { const b = document.querySelector('[data-edcard]'), s = b && b.querySelectorAll('span span'); return s && s[0] ? s[0].textContent : ''; });
  await P.open(U, 'Nursery 1');
  for (const k of ['thing', 'area']) {
    await P.add(U, k, 40, k === 'thing' ? -40 : 40); await U.tap(A, 500); await ime(['d', 'da', 'dao', 'dao c', 'dao cao'], '稻草'); U.ok((await val(A)) === '稻草', k + ': 稻草 is what stands there: ' + (await val(A)));
    await ime(['j', 'jia'], '架'); U.ok((await val(A)) === '稻草架', 'a second word goes behind it: ' + (await val(A)));
    await U.type(' 2', 400); U.ok((await val(A)) === '稻草架 2', 'plain letters after it: ' + (await val(A))); await U.shot(k); U.ok((await head()) === '稻草架 2', 'the card is called ' + (await head()));
  }
  // the page draws itself again while the characters are put together (a message goes, the view moves)
  await U.key('ControlOrMeta+a', 100); for (const s of ['m', 'ma', 'mao']) { await c.send('Input.imeSetComposition', { text: s, selectionStart: s.length, selectionEnd: s.length }); await U.wait(150); await U.peek(() => { const f = window.__flow; f.flEdMsg('x' + Math.random()); f.flEdBump(); f.dirty = true; }); await U.wait(250); } await c.send('Input.insertText', { text: '猫' }); await U.wait(600);
  U.ok((await val(A)) === '猫', 'also when a message comes in between: ' + (await val(A)));
  // the cursor stays where it was put
  await U.key('ControlOrMeta+a', 100); await U.type('Nest', 300); await U.key('ArrowLeft', 100); await U.key('ArrowLeft', 100); await U.type('XY', 400); U.ok((await val(A)) === 'NeXYst' && String(await sel(A)) === '4,4', 'typed in the middle: ' + (await val(A)) + ', cursor ' + (await sel(A)));
  // Enter takes it, Undo takes it back as one step
  await U.key('Enter', 500); let s = await st(); U.say(s); const n1 = s.steps; await U.tap('[data-fl="ed:undo"]', 800); s = await st(); U.say(s); U.ok(s.names[1] === '' && s.steps === n1 - 1 && s.names.length === 2, 'Undo: the name goes, the area stays: ' + JSON.stringify(s)); await U.shot('undo'); await U.tap('[data-fl="ed:redo"]', 800); s = await st(); U.ok(s.names[1] === 'NeXYst', 'Redo: ' + s.names[1]);
  // Esc drops what is typed, the next one closes the card
  if (!(await U.has(A))) await U.tap('[data-fl^="ed:part:"]:has-text("NeXYst")', 800); await U.tap(A, 300); await U.key('ControlOrMeta+a', 80); await U.type('zzz', 300); await U.key('Escape', 600); s = await st(); U.ok(s.names[1] === 'NeXYst' && (await val(A)) === 'NeXYst' && s.steps === n1, 'Esc: ' + s.names[1] + ', on the card ' + (await val(A)) + ', steps ' + s.steps); await U.shot('esc');
  // marks of HTML, everywhere the name stands
  await U.tap(A, 300); await U.key('ControlOrMeta+a', 80); await U.type('<b>&"x', 400); U.ok((await val(A)) === '<b>&"x' && (await head()) === '<b>&"x', 'marks of HTML: ' + (await val(A)) + ' / ' + (await head())); await U.shot('html');
  await U.key('Tab', 500); s = await st(); U.ok(s.names[1] === '<b>&"x', 'Tab takes it: ' + s.names[1]); await U.tap('[data-fl="ed:keep"]', 800); const pn = await U.peek(() => document.querySelector('[data-edcard]').innerText); U.ok(pn.indexOf('<b>&"x') >= 0, 'in the list of parts too'); await U.shot('html_list');
  // a very long one, and none
  await U.tap('[data-fl^="ed:part:"]:has-text("&")', 800); await U.tap(A, 300); await U.key('ControlOrMeta+a', 80); await U.type('Lying area with deep straw for the smallest pigs', 500); U.ok((await val(A)).length === 40, 'long: ' + (await val(A))); await U.shot('long'); await U.key('Enter', 400);
  const wide = await U.peek(() => { const b = document.querySelector('[data-edcard]'); return b.scrollWidth - b.clientWidth; }); U.ok(wide <= 0, 'the card is no wider: ' + wide); await U.tap('[data-fl="ed:keep"]', 800); await U.shot('long_list');
  await U.tap('[data-fl^="ed:part:"]:has-text("deep")', 800); await U.tap(A, 300); await U.key('ControlOrMeta+a', 80); await U.type('   ', 300); await U.key('Enter', 600); s = await st(); U.ok(s.names[1] === '' && (await head()) === 'Area' && (await val(A)) === '', 'only spaces: no name, the card says ' + (await head())); await U.shot('none');
  // the name of a new pen type, after a Save without one
  await U.tap('[data-fl="ed:keep"]', 700); await U.tap('[data-fl="ed:leave"]', 900); if (await U.has('[data-fl="ed:lose"]')) await U.tap('[data-fl="ed:lose"]', 900); await U.press('Add pens', 900); await U.press('Custom pen', 1500); await P.start(U, 'nursery');
  await U.tap('[data-fl="ed:save"]', 900); await U.shot('name0'); await ime(['b', 'bao', 'bao y'], '保育'); U.ok((await val(N)) === '保育', 'the name after a Save without one: ' + (await val(N))); await ime(['l', 'lan'], '栏'); U.ok((await val(N)) === '保育栏', 'a second word: ' + (await val(N))); await U.shot('name');
  await U.key('ControlOrMeta+a', 80); await U.type('<i>&"', 300); await U.key('Enter', 500); await U.shot('name_html'); U.ok((await val(N)) === '<i>&"', 'marks of HTML in the name: ' + (await val(N)));
  U.ok(!U.errs.length, 'no page error ' + U.errs[0]);
});
