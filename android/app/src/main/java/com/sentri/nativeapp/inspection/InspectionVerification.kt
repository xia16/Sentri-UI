package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.therapy.TreatmentDraft
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Frontend verification only. These values never implement CommandInput or enter the upload queue. */
enum class InspectionVerifyAction {
    CONDITION, TREAT, RESOLVE, CARE, NOTE, TRANSFER, MEASURE, FEED,
    BODY, WEIGHT, BACKFAT, TEMPERATURE,
}

data class VerifyFinding(val key: String, val name: String, val care: String? = null, val note: String = "")
data class VerifyPig(val id: String, val label: String, val findings: List<VerifyFinding> = emptyList(),
    val note: String = "", val destination: String? = null,
    val readings: Map<InspectionVerifyAction, String> = emptyMap(),
    val feedMode: String? = null, val feedPercent: String = "", val feedUntil: String = "",
    val healthKnown: Boolean = true, val active: Boolean = true, val noteDays: Int = 7)
data class VerifyInput(val action: InspectionVerifyAction, val pigIds: List<String>,
    val findings: List<VerifyFinding> = emptyList(), val findingKey: String? = null,
    val care: String? = null, val note: String = "", val outcome: String? = null,
    val readings: Map<String, String> = emptyMap(), val destination: String? = null,
    val feedMode: String? = null, val percent: String = "", val until: String = "",
    val body: VerifyFinding? = null, val treatment: TreatmentDraft? = null,
    val treatmentLabel: String? = null, val methodLabel: String? = null,
    val feedDraft: FeedEditDraft? = null, val noteDays: Int = 7)
data class VerifyRecord(val number: Int, val input: VerifyInput, val changedPigIds: List<String>,
    val unchangedPigIds: List<String>, val labels: Map<String, String>, val findingName: String? = null,
    val feedChanges: List<FeedVerificationChange> = emptyList(), val recordedAtMillis: Long = System.currentTimeMillis())
