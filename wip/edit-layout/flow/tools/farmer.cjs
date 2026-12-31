// farmer.cjs: a farmer's hands on the one screen, for walks written as plain scripts.
//   const { walk } = require('./farmer.cjs');
//   walk('my_case', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 2', 'room'); await U.press('Add lane'); ... });
//   PW=... PWEXE=... ROOT=<abs one dir> OUT=<shots dir> [DAY=1] node <script>
// U only uses the mouse and the keyboard, on what is on the screen. It counts what a person does: clicks, key presses, drags.
// U.peek, U.state, U.panel, U.buttons and U.tags read the page for checking; they never change it.
const AUDIT = process.env.AUDIT && process.env.AUDIT !== '0';
const O = require(process.env.ONE || (AUDIT ? './one_audit.cjs' : './one.cjs')), fs = require('fs'), path = require('path');
const rnd = Math.round;
async function hands(tag, o) {
  o = o || {};
  const S = await O.open(tag, o), page = S.page, A = S.app();
  // (a person goes on once the screen shows what the click did: on a busy machine a picture can take longer than the pause, so three pictures have to have come)
  const pics = () => Promise.race([A.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n > 2 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); })).catch(() => 0), page.waitForTimeout(5000)]);
  let au = null; // (AUDIT=1: tools/audit.cjs looks at the page after every action)
  const wait = async (ms) => { await page.waitForTimeout(ms); if (ms >= 100) await pics(); if (au && ms >= 150) await au.after(); };
  const U = { page: page, A: A, errs: S.errs, clicks: 0, keys: 0, drags: 0, log: [], fails: [], wait: wait, close: S.close };
  if (AUDIT) au = U.au = require('./audit.cjs').hook(U, tag);
  // (LOOKS=<file>: how every button, field, title and card is drawn is written down after each action, for tools/consist.cjs)
  if (process.env.LOOKS) { const X = require('./seen.js'), had = new Set(), rows = []; let busy = false; au = { after: async () => { if (busy) return; busy = true; const q = await A.evaluate(X.seen, { looks: true }).catch(() => null); busy = false; if (!q || !q.looks) return; const last = U.log[U.log.length - 1] || ''; q.looks.forEach((l) => { const k = JSON.stringify([q.at, last, l]); if (!had.has(k)) { had.add(k); rows.push(Object.assign({ at: q.at, after: last }, l)); } }); fs.writeFileSync(process.env.LOOKS, JSON.stringify(rows)); } }; }
  // the console is drawn at 1440 x 900 and scaled to the window: page = frame corner + inside x scale
  const fr = async () => { const b = await (await A.frameElement()).boundingBox(), w = await A.evaluate(() => innerWidth); return { x: b.x, y: b.y, k: b.width / w }; };
  U.cost = () => ({ clicks: U.clicks, keys: U.keys, drags: U.drags });
  U.zero = () => { U.clicks = U.keys = U.drags = 0; };
  U.ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) U.fails.push(m); return !!c; };
  U.say = (...a) => console.log(...a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))));
  U.shot = async (n) => { await wait(300); const f = path.join(process.env.OUT, tag + '_' + n + '.png'); await page.screenshot({ path: f }); console.log('  shot', f); return f; };
  U.at = async (x, y, ms) => { U.clicks++; await page.mouse.click(x, y); await wait(ms == null ? 800 : ms); };
  U.locBox = async (l) => { await l.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {}); return l.boundingBox({ timeout: 2000 }).catch(() => null); };
  // a click on one control by its selector, [data-fl="addlane"] or any CSS
  // (an exact number: the closed row Exact sizes is opened first, as a person does)
  // (which way round the pens stand is in the row Pen size: that is opened first too)
  U.pairs = async () => { const l = A.locator('[data-fl="exact:group"][aria-expanded="false"]'); if ((await A.locator('[data-fl^="pat:"]').count()) || !(await l.count())) return; const q = await U.locBox(l.first()); if (q) { U.log.push('Pen size'); await U.at(q.x + q.width / 2, q.y + q.height / 2, 400); } };
  U.exact = async (sel) => { if (/data-fl(\^)?="pat:/.test(sel)) await U.pairs(); { const m = /^\[data-fl="(?:ed:edit|delrun|nplus|nminus):(\d+)"\]$/.exec(sel); if (m && !(await A.locator(sel).count()) && (await A.locator('[data-fl="grp:' + m[1] + '"]').count())) { const q = await U.locBox(A.locator('[data-fl="grp:' + m[1] + '"]').first()); if (q) { U.log.push('group ' + m[1]); await U.at(q.x + q.width / 2, q.y + q.height / 2, 500); } } } if (/data-edpart/.test(sel) && !(await A.locator('[data-edpart]').count()) && (await A.locator('[data-fl="ed:addpart"]').count())) { const q = await U.locBox(A.locator('[data-fl="ed:addpart"]').first()); if (q) { U.log.push('Add part'); await U.at(q.x + q.width / 2, q.y + q.height / 2, 400); } } if (/data-fl="rsz:grow|data-(fl|pa)-in="(rm[wl]|dw|drw|dof|ww|w|pz:|gw:|wk:|edp-|edw|edl|edh|edslat|edalley|xw[nw]|dup[gc])/.test(sel) && !(await A.locator(sel).count()) && (await A.locator('[data-exact="0"] > button').count())) { /* (a lane has two such rows: the size of the picked pens, and below it how far the lane is to what stands round it) */ const ex = A.locator('[data-exact="0"] > button'), q = await U.locBox(/data-fl-in="wk:/.test(sel) ? ex.last() : ex.first()); if (q) { U.log.push('Exact sizes'); await U.at(q.x + 60, q.y + q.height / 2, 450); } } };
  U.tap = async (sel, ms) => { await U.exact(sel); let b = null; for (let k = 0; k < 5 && !b; k++) { b = await U.locBox(A.locator(sel).first()); if (!b) await wait(300); } if (!b) throw new Error('not on screen: ' + sel); U.log.push(sel); await U.at(b.x + b.width / 2, b.y + b.height / 2, ms); };
  U.has = async (sel) => (await A.locator(sel).count()) > 0;
  // a click on what a person reads: a button or row with this text or label (exact first, then part of it)
  // the room's door to another side of the screen (0 down, 1 right, 2 up, 3 left): in an empty room it is dragged there, a room with pens is turned
  U.face = async (to) => { for (let k = 0; k < 5; k++) { const q = await A.evaluate((to) => { const f = window.__flow, r = f.flRoom(), g = f.flGeom(), d = ((to - f.flFacing(r)) % 4 + 4) % 4, k = ((to - Math.round((r.rot || 0) / 90)) % 4 + 4) % 4, i = g.doors.findIndex((x) => x.main), s = f.flSize(); return { d: d, k: k, bare: f.flBare(r), i: i, a: g.doors[i] && g.doors[i].off, W: s.W, L: s.L }; }, to); if (!q.d) return true;
    if (!q.bare) { await U.tap('[data-fl^="rmturn:"]', 700); continue; }
    const t = (await U.tags('door')).find((x) => /door/i.test(x.text)) || (await U.tags('door'))[0], p = await U.pt([q.W / 2, q.W, q.W / 2, 0][q.k], [0, q.L / 2, q.L, q.L / 2][q.k]); if (!t) throw new Error('no door on the map'); await U.drag({ x: t.x, y: t.y }, p, { ms: 700 }); } return false; };
  U.find = async (t) => {
    for (const exact of [true, false]) for (const role of ['button', 'menuitem', 'radio', 'tab', 'option', 'link', 'checkbox']) {
      const l = A.getByRole(role, { name: t, exact: exact }), n = Math.min(await l.count(), 12);
      for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) { const b = await U.locBox(l.nth(i)); if (b && b.width > 1) return b; }
    }
    const l = A.getByText(t, { exact: true }).first();
    return (await l.isVisible().catch(() => false)) ? U.locBox(l) : null;
  };
  // (a pen type in a stage that is closed: a person opens the stage first)
  U.press = async (t, ms) => { if (t === 'In pairs' || t === 'All the same') await U.pairs(); if (t === 'Add pens' && (await U.has('[data-pre]'))) return; /* (an empty lane shows the list at once) */ let b = await U.find(t); if (!b) { const h = A.locator('[data-has][aria-expanded="false"]'); for (let i = 0; i < await h.count(); i++) if (((await h.nth(i).getAttribute('data-has')) || '').split('|').includes(t)) { const q = await U.locBox(h.nth(i)); if (q) { U.log.push('open stage'); await U.at(q.x + 60, q.y + q.height / 2, 500); b = await U.find(t); } break; } } if (!b) throw new Error('nothing on screen says: ' + t); U.log.push(t); await U.at(b.x + b.width / 2, b.y + b.height / 2, ms); };
  U.type = async (t, ms) => { U.keys += String(t).length; await page.keyboard.type(String(t)); await wait(ms || 200); };
  U.key = async (k, ms) => { U.keys++; await page.keyboard.press(k); await wait(ms || 500); };
  U.drag = async (a, b, q) => { q = q || {}; U.drags++; await page.mouse.move(a.x, a.y); await page.mouse.down(); await wait(q.hold || 60); const n = q.steps || 14; for (let i = 1; i <= n; i++) { await page.mouse.move(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n); await wait(16); } await wait(q.rest || 250); if (q.mid) await U.shot(q.mid); await page.mouse.up(); await wait(q.ms || 900); };
  U.hover = async (p, ms) => { await page.mouse.move(p.x, p.y); await wait(ms || 600); };
  U.farm = async () => { await U.press('Farm view', 4500); };
  U.edit = async () => { await U.press('Edit layout', 2200); };
  // the tags written on the map, with where to click them
  U.tags = async (kind) => { const f = await fr(); return (await A.evaluate((kind) => { const c = window.__l3 || window.__flow; return [...c.labels.values()].filter((L) => L.el && L.el.isConnected && L.el.style.display !== 'none' && (!kind || L.kind === kind)).map((L) => { const b = L.el.getBoundingClientRect(); return { kind: L.kind, text: (L.el.textContent || '').trim(), room: L.roomId || '', x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }).filter((q) => q.w > 1); }, kind || '')).map((q) => Object.assign(q, { x: rnd(f.x + q.x * f.k), y: rnd(f.y + q.y * f.k) })); };
  U.tag = async (text, kind, ms) => { const all = await U.tags(kind), t = all.find((q) => q.text === text) || all.find((q) => q.text.includes(text)); if (!t) throw new Error('no tag on the map: ' + text + ' (there: ' + all.map((q) => q.text).join(', ').slice(0, 300) + ')'); U.log.push('tag ' + text); await U.at(t.x, t.y, ms || 2400); return t; };
  // where a point of the open room lies on the screen: cm across from its left wall, cm in from its door wall
  U.pt = async (u, v) => { const f = await fr(), p = await A.evaluate((a) => { const c = window.__flow, q = c.flScr(c.flRm(), a[0], a[1]), b = c.flEl.getBoundingClientRect(); return { x: q.x + b.left, y: q.y + b.top }; }, [u, v]); return { x: f.x + p.x * f.k, y: f.y + p.y * f.k }; };
  U.peek = (fn, a) => A.evaluate(fn, a);
  // (the letter of a lane is a field in the head of its card: read as a person reads it, "Lane B 26 pens")
  U.panel = () => A.evaluate(() => { const p = document.querySelector('[data-flow] [data-panel]') || document.querySelector('[data-panel]'), n = p && p.querySelector('[data-fl-in="name"]'), t = p ? p.innerText.replace(/\s+/g, ' ').trim() : ''; return n && !n.closest('[data-scroll]') ? t.replace(/^Lane /, 'Lane ' + n.value + ' ') : t; });
  U.buttons = () => A.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=menuitem],input')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && getComputedStyle(e).visibility !== 'hidden' && b.left < innerWidth && b.top < innerHeight && b.right > 0 && b.bottom > 0; }).map((e) => (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 60) + (e.getAttribute('data-fl') ? ' [' + e.getAttribute('data-fl') + ']' : e.getAttribute('data-fl-in') ? ' <' + e.getAttribute('data-fl-in') + '=' + e.value + '>' : '')));
  U.state = () => A.evaluate(() => {
    const f = window.__flow || window.__l3, u = f.ui(), M = f.M(), r = M.rooms.find((x) => x.id === u.roomId), nm = (id) => { const t = M.types.find((x) => x.id === id); return t ? t.name : id; };
    const o = { vm: u.vm, view: u.view, rooms: M.rooms.map((x) => x.name), zones: (M.zones || []).map((z) => z.name) };
    if (r) {
      const g = f.E.roomGeom(r, f.tmap()), dv = f.Dv().room[r.id], runs = (l) => l.runs.map((q) => (q.walk ? '| ' + q.gap + ' cm | ' : '') + q.n + ' x ' + nm(q.type) + ' ' + q.w + 'x' + q.d).join(', ');
      o.room = { id: r.id, name: r.name, w: rnd(g.W), l: rnd(g.L), sized: !!(r.outline && r.outline.length), lanes: g.lanes.map((l) => l.name + (l.inline ? ' (after ' + l.inline.of + ')' : '') + ' @' + rnd(l.x0) + '-' + rnd(l.x1) + ': ' + runs(l)), ends: g.ends.map((e) => e.name + ' ' + e.at + ': ' + runs(e)), doors: dv.doors.map((d) => d.side + (d.main ? ' main' : '')), pens: dv.pens.length, outside: dv.pens.filter((p) => p.outside || p.out).length, devices: (dv.devices || []).length };
    }
    function rnd(x) { return Math.round(x); }
    o.sel = (f.FL && f.FL.sel) || null; o.msg = (f.FL && f.FL.msg) || ''; o.problems = (f.Dv().problems || []).slice(0, 4);
    return o;
  });
  return U;
}
exports.hands = hands;
exports.walk = async (tag, fn, o) => {
  const U = await hands(tag, o); let bad = 0;
  try { await fn(U); } catch (e) { bad = 1; console.log('STUCK', String(e.message || e).slice(0, 500), '| last did:', U.log.slice(-6).join(' > ')); await U.shot('stuck').catch(() => {}); }
  if (U.au) await U.au.end();
  console.log('cost', JSON.stringify(U.cost()), '| fails', U.fails.length, U.fails.join(' | '), '| page errors', U.errs.length, U.errs.slice(0, 3).join(' | '));
  await U.close(); process.exitCode = bad || U.fails.length ? 1 : 0;
};
