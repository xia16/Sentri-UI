// a step of Today: its rooms in walking order. todo: the passes of their own, in the order they are done; each has its own marks on the map.
// walk: the things of the room walk, done as you pass, all on one map. do: something is recorded at each of its pens (counted, done by its records).
// at: what its row in the pig's drawer says, where the map's short word is not enough. note: a pen to look at (looked at once it was opened). ask: a word for the whole room, no pens (ticked). The three rooms share one sample layout
const spotsOf = (keys, text) => Object.fromEntries(keys.map((k) => [k, text]));
// A feed change of the walk is a step of the feed curve, planned for the batch. A change made for one pig, off the curve, is an action; she is then
// monitored, and her row there says how far off the curve she is (more)
// how a thing is done: its steps, behind the "?" in the primer. why: the reason this pig or pen has it, said where it is done.
// about and goal: what the primer says under a thing's name: for which pigs and why, in a few words, and what to reach, as a value, where there is one
const HOW = { bf: { line: 'At the last rib, both sides', steps: ['Stand her square, on all four feet.', 'Probe at the last rib, 6 cm off the midline.', 'Measure both sides. Record the average.'] },
  feedc: { line: 'Set the feeder, run it once', steps: ['Set the feeder to the new amount.', 'Run it once and see that it drops.', 'It stays there until the next change.'] },
  feedp: { line: 'Per pig a day. Run it once', steps: ['Set the pen’s feeder to 3.0 kg per pig a day.', 'Run it once and see that it drops.', 'It stays there until the next change.'] },
  temp: { line: 'Rectal, hold until the beep', steps: ['Rectal, hold until the beep.', 'Over 39.5 °C is a fever: tell the manager.'] },
  monitor: { line: 'Worse than this: tell the manager', steps: ['Look at her against the note.', 'Worse than the note: tell the manager before you leave the room.'] },
  heat: { line: 'Stand-test with the boar', steps: ['Bring the boar to the front of her stall.', 'Press down on her back with both hands.', 'She stands still, ears up: in heat.', 'Restless or red, but she moves off: signs.'] },
  preg: { line: 'Scan from the right flank', steps: ['Scan from the right flank, above the udder.', 'Fluid sacs on the screen: pregnant.', 'Nothing after two tries: record her as empty.'] } };
const W = { bf: (keys) => ({ id: 'bf', kind: 'do', hue: 'measure', name: 'Backfat', icon: 'Measure', verb: 'Measure', said: '17 mm', form: true, how: HOW.bf, why: 'First litter: measured every week', about: 'First litter, weekly', goal: '16 to 18 mm', spots: spotsOf(keys, 'Backfat') }),
  feed: (keys, o = {}) => ({ id: 'feedc', kind: 'do', hue: 'routine', name: 'Feed change', icon: 'Feed', verb: 'Changed', said: 'Changed', form: false, how: o.how || HOW.feedc, at: o.at || 'Feed 3.0 to 3.5 kg', why: o.why || 'Thin-sow curve: day 4 after weaning', about: o.about || 'Thin-sow curve', goal: o.goal || '3.5 kg a day', lines: o.lines, per: o.per, spots: { ...spotsOf(keys, o.spot || '3.0 to 3.5 kg'), ...(o.spots || {}) } }),
  temp: (keys) => ({ id: 'temp', kind: 'do', hue: 'health', name: 'Temperature', icon: 'Temp', verb: 'Measure', said: '38.6 °C', form: true, how: HOW.temp, why: 'Off feed for 2 days', about: 'Off feed 2 days', goal: 'under 39.5 °C', spots: spotsOf(keys, 'Temperature') }),
  monitor: (spots, more = {}) => ({ id: 'monitor', kind: 'note', hue: 'health', name: 'Monitor', icon: 'Eye', how: HOW.monitor, more, about: [...new Set(Object.values(spots).map((x) => x.split(' · ')[0]))].map((x, i) => (i ? x.toLowerCase() : x)).join(', '), spots }),
  ask: (id, from, when, note) => ({ id, kind: 'ask', hue: 'plain', name: 'Ask', icon: 'Note', from, when, note, spots: {} }),
  plan: (id, when, note) => ({ id, kind: 'ask', sys: true, hue: 'routine', name: 'Feed plan', icon: 'Feed', from: 'Feed plan', when, note, spots: {} }) };
const ASK1 = W.ask('water', 'M. Jansen', 'Yesterday 16:40', 'Check every drinker in lanes C and D. Two were dripping yesterday. Tag any that still leak so maintenance can find them.');
const PLAN1 = W.plan('plan1', 'Today', 'Batch 35 goes to 2.5 kg a day from today. Feed curve, day 28.');
const ASK2 = W.ask('ask2', 'M. Jansen', 'Today 06:10', 'Leave the lights on in lane A. The electrician comes at nine.');
// the earlier rounds of this heat check (it runs twice a day for three days), and the days still to come
const HEAT_LOG = [{ day: 'Wed', part: 'morning', at: '08:10', n: 4, by: 'G.H', tags: ['0431', '1187', '2096', '3350'] }, { day: 'Wed', part: 'afternoon', at: '14:20', n: 2, by: 'G.H', tags: ['0718', '4402'] }];
// when the sows of this check are expected in heat, by its days (from their weaning and last heat dates); together they are its target. The rounds still to come after this one
// what a pass says under its name in the room's list: what to expect of it here
const HEAT_DAYS = [{ day: 'Wed', exp: 4 }, { day: 'Thu', exp: 6, now: true }, { day: 'Fri', exp: 2, next: true }], HEAT_LEFT = 3;
const STEP = { n: 2, title: 'Check heat, then walk', rooms: [
  { name: 'Service 1', batch: 'Batch 37', todo: ['heat'], walk: [W.bf(['C05', 'C08', 'C10', 'D05', 'D07']), W.feed(['C04', 'C05', 'D05']), W.monitor({ C08: 'Thin · day 3', D04: 'Off feed · day 1', 'B03:2': 'Lame · day 2' }, { C08: '+15% · 5 days left' }), ASK1] },
  { name: 'Gestation 1', batch: 'Batch 35', todo: ['preg'], walk: [W.monitor({ C11: 'Thin · day 2', D05: 'Lame · day 4' }), PLAN1, ASK2] },
  { name: 'Gestation 2', batch: 'Batch 34', todo: [], walk: [W.temp(['D09']), W.feed(['A01', 'A03'], { how: HOW.feedp, spot: '2.5 to 3.0 kg', spots: { A03: '3.0 to 3.5 kg' }, at: 'Feed 2.5 to 3.0 kg a pig', why: 'Batch 34 · curve day 85', about: 'Batch 34, day 85', goal: '3.0 kg a pig',
      lines: [{ about: 'Batch 34, day 85', goal: '3.0 kg a pig' }, { about: 'Batch 33, day 100', goal: '3.5 kg a pig' }], per: { A03: { at: 'Feed 3.0 to 3.5 kg a pig', why: 'Batch 33 · curve day 100' } } }), W.monitor({ C02: 'Lame · day 1', D09: 'Off feed · day 2', D12: 'Thin · day 5' })] } ] };
// a room with more than the usual (start token "many"): the list scrolls
const STEP_MANY = { todo: ['heat', 'preg', 'treat', 'move'], walk: [W.bf(['C05', 'C08', 'C10', 'D05', 'D07']), W.feed(['C04', 'C05', 'D05']), W.temp(['C03', 'D08']), W.monitor({ C08: 'Thin · day 3', D04: 'Off feed · day 1', 'B03:2': 'Lame · day 2' }, { C08: '+15% · 5 days left' }), ASK1, ASK2] };
