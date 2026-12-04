package com.sentri.heatcheck.model

/** Everything that can happen. The screen only sends these. */
sealed interface Event {
    /** A key was tapped: start there, jump there, or open the pen. */
    data class Open(val spot: Spot) : Event
    data object Next : Event
    data object Back : Event
    /** The worker turns round: the room turns, and the sow across the aisle is the one beside them. */
    data object Turn : Event
    data class Enter(val room: String) : Event
    /** A place picked from a list, in any room. */
    data class Visit(val spot: Spot) : Event
    /** Recording the same answer again takes it back. */
    data class Record(val sow: String, val answer: Answer) : Event
    data object Close : Event
    /** Back out one level: from a pen to its aisle, from an aisle to the map. */
    data object Out : Event

    // ---- a pen's two tabs
    data object OpenLoose : Event
    /** Back to the pen's stalls. */
    data object OpenStalls : Event
    data class Pick(val sow: String) : Event
    data class RecordPicked(val answer: Answer) : Event
    data class Counting(val on: Boolean) : Event
    data class Tally(val answer: Answer, val by: Int) : Event
    /** Ask for the ear tag of a sow who is here. Null = never mind. */
    data class Fill(val spot: Spot?) : Event

    // ---- where a sow is
    /** An ear tag was scanned: she is in front of you. */
    data class Scan(val tag: String) : Event
    /** A sow picked from the search: she may be anywhere, so this alone never moves her. */
    data class Find(val sow: String) : Event
    data object GoToHer : Event
    data object PutHerHere : Event
    data object Dismiss : Event
    /** Into an empty stall, or loose into a pen. */
    data class Move(val sow: String, val to: Spot) : Event
    data object NotHere : Event
    data object TakeBack : Event
    data class Faded(val note: Note) : Event
}
