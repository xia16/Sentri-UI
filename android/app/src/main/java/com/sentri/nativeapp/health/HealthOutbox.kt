package com.sentri.nativeapp.health

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.sentri.nativeapp.pigs.DataScope
import org.json.JSONArray
import org.json.JSONObject

/** Separate durable journal: ambiguous requests retain their entire original input across process death. */
class HealthOutbox(context: Context, name: String = "native-health-outbox.db") : SQLiteOpenHelper(context.applicationContext, name, null, 3) {
    override fun onCreate(db: SQLiteDatabase) { db.execSQL("CREATE TABLE health_requests (scope TEXT NOT NULL, id TEXT NOT NULL, operation TEXT NOT NULL, pigs TEXT NOT NULL, input TEXT NOT NULL, status TEXT NOT NULL, error TEXT, condition_errors TEXT NOT NULL DEFAULT '{}', result_id TEXT, PRIMARY KEY(scope,id))") }
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        require(oldVersion in 1..2 && newVersion == 3) { "Unsupported health journal version" }
        if (oldVersion < 2) db.execSQL("ALTER TABLE health_requests ADD COLUMN condition_errors TEXT NOT NULL DEFAULT '{}'")
        db.execSQL("ALTER TABLE health_requests ADD COLUMN result_id TEXT")
    }
    private fun key(scope: DataScope) = listOf(scope.environment, scope.oauthId, scope.userId, scope.farmId).joinToString("") { "${it.length}:$it" }
    @Synchronized fun list(scope: DataScope): List<SavedHealthRequest> = readableDatabase.query("health_requests", null, "scope=?", arrayOf(key(scope)), null, null, "rowid ASC").use { c ->
        buildList { while (c.moveToNext()) {
            fun text(name: String) = c.getString(c.getColumnIndexOrThrow(name))
            val pigs = JSONArray(text("pigs"))
            add(SavedHealthRequest(HealthRequest(HealthOperation.valueOf(text("operation")), text("id"),
                (0 until pigs.length()).map(pigs::getString), text("input")), HealthRequestStatus.valueOf(text("status")), text("error"),
                JSONObject(text("condition_errors")).let { errors -> errors.keys().asSequence().associateWith { errors.getString(it) } }, text("result_id")))
        } }
    }
    @Synchronized fun save(scope: DataScope, request: SavedHealthRequest) {
        val existing = list(scope).singleOrNull { it.request.operationId == request.request.operationId }
        require(existing == null || existing.request == request.request) { "Operation ID reused with different input" }
        require(existing == null || existing.status == HealthRequestStatus.PENDING || existing == request)
        val values = ContentValues().apply {
            put("scope", key(scope)); put("id", request.request.operationId); put("operation", request.request.operation.name)
            put("pigs", JSONArray(request.request.pigIds).toString()); put("input", request.request.inputJson)
            put("status", request.status.name); put("error", request.errorCode)
            put("condition_errors", JSONObject(request.conditionErrors).toString()); put("result_id", request.resultId)
        }
        writableDatabase.insertWithOnConflict("health_requests", null, values, SQLiteDatabase.CONFLICT_REPLACE).also { check(it != -1L) }
    }
}
