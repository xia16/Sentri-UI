// Farm view with the keyboard alone: Tab comes to every tile and row that a click opens (devices, kinds of devices, kinds of pigs), Enter and Space do what a click does, and the focus stays where it was
process.env.DBG = '1';
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('wKeys', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U), K = U.page.keyboard, j = JSON.stringify, st = () => U.peek(() => { const f = window.__l3, O = f.ovS(), u = f.ui(), a = document.activeElement; return { r: u.view === 'room' ? u.roomId : u.view, z: u.zoneId || '', p: O.panel || '', dev: O.dev || '', kd: O.kd || '', vf: u.vf ? u.vf.id : '', lane: O.panel === 'lane' && O.lane ? O.lane.i : -1, psel: (u.psel || []).join(), sel: !!O.selecting, at: a && (a.getAttribute('data-a') || a.getAttribute('data-k') || '') }; });
  // Tab till one stands on what is asked for; -1: it is never reached
  const tab = async (re) => { for (let i = 0; i < 90; i++) { await K.press('Tab'); if (re.test(await U.peek(() => { const a = document.activeElement; return a ? (a.getAttribute('data-a') || a.getAttribute('data-k') || '') + '|' + (a.getAttribute('aria-label') || a.innerText || '').trim().replace(/\s+/g, ' ') : ''; }))) return i; } return -1; };
  const to = async (re, key, w) => { const n = await tab(re); U.ok(n >= 0, 'Tab comes to ' + w); if (n < 0) return false; if (key === 'Enter' && /tile|row/.test(w)) await U.shot(w.replace(/\W/g, '')); await K.press(key); await U.wait(1400); return true; };
  await U.farm(); let s;
  for (const key of ['Enter', 'Space']) {
    await to(/^zone\|Select Production/, key, 'the zone'); s = await st(); U.ok(s.z === 'z1' && s.r === 'farm', key + ' on a zone ' + j(s)); await V.up(); await U.key('Escape', 900);
    await to(/^devices\|/, key, 'Devices'); s = await st(); U.ok(s.p === 'devices' && s.at === 'devices', key + ' on Devices: the card opens and the focus stays ' + j(s));
    if (await to(/^kd:camera/, key, 'the tile of a kind')) { s = await st(); U.ok(s.kd === 'camera', key + ' on a kind of device ' + j(s)); } for (let i = 0; i < 3 && (await st()).p; i++) await U.key('Escape', 800);
    await to(/^pigspanel\|/, key, 'Pigs'); if (await to(/^kind:/, key, 'the row of a kind of pig')) { s = await st(); U.ok(!!s.vf && /^kind:/.test(s.at), key + ' on a kind of pig ' + j(s)); await K.press(key); await U.wait(900); s = await st(); U.ok(!s.vf, key + ' again: all are shown ' + j(s)); } for (let i = 0; i < 3 && (await st()).p; i++) await U.key('Escape', 800);
    await to(/^room\|Select Sick room/, key, 'the room'); s = await st(); U.ok(s.r === 'sick', key + ' on a room ' + j(s));
    await to(/^devices\|/, key, 'Devices in the room'); if (await to(/^dv:sick-heat/, key, 'the tile of a device')) { s = await st(); U.ok(s.dev === 'dv:sick-heat', key + ' on a device ' + j(s)); } for (let i = 0; i < 3 && (await st()).p; i++) await U.key('Escape', 800);
    await to(/^lane\|/, key, 'a lane'); s = await st(); U.ok(s.p === 'lane', key + ' on a lane ' + j(s)); await U.key('Escape', 900); await to(/^select\|/, key, 'Select'); s = await st(); U.ok(s.sel, key + ' on Select ' + j(s)); await U.key('Escape', 900); await V.up();
  }
  // after a click with the mouse Enter does not press the same thing once more
  await U.press('Devices', 1200); await U.press('Camera', 1200).catch(() => {}); s = await st(); await K.press('Enter'); await U.wait(900); U.ok(j(Object.assign(await st(), { at: '' })) === j(Object.assign(s, { at: '' })), 'after a click with the mouse Enter does nothing ' + j(await st()));
  U.ok(!U.errs.length, 'no errors');
});
