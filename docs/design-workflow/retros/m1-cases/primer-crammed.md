# Regression case: the room's list looked crammed

Owner, 12 Dec 2026: "did this pass your UI styling? look at it, it's so crammed".

- **Failed render:** round 13, the room's list (Gestation 2): Temperature, Feed change (two lines) and Monitor in one green panel; 60px rows; a white pill around every target; reason and target on one line.
- **Data to replay:** the same room (one temperature, two feed changes, three pigs to monitor) and the crowded case (five jobs, three feed changes, a long note from another worker).
- **Pass:** the spec check's trial rules (12px and twice the inner gap between jobs, 8px to dividers, support never as heavy as the lead) and the squint test: the job names read first, then their counts.
