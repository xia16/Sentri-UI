// the board as the canvas runs it: tap through one flow in three of its phones
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root=process.env.SENTRI_ROOT || decodeURIComponent(new URL('../../../', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,'$1'); const { playwright } = await import(pathToFileURL(path.join(root,'scripts/playwright-path.mjs')).href);
const here=path.dirname(process.argv[1]); const b=await playwright().chromium.launch(); const pg=await b.newPage({viewport:{width:1900,height:1200}});
const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(pathToFileURL(path.join(here,'HomeStepRoom13.dc.html')).href); await pg.waitForTimeout(3500);
const hosts = pg.locator('.hf-host'); const n = await hosts.count(); const say = [];
const tap = async (h, sel) => { await h.scrollIntoViewIfNeeded(); const box = await h.evaluate((host, q) => { const el = [...host.querySelectorAll(q)].find((e) => !e.closest('.away')); if (!el) return null; const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!top && (top === el || el.contains(top)) }; }, sel); if (!box) throw new Error('no ' + sel); if (!box.hit) say.push('COVERED: ' + sel); await pg.mouse.click(box.x, box.y); await pg.waitForTimeout(650); };
const txt = async (h, sel) => (await h.evaluate((host, q) => { const el = [...host.querySelectorAll(q)].find((e) => !e.closest('.away')); return el ? el.innerText : '—'; }, sel)).replace(/\s+/g, ' ').slice(0, 90);
// phone 5: walk card -> the primer -> a thing: how it is done -> back -> close -> finish
let h = hosts.nth(4); await tap(h, '[data-act="jmore"]'); say.push('5 primer: ' + await txt(h, '.pr-box')); await tap(h, '.pr-thing[data-a="bf"]'); say.push('5 how: ' + await txt(h, '.sx-steps')); await tap(h, '[data-act="subback"]'); say.push('5 primer back: ' + await txt(h, '.pr-box')); await tap(h, '.jh-x[data-act="less"]'); await tap(h, '[data-act="finish"]'); say.push('5 finished: ' + await txt(h, '.rc-box'));
// phone 6: drawer -> the Backfat row (its form) -> tick feed -> untick -> tick -> next
h = hosts.nth(5); await tap(h, '[data-act="wdo"][data-a="bf"]'); say.push('6 recorded: ' + await txt(h, '.wk-rows')); await tap(h, '[data-act="wdo"][data-a="feedc"]'); say.push('6 ticked: ' + (await h.locator('.wk-ck.on').count())); await tap(h, '[data-act="wdo"][data-a="feedc"]'); say.push('6 unticked: ' + (await h.locator('.wk-ck.on').count())); await tap(h, '[data-act="wdo"][data-a="feedc"]'); await tap(h, '.u-steps.low [data-act="next"]'); say.push('6 next: ' + await txt(h, '.u-who'));
// phone 13: heat card -> overview -> ? -> back -> end row -> back -> close -> finish
h = hosts.nth(12); await tap(h, '[data-act="jmore"]'); say.push('13 open: ' + await txt(h, '.hp')); await tap(h, '.jh-q'); say.push('13 how: ' + await txt(h, '.sx-steps')); await tap(h, '[data-act="subback"]'); await tap(h, '[data-a="end"]'); say.push('13 end: ' + await txt(h, '.sx-p')); await tap(h, '[data-act="subback"]'); await tap(h, '.jh-x[data-act="less"]'); await tap(h, '[data-act="finish"]'); say.push('13 finished: ' + await txt(h, '.rc-list'));
// phone 14: a sow of the check -> answer -> next
h = hosts.nth(13); say.push('14 at: ' + await txt(h, '.u-ctx') + ' | ' + await txt(h, '.u-who')); await tap(h, '[data-act="answer"]'); await tap(h, '.u-steps.low [data-act="next"]'); say.push('14 next: ' + await txt(h, '.u-who'));
// phone 19: the pen -> tick -> next. phone 20: another pass, the row into its form
h = hosts.nth(18); await tap(h, '[data-act="wdo"]'); say.push('19 ticked: ' + (await h.locator('.wk-ck.on').count())); await tap(h, '.u-steps.low [data-act="next"]'); say.push('19 next: ' + await txt(h, '.u-who'));
h = hosts.nth(19); await tap(h, '[data-act="tdo"]'); say.push('20 recorded: ' + await txt(h, '.wk-rows'));
console.log(n + ' hosts'); say.forEach((s) => console.log(s)); console.log(errs.length ? errs.join(' | ') : 'no page errors'); await b.close();
