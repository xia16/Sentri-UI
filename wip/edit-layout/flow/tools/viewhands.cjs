// viewhands.cjs: Farm view on top of farmer.cjs, for walks: open a room by its id, click a pen, read the card. Mouse and keyboard only; what it reads it does not change.
//   const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U);  (run with DBG=1)
module.exports = (U) => {
  const g = (f, a) => U.peek(f, a), V = {};
  V.txt = () => g(() => { const p = document.querySelector('[data-zone="panel"]'); return p ? p.innerText.replace(/\s+/g, ' ').trim() : ''; });
  // the bars that are no panel: the top bar, and at the bottom the view, the actions or the bar for picking
  V.bar = () => g(() => { const f = window.__l3; return [...f.ovBody.children].filter((e) => e.getAttribute('data-zone') !== 'panel').map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' /// '); });
  V.scr = async (p) => { const fr = await (await U.A.frameElement()).boundingBox(), k = fr.width / (await g(() => innerWidth)); return { x: fr.x + p.x * k, y: fr.y + p.y * k }; };
  V.view = () => g(() => window.__l3.ui().view);
  V.up = async () => { for (let i = 0; i < 6 && (await V.view()) !== 'farm'; i++) await U.press('Up one level', 1200); };
  V.room = async (id) => { let t = null; for (let k = 0; k < 5 && !t; k++) { t = (await U.tags('room')).find((q) => q.room === id); if (!t) await U.press('Up one level', 1300); } if (!t) throw new Error('no label of ' + id); await U.at(t.x, t.y, 1900); };
  V.penPt = async (c) => V.scr(await g((c) => { const f = window.__l3, rm = f.rooms.find((r) => r.id === f.ui().roomId), q = f.penByCode(rm, c), w = new f.T.Vector3(q.x + q.sx * 0.2, f.Y.YF, q.z).applyMatrix4(rm.g.matrixWorld).project(f.camera), b = f.renderer.domElement.getBoundingClientRect(); return { x: b.left + (w.x + 1) / 2 * b.width, y: b.top + (1 - w.y) / 2 * b.height }; }, c));
  V.pen = async (c, ms) => { const p = await V.penPt(c); await U.at(p.x, p.y, ms || 1500); };
  // the whole room again, whatever is open
  V.back = async (id) => { for (let i = 0; i < 4 && (i === 0 || (await V.txt())); i++) await U.key('Escape', 800); if ((await V.view()) !== 'room') await V.room(id); else await U.press('Fit to the screen', 1300); };
  // the view turned by hand to the way the farm lies (a room opens turned the way it comes out largest)
  V.asFarm = async () => { await g(() => { const f = window.__l3, d = 0.36 - (f.tw ? f.tw.to : f.cam).yaw; if (Math.cos(d) < 0.9999) f.viewSpin(Math.atan2(Math.sin(d), Math.cos(d))); }); await U.wait(900); };
  // the tips of the signs on a pig's card, by their place
  V.tips = async () => { const n = await g(() => [...document.querySelectorAll('[data-zone="panel"] [data-tip^="tag-"]')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })), out = []; for (const q of n) { await U.hover(await V.scr(q), 500); out.push(await g(() => { const e = window.__l3.ovTipEl; return e && e.style.display !== 'none' ? e.innerText.replace(/\s+/g, ' ') : ''; })); } return out; };
  // who lives in a pen, from the page's own list: its number and its pigs
  V.who = (rid) => g((rid) => { const c = window.__l3.IP.cell[rid], o = {}; Object.keys(c).forEach((k) => { if (c[k] && c[k].kind) o[k] = (c[k].tag || '') + ':' + Math.max(1, c[k].n || 1); }); return o; }, rid);
  return V;
};
