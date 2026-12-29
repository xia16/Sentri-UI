// helpers of the walks uC* / uL* about rooms: what a hand does (press, hold, drag a dot) and what stands where
module.exports = (U) => {
  const H = {}, P = U.page;
  H.fr = async () => { const b = await (await U.A.frameElement()).boundingBox(), w = await U.A.evaluate(() => innerWidth); return { x: b.x, y: b.y, k: b.width / w }; };
  H.sc = async (p) => { const f = await H.fr(); return { x: f.x + p.x * f.k, y: f.y + p.y * f.k }; };
  H.click = async (p, ms) => { await P.mouse.move(p.x - 3, p.y - 2); await P.mouse.move(p.x, p.y, { steps: 3 }); await P.waitForTimeout(80); await P.mouse.down(); await P.waitForTimeout(180); await P.mouse.up(); U.clicks++; await U.wait(ms || 900); };
  // two presses of a double click, gap ms from the first let go to the second press
  H.twice = async (p, gap, ms) => { await P.mouse.move(p.x - 20, p.y - 6); await P.waitForTimeout(150); await P.mouse.move(p.x, p.y, { steps: 4 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(gap); await P.mouse.down({ clickCount: 2 }); await P.waitForTimeout(60); await P.mouse.up({ clickCount: 2 }); await U.wait(ms || 2600); };
  // a dot with this data-pull, and the drag of it by du, dv cm as they lie in the room
  H.dots = () => U.peek(() => [...document.querySelectorAll('[data-pull]')].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-pull'), x: b.x + b.width / 2, y: b.y + b.height / 2 }; }).filter((q) => q.x > 0));
  H.dot = async (k) => { const l = await H.dots(), q = l.find((d) => d.k.indexOf(k) === 0); if (!q) throw new Error('no dot ' + k + ' among ' + l.map((d) => d.k).join(' ')); return Object.assign({ k: q.k }, await H.sc(q)); };
  H.by = async (du, dv) => { const a = await U.pt(0, 0), b = await U.pt(du, dv); return { x: b.x - a.x, y: b.y - a.y }; };
  H.pull = async (k, du, dv, o) => { const d = await H.dot(k), m = await H.by(du, dv); await U.drag(d, { x: d.x + m.x, y: d.y + m.y }, Object.assign({ hold: 180, steps: 24, rest: 500, ms: 1300 }, o)); };
  // a point of the farm (m) on the screen
  H.farm = async (x, z) => H.sc(await U.peek((a) => { const f = window.__flow, p = f.pathScr(a[0], a[1]); return { x: p.x, y: p.y }; }, [x, z]));
  H.fp = (n) => U.peek((n) => { const f = window.__flow, r = f.M().rooms.find((x) => x.name === n), b = f.fp(r); return { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }; }, n);
  H.mid = async (n) => { const b = await H.fp(n); return H.farm((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); };
  // where one is, and what is said
  H.at = () => U.peek(() => { const f = window.__flow, u = f.ui(), z = f.zoneById(u.zoneId), s = f.secById(u.secId), r = u.view === 'room' && f.roomById(u.roomId); return [z && z.name, s && s.name, r && r.name].filter(Boolean).join(' / ') || 'farm'; });
  H.said = () => U.peek(() => { const f = window.__flow, t = f.ui().toast, F = f.FL || {}; return { toast: t ? t.text : '', undo: t ? !t.info : false, msg: F.msg || '', msgUndo: !!F.msgUndo }; });
  H.past = () => U.peek(() => window.__flow.hist.past.length);
  H.names = () => U.peek(() => window.__flow.M().rooms.map((r) => r.name));
  H.set = async (sel, v, ms) => { await U.tap(sel, 300); await U.key('ControlOrMeta+a', 120); await U.type(v); await U.key('Enter', ms || 1200); };
  H.back = async () => U.press((await U.buttons()).some((b) => /^Up one level/.test(b)) ? 'Up one level' : 'Back', 1700);
  H.up = async (to) => { for (let i = 0; i < 5 && (await H.at()) !== (to || 'farm'); i++) await H.back(); };
  H.ask = () => U.peek(() => { const e = document.querySelector('[data-twins] [data-twline]'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; });
  return H;
};
