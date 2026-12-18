export const meta = {
  name: 'room-review',
  description: 'Three fresh reviewers judge the room component PNGs against the six-point rubric',
  phases: [{ title: 'Review' }],
}
const SCHEMA = {
  type: 'object',
  properties: {
    images_read: { type: 'number' },
    sheets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sheet: { type: 'string' },
          defects: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                image: { type: 'string' },
                specimen: { type: 'string' },
                what: { type: 'string' },
                rubric: { type: 'string' },
                severity: { type: 'string', enum: ['serious', 'minor'] },
                fix: { type: 'string' },
              },
              required: ['image', 'specimen', 'what', 'rubric', 'severity'],
            },
          },
        },
        required: ['sheet', 'defects'],
      },
    },
  },
  required: ['images_read', 'sheets'],
}
const ORDER = ['in the order listed', 'in reverse order (last file first)', 'starting from the middle of the list, then wrapping round to the start']
function prompt(r, files) {
  return `You are reviewer ${r} of a phone app design. You are a fresh reviewer: you know nothing about this project except what is written here.
Rules: read only the PNG files named below (with the Read tool). Do not read, search or open anything else. Do not write or change any file. Do not use the web. Do not start other agents.

THE PRODUCT
A phone app (390 x 844) used by pig-farm workers wearing gloves, standing in a room of sow stalls. The screens show the inside of one room: a map of stalls along an alley, a card docked at the bottom, and sheets that open from it. There are two views of the same map: "Production" (what is to do now on each pen, or when the next to-do is) and "Walk" (where each pig is in production, in words, plus an icon for each job that is not production).

THE IMAGES
Folder: ${args.dir}
Each PNG is one row of a "sheet". A sheet covers one component; the file name starts with the sheet id. Every specimen carries a caption that starts with its id in monospace (for example E14). Some specimens are whole phones, some are a single part (a stall, the bottom panel).
Sheets: O = options considered for stepping pen to pen and for finishing (the option marked PICKED is the design; the others are there only for comparison, so judge the picked ones); A = the stall on the map; B = status words and colours; C = the two overlays of one map; D = the stepper (previous / next pen); E = the pen card, one per case; E2 = what opens from the pen card; F = the room bar at rest; G = finishing; F1 = flow, room "Service 1" end to end; F2 = flow, room "Service 2" end to end.
Files to review (${files.length}): ${files.join(', ')}
Read them ${ORDER[r - 1]}. Read every one of them; do not sample and do not skip.

THE RUBRIC (judge against all six points)
1. Works with a gloved thumb: targets big enough and far enough apart, the main controls low on the screen, nothing that needs precision.
2. Reads at arm's length: sizes, weight and contrast hold up at about 60 cm in a barn.
3. A status is understood at first glance: the words and colours on a pen say what it means without thinking.
4. Every case is covered: heat check; breeding with mating 1, 2 and 3; return check; pregnancy check; feed change with the exact amounts; a fault to fix; a condition to monitor; a treatment dose; backfat; a manager's ask; nothing planned; several jobs on one pen; an empty stall; two batches at different stages in one room. (Group pens are out of scope.)
5. One surface law, with no cards inside cards: surfaces are used the same way everywhere.
6. Craft equal to the approved Farrowing room. This reference image shows six approved screens of that feature: ${args.ref} . Read it first and compare alignment, spacing, type, colour discipline and finish.

YOUR TASK
For each sheet present in your file list, report the three worst defects you actually see, worst first. A defect is concrete and visible: say what is wrong and where. Give: the image file name, the specimen id, what is wrong, which rubric point it breaks (1 to 6), severity, and a fix in one short clause.
Severity: "serious" = a worker would misread a status, record the wrong thing, miss a target with a glove, get stuck, or the screen looks broken (cut, overlapping or misaligned). "minor" = polish.
If something confused you at first glance, that is a defect: report it. If a sheet has fewer than three real defects, report fewer; never invent one. No praise.
Set images_read to the number of PNG files you actually read.`
}
const jobs = []
for (let r = 1; r <= 3; r++) for (let h = 0; h < args.halves.length; h++) if (!args.only || args.only.some((o) => o[0] === r && o[1] === h)) jobs.push({ r, h })
if (args.only) log(`re-running ${jobs.length} of ${3 * args.halves.length} reviews: ${jobs.map((j) => 'reviewer ' + j.r + ' part ' + (j.h + 1)).join(', ')}`)
const out = await Promise.all(jobs.map(({ r, h }) =>
  agent(prompt(r, args.halves[h]), { label: `reviewer ${r} part ${h + 1}`, phase: 'Review', schema: SCHEMA })
    .then((v) => ({ reviewer: r, part: h + 1, result: v }), (e) => ({ reviewer: r, part: h + 1, error: String((e && e.message) || e) }))))
return out
