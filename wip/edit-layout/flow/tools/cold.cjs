// cold.cjs: for someone who has never seen the screens and may only look and use the mouse and the keyboard.
//   . env; START=empty|sample|<farm.json> STEPS=<file> OUT=<dir> DAY=1 node tools/cold.cjs
// The steps file is played from the start every time (add lines at its end and run it again). One step a line, in pixels of a 1440 x 900 picture:
//   click X Y | double X Y | hover X Y | drag X1 Y1 X2 Y2 | type some text | key Enter | wheel X Y DY | wait MS | look [name] | # a note
// A picture is made at every `look` after the last line `== seen` (so the old ones are not made again) and one at the end: last.png.
// It prints what a person did (clicks, keys, drags) and errors of the page; nothing of what is on the screen.
const O = require('./one.cjs'), fs = require('fs'), path = require('path');
(async () => {
  const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
  const L = fs.readFileSync(process.env.STEPS, 'utf8').split('\n').map((s) => s.trim()), seen = L.lastIndexOf('== seen'), S = await O.open('cold', { wait: 2500 }), page = S.page, A = S.app();
  const pics = () => Promise.race([A.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n > 2 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); })).catch(() => 0), page.waitForTimeout(4000)]);
  const start = process.env.START || 'empty', press = async (t) => { await A.getByRole('button', { name: t, exact: true }).first().click(); };
  if (start !== 'home') {
    await press('Farm view').catch(() => A.getByText('Farm view', { exact: true }).first().click()); await page.waitForTimeout(3800); await press('Edit layout').catch(() => A.getByText('Edit layout', { exact: true }).first().click()); await page.waitForTimeout(1600);
    if (start === 'empty') await A.evaluate(() => { const f = window.__flow; f.freshModel('empty'); f.roomsIn = []; f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); });
    else if (start !== 'sample') { const j = JSON.parse(fs.readFileSync(start, 'utf8')); await A.evaluate((d) => { const f = window.__flow, M = f.M(); Object.keys(M).forEach((k) => delete M[k]); Object.assign(M, d); f.roomsIn = JSON.parse(JSON.stringify(M.rooms)); f.sample = false; f.sync('all'); f.histReset(); f.reframe(300); f.put({}); }, j.doc || j); }
    await page.waitForTimeout(1200);
  }
  const c = { clicks: 0, keys: 0, drags: 0 }; let n = 0;
  const shot = async (nm) => { await page.waitForTimeout(250); const f = path.join(OUT, nm + '.png'); await page.screenshot({ path: f }); console.log('picture', f); };
  // what every step did, for whoever reads the test afterwards (never shown to the tester): the level, the room, the title of the card, whether the farm or the screen changed. TRACE=<file>
  const tr = [], mark = async (step) => { if (!process.env.TRACE) return; tr.push(Object.assign({ step }, await A.evaluate(() => {
    const f = window.__flow, h = (t) => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0; return x >>> 0; }, ov = document.querySelector('[data-guide]'), st = (f && f.state) || {};
    const card = [...document.querySelectorAll('[data-flow] *')].find((e) => e.children.length === 0 && parseFloat(getComputedStyle(e).fontSize) >= 16.5 && e.getBoundingClientRect().left > innerWidth - 380 && e.getBoundingClientRect().top < 260 && e.offsetParent);
    return { view: st.view, mode: st.mode, room: st.roomId, zone: st.zoneId, sel: st.sel ? JSON.stringify(st.sel).slice(0, 60) : null, card: card ? card.textContent.slice(0, 40) : '', guide: ov ? ov.innerText.trim() : '', doc: f ? h(JSON.stringify(f.M())) : 0, page: h(document.body.innerHTML.replace(/(left|top|transform):[^;"]*/g, '')) };
  }).catch(() => ({})))); };
  await mark('start');
  for (let i = 0; i < L.length; i++) {
    const s = L[i]; if (!s || s[0] === '#' || s === '== seen') continue; const [k, ...r] = s.split(/\s+/), v = r.map(Number), old = i < seen;
    try {
      if (k === 'click' || k === 'double') { c.clicks++; await page.mouse.move(v[0], v[1], { steps: 3 }); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); if (k === 'double') { await page.mouse.down({ clickCount: 2 }); await page.waitForTimeout(60); await page.mouse.up({ clickCount: 2 }); } await page.waitForTimeout(old ? 420 : 700); }
      else if (k === 'hover') { await page.mouse.move(v[0], v[1], { steps: 5 }); await page.waitForTimeout(500); }
      else if (k === 'drag') { c.drags++; await page.mouse.move(v[0], v[1], { steps: 3 }); await page.mouse.down(); await page.waitForTimeout(220); for (let q = 1; q <= 14; q++) { await page.mouse.move(v[0] + (v[2] - v[0]) * q / 14, v[1] + (v[3] - v[1]) * q / 14); await page.waitForTimeout(18); } await page.waitForTimeout(250); if (r[4] === 'look') await shot('held' + (++n)); await page.mouse.up(); await page.waitForTimeout(old ? 500 : 800); }
      else if (k === 'type') { const t = s.slice(5); c.keys += t.length; await page.keyboard.type(t, { delay: 12 }); await page.waitForTimeout(200); }
      else if (k === 'key') { c.keys++; await page.keyboard.press(r[0]); await page.waitForTimeout(400); }
      else if (k === 'wheel') { await page.mouse.move(v[0], v[1]); for (let q = 0; q < 5; q++) { await page.mouse.wheel(0, v[2] / 5); await page.waitForTimeout(40); } await page.waitForTimeout(500); }
      else if (k === 'wait') await page.waitForTimeout(v[0]);
      else if (k === 'look') { n++; if (!old) await shot(r[0] || 'look' + n); }
      else console.log('line ' + (i + 1) + ' is not a step: ' + s);
      if (k !== 'look') await pics();
      if (k !== 'look' && k !== 'wait') await mark(s);
    } catch (e) { console.log('line ' + (i + 1) + ' failed: ' + s + ' | ' + String(e.message || e).slice(0, 120)); }
  }
  if (process.env.TRACE) fs.writeFileSync(process.env.TRACE, JSON.stringify(tr));
  await shot('last'); fs.writeFileSync(path.join(OUT, 'farm.json'), JSON.stringify(await A.evaluate(() => window.__flow ? window.__flow.M() : null).catch(() => null)));
  console.log('so far: ' + c.clicks + ' clicks, ' + c.keys + ' keys, ' + c.drags + ' drags' + (S.errs.length ? ' | page errors: ' + S.errs.slice(0, 3).join(' | ') : '')); await S.close();
})();
