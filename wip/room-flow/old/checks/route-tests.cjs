// Run from round13 with /opt/homebrew/bin/node route-tests.cjs [width height].
// Exercise the shipped review page with touch events. Never seed interaction state.
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const {chromium} = require('./tools/playwright');

async function run() {
  const browser = await chromium.launch();
  try {
    const width = Number(process.argv[2] || 390), height = Number(process.argv[3] || 844);
    const page = await browser.newPage({viewport:{width,height}, offline:true, hasTouch:true, isMobile:true});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const room = page.locator('.rm-host');
    const state = () => room.evaluate(el => el.__st);
    const button = (act, arg) => room.locator('[data-act="'+act+'"]'+(arg===undefined?'':'[data-a="'+arg+'"]'));
    // Let the visual transitions and the same-position tap guard expire between steps.
    const tap = async (act, arg) => {
      await button(act,arg).tap();
      await page.waitForTimeout(560);
      assert.deepEqual(errors, [], 'page exception after '+act);
    };
    const selected = async expected => {
      assert.equal((await state()).open,expected);
      const selectedPen = button('stall',expected);
      assert.ok(await selectedPen.evaluate(el=>{
        const b=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
      }),expected+' obscured or off-screen');
    };
    const records = async () => {
      const {rec,added,fin,used,asks,req,fed} = await state();
      return {rec,added,fin,used,asks,req,fed};
    };
    const locate = async id => {
      const before=await state();
      await tap('lookup');
      await room.locator('[data-lookup]').fill(id);
      await tap('lookupGo',id);
      await selected(id);
      const after=await state();
      for(const field of ['room','task','view','kind','flip','added','rec','fin'])
        assert.deepEqual(after[field],before[field],field+' changed on lookup');
    };
    await page.goto(pathToFileURL(resolve(__dirname,'out/astra/see.html')).href+'#s1');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal((await state()).room,'s1');
    assert.equal(await button('next').count(),0);
    assert.equal(await button('back').count(),0);
    const before=await records();
    await tap('stall','A03');
    await selected('A03');
    await tap('next');
    await selected('A04');
    await tap('back');
    await selected('A03');
    assert.deepEqual(await records(),before);
    await tap('close');
    assert.equal((await state()).open,null);
    await tap('enter','heat');
    await locate('A05');
    assert.equal((await state()).view,'prod');
    assert.equal((await state()).task,'heat');
    await tap('lookup');
    await room.locator('[data-lookup]').fill('Z99');
    assert.equal(await button('lookupGo').count(),0);
    await room.locator('[role=dialog] [data-act=sheetX]').tap();
    await page.waitForTimeout(560);
    await selected('A05');
    assert.equal((await state()).task,'heat');
    assert.deepEqual(await records(),before);
    console.log('PASS selection, forward and back, search, cancelled lookup and task continuity');

    await tap('record');
    await tap('act','temp');
    assert.deepEqual((await state()).sheet.ss,['A05']);
    await tap('sheetBack');
    assert.equal((await state()).sheet.s,'A05');
    await tap('act','temp');
    for(const digit of '39.4') await button('key',digit).tap();
    await tap('save');
    const written=await state();
    assert.equal(written.sheet,null);
    assert.equal(written.open,'A05');
    assert.equal(written.added.A05.length,1);
    const observation=written.added.A05[0];
    assert.equal(observation.k,'temp');
    assert.match(observation.title,/39\.4/);
    if(await button('unsay').count()) await tap('unsay');
    else await tap('untick',observation.id);
    await selected('A05');
    const undone=await state();
    assert.equal(undone.added.A05?.length||0,0);
    assert.equal(undone.view,'prod');
    assert.equal(undone.task,'heat');
    assert.ok(await button('heat','in').isVisible());
    assert.ok(await button('heat','signs').isVisible());
    assert.ok(Object.values(undone.rec).every(r=>!Object.keys(r).length));
    console.log('PASS record, form back, correct pig, save, Undo and active task actions');

    await locate('A15');
    const baseline=await records();
    const end=async ()=>{
      await tap('next');
      assert.equal((await state()).end?.at,'A15');
    };
    await end();
    const previous=await button('back').boundingBox();
    // Inspect actual rendered turn frames without pausing the clock or forcing animation state.
    const turning = page.waitForFunction(()=>{
      const h=document.querySelector('.rm-host');
      const dot=h.querySelector('.rm-traveller');
      if(!dot)return false;
      const top=h.querySelector('.rm-hd').getBoundingClientRect().bottom;
      const bottom=h.querySelector('.rm-tools').getBoundingClientRect().top;
      const visible=el=>{
        const r=el.getBoundingClientRect();
        return r.top>=top && r.bottom<=bottom && r.left>=0 && r.right<=innerWidth;
      };
      return visible(dot)&&[...h.querySelectorAll('.rm-door')].some(el=>el.textContent.includes('Service 2')&&visible(el));
    },null,{timeout:3000});
    const choose=room.locator('.rm-rail [data-act=next], .rm-rail [data-act=go][data-a="lane:B"]');
    await Promise.all([turning, choose.tap()]);
    await page.waitForSelector('.rm-traveller',{state:'detached'});
    await selected('B15');
    const after=await button('back').boundingBox();
    assert.ok(Math.abs(previous.y-after.y)<2 && Math.abs(previous.x-after.x)<2,'step control moved');
    assert.equal((await state()).flip,true);
    await tap('next');
    await selected('B14');
    assert.deepEqual(await records(),baseline);
    assert.deepEqual(errors,[]);
    console.log('PASS lane turn with visible door, stable controls, correct facing and no extra records at '+width+'×'+height);
  }finally{await browser.close()}
}
run().catch(err=>{console.error(err.message.slice(0,950),err.stack.split('\n').filter(line=>line.includes('route-tests.cjs')).join(' '));process.exitCode=1});
