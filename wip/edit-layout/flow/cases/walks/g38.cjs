// the chat is open: the line at the bottom and the bar with Cancel can be read to their end, and the zoom buttons can be pressed (38)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('g38', async (U) => {
  await U.farm(); await U.edit(); if (await U.find('Show chat')) await U.press('Show chat', 1600);
  const look = async (what) => {
    const q = await U.peek(() => {
      const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width }; }, f = window.__flow, map = R(f.renderer.domElement), ln = [...document.querySelectorAll('[data-guide] > div, [data-hint] > div, [data-hintbox]')].filter((e) => { const b = R(e); let q = e; while (q && q !== document.body) { if (+getComputedStyle(q).opacity < 0.3 || getComputedStyle(q).visibility === 'hidden') return false; q = q.parentElement; } return b.w > 20; });
      const zoom = ['Zoom out', 'Zoom in', 'Fit to the screen', 'More view'].map((t) => [t, document.querySelector('button[aria-label="' + t + '"]')]), cards = [...document.querySelectorAll('[data-panel]')].filter((e) => R(e).w > 50), cut = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
      return ln.map((e) => { const b = R(e); return { t: e.innerText.replace(/\s+/g, ' ').trim(), out: b.l < map.l || b.r > map.r || e.scrollWidth > e.clientWidth + 1, zoom: zoom.filter((z) => z[1] && cut(b, R(z[1]))).map((z) => z[0]), card: cards.some((c) => cut(b, R(c))) }; });
    });
    if (!q.length) { U.ok(false, what + ': there is a line'); return; } q.forEach((x) => U.ok(!x.out && !x.zoom.length && !x.card, what + ': "' + x.t + '"' + (x.out ? ' runs out of the map' : '') + (x.zoom.length ? ' lies on ' + x.zoom.join(', ') : '') + (x.card ? ' lies on the card' : ''))); await U.shot(what.replace(/\W+/g, '_'));
  };
  const zoom = async (what) => { const d = () => U.peek(() => window.__flow.cam.dist), a = await d(); await U.press('Zoom in', 1100); const b = await d(); U.ok(b < a - 0.5, what + ': Zoom in zooms (' + a.toFixed(1) + ' to ' + b.toFixed(1) + ')'); await U.press('Fit to the screen', 1300); U.ok(await d() > b + 0.5, what + ': Fit fits'); };
  await look('farm'); await U.press('Add room', 1100); await look('add room'); await U.key('Escape', 700);
  await U.press('Add zone', 1100); await look('add zone'); await U.key('Escape', 700);
  await U.tag('Gestation 2', 'room', 2000); await U.hover({ x: 1000, y: 700 }, 700); await look('room');
  await U.tag('A', 'lane', 1300); await look('lane'); await U.key('Escape', 900);
  await U.press('Add device', 900); await U.tap('[data-fl="devk:water"]', 900); await look('water'); await zoom('water'); await U.press('Cancel', 900); if (!(await U.find('Add door'))) await U.tag('Gestation 2', 'room', 2000);
  await U.press('Add door', 900); await look('door'); await zoom('door'); await U.press('Cancel', 800);
  // the menu of the zoom buttons is not covered either
  await U.tag('A', 'lane', 1300); await U.press('More view', 700); await U.shot('menu'); await U.press('Turn left', 1300); U.ok(Math.abs(await U.peek(() => window.__flow.cam.yaw)) > 0.5, 'Turn left in the menu turns');
  await U.press('Hide chat', 1500); await look('chat closed');
});
