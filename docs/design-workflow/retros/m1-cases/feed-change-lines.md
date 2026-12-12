# Regression case: more than one feed change in a room

Owner, 12 Dec 2026: "there might be multiple feed curve changes so for this component here we should allow multiple lines of descriptions if needed."

- **Failed render:** round 12, the room's list (Gestation 2): the Feed change row had one description line and one target, so a second curve change had nowhere to go.
- **Data to replay:** a room walk with two curve changes (Batch 34, day 85, 3.0 kg a pig; Batch 33, day 100, 3.5 kg a pig), and the crowded case with three, each paired with its own pens and target, at 390 and 360.
- **Pass:** every change reads as its own line with its own target; no change can be read as belonging to another batch; the row still reads as one job.
