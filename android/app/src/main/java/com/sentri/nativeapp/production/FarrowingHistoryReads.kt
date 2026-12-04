package com.sentri.nativeapp.production

import com.sentri.nativeapp.graphql.NativeFarrowingHistoryQuery
import com.sentri.nativeapp.graphql.NativeFarrowingLedgerHistoryQuery
import com.sentri.nativeapp.network.ApiFailure
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.network.TimestampInstant
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.pigs.ScopedSnapshotReads
import com.sentri.nativeapp.pigs.SnapshotCache
import org.json.JSONArray
import org.json.JSONObject

data class FarrowingPastLitter(val taskId: String, val at: String, val bornAlive: Int?)
data class FarrowingHistory(val earlierCount: Int, val earlier: List<FarrowingPastLitter>)

internal class FarrowingHistoryReads(private val executor: GraphqlExecutor, cache: SnapshotCache,
    check: (ScopeLease) -> Unit) {
    private val reads = ScopedSnapshotReads(cache, check)
    private val contract = FarrowingReadContract()

    suspend fun read(lease: ScopeLease, pigId: String, taskId: String, before: String, cacheOnly: Boolean) =
        reads.read(lease, "farrowing_history", JSONArray(listOf(pigId, taskId, before)).toString(), cacheOnly,
            fetch = { contract.read(ledger = {
                val result = executor.query(NativeFarrowingLedgerHistoryQuery(pigId, lease.scope.farmId, taskId, before))
                FarrowingHistory(result.previousCount.aggregate?.count ?: throw ApiFailure.Protocol(), result.previous.map { row ->
                    if (row.pig_id != pigId || row.task?.id != row.task_id ||
                        row.task.batch?.line?.farm_id != lease.scope.farmId || row.born_alive_count < 0)
                        throw ApiFailure.Protocol()
                    FarrowingPastLitter(row.task_id, row.first_farrowing_at ?: throw ApiFailure.Protocol(), row.born_alive_count)
                })
            }, legacy = {
                val result = executor.query(NativeFarrowingHistoryQuery(pigId, lease.scope.farmId, taskId, before))
                FarrowingHistory(result.previousCount.aggregate?.count ?: throw ApiFailure.Protocol(), result.previous.map { row ->
                    if (row.pig_id != pigId || row.task?.id != row.task_id ||
                        row.task.batch?.line?.farm_id != lease.scope.farmId ||
                        row.piglet_statistic.any { it.task_id != row.task_id || it.pig_id != pigId || it.count < 0 } ||
                        row.piglet_statistic.map { it.piglet_type }.distinct().size != row.piglet_statistic.size)
                        throw ApiFailure.Protocol()
                    val alive = row.piglet_statistic.filter { it.piglet_type.rawValue in setOf("HEALTHY", "WEAK", "MALFORMED") }
                    val hasRecordedCounts = row.piglet_statistic.isNotEmpty() &&
                        (alive.isNotEmpty() || row.piglet_statistic.none { it.piglet_type.rawValue == "OTHER" && it.count > 0 })
                    val count = alive.sumOf { it.count.toLong() }.takeIf { hasRecordedCounts && it <= Int.MAX_VALUE }?.toInt()
                    FarrowingPastLitter(row.task_id, row.first_farrowing_at ?: throw ApiFailure.Protocol(), count)
                })
            }) },
            encode = { value -> JSONObject().put("count", value.earlierCount).put("earlier", JSONArray(value.earlier.map {
                JSONObject().put("task", it.taskId).put("at", it.at).put("alive", it.bornAlive ?: JSONObject.NULL)
            })).toString() },
            decode = { payload -> JSONObject(payload).let { root ->
                val earlier = root.getJSONArray("earlier")
                FarrowingHistory(root.get("count") as Int, (0 until earlier.length()).map {
                    val entry = earlier.getJSONObject(it)
                    FarrowingPastLitter(entry.get("task") as String, entry.get("at") as String,
                        if (entry.isNull("alive")) null else entry.get("alive") as Int)
                })
            } },
            validate = { value ->
                val cutoff = TimestampInstant.seconds(before)
                val instants = value.earlier.map { TimestampInstant.seconds(it.at) }
                require(value.earlierCount >= 0 && value.earlier.size == minOf(value.earlierCount, 2))
                require(value.earlier.map { it.taskId }.distinct().size == value.earlier.size)
                require(value.earlier.all { it.taskId.isNotBlank() && it.taskId != taskId && (it.bornAlive ?: 0) >= 0 })
                require(instants.all { it < cutoff } && instants.zipWithNext().all { (newer, older) -> newer > older })
            })
}
