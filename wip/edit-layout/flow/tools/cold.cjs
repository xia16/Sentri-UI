// cold.cjs: for someone who has never seen the screens and may only look and use the mouse and the keyboard.
//   . env; START=empty|sample|home|<farm.json> STEPS=<file> OUT=<dir> DAY=1 [VW=1280 VH=720] [TOUCH=1] node tools/cold.cjs
// The steps file is played from the start every time (add lines at its end and run it again). One step a line, in pixels of a 1440 x 900 picture:
//   the steps are in tools/player.cjs, with fingers too
// A picture is made at every `look` after the last line `== seen` (so the old ones are not made again) and one at the end: last.png.
// It prints what a person did (clicks, keys, drags) and errors of the page; nothing of what is on the screen.
const O = require('./one.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
  const L = fs.readFileSync(process.env.STEPS, 'utf8').split('\n').map((s) => s.trim()), seen = L.lastIndexOf('== seen'), S = await O.open('cold', { wait: 2500, vw: +process.env.VW || 1440, vh: +process.env.VH || 900 }), page = S.page, A = S.app();
  const P = await require('./player.cjs').player(page, A, { touch: !!process.env.TOUCH }), c = P.count;
  const start = process.env.START || 'empty', press = async (t) => { await A.getByRole('button', { name: t, exact: true }).first().click(); };
  if (start !== 'home') {
    await press('Farm view').catch(() => A.getByText('Farm view', { exact: true }).first().click()); await page.waitForTimeout(3800); await press('Edit layout').catch(() => A.getByText('Edit layout', { exact: true }).first().click()); await page.waitForTimeout(1600);
    if (start === 'empty') await A.evaluate(() => { const f = window.__flow; f.freshModel('empty'); f.roomsIn = []; f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); });
    else if (start !== 'sample') { const j = JSON.parse(fs.readFileSync(start, 'utf8')); await A.evaluate((d) => { const f = window.__flow, M = f.M(); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.roomsIn = JSON.parse(JSON.stringify(M.rooms)); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, j.doc || j); }
    await page.waitForTimeout(1200);
  }
  let n = 0;
  const shot = async (nm) => { await page.waitForTimeout(250); const f = path.join(OUT, nm + '.png'); await page.screenshot({ path: f }); console.log('picture', f); };
  // what every step did, for whoever reads the test afterwards (never shown to the tester): the level, the room, the title of the card, whether the farm or the screen changed. TRACE=<file>
  const tr = [], mark = async (step) => { if (!process.env.TRACE) return; tr.push(Object.assign({ step }, await A.evaluate(() => {
    const f = window.__flow, h = (t) => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0; return x >>> 0; }, ov = document.querySelector('[data-guide]'), st = (f && f.state) || {};
    const card = [...document.querySelectorAll('[data-flow] *')].find((e) => e.children.length === 0 && parseFloat(getComputedStyle(e).fontSize) >= 16.5 && e.getBoundingClientRect().left > innerWidth - 380 && e.getBoundingClientRect().top < 260 && e.offsetParent);
    return { view: st.view, mode: st.mode, room: st.roomId, zone: st.zoneId, sel: st.sel ? JSON.stringify(st.sel).slice(0, 60) : null, card: card ? card.textContent.slice(0, 40) : '', guide: ov ? ov.innerText.trim() : '', doc: f ? h(JSON.stringify(f.M())) : 0, page: h(document.body.innerHTML.replace(/(left|top|transform):[^;"]*/g, '')) };
  }).catch(() => ({})))); };
  await mark('start');
  for (let i = 0; i < L.length; i++) {
    const s = L[i]; if (!s || s[0] === '#' || s === '== seen') continue; const [k, ...r] = s.split(/\s+/), old = i < seen;
    try {
      if (k === 'look') { n++; if (!old) await shot(r[0] || 'look' + n); continue; }
      if (!(await P.step(s, old, () => shot('held' + (++n))))) { console.log('line ' + (i + 1) + ' is not a step: ' + s); continue; }
      if (k !== 'wait') await mark(s);
    } catch (e) { console.log('line ' + (i + 1) + ' failed: ' + s + ' | ' + String(e.message || e).slice(0, 120)); }
  }
  if (process.env.TRACE) fs.writeFileSync(process.env.TRACE, JSON.stringify(tr));
  await shot('last'); fs.writeFileSync(path.join(OUT, 'farm.json'), JSON.stringify(await A.evaluate(() => window.__flow ? window.__flow.M() : null).catch(() => null)));
  console.log('so far: ' + c.clicks + ' clicks, ' + c.keys + ' keys, ' + c.drags + ' drags' + (S.errs.length ? ' | page errors: ' + S.errs.slice(0, 3).join(' | ') : '')); await S.close();
})();
