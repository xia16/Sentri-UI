// C27: the line under 'Turn all pens around' goes by what most of the pens of the lane are, whichever group stands first
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('uC27', async (U) => { await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room'); await U.tag('B', 'lane', 1200); const say = async () => (/Now (heads|gates|troughs) to [^A-Z]*(lane [A-Z]|the wall|the walkway)/.exec(await U.panel()) || [''])[0], w0 = await say(); U.ok(/^Now heads/.test(w0), w0);
 await U.press('Add pens', 900); await U.press('Boars and gilts', 500).catch(() => {}); await U.press('Boar pen', 1800); const g = async (i) => U.locBox(U.A.locator('[data-grip]').nth(i)), b = await g(1), a = await g(0); await U.drag({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, { x: a.x + a.width / 2, y: a.y - 2 }, { ms: 1500 }); await U.shot('boarfirst');
 U.ok(/Boar/.test((await U.state()).room.lanes[1].split(',')[0]), 'the boar pen stands first'); U.ok(await say() === w0, 'the line stays: ' + (await say())); await U.press('Turn all 51 pens around', 1500); U.ok(/^Now heads to/.test(await say()) && (await say()) !== w0, 'turned: ' + (await say()));
});
