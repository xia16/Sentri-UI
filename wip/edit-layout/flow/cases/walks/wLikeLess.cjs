// Make this like another room: a second sensor that the other room does not have is taken down, and that is said (it went without a word when it had no code). Undo hangs it up again
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs'), { lib } = require(process.env.FLOW + '/tools/farmlib.cjs');
walk('wLikeLess', async (U) => { const L = lib(U); await L.empty(); const devs = () => U.peek(() => window.__flow.M().rooms.map((r) => (r.devices || []).length).join());
  await L.room(0, 0, 'Nursery 1', [['Nursery pen', 6], ['Nursery pen', 6]], { first: true }); await L.room(20, 0, 'Nursery 2', [['Nursery pen', 6], ['Nursery pen', 6]], {}); await L.fit();
  const hang = async (room, n) => { await U.tag(room, 'room', 1500); const s = (await U.state()).room; for (let i = 0; i < n; i++) { await U.press('Add device', 700); await U.tap('[data-fl="devk:temp"]', 700); const p = await U.pt(s.w / 2, s.l * (0.3 + 0.4 * i)); await U.at(p.x, p.y, 900); for (let k = 0; k < 4 && (await U.has('[data-panel]')); k++) await U.key('Escape', 600); const no = (await U.buttons()).find((t) => /^(No|Not now)$/.test(t)); if (no) await U.press(no, 600); } };
  await hang('Nursery 1', 1); await L.up(); await hang('Nursery 2', 2); const d0 = await devs(); U.ok(d0 === '1,2', 'one sensor in the first room, two in the second: ' + d0); await U.shot('two');
  if (!(await U.buttons()).some((t) => /^Make this like another room/.test(t))) await U.tap('[data-fl="rsz:open"]', 900); await U.press('Make this like another room', 1500); await U.tag('Nursery 1', 'room', 2000);
  const m = (await U.state()).msg || ''; U.ok(await devs() === '1,1', 'the second one is gone: ' + (await devs())); U.ok(/1 device was taken down/.test(JSON.stringify(m)), 'and it is said: ' + JSON.stringify(m)); await U.shot('said');
  await U.key('Meta+z', 900); U.ok(await devs() === '1,2', 'Undo: ' + (await devs()));
});
