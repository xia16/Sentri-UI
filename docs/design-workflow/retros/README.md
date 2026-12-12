# Process notes and milestone retros

How the [milestone loop](../milestone-loop.md) improves itself. Two kinds of file live here:

- **`m<n>-notes.md`**: one running file per milestone. The driver adds a process note after every step of the loop (sitemap, discover, explore, assemble, show) and after every owner reaction.
- **`m<n>-retro.md`**: written once, when the milestone closes.

Every owner catch also goes into the [rules ledger](../rules.md) under the principle it broke ([the ladder](../principles.md#the-ladder-rules-become-principles)). The notes say what happened; the ledger is where a lesson becomes a check.

## A process note

```markdown
### <date> · <step> · <one line: what was done>
- **Slowed us:** what took longer than it should, and why.
- **Owner caught:** each detail the owner had to point out, in their words, or "none".
- **Would have caught it:** the one change to the workflow (a check, a template field, a brief line) that would have found it first. Rule L<n> if filed.
- **Next time:** what the next step does differently, if anything.
```

A catch becomes a **regression case**: a file `m<n>-cases/<slug>.md` with the data and a link to the render that failed. Every later round that touches the same part replays it first.

## A milestone retro

```markdown
# Milestone <n> retro (<date>)

## Last retro's actions
| Action | Done? | Did it work? (evidence) |

## The measure
Of the changed states the owner saw, the share that needed no detail fix on first showing: <n>% (<n>% last). Product decisions excluded; repeats and serious errors listed apart. Each catch: one line, the rule it became and its regression case.

## Actions (at most three)
| Action | Kind (check / template / brief) | Done when |
```

An action is concrete: "the spec check fails a gap off the 4px scale", not "watch spacing". Prefer a check: a check is never skimmed. The actions land in one workflow PR, apart from design PRs.
