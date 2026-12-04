package com.sentri.nativeapp.offline

import com.sentri.nativeapp.farrowing.FarrowingSowDispositionInput
import com.sentri.nativeapp.farrowing.FarrowingSowNoteInput
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.sentri.nativeapp.farrowing.FarrowingVisitInput
import com.sentri.nativeapp.farrowing.canSyncFarrowing
import com.sentri.nativeapp.farrowing.FarrowingLedgerActionInput
import com.sentri.nativeapp.farrowing.FarrowingMortalityInput
import com.sentri.nativeapp.farrowing.FarrowingPigletIdentityInput
import com.sentri.nativeapp.farrowing.FarrowingPigletDisposition
import com.sentri.nativeapp.farrowing.FarrowingFinishInput
import com.sentri.nativeapp.farrowing.FarrowingSowDeathInput
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.ProductionTaskCompletionInput
import com.sentri.nativeapp.therapy.TherapyCommandInput
import com.sentri.nativeapp.therapy.TherapyWriteReceipt
import com.sentri.nativeapp.vaccination.VaccinationCommandInput
import com.sentri.nativeapp.vaccination.VaccinationWriteReceipt
import com.sentri.nativeapp.sampling.SubmitSampledInput
import com.sentri.nativeapp.sampling.SamplingWriteReceipt
import com.sentri.nativeapp.inspection.DeviceInspectionWriteReceipt
import com.sentri.nativeapp.inspection.ReportDeviceInspectionInput
import com.sentri.nativeapp.inspection.ResolveDeviceInspectionInput
import com.sentri.nativeapp.inspection.SubmitUnitInspectionInput
import com.sentri.nativeapp.inspection.SubmitUnitRemarkInput
import com.sentri.nativeapp.inspection.UnitInspectionWriteReceipt
import com.sentri.nativeapp.inspection.PigHealthCommandInput
import com.sentri.nativeapp.inspection.PigHealthWriteReceipt
import com.sentri.nativeapp.inspection.UploadHealthyImageInput
import com.sentri.nativeapp.inspection.HealthyImageReceipt
import com.sentri.nativeapp.inspection.PigMeasurementCommandInput
import com.sentri.nativeapp.inspection.PigMeasurementReceipt
import com.sentri.nativeapp.inspection.ReconcileLocationInventoryInput
import com.sentri.nativeapp.inspection.LocationInventoryReceipt
import com.sentri.nativeapp.transfer.TransferTaskCommandInput
import com.sentri.nativeapp.transfer.TransferPigInput
import com.sentri.nativeapp.transfer.TransferWriteReceipt
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.UUID

