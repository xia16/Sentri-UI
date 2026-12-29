// round 38, B2: the number of pigs per pen goes to 3000 in the lane's card as in the pen editor, typed and with the plus
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('tB2', async (U) => { const v = () => U.peek(() => { const e = document.querySelector('[data-fl-in="pp:0"]'); return e ? e.value : null; }), set = async (t) => { await U.tap('[data-fl-in="pp:0"]', 300); await U.key('Meta+a', 80); await U.type(t); await U.key('Enter', 900); };
  await U.farm(); await U.edit(); await U.tag('Sick room', 'room', 1800); await U.tag('B', 'lane', 1000); await set('1200'); U.ok((await v()) === '1200', 'typed 1200: ' + (await v())); await U.tap('[data-fl="ppn:0:+"]', 900); U.ok((await v()) === '1201', 'plus: ' + (await v()));
  await set('99999'); U.ok((await v()) === '1201', 'too many is refused, the old number stands: ' + (await v())); await set('3000'); await U.tap('[data-fl="ppn:0:+"]', 900); U.ok((await v()) === '3000', 'plus stops there'); await U.shot('end'); for (let i = 0; i < 4 && (await v()) !== '1200'; i++) await U.key('Meta+z', 700); U.ok((await v()) === '1200', 'Undo goes back');
});
