# 1. What went wrong

Source: `../research/08-why-it-failed.md`, which tested each cause against counterexamples. 68 faults were counted: the losses found by the audit plus the owner's points of 22 December.

## The one sentence

Each round started from a picture. None started from the work. So each round fixed what was visible in the last picture and lost what the last picture had already lost.

## The causes

| # | Cause | What it did | What stops it now |
|---|---|---|---|
| 1 | **No model of the work before drawing.** The screens were drawn from an example, and the example was made to fit the screen. | 53 of 68 faults. "Fix A02" was possible because every sample room had exactly one fix. "Bred today" was possible because every sample room stood still at one morning minute. | `work.tsv` lists the situations and `time.tsv` the states over time. The test rooms must contain them before anything is drawn. |
| 2 | **Rulings were a diary, not a list that can fail.** | 41 of 68 faults go against something already ruled. 10 of the owner's 19 points had been said before. Reading the rulings did not help: about 30 % were lost even from files read in full. | `decided.tsv`: one line per ruling, with its state (live, replaced, clash) and the check that proves it. |
| 3 | **Every remark became a local patch.** | "Looks dirty" removed the floor and the status lines. "Why can't I pan" removed the tabs. | A remark first becomes a line in a table. The line asks: what else has the same cause? |
| 4 | **The designer set the exam.** Same author for the drawing, the sample pigs, the tests and the reviewers' briefs. | 230 passing tests, 34 journeys, 141 review findings, and none of the owner's 19 points. | Reviewers get the hard rooms, the ledger and the question "should this be here", and no list of excuses. |
| 5 | **No shared parts.** Each screen was its own string of HTML with its own style. | 10 kinds of row, 34 kinds of button, 22 light green-greys. | 16 parts (page 4). A screen may only be built from them. |

## What was not the cause

More tests, more reviewers and more care were tried and did not help. The checks answered "does what I drew work". The faults were about "should this be drawn".

## The order of work from now on

1. Which situation is this? (`work.tsv`)
2. What happens to it over time? (`time.tsv`)
3. What does the worker ask at that moment, in which order? (page 3)
4. Does the worst case fit in the pixels there are? (page 3)
5. Which existing part shows it? (page 4)
6. Draw. Check only what the change touches.
7. At the end of a round: one full walk, then write down what went wrong and what it does to the work, then the next round.
