// Every case of a pen, one line each. This file is the source; build.mjs writes cases.tsv and the page from it.
// id | case | shape | top left | top right | general map | daily signs | its task, "=" is the same words | surface in its task | stage in the drawer | daily tags | production: what | when | tone | keys while its task is on
// shape: s stall, c crate, g group pen, x empty. surface: w to do, o not now, g good, a needs somebody, l late. tone: n now, f later (grey), l late, d done, - nothing
export const GROUPS = [
  ['Stage', 'No task needed. The same words in every view.', `
S01|Weaned sow|s|1728|A13|Weaned 2 d||=|o|Weaned 2 days||Heat check|in 2 days|f|
S02|Gilt|s|3044|A02|Gilt 205 d||=|o|Gilt, 205 days||Heat check|tomorrow|f|
S03|Bred sow|s|2457|A04|Bred 5 d||=|o|Bred 5 days||Return check|in 13 days|f|
S04|Pregnant sow|s|4242|B04|Pregnant 48 d||=|o|Pregnant 48 days||Vaccination|in 37 days|f|
S05|Found not pregnant|s|3161|B05|Not pregnant 3 d||=|o|Not pregnant, 3 days||Heat check|tomorrow|f|
S06|Giving birth|c|5323|B03|Farrowing||=|o|Farrowing since 05:40||Farrowing|8 born|n|
S07|Sow with her litter|c|7485|B01|Farrowed 4 d||=|o|Farrowed 4 days, 12 piglets||Castrate|in 2 days|f|
S08|Litter without its sow|c|11 piglets|B07|Farrowed 4 d||=|o|11 piglets, 4 days, no sow||Foster|today|n|
S09|Nursery pen, no ear tags|g|A03|26 pigs|Weaned 22 d||=|o|Weaned 22 days||Move to finishing|in 35 days|f|
S10|Boar|s|JY014|C01|Boar||=|o|Boar||Nothing planned||-|
S11|Empty|x||A09|Empty||=|o|Empty||||-|
S12|Stage not known|s|6404|B02|No stage||=|o|No stage yet||Nothing planned||-|`],
  ['Heat check', 'Morning and afternoon. Weaned sows and gilts.', `
H01|Expected today|s|1728|A13|Weaned 5 d||Expected today|w|Weaned 5 days||Heat check|expected today|n|In heat, Signs
H02|Expected later|s|3890|A11|Weaned 3 d||Expected in 2 d|w|Weaned 3 days||Heat check|expected in 2 days|n|In heat, Signs
H03|Expected day has passed|s|7837|B09|Weaned 7 d||2 d overdue|l|Weaned 7 days||Heat check|expected 2 days ago|l|In heat, Signs
H04|Signs, seen in this round|s|3538|A03|Weaned 5 d||Signs|a|Weaned 5 days||Signs of heat|07:12|d|Undo
H05|Signs, seen in an earlier round|s|3538|A03|Weaned 5 d||Signs yesterday|l|Weaned 5 days||Heat check|signs yesterday|l|In heat, Signs
H06|In heat, seen in this round|s|1728|A13|Weaned 5 d||In heat|g|Weaned 5 days||In heat|07:12|d|Undo, Start breeding
H07|Gilt with 1 heat so far|s|3044|A02|Gilt 205 d||1 heat so far|w|Gilt, 205 days||Heat check|1 heat so far|n|In heat, Signs
H08|Round finished without a mark|s|2809|A12|Weaned 5 d||No heat seen|o|Weaned 5 days||No heat seen|this morning|d|In heat, Signs
H09|Not in this check|s|2457|A04|Bred 1 d||=|o|Bred 1 day||2nd mating|09:10, in 2 h · dose JY002|n|`],
  ['Breeding', 'From the mark "In heat" to the last mating.', `
B01|In heat, not bred yet|s|1728|A13|Weaned 5 d||Ready to breed|w|Weaned 5 days||1st mating|now · dose JY002|n|Record mating
B02|In heat since yesterday, not bred|s|2809|A12|Weaned 6 d||In heat, day 2|l|Weaned 6 days||1st mating|in heat since yesterday · dose JY002|l|Record mating
B03|1st mating recorded just now|s|1728|A13|Bred today||2nd tomorrow|g|Bred today||1st mating|07:20|d|Undo
B04|Waits for the 2nd mating|s|1728|A13|Bred 1 d||2nd in 2 h|o|Bred 1 day||2nd mating|09:10, in 2 h · dose JY002|n|Record 2nd mating, Not standing
B05|2nd mating is due|s|1728|A13|Bred 1 d||2nd now|w|Bred 1 day||2nd mating|now · dose JY002|n|Record 2nd mating, Not standing
B06|2nd mating is late|s|1728|A13|Bred 1 d||2nd 3 h late|l|Bred 1 day||2nd mating|3 h late · dose JY002|l|Record 2nd mating, Not standing
B07|2nd mating recorded|s|1728|A13|Bred 1 d||Bred twice|g|Bred 1 day||2nd mating|09:12|d|Undo
B08|Did not stand for the 2nd|s|1728|A13|Bred 1 d||Not standing|a|Bred 1 day||Not standing|09:12|d|Undo
B09|2nd mating missed for good|s|1728|A13|Bred 3 d||=|o|Bred 3 days||Return check|in 15 days|f|`],
  ['Return check', 'Day 18 to 24 after breeding.', `
R01|To check|s|2457|A04|Bred 20 d||=|w|Bred 20 days||Return check|today|n|Returned, Signs
R02|Returned to heat|s|2457|A04|Not pregnant||Returned|a|Not pregnant, today||Returned|07:12|d|Undo, Start breeding
R03|Signs of return|s|2457|A04|Bred 20 d||Signs|a|Bred 20 days||Signs of return|07:12|d|Undo
R04|Day finished without a mark|s|2457|A04|Bred 20 d||No return seen|o|Bred 20 days||No return seen|today|d|Returned, Signs`],
  ['Pregnancy check', 'From day 25.', `
P01|To check|s|4242|B04|Bred 28 d||=|w|Bred 28 days||Pregnancy check|today|n|Pregnant, Not pregnant, Recheck
P02|Late|s|4242|B04|Bred 33 d||2 d late|l|Bred 33 days||Pregnancy check|2 days late|l|Pregnant, Not pregnant, Recheck
P03|Pregnant|s|4242|B04|Pregnant 28 d||Pregnant|g|Pregnant 28 days||Pregnant|07:12|d|Undo
P04|Not pregnant|s|4242|B04|Not pregnant||Not pregnant|a|Not pregnant, today||Not pregnant|07:12|d|Undo
P05|Recheck planned|s|4242|B04|Bred 28 d||Recheck in 7 d|o|Bred 28 days||Recheck|in 7 days|d|Undo
P06|Recheck day|s|4242|B04|Bred 35 d||Recheck today|w|Bred 35 days||Recheck|today|n|Pregnant, Not pregnant`],
  ['Vaccination', '', `
V01|To do|s|4242|B04|Pregnant 85 d||=|w|Pregnant 85 days||Vaccination|today · E. coli 2 mL|n|Vaccinated
V02|Late|s|4242|B04|Pregnant 92 d||2 d late|l|Pregnant 92 days||Vaccination|2 days late · E. coli 2 mL|l|Vaccinated
V03|Done|s|4242|B04|Pregnant 85 d||Vaccinated|g|Pregnant 85 days||Vaccinated|07:12|d|Undo
V04|Nursery pen, part done|g|A03|26 pigs|Weaned 21 d||12 left|w|Weaned 21 days||Vaccination|12 left · Circovirus 1 mL|n|All 12 done, Not all`],
  ['Farrowing and litter', '', `
F01|Waiting|c|5323|B03|Pregnant 112 d||Due in 2 d|w|Pregnant 112 days||Farrowing|due in 2 days|n|Started
F02|Over the date|c|5323|B03|Pregnant 116 d||1 d over|l|Pregnant 116 days||Farrowing|1 day over|l|Started
F03|Giving birth|c|5323|B03|Farrowing||8 born|w|Farrowing since 05:40||Farrowing|8 born, last 07:02|n|Born, Dead, Finished
F04|No piglet for a long time|c|5323|B03|Farrowing||No piglet 55 min|a|Farrowing since 05:40||Farrowing|no piglet for 55 min, 8 born|l|Born, Dead, Finished
F05|Finished|c|5323|B03|Farrowed today||12 born|g|Farrowed today, 12 piglets||Farrowed|12 born, 08:20|d|Undo
L01|Litter jobs due|c|7485|B01|Farrowed 2 d||Iron, tails|w|Farrowed 2 days, 12 piglets||Iron, tails|today|n|All done, Not all
L02|Last day has passed|c|7485|B01|Farrowed 6 d||1 d late|l|Farrowed 6 days, 12 piglets||Iron, tails|1 day late|l|All done, Not all
L03|Done|c|7485|B01|Farrowed 2 d||Done|g|Farrowed 2 days, 12 piglets||Iron, tails|07:12|d|Undo`],
  ['Move', 'The batch moves as one. No key on one pig.', `
M01|To move|s|4242|B04|Pregnant 110 d||=|w|Pregnant 110 days||Move to farrowing|today|n|
M02|Late|s|4242|B04|Pregnant 113 d||2 d late|l|Pregnant 113 days||Move to farrowing|2 days late|l|
M03|Arrived, has no pen yet|s|4242|none|Pregnant 110 d||No pen yet|w|Pregnant 110 days||Give her a pen|now|n|Pick a pen`],
  ['Daily work', 'The left pen is the general map. The right pen is the map with that one kind switched on.', `
D01|A condition to watch|s|1728|A13|Weaned 5 d|E|Lame, day 4|w|Weaned 5 days|Lame, day 4|Heat check|tomorrow|f|
D02|A dose|s|1728|A13|Weaned 5 d|T|Amoxicillin 10 mL|w|Weaned 5 days|Amoxicillin 10 mL|Heat check|tomorrow|f|
D03|A dose, not given yesterday|s|1728|A13|Weaned 5 d|T|Amoxicillin 10 mL|w|Weaned 5 days|Amoxicillin 10 mL, from yesterday|Heat check|tomorrow|f|
D04|A dose, given just now|s|1728|A13|Weaned 5 d||Given|g|Weaned 5 days|Amoxicillin given|Heat check|tomorrow|f|
D05|Something broken|s|1728|A13|Weaned 5 d|F|Drinker|w|Weaned 5 days|Drinker not working|Heat check|tomorrow|f|
D06|A feed change|s|1728|A13|Bred 1 d|B|2.4 kg|w|Bred 1 day|Feed 2.4 kg|2nd mating|09:10, in 2 h · dose JY002|n|
D07|A note|s|1728|A13|Weaned 5 d|N|=|w|Weaned 5 days|Ear tag torn|Heat check|tomorrow|f|
D08|Five things on one sow|s|1728|A13|Weaned 5 d|TFB+2|Amoxicillin 10 mL|w|Weaned 5 days|Amoxicillin 10 mL, Drinker not working, Feed 2.4 kg, Lame day 4, Ear tag torn|Heat check|tomorrow|f|
D09|Broken thing at an empty stall|x||A09|Empty|F|Gate|w|Empty|Gate does not close|||-|
D10|2 painted pigs of 26 get a dose|g|A03|26 pigs|Weaned 22 d|T|2 blue pigs|w|Weaned 22 days|2 blue: Amoxicillin 1 mL|Move to finishing|in 35 days|f|`],
  ['Group pens', 'The code stands left, the number of pigs right.', `
G01|One stage|g|A01|50 pigs|Pregnant 48 d||=|o|Pregnant 48 days||Vaccination|in 37 days|f|
G02|Two stages, a task for one of them|g|A01|50 pigs|47 Pregnant 48 d / 3 Bred 28 d||3 to check|w|47 pregnant 48 days, 3 bred 28 days||Pregnancy check|3 pigs, today|n|
G03|Three stages or more|g|A01|50 pigs|3 stages||=|o|3 stages||Pregnancy check|3 pigs, today|n|
G04|All answered|g|A01|50 pigs|49 Pregnant 48 d / 1 Not pregnant||2 yes, 1 no|a|49 pregnant, 1 not pregnant||Pregnancy check|2 pregnant, 1 not|d|
G05|Pen broken, and work on pigs inside|g|A01|50 pigs|Pregnant 48 d|TFE|=|o|Pregnant 48 days|Gate does not close|Vaccination|in 37 days|f|
G06|Fewer pigs than on the list|g|A03|25 of 26|Weaned 22 d||=|o|Weaned 22 days|1 pig missing|Move to finishing|in 35 days|f|
G07|Empty pen|x|A04||Empty||=|o|Empty||||-|`],
  ['Tags', '', `
W01|Ear tag cannot be read|s|No tag|A13|Weaned 5 d||Expected today|w|Weaned 5 days, blue paint||Heat check|expected today|n|In heat, Signs
W02|A colleague answered first|s|1728|A13|Weaned 5 d||In heat|g|Weaned 5 days||In heat|Tom, 07:10|d|Start breeding`],
];
export const FIELDS = ['id', 'case', 'shape', 'left', 'right', 'general', 'signs', 'task', 'surface', 'stage', 'daily', 'what', 'when', 'tone', 'keys'];
export const CASES = GROUPS.flatMap(([group, , t]) => t.trim().split('\n').map((l) => { const v = l.split('|'); if (v.length !== FIELDS.length) throw new Error(v.length + ' fields: ' + l); return { group, ...Object.fromEntries(FIELDS.map((f, i) => [f, v[i]])) }; }));
