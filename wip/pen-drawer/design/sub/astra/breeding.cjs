const { C, TASKS, el, card, phone, widget } = require('../../widget.cjs')
const { ink, quiet, pale, late, lateInk } = C
const white = '#FFFFFF'

// Match the current batch, identify the mating, surface a delay or replacement.
// The usual 24 h interval is fixed. Show exceptions on the compact card and
// let the shared header give the next due time. The map identifies the sow.
// Heat duration is a population range and cannot tell us this sow's deadline.
const usual = { name: '2nd mating', number: 2, batch: 'JY001', elapsed: 24, time: '07:10' }
const first = { ...usual, name: '1st mating', number: 1, elapsed: 0 }
const overdue = { ...usual, name: '2 hours late', time: '05:10', late: 2, elapsed: 26 }
const replaced = { ...usual, name: 'Batch replaced', batch: 'JY004', changed: true }
const tomorrow = { ...usual, name: 'Tomorrow 06:10', elapsed: 1, time: '06:10', wait: true }
const long = { ...usual, name: 'Long batch', batch: 'JY001-0423' }
const stress = { ...overdue, name: 'Long batch, late', batch: long.batch }
const states = [usual, first, overdue, replaced, tomorrow, long, stress]
const mating = s => s.number === 1 ? '1st mating' : '2nd mating'
const frame = (s, own, opt = {}) => widget({
  ...TASKS.breeding, ...(s.wait ? { wait: true, when: 'Tomorrow ' + s.time } : {}), ...opt
}, own)

const place = (left, top, body, opts) => el('div', { position: 'absolute', left, top, ...opts }, body)
function type(x, y, label, size = 16, weight = 600, color = ink, opts) {
  return place(x, y, label, {
    fontSize: size, lineHeight: size + 4 + 'px', fontWeight: weight, color, whiteSpace: 'nowrap',
    letterSpacing: size >= 24 ? -.65 : size >= 17 ? -.25 : 0, ...opts
  })
}
const label = (x, y, word, extra) => type(x, y, word, 14, 600, quiet, extra)
const center = width => ({ width, textAlign: 'center' })
const batch = (s, x, y = 1) => label(x, y, s.changed ? 'New batch' : 'Batch') +
  type(x, y + 26, s.batch, s.batch.length > 6 ? 22 : 26, 700)
