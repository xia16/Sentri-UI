// Build Home.html first, then run node progress-check.cjs. No server or farm connection.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.SENTRI_PLAYWRIGHT||'playwright');

async function check(browser) {
  const page = await browser.newPage({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true,
    reducedMotion:'reduce', offline:true
  });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const phone = page.locator('#phone');
  const control = key => phone.locator('button[data-go="' + key + '"]:visible').first();
  async function tap(...keys) {
    for (const key of keys) {
      await control(key).tap();
      assert.deepEqual(errors, [], 'script error after ' + key + ': ' + errors.join(', '));
    }
  }
  const card = phone.locator('.roomDock');
  const text = async element => (await element.innerText()).replace(/\s+/g, ' ').trim();
  async function open(day) {
    const url = pathToFileURL(resolve(__dirname, 'Home.html'));
    url.searchParams.set('day', day);
    url.searchParams.set('room', 'S2');
    await page.goto(url.href);
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    assert.match(await text(card), /Service 2/i);
  }
  async function morningDetail(checked) {
    await tap('detail:0');
    await control('taskBack').waitFor();
    const body = await text(phone);
    assert.match(body, /Return check/i);
    assert.match(body, /B46/);
    assert.match(body, /day 3\s*(?:of|\/)\s*7/i);
    assert.match(body, /morning|\bAM\b/i);
    assert.match(body, new RegExp('\\b' + checked + '\\s*(?:of|/)\\s*6\\b', 'i'));
    assert.match(body, /Service 2|\bS2\b/);
    assert.match(body, /Gestation 3|\bG3\b/);
  }
  const localCount = () => page.evaluate(() => progressOf(visitBy('S2-0900').jobs[0]));
  const otherWork = () => page.evaluate(() => ({
    scans:visitBy('S2-0900').jobs.find(j => j.kind === 'preg'),
    walk:visitBy('S2-0900').walk,
    laterWalk:visitBy('S2-1545').walk,
    otherBatch:visitBy('G1-1100').jobs.find(j => j.kind === 'return' && j.batch === 'B47')
  }));

  // Same pen codes recur in G3. Each room owns its own answers.
  await open('return');
  assert.equal(await localCount(), 2);
  const independent = await otherWork();
  assert.ok(independent.scans && independent.walk && independent.laterWalk && independent.otherBatch);
  await morningDetail(2);
  await tap('startHere');
  assert.equal(await page.evaluate(() => ui.inside.pen), 'A03');
  assert.match(await text(phone.locator('.prodTitle')), /A03/);
  await tap('answer:0', 'continueTask', 'answer:0', 'finishTask', 'endTask', 'farm');
  assert.equal(await localCount(), 4);
  assert.deepEqual(await otherWork(), independent);
  assert.match(await text(card), /Pregnancy check/i);
  assert.match(await text(control('detail:0')), /15:45/, 'the return row itself needs the next check time');
  await morningDetail(4);
  await tap('taskBack');
  assert.match(await text(card), /Service 2/i);
  console.log('PASS room progress, across-room total, resume, local finish and next check');

  // Cancelling is inert. Ending a series can retire work without creating animal results.
  await open('return');
  await morningDetail(2);
  const visits = () => page.evaluate(() => P.visits);
  const before = await visits();
  await tap('endReview');
  await control('endSeries').waitFor();
  await tap('dismiss');
  assert.equal(await control('endSeries').isVisible(), false);
  assert.deepEqual(await visits(), before, 'cancel changed the plan');
  await tap('endReview', 'endSeries');
  assert.equal(await localCount(), 2, 'ended task must not report skipped checks as done');
  const series = await page.evaluate(() => {
    const there = visitBy('G3-1120').jobs.find(j => j.batch === 'B46' && j.kind === 'return');
    return {
      here:visitBy('S2-0900').jobs[0].results,
      there:there.results, checkedThere:progressOf(there),
      open:['S2','G3'].some(code => activeAt(code,everyone).production.some(j =>
        j.kind === 'return' && j.batch === 'B46'))
    };
  });
  assert.deepEqual(series, {here:{A01:'No return', A02:'No return'},there:{},checkedThere:0,open:false});
  assert.deepEqual(await otherWork(), independent, 'end leaked into walks, scans or another batch');
  console.log('PASS cancel, end across rooms, preserved results, other batches and both walks');

  await open('late');
  assert.match(await text(card), /15:45/);
  await tap('scenes', 'advance:15:45', 'room:S2');
  assert.match(await text(card), /Return check/i);
  const afternoon = await page.evaluate(() => {
    const v = currentVisit('S2');
    const job = v.jobs.find(j => j.kind === 'return' && j.batch === 'B46');
    return {time:v.time, checked:progressOf(job), results:job.results, open:!job.done, walk:!!v.walk};
  });
  assert.deepEqual(afternoon,{time:'15:45', checked:0, results:{}, open:true, walk:true});
  assert.deepEqual(errors, []);
  console.log('PASS next occurrence opens independently at 15:45 with fresh results');
}

(async () => {
  const browser = await chromium.launch();
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
