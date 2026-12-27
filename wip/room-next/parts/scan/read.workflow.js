export const meta = {
  name: 'blind-reading',
  description: 'Fresh readers say what each screen means from the picture alone, judges compare with the truth',
  phases: [{ title: 'Read', detail: 'every view by two readers who know the farm but not the app' }, { title: 'Judge', detail: 'readings against the truth, view by view' }],
}
const { dir, truth, n, ids, readers = 6 } = args
const all = ids && ids.length ? ids : Array.from({ length: n }, (_, i) => 'v' + String(i + 1).padStart(2, '0'))
const half = Math.max(1, Math.floor(readers / 2)), N = all.length
const gcd = (a, b) => (b ? gcd(b, a % b) : a); let step = 7; while (gcd(step, N) !== 1) step++
const A = Array.from({ length: half }, (_, k) => all.filter((_, i) => i % half === k))
const perm = all.map((_, i) => all[(i * step + 3) % N]), size = Math.ceil(N / half), B = Array.from({ length: half }, (_, k) => perm.slice(k * size, (k + 1) * size)).filter((l) => l.length)
const READ = { type: 'object', required: ['views'], properties: { views: { type: 'array', items: { type: 'object', required: ['id', 'screen', 'state', 'next', 'parts', 'confusing'], properties: { id: { type: 'string' }, screen: { type: 'string', description: 'which screen is this, where am I' }, state: { type: 'string', description: 'what is going on here, in one or two sentences' }, next: { type: 'string', description: 'what would I do next and which key do I tap' }, parts: { type: 'array', items: { type: 'object', required: ['what', 'means', 'sure'], properties: { what: { type: 'string' }, means: { type: 'string' }, sure: { type: 'boolean' } } } }, confusing: { type: 'array', items: { type: 'object', required: ['what', 'why'], properties: { what: { type: 'string' }, why: { type: 'string' } } } } } } } } }
const reader = (l, name) => agent(`You are a worker on a pig farm with sows. You have done this job for three years and know the trade: weaned, in heat, bred, second mating, semen doses with codes, return to heat, pregnancy check with a scanner, parity, batches, farrowing, fostering, iron and tails, gilts, off feed, lame. You use an ordinary phone and ordinary apps every day.
Today somebody hands you a phone with an app you have never seen. Nobody explains anything. You see pictures of its screens, one after the other, in a mixed order. Between two pictures time may have passed and you may be in another room.

The pictures are ${dir}/<id>.png. Yours, in this order: ${l.join(', ')}.

Look at them ONE BY ONE in this order with the Read tool (open a few per call to be quick, but answer for each one on its own). Do not open any other file or folder, do not search the project: you only have the pictures. What you learned from earlier pictures you may use, like anybody who gets used to an app.

For each picture scan it as you would standing in a barn: a few seconds. Then write down
- screen: which screen this is and where you are
- state: what is going on
- next: what you would do now, and with which key
- parts: every different thing on the screen and what it means to you: the headline, each kind of sign, each colour or frame, each number, each key, each abbreviation. One line per kind of thing (if ten pens look the same, say it once). 8 to 16 lines. "sure" is true only if you would bet on it. If you guess, write the guess and set sure to false.
- confusing: only real confusion. Something counts when you cannot say what it is, what it means or what a tap on it does; or when two things on the screen seem to contradict each other; or when you could take it for something else. It does NOT count that you would like it different, larger, prettier, or that you wish for more information. An empty list is a good answer when all is clear. Do not be polite and do not hunt for faults either: be exact.

Write short, plain sentences. Return one entry for every picture, ${l.length} in all.`, { label: name, phase: 'Read', schema: READ })
phase('Read')
const got = (await parallel([...A.map((l, i) => () => reader(l, 'reader A' + (i + 1)).then((r) => ({ s: 'A', r }))), ...B.map((l, i) => () => reader(l, 'reader B' + (i + 1)).then((r) => ({ s: 'B', r })))])).filter(Boolean)
const by = {}; got.forEach(({ s, r }) => (r ? r.views : []).forEach((v) => { (by[v.id] = by[v.id] || {})[s] = v }))
const missing = all.filter((id) => !by[id] || !by[id].A || !by[id].B); if (missing.length) log('Read by fewer than two: ' + missing.join(', '))
phase('Judge')
const J = Math.min(3, Math.ceil(N / 12)), VERD = { type: 'object', required: ['views'], properties: { views: { type: 'array', items: { type: 'object', required: ['id', 'problems', 'ignored'], properties: { id: { type: 'string' }, problems: { type: 'array', items: { type: 'object', required: ['reader', 'kind', 'what', 'said', 'truth'], properties: { reader: { enum: ['A', 'B'] }, kind: { enum: ['misread', 'unsure', 'contradiction'] }, what: { type: 'string', description: 'the thing on the screen, in the same few words every time it comes back' }, said: { type: 'string' }, truth: { type: 'string' } } } }, ignored: { type: 'array', items: { type: 'object', required: ['what', 'why'], properties: { what: { type: 'string' }, why: { type: 'string' } } } } } } } } }
const verdicts = (await parallel(Array.from({ length: J }, (_, k) => all.filter((_, i) => i % J === k)).map((l, k) => () => agent(`You judge how clear the screens of a farm app are. Two workers who had never seen the app read each picture, reader A and reader B. You know the truth.

First read the truth: ${truth}. Then for each view below look at the picture ${dir}/<id>.png and compare both readings with it.

A problem is
- misread: the reader gave something a meaning it does not have, or would tap the wrong key for what is wanted here. Judge the meaning, not the words: "still to do" for "open" is right.
- unsure: the reader set sure to false or listed it as confusing, about a thing of the app that this screen should make clear, even if the guess was right.
- contradiction: the reader saw two things on the screen that do not go together.
Not a problem, put it into ignored with a short reason: things of the phone itself (clock, battery, signal bars); wishes and taste; facts of the farm no screen could tell; a detail that was simply not mentioned; a reading that is right but less exact than the truth; an unsure mark on something the same reader explains rightly and that changes nothing for the work (say so).
Be strict and even: in doubt it is a problem. Do not soften because the app looks good, do not add confusions of your own that neither reader had. Name the same thing with the same words in every view, so that it can be counted.

Return one entry for each of these ${l.length} views, also when it has no problem: ${l.join(', ')}.

The readings:
${JSON.stringify(l.map((id) => by[id] || { id }))}`, { label: 'judge ' + (k + 1), phase: 'Judge', schema: VERD })))).filter(Boolean).flatMap((r) => r.views)
const V = {}; verdicts.forEach((v) => { V[v.id] = v }); const read = all.filter((id) => V[id] && by[id] && by[id].A && by[id].B), clear = read.filter((id) => !V[id].problems.length)
log(`${clear.length} of ${read.length} views clear for both readers (${Math.round(clear.length / Math.max(1, read.length) * 100)}%)`)
return { read: read.length, clear: clear.length, unclear: read.filter((id) => V[id].problems.length), missing, verdicts: V, readings: by }
