// what the walks p03a to p03d share: a table of states, and in each of them a right click, Esc and Enter
//   const T = require('../keys_hand.cjs')(U); await T.row('Lane picked', async () => {...}, { back: /…/, enter: 'same' or /…/ });
// The state is read from the page (what is open, picked, held or typed, and how many steps can be undone) and written as one line, so that two ways out of a step can be compared.
module.exports = (U) => {
  const T = { rows: [], stay: { x: 640, y: 600 } }, P = U.page;
  T.see = () => U.peek(() => {
    const f = window.__flow || window.__l3, u = f.ui(), F = f.FL || {}, ed = F.ed, O = f.ovS ? f.ovS() : {}, out = [u.vm, u.view + (u.zoneId ? ' ' + u.zoneId : '') + (u.secId && u.view !== 'room' ? ' ' + u.secId : '') + (u.view === 'room' ? ' ' + u.roomId : '')], add = (k, v) => { if (v || v === 0) out.push(k + (v === true ? '' : ':' + v)); };
    if (u.vm === 'edit') {
      add('tool', u.tool); add('rooms', (u.selIds || []).length || ''); if (f.pathDraw) add('path', f.pathDraw.pts.length); add('pathcard', !!f.pathSel); add('place', f.plc && f.plc.kind + (f.plcPick ? ' rooms' : '')); add('ask', !!f.twAsk); add('like', !!f.twPick);
      if (u.view === 'room') { add('add', F.add && F.add + (F.addDev ? ' ' + F.addDev : '')); add('choice', !!F.choice); add('card', F.pk && F.pk.k + (F.pk.dup ? ' dup' + F.pk.dup : '') + (F.pk.shape ? ' shape' + (F.pk.c != null ? ' corner' : '') : '')); add('lane', F.sel && F.sel.lane + (F.sel.run != null ? '/' + F.sel.run : '') + (f.flOne() != null ? ' pen ' + f.flOne() : '') + (F.xw ? ' across' : '')); add('pick', !!F.pick); add('count', !!F.count); add('newtype', !!F.np); add('gap', !!F.gapEdit); }
      if (ed) add('pen', ed.mode + (ed.sel != null ? ' part' : '') + (ed.card ? ' card' : '') + (ed.tray ? ' tray' : '') + (ed.drag ? ' hand' : '') + (ed.ask ? ' ask' : '') + ' n' + ed.parts.length);
      add('undo', f.hist ? f.hist.past.length : 0);
    } else { add('panel', O.panel); add('pop', O.pop); add('pigs', (u.psel || []).length || ''); add('selecting', !!(O.selecting || (O.ticks && O.ticks.length))); add('dev', O.dev); add('pages', (O.hist || []).length || ''); add('lane', O.lane && 'l' + O.lane.i); add('sm', !!u.sm); }
    add('menu', u.vm === 'edit' ? O.pop : ''); const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) add('cursor', (a.getAttribute('data-fl-in') || a.getAttribute('data-pa-in') || a.getAttribute('data-in') || a.getAttribute('aria-label') || a.id || a.placeholder || 'field') + '=' + a.value);
    return out.join(' | ');
  });
  // pressed and let go with the right button, slipping a few pixels as a hand does
  T.right = async (p, slip) => { p = p || T.stay; U.clicks++; await P.mouse.move(p.x, p.y); await U.wait(120); await P.mouse.down({ button: 'right' }); await P.waitForTimeout(90); if (slip) await P.mouse.move(p.x + slip, p.y, { steps: 3 }); await P.waitForTimeout(60); await P.mouse.up({ button: 'right' }); await U.wait(650); };
  // the dark buttons that stand on the screen, for finding what Enter should press
  T.dark = () => U.peek(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(), h = r.width > 1 && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && b.contains(h) && /^rgb\((32, 41, 31|18, 24, 21|17, 21, 17)\)$/.test(getComputedStyle(b).backgroundColor); }).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30) + ' <' + (b.getAttribute('data-fl') || b.getAttribute('data-pa') || b.getAttribute('data-tw') || b.getAttribute('data-a') || '') + '>'));
  // back to where nothing is open: in the farm, or in the room one is in
  T.rest = async () => { for (let i = 0; i < 7 && !/^edit \| (farm|room)[^|]* \| undo:\d+$/.test(await T.see()); i++) await U.key('Escape', 420); };
  T.undo = async () => { await T.rest(); for (let i = 0; i < 6 && !/undo:0$/.test(await T.see()); i++) await U.key('ControlOrMeta+z', 500); await T.rest(); };
  T.on = (f) => async () => { await T.rest(); await f(); };
  // set: brings the state about, from where the row began. o.esc: what it looks like after one Esc; o.enter: after Enter ('same': nothing); o.rest: a right click does nothing here
  T.row = async (name, set, o) => {
    o = o || {}; const r = { name: name }; T.rows.push(r);
    const go = async () => { await set(); await U.wait(250); return T.see(); };
    r.was = await go(); r.dark = await T.dark(); if (o.shot) await U.shot(o.shot);
    await T.right(o.at && (typeof o.at === 'function' ? await o.at() : o.at), o.slip == null ? 6 : o.slip); r.right = await T.see(); if (o.shot) await U.shot(o.shot + '_right'); if (o.clean) await o.clean();
    const w2 = await go(); await U.key('Escape', 650); r.esc = await T.see(); if (o.clean) await o.clean();
    const w3 = await go(); await U.key('Enter', 900); r.enter = await T.see(); if (o.shot) await U.shot(o.shot + '_enter'); if (o.clean) await o.clean();
    U.say('== ' + name + (r.dark.length ? '   dark: ' + r.dark.join(', ') : '')); U.say('   was   ', r.was, w2 !== r.was ? ' (2nd: ' + w2 + ')' : '', w3 !== r.was ? ' (3rd: ' + w3 + ')' : ''); U.say('   right ', r.right); U.say('   esc   ', r.esc); U.say('   enter ', r.enter);
    if (process.env.LOOK) return r;
    if (o.rest) U.ok(r.right === r.was, name + ': a right click leaves it as it is'); else U.ok(r.right === r.esc, name + ': a right click does what Esc does');
    if (o.esc) U.ok(o.esc.test(r.esc), name + ': Esc takes one step back'); if (!o.rest) U.ok(r.esc !== w2, name + ': and that is a step');
    if (o.enter) U.ok(o.enter === 'same' ? r.enter === w3 : o.enter.test(r.enter), name + ': Enter ' + (o.enter === 'same' ? 'does nothing' : 'presses the dark button'));
    return r;
  };
  return T;
};
