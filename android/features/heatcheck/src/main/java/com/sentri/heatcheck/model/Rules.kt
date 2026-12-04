package com.sentri.heatcheck.model

// Every rule of the heat check: what an event makes of the state.
// Walking: what is ahead of you is up the screen. Turn round, and the room turns with you. Next means "not in
// heat".
// Places: every move is an ordinary Move any worker may make. A sow pushed out of a stall, or not there, is
// "not found" until someone scans her.

fun HeatCheck.on(event: Event): HeatCheck = when (event) {
    is Event.Open -> when {
        // her own stall is the same as "go to her stall"
        ask != null && ask.spot == event.spot -> on(Event.GoToHer)
        ask != null && event.spot.stall == at?.stall && event.spot.place == at?.place -> this
        // "tap the stall you're at", with the question still up
        ask != null && sameStrip(event.spot) -> stand(event.spot)
        event.spot.stall != null -> inPen(event.spot.place, event.spot)
        room.place(event.spot.place).isStall ->
            copy(aisleAt = Walk(event.spot), pen = null, penAt = null, loose = false)
        penOpen?.code == event.spot.place -> on(Event.OpenLoose)
        else -> inPen(event.spot.place, null)
    }
    Event.Next -> passed().let { s ->
        when (val a = ahead) {
            is Ahead.To -> {
                val w = walk
                val next = Walk(a.spot, (if (loose) emptySet() else w?.seen.orEmpty()) + a.spot)
                val place = room.place(a.spot.place)
                // walking up to a pen with work in it opens it
                if (a.spot.stall != null)
                    s.copy(
                        penAt = next,
                        penTurned = penTurned != a.turns,
                        loose = false,
                        picked = emptySet(),
                        counting = false,
                    )
                else s.copy(aisleAt = next, turned = turned != a.turns).let {
                    if (!place.isStall && it.due(room, place) > 0) it.inPen(place.code, null) else it
                }
            }
            is Ahead.Loose -> s.on(Event.OpenLoose)
            Ahead.Out ->
                s.copy(pen = null, penAt = null, loose = false, picked = emptySet(), counting = false)
            is Ahead.NextAisle -> room.aisleStrip(a.index).let { st ->
                s.copy(aisleAt = Walk((if (turned) st.left.ifEmpty { st.right }.last() else st.left.first())))
            }
            Ahead.Done -> s.copy(
                aisleAt = null,
                pen = null,
                penAt = null,
                loose = false,
                picked = emptySet(),
                counting = false,
            )
        }
    }
    Event.Back ->
        if (loose) on(Event.Close)
        else
            behind?.let { b ->
                val w = Walk(b.spot, walk!!.seen - walk!!.spot + b.spot)
                if (penOpen != null) copy(penAt = w, penTurned = penTurned != b.turns)
                else copy(aisleAt = w, turned = turned != b.turns)
            } ?: this
    Event.Turn -> walk?.let { w ->
        val st = room.strip(w.spot)
        val row = st.side(w.spot)
        val over = st.across(w.spot)
        val o =
            if (over.isEmpty()) w.spot
            else over[(row.indexOf(w.spot) * over.size / row.size).coerceAtMost(over.lastIndex)]
        val next = Walk(o, w.seen + o)
        if (penOpen != null) copy(penAt = next, penTurned = !penTurned)
        else copy(aisleAt = next, turned = !turned)
    } ?: if (penOpen != null) copy(penTurned = !penTurned) else copy(turned = !turned)
    is Event.Enter -> copy(
        roomId = event.room,
        note = null,
        aisleAt = null,
        pen = null,
        penAt = null,
        loose = false,
        picked = emptySet(),
        counting = false,
        ask = null,
        penTurned = false,
        turned = event.room != roomId && turnedIn(event.room),
    )
    is Event.Visit -> (
        if (event.spot.room == roomId) copy(ask = null) else on(Event.Enter(event.spot.room))
    ).on(Event.Open(event.spot))
    is Event.Record ->
        if (answers[event.sow] == event.answer) copy(answers = answers - event.sow)
        else copy(answers = answers + (event.sow to event.answer))
    Event.Close -> when {
        ask != null -> copy(ask = null)
        fill != null -> copy(fill = null)
        loose || pen != null ->
            copy(loose = false, pen = null, penAt = null, picked = emptySet(), counting = false)
        else -> copy(aisleAt = null, penAt = null)
    }

    Event.Out -> if (ask != null) copy(ask = null) else copy(
        fill = null,
        loose = false,
        picked = emptySet(),
        counting = false,
        pen = null,
        penAt = null,
        aisleAt = if (pen != null) aisleAt else null,
    )

    Event.OpenLoose -> copy(
        loose = true,
        picked = emptySet(),
        fill = null,
        tally = counted[room.spot(penOpen!!)].orEmpty(),
    ).run { copy(counting = penOpen!!.noTag.isNotEmpty() && at(room.spot(penOpen!!)).isEmpty()) }
    Event.OpenStalls -> penOpen!!.let { p ->
        copy(
            loose = false,
            picked = emptySet(),
            counting = false,
            fill = null,
            penAt = penAt ?: Walk(firstDue(p) ?: room.penStrip(p).first),
        )
    }
    is Event.Pick ->
        copy(counting = false, picked = if (event.sow in picked) picked - event.sow else picked + event.sow)
    is Event.RecordPicked -> {
        val who = asked
        val on = who.any { answers[it] != event.answer }
        copy(
            answers = if (on) answers + who.associateWith { event.answer } else answers - who,
            picked = emptySet(),
        )
    }
    is Event.Counting -> copy(counting = event.on, picked = emptySet())
    is Event.Tally -> copy(
        tally = tally +
            (
                event.answer to (tallied(event.answer) + event.by).coerceIn(
                    named(event.answer),
                    at(room.spot(penOpen!!)).size + penOpen!!.noTag.sumOf { it.count },
                )
            )
    )
    is Event.Fill -> copy(fill = event.spot, picked = emptySet())

    is Event.Scan -> scan(event.tag)
    is Event.Find -> find(event.sow)
    Event.GoToHer -> ask!!.let { a ->
        copy(ask = null).run { if (a.listed != null) goTo(a.sow) else on(Event.Visit(a.seen!!)) }
    }
    Event.PutHerHere -> ask!!.let { a -> copy(ask = null).put(a.sow, here!!) }
    Event.Dismiss -> copy(ask = null)
    is Event.Move ->
        if (event.to != where[event.sow] && (sow(event.to) == null))
            put(event.sow, event.to).let { if (!loose && it.sameStrip(event.to)) it.stand(event.to) else it }
        else this
    Event.NotHere -> sow?.let { g ->
        copy(
            where = where - g.id,
            lastSeen = lastSeen + (g.id to at!!),
            note = Note.NotFound(g.id),
            undo = Undo(mapOf(g.id to at)),
        )
    } ?: this
    Event.TakeBack -> undo?.let { u ->
        copy(
            where = where.put(u.where),
            answers = answers.put(u.answers),
            counted = counted.put(u.counted),
            note = null,
            undo = null,
        )
    } ?: this
    is Event.Faded -> if (note == event.note) copy(note = null, undo = null) else this
}

