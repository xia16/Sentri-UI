# 4. The parts

Sixteen parts build every view (`../research/06-components.md`, section 4). A view may not draw anything else. Tokens come from `ux/design-system/tokens.css`.

| Part | Job | Fixed | Based on |
|---|---|---|---|
| Header | Back, room or pen, the overlay that is on, turn, small map | 48 high | Header |
| Tabs | Stalls, Loose | 48 high, number = what waits | Segment |
| Room map | Where things are. Near and wide | one scale per room | PenMap |
| Pen face | One place or one pig, three sizes: lane, stall, loose | same slots and states everywhere | PenMap tile |
| Mark | What kind of work: Treat, Fix, Feed, Ask, Watch, Note | 20 px on a pen, 34 px in a row | ConditionTag |
| Edge count | How many wait outside the screen, and the way there | 44 px, dark | new |
| Small map | Where the screen is in the room; opens the wide view | 48 px | new |
| Tools | Close, search with scan, record | 48 px, always above the card, always in this order | Lookup search field |
| Card | Everything about the room, the task or the pig in hand | white, 24 px corners, nothing boxed in it but a result | Panel |
| Row | A task, a place, a job, a hit | 60 px, title 16, line 13, one thing on the right | Row |
| Chips | Kinds of work; the open things of one pig | 40 px high in a 48 px touch row, one line, scrolls | FilterChips |
| Key | Answers and steps | 56 px. One filled key per card at most | Button |
| Walk keys | Back and on, with the pig between them | 60 px, the last thing on the screen | new |
| Result | What was recorded, what comes next, Undo | the only box in the card | TaskReceipt |
| Sheet | Record, forms, finish | title centred, close at the right, one or two keys at the foot | Sheet |
| Lookup | Search page, scan bar | full page | Lookup |

## States, one table for every part

| State | Look |
|---|---|
| Not in this task, nothing here | flat, thin line, quiet text |
| To do | white, strong line, dark text |
| Good | green fill |
| Needs somebody: late, signs, a "no" | amber fill |
| Waits for a time | flat with its words in dark text ("2nd in 23 h") |
| Empty | dashed line |
| She stands here | dark ring |
| Picked | dark ring and tick |

## Marks

Two levels. **Needs an act** (Treat, Fix, Feed, Ask): a solid dark tile with a white sign. **To know** (Watch, Note): a light tile with a coloured sign. So the two can be told apart without knowing the signs.

## Main key

Green `#276640`. The owner refused black (20 December) and has not picked; green is what every round since the old map used. **A**
