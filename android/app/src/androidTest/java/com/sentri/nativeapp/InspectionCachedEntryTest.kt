package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.auth.*
import com.sentri.nativeapp.inspection.*
import com.sentri.nativeapp.pigs.*
import kotlinx.coroutines.*
import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class InspectionCachedEntryTest {
    @Test fun warmRosterIsVisibleOnEntryAndRefreshBeforeNetworkReturns() = runBlocking {
        val scope = PigProfileFixture.scope
        val auth = AuthRepository(object : SessionStore {
            private var value: Session? = Session("{}", "fixture", Long.MAX_VALUE, scope.oauthId, scope.farmId)
            override fun readSession() = value
            override fun saveSession(session: Session?) { value = session }
            override fun readPendingLogin(): LoginRequest? = null
            override fun savePendingLogin(request: LoginRequest?) { }
        }, object : AuthGateway {
            override suspend fun beginLogin(forcePrompt: Boolean): LoginRequest = error("unused")
            override suspend fun exchange(request: LoginRequest, callbackUrl: String): Session = error("unused")
            override suspend fun refresh(session: Session) = session
            override fun logoutUrl(session: Session): String? = null
        })
        val gate = ScopeGate(scope.environment, auth)
        val lease = ScopeLease(scope, auth.contextRevision)
        val unit = FarmUnit("unit", scope.farmId, "单元", "Unit", "Z-S-U", "AnimalHousing")
        val pigs = (1..163).map { id -> PigProfileFixture.pig.copy(id = "pig-$id", earTag = "TAG-$id", semen = null) }
        val blockRemote = CompletableDeferred<Unit>()
        var delayRemote = false
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "inspection-cache-entry-${UUID.randomUUID()}"
        try {
            SqliteSnapshotCache(context, name).use { cache ->
                val profiles = PigProfileReads(object : PigProfileRemote {
                    override suspend fun page(lease: ScopeLease, request: PigProfileRequest): PigProfilePage {
                        if (delayRemote) blockRemote.await()
                        return PigProfilePage(request, pigs.drop(request.offset).take(request.filter.pageSize), pigs.size)
                    }
                }, cache, gate::check)
                profiles.completeUnitRoster(lease, unit.id)
                delayRemote = true
                withContext(Dispatchers.Main) {
                    val model = InspectionWalkViewModel(profiles, gate)
                    try {
                        model.open(lease, unit)
                        assertEquals(InspectionLens.ALL, model.state.value.lens)
                        assertEquals(163, visibleWalkPigs(model.state.value)?.size)
                        assertFalse(model.state.value.completeRosterLoading)
                        model.refresh()
                        assertEquals(163, visibleWalkPigs(model.state.value)?.size)
                        assertFalse(model.state.value.completeRosterLoading)
                        model.selectLens(InspectionLens.HEALTH)
                        val retained = model.state.value
                        model.open(lease, unit)
                        assertSame("Reopening must not reset or reload the retained walk", retained, model.state.value)
                    } finally { model.clear() }
                }
            }
        } finally { context.deleteDatabase(name) }
    }
}
