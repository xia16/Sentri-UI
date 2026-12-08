package com.sentri.home.model

/** One thing to do in a room. [at] is a set time, when the job has one ("13:00"). */
data class Job(val mark: Mark, val area: Area, val name: String, val detail: String, val at: String = "")

/**
 * A step is grouped by task (one job through several rooms, in walking order) or by room ("Room jobs": each room's
 * own jobs).
 */
enum class Grouping { ByTask, ByRoom }

/**
 * One step of the daily plan. Every step sits in one building; the plan walks building by building.
 *
 * By task: [rooms] in walking order, one job named by [title], [mark], [area] and [detail] ("From 08:00").
 * By room: the [rooms] in walking order, each with its own [jobs]; the step is called "Room jobs". That name only
 * lives in the plan: a room's page lists the jobs themselves.
 *
 * A room never appears twice inside one step; it can appear in several steps (Farrowing 4 has the morning check,
 * its room jobs and the afternoon check).
 */
data class Step(
    val n: Int,
    val grouping: Grouping,
    val building: String,
    val rooms: List<String>,
    val title: String = ROOM_JOBS,
    val mark: Mark = Mark.Check,
    val area: Area = Area.Routine,
    val detail: String = "",
    val jobs: Map<String, List<Job>> = emptyMap(),
) {
    init {
        require(rooms.distinct().size == rooms.size) { "a step visits each room once" }
        require(grouping == Grouping.ByTask || rooms.all { !jobs[it].isNullOrEmpty() }) {
            "every room in room jobs has a job"
        }
    }
    val byTask get() = grouping == Grouping.ByTask
    /** How many jobs the step holds in a room: one by task, that room's jobs by room. */
    fun jobsIn(room: String) = if (byTask) 1 else jobs[room].orEmpty().size
    val jobCount get() = rooms.sumOf(::jobsIn)

    companion object {
        const val ROOM_JOBS = "Room jobs"
    }
}

/** A room finished for one step. Progress is a set of these. */
data class Visit(val step: Int, val room: String)

/** Where a step stands: finished, the one you're on, or still to come. */
enum class Stage { Done, Now, Later }

/** Steps that follow each other in one building: the plan shows them under that building's name. */
data class Section(val building: String, val steps: List<Step>)
