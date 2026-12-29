// round 38, A46: the first Esc in a number field of the pen editor drops what was typed and leaves the pen open, as in the room; the next one is Done as before
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), H = require(process.env.FLOW + '/tools/pened.cjs');
walk('tA46', async (U) => {
  await H.open(U, 'Sick room', 'A'); const e0 = await H.ed(U); await U.tap('[data-fl="ed:exact"]', 900); const w0 = await H.val(U, 'edw'); await U.tap('[data-fl-in="edw"]', 500); await U.key('Meta+a', 80); await U.type('3', 400); await U.key('Escape', 1200); let e = await H.ed(U);
  U.ok(e && e.w === e0.w && (await H.val(U, 'edw')) === w0, 'Esc in the width: the pen stays open at its old size, the field says ' + w0); await U.shot('esc');
  if (!e) return; const p0 = await H.val(U, 'edper'); await U.tap('[data-fl-in="edper"]', 400); await U.key('Meta+a', 80); await U.type('88', 300); await U.key('Escape', 900); U.ok((await H.ed(U)) && (await H.val(U, 'edper')) === p0, 'the same with the number of pigs');
  await H.set(U, 'edw', '3.2'); U.ok((await H.ed(U)).w === 320, 'Enter still sets it'); await U.key('Escape', 1500); U.ok(!(await H.ed(U)) || /Apply|Change/.test(await U.peek(() => document.querySelector('[data-flow]').innerText)), 'Esc with no field is Done as before'); await U.shot('done');
});
