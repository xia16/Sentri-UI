// player.cjs: plays a list of steps, one a line, on an open console: the hand of cold.cjs (somebody who sees only pictures) and of tree.cjs (the walks that are kept).
// Steps, in pixels of the picture:
//   click X Y | double X Y | right X Y | hover X Y | drag X1 Y1 X2 Y2 [look] | type some text | key Enter | wheel X Y DY | wait MS | look [name] | # a note
//   fingers: tap X Y | press X Y (held) | swipe X1 Y1 X2 Y2 | pinch X Y FACTOR
exports.parse = (text) => String(text).split('\n').map((s) => s.trim());
exports.isStep = (s) => !!s && s[0] !== '#' && s !== '== seen';
exports.player = async (page, A, o) => {
  o = o || {}; const c = { clicks: 0, keys: 0, drags: 0 }, cdp = await page.context().newCDPSession(page), w = (ms) => page.waitForTimeout(ms);
  if (o.touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const fin = (type, ps) => cdp.send('Input.dispatchTouchEvent', { type: type, touchPoints: ps.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
  const pics = () => Promise.race([A.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n > 2 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); })).catch(() => 0), w(4000)]);
  // one step; quick: the old part of a walk, of which no pictures are made. `held` is called while a drag marked `look` is held
  const step = async (s, quick, held) => {
    const [k, ...r] = s.split(/\s+/), v = r.map(Number);
    if (k === 'click' || k === 'double') { c.clicks++; await page.mouse.move(v[0], v[1], { steps: 3 }); await page.mouse.down(); await w(90); await page.mouse.up(); if (k === 'double') { await page.mouse.down({ clickCount: 2 }); await w(60); await page.mouse.up({ clickCount: 2 }); } await w(quick ? 420 : 700); }
    else if (k === 'right') { c.clicks++; await page.mouse.click(v[0], v[1], { button: 'right' }); await w(600); }
    else if (k === 'hover') { await page.mouse.move(v[0], v[1], { steps: 5 }); await w(500); }
    else if (k === 'drag') { c.drags++; await page.mouse.move(v[0], v[1], { steps: 3 }); await page.mouse.down(); await w(220); for (let q = 1; q <= 14; q++) { await page.mouse.move(v[0] + (v[2] - v[0]) * q / 14, v[1] + (v[3] - v[1]) * q / 14); await w(18); } await w(250); if (r[4] === 'look' && held) await held(); await page.mouse.up(); await w(quick ? 500 : 800); }
    else if (k === 'type') { const t = s.slice(5); c.keys += t.length; await page.keyboard.type(t, { delay: 12 }); await w(200); }
    else if (k === 'key') { c.keys++; await page.keyboard.press(r[0]); await w(400); }
    else if (k === 'wheel') { await page.mouse.move(v[0], v[1]); for (let q = 0; q < 5; q++) { await page.mouse.wheel(0, v[2] / 5); await w(40); } await w(500); }
    else if (k === 'tap') { c.clicks++; await fin('touchStart', [v]); await w(90); await fin('touchEnd', []); await w(quick ? 450 : 800); }
    else if (k === 'press') { c.clicks++; await fin('touchStart', [v]); await w(900); await fin('touchEnd', []); await w(700); }
    else if (k === 'swipe') { c.drags++; await fin('touchStart', [v]); await w(180); for (let q = 1; q <= 14; q++) { await fin('touchMove', [[v[0] + (v[2] - v[0]) * q / 14, v[1] + (v[3] - v[1]) * q / 14]]); await w(22); } await w(200); await fin('touchEnd', []); await w(800); }
    else if (k === 'pinch') { c.drags++; const g = (d) => [[v[0] - d, v[1]], [v[0] + d, v[1]]], a = v[2] > 1 ? 40 : 40 / v[2], b = a * v[2]; await fin('touchStart', g(a)); for (let q = 1; q <= 14; q++) { await fin('touchMove', g(a + (b - a) * q / 14)); await w(22); } await fin('touchEnd', []); await w(800); }
    else if (k === 'wait') await w(v[0]);
    else if (k !== 'look') return false;
    if (k !== 'look') await pics();
    return true;
  };
  return { step: step, count: c, pics: pics };
};
