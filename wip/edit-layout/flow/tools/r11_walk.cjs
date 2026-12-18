// the one screen as a farmer: Home -> Farm view -> Edit layout -> a zone -> a room -> lane -> pens -> edit the pens -> Done
const O = require('./one.cjs');
(async () => {
  const S = await O.open('walk'); const { page, shot, errs, app, close } = S;
  const A = app();
  const fps = () => A.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(Math.round(n / 2)); }; requestAnimationFrame(f); }));
  const btns = () => A.evaluate(() => [...document.querySelectorAll('[data-flow] [data-fl], [data-a], button')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.left > 70; }).map((e) => ((e.getAttribute('data-fl') || e.getAttribute('data-a') || '') + ':' + (e.textContent || '').trim().slice(0, 22))).filter((x) => x.length > 1).slice(0, 40).join(' | '));
  const ui = () => A.evaluate(() => { const f = window.__flow; if (!f) return 'no flow'; const u = f.ui(); return 'vm ' + u.vm + ' view ' + u.view + ' room ' + u.roomId + ' zone ' + u.zoneId + ' sel ' + JSON.stringify(f.FL && f.FL.sel); });
  const clickT = async (t) => { await A.getByText(t, { exact: true }).first().click({ timeout: 5000 }); await page.waitForTimeout(1200); };
  await page.waitForTimeout(1500); console.log('home fps', await fps());
  await clickT('Farm view'); await page.waitForTimeout(5000); console.log('view fps', await fps()); await shot('1_view');
  await clickT('Edit layout'); await page.waitForTimeout(2500); console.log('edit', await ui(), '| fps', await fps()); await shot('2_edit');
  console.log('BTN', await btns());
  // into Gestation: click its room label
  const lab = await A.evaluate(() => { const L = [...window.__flow.labels.values()].find((x) => x.kind === 'room' && /Gestation 2/.test(x.el.textContent || '')); if (!L) return null; const b = L.el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  console.log('label', JSON.stringify(lab));
  if (lab) { await page.mouse.click(lab.x, lab.y); await page.waitForTimeout(2500); console.log('after click', await ui()); await shot('3_click1'); }
  if (!(await A.evaluate(() => window.__flow.ui().view === 'room'))) { if (lab) { await page.mouse.click(lab.x, lab.y); await page.waitForTimeout(2500); } console.log('after click2', await ui()); await shot('3_click2'); }
  console.log('room fps', await fps());
  console.log('BTN', await btns());
  console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await close();
})();
