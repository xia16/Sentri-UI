// faults 49 and 54: Performance, Log, Note and the signs say nothing that the card of the same animal denies. Run with DBG=1
const { walk } = require(process.env.FLOW + '/tools/farmer.cjs');
walk('vg49', async (U) => {
  const V = require(process.env.FLOW + '/tools/viewhands.cjs')(U); let cur = '';
  const look = async (id, pen) => { if (cur !== id) { await V.up(); await V.room(id); cur = id; } await V.pen(pen); const o = { card: await V.txt(), tips: (await V.tips()).join(' | ') }; await U.shot(id + '_' + pen); await U.press('Performance', 800); o.perf = await V.txt(); await U.shot(id + '_' + pen + '_perf'); await U.press('Back', 700); await U.press('Log', 800); o.log = await V.txt(); await U.shot(id + '_' + pen + '_log'); o.dead = await U.peek(() => document.querySelectorAll('[data-zone="panel"] [data-a^="noop"]').length); await V.back(id); U.say(id, pen, o); U.ok(o.dead === 0, id + ' ' + pen + ': no control in the log that does nothing'); return o; };
  await U.farm();
  const boar = await look('g1', 'E1'); U.ok(/^Performance B501 Heat checks/.test(boar.perf) && !/parity|litter|born|arrow/i.test(boar.perf + boar.log), 'a boar has heat checks, no litters');
  const sow = await look('g2', 'B14'); U.ok(!/arrow|iglet/.test(sow.log) && /17 Aug.*Bre/.test(sow.log) && !/This litter/.test(sow.perf), 'a sow in pig, day 78: bred 17 Aug, no piglets'); U.ok(/Lame/.test(sow.log) && /Since Mon 2 Nov.*Day 2 of 5/.test(sow.tips) && /day 2/.test(sow.card), 'lame since yesterday, treated the second day');
  U.ok(sow.perf.includes((/Parity (\d)/.exec(sow.card) || [])[1] + ' litters'), 'as many litters as her parity');
  const slow = await look('fr2', 'A7'), n = +(/Piglets (\d+)/.exec(slow.card) || [])[1], q = /Alive now (\d+) Died after birth (\d+) Born dead (\d+)/.exec(slow.perf).slice(1).map(Number), born = +(/(\d+) born alive/.exec(slow.log) || [])[1];
  U.ok(q[0] === n && born === n + q[1], 'the piglets on the card, in Performance and in the log are the same: ' + [n, q, born].join(' / ')); U.ok(/Watch at the next feed/.test(slow.tips + slow.log), 'the note is hers');
  const off = await look('fr2', 'B12'); U.ok(!/slow to suckle|Note/.test(off.card + off.tips + off.log), 'the sow beside her has no such note'); U.ok(!/Since/.test(off.tips), 'the reason names the day, nothing else does');
  const dry = await look('fr4', 'A2'); U.ok(!/Note/.test(dry.card) && !/iglet|Farrowing (started|finished)|This litter/.test(dry.log + dry.perf) && /2 Nov.*Moved in/.test(dry.log), 'a sow that has not farrowed has no piglets');
  const b1 = await look('sick', 'B1'); U.ok(/day 1 Treat/.test(b1.card) && !/day 2/i.test(b1.card + b1.tips) && /Since Tue 3 Nov.*Day 1 of 5/.test(b1.tips), 'one count of days: ' + b1.tips); const c1 = await look('sick', 'C1'); U.ok(/day 3/.test(c1.card) && !/day 2/i.test(c1.card + c1.tips) && /Since Sun 1 Nov/.test(c1.tips), 'one count of days: ' + c1.tips);
});
