# Glossary

Every count and identity a task shows, defined once as **entity · population · time · scope**. A screen that prints a number uses the word below and no other; a number whose four parts differ from its label's definition is a bug in the screen. Sources: `ux/research/farrowing/RULINGS.md` (farrowing sections and *Piglet processing*).

## Piglet processing (仔猪处理)

The litter ledger, at all times: `Alive = Born − Dead − Moved out + Moved in ± Unexplained − Weaned`. Born never moves in processing.

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Born** 出生 | piglets | every piglet born to the sow, live and dead, at birth | fixed at the farrowing lock; changes only by an amended Edit | one litter. Never changed by processing |
| **Alive** 存活 | piglets | piglets currently in the litter: the ledger's result | now, from the latest stamped records | one litter, one crate |
| **Dead** 死亡 | piglets | piglets recorded dead in that litter, farrowing deaths and processing deaths together | cumulative since birth, each stamped | one litter |
| **Moved in** 转入 / **Moved out** 转出 | piglets | piglets a Move record added to or took from this litter | cumulative since birth, each stamped | one litter; a Move changes both litters in one record, across rooms too |
| **Unexplained gain** 不明增加 / **Unexplained loss** 不明减少 | piglets | the difference a Count writes between the number seen and the ledger's Alive | stamped when the count is recorded; stays **open** until explained | one litter. Each is its own item, never netted against another |
| **Open / explained** 未解释 / 已解释 | an unexplained gain or loss | open: no death or move accounts for it; explained: a death (the dead picker asks "one of the 2 missing?") or a Move the worker confirmed accounts for it | until explained; open items show on the room header and as a console anomaly | one litter; the app never pairs by itself |
| **Open unexplained loss** 不明减少 / **open unexplained gain** 不明增加 (room) | heads | sum of the room's litters' open (unexplained, not yet explained) losses, and separately of open gains | now | one room; printed as two figures beside net drift (`pp.room.loss_open`, `pp.room.gain_open`) |
| **Net drift** 净差 | heads | open unexplained gains minus open unexplained losses; explained items are history and drop out | now | one room; shown beside, never instead of, the open gain and loss lines |
| **Owed** 待处理 | piglets | live piglets still needing one scheduled dose: not treated, not exempt. Includes missed piglets: a missed piglet is still owed | now; from the dose's due day-age to task end (late stays owed and counts late) | one litter per scheduled dose. Iron day 3 and iron day 14 are two obligations |
| **Unfinished litters** 未完成的窝 | litters | litters that, when End task runs, have identity work not done under the farm's configured done rule (all alive identified, or the closed candidate set) or any unfulfilled scheduled dose | frozen at End; later corrections still write, stamped, but do not change this snapshot | one batch; unit: litters |
| **Unfinished piglet-doses** 未完成的头次 *(provisional, map ledger)* | piglet × scheduled dose | every configured scheduled dose not fulfilled that End makes unwritable, including doses not yet due; owed (with missed inside it) plus the not-yet-due | frozen at End, as above | one batch, broken down by litter and dose; unit: piglet-doses (头次) |
| **Treated** 已处理 | piglets | piglets a Record marked as having received the dose, plus treatment evidence carried into this litter by a Move (keeps the source mark's provenance: who, when, source crate) | stamped when recorded (early counts on time); carried evidence keeps its original stamp | one litter per scheduled dose; a Record snapshots the console's product and dose on the mark |
| **Treatment unknown after move** 转入后处理未知 | piglets | moved-in piglets whose invisible treatment (iron, toltrazuril, vaccines, 保健) the worker answered "Don't know" for | from the Move until resolved by recording the dose or marking "already had" | receiving litter, per invisible treatment (`1 arrived · iron unknown`) |
| **Possible double treatment** 疑似重复处理 | one collision | the same litter × scheduled dose with two or more records from different devices or hands, all kept and never merged | flagged at sync; stays until a hand resolves it through Edit | one litter per dose; the UI counts collisions, not records |
| **Skipped: deferred** 暂缓 | piglets | piglets the worker skipped for a passing reason (weak, sick) | until done or task end; still owed | one litter per dose; shows next visit |
| **Skipped: exempt** 免除 | piglets | piglets skipped for a lasting reason (hernia, cryptorchid, kept boar) | permanent; leaves the obligation | one litter per dose; hernia and cryptorchid also become a litter note |
| **Missed** 已过处理期 | piglets | the displayed subset of Owed that is past the treatment's console "last age-day" (window-bound treatments only, e.g. teeth d7, toltrazuril d7; iron has none); shown as missed, not overdue | from the day after the last age-day | one litter per dose; never outside Owed |
| **Castrated / not castrated** 已阉割 / 未阉割 | male piglets | castrated: 阉割 done; not castrated is split by reason (hernia, cryptorchid, deferred, kept boar). The two together are the male count; only deferred stays owed | stamped when recorded | one litter |
| **Identified** 已标识 | alive piglets | alive piglets with a current, non-withdrawn identity row (notch or tag; either identifies) | as of the latest stamped change, editable after entry and after End | one litter; on a farm configured with the *candidates* scheme it is shown as *identified so far* until the worker closes the candidate set |
| **Identity rows on record** 标识记录 | identity rows | every current, non-withdrawn row, including those of piglets since dead; the historical population, never counted as Identified | as of the latest stamped change | one litter |
| **Identified so far** 已标识（当前） | piglets | alive piglets with a notch or tag on a candidates farm before the candidate set is closed; no denominator, so nothing is "unidentified" yet | now | one litter |
| **Unidentified** 未标识 | piglets | alive piglets without a notch or tag, defined only for all-piglet schemes, or for a candidate set the worker has closed | now | one litter |
| **Identity done** 标识完成 | the litter | scheme *all*: every alive piglet is identified. Scheme *candidates*: the worker closes the candidate set, and `9 of 20 identified — done` is complete; the other 11 are not overdue | when the worker closes the set, or when the last alive piglet is identified | one litter; the scheme is farm config (none, notch, tag, notch-then-tag) |
| **Litter weight** 窝重 (weigh day) | the litter as it stands on the weigh day (alive piglets) | total weight; optional | the weigh day's day-age | one litter. Unit kg. Never blocks a row |
| **Birth litter weight** 初生窝重 *(provisional, map ledger)* | live-born piglets of this farrowing, weighed together (alternative not chosen: all born incl. stillborn) | total weight, farrowing's optional fact at Finish | at farrowing Finish | one litter. Unit kg. Not used in any per-piglet calculation until the owner rules the population. Processing records it only when missing, with no nag |
| **Day-age** 日龄 | the litter | days since the litter's birth date, birth day being day 0 | now | one litter; every scheduled dose is due at a day-age. Unit: days, printed `day {n}` |

### Identity and weigh (S4 · `pp.id`)

Terms the identity run, the litter's identified-piglets table and the weigh-day drawer print. *Identified*, *Identified so far*, *Identity rows on record*, *Identity done* and *Litter weight* above are used unchanged; the screens say *identified piglets* and *records*, never "rows".

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Identity record** 标识记录 (screen: *records*) | one piglet's identity | a tag **or** a notch (litter number + piglet number, `118-4`), with optional sex and weight; committed one at a time by `Record · next piglet`, stamped (who · when); a fact added later by a re-catch restamps the record with that commit, the first identification kept in its history | from its Record; viewable and editable after entry and after End task; a mistaken record is withdrawn by a stamped act (the run's `Undo` for this visit's newest one, Edit otherwise), never deleted | one litter. `11 records · 1 dead` counts every current record, dead piglets' included (= *Identity rows on record*) |
| **Piglet i of n** 第i头，共n头 | the run's position | i = identified + 1 (distinct identities of alive piglets with a current record — a same-tag pair counts once); n = the litter's Alive. On a candidates farm the label is `Keeper i`; past Alive there is no n (`Piglet 13 · ear tag`) | now | one litter, one run |
| **n identified · m alive** 已标识n头 · 存活m头 (amber) | alive piglets' records | shown when current records of living piglets exceed Alive; the excess is **records over alive** | now, until a record is withdrawn or linked in Edit, or the count is set | one litter |
| **Records over alive** 记录比存活多 | identity records | current records of living piglets − Alive; includes a **same tag twice** pair (two hands tagging one piglet offline), shown as an amber pair and never merged | now | one litter; resolved in Edit (S8): withdraw one, or link two records as one piglet |
| **Boars** 公仔猪 / **Gilts** 母仔猪 | alive piglets | identified piglets recorded boar (gilt), plus the residual weigh-day count for piglets **not identified**: each record identified after the counts were saved consumes its own bucket (a boar record a boar count, a gilt a gilt); an unsexed record consumes the pool, and when that makes the split unknowable it prints `split unresolved`. Residuals are clamped to Alive − Identified, so the total never passes Alive. A record with no sex counts in neither (`unsexed 1`) | now; counts are stamped by Save in the weigh-day drawer | one litter |
| **Not identified** 未标识 | alive piglets | Alive − Identified: the piglets the boar and gilt counts may describe | now | one litter; the counts' ceiling |
| **Litter weight · day n** 窝重 · n日龄 | the litter's alive piglets, weighed together | one record per weigh day; a second weighing the same day replaces the day's value (the later stamp stands; the ledger keeps both) | the weigh day's day-age | one litter; older days stay as their own records; a wrong one is withdrawn in Edit |
| **Refused litter weight** 拒绝记录的窝重 | one typed value | a value physically impossible for the litter: over 6 kg per alive piglet (`over 72 kg for 12 piglets`). Only this refuses; outside the usual range (`Usual 12.0–33.6 kg`) only warns | at Save | one litter |
| **Candidate set closed** 候选已关闭 | the litter's keepers | the distinct identities tagged when the worker recorded `Record 9 tagged · rest need none`; the count and stamp are stored at close, never recomputed | from the close until Edit reopens it (stamped); while closed no record can be added; closing waits while records exceed alive or a same-tag pair is open | one litter, candidates farms |
| **Duplicate tag** 耳标重复 | one tag or notch value | a tag (or notch) already on a current record of **another** litter; warned where it is used (`also on B04`), recorded anyway, never merged. On this litter's dead piglet it says `a dead piglet here` | at entry, or at sync for an offline entry | farm-wide |
| **Caught again** 再次抓到 | one piglet | a tag or notch already a current record of **this** litter; Record adds only the facts that record lacks (`kept boar · adds 1.4 kg`) and makes no second record; a differing value stays, with `Edit piglet i` | during the run | one litter |

Defined by farrowing and used here unchanged (RULINGS *Model*; the Finish sheet):

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Weak** 弱仔 / **Deformed** 畸形 | piglets | alive piglets of this farrowing classified by the hand at Finish (optional earlier) | committed per tap at Finish; amendable through Edit | one litter |
| **Healthy** | piglets | alive − weak − deformed; derived, no form row, printed on the record | as Weak / Deformed | one litter |
| **Weaned** 断奶 | piglets | piglets that left the litter at weaning; the last term of the ledger | stamped at weaning | one litter |

## Dead picker (slice 9)

The one shared dead drawer (farrowing, farrowing record, check-in, processing). It forks on the litter's phase (open · locked), not on the task. Counts in it use Alive and Dead above unchanged. Contract: `ux/tasks/piglet-processing/dead-contract.md`.

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Dead N** (drawer title) 死亡 N头 | piglets | the litter's Dead plus the bodies in this drawer's draft | now; the draft part is unsaved until Save | one litter |
| **Unsaved** 未保存 | piglets | bodies in the drawer's piglet draft: not-identified tallies plus picked identified piglets (the sow's draft is `sow cause unsaved`, never counted here). Back keeps them on the device; Clear discards them | from the first tally until Save or Clear | one litter, one device |
| **Born dead** 出生即死 | piglets | stillborn + mummified recorded by farrowing; printed on the drawer's context line after the lock, because those two causes leave the list there (a born-dead body found later is Born's correction, through Edit) | fixed at the farrowing lock | one litter |
| **Identified** 已标识 (in the picker) | alive piglets | the litter's live identity rows (tag or notch) with no death; each is picked by its tag, or its notch when it has no tag, and dies against that row | now | one litter |
| **Not identified** 未标识 (in the picker) | alive piglets | Alive − Identified; tallied by cause | now | one litter |
| **The N missing** 少了的N头 | piglets | Σ of the litter's open unexplained losses (see *Open / explained*) | now | one litter |
| **From the missing** 来自少了的N头 | piglets | how many of this draft's not-identified bodies were among the missing; drawn from the open losses oldest first, so they leave the loss, not Alive. Never an identified piglet | at Save | one litter |
| **Tally cap (locked)** | piglets | Not identified + the N missing: the most not-identified bodies one draft can hold after the lock | now | one litter |