data class InspectionVerification(val pigs: Map<String, VerifyPig> = emptyMap(),
    val records: List<VerifyRecord> = emptyList(),
    val feedPigs: Map<String, FeedPig> = emptyMap(), val feedDrafts: Map<String, FeedEditDraft> = emptyMap()) {
    fun seed(subjects: List<VerifyPig>) = copy(pigs = subjects.associateBy(VerifyPig::id) + pigs)

    fun valid(input: VerifyInput, today: String = verificationToday()): Boolean {
        if (input.pigIds.isEmpty() || input.pigIds.distinct().size != input.pigIds.size ||
            input.pigIds.any { it !in pigs } || input.note.length > 500) return false
        val targets = input.pigIds.map(pigs::getValue)
        return when (input.action) {
            InspectionVerifyAction.CONDITION -> input.care in careCodes && input.findings.isNotEmpty() &&
                input.findings.all { it.key.isNotBlank() && it.name.isNotBlank() } &&
                targets.any { p -> input.findings.any { f -> p.findings.none { it.key == f.key } } }
            InspectionVerifyAction.CARE -> input.care in careCodes &&
                commonOpenFindings(targets).any { it.key == input.findingKey } &&
                careChangeCount(input.pigIds, input.findingKey, input.care, input.note) > 0
            InspectionVerifyAction.RESOLVE -> input.outcome in setOf("recover", "correction") &&
                commonOpenFindings(targets).any { it.key == input.findingKey }
            InspectionVerifyAction.NOTE -> input.note.isNotBlank() && input.noteDays in 1..60
            InspectionVerifyAction.TRANSFER -> !input.destination.isNullOrBlank()
            InspectionVerifyAction.WEIGHT, InspectionVerifyAction.BACKFAT,
            InspectionVerifyAction.TEMPERATURE ->
                (input.action != InspectionVerifyAction.TEMPERATURE || input.pigIds.size == 1) &&
                input.pigIds.all { input.readings[it]?.toBigDecimalOrNull()?.signum() == 1 }
            InspectionVerifyAction.BODY -> input.body != null && input.care in careCodes
            InspectionVerifyAction.FEED -> input.pigIds.all { it in feedPigs } &&
                input.feedDraft?.valid(input.pigIds.map(feedPigs::getValue), today) == true
            InspectionVerifyAction.TREAT -> targets.all { it.active } && input.treatment?.let {
                it.valid && it.pigIds.toSet() == input.pigIds.toSet() } == true
            InspectionVerifyAction.MEASURE -> false
        }
    }

    /** Validate the entire selection before creating a new state; an invalid row changes nothing. */
    fun save(input: VerifyInput, today: String = verificationToday()): InspectionVerification {
        require(valid(input, today)) { "Invalid verification form" }
        val updates = input.pigIds.associateWith { id ->
            val p = pigs.getValue(id)
            when (input.action) {
                InspectionVerifyAction.CONDITION -> p.copy(findings = p.findings + input.findings
                    .filter { f -> p.findings.none { it.key == f.key } }
                    .map { it.copy(care = input.care, note = input.note.trim()) })
                InspectionVerifyAction.CARE -> p.copy(findings = p.findings.map {
                    if (it.key == input.findingKey) it.copy(care = input.care, note = input.note.trim().ifBlank { it.note }) else it })
                InspectionVerifyAction.RESOLVE -> p.copy(findings = p.findings.filterNot { it.key == input.findingKey })
                InspectionVerifyAction.NOTE -> p.copy(note = input.note.trim(), noteDays = input.noteDays)
                InspectionVerifyAction.TRANSFER -> p.copy(destination = input.destination)
                InspectionVerifyAction.WEIGHT, InspectionVerifyAction.BACKFAT,
                InspectionVerifyAction.TEMPERATURE -> p.copy(readings = p.readings + (input.action to input.readings.getValue(id)))
                InspectionVerifyAction.BODY -> p.copy(findings = p.findings.filterNot { it.key.startsWith("body:") } +
                    input.body!!.copy(care = input.care, note = input.note.trim()))
                else -> p
            }
        }
        val feedChanges = if (input.action == InspectionVerifyAction.FEED) input.pigIds.map { id ->
            val p = feedPigs.getValue(id)
            FeedVerificationChange(id, p.amount, input.feedDraft!!.proposed(p), p.block)
        } else emptyList()
        val nextFeed = if (input.action == InspectionVerifyAction.FEED) input.pigIds.associateWith {
            input.feedDraft!!.apply(feedPigs.getValue(it))
        } else emptyMap()
        val changed = input.pigIds.filter { if (input.action == InspectionVerifyAction.FEED)
            nextFeed.getValue(it) != feedPigs.getValue(it)
            else updates.getValue(it) != pigs.getValue(it) || input.action == InspectionVerifyAction.TREAT }
        val record = VerifyRecord(records.size + 1, input, changed, input.pigIds - changed.toSet(),
            input.pigIds.associateWith { pigs.getValue(it).label },
            input.pigIds.flatMap { pigs.getValue(it).findings }.firstOrNull { it.key == input.findingKey }?.name, feedChanges)
        return copy(pigs = pigs + updates, records = listOf(record) + records, feedPigs = feedPigs + nextFeed,
            feedDrafts = if (input.action == InspectionVerifyAction.FEED) feedDrafts - feedDraftKey(input.pigIds) else feedDrafts)
    }

    fun careChangeCount(ids: List<String>, key: String?, care: String?, note: String): Int = ids.count { id ->
        pigs[id]?.findings?.any { it.key == key && (it.care != care || note.isNotBlank() && it.note != note.trim()) } == true
    }

    companion object { val careCodes = setOf("none", "monitor", "treat", "hospital") }
}

internal fun verificationToday(): String = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(Date())
internal fun validVerificationUntil(value: String, today: String = verificationToday()): Boolean {
    if (!Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}").matches(value)) return false
    val format = SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply { isLenient = false }
    return runCatching { format.parse(value)?.let { format.format(it) == value && value >= today } == true }.getOrDefault(false)
}

/** Identity includes disease/symptom kind; display names do not determine whether findings are shared. */
internal fun commonOpenFindings(subjects: List<VerifyPig>): List<VerifyFinding> {
    if (subjects.isEmpty() || subjects.any { !it.healthKnown || !it.active }) return emptyList()
    val common = subjects.map { p -> p.findings.map(VerifyFinding::key).toSet() }.reduce { a, b -> a intersect b }
    return subjects.first().findings.distinctBy(VerifyFinding::key).filter { it.key in common }.map { finding ->
        val values = subjects.map { p -> p.findings.first { it.key == finding.key }.care }.distinct()
        finding.copy(care = values.singleOrNull(), note = "")
    }
}
internal enum class FindingActionAvailability { AVAILABLE, UNKNOWN, INACTIVE, NO_FINDINGS, NO_COMMON }
internal fun findingActionAvailability(subjects: List<VerifyPig>): FindingActionAvailability = when {
    subjects.any { !it.active } -> FindingActionAvailability.INACTIVE
    subjects.any { !it.healthKnown } -> FindingActionAvailability.UNKNOWN
    commonOpenFindings(subjects).isNotEmpty() -> FindingActionAvailability.AVAILABLE
    subjects.size <= 1 -> FindingActionAvailability.NO_FINDINGS
    else -> FindingActionAvailability.NO_COMMON
}