private fun HeatCheck.sameStrip(spot: Spot) = at?.let {
    spot in room.strip(it).all && spot.stall.let { n -> (n == null) == (it.stall == null) }
} == true
/** Jumping to a place starts the walk again from there. */
private fun HeatCheck.stand(spot: Spot) =
    if (spot.stall != null) copy(penAt = Walk(spot)) else copy(aisleAt = Walk(spot))

/** Into a pen, at one of its stalls, or at the first with a sow to check. With none, to its loose sows. */
private fun HeatCheck.inPen(code: String, stall: Spot?): HeatCheck {
    val p = room.place(code)
    val to =
        stall ?: firstDue(p) ?: if (p.stalls == 0 || due(room.spot(p)) > 0) null else room.penStrip(p).first
    val s = copy(
        pen = code.takeIf { p != room.onlyPen },
        penAt = to?.let { Walk(it) },
        penTurned = if (penOpen == p) penTurned else false,
        loose = false,
        picked = emptySet(),
        counting = false,
    )
    return if (to == null) s.on(Event.OpenLoose) else s
}

/**
 * Moving on from a sow still to check records "not in heat"; moving on from the loose list does so for all
 * that are left in it.
 */
private fun HeatCheck.passed(): HeatCheck {
    if (!loose) return sow?.takeIf(::isDue)?.let { copy(answers = answers + (it.id to Answer.No)) } ?: this
    val s = room.spot(penOpen!!)
    val n = due(s)
    val rest = at(s).filter(::isDue)
    if (n == 0 && !counting) return this
    // those counted in heat or with signs are not among the ones passed
    val not = n - listOf(Answer.InHeat, Answer.Signs).sumOf { tallied(it) - named(it) }
    return copy(
        answers = answers + rest.associate { it.id to Answer.No },
        counted = counted + (s to tally),
        note = if (not > 0) Note.Checked(not) else note,
        undo =
            if (not > 0) Undo(answers = rest.associate { it.id to null }, counted = mapOf(s to counted[s]))
            else undo,
    )
}

