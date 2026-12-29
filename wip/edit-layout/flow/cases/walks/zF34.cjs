// zF34: something that is refused is typed (a taken room name, lane letter, device code, zone name, a side of a room that cannot be) and the next press is Done, Back, Undo or a click beside the room:
// the refusal is read where it was typed; the next press goes on. Something good typed and Done: one press, and it is saved. PART: rmname, lane, code, size, zone, sec, good
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
(async () => { for (const part of (process.env.PART || 'rmname,zone,good').split(',')) await walk('zF34_' + part, async (U) => {
  const F = (k) => '[data-fl-in="' + k + '"]', P = (k) => '[data-pa-in="plc:' + k + '"]', sel = { rmname: F('rmname'), good: F('rmname'), size: F('rmw'), lane: F('name'), code: F('dvcode'), zone: P('name'), sec: P('name') }[part], bad = { rmname: 'Farrowing Room 1', good: 'Maternity', size: '0.3', lane: 'A', code: 'CC-1', zone: 'Production Zone 1', sec: 'Farrowing' }[part];
  const at = () => U.peek(() => { const f = window.__flow, u = f.ui(); return [u.vm, u.view, u.zoneId || '', u.secId || '', u.view === 'room' ? u.roomId : ''].join('/'); }), doc = () => U.peek(() => JSON.stringify([window.__flow.M().rooms, window.__flow.M().zones, window.__flow.M().sections]));
  const says = () => U.peek(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), o = []; let n; while ((n = w.nextNode())) { const s = n.nodeValue.trim(), b = n.parentElement.getBoundingClientRect(); if (/another name|already|0\.6 to 300/.test(s) && b.width && b.top >= 0 && b.bottom <= innerHeight && !/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName) && getComputedStyle(n.parentElement).visibility !== 'hidden') o.push(s.slice(0, 200)); } return o.join(' | '); });
  const room = async (n) => { const t = (await U.tags('room')).find((q) => n.endsWith(q.text.trim())); await U.at(t.x, t.y, 2200); };
  const open = async () => {
    if (/^(rmname|good|size)$/.test(part)) { if (!(await U.has(sel))) { if (!(await U.has(F('rmname')))) await U.tap('[data-fl="rsz:open"]', 900); if (part === 'size') await U.press('Exact sizes', 700); } }
    if (part === 'lane' && !(await U.has(sel))) await U.tag('B', 'lane', 1200); if (part === 'code' && !(await U.has(sel))) await U.press('Climate controller', 1000);
    if (part === 'zone' && !(await U.has(sel))) await U.tap('[aria-label^="Zone details"]', 1000); if (part === 'sec' && !(await U.has(sel))) await U.tap('[aria-label^="Section details"]', 1000);
    const b = await U.locBox(U.A.locator(sel).first()); await U.page.mouse.click(b.x + 14, b.y + b.height / 2); await U.wait(250); await U.key('Meta+a', 80); await U.type(bad, 250);
  };
  const press = async (t) => { const b = t === 'Back' ? await U.locBox(U.A.locator('[data-fl="back"]:visible,[data-a="up"]:visible').first()) : await U.find(t); U.clicks++; await U.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 }); await U.page.mouse.down(); await U.page.waitForTimeout(200); await U.page.mouse.up(); await U.wait(1200); };
  await U.farm(); await U.edit();
  if (part === 'code') { await room('Farrowing Room 1'); await U.press('Climate controller', 1000); const b = await U.locBox(U.A.locator(sel).first()); await U.page.mouse.click(b.x + 14, b.y + b.height / 2); await U.key('Meta+a', 80); await U.type(bad, 250); await U.key('Enter', 900); for (let i = 0; i < 4 && /room/.test(await at()); i++) await U.key('Escape', 800); }
  if (part === 'zone') await U.tag('Isolation Zone', 'zone', 1600); else if (part === 'sec') await U.tag('Gestation', 'sec', 1600); else await room('Farrowing Room 2');
  const a0 = await at();
  if (part === 'good') { await open(); await press('Done'); U.ok(/^view/.test(await at()), 'a good name: one press on Done leaves'); U.ok(/Maternity/.test(await doc()), 'and it is saved'); await U.shot('good'); return; }
  const why = part === 'size' ? /0\.6 to 300 m/ : /Give this one another name|is in .* already|already/, d0 = await doc();
  for (const x of ['Back', 'Done']) { await open(); await press(x); const a1 = await at(), t = await says(); await U.shot(x); U.ok(why.test(t), x + ': the refusal is read: ' + t.slice(0, 160)); U.ok(a1 === a0, x + ': one is still there: ' + a0 + ' ' + a1); U.ok((await doc()) === d0, x + ': nothing changed'); }
  await press('Done'); U.ok(/^view/.test(await at()), 'the next Done leaves'); await U.shot('left');
}, { vw: 1280, vh: 720 }); })();