## Edge litters (slice 14)

Terms for the litter faces that differ from the ordinary litter sheet. Counts on these faces use the terms above unchanged (Born, Alive, Dead, Owed, Birth litter weight).

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Litter outside a task** 无任务的窝 | the litter | a real litter that no processing task covers (late farrower, re-entered sow). Deaths, counts and moves are recordable; treatments are not | now | one litter. Which task it should join is open (map question Q33) |
| **Orphan litter** 孤儿窝 | the litter | a litter whose sow died after farrowing was locked; it keeps its schedule and stays in the task. Alive is the ledger's Alive, unchanged by the death | from the sow's death | one litter; the red `sow died` word and band come from farrowing's Done-register grammar |
| **Orphan litter, sow died mid-farrowing** 分娩中母猪死亡的窝 | the litter | a litter whose sow died before Finish: her session ended without a lock, so Born is derived (counted at her death, never locked) and no birth litter weight was asked | from the sow's death | one litter |
| **Litter before lock** 未锁定的窝 | the litter | a litter whose farrowing session is still open: Born is not final, so processing prints Alive and Dead only, with `count still open`. Count changes and deaths are recorded on the farrowing sheet; owed treatments are recorded here | until the farrowing lock | one litter |
| **Owed line** `{n} piglets owed · due day {d}` | piglets | Owed (above) for one dose, with the day-age it falls due (`due day`, so it never reads as the litter's age) | now | one litter per dose |
| **Owed after an earlier mark** `{n} piglet owed · born after the mark` 标记后出生 | piglets | on a litter before its lock, a treatment mark records the heads counted at tap time (stored, never recomputed); piglets born after the mark raise that dose's Owed by their number, and a later count change does not falsify the mark | from the tap until the dose is recorded for them | one litter per dose |
| **Live-born weighed** `{n} live-born piglets weighed at birth` | piglets | the live-born piglets of this farrowing, weighed together: the provisional population of Birth litter weight. Born = live-born + stillborn | at farrowing Finish, or when processing records it while missing | one litter |

## Litter sheet (slice 6)

The ordinary litter face: what one litter owes today and what has been recorded on it. Counts use the terms above unchanged (Born, Alive, Dead, Owed, Treated, Skipped: deferred / exempt, Missed, Castrated / not castrated, Possible double treatment, Identified).

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Treatments left today** `{left} of {total} treatments left` 剩{left}项处理，共{total}项 | scheduled doses | left: doses due at or before today (late and missed included) whose owed is above 0; total: every dose due at or before today. Identity is not a dose here (S4 owns it) | now | one litter; unit: treatments (doses), never piglets |
| **Owed (stored)** 待处理 | piglets | a count stored per scheduled dose: every live piglet until the first record; then the last record's deferred piglets (castration: its deferred males); moved-in piglets that owe it raise it. Shown as `min(owed, alive)`, so a death lowers the shown number only when owed would exceed alive | now | one litter per dose |
| **Owed line** `due day {d} · {n} owed`; `late {k} days · {n} owed`; `missed after day {d} · {n} owed`; `{n} owed · deferred: weak` | piglets | the shown Owed for one dose. `late {k} days`: k = the litter's day-age − the dose's due day-age (k is red, the word ink). `missed after day {d}`: d = the dose's last age-day (d is red) | now | one litter per dose |
| **Record {n}** 记录{n}头 | piglets | the one-tap population: the shown Owed for that dose. **Count-grammar exception (en):** the unit is dropped (`Record 12`, not `Record 12 piglets`) because `Coccidiosis treatment` plus `Record 12 piglets` truncates at 360px; zh keeps its classifier (`记录12头`). The row's line 2 carries the unit word (`12 owed`) | the tap; stamped | one litter per dose. Castration has no one-tap until its first record (males unknown) |
| **N unsaved** `1 unsaved` 1条未保存 | drafts | a drawer draft left by Back for this dose; while it waits the row's one-tap is replaced by `Resume` | until saved or cleared | one litter per dose |
| **Treated** (drawer) `of {n} owed` 已处理 · 共{n}头待处理 | piglets | the piglets this record treats; starts at the shown Owed and only comes down | the record being drafted | one litter per dose |
| **Not treated** `{n} not treated · why?` | piglets | shown Owed − Treated in this record; one reason for all of them. Weak and sick defer: they stay owed and show next visit | the record being drafted | one litter per dose |
| **Males** `{n} males` 公猪 | male piglets | first castration: castrated + every not-castrated reason, derived, never entered up front; `No males` records castrated 0 and nothing owed | the record being drafted; printed as `castrated 5 · not castrated 1: hernia` | one litter |
| **Males owed** `{n} males owed` 公猪待阉割 | male piglets | the stored owed of castration: the last castration record's deferred males. A catch-up works on these only: castrated + exempt + deferred must equal it; earlier exemptions and notes stand | now | one litter |
| **Receipt** `Saved · iron · day 3 · 12 piglets` | piglets | the change the last record made on this phone (piglets it treated, in green), never the litter's total; `· 2 deferred` counts that record's deferred piglets. `Nothing recorded · … · now 2 owed`: a tap whose label no longer matched the current owed | the last record on this phone | one litter; the Owed heading's count owns the total |
| **early / late / after day {d}** (a record) 提前 / 迟做 / {d}日龄后 | one record | early: the record's day-age is before the dose's due day (counts on time); late: after it (counts late); after day d: past the dose's last age-day (counts late) | the record's stamp | one record |
| **Possible double treatment** (litter sheet) 疑似重复 | records | two records of one dose written without either seeing the other (a sync collision); both kept, never merged. Never inferred from treated > alive | flagged at sync, until resolved in Edit | one litter per dose |
| **Product snapshot** | one record | the console's product and dose at the moment of the record, stored on it and printed from it; a later console change never rewrites it | the record's stamp | one record |
| **Litter note** 窝备注 | piglets | not castrated for hernia or cryptorchid, from the castration record | the castration record's stamp | one litter |
| **Fact line** `Born 13 · Alive 12 · Dead 1 ›` / `day 3 · born Sep 26` | piglets / the litter | the three ledger numbers above and the day-age; the line is the door to the litter's record page | now | one litter |
| **Identify line** `notch · {k} of {n} identified` | alive piglets | Identified of Alive, on an all-piglet notch farm | now | one litter; the door to S4 |

### Move (slice #11, `move.html`)

Counts the Move sheet, its receipt and the receiving litter print. A Move is one record that changes both litters (`12 → 10 · 9 → 11`); it opens only on a litter whose farrowing is locked or ended by the sow's death.

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Moved** 转移头数 (`Move 2 · B06 → B04`) | piglets | the piglets one Move takes from the source litter and adds to the receiving litter; untagged: a count; tagged: the ear tags picked | stamped at Save; one record | one Move, two litters |
| **Before → after** (`12 → 10`) | piglets | a litter's Alive just before and just after this Move, printed for both litters before Save and on the receipt | the moment of Save | one litter each side of one Move |
| **Arrived** 转入 (`1 arrived`) | piglets | piglets a Move added to this litter, while any treatment they brought is still owed, unknown or to check | from the Move until those items resolve | receiving litter, per Move (`from crate B09`) |
| **Owed (from a move)** 待处理（转入） | piglets | arrived piglets whose source had done none of a dose; they owe it here even when this litter is done for it (the litter goes back to due for them) | from the Move until recorded, skipped with a reason, or task end | receiving litter, per scheduled dose |
| **Arrive done** 已做，随猪带入 | piglets | moved piglets whose source had done a dose for every piglet; the evidence (who, when, source crate) travels with them and they do not owe it here | carried with its original stamp | receiving litter, per scheduled dose |
| **Check on the pig** 看猪确认 | piglets | arrived piglets from a part-done source for a visible dose (teeth, tail, castration, identity): no question is asked at the Move; the hand looks when recording | from the Move until resolved by quantity: `How many already had it?` (0…n); the rest recorded now or left owed | receiving litter, per visible dose |
| **Unknown — check spray mark** 情况不明 — 查看喷漆标记 | piglets | as *Treatment unknown after move* above: the invisible dose answered `Don't know` at the Move (iron, coccidiosis, health shot) | from the Move until resolved by quantity, as *Check on the pig* | receiving litter, per invisible dose |
| **Arrived done** 转入已做 (`8 owed · 2 arrived done`) | piglets | arrived piglets that carry a dose done in their source; excluded from the receiver's owed count, so its one-tap Record opens at the owed number, never all alive | carried with the source's stamp | receiving litter, per dose, per source |
| **Already had (check outcome)** 已经做过（确认） | piglets | arrived piglets a hand confirmed already had a dose; written as a check with who and when, never as a treatment record | stamped at the check | receiving litter, per dose |
| **Source after a Move** (`Iron 6–8 of 8 · check`) | piglets | the source's done count for a part-done dose after an unknown or visible departure: a range, never rounded up to all done; a Yes answer debits n exactly | from the Move until checked | source litter, per dose |
| **Explaining Move** 解释性转移 | one Move | a Move that pairs an open unexplained loss with an open unexplained gain (`explains: [loss, gain]`); Alive changes by 0 on both litters, both open lines close, Moved out/in are written | stamped at Save | two litters |
| **Moves** 转移记录 (`Moved in 3 · 2 moves`) | Move records | every Move on this litter, in or out, each one correctable through Edit as one record | cumulative, stamped | one litter |
| **Sow with no piglets** 无仔猪的母猪 | sows | locked sows in the room whose litter is at 0 alive (nurse-sow candidates); listed apart from the age-sorted litters | now | one room |

### Count and explain (slice #10, `count.html`)

Set count records the number seen; the difference against the ledger's Alive is written as one unexplained gain or loss, stamped, with no reason asked. Explain shows the open lines one by one with what could close them. Every figure is the ledger's (`select.countDraft`, `select.explain`, `select.counts`).

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Seen** 看到 (`Seen in A02` · `12`) | piglets | the head count the worker saw in the crate: one observation, never a sum of taps; the draft opens at Alive without the open line (what a recount compares with) | the draft; its observation time is the last change to it, and Save stamps that time | one litter |
| **Record says** 记录存活 (`record says 11 piglets · 2 piglets missing`) | piglets | the ledger's Alive now, and the litter's open line beside it | now | one litter |
| **Difference** (`2 fewer · Save writes unexplained loss 2 piglets`) | piglets | Seen − (Alive + open loss − open gain); a recount that matches says `The 2 piglets missing are back · nothing left open`; one that differs `Replaces the open line · …`. A gain adds `what it was given is unknown` | the draft | one litter |
| **Missing tagged piglets** 少了的已标识仔猪 (`pick at least 1`) | identity rows | the identified piglets a lower count names as missing: at least rows − Seen (what the untagged piglets cannot cover), at most the loss; rows counted missing on the open line are back on the roster | the draft; stamped with the count | one litter |
| **Untagged** 未标识 (`3 piglets untagged`) | piglets | (Alive + open loss − open gain) − the rows on the roster | now | one litter |
| **Kept count** (`Set count 10 piglets · counted 06:00 · not saved · record says 12 piglets`) | one draft | a count on this phone not yet saved, saved to the phone on every change with its observation time and the counts this phone had then. Stale — Save waits for a recount — when a newer count reached this phone after it (`L.M counted 11 piglets at 09:05 after this · count again before saving`; same-device order, never clocks between devices), or when this phone's clock, read at each check, says it is older than a visit (90 min). Any change to it is a fresh observation | until Save or Clear | one litter, this phone |
| **Count receipt** (`Saved · unexplained loss 2 piglets`) | piglets | only the change this Save made: the line it wrote (numeral red for a loss, blue for a gain), the line it closed (`closes unexplained loss 2 piglets`, green), or `same as the record`. Totals stay in the record | the last count on this phone | one litter |
| **Open line** (`Unexplained loss 2 piglets`, `… · of 3 piglets` once part is explained) | piglets | the litter's one unexplained item's open part (a recount supersedes the earlier line); the `of` figure is the item's size when counted | from the count until a death, a Move or a recount closes it | one litter |
| **Record said** (`record said 12 piglets`) / **Recount of** (`Recount of 10 piglets · now 13 piglets`) | piglets | the base the count's difference was taken from (Alive without the lines it replaced, `sizedAgainst`); a recount names the count whose line it replaced instead | the count's place in the log | one litter |
| **Suggestion** 建议 (`B08 gained 1 piglet` · `both lines close` · `5 min`) | one open line | an open line of the opposite sign on another locked litter; the Move it proposes carries min(the two open figures), naming the loss's missing rows; listed only when the replay accepts that Move. Line 2 says what closes and what stays open (`gain closes · loss 1 piglet stays open`); the rail gives the minutes between the two counts. Ranked: the same unit first (cross-unit allowed), then by minutes; three shown, then `n more suggestions` | now | two litters; never proof, never paired until the worker saves the Move |
| **Which tagged piglet** (`Which tagged piglet is it?`) | identity rows | when a suggested Move carries fewer piglets than the loss's named missing rows, the worker picks which rows it carries; Move waits until they are picked | the draft | one Move |
| **Move from another crate** 从其他栏位转入 | one Move | on a gain line: the Move sheet with this litter receiving (also a sow-died crate — the only way to close its gain) and the source picked by the worker; it explains the gain only (`explains: [null, gain]`), so the source's Alive falls and this litter's stays; n is capped at the gain. A source with an open loss is flagged (`loss 1 open`) and the worker may tick `Also close B06's unexplained loss of 1 piglet` (`explains: [loss, gain]`) | stamped at Save | two litters |
| **Explain totals** (`Open now · 3 piglets lost · 1 piglet extra`) | piglets | sum of the open lines shown (a litter, or a unit from its drift strip); the same figures as the room's strip | now | one litter or one unit |
| **Counts** 计数记录 | count records | every Set count on this litter, newest first (in the order this phone received them); `stands`: the count no later count saw and none disputes; `replaced by the 09:50 count`: superseded by a count that saw it; line 2 is what it wrote when applied, never against the phone's base | cumulative, stamped | one litter |
| **Two counts disagree** 两次计数不一致 (`G.H 13 piglets · L.M 12 piglets · counted without seeing each other, neither stands` · `Count A07 again`) | count records | counts of different numbers neither of which saw the other (device clocks never order them): both kept under sync review, neither stands, neither writes a line; a new count that saw both settles it | until that count | one litter |
| **Phone saw** (`L.M's phone saw 14 piglets`) | piglets | the Alive the writing phone had when it counted (`baseAlive`); display only, never summed | the count's stamp | one litter |
| **Sync review** 同步待核对 | the standing count | it did not see a death, Move or weaning recorded meanwhile (`12 piglets is the count that stands · Count A07 again`), or a count tapped earlier arrived after it | until a later count stands | one litter |
| **Task ended** (`Task ended Oct 17 · Treatments are closed. The count still records.`) | the task | End closes treatments; counts, deaths and Moves keep recording (RULINGS Q5) | from End | one task |
| **Weaned** (`D02 was weaned Sep 28 (11 piglets). There are no piglets to count.`) | the litter | a litter weaned out with Alive 0: the count door gives the reason and the Move-in door (nurse sow) | from weaning | one litter |

### Record for several litters (slice #7, `bulk.html`)

One dose for several litters of one unit in one act. Each litter's record is exactly its litter-sheet one-tap (every owed piglet, no reasons); every figure comes from `select.bulkDraft`. Owed, Deferred, Possible double treatment and the stamp keep their definitions above. Only a litter the act can record is ticked; every other row is a door (›) to its sheet.

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Owed now** 现在待处理 (group; row `12 piglets owed`) | litters; piglets on the row | litters in the task, alive, whose dose is due or late with Owed > 0 and nothing to ask (no deferred piglets, no unknown arrivals, window not missed, not castration). The row's figure is the litter's shown Owed: what its record will treat. After End: only arrivals after End that owe the dose (`moved in after End`), n = those arrivals; a litter outside every task holding arrivals that owe it reads `moved in · litter outside the task` | now | one unit, one dose |
| **Record on its own sheet** 需在本窝页面记录 (group) | litters | litters that owe the dose with something the bulk act never asks: deferred piglets and their reason (`2 owed · deferred: weak`), unknown arrivals, a missed window, castration (`Count males on the sheet`). A door, never ticked | now | one unit, one dose |
| **Done today** 今天已处理 (group) | litters; records | litters with nothing owed for the dose and at least one record of it stamped today; each record's `time · who · piglets`, and `{n} records — check` (amber) when they collided. A door | today | one unit, one dose |
| **Not due yet** 尚未到期 (group; `Due in 2 days`) | litters | litters whose day-age is below the dose's due day; days = due day − day-age. Early records stay deliberate, on the sheet. A door | now | one unit, one dose |
| **Litters done on earlier days are not listed** | litters | a quiet line: litters whose dose was finished before today are left out | now | one unit, one dose |
| **Ticked** `{k} ticked · not recorded` (room door) | litters | the ticks: a draft on this phone per unit and dose, kept on every change and on Close, restored on reopen, cleared by the commit; intersected with the litters that can still be recorded and written back on bulk entry and on every room render, so the door never claims more. `Tick all owed` ticks in-task owed rows only | until Record | this phone |
| **Bar summary** `4 litters · 46 piglets · not recorded yet` | litters, piglets | of the ticks: the litters the commit would record and their Owed summed by the ledger's replay | now | the ticks |
| **Review {k} litters** 核对{k}窝 / **Record for {n} piglets** 记录{n}头 | litters / piglets | the bar opens the review for k litters (commits nothing); the review's primary commits n piglets. Double-tap guard: only the rest of the tap that opened the review (or committed) is swallowed — a tap within 350ms within 24px of it — and the button under it wears the pressed face meanwhile; any other tap acts at once | the tap; one stamp for every record | the ticks |
| **Review** (`Record iron · day 3`) | litters, piglets | the counts (`4 litters · 46 piglets · 2 litters already done · 3 litters not due · 1 litter on its own sheet`, the last three being the unit's other groups), each litter's quantity (`A02 12 piglets · …`), `{k} litters count late`, and only the ticked litters that no longer match (`Not recorded · changed since ticked`, doors) | now, before commit | the ticks |
| **Contract** | per litter: piglets, alive, dead, moves, counts | what the review showed per litter, frozen when Review opens and never rebased by a sync (the drawer re-renders against it; Back drops it). At Record the plan is re-read: equal → recorded; only deaths since (alive and owed both fell by the dead, no move or count) → recorded at the lower number and named; any other change (a move in or out, a count, a death plus an arrival) → not recorded (`changed since review · 13 piglets now · record on its sheet`); a litter no longer listed → `not recorded · no piglets owe it now`; one finished by another phone → `done {t} · {who} · {n} piglets on another phone · nothing added` | review → Record | each reviewed litter |
| **Receipt** `Saved · iron · day 3 · 2 litters · 21 piglets` / `A04 11 piglets` / one line per other outcome | litters, piglets | what this commit recorded, then one line for every reviewed litter that was not recorded as reviewed (died, changed, gone — with who and when when another phone recorded it —, done elsewhere, refused with its reason, `L.M recorded 10 · record the 2 on its sheet`). `· N litters count late` counts scheduled doses only, never catch-up. Kept until Close | the commit | this phone's last bulk act |
| **Possible double treatment (bulk)** `{code} · also recorded {t} · {who} · {n} piglets · possible double treatment · both kept` | records | a record this phone wrote offline and another phone's record of the same litter and dose that neither saw: both kept, flagged, never merged (RULINGS Q8); the litter's row door leads to its sheet, where Edit voids the dose that was not given | from sync until resolved in Edit | one litter, one dose |
| **Task ended · catch-up for piglets moved in after End** | litters | after End the page lists only catch-up rows; the room's door is left out when there are none | after End | one unit |

**Commit rule.** The review's contract is re-read against the log at the tap and written with the store's `commitAll` under one stamp: all-or-nothing for the litters that still match, so no half-written set; a litter that moved is left out and named. Per-litter commits would give n stamps and n reflows (scenario M-2 wants one); an all-or-nothing write of every reviewed litter would refuse real treatments because of one litter. A commit the ledger refuses is said with its reason in the review (`Not recorded · the task has ended`).

## Farrowing room list (分娩 · 产房)

Words the room list, the allocation sheet and the Task overview print, defined as **entity · population · time · scope**. Owner decisions of 2026-10-10: `features/farrowing/PRD.md`, Decisions.

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Awaiting** 待产 / **Active** 分娩中 | the sow | Awaiting: nothing recorded (live total zero). Active: a live total above zero, not finished | now, from the record | one sow in the room |
| **Done** 已完成 / **Sow died** 母猪死亡 / **Aborted** 流产 | the sow | Done: the litter is finished. Sow died: her death ended the session. Aborted: an abortion (流产) was recorded. Together they are the finished states | from the record that ended her session | one sow. Aborted is the one word for the event; "miscarriage" is not used |
| **Alive** 存活 (on a room row) | piglets | the live piglets recorded on her record | now | one sow. A row shows recorded counts only: alive always, dead only above zero, never Born, never an expected or carried count |
| **To allocate** 待安置 | piglets | the live piglets on a dead sow's record that are not yet hand-reared here, on another sow, in a rearing pen, or recorded dead | from her death until each has a place | one sow. Printed `{n} to allocate` on her row and `{n} piglets to allocate` as the sheet title |
| **Hand-reared** 人工哺育 | piglets | piglets kept on the dead sow's record and raised by hand in her crate (bottle or milk replacer) | from the choice, while any remain | one sow. Printed `{n} hand-reared`; piglet care continues on her record |
| **Left the task** 已离开任务 | sows | sows off the room list: Aborted with no live piglet, or Sow died with no piglet left to allocate or hand-rear | from the moment the last piglet has a place or none was alive | one task. Printed once on the Task overview as `Left the task · n aborted · n sow died`; they are no longer in Done · Active · Awaiting, so every total still adds up (`7 / 18` once one of 19 has left) |
| **Rearing pen** 代养栏 | a farm place | a pen the farm keeps for piglets without a sow (a "rescue deck") | farm configuration | one farm. Whether the farm has one is a farm-level option; its configuration is open |
| **Need you** 需处理 / **Farrowing** 分娩中 (the Pen map legend) | pens | need you: pens where a sow the list shows is at the animal row's act level (overdue, or sow died with piglets to allocate). Farrowing: else pens where one is farrowing now. Each is a count of pens, never of sows | now, from the room list under the current tab and filter | one room. A level with no pen is not printed |
| **Entrance** 入口 (the Pen map band) | a farm place | the door of the room, drawn at the top of the pen map: pen 1 is nearest it | farm layout | one room. The map is drawn from the door, whichever way the lanes run |

## Count grammar

The count leads the word and the unit is written: `{n} piglets`, singular `{n} piglet` (`pp.common.unit.piglet.one` / `.many`, `PP.tn`); zh has one form and no space between numeral and classifier (`14头`, `3日龄`). Ruled anchors that stay as they are: `born {n}` and `day {n}` (en), `Saved · +{n} this visit` and `Saved · {n} died this visit` (farrowing's, under `fr.*`; a processing receipt names its outcome and is registered by the slice that writes it), and label-then-count headers such as `Dead 6` and `Unexplained loss {n}`.

## Verbs

Buttons name the act. The register is `ux/laws/strings.json` (`verbs`); an action string starts with one of these.

| Verb (zh) | Meaning |
|---|---|
| **Record** 记录 | commit an act or observation |
| **Edit** 修改 | correct something already posted; stamped, original kept, corrected value amber |
| **Set count** 设定头数 | assert the head count seen; the difference is written as an unexplained gain or loss |
| **End task** 结束任务 | close the task for the batch; manual only, hold-to-commit, with a receipt |
| **Move** 转移 | move n piglets from one litter to another in one record that changes both litters |
| **Back** 返回 | leave a screen and keep any draft on the device; pure navigation |
| **Clear** 清除 | discard the draft; a text action, present only while a draft exists |
| **Save** 保存 | commit a staged draft as one stamped event |
| **Close** 关闭 | leave a sheet that saves per tap; names the sheet, not the data |
| **Finish** 结束 | end a farrowing; always `Finish farrowing` |
| **Lock** 锁定 | freeze Born at the end of farrowing; hold-to-commit |
| **Scan** 扫描 | read an ear tag with the camera |
| **Review** 核对 | open what an act will write, per subject, before it is recorded; commits nothing (`Review 4 litters`) |
| **Tick** 勾选 | choose subjects for one act on several; nothing is recorded until Record (`Tick all owed`) |
| **Untick** 取消勾选 | take one subject out of a selection; the subject is not deleted |
| **Delete** 删除 | erase an attachment (a photo) for good; destructive, red, asks first |
| **End walk** 结束巡查 | end an inspection walk and list what it recorded; the walk is not a task |
| **More actions** 更多操作 | open the sheet of the other acts for the subject; lists acts, records nothing |
| **Show** 显示 | apply the filter and return to the list; commits nothing |
| **Tag** 打耳标 / **Notch** 剪耳号 | give a piglet (Tag also a breeder) an ear-tag or ear-notch ID |

Banned: **Submit**, **Confirm**, **Complete**. The design system README's "Confirm & next" example is superseded by the rulings.

## Phone app words: Home, the unit and tasks in a room (milestone 1)

One word per thing on Today, a step's rooms, the unit page and the tasks inside a room. These come from the owner's rulings on the canvas (December 2026) and are the words the [node cards](../../docs/design-workflow/node-card.md) use. They become law for the atlas when the milestone is agreed; until then a node card that needs a new word adds it here, with the ruling or the reason.

| Word | Means | Not | From |
|---|---|---|---|
| **Today** | the worker's plan for the day: numbered steps | the day's tasks as a flat list | owner, 10–11 Dec |
| **Step** | one numbered piece of Today, titled by what you do ("Check heat, then walk") | a building or room name as a title | owner, 11 Dec |
| **Room** | one unit inside a step; a step's rooms are paged ("Room 2 of 3") | unit, house, section on screen | owner, 11 Dec |
| **Pen** | a place in a room, named by lane and number (`C05`, `A14`) | "Pen 14" | owner, 8 Nov |
| **Stall** | one sow's place inside a stall row or a group pen | crate (farrowing only) | |
| **Pigs** | the animals in a pen, in counts and buttons | animals, heads (except in a ledger) | owner, 8 Dec |
| **Tag** | the pig's ID, shown as its last 4 digits on the map and in cards | ear number, ID number | owner, 8 Dec |
| **Room walk** | the one walk through a room that carries its jobs (backfat, feed change, monitor, temperature, asks) | inspection, round | owner, 11–12 Dec |
| **In heat** / **Signs** | the two heat check answers; stepping on means not in heat | Standing, Yes/No, Not in heat as a button | owner, 30 Nov and 12 Dec |
| **Feed change** | a step on a feed curve today, one line per curve change | feed adjustment (a one-pig deviation is an action) | owner, 12 Dec |
| **Monitor** | pigs to watch on the walk: a number, never a completion | to treat (a treatment is its own task) | owner, 12 Dec |
| **Finish** | close a task in this room (heat check, room walk) | Done, Complete | owner, 12 Dec. Extends the verb above, which was farrowing only |
| **End** (a task) | stop a task for the whole batch before every room is done | Cancel, Stop | owner, 2 Nov |
| **Open** (`3 open`) | jobs on a walk left undone when it was finished | skipped, missed, incomplete | driver, 12 Dec |
| **Ended** | a task closed for the batch by End; shown with a flag, never a tick | cancelled | driver, 12 Dec |
| **Back** / **✕** | Back goes up a level; ✕ closes a drawer with levels | | owner, 16 Oct |

"End walk" in the verbs above was retired with the walk header round (PR 314, 3 Nov).

## Room list (仔猪处理 · 单元)

Slice S1 (`room.html`). Owed, missed, open loss/gain and net drift keep the definitions above. The four lenses partition by the same test on every fixture:

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Owed** 待处理 (lens `Owed {n}`) | litters | litters in the task with at least one dose doable now: due today or late. A litter whose only outstanding items are missed leaves this lens; a litter with a live dose and a lapse leads with the live dose | now | one room; unit: litters |
| **Done** 已处理 (lens `Done {n}`) | litters | litters with every dose due today recorded today, nothing owed and nothing missed | today | one room; unit: litters |
| **Later** 之后 (lens `Later {n}`) | litters | litters in the task with nothing due today and nothing recorded today; includes litters whose only outstanding items are missed | now | one room; unit: litters |
| **All** 全部 (lens `All {n}`) | litters | every litter in the room, including those not in the task | now | one room; unit: litters |
| **Finished litter** 处理完毕的窝 | litters | a litter with nothing owed, nothing missed and no next dose: every configured treatment is done; sits in Later with `All treatments done` and its last record stamp (in Done on the day of that record) | now | one room |
| **Coming up** 接下来 (block) | litters | on an empty Owed pile: litters whose next dose falls soonest, not tied to the Later count (a litter done today can appear here) | now | one room |
| **Litters owing today** (lead figure) | litters | the Owed count as displayed: held rows included, and under an active filter only the filtered litters | now | one room |
| **Piglets on a row** | piglets | owed rows: piglets still needing the oldest dose named on line 1; castration counts males (`6 males`); partly-done rows print `{left} still owed` of the dose's population; Done and Later rows: alive | now | one litter |
| **Due {n} days ago** (red) | days | whole days since the oldest dose still owed was due; `due yesterday` at 1 | now | one litter. Late is still owed |
| **Window ended day {n}** (amber) | day-age | the treatment's console last age-day, on a missed litter's row | fixed by the treatment | one litter |
| **N records · check** (amber) | records | two or more records from different hands for one dose (possible double treatment); the flag lives on the litter page | until resolved | one litter |
| **Open loss / gain on a row** | heads | appended last on line 2 of any row, whatever its state, including a litter not in the task (`loss 2 open` red, `gain 1 open` blue) | until explained | one litter |
| **Net drift** | heads | open gains minus open losses, signed with unit (`−2 piglets`); printed only while both a gain and a loss are open | now | one room |
| **Sow died** 母猪死亡 (chip) | litter | the litter's sow died; line 2 still shows what the litter owes, and the chip outranks `Farrowing not locked` | until weaning | one litter |
| **Litter found by tag or notch** | piglets, litters | every piglet whose current identity row matches the full tag (6 digits), the last 4 digits of a tag, or a notch (`n-n`, separators trimmed); a notch may match several litters; a match outside this room prints its unit or `weaned` | as of the latest stamped change | all rooms; opens the litter with `&piglet=` |

Recency words on a row come from the record's timestamp: `1h ago` under a day, `yesterday`, `N days ago` to six, the date from seven days.

**Developer note: hold, then depart.** A row that a hand's record or a sync moves out of the current lens stays in place for 800ms of idle (any touch or scroll resets the timer), flashes `green-wash`, then leaves. The same law covers rows changed by another worker (`PP.sync`).

**Missed, one term.** English `missed`, Chinese `已过处理期`, on the row, the filter and the `n litters missed a treatment ›` line.

**On-time KPI (T-27) is not on the room.** The room shows what is owed now; the on-time share (marks on or before the planned day over scheduled marks, early counting as on time) is a task-level figure that belongs to the Task overview and End review (slice S9) and to the console. The room's header door `Task overview` leads there (`end.html?state=overview`); End task is never in the dock.

**Registry exception.** If the string registry itself fails to load, the page prints one hard-coded English line and a Retry button, because there is nothing to look strings up in. It is the only unregistered visible text on the page.

**Last record (header).** The newest stamped event of any kind in the room: a treatment, a Set count, a Move, a death or an Edit, printed with its own words (`Set count 11 · D03 · 1h ago · G.H`), so a just-made record stays findable after its row departs.

**Rail glyphs.** Every litter row ends in `›`, done rows included: RULINGS "Names and glyphs" reserves ✎ for editing a locked figure (one glyph, one meaning), and RULINGS outranks the README row law's ✎-when-done. This reverses the round-1 decline.

## Ledger module (`ux/tasks/piglet-processing/ledger.js`)

One module computes every figure above from the litter's events; pages render its output and its selectors and hold no ledger arithmetic of their own. `derive(events, config, { today })` replays the log and returns per litter, per room, `rejected[]` (event, reason, detail), `flags[]` and `ended`; `append(events, event, config, opts)` also returns `dependents`, the earlier records the new event made invalid. Tests: `tests/ledger.test.mjs`.

**Config.** `doses` (id, tx, due day-age, optional last age-day, visible, castration, product + amount), `identity` (scheme, who, day), optional `task`, or `tasks[]` for several (each `id`, `litters[]`, `ended: {at, who}` when End is not in the log, `farrowingTask: 'open'` while the batch's farrowing task is open).

**Events.** `farrowed` (born, dead at birth by cause, locked; the sow's `tag` and `parity`; the birth litter weight set at Finish) · `birth_weight` (kg; only when missing) · `litter_weight` (kg, weigh day-age) · `sex_counts` (boars, gilts among piglets without a row) · `count` (observed, the Alive the device saw, `missingRows` naming identified piglets not found) · `death` (lines by cause or by identity row; `lossAlloc` or `fromMissing`) · `sow_died` · `move` (from, to, n, rows, per-dose answers yes/no/unknown, optional `explains: [lossId, gainId]`) · `treat` (dose, n, deferred n + reason, exempt n + reason; castration as castrated + not castrated by reason, `females` for arrivals of unknown sex; `target: 'unknown'` records the dose on unknown arrivals) · `check` (arrivals: had / lacks, optionally one `group`) · `identity` (add, edit, withdraw, close; names the litter that holds the row) · `correction` (one act: `changes[]` of `{ target, set | void | restore, fresh? }` — a treat, a Move, an identity row, a close or a **count**) · `resolve` (a held body: `held`, `answer` one | two) · `weaned` (n, rows) · `farrowing_task_ended` (task?) · `end_task` (task?). Every event carries `id`, `at`, `who` and optionally `seen`: the ids the device had when it wrote it. Without `seen` the event saw the whole log before it. Device clocks never decide a conflict.

| Derived term | Computed from |
|---|---|
| **Alive** | Born − Dead − Moved out + Moved in − open loss + open gain − Weaned; `balances()` checks it. Never below 0: an event that would take it there is refused; an untagged Move above a source without rows is clamped and flagged `sync review` |
| **Born / Dead** | the `farrowed` figures; while the farrowing is open a death adds to both (Born = Alive + Σ Dead) |
| **Unexplained loss / gain** | one item per Count, `observed − Alive now` (never against the device's base, so two counts of one crate never sum). Open = qty − what deaths and Moves took from it. Never netted |
| **A recount never closes a line** (RULINGS round 3, Q12 kept) | unexplained lines close only by a death or a confirmed Move. A later count is an observation like any other: sized against Alive now, it writes its own line. A **mistaken count is corrected through Edit** — a `correction` on the count (withdrawn, or `observed` set), stamped, the original kept, gated on the whole log like any correction (refused, `changes_later`, while a later body or Move draws on its line) — and its line goes (`select.edit` lists `counts`; the record page shows `count` / `count_void`). Two causally concurrent counts of different numbers disagree (`count_conflict`, sync review): both kept as observations, neither writes a line (the line the first one wrote is held `disputed`), the same in either arrival order, until a later count that saw them settles it (`settledBy`); concurrent counts of the same number agree. A count that arrives after a count that saw it writes no line (`count_order`). Counts are refused only before the lock (`farrowing_open`) and on a weaned-out litter (`weaned`); after End they record (RULINGS Q5) |
| **Explained** | a death's allocation or a Move's `explains`: the named side relabels, Alive does not move there. Allocations aggregate per loss; untagged bodies and untagged Moves spend only a loss's unnamed part — a named missing piglet's share is spent by that row's death or Move, once |
| **Held body** (RULINGS round 3) | a body allocated to a loss already spent — the same body recorded twice by two offline phones — is **held**: not applied (Dead and Alive stay), flagged `sync review` (`held_body`), listed in `held[]`, until a `resolve`: `one` (the duplicate withdrawn) or `two` (applied now as a plain death). Never silently a second death |
| **Owed** (`owedStored` the reading, `owed` shown) | every live-born piglet owes every dose (castration: nothing until its first record counts the males); births after a pre-lock mark, arrivals that owe it, gains before the first record and a check's `lacks` add; untreated piglets moving out take away. A record leaves `left` — what remained in its writer's view (its alive and owed as seen). The reading is the minimum, over the frontier (records no other record saw), of `left` plus the changes that record did not see: order-independent, and overlapping records never prove a deferred piglet treated beyond what one record's own count proves. When alive reaches 0 the population is gone (a zero point): its debt, unknowns and evidence do not re-attach to later arrivals. An explained gain answered Yes lowers owed only if no record has absorbed the gain since. Shown as `min(reading, Alive)`; `owedFrom` says why (deferred, `born_after_mark`, `arrival`, `gain`, `lacks`) |
| **Tap guard / possible double treatment** | a record is judged first in its writer's view: a writer that had seen the dose done records nothing (`nothing_owed`). Records neither of which saw the other — ordinary or on unknown arrivals — are both kept and flagged **possible double treatment** |
| **Treated** | Σ n of the litter's own records for the dose (including records on unknown arrivals); history, never retired |
| **Deferred / exempt** | deferred: the largest deferral among the frontier records, capped at owed. Exempt: Σ exempt piglets (castration: hernia, cryptorchid, kept boar); hernia and cryptorchid also write a litter note |
| **Missed** | owed, when today's day-age is past the dose's last age-day |
| **Unknown after move / carried from move** | groups, one per arrival or gain; a group carried by named rows retires or travels with each row (death, missing, Move, weaning, withdrawal). Unknown resolves by a `check`, a `treat` with `target: 'unknown'`, or the explaining Move of that gain. **Exclusive per dose:** owed ≤ Alive, unknown ≤ Alive − owed, carried ≤ the rest — so no figure counts more piglet-doses than exist |
| **Early / late / after window; on time** | a record's day-age against the dose's due day-age and last age-day; early counts on time. A litter × dose is on time when owed **and** unknown both reached 0 by its due day-age (`fullAt`) |
| **Identified / rows** | `liveRows`: rows here with status alive. A departure the untagged piglets cannot cover names its rows: refused online (`name_the_rows`); an offline writer that could not know the rows is kept and raises `identity_reconcile` (`identity.conflict` = rows above Alive) until a count names the missing, a death or a withdrawal settles it. Statuses: alive, missing, dead, weaned, withdrawn; rows are never deleted. `distinct` counts a same-tag pair once (Identified is `min(distinct, Alive)`). **Same tag**: `identity.sameTag[]` lists every tag held by two rows still in a litter (a sync pair here, or the same tag on another crate), and each row's `alsoOn` names the others; `select.findId` looks up a value being typed |
| **Birth litter weight** | `farrowed`'s weight (by Finish), else a `birth_weight` recorded here only when missing: a writer that saw it set is refused (`already_recorded`); one that could not have is kept in `birthWeightConflicts`, flagged `birth_weight_conflict`; the first stands until a correction withdraws the other |
| **Weigh-day litter weight** | `weights[]`, one per weigh day-age: a second weighing that day by a writer that saw the first replaces it (kept in `replaced`); one from a phone that had not seen it is kept beside it (`conflicts`, flagged `litter_weight_conflict`) — never "the later save wins" by clock |
| **Boars / gilts** (`sexCounts`) | identified rows by sex, plus the saved counts for piglets without a row (`sex_counts`, never above the unidentified), consumed by later rows of the same sex; an unsexed row leaves the split `unresolved` (never printed past Alive) |
| **Sync review** | a held body, a Move clamped or naming more than is open, a count concurrent with a death, Move or weaning, a second death of one row, `identity_reconcile` |
| **Task** | A litter belongs to the task that lists it (`task` on the litter; several tasks per config). `treat` on a litter outside every task is refused (`no_task`): a litter with no task records deaths, counts and moves — treatments not (RULINGS round 2, Q18). A nurse sow from a previous batch **joins the task** when task piglets are moved onto her (RULINGS round 4: `nurse`, `earlier`; see note 14); a litter with no task piglets stays outside (`recordable` false). End is `end_task` in the log, refused while the batch's farrowing task is open (`farrowing_task_open`, RULINGS Q5). **After End no new treatment marks** (RULINGS round 3, Q5 clarified): a writer that saw End is refused (`task_ended`) whatever its clock; a treatment done after End on a phone that had not seen End is **kept as evidence** (`afterEnd[]` on the dose), stamped, flagged `after_end`, **never counted** (not in owed, treated or on-time); piglets moved into an ended litter keep their owed doses as **not done** (no catch-up; the bulk door is omitted). A mark stamped before End and synced after it is applied and flagged (`arrived_after_end`, map provisional); a correction's `fresh` mark is flagged `correction_after_end`; a mark withdrawn or lowered after End is `not done · corrected after End` (`notDoneAfterEnd`, `select.litter().correctedAfterEnd`). Deaths, counts, moves, identity and corrections keep their permissions. `movedOutAfterEnd` lists piglets moved out after End with the owed doses they took. End freezes the closure figures (`ended.snapshot`, from the log as it stood at End) |
| **Room: open loss, open gain, net drift** | Σ open items of the room's litters; net drift = open gain − open loss |

**Selectors.** Drafts are validated by the same replay `append` runs, with the page's stamp, so a draft is gray for exactly the reasons `append` would refuse it (`task_ended` included), and its effect is the replay's result. `select.room(derived, { room, lens, filter, missedOnly })`: lens membership (Owed, Done, Later, All, as in *Room list*), rows in walk order with line-1 doses oldest first and per-dose counts, missed tokens, next obligation, lead figure, drift strip, coming up, last record. `select.litter(derived, id, { drafts, stamp })`: owed now with the one-tap figure, **treatments left** (`dosesLeft`: what can be done now — a missed dose is not one) and **unfinished** (`unfinished`: owed or missed, `1 missed`), recorded with stamps, later, the after-End evidence and corrected-after-End facts, held bodies, and treat drafts (owed, not treated, why, the event, the dose after). A wrong-litter correction's fresh record keeps the original act's time and hand (the correction carries its own); its timing and on-time are judged at the receiving litter. `select.deathDraft(derived, litterId, { tallies, picks, k }, stamp)`: causes by phase, roster, cap, kMin / kMax for the missing, why (the drawer's own steps first, then `append`'s), the event, Alive after. `select.moveDraft(derived, { from, to, n, rows, answers, explains }, stamp)`: clamp, before → after on both sides (unchanged on an explained side), carry per dose, the questions to ask, the source's coverage range, why, the event. `select.end(derived, { task })`: `atEnd` (frozen at End) and `now` (live, amendments since End included) — each with unfinished litters and piglet-doses by litter (owed, missed, not due), per-litter totals `litters[id]` (done, owed, unknown, missed, not due, males uncounted, on time n of k, excluded, unfinished), progress, the on-time share (litter × dose fully recorded by its planned day over those recorded or due; a dose recorded early — iron d14 on d3 — counts on time; only an **unrecorded** not-yet-due dose is left out; before End a dose due today and unrecorded is left out, at End a dose due on or before the End day and never recorded counts against), identity done, moved out after End. A correction after End changes `now`, never `atEnd`. Castration before its first record reads `males: 'uncounted'` in every selector (pages print `males counted as you cut`); `select.room` counts every record in a collision (`n records — check`); `select.moveDraft` leaves out doses not yet due at the receiver.

**Page concern.** Unsaved drafts live on the device; the ledger cannot see them. End review must warn from the device's own drafts before End.

**Shared fixture** (`fixtures.js`, ticket #19). Every page opens one variant of one event log + config (Unit 7, Unit 8 for cross-room cases; `?data=` names the variant) and renders the selectors above; a page state is a variant plus UI state. Commits go through `append` and stay in the tab's log (sessionStorage), so a record on one page shows on the next. Facts the ledger does not hold travel beside it in the fixture: the farm's notch litter number and drafts held on the phone (the sow, weights and boar/gilt counts are ledger events since #18 follow-ups).

### Known limits (not fixed before merge)

Each with the event sequence that shows it.

1. **Non-record changes are sized when applied.** A Move answered No lowers owed by `min(n, owed then)`. Litter 10; online record 4 treated + 6 deferred; an offline Move of 8 answered No (saw only the birth) lowers owed by 6, not 8 — the contradiction (8 untreated leaving, 6 untreated known) is clamped, not flagged.
2. **Untagged departures keep evidence and unknowns uncertain.** Move 1 untagged Yes into R (carried 1); an untagged death in R. The group stays; only the exclusive display (carried ≤ Alive − owed − unknown) bounds it. Named rows retire exactly.
3. **A `check` or unknown-target `treat` without `group` resolves the oldest group.** Two untagged arrivals, unknown, from S1 then S2; `check had 1` with no group resolves S1's group whichever piglet the hand looked at.
4. **Skip reasons and exemptions do not travel with moved piglets.** A defers 2 weak; Move 1 answered No into B: B owes 1 as `arrival`, the reason `weak` is not carried.
5. **Arrivals keep their own age and schedule** (scenario round 1, R1-4). Owed piglets are grouped by age (`groups`: own, or arrival from a crate with its birth day, day-age, status, lateBy, inDays); the dose's status is its most urgent group's. Day-1 piglets moved into a day-5 litter owe iron in 2 days, not late; the not-yet-due can be deferred `not_due` and return on their own day.
6. **A stale identity op after a Move is refused, not routed.** Row r1 moves B09 → B02; an offline edit naming B09 is refused `row_in_other_litter` (the detail names B02).
7. **A stale writer's Alive is the sum of the Alive changes it saw.** A count's change is sized against the ledger when applied, not against the writer's base; `baseAlive` is kept for display only.
8. **Concurrent records on unknown arrivals both add to Treated.** Two phones record the one unknown arrival: Treated rises by 2, the unknown falls by 1, flagged.
9. **An identity conflict holds the rows until a hand settles it.** Two tagged rows, an offline count of 1: `identity.conflict` 1; a Move or death of a row while Alive is 0 is refused `alive_negative`.
10. **After End (RULINGS round 3): no catch-up, and `after_end` marks are evidence, never counted.** Still provisional: a mark stamped before End and synced after it is applied (`arrived_after_end`) — see *Task*.
11. **The End snapshot is the log prefix at End.** A treat stamped before End but synced after is in `now` (flagged `arrived_after_end`), not in `atEnd`.
12. **Castration `females`** is this module's addition for arrivals of unknown sex; Q16 names no such reason.
13. **End known from config only** (`task.ended`, no `end_task` in the log): nothing says what a writer knew, so a treat stamped after End is refused; `after_end` needs End in the log.
14. **A nurse sow outside every task joins the task when task piglets are moved onto her** (RULINGS round 4, superseding round 2 Q18 for this case). The Move adds her litter to the source's task (`nurse: { since, at, from }`; `derived.tasks[].litters` lists her); the arrivals keep their own age and schedule and are treated there. A sow with no piglets left starts a new litter: her earlier facts stay on the earlier one (`earlier`: born, dead, weaned, day-age), never mixed into the new balance (edge `nurse-arrivals`, Move `nurse-arrived`, `move-orphan-receipt`). A litter with no task piglets still records deaths, counts and moves only (`no_task`).
15. **Concurrent counts keep the first one's line held, not closed.** Offline counts 13 and 9 of a 12-piglet litter: the first to arrive wrote its line; the second holds it `disputed` until a count that saw both writes its own. A disputed line is neither open nor explained (the only line a count ever takes out of Open, and it returns if Edit withdraws the second count).
16. **A held body takes its cause from the event's last tallies.** Two tallies (crushed 1, scours 1) with one body held: the scours body is the held one.

## End task, the ended task and the handoff to weaning (仔猪处理 · 结束任务)

Slice S9 (`end.html`). *Unfinished litters* and *Unfinished piglet-doses* keep the definitions above (the not-yet-due line is provisional). A **treatment** here is one litter × one scheduled dose (the unit a mark is dated on); a **piglet-dose** (头次) is one piglet × one scheduled dose. Every value prints its unit (`11 piglet-doses`, `6 of 9 litters`, `92 of 95 piglets`).

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Farrowing task open** 分娩任务尚未结束 (the guard) | the batch's farrowing task | the farrowing task of this batch, across all its units, not ended; a sow still farrowing is its detail, not the guard | now; rechecked on the final End | one batch |
| **Unsaved drafts on this phone** 本机未保存的草稿 | drafts | death drafts and correction (Edit) drafts held on this phone for the task's litters, each with its route | now | this phone only (drafts never leave the device) |
| **Done** 已处理 (progress, row `done {n}`) | piglet-doses | piglets a Record marked for a scheduled dose (castration counts males) | cumulative to now | whole task / one litter |
| **Owed** 待处理 (progress, row `owed {n}`) | piglet-doses | Owed as defined above; the value is red on a row when any of it is late; `{n} of them missed` is its missed part | now | whole task / one litter |
| **Not yet due** 未到期 | piglet-doses | scheduled doses whose due day-age is still ahead | now (review and receipt: at End) | whole task / one litter |
| **Whole-task progress total** (`{n} piglet-doses`) | piglet-doses | Done + Owed + Not yet due | now | whole task |
| **Identity done** 标识完成 (`{n} of {k} litters`) | litters | litters whose identity step is done under the farm's rule: every alive piglet identified, or a candidates farm's closed set | now | whole task |
| **{n} unidentified** (row token) | piglets | alive piglets without a notch or tag, once the identity day has come | now | one litter |
| **With work left** 仍有待处理 / **Only doses not yet due** 仅有未到期 | litters | the Unfinished litters split: owed or missed doses, or identity not done / nothing but doses not yet due | at End | one batch |
| **On-time treatments** 准时处理率 (`{n}%`, `{n} of {k} scheduled treatments (litter × dose) due by today`) | treatments | on time: fully recorded on or before the planned day (early counts) ÷ treatments recorded or past their planned day. Overview: due today and later are left out (`{n} due today or later, left out`). At End: a dose due that day and never recorded counts as not on time; only not-yet-due are left out (`{n} not yet due at End, left out`) | now (overview) / at End (review, receipt) | whole task. Not on the room |
| **Not on time** 不准时 | treatments | k − n of the on-time line | as above | whole task |
| **Piglet deaths** 仔猪死亡 / **Piglets moved** 转移仔猪 | piglets | deaths recorded in processing (farrowing's are farrowing's) / piglets carried by Move records inside the task, each printed `from → to` | task start to now (receipt: to End) | whole task |
| **Unexplained loss / gain** (`{n} piglets open`) | piglets | open unexplained items, as on the room header | now (receipt: at End) | whole task |
| **Sow deaths** 母猪死亡 | sows | sows of the task's litters recorded dead | as above | whole task |
| **Finished litters** 已完成的窝 | litters | litters in the task that are not Unfinished litters | frozen at End | one batch |
| **Not done at End** 结束时未完成 (`{name} · {n} not done`) | piglet-doses | a litter's unfinished piglet-doses, final: `owed at End`, `window ended day n` or `not due at End`. Frozen at End, except piglets that died or moved out after End, which leave it (`{n} died · {n} moved out after End`); never above the litter's alive | frozen at End, less piglets gone since | one litter; can no longer be recorded |
| **Arrived after End** | piglets | piglets moved into an ended task's litter after End; the doses they owe stay **not done** — no marks after End (RULINGS round 3) | from the Move | one litter |
| **Corrected after End** (`{name} {n} withdrawn · corrected after End`) | records | a mark withdrawn or lowered after End: its piglets read `not done · corrected after End` on the ended face and the litter sheet; the frozen figures do not change | from the correction | one litter |
| **Treatment done after End** (`{n} treatment done after End`) | records | a treatment physically done after End that synced from an offline phone: kept, stamped, flagged `after End`, **never counted** (RULINGS round 3); frozen figures unchanged; that phone shows it `saved · after End`; the litter sheet lists it under *After End* | from its arrival | one litter; flagged on the receipt |
| **Mark arrived after End** (`{n} mark arrived after End`) | records | a mark stamped before End that synced after it: accepted, counted, flagged (merge contract: flag, never drop); the receipt's figures stay as at End *(provisional)* | from its arrival | one litter |
| **Correction after End** (`{name} {n} · correction after End`) | records | the fresh record a wrong-litter correction writes on the right litter after End, stamped as a correction *(provisional)* | from its stamp | one litter |
| **Since End** 结束后的记录 | records | every record written after End: deaths, Set counts, Moves, Edits, wrong-litter corrections, identity rows, late-arriving marks | after End | whole task; newest first |
| **Alive** 存活 (ended face, For weaning, the receipt's `For weaning · Alive n`) | piglets | the ledger's Alive, summed | now, live (deaths and moves after End change it) | whole task / one litter |
| **Identified** 已标识 (For weaning, `{n} of {k} piglets`) | piglets | identified alive piglets of k live alive (identity rows since End add; piglets moved in arrive unidentified) | now | whole task / one litter |
| **Recorded since End** (For weaning, owed lines) | flag | a not-done line whose litter and dose has a record since End (a mark stamped before End, a correction, a catch-up, a treatment done after End) | now | one line |
| **Litter weights** 窝重 (For weaning, `{n} of {k} litters`) | litters | litters with a weigh-day litter weight; `{n} litters not yet at day 21` for those whose weigh day is still ahead | now | whole task; per litter `{kg} kg` or `weigh day 21 not yet due` |

**Receipt figures describe the closure event.** Everything on the receipt is as at End; the litter records stay live, so the ended face can differ from the receipt. For weaning reads the live ledger.

**Mandatory changes words only.** `Mandatory · {n} litters unfinished` and `reported to the farm as not done` replace the plain lines; End is never blocked by it.

**End is a shared-state commit.** After the hold the phone waits for the server's recheck (`Checking every litter`); offline, End is refused (`End needs a connection`); a change found by the recheck is said in one line (`Figures changed while you held · review again`) and the review shows again. Two more exits: `Already ended by {who} · {date} · {time}` opens their receipt; `No answer from the farm system · End may have gone through` points to the task as it stands and never offers the hold again. Once ended, Back never reopens the End flow: an overview or review left in history lands on the ended face. The task can't be reopened *(provisional, map ledger)*.

## Corrections and the litter record (仔猪处理 · 修改与窝记录)

Slice S8 (`edit.html`, ticket #12). Edit is one screen per litter; everything on it is the ledger's (`select.edit`, the draft replayed as `append` would) and Save commits one stamped act. The record page is `select.record`. Nothing is ever deleted: a withdrawn mark or row stays on the record with the act that withdrew it.

| Term (zh) | Entity | Population | Time | Scope |
|---|---|---|---|---|
| **Mark** 处理记录 (a stepper row in Edit, `Iron · day 3 · 12`) | piglets | the piglets one treat record marked (castration: the males castrated), as it stands now (after any earlier correction) | the record's own stamp (`09:14 · G.H`) | one record, one litter |
| **Recorded then** (the stepper's ceiling, `12 were recorded`) | piglets | treated + deferred + exempt on that record: what it accounted for when it was written; a correction can lower or redistribute it, never raise it (a missed piglet is a new record) | the record's stamp | one record |
| **Not treated here** 未在此处理 (`2 not treated here · why?`) | piglets | recorded-then minus the corrected mark; each needs a reason: weak or sick (deferred, stays owed), or the whole record was a mistake / done on another crate | the draft | one record |
| **Change** (`12 → 10`, amber) | piglets / crates / fields | a value before and after the draft, printed in the banner and on the record page; the value is amber, the words ink | from the first change until Save or Clear; on the record page forever | one record, row, Move or set |
| **Withdrawn** 已撤回 (`Recorded by mistake` 误记, one term for marks, Moves and identity records) | one record or row | a mark, Move or identity record recorded by mistake; stays on the record page with its original stamp and the withdrawing act's stamp; leaves every count | stamped at Save | one litter |
| **Done on {crate}** (wrong litter) 实际在{crate} | piglets | the act carried to the right litter when a mark was recorded on the wrong crate: the hand sets how many (default the original count, capped at what that litter owes); the deferred part and its reason travel; editable there, and reversible (`Done on A02 after all`) in one correction | the original act's time and hand (it happened then; on time is not penalised); the correction carries its own stamp | the right litter, flagged `was on A02` |
| **Corrected (amber)** 已修改 | a figure | any mark, Move, row value that a correction changed or created; prints amber on the litter sheet, in Edit and on the record page, forever | since the correction | one litter |
| **After End** 任务结束后 (`flagged for review`) | corrections | a correction saved after End; a fresh record it creates is flagged `correction_after_end`; End's closing figures stay as closed | stamped after End | one task |
| **Not done · corrected after End** 未做 · 任务结束后修改 | piglets | what a correction written after End leaves untreated (a lowered or withdrawn mark): a fact on the record, never an actionable owed and never late; End's `now` figures list it apart (`correctedAfterEnd`) | from the correction on | one litter, per scheduled dose |
| **Later records** (`This changes 2 later records`) | records | records after the corrected one that the change would drop or invalidate (a follow-up treatment, a death after a Move, a mark carried to another litter); each named with its door; Save waits until they are corrected too, in the same Save | the draft | any litter |
| **Correction** 修改 (record page entry) | one Save | every change one Save made, one stamp, one entry listing each act it touched (`the record of 09:14 · G.H`); two corrections of one record from phones that did not see each other are both kept, flagged `sync review`, each showing what its phone saw | the correction's stamp | one litter (a change that crosses litters shows on both) |
| **Day header** (`today · G.H`) | record-page day | the records written on one date, newest first; the hand prints on the header when one hand wrote the whole day, else on each row | the date, relative within the week (`today`, `yesterday`, `3 days ago`, then `Sep 26`) | one litter |
