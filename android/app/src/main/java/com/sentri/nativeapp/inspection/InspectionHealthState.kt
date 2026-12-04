package com.sentri.nativeapp.inspection

import androidx.compose.runtime.*
import com.sentri.nativeapp.health.*
import com.sentri.nativeapp.pigs.PigProfile
import kotlinx.coroutines.CancellationException

/** Scope-bound operations supplied by the composition root. No credentials or farm headers in UI. */
class InspectionHealthCallbacks(
    val load: suspend (List<String>) -> HealthSnapshot,
    val saved: suspend () -> List<SavedHealthRequest>,
    val submit: suspend (HealthRequest) -> SavedHealthRequest,
    val changed: () -> Unit,
)


/** API 24-compatible capture time. Retries retain the first frozen text. */
internal fun healthNow() = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.ROOT)
    .apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.format(java.util.Date())
internal fun healthDay(startedAt: String): Int? = penEventTime(startedAt)?.let { started ->
    (RecordDay.today().value - RecordDay.fromMillis(started).value).coerceAtLeast(0).toInt() + 1
}

internal enum class InspectionHealthAction { RECORD, TREAT, CARE, RESOLVE, FINDING, EDIT, TASKS, CATALOGUE }
internal val healthActions = setOf(InspectionVerifyAction.CONDITION, InspectionVerifyAction.TREAT,
    InspectionVerifyAction.CARE, InspectionVerifyAction.RESOLVE)
internal fun InspectionVerifyAction.healthAction() = when (this) {
    InspectionVerifyAction.CONDITION -> InspectionHealthAction.RECORD
    InspectionVerifyAction.TREAT -> InspectionHealthAction.TREAT
    InspectionVerifyAction.CARE -> InspectionHealthAction.CARE
    else -> InspectionHealthAction.RESOLVE
}
internal fun PigCondition.referenceKey() = "${kind.name}:$catalogueId"
internal fun ConditionCatalogueItem.referenceKey() = "${kind.name}:$id"
internal fun PigCondition.label(chinese: Boolean) = if (chinese) nameCn.ifBlank { nameEn } else nameEn.ifBlank { nameCn }
internal fun ConditionCatalogueItem.label(chinese: Boolean) = if (chinese) nameCn.ifBlank { nameEn } else nameEn.ifBlank { nameCn }
internal fun healthPigLabel(pig: PigProfile) = pig.earTag?.takeIf(String::isNotBlank)
    ?: pig.earNotch?.takeIf(String::isNotBlank) ?: pig.id
internal fun activeConditions(pig: PigProfile) = pig.conditions?.filter { it.status == ConditionStatus.ACTIVE }
internal fun conditionCareCode(care: ConditionCare) = when (care) {
    ConditionCare.NO_ACTION_NEEDED -> "none"
    ConditionCare.MONITOR -> "monitor"
    ConditionCare.TREAT_IN_PLACE -> "treat"
    ConditionCare.MOVE_TO_HOSPITAL_PEN -> "hospital"
}

/** Drafts belong to action + fixed selection and survive backing out to the walk action menu. */
internal class InspectionHealthDraft(val action: InspectionHealthAction, val pigIds: List<String>, val conditionId: String? = null) {
    var catalogueKeys by mutableStateOf(emptySet<String>())
    var catalogueDraft by mutableStateOf(emptySet<String>())
    var target by mutableStateOf<String?>(null)
    var care by mutableStateOf<ConditionCare?>(null)
    var outcome by mutableStateOf<ConditionStatus?>(null)
    var note by mutableStateOf("")
    var noteEdited by mutableStateOf(false)
    var noteOpen by mutableStateOf(false)
    var excluded by mutableStateOf(emptySet<String>())
    var detailsOpen by mutableStateOf(true)
    var medicineId by mutableStateOf<String?>(null)
    var lotId by mutableStateOf<String?>(null)
    var methodId by mutableStateOf<String?>(null)
    var dose by mutableStateOf("")
    var unit by mutableStateOf("")
    var ownDoses by mutableStateOf(emptyMap<String, String>())
    var seeded by mutableStateOf(false)
}

/** Union keyed by catalogue identity, never by translated names or per-pig case IDs. */
internal fun healthFindingOptions(snapshot: HealthSnapshot, pigs: Set<String>): List<PigCondition> =
    snapshot.pigs.filter { it.pigId in pigs }.flatMap { it.conditions }.filter { it.status == ConditionStatus.ACTIVE }
        .distinctBy(PigCondition::referenceKey)
