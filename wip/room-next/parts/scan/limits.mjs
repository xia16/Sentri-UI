// node parts/scan/limits.mjs <density.json>: holds every view against the limits in parts/1-facts-and-areas.md.
// No study gives a best number of items for a phone. The limits are our own: where the views stood after the cut of 24 December, so that a later repair cannot quietly add words again.
// Room 28 to 30 pieces and 25 to 26% the same day: readers needed the second line on "Finish visit" and "Record" back. Room 40 to 44 words: two feed steps with their reasons need them, and the reason is a ruling (D33).
// Pig card 30 to 31 words: "Nothing seen? Just go on" and "Pick several, in one go" came back, readers did not know what to do without them.
// Pig card 22 to 23 pieces: the word "Details" stands before the arrow again, an arrow alone was not understood.
import fs from 'fs';
const T = JSON.parse(fs.readFileSync(process.argv[2])), kind = (v) => (v.by.sheet ? 'sheet' : /open:/.test(v.route) ? 'pig card' : 'room card');
const LIM = { 'pig card': ['card', 23, 31], 'room card': ['card', 30, 44], sheet: ['sheet', 45, 60] }, INK = 26, HEAD = 12;
let bad = 0, n = 0; const say = (k, v, w) => { bad++; console.log(`OVER  ${k} ${v.route}: ${w}`); };
for (const [k, v] of Object.entries(T)) { const [a, p, w] = LIM[kind(v)], b = v.by[a]; n++;
  if (b && b.pieces > p) say(k, v, `${kind(v)} has ${b.pieces} pieces, limit ${p}`); if (b && b.words > w) say(k, v, `${kind(v)} has ${b.words} words, limit ${w}`);
  if (v.by.head && v.by.head.words > HEAD) say(k, v, `the head has ${v.by.head.words} words, limit ${HEAD}`); if (v.ink > INK) say(k, v, `${v.ink}% of the screen is filled, limit ${INK}%`); }
console.log(`${n} views, ${bad} over a limit`); process.exit(bad ? 1 : 0);
