# Sentri mobile · Room progress

[Home](Home.html) · [Service 2, mid-morning](Home.html?day=return&room=S2) · [B46 return check](Home.html?day=return&room=S2&task=0) · [Waiting for the next round](Home.html?day=late&room=S2) · [Design comparison](Home.html?day=return&room=S2&compare=1)

![Service 2 before the check, task detail and Service 2 after finishing the morning check](Preview.png)

## What the worker sees

The map locates the room. Its preview gives one tally of local production records for this visit. Each row names the work left, the batch and who is responsible. The walk has a separate line for preparation. Tap it for the relevant issues, pens and next walk. Enter room opens the existing short room walkthrough.

A task opens a separate page for its batch and round. The seven-day indicator shows where today falls in the scheduled period. It makes no claim about yesterday's completion. The room totals and saved results describe just the selected round. Choosing a room shows its location. Resume starts at the next unchecked target. Taking a colleague's job requires confirmation.

## Try it

1. Start with **Mid-morning** and tap **S2**. Two of seven local production checks are recorded. The five remaining checks are two B46 returns and three B45 scans. The treatment kit reminder comes from the walk.
2. Open **Return check**. The morning round covers four named sows in S2 and two in G3. G3 has two group pens, each with one assigned sow. Neither total pen occupancy nor B47 in G1 contributes to B46.
3. Tap **Resume in Service 2**. Record A03 and A07, then finish in S2. Return to the map. The afternoon check appears beside the finished one, even with the scans, walk and Lena's G3 work still open.
4. Select **Afternoon** and open S2. Advance to 15:45 using the sidebar or the time on the phone. The new round has its own answers. Advancing an unfinished scenario also leaves a switch to the earlier visit.
5. Restart the mid-morning example and try **End task** from the task page. Check the affected rooms and unrecorded work. Cancel to leave everything unchanged. Confirm to end the entire sample series and retain answers. Other tasks and walk schedules remain.

## Design choice

The review compares four drawer structures via the desktop comparison control or left and right keys. The next-action layout overemphasized one job. The timeline spent scarce space repeating times. The numerical list required the worker to subtract recorded counts. The default, **At the door**, keeps the local total and states what remains in words. On a short screen it compresses the tally into the heading before letting a full row disappear.

## Scope and assumptions

This is a separate local design study based on In the field. Sample state resets when switching examples or reloading. The scenarios use short target lists, fixed sample clocks and locally recorded audio. The Home room walkthrough and the separate Astra Round 13 pen prototype are independent. No farm data is written.

The B46 monitoring window (day 3 of 7), two rounds (09:00 and 15:45 in S2) and the B45 first scan window are example plan configuration. An explicit returned result removes that sow from the later scheduled check. Undo restores her eligibility. Ending a whole task is modeled as a lead action for review. Actual authorization, day certification, schedule values and cross-device synchronization need product decisions and backend data. No daily certification, return rate or negative observation is inferred from an empty record.

## Continue on another computer

Open `wip/home-progress/Home.html` directly in a browser. The preview includes its data, fonts and narration. Edit the source files in this folder and run `python3 -I build.py` here to regenerate Home.html. Keep the existing HTML in place because the build reuses its embedded recordings.

For browser checks, run `npm ci` and `npx playwright install chromium` from the repository root, then return to this folder.

## Verification

Run `bash verify.sh` in this directory to rebuild the standalone file and run the local Chromium checks. The new touch tests cover room and cross-room totals, task closure, independent walks, transfers, undo, the afternoon reset and small-screen layout. The inherited tests now look for recurrence in task details before completion. They also cover the map, audio and existing room walkthrough. The screenshot board comes from the interactive page. Physical field use remains untested.
