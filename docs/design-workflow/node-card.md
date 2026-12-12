# Node card (template)

One card per node of the [sitemap](../sitemap.md) above the milestone line, written in the **Discover** step of the [milestone loop](milestone-loop.md), before anything is drawn. It lives in the feature's `budget.md`, one `## Node: <name>` section per node, so a screen's facts are decided in one place; shared material (the operations table, scenarios, the glossary) is linked, not copied.

The card is the chain every screen is built from: **story → question → fact → level → slot → words**. A fact that traces back to no question is not shown. A word not in the [glossary](../../ux/laws/glossary.md) is a new word, decided here, not in layout.

It extends what a feature already keeps: the facts table is the node's part of `budget.md` (Inventory, Questions, Levels), and the stories draw on the feature's `operations.md` and its 95% cut.

---

```markdown
## Node: <name>

Status: spec | in design | agreed · Milestone: <n> · Canvas: <link or none>

### The moment
Where the worker stands, what is in their hands, how often they are here, and what they came to do. Two or three lines.

### Stories
| # | As a … I want … so that … | Share | S/I |
|---|---|---|---|
| 1 | The 95% case first | most rounds | S: source |
| 2 | Rare but supported | weekly | I: why |
| – | Not supported: what, and why (below the 95% line) | | |

### Questions, in order
1. The first thing the worker needs to know here.
2. The second.
3. …

### Facts
| Fact | Answers question | Level | Shown as | Typical value | Rare value |
|---|---|---|---|---|---|
| | 1 | L1 | figure / word / mark / tick | | |

Levels: **L1** seen at a glance (one per group) · **L2** row title · **L3** supporting line · **L4** small grey (who, when, units) · **never** (with the reason). Weight follows urgency: what must be done now is loud, what is settled is quiet, even when the slot is the same.

### Test data
Three cases, with exact values, drawn in every version (Explore, step 2):
- **Typical:** the 95% case.
- **Crowded:** the rare values together, between ordinary rows: the highest counts, the longest tag, pen code, name and note, the most lines a value can take.
- **Changed:** before and after another worker's record, a late sync or a correction, with what must visibly differ.

Each value is sourced or inferred. Authored words have a character budget; real values (tags, names, notes) never get one: each part states how it shows a long one in full.

### Words
| Slot | Text | Budget (chars at 390px) | States |
|---|---|---|---|
| title | | | empty · done · skipped · ended · offline · another worker's record |

Terms come from the glossary. No instruction text: if the screen needs a sentence to explain itself, the design changes.

### Parts
| Part | Shared component | Slot each fact lands in |
|---|---|---|

### Leaves it must hold
Nodes below the line that use the same parts (task types, actions), each with the facts it would put in each slot. A part that cannot hold one of them is changed now.

### Open
Product questions for the owner, each with a recommendation. Design calls are made, not listed. A state that depends on an open question is drawn and marked **provisional** on the board, with the alternatives lettered beside it.

### Scan key
The three answers a worker should get from this moment at a glance, in order, the wording that counts, and the dangerous confusions ([the scan test](milestone-loop.md#the-scan-test)). Written before any version is drawn.
```
