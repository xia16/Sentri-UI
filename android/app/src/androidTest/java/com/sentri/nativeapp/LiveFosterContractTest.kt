package com.sentri.nativeapp

import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.graphql.NativeFosterContractProbeQuery
import com.sentri.nativeapp.network.GraphqlExecutor
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test

/** Explicit opt-in, metadata-only dev read. No livestock mutation and no credential output. */
class LiveFosterContractTest {
    @Test fun developmentFosterSchemaCapabilities()=runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveFosterContract")=="true")
        val c=(InstrumentationRegistry.getInstrumentation().targetContext.applicationContext as SentriApplication).container
        assertEquals("dev",c.config.environment)
        assertNotNull("A maintained dev session is needed; do not clear data to run this probe",c.auth.session.value?.farmId)
        val value=GraphqlExecutor(c.graphql,c.auth){c.language.current().tag}.query(NativeFosterContractProbeQuery())
        val entries=mapOf(
            "unified_input" to value.unified?.inputFields?.map{it.name},
            "farrowing_input" to value.farrowingInput?.inputFields?.map{it.name},
            "handling_input" to value.handlingInput?.inputFields?.map{it.name},
            "lactation_input" to value.lactationInput?.inputFields?.map{it.name},
            "farrowing" to value.farrowing?.fields?.map{it.name},
            "lactation" to value.lactation?.fields?.map{it.name},
            "handling" to value.handling?.fields?.map{it.name},
            "identity" to value.identity?.fields?.map{it.name})
        entries.forEach{(name,fields)->android.util.Log.i("SentriFosterContract","$name=${fields?.sorted()?.joinToString(",")?:"TYPE_UNAVAILABLE"}")}
        value.unified?.inputFields?.filter{it.name=="alive_piglet_count"}?.forEach{
            android.util.Log.i("SentriFosterContract","alive_input_type=${it.type.kind}:${it.type.name}:${it.type.ofType?.kind}:${it.type.ofType?.name}")
        }
        assertNotNull("No compatible foster facade is exposed in the current role",value.unified)
    }
}