/** Separate from read snapshots: commands are never evicted by cache capacity or cache clearing. */
class SqliteCommandQueue(context: Context, name: String = "native-estrus-queue.db") : SQLiteOpenHelper(context.applicationContext, name, null, 2), CommandQueueStore {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE commands (id TEXT PRIMARY KEY, environment TEXT NOT NULL, oauth TEXT NOT NULL, user_id TEXT NOT NULL, farm TEXT NOT NULL, operation_id TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL, format INTEGER NOT NULL, dependencies TEXT NOT NULL, created_at INTEGER NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL, retry_at INTEGER, receipt TEXT, UNIQUE(environment,oauth,user_id,farm,operation_id))")
        db.execSQL("ALTER TABLE commands ADD COLUMN requested_dependencies TEXT NOT NULL DEFAULT '[]'")
        db.execSQL("CREATE TABLE attempts (command_id TEXT NOT NULL REFERENCES commands(id), number INTEGER NOT NULL, started_at INTEGER NOT NULL, finished_at INTEGER, outcome TEXT, error_code TEXT, PRIMARY KEY(command_id,number))")
        db.execSQL("CREATE TABLE events (seq INTEGER PRIMARY KEY AUTOINCREMENT, command_id TEXT NOT NULL REFERENCES commands(id), at INTEGER NOT NULL, kind TEXT NOT NULL)")
    }
    override fun onConfigure(db: SQLiteDatabase) { db.setForeignKeyConstraintsEnabled(true) }
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        check(oldVersion == 1 && newVersion == 2) { "Unsupported command database migration" }
        db.execSQL("ALTER TABLE commands ADD COLUMN requested_dependencies TEXT NOT NULL DEFAULT '[]'")
        db.execSQL("UPDATE commands SET requested_dependencies=dependencies")
    }
    private val where = "environment=? AND oauth=? AND user_id=? AND farm=?"
    private fun args(scope: DataScope) = arrayOf(scope.environment, scope.oauthId, scope.userId, scope.farmId)
    private fun hash(text: String) = MessageDigest.getInstance("SHA-256").digest(text.toByteArray()).joinToString("") { "%02x".format(it.toInt() and 255) }
    private fun strings(text: String): Set<String> = JSONArray(text).let { a -> (0 until a.length()).map { a.getString(it) }.toSet() }
    private fun read(db: SQLiteDatabase, c: Cursor): QueuedCommand {
        fun text(key: String) = c.getString(c.getColumnIndexOrThrow(key))
        fun long(key: String) = c.getLong(c.getColumnIndexOrThrow(key))
        // Large data-URL payloads must not occupy one CursorWindow row. Payloads are immutable.
        val encoded = if (!c.isNull(c.getColumnIndexOrThrow("payload"))) text("payload") else buildString {
            val length = long("payload_length")
            var offset = 1L
            while (offset <= length) {
                db.rawQuery("SELECT substr(payload,?,65536) FROM commands WHERE id=?", arrayOf(offset.toString(), text("id"))).use { chunk ->
                    check(chunk.moveToFirst()); append(chunk.getString(0))
                }
                offset += 65536
            }
        }
        check(hash(encoded) == text("digest")) { "Corrupt command payload" }
        val input = CommandPayloadCodec.decode(long("format").toInt(), encoded)
        val scope = DataScope(text("environment"), text("oauth"), text("user_id"), text("farm"))
        val retry = c.getColumnIndexOrThrow("retry_at")
        return QueuedCommand(CommandRecord(text("id"), text("operation_id"), scope, input.operationName, input.productionType,
            input.groupKeys, strings(text("dependencies")), long("created_at"),
            CommandStatus.valueOf(text("status")), long("attempts").toInt(), if (c.isNull(retry)) null else c.getLong(retry)), input, text("receipt"), strings(text("requested_dependencies")))
    }
    private fun list(db: SQLiteDatabase, scope: DataScope): List<QueuedCommand> {
        val columns = arrayOf("id", "environment", "oauth", "user_id", "farm", "operation_id", "digest", "format", "dependencies", "created_at",
            "status", "attempts", "retry_at", "receipt", "requested_dependencies", "length(payload) AS payload_length",
            "CASE WHEN length(payload)<=65536 THEN payload ELSE NULL END AS payload")
        return db.query("commands", columns, where, args(scope), null, null, "created_at ASC,id ASC").use { c ->
            buildList { while (c.moveToNext()) add(read(db, c)) }
        }
    }
    override fun list(scope: DataScope) = list(readableDatabase, scope)
    private inline fun <T> transaction(block: (SQLiteDatabase) -> T): T {
        val db = writableDatabase; db.beginTransaction()
        try { return block(db).also { db.setTransactionSuccessful() } } finally { db.endTransaction() }
    }
    private fun event(db: SQLiteDatabase, id: String, kind: String, at: Long) {
        db.insertOrThrow("events", null, ContentValues().apply { put("command_id", id); put("kind", kind); put("at", at) })
    }
    private fun update(db: SQLiteDatabase, command: QueuedCommand, record: CommandRecord, receipt: String? = command.receipt) {
        check(db.update("commands", ContentValues().apply {
            put("status", record.status.name); put("attempts", record.attempts)
            put("retry_at", record.nextRetryAtMillis); put("receipt", receipt)
        }, "$where AND id=? AND status=? AND attempts=?", args(record.scope) + arrayOf(record.id, command.record.status.name, command.record.attempts.toString())) == 1) { "Stale command attempt" }
    }
    override fun enqueue(scope: DataScope, operationId: String, input: CommandInput, dependsOn: Set<String>, createdAt: Long): QueuedCommand = transaction { db ->
        require(operationId.isNotBlank() && dependsOn.all(String::isNotBlank))
        val encoded = CommandPayloadCodec.encode(input)
        val all = list(db, scope)
        all.firstOrNull { it.record.operationId == operationId }?.let {
            require(it.input == input && it.requestedDependencies == dependsOn) { "Operation ID reused with different payload" }; return@transaction it
        }
        CommandDependencies.validateNew(input, dependsOn, all)
        val attachments = if (input is ReportPigDeathInput) DeathCommandReferences.uploads(operationId, input, all).map { it.record.id }.toSet() else emptySet()
        val dependencies = dependsOn + CommandDependencies.required(input, all) + attachments
        val id = UUID.randomUUID().toString(); require(id !in dependencies)
        db.insertOrThrow("commands", null, ContentValues().apply {
            put("id", id); put("environment", scope.environment); put("oauth", scope.oauthId); put("user_id", scope.userId); put("farm", scope.farmId)
            put("operation_id", operationId); put("payload", encoded); put("digest", hash(encoded)); put("format", CommandPayloadCodec.VERSION)
            put("dependencies", JSONArray(dependencies.sorted()).toString()); put("created_at", createdAt); put("status", CommandStatus.QUEUED.name); put("attempts", 0)
            put("requested_dependencies", JSONArray(dependsOn.sorted()).toString())
        })
        event(db, id, "ENQUEUED", createdAt)
        list(db, scope).single { it.record.id == id }
    }
    /** Publish observation + confirmation together; a crash cannot leave a half-created intent. */
    fun enqueueConfirmedEstrus(scope: DataScope, observation: com.sentri.nativeapp.production.CheckEstrusInput,
        confirmation: com.sentri.nativeapp.production.SubmitEstrusInput, dependsOn: Set<String>, at: Long): List<QueuedCommand> = transaction {
        require(observation.status == com.sentri.nativeapp.production.EstrusStatus.IN_ESTRUS &&
            confirmation.taskId == observation.taskId && confirmation.pigIds == listOf(observation.pigId) && !confirmation.autoEstrus)
        val check = enqueue(scope, UUID.randomUUID().toString(), observation, dependsOn, at)
        val submit = enqueue(scope, UUID.randomUUID().toString(), confirmation, setOf(check.record.id), at)
        listOf(check, submit)
    }
    fun recoverHeatCompletions(scope: DataScope, at: Long): Int = recoverInterruptedMatching(scope, at) {
        (it.input as? com.sentri.nativeapp.production.CompleteTaskInput)?.kind == com.sentri.nativeapp.production.ProductionTaskKind.ESTRUS
    }
    fun cancelUnsentHeatCompletion(scope: DataScope, task: String, id: String, at: Long): Unit = transaction { db ->
        val rows = list(db, scope); val command = rows.single { it.record.operationId == id }
        val input = command.input as com.sentri.nativeapp.production.CompleteTaskInput
        require(input.taskId == task && input.kind == com.sentri.nativeapp.production.ProductionTaskKind.ESTRUS)
        val lastAttempt = db.rawQuery("SELECT outcome,error_code FROM attempts WHERE command_id=? AND number=?",
            arrayOf(command.record.id, command.record.attempts.toString())).use {
            if (it.moveToFirst()) it.getString(0) to it.getString(1) else null
        }
        val notSent = command.record.attempts == 0 || lastAttempt?.first == "NOT_SENT"
        val rejected = command.record.status == CommandStatus.FAILED && lastAttempt?.first == "REJECTED" ||
            command.record.status == CommandStatus.CONFLICTED && lastAttempt?.first == "CONFLICT" && lastAttempt.second == "TASK_CHANGED"
        require(rejected || command.record.status == CommandStatus.QUEUED && notSent)
        require(rows.none { it.record.status != CommandStatus.CANCELLED && command.record.id in it.record.dependsOn })
        update(db, command, CommandPolicy.cancel(command.record)); event(db, command.record.id, "CANCELLED", at)
    }
    /** One SQLite transaction publishes the whole draft, including original image bytes and ordered references. */
    fun enqueueDeath(scope: DataScope, operationId: String, draft: PigDeathDraft, dependsOn: Set<String>, createdAt: Long): QueuedCommand = transaction {
        require(operationId.isNotBlank())
        val pigs = draft.pigs.mapIndexed { p, row ->
            var previousUploadId: String? = null
            row.pig.copy(images = row.imageSources.mapIndexed { i, source ->
                if (!source.startsWith("data:")) DeathImage.Remote(source) else {
                    val imageId = "death-image:${operationId.length}:$operationId:$p:$i"
                    val upload = enqueue(scope, imageId, UploadPigDeathImageInput(operationId, p, i, source, row.pig.targetId, draft.taskId), dependsOn + setOfNotNull(previousUploadId), createdAt)
                    previousUploadId = upload.record.id
                    DeathImage.Uploaded(imageId)
                }
            })
        }
        enqueue(scope, operationId, ReportPigDeathInput(pigs, draft.taskId), dependsOn, createdAt)
    }
    /** Both intentions appear together; a crash cannot publish a join without its birth record. */
    fun enqueueFarrowingEntry(scope:DataScope,id:String,join:com.sentri.nativeapp.inspection.JoinFarrowingBatchInput,
        counts:List<com.sentri.nativeapp.production.PigletCount>,dependsOn:Set<String>,createdAt:Long):List<QueuedCommand> = transaction { db ->
        require(id.isNotBlank())
        val prefix="farrowing-entry:${id.length}:$id:"
        val existing=list(db,scope).filter{it.record.operationId.startsWith(prefix)}
        require(existing.isEmpty() || existing.map{it.record.operationId}.toSet()==setOf(prefix+"join",prefix+"record"))
        val parent=enqueue(scope,prefix+"join",join,dependsOn,createdAt)
        val input=com.sentri.nativeapp.inspection.RecordFarrowingInput(join.taskId,join.pigId,join.targetBatchId,join.role,join.locationCode,join.unitId,
            join.recordedAt,counts,false,null,joinOperation=parent.record.operationId)
        val child=enqueue(scope,prefix+"record",input,dependsOn+parent.record.id,createdAt+1)
        listOf(parent,child)
    }
    fun cancelFarrowingEntry(scope:DataScope,id:String,pigId:String,now:Long):Int = transaction { db ->
        val rows=list(db,scope)
        val root=rows.single{it.record.operationId==id}
        val input=root.input as com.sentri.nativeapp.inspection.JoinFarrowingBatchInput
        require(input.pigId==pigId && root.receipt==null)
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(rows,id,input.taskId,pigId,setOf("JoinFarrowingBatch","RecordTaskFarrowing"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    /** Each remote operation has its own durable attempt/receipt; retry never replays earlier successful steps. */
    fun enqueueTherapySteps(scope: DataScope, operationId: String, inputs: List<TherapyCommandInput>, dependsOn: Set<String>, createdAt: Long): List<QueuedCommand> = transaction { db ->
        require(operationId.isNotBlank() && inputs.isNotEmpty())
        val prefix = "therapy-step:${operationId.length}:$operationId:"
        val existing = list(db, scope).filter { it.record.operationId.startsWith(prefix) }
        val expected = inputs.indices.map { "$prefix$it" }.toSet()
        require(existing.isEmpty() || existing.map { it.record.operationId }.toSet() == expected) { "Therapy batch operation ID reused with different steps" }
        var previous: String? = null
        inputs.mapIndexed { index, input ->
            enqueue(scope, "$prefix$index", input, dependsOn + setOfNotNull(previous), createdAt).also { previous = it.record.id }
        }
    }
    /** One Save cannot leave only part of a multi-pig measurement in the local outbox. */
    internal fun enqueueMeasurements(scope: DataScope, operationId: String,
        inputs: List<com.sentri.nativeapp.inspection.PigMeasurementCommandInput>, at: Long): List<QueuedCommand> = transaction {
        require(operationId.isNotBlank() && inputs.isNotEmpty())
        val targets = inputs.flatMap { it.targetPigIds }
        require(targets.isNotEmpty() && targets.distinct().size == targets.size)
        require(inputs.map { it.taskId }.distinct().size == 1)
        inputs.mapIndexed { index, input -> enqueue(scope, "$operationId:$index", input, emptySet(), at) }
    }

    internal fun enqueueFarrowingNotes(scope: DataScope, operationId: String,
        inputs: List<FarrowingSowNoteInput>, at: Long): List<QueuedCommand> = transaction {
        require(operationId.isNotBlank() && inputs.isNotEmpty())
        require(inputs.map { it.pigId }.distinct().size == inputs.size && inputs.map { it.taskId }.distinct().size == 1)
        inputs.mapIndexed { index, input -> enqueue(scope, "$operationId:$index", input, emptySet(), at) }
    }

    override fun claim(context: QueueContext, now: Long): QueuedCommand? = claimMatching(context, now) { true }

    internal fun claimFarrowingLedger(context: QueueContext, now: Long): QueuedCommand? =
        claimMatching(context, now, ledgerOnly = true) { it.input.canSyncFarrowing() }

    /** A feature transport may only claim commands it actually implements. */
    fun claimOperations(context: QueueContext, now: Long, allowed: Set<String>): QueuedCommand? {
        require(allowed.isNotEmpty())
        return claimMatching(context, now) { it.input.operationName in allowed }
    }

    /** One explicit online confirmation can claim only its own operation. Background reconciliation never calls this. */
    fun claimSpecificOperation(context:QueueContext,now:Long,operation:String,id:String):QueuedCommand? {
        require(operation.isNotBlank()&&id.isNotBlank())
        return claimMatching(context,now){it.input.operationName==operation&&it.record.operationId==id}
    }
    private fun claimMatching(context: QueueContext, now: Long, ledgerOnly: Boolean = false, eligible: (QueuedCommand) -> Boolean): QueuedCommand? = transaction { db ->
        val saved = list(db, context.scope)
        val all = saved.map { command ->
            if (command.input !is ProductionTaskCompletionInput || command.record.status != CommandStatus.QUEUED) return@map command
            // Only task completion barriers grow: capture late task writes before any completion attempt starts.
            val dependencies = command.record.dependsOn + CommandDependencies.required(command.input, saved.filter { it.record.id != command.record.id })
            if (dependencies == command.record.dependsOn) return@map command
            check(db.update("commands", ContentValues().apply { put("dependencies", JSONArray(dependencies.sorted()).toString()) },
                "$where AND id=? AND status='QUEUED' AND attempts=?", args(context.scope) + arrayOf(command.record.id, command.record.attempts.toString())) == 1)
            event(db, command.record.id, "TASK_DEPENDENCIES_EXTENDED", now)
            command.copy(record = command.record.copy(dependsOn = dependencies))
        }
        val command = all.firstOrNull { (ledgerOnly || (it.input !is FarrowingLedgerActionInput && it.input !is FarrowingSowNoteInput && it.input !is FarrowingVisitInput && it.input !is FarrowingMortalityInput &&
            it.input !is FarrowingSowDispositionInput && it.input !is FarrowingSowDeathInput && it.input !is FarrowingFinishInput && it.input !is FarrowingPigletDisposition && it.input !is FarrowingPigletIdentityInput)) &&
            eligible(it) && CommandPolicy.blocked(it.record, all.map { row -> row.record }, context.scope, context.authenticated, context.goodNetwork, now) == null && DeathCommandReferences.ready(it, all) &&
            (it.input !is ResolveDeviceInspectionInput || DeviceInspectionReferences.resolved(it.input as ResolveDeviceInspectionInput, all) != null) } ?: return@transaction null
        val record = CommandPolicy.start(command.record)
        update(db, command, record)
        db.insertOrThrow("attempts", null, ContentValues().apply { put("command_id", record.id); put("number", record.attempts); put("started_at", now) })
        event(db, record.id, "STARTED", now)
        command.copy(record = record, input = (command.input as? ResolveDeviceInspectionInput)?.let { DeviceInspectionReferences.resolved(it, all) } ?: command.input)
    }
    fun recordMatingAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        require(current.input is com.sentri.nativeapp.inspection.RecordMatingInput)
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.MatingQuickReceipt.decode(receipt)
        require(parsed.operationId==current.record.operationId && parsed.after==null)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelMatingBranch(scope:DataScope,operationId:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),operationId,taskId,pigId,setOf("RecordMating"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun recordAbortionAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.RecordAbortionInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.AbortionRecordReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun recordGrowingCompletionAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.CompleteGrowingTaskInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.GrowingCompletionReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelGrowingCompletion(scope:DataScope,task:String,id:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope);val cmd=rows.single{it.record.operationId==id}
        require((cmd.input as com.sentri.nativeapp.inspection.CompleteGrowingTaskInput).taskId==task)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED&&cmd.record.id in it.record.dependsOn})
        update(db,cmd,CommandPolicy.cancel(cmd.record));event(db,cmd.record.id,"CANCELLED",now)
    }
    fun recordBreederRoleAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.ChangeBreederRoleInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.BreederRoleReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelBreederRole(scope:DataScope,pig:String,id:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope);val cmd=rows.single{it.record.operationId==id}
        require((cmd.input as com.sentri.nativeapp.inspection.ChangeBreederRoleInput).before.pigId==pig)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED&&cmd.record.id in it.record.dependsOn})
        update(db,cmd,CommandPolicy.cancel(cmd.record));event(db,cmd.record.id,"CANCELLED",now)
    }
    fun recordBatchMembershipAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.ChangeBatchMembershipInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.BatchMembershipReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelBatchMembership(scope:DataScope,pig:String,id:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope);val cmd=rows.single{it.record.operationId==id}
        require((cmd.input as com.sentri.nativeapp.inspection.ChangeBatchMembershipInput).before.pigId==pig)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED&&cmd.record.id in it.record.dependsOn})
        update(db,cmd,CommandPolicy.cancel(cmd.record));event(db,cmd.record.id,"CANCELLED",now)
    }
    fun recordPigIdentityAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.EditPigIdentityInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.PigIdentityReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelPigIdentity(scope:DataScope,pig:String,id:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope);val cmd=rows.single{it.record.operationId==id}
        require((cmd.input as com.sentri.nativeapp.inspection.EditPigIdentityInput).before.pigId==pig)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED&&cmd.record.id in it.record.dependsOn})
        update(db,cmd,CommandPolicy.cancel(cmd.record));event(db,cmd.record.id,"CANCELLED",now)
    }
    fun recordGrowingAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.RecordGrowingCheckInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.GrowingQuickReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelGrowingRecord(scope:DataScope,id:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope);val cmd=rows.single{it.record.operationId==id}
        require(cmd.input is com.sentri.nativeapp.inspection.RecordGrowingCheckInput)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED&&cmd.record.id in it.record.dependsOn})
        update(db,cmd,CommandPolicy.cancel(cmd.record));event(db,cmd.record.id,"CANCELLED",now)
    }
    fun recordTaskMarkAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.RecordTaskMarkInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.TaskMarkReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelTaskMark(scope:DataScope,id:String,task:String,pig:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),id,task,pig,setOf("RecordTaskMark"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun recordWeaningAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.RecordWeaningCheckInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.WeaningQuickReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelWeaningBranch(scope:DataScope,id:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),id,taskId,pigId,setOf("RecordWeaningCheck","ExecuteWeaning"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun recordPostpartumAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.RecordPostpartumInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.PostpartumQuickReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelPostpartumBranch(scope:DataScope,id:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),id,taskId,pigId,setOf("RecordTaskPostpartum"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun recordPigletAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        require(current.input is com.sentri.nativeapp.inspection.RecordPigletQuickInput)
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.PigletQuickReceipt.decode(receipt)
        require(parsed.operationId==current.record.operationId && parsed.after==null)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelPigletBranch(scope:DataScope,id:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),id,taskId,pigId,setOf("RecordPigletQuick"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun recordFarrowingEntryAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.JoinFarrowingBatchInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.FarrowingEntryReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && parsed.after==null)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun recordFarrowingAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        require(current.input is com.sentri.nativeapp.inspection.RecordFarrowingInput)
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.FarrowingQuickReceipt.decode(receipt)
        require(parsed.validates(current.input,current.record.operationId) && parsed.after==null)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelFarrowingBranch(scope:DataScope,operationId:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),operationId,taskId,pigId,setOf("RecordTaskFarrowing"))
        plan.forEach{command->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun recordPregnantAcceptance(attempt:QueuedCommand,receipt:String,now:Long):Unit = transaction { db ->
        val current=list(db,attempt.record.scope).single{it.record.id==attempt.record.id}
        val input=current.input as com.sentri.nativeapp.inspection.RecordPregnantInput
        require(current.record.status==CommandStatus.IN_FLIGHT && current.record.attempts==attempt.record.attempts)
        val parsed=com.sentri.nativeapp.inspection.PregnantRecordReceipt.decode(receipt)
        require(parsed.validates(input,current.record.operationId) && !parsed.confirmed)
        update(db,current,current.record,receipt);event(db,current.record.id,"ACCEPTED_WAITING_READBACK",now)
    }
    fun cancelAbortionRecord(scope:DataScope,operationId:String,pigId:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope)
        val command=rows.single{it.record.operationId==operationId}
        require(command.input is com.sentri.nativeapp.inspection.RecordAbortionInput && command.input.pigId==pigId)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED && command.record.id in it.record.dependsOn})
        update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)
    }
    fun cancelPregnantRecord(scope:DataScope,operationId:String,pigId:String,now:Long):Unit = transaction { db ->
        val rows=list(db,scope)
        val command=rows.single{it.record.operationId==operationId}
        require(command.input is com.sentri.nativeapp.inspection.RecordPregnantInput && command.input.pigId==pigId)
        require(rows.none{it.record.status!=CommandStatus.CANCELLED && command.record.id in it.record.dependsOn})
        update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)
    }
    override fun finish(attempt: QueuedCommand, outcome: CommandOutcome, now: Long) = transaction { db ->
        val all = list(db, attempt.record.scope)
        val command = all.single { it.record.id == attempt.record.id }
        check(command.record.attempts == attempt.record.attempts && command.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN)) { "Stale command attempt" }
        val record = when (outcome) {
            is CommandOutcome.Success -> {
                require(outcome.receipt.isNotBlank())
                if(command.input is com.sentri.nativeapp.inspection.RecordMatingInput) {
                    val receipt=com.sentri.nativeapp.inspection.MatingQuickReceipt.decode(outcome.receipt)
                    require(receipt.operationId==command.record.operationId && receipt.after!=null && receipt.serverAt!=null)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordAbortionInput) {
                    val receipt=com.sentri.nativeapp.inspection.AbortionRecordReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.CompleteGrowingTaskInput) {
                    val receipt=com.sentri.nativeapp.inspection.GrowingCompletionReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.ChangeBreederRoleInput) {
                    val receipt=com.sentri.nativeapp.inspection.BreederRoleReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.ChangeBatchMembershipInput) {
                    val receipt=com.sentri.nativeapp.inspection.BatchMembershipReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.EditPigIdentityInput) {
                    val receipt=com.sentri.nativeapp.inspection.PigIdentityReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordGrowingCheckInput) {
                    val receipt=com.sentri.nativeapp.inspection.GrowingQuickReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordTaskMarkInput) {
                    val receipt=com.sentri.nativeapp.inspection.TaskMarkReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordWeaningCheckInput) {
                    val receipt=com.sentri.nativeapp.inspection.WeaningQuickReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordPostpartumInput) {
                    val receipt=com.sentri.nativeapp.inspection.PostpartumQuickReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.confirmed)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordPigletQuickInput) {
                    val receipt=com.sentri.nativeapp.inspection.PigletQuickReceipt.decode(outcome.receipt)
                    require(receipt.operationId==command.record.operationId && receipt.after!=null)
                }
                if(command.input is com.sentri.nativeapp.inspection.JoinFarrowingBatchInput) {
                    val receipt=com.sentri.nativeapp.inspection.FarrowingEntryReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.after!=null)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordFarrowingInput) {
                    val receipt=com.sentri.nativeapp.inspection.FarrowingQuickReceipt.decode(outcome.receipt)
                    require(receipt.validates(command.input,command.record.operationId) && receipt.after!=null)
                }
                if(command.input is com.sentri.nativeapp.inspection.RecordPregnantInput) {
                    val receipt=com.sentri.nativeapp.inspection.PregnantRecordReceipt.decode(outcome.receipt)
                    require(receipt.confirmed && receipt.validates(command.input,command.record.operationId))
                }
                if (command.input is UploadPigDeathImageInput) DeathImageReceipt.decode(outcome.receipt)
                if (command.input is TherapyCommandInput) TherapyWriteReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is VaccinationCommandInput) VaccinationWriteReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is SubmitSampledInput) SamplingWriteReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is SubmitUnitInspectionInput || command.input is SubmitUnitRemarkInput)
                    UnitInspectionWriteReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is PigHealthCommandInput) PigHealthWriteReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is UploadHealthyImageInput) HealthyImageReceipt.decode(outcome.receipt)
                if (command.input is PigMeasurementCommandInput)
                    PigMeasurementReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is ReconcileLocationInventoryInput)
                    LocationInventoryReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is TransferTaskCommandInput || command.input is TransferPigInput)
                    TransferWriteReceipt.decode(outcome.receipt).validate(command.input)
                if (command.input is ReportDeviceInspectionInput || command.input is ResolveDeviceInspectionInput) {
                    val receipt = DeviceInspectionWriteReceipt.decode(outcome.receipt)
                    require(receipt.operation == command.input.operationName)
                    if (command.input is ResolveDeviceInspectionInput) {
                        val resolved = DeviceInspectionReferences.resolved(command.input, all)
                        require(resolved?.reference == com.sentri.nativeapp.inspection.DeviceInspectionReference.Server(receipt.recordId))
                    }
                }
                require(DeathCommandReferences.ready(command, all))
                CommandPolicy.acknowledge(command.record, CommandStatus.SYNCED)
            }
            is CommandOutcome.Rejected -> CommandPolicy.acknowledge(command.record, if (outcome.conflict) CommandStatus.CONFLICTED else CommandStatus.FAILED)
            is CommandOutcome.NotSent -> CommandPolicy.retryConfirmed(CommandPolicy.recover(command.record), now, true)
            CommandOutcome.Uncertain -> CommandPolicy.recover(command.record)
        }
        update(db, command, record, (outcome as? CommandOutcome.Success)?.receipt ?:
            command.receipt.takeIf { (command.input is com.sentri.nativeapp.inspection.ChangeBatchMembershipInput || command.input is com.sentri.nativeapp.inspection.CompleteGrowingTaskInput || command.input is com.sentri.nativeapp.inspection.ChangeBreederRoleInput || command.input is com.sentri.nativeapp.inspection.EditPigIdentityInput || command.input is com.sentri.nativeapp.inspection.RecordGrowingCheckInput || command.input is com.sentri.nativeapp.inspection.RecordTaskMarkInput || command.input is com.sentri.nativeapp.inspection.RecordWeaningCheckInput || command.input is com.sentri.nativeapp.inspection.RecordPostpartumInput || command.input is com.sentri.nativeapp.inspection.RecordMatingInput || command.input is com.sentri.nativeapp.inspection.RecordPregnantInput || command.input is com.sentri.nativeapp.inspection.RecordFarrowingInput || command.input is com.sentri.nativeapp.inspection.JoinFarrowingBatchInput || command.input is com.sentri.nativeapp.inspection.RecordPigletQuickInput || command.input is com.sentri.nativeapp.inspection.RecordAbortionInput) && outcome == CommandOutcome.Uncertain })
        val kind = when (outcome) { is CommandOutcome.Success -> "CONFIRMED_SUCCESS"; is CommandOutcome.NotSent -> "NOT_SENT"; is CommandOutcome.Rejected -> if (outcome.conflict) "CONFLICT" else "REJECTED"; CommandOutcome.Uncertain -> "UNCERTAIN" }
        check(db.update("attempts", ContentValues().apply { put("finished_at", now); put("outcome", kind); put("error_code", when (outcome) { is CommandOutcome.Rejected -> outcome.code; is CommandOutcome.NotSent -> outcome.code; else -> null }) }, "command_id=? AND number=?", arrayOf(record.id, record.attempts.toString())) == 1)
        event(db, record.id, kind, now)
        Unit
    }
    override fun recoverInterrupted(scope: DataScope, now: Long): Int = recoverInterruptedMatching(scope, now) { true }

    /** A feature recovery pass must not change another feature's in-flight operation. */
    fun recoverInterruptedOperations(scope: DataScope, now: Long, allowed: Set<String>): Int {
        require(allowed.isNotEmpty())
        return recoverInterruptedMatching(scope, now) { it.input.operationName in allowed }
    }

    private fun recoverInterruptedMatching(scope: DataScope, now: Long, eligible: (QueuedCommand) -> Boolean): Int = transaction { db ->
        val interrupted = list(db, scope).filter { it.record.status == CommandStatus.IN_FLIGHT && eligible(it) }
        interrupted.forEach { finish(it, CommandOutcome.Uncertain, now) }
        interrupted.size
    }
    /** Validate and cancel a pregnancy branch in the same transaction as dispatcher claims. */
    fun cancelPregnancyBranch(scope:DataScope,operationId:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.pregnancyCancellationPlan(list(db,scope),operationId,taskId,pigId)
        plan.forEach { command ->
            update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)
        }
        plan.size
    }
    fun cancelReEstrusBranch(scope:DataScope,operationId:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),operationId,taskId,pigId,com.sentri.nativeapp.inspection.ReEstrusQuickSync.operations)
        plan.forEach { command ->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun cancelEstrusBranch(scope:DataScope,operationId:String,taskId:String,pigId:String,now:Long):Int = transaction { db ->
        val plan=com.sentri.nativeapp.inspection.unitRoundCancellationPlan(list(db,scope),operationId,taskId,pigId,com.sentri.nativeapp.inspection.EstrusQuickSync.operations)
        plan.forEach { command ->update(db,command,CommandPolicy.cancel(command.record));event(db,command.record.id,"CANCELLED",now)}
        plan.size
    }
    fun cancelHeatRecord(scope: DataScope, operationId: String, pigId: String, now: Long): Unit = transaction { db ->
        val rows = list(db, scope)
        val command = rows.single { it.record.operationId == operationId }
        require(command.input is com.sentri.nativeapp.production.RecordHeatInput && command.input.pigId == pigId)
        require(rows.none { it.record.status != CommandStatus.CANCELLED && command.record.id in it.record.dependsOn })
        update(db, command, CommandPolicy.cancel(command.record)); event(db, command.record.id, "CANCELLED", now)
    }
    internal fun farrowingAttemptErrors(scope: DataScope): Map<String, String> = readableDatabase.rawQuery(
        "SELECT a.command_id,a.error_code FROM attempts a JOIN commands c ON c.id=a.command_id AND c.attempts=a.number " +
            "WHERE $where AND a.error_code IS NOT NULL", args(scope)
    ).use { cursor -> buildMap { while (cursor.moveToNext()) put(cursor.getString(0), cursor.getString(1)) } }

    internal fun discardRejectedFarrowing(scope: DataScope, id: String, at: Long) = transaction { db ->
        val rows = list(db, scope)
        val command = rows.single { it.record.id == id }
        require(command.input.canSyncFarrowing() && command.record.status in setOf(CommandStatus.FAILED, CommandStatus.CONFLICTED))
        require(farrowingAttemptErrors(scope)[id] != "FARROWING_OPERATION_CONFLICT")
        require(rows.none { it.record.id != id && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
            (id in it.record.dependsOn || it.input.taskId == command.input.taskId &&
                it.input.targetPigIds.any(command.input.targetPigIds::contains)) })
        cancel(scope, id, at)
    }

    internal fun requeueFarrowingVisit(scope: DataScope, id: String, newOperation: String, version: Int, at: Long) = transaction { db ->
        val rows = list(db, scope)
        val command = rows.single { it.record.id == id }
        val input = command.input as FarrowingVisitInput
        require(command.record.status == CommandStatus.CONFLICTED && farrowingAttemptErrors(scope)[id] == "FARROWING_VERSION_CHANGED")
        require(!input.afterFinish && input.counts.deaths.diedAfterBirth == 0 && version > requireNotNull(input.expectedVersion))
        require(rows.none { it.record.id != id && it.record.status !in setOf(CommandStatus.SYNCED, CommandStatus.CANCELLED) &&
            (id in it.record.dependsOn || it.input.taskId == input.taskId && input.pigId in it.input.targetPigIds) })
        update(db, command, CommandPolicy.cancel(command.record))
        event(db, id, "CANCELLED", at)
        // Preserve the event's original occurrence and evidence; the rejected request keeps its own history.
        enqueue(scope, newOperation, input.copy(expectedVersion = version, replacesVisit = command.record.operationId),
            command.requestedDependencies, command.record.createdAtMillis)
    }

    internal fun cancellationTimes(scope: DataScope, ids: Set<String>): Map<String, Long> {
        if (ids.isEmpty()) return emptyMap()
        return readableDatabase.rawQuery(
            "SELECT e.command_id, MAX(e.at) FROM events e JOIN commands c ON c.id=e.command_id " +
                "WHERE $where AND e.kind='CANCELLED' AND c.status='CANCELLED' GROUP BY e.command_id", args(scope)
        ).use { cursor ->
            buildMap {
                while (cursor.moveToNext()) {
                    val id = cursor.getString(0)
                    if (id in ids) put(id, cursor.getLong(1))
                }
            }
        }
    }

    override fun cancel(scope: DataScope, id: String, now: Long) = transaction { db ->
        val all = list(db, scope)
        val command = all.single { it.record.id == id }
        if (command.input is FarrowingSowDispositionInput || command.input is FarrowingVisitInput || command.input is FarrowingFinishInput || command.input is FarrowingPigletDisposition || command.input is FarrowingPigletIdentityInput) {
            require(command.record.status == CommandStatus.QUEUED && command.record.attempts == 0)
            require(all.none { child -> child.record.status != CommandStatus.CANCELLED && id in child.record.dependsOn })
        }
        if (command.input is ReportDeviceInspectionInput) {
            require(all.none { child -> child.record.status != CommandStatus.CANCELLED &&
                (child.input as? ResolveDeviceInspectionInput)?.let { DeviceInspectionReferences.report(it, all)?.record?.id == id } == true
            }) { "Cancel dependent device resolution first" }
        }
        val children = if (command.input is ReportPigDeathInput) DeathCommandReferences.uploads(command.record.operationId, command.input, all) else emptyList()
        require(children.none { it.record.status in setOf(CommandStatus.IN_FLIGHT, CommandStatus.UNCERTAIN) }) { "Death upload outcome requires confirmation" }
        val record = CommandPolicy.cancel(command.record)
        children.filter { it.record.status in setOf(CommandStatus.QUEUED, CommandStatus.FAILED, CommandStatus.CONFLICTED) }.forEach {
            update(db, it, CommandPolicy.cancel(it.record)); event(db, it.record.id, "CANCELLED", now)
        }
        update(db, command, record); event(db, id, "CANCELLED", now); Unit
    }
    override fun retryAfterConfirmation(scope: DataScope, id: String, now: Long, outcomeConfirmed: Boolean) = transaction { db ->
        val command = list(db, scope).single { it.record.id == id }; update(db, command, CommandPolicy.retryConfirmed(command.record, now, outcomeConfirmed)); event(db, id, "RETRY_CONFIRMED", now); Unit
    }
}
