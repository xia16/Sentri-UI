// Farm view: every room has a tag, and a room with urgent pigs shows how many in red, however short its tag gets (44, 45). Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg44_45', async (U) => {
  await U.farm(); await U.wait(900);
  const rooms = await U.peek(() => { const c = window.__l3; return c.M().rooms.map((r) => ({ id: r.id, name: r.name, urgent: ((c.IP.room[r.id] || {}).urgent) || 0 })); });
  const look = async (where) => {
    const tags = await U.tags('room'), none = rooms.filter((r) => !tags.some((t) => t.room === r.id)).map((r) => r.name), mute = rooms.filter((r) => r.urgent && !tags.some((t) => t.room === r.id && t.text.indexOf('! ' + r.urgent) >= 0)).map((r) => r.name);
    U.ok(!none.length, where + ': every room has a tag (without: ' + (none.join(', ') || 'none') + ')'); U.ok(!mute.length, where + ': the urgent rooms say so (silent: ' + (mute.join(', ') || 'none') + ')'); await U.shot(where.replace(/\W+/g, '_'));
  };
  U.ok(rooms.filter((r) => r.urgent).length >= 3, 'there are rooms with urgent pigs');
  const chat = await U.find('Hide chat'); if (!chat) await U.press('Show chat', 1500);
  await look('chat open 3D'); await U.press('Plan', 1600); await look('chat open Plan'); await U.press('3D', 1500);
  await U.press('Pigs', 1800); await look('chat open Pigs card'); await U.press('Pigs', 1500);
  await U.press('Select', 1700); await look('chat open Select'); await U.press('Cancel', 1500);
  await U.press('Hide chat', 1600); await look('chat closed 3D'); await U.press('Plan', 1600); await look('chat closed Plan');
});