private fun HeatCheck.scan(tag: String): HeatCheck {
    val g = sows.values.firstOrNull { it.earTag == tag }
        ?: return copy(note = gone[tag]?.let { Note.Gone(tag, it) } ?: Note.Unknown(tag), undo = null)
    val spot = where[g.id]
    val empty = at?.takeIf { !loose && sow == null && (it.stall != null || room.place(it.place).isStall) }
    return when {
        fill != null && spot != fill -> copy(ask = null).put(g.id, fill)
        // an empty stall: she goes straight in
        empty != null -> copy(ask = null).put(g.id, empty)
        // the next one along
        spot != null && penOpen == null && (ahead as? Ahead.To)?.spot == spot ->
            copy(ask = null).on(Event.Next)
        else -> find(g.id)
    }
}

/** In sight, or in the room and you are nowhere yet: straight to her. Otherwise both places are shown first. */
private fun HeatCheck.find(id: String): HeatCheck {
    val spot = where[id]
    val here = here
    val s = copy(ask = null)
    return when {
        here != null && spot == here ->
            (if (loose) s.copy(picked = picked + id) else s).copy(note = Note.IsIn(id, here), undo = null)
        spot != null && spot.room == roomId && (here == null || penOpen != null && spot.pen == here.pen) ->
            s.goTo(id)
        spot == null && here == null && id !in lastSeen -> s.copy(note = Note.NoPlace(id), undo = null)
        else -> copy(ask = Ask(id, spot, if (spot == null) lastSeen[id] else null), note = null)
    }
}

private fun HeatCheck.goTo(id: String): HeatCheck {
    val spot = where.getValue(id)
    val s = if (spot.room == roomId) this else on(Event.Enter(spot.room))
    return when {
        s.room.place(spot.place).isStall ->
            s.copy(aisleAt = Walk(spot), pen = null, penAt = null, loose = false)
        spot.stall != null -> s.inPen(spot.place, spot)
        else -> (if (s.penOpen?.code == spot.place) s else s.inPen(spot.place, null))
            .on(Event.OpenLoose)
            .copy(counting = false, picked = setOf(id))
    }
}

/** Every change of place ends here. A sow already in that stall is not found until she is scanned. */
private fun HeatCheck.put(id: String, to: Spot): HeatCheck {
    val lost = sow(to)?.takeIf { it.id != id }
    val s = copy(
        where = where - listOfNotNull(lost?.id).toSet() + (id to to),
        lastSeen = lost?.let { lastSeen + (it.id to to) } ?: lastSeen,
        note = Note.Moved(id, to, lost?.id),
        undo = Undo(listOfNotNull(id, lost?.id).associateWith { where[it] }),
    )
    return if (loose && (to == fill || to == room.spot(penOpen!!))) s.copy(picked = picked + id, fill = null)
    else s
}
