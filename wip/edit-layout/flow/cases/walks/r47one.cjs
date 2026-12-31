// Change on one pen out of a group: another kind of pen, or a space, in the place of that pen only; the pens beside it stay. The card of one pen and of a whole group have the same rows on the same edges. (round 47)
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('r47one', async (U) => {
  const lane = (i) => U.peek((k) => { const f = window.__flow, r = f.flRoom(), row = (r.lanes || []).concat(r.ends || [])[k], tm = f.tmap(); return row.runs.map((u) => (tm[u.type].space ? 'space' : tm[u.type].name) + ' ' + u.n + (u.pattern && u.pattern !== 'same' ? 'm' : '')).join(' + '); }, i);
  const pick = async (i, run, j) => { for (let q = 0; q < 2; q++) { const m = await U.peek((a) => { const f = window.__flow, p = f.Dv().room[f.flRoom().id].pens.filter((x) => x.lane === a[0] && x.run === a[1])[a[2]]; return p && [p.u - p.su * 0.2, p.v]; }, [i, run, j]); const w = await U.pt(m[0], m[1]); await U.at(w.x, w.y, 900); if (await U.peek(() => window.__flow.flOne()) != null) return; } };
  const swap = async (name) => { await U.tap('[data-fl^="swap"]', 900); await U.press(name, 1300); };
  const undo = async (i, was, w) => { await U.press('Undo', 900); for (let q = 0; q < 2 && (await lane(i)) !== was; q++) await U.press('Undo', 900); U.ok((await lane(i)) === was, w + ', Undo: as before, ' + (await lane(i))); };
  await U.farm(); await U.edit(); await U.tag('Gestation 1', 'room', 2200); const a = await lane(1); U.say(a);
  await pick(1, 0, 12); let t = await U.panel(); U.ok(/Only pen B13/.test(t) && /Edit pen/.test(t) && /Delete pen/.test(t) && !/Put a space/.test(t), 'one pen picked: ' + t.slice(0, 90)); await U.shot('one');
  await swap('Boar pen'); U.ok(/^Gestation stall 12 \+ Boar pen 1 \+ Gestation stall 37$/.test(await lane(1)), 'a boar pen in the place of B13: ' + (await lane(1))); t = await U.peek(() => window.__flow.FL.msg); U.ok(/in the place of pen B13/.test(t), t); await U.shot('boar');
  // the last of the pens before it becomes one of its kind too: they are one group
  await pick(1, 0, 11); await swap('Boar pen'); U.ok(/^Gestation stall 11 \+ Boar pen 2 \+ Gestation stall 37$/.test(await lane(1)), 'the next one as well, they join: ' + (await lane(1))); await U.press('Undo', 900); await undo(1, a, 'two steps');
  // a narrower kind: as many as stand on its floor
  await pick(1, 0, 12); await swap('Boar pen'); await swap('Gestation stall'); U.ok(/^Gestation stall 53$/.test(await lane(1)), 'the boar pen a stall again, as many as stand there: ' + (await lane(1))); for (let i = 0; i < 4 && (await lane(1)) !== a; i++) await U.press('Undo', 900); U.ok((await lane(1)) === a, 'as before');
  // a space from the same list; not offered for many pens at once
  await pick(1, 0, 12); await U.tap('[data-fl^="swap"]', 900); await U.press('A space', 1300); U.ok(/^Gestation stall 12 \+ space 1 \+ Gestation stall 37$/.test(await lane(1)), 'a space in the place of B13: ' + (await lane(1))); await U.key('Enter', 600); await undo(1, a, 'the space');
  for (let i = 0; i < 3 && (await U.peek(() => !!window.__flow.FL.sel)); i++) await U.key('Escape', 700); await U.tag('B', 'lane', 900); await U.tap('[data-fl^="swap"]', 900); U.ok(!(await U.has('[data-fl^="onestore"]')), 'for fifty pens at once no space'); await U.key('Escape', 700);
  // every row of the group ends on one edge and begins on one edge
  for (const many of [false, true]) {
    if (many) { await U.tag('B', 'lane', 900).catch(() => {}); await U.press('Add pens', 900); await U.press('Boars and gilts', 500).catch(() => {}); await U.press('Boar pen', 1600); await U.tap('[data-fl="exact:group"]', 700); }
    const e = await U.peek(() => { const p = document.querySelector('[data-grow] [data-fl^="nplus"]').closest('[data-grow]'), R = (x) => x.getBoundingClientRect(), svg = p.querySelector('[data-fl="exact:group"] svg'), chg = p.querySelector('[data-fl^="swap"] svg:last-of-type'); const r = [R(p.querySelector('[data-fl^="nplus"]')).right, R(svg).right, R(chg).right, R(p.querySelector('[data-fl^="delrun"]')).right].concat([...p.querySelectorAll('[data-fl-in^="pz:"]')].map((x) => R(x).right)), l = [R(p.querySelector('[data-fl^="swap"]')).left, R(p.querySelector('[data-fl="exact:group"] span')).left, R(p.querySelector('[data-fl^="ed:edit"]')).left]; return { r: r.map(Math.round), l: l.map(Math.round), cut: [...p.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent) }; });
    U.ok(Math.max(...e.r) - Math.min(...e.r) <= 3, 'one right edge: ' + e.r); U.ok(Math.max(...e.l) - Math.min(...e.l) <= 1, 'one left edge: ' + e.l); U.ok(!e.cut.length, 'no button is cut: ' + e.cut); await U.shot('edges' + many);
  }
  for (let i = 0; i < 4 && (await U.peek(() => window.__flow.ui().view)) === 'room'; i++) await U.key('Escape', 700);
  // pens in pairs: one of them becomes another kind, the others keep standing in pairs
  await U.tag('Nursery 2', 'room', 2200); await U.tag('A', 'lane', 900); await U.press('In pairs', 1000); const n = await lane(0); U.say(n); for (let i = 0; i < 3 && (await U.peek(() => !!window.__flow.FL.sel)); i++) await U.key('Escape', 700);
  await pick(0, 0, 5); await swap('Sick pen, large').catch(async () => { await U.shot('no_sick'); }); const m = await lane(0); U.ok(/^(\S+ \S+) 5m \+ Sick pen, large 1 \+ \1 20m$/.test(m), 'one of a row in pairs: ' + m); await U.shot('pairs'); await undo(0, n, 'in pairs');
  U.ok(!U.errs.length, 'no errors ' + U.errs.join(' | ').slice(0, 200));
});
