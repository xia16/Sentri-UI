// uL13.cjs (L13): a custom pen that was not saved when another page was opened is there again behind Custom pen; after Cancel the list comes as before
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
const P = require(process.env.FLOW + '/tools/pened.cjs');
walk('uL13', async (U) => {
  const open = async () => { await U.farm(); await U.edit(); await U.tag('Nursery 1', 'room', 2200); await U.tag('A', 'lane', 1200); await U.press('Add pens', 1200); await U.press('Custom pen', 1800); };
  await open(); await U.tap('[data-fl="np:pick:nurs"]', 1500); await P.set(U, 'edw', '2.2'); await U.tap('[data-fl-in="edname"]', 300); await U.type('Our weaner pen', 300); const s0 = JSON.stringify((await P.ed(U)).parts);
  await U.press('Home', 1800); await open(); const e = await P.ed(U); await U.shot('back'); U.ok(e && e.w === 220 && JSON.stringify(e.parts) === s0 && (await P.val(U, 'edname')) === 'Our weaner pen', 'it is there again: ' + (e && e.w) + ' cm wide, ' + (await P.val(U, 'edname')) + ', ' + (e && e.msg));
  await U.key('Meta+z', 700); U.ok((await P.ed(U)).w === 150, 'with its steps: Undo gives ' + (await P.ed(U)).w); await U.press('Cancel', 1800); await U.press('Custom pen', 1800); U.ok(await U.has('[data-fl="np:pick:nurs"]'), 'after Cancel the list to start from comes');
});