const vec = (x, y, w, h, body) => `<svg aria-hidden="true" style="position:absolute;left:${x}px;top:${y}px;display:block" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`
const path = (d, fill = ink) => `<path d="${d}" fill="${fill}"/>`
const stroke = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const rect = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const at = (x, y, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${body}</g>`

const delay = (s, x, y) => type(x, y, s.late + ' h late', 15, 700, lateInk, {
  background: late, borderRadius: 6, padding: '1px 7px 2px'
})

// A silhouette for each mating. Check = recorded, drop = due, outline = upcoming.
function dose(s, n) {
  const body = 'M-6 13H6L8 20L20 27Q23 29 23 34V75H-23V34Q-23 29 -20 27L-8 20Z'
  const cap = color => rect(-6, 0, 12, 10, 2.5, color)
  if (n < s.number) {
    const color = s.wait ? white : pale
    return cap(color) + path(body, color) + stroke('M-10 43L-3 50L10 35', quiet, 5)
  }
  if (s.wait || n > s.number) return cap(C.rowkey) + stroke(body, C.rowkey, 2.5)
  const color = s.late ? late : ink
  const drop = path('M0 29C-2 35 -10 39 -10 46A10 10 0 1 0 10 46C10 39 2 35 0 29Z', s.late ? lateInk : white)
  return cap(color) + path(body, color) + drop
}

function pouches(s) {
  const bg = vec(0, 0, 370, 124, each(2, i => at(265 + i * 57, 62, dose(s, i + 1), 14)))
  const detail = type(0, 2, mating(s), 17) + (s.late ? delay(s, 107, 1) : '')
  const caption = s.changed ? type(0, 37, 'New batch', 15, 700) : type(0, 37, 'Batch', 15, 600, quiet)
  const wide = s.batch.length > 6
  const code = type(s.changed ? 96 : 57, wide ? 31 : 28, s.batch, wide ? 22 : 26, 700)
  return frame(s, detail + caption + code, { bg })
}

// The batch is printed on the dose itself.
function ampoule(s) {
  const dye = s.wait ? C.rowkey : ink
  const cap = rect(0, 13, 21, 24, 4, dye) + each(3, i => stroke(`M${5 + 5 * i} 17v16`, s.wait ? pale : C.rowkey, 2))
  const dose = path('M24 16H31C41 16 37 1 54 1H203V49H54C37 49 41 34 31 34H24Z', dye) +
    rect(51, 6, 130, 38, 3, white)
  const bg = vec(167, 59, 203, 50, cap + dose)
  return frame(s, type(0, 3, mating(s), 19, 700) +
    (s.late ? delay(s, 0, 35) : type(0, 36, s.changed ? 'New batch' : '24 h apart', 15, 500, quiet)) +
    type(196, s.batch.length > 6 ? 19 : 15, s.batch, s.batch.length > 6 ? 18 : 25, 700, ink, center(130)), { bg })
}

// One lap spans the interval. An overrun starts a second, amber lap.
function dial(s) {
  const marks = each(24, i => at(0, 0, rect(-3.3, -50, 6.6, 10, 3.3,
    i < s.elapsed - 24 ? late : i < s.elapsed ? ink : s.wait ? white : pale), i * 15 + 7.5))
  const face = at(50, 50, (s.late ? circle(0, 0, 35, late) : '') + marks)
  const hint = s.late ? 'late' : s.wait ? 'to go' : 'apart'
  const hours = s.late || (s.wait ? 24 - s.elapsed : 24)
  const details = type(132, 13, mating(s), 19) +
    type(132, 56, s.changed ? 'New batch' : 'Batch', 15, 600, quiet) +
    type(s.changed ? 227 : 189, s.batch.length > 6 ? 51 : 47, s.batch, s.batch.length > 6 ? 22 : 28, 700)
  return frame(s, details + vec(0, 0, 100, 100, face) +
    type(15, 24, hours + ' h', 22, 700, s.late ? lateInk : ink, center(70)) +
    type(15, 58, hint, 14, 600, s.late ? lateInk : quiet, center(70)), { tall: true })
}

// Reading order is across each row, one dot per elapsed hour.
function field(s) {
  const hours = each(24, i => circle(6 + i % 8 * 15, 6 + Math.floor(i / 8) * 15, 5.6, i < s.elapsed ? ink : pale))
  return frame(s, label(0, 0, mating(s)) + type(0, 25, s.batch, 28, 700) +
    type(130, 14, s.elapsed + ' h', 22, 600) + vec(209, 8, 117, 42, hours))
}

function station(s, n) {
  const now = s.number === n && !s.wait
  const color = now ? (s.late ? lateInk : white) : quiet
  const fill = now ? (s.late ? late : ink) : s.wait ? white : pale
  const size = now ? 40 : 32
  const x = (n === 1 ? 24 : 154) - size / 2
  return type(x, 71 - size / 2, n, now ? 20 : 16, 700, color, {
    ...center(size), lineHeight: size - 1 + 'px', height: size, background: fill, borderRadius: size / 2
  })
}
function arc(s) {
  const track = 'M24 55A65 45 0 0 1 154 55'
  const progress = 100 * Math.min(1, s.elapsed / 24)
  const route = stroke(track, s.wait ? white : pale, 6) +
    (progress ? `<path d="${track}" pathLength="100" stroke-dasharray="${progress} 100" stroke="${ink}" stroke-linecap="round" stroke-width="6" fill="none"/>` : '')
  const interval = s.late ? s.late + ' h late' : s.wait ? 'In ' + (24 - s.elapsed) + ' h' : '24 h'
  return frame(s, vec(0, 0, 178, 94, route) + station(s, 1) + station(s, 2) +
    type(45, s.late || s.wait ? 57 : 53, interval, s.late || s.wait ? 16 : 24, 700, ink, center(88)) +
    type(205, 20, s.changed ? 'New batch' : mating(s), 16, 600, quiet) +
    type(205, s.batch.length > 6 ? 54 : 48, s.batch, s.batch.length > 6 ? 20 : 28, 700), { tall: true })
}

// Actual Code 39 patterns for the characters on the usual batch label.
// Each group alternates bars and spaces, starting with a bar.
function barcode(id) {
  const patterns = { '*': 'nwnnwnwnn', J: 'nnnnwwwnn', Y: 'wwnnwnnnn', 0: 'nnnwwnwnn', 1: 'wnnwnnnnw' }
  let x = 0
  return [...'*' + id + '*'].map(char => {
    const symbol = [...patterns[char]].map((c, i) => {
      const w = c === 'w' ? 3 : 1
      x += w
      return i % 2 ? '' : rect(x - w, 0, w, 21, 0, ink)
    }).join('')
    x++
    return symbol
  }).join('')
}
function ticket(s) {
  const bg = vec(0, 0, 370, 124, rect(213, 0, 157, 124, 0, C.page) +
    each(13, i => rect(212, 3 + 10 * i, 2, 5, 1, C.pale)) +
    circle(213, 0, 8, C.ground) + circle(213, 124, 8, C.ground))
  return frame(s, type(0, 2, mating(s), 22, 700) + label(0, 39, '24 h apart') +
    vec(214, 6, 111, 21, barcode(s.batch)) + type(214, 35, s.batch, 19, 700, ink, { ...center(111), letterSpacing: 2 }), { bg })
}

function flags(s) {
  const bg = vec(0, 0, 370, 124, path('M0 59H93L62 124H0Z', pale) +
    path('M100 59H181L150 124H69Z'))
  return frame(s, type(7, 14, '1', 34, 700, quiet) + type(91, 14, '2', 34, 700, white, { background: ink }) +
    type(181, 21, 'Batch', 14, 600, quiet) + type(236, 12, s.batch, 27, 700), { bg })
}

function ruler(s) {
  const ticks = each(25, i => {
    const h = i % 6 === 0 ? 33 : i % 3 === 0 ? 23 : 14
    return rect(1 + i * 13.25, 38 - h, 5, h, 2.5, i <= s.elapsed ? ink : pale)
  })
  return frame(s, type(0, 1, mating(s), 18) + type(194, 3, 'Batch', 14, 600, quiet) +
    type(244, 0, s.batch, 24, 700) + vec(0, 31, 326, 39, ticks) +
    label(0, 81, '0 h') + label(144, 81, '12 h') + type(285, 79, '24 h', 16, 700), { tall: true })
}

function calendar(s) {
  const pad = rect(0, 3, 56, 53, 10, pale) + path('M0 23V13Q0 3 10 3H46Q56 3 56 13V23Z') +
    rect(11, 0, 4, 8, 2, quiet) + rect(41, 0, 4, 8, 2, quiet)
  return frame(s, vec(0, 0, 56, 56, pad) + type(14, 5, 'Fri', 13, 700, white, { ...center(28), background: ink }) +
    type(0, 25, '25', 23, 700, ink, center(56)) + label(74, 1, mating(s)) +
    type(74, 26, s.time, 25, 600) + batch(s, 228))
}

function marquee(s) {
  const two = ['01110', '10001', '00001', '00010', '00100', '01000', '11111'].join('')
  const lights = each(35, i => circle(4 + 8 * (i % 5), 4 + Math.floor(i / 5) * 8, 3.65, two[i] === '1' ? ink : pale))
  return frame(s, type(0, 16, 'Mating', 18) + vec(77, 0, 40, 56, lights) + type(131, 16, 'of 2', 18) + batch(s, 234))
}

function clock(s) {
  const [hours, minutes] = s.time.split(':').map(Number)
  const face = circle(0, 0, 43, ink) + each(12, i => at(0, 0, rect(-1.25, -38, 2.5, 6, 1.25, white), i * 30)) +
    at(0, 0, stroke('M0 0V-19', white, 5.5), (hours + minutes / 60) * 30) +
    at(0, 0, stroke('M0 0V-29', white, 3.5), minutes * 6) + circle(0, 0, 2, ink)
  return frame(s, vec(0, 5, 86, 86, at(43, 43, face)) + label(104, 21, mating(s)) +
    type(104, 47, s.time, 25, 600) + batch(s, 230, 21), { tall: true })
}

function drop(s) {
  const bg = vec(0, 0, 370, 124, path('M205 4C212 40 267 59 267 99A62 62 0 1 1 143 99C143 59 198 40 205 4'))
  return frame(s, batch(s, 0) + type(145, 10, '2nd', 35, 700, white, { ...center(76), background: ink }) +
    type(260, 19, 'mating', 17), { bg })
}

function flip(s) {
  const time = s.time.split(':').map((word, i) => {
    const x = i * 83
    return place(x, 0, word, {
      ...center(66), height: 56, background: ink, borderRadius: 9, fontSize: 35,
      lineHeight: '54px', fontWeight: 700, color: white, letterSpacing: -1
    }) + vec(x, 27, 66, 2, rect(0, 0, 66, 2, 0, C.rowkey))
  }).join('')
  return frame(s, time + vec(71, 16, 7, 24, circle(3.5, 4, 3, ink) + circle(3.5, 20, 3, ink)) +
    label(173, 1, mating(s)) + type(173, 28, 'Batch ' + s.batch, 21, 700))
}

function hourglass(s) {
  const sand = path('M3 2H49C49 21 34 21 30 28C34 35 49 35 49 54H3C3 35 18 35 22 28C18 21 3 21 3 2Z', pale) +
    path('M26 29Q27 33 35 37Q45 42 45 51H7Q7 42 17 37Q25 33 26 29Z') + stroke('M2 2H50M2 54H50', ink, 4)
  return frame(s, vec(0, 1, 52, 56, sand) + type(69, 0, '24 h', 26, 700) + label(69, 38, mating(s)) + batch(s, 230))
}

const ideas = [
  ['Dose pouches', pouches], ['Labelled ampoule', ampoule], ['Day dial', dial], ['Hour field', field],
  ['Overnight arc', arc], ['Batch stub', ticket], ['Mating flags', flags], ['Time ruler', ruler],
  ['Calendar leaf', calendar], ['Dot type', marquee], ['Clock face', clock], ['Ink drop', drop],
  ['Split flap', flip], ['Interval hourglass', hourglass]
]

const tall = new Set([dial, arc, ruler, clock])
function sample(v, n, draw, s) {
  const h = tall.has(draw) ? 206 : 164
  return { v, n, w: 410, h, m: card(draw(s), h) }
}
const series = (v, draw, examples) => examples.map(s => sample(v, s.name, draw, s))
const examples = [usual, overdue, tomorrow]
module.exports = [
  ...ideas.map(([name, draw]) => sample('EXPLORED', name, draw, usual)),
  ...series('PICK Dose pouches', pouches, states),
  { v: 'PICK in the drawer', n: usual.name, w: 390, h: 520, m: phone(pouches(usual)) },
  ...series('Second Day dial', dial, examples),
  ...series('Third Labelled ampoule', ampoule, examples),
  ...series('Fourth Overnight arc', arc, examples)
]
