export const meta = {
  name: 'dense-reading',
  description: 'A few screens of each kind, read closely by fresh readers: what several of them stumble over is a fault, not chance',
  phases: [{ title: 'Read', detail: 'two readers per group of screens' }],
}
const { dir, groups, readers = 2 } = args
const READ = { type: 'object', required: ['views'], properties: { views: { type: 'array', items: { type: 'object', required: ['id', 'state', 'next', 'parts', 'confusing'], properties: { id: { type: 'string' }, state: { type: 'string' }, next: { type: 'string' }, parts: { type: 'array', items: { type: 'object', required: ['what', 'means', 'sure'], properties: { what: { type: 'string' }, means: { type: 'string' }, sure: { type: 'boolean' } } } }, confusing: { type: 'array', items: { type: 'object', required: ['what', 'why'], properties: { what: { type: 'string' }, why: { type: 'string' } } } } } } } } }
const prompt = (ids) => `You are a worker on a pig farm with sows. You have done this job for three years and know the trade: weaned, in heat, bred, second mating, semen doses with codes, return to heat, pregnancy check with a scanner, parity, batches, farrowing, fostering, iron and tails, the rooms, pens and stalls.
Today somebody hands you a phone with an app you have never seen. Nobody explains anything. You see pictures of its screens, one after the other. Between two pictures time may have passed and you may be in another room.

The pictures are ${dir}/<id>.png. Yours, in this order: ${ids.join(', ')}.

Look at them ONE BY ONE in this order with the Read tool. Do not open any other file or folder, do not search the project: you only have the pictures. What you learned from earlier pictures you may use, like anybody who gets used to an app.

For each picture scan it as you would standing in a barn: a few seconds. Then write down
- state: what is going on
- next: what you would do now, and with which key
- parts: every different thing on the screen and what it means to you: the headline, each kind of sign on the pens (name each sign separately), each colour or frame, each number, each key in the top row, each black key, each label in the aisle. One line per kind of thing. 10 to 18 lines. "sure" is true only if you would bet on it. If you had to guess, "sure" is false.
- confusing: only real confusion: you cannot say what something is, what it means or what a tap on it does; or two things seem to contradict each other; or you could take it for something else.

Write short, plain sentences. Return one entry for every picture, ${ids.length} in all.`
phase('Read')
const out = await parallel(groups.flatMap((ids, g) => Array.from({ length: readers }, (_, n) => () => agent(prompt(ids), { label: `group ${g + 1}, reader ${n + 1}`, phase: 'Read', schema: READ }).then((r) => ({ v: g + 1, n: n + 1, r })))))
return out.filter(Boolean)