internal fun healthMatchingFindings(snapshot: HealthSnapshot, draft: InspectionHealthDraft): List<PigCondition> =
    snapshot.pigs.filter { it.pigId in draft.pigIds && it.pigId !in draft.excluded && it.lifecycle == "ACTIVE" }.flatMap { it.conditions }
        .filter { it.status == ConditionStatus.ACTIVE && (draft.conditionId?.let { id -> it.id == id } ?: (it.referenceKey() == draft.target)) }

internal fun healthChangedFindings(snapshot: HealthSnapshot, draft: InspectionHealthDraft): List<PigCondition> =
    healthMatchingFindings(snapshot, draft)
        .filter { draft.action == InspectionHealthAction.RESOLVE || draft.action == InspectionHealthAction.EDIT ||
            draft.care?.let { care -> care != it.care } == true || (draft.noteEdited || draft.note.isNotBlank()) && draft.note != it.note.orEmpty() }

internal class InspectionHealthState(private val callbacks: InspectionHealthCallbacks) {
    var snapshot by mutableStateOf<HealthSnapshot?>(null); private set
    var requests by mutableStateOf(emptyList<SavedHealthRequest>()); private set
    var loading by mutableStateOf(false); private set
    var sending by mutableStateOf(false); private set
    var loadFailed by mutableStateOf(false); private set
    var errorCode by mutableStateOf<String?>(null); private set
    var conditionErrors by mutableStateOf(emptyMap<String, String>()); private set
    var acceptedAwaitingRefresh by mutableStateOf(false); private set
    var acceptedRequest by mutableStateOf<SavedHealthRequest?>(null); private set
    var locallySavedTreatment by mutableStateOf(false); private set
    private var localPending: HealthRequest? = null
    private fun recoverLocal(saved: List<SavedHealthRequest>): List<SavedHealthRequest> {
        val original = localPending ?: return saved
        if (saved.any { it.request.operationId == original.operationId }) {
            localPending = null
            return saved
        }
        return saved + SavedHealthRequest(original, HealthRequestStatus.PENDING)
    }
    val pending get() = requests.filter { it.status == HealthRequestStatus.PENDING }
    val writable get() = snapshot != null && !loading && !loadFailed && !sending && !acceptedAwaitingRefresh && pending.isEmpty() && localPending == null
    suspend fun refresh(ids: List<String>): Boolean {
        loading = true
        loadFailed = false
        try {
            requests = recoverLocal(callbacks.saved())
            snapshot = callbacks.load(ids)
            requests = recoverLocal(requireNotNull(snapshot).requests)
            acceptedAwaitingRefresh = false
            return true
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { loadFailed = true; return false }
        finally { loading = false }
    }
    suspend fun send(request: HealthRequest, ids: List<String>): Boolean {
        if (sending || acceptedAwaitingRefresh) return false
        sending = true; errorCode = null; conditionErrors = emptyMap(); acceptedRequest = null
        locallySavedTreatment = false
        localPending = request
        try {
            val receipt = callbacks.submit(request)
            requests = requests.filterNot { it.request.operationId == request.operationId } + receipt
            localPending = null
            if (receipt.status != HealthRequestStatus.ACCEPTED) {
                conditionErrors = receipt.conditionErrors
                errorCode = if (receipt.status == HealthRequestStatus.PENDING) receipt.errorCode ?: "RESULT_UNKNOWN" else receipt.errorCode ?: "REJECTED"
                // A rejection may be a version conflict. Refresh before the worker can create another request.
                refresh(ids)
                return false
            }
            acceptedRequest = receipt
            acceptedAwaitingRefresh = true
            // A UI refresh callback cannot turn an accepted receipt into an unknown write.
            runCatching { callbacks.changed() }
            return refresh(ids)
        } catch (cancelled: CancellationException) { throw cancelled }
        catch (failure: Exception) {
            // A transport failure alone does not prove that the outbox was written.
            if (failure is com.sentri.nativeapp.network.ApiFailure.Network && request.operation in setOf(HealthOperation.CREATE_THERAPY, HealthOperation.COMPLETE_TASK)) {
                val saved = try { callbacks.saved() } catch (cancelled: CancellationException) { throw cancelled }
                    catch (_: Exception) { emptyList() }
                if (saved.any { it.status == HealthRequestStatus.PENDING && it.request == request }) {
                    requests = saved
                    localPending = null
                    locallySavedTreatment = true
                    return true
                }
            }
            errorCode = "RESULT_UNKNOWN"
            requests = requests.filterNot { it.request.operationId == request.operationId } + SavedHealthRequest(request, HealthRequestStatus.PENDING)
            return false
        } finally { sending = false }
    }
    fun retryable(ids: List<String>) = pending.filter { it.request.pigIds.isEmpty() || it.request.pigIds.any(ids::contains) }
}
