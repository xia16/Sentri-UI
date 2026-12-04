package com.sentri.nativeapp.inspection

import com.sentri.nativeapp.graphql.NativePigletIdentityProbeQuery
import com.sentri.nativeapp.network.GraphqlExecutor
import com.sentri.nativeapp.pigs.ScopeLease
import com.sentri.nativeapp.production.IdentityPigletInput

/** One network lookup for the whole new identity snapshot; the backend must still enforce uniqueness atomically. */
class PigletIdentityProbe(private val executor:GraphqlExecutor,private val check:(ScopeLease)->Unit){
    suspend fun available(lease:ScopeLease,ids:List<IdentityPigletInput>):Boolean {
        check(lease)
        val codes=ids.flatMap{listOfNotNull(it.earTag,it.earNotch)}.filter(String::isNotBlank).distinct()
        if(codes.isEmpty())return true
        val rows=executor.query(NativePigletIdentityProbeQuery(lease.scope.farmId,codes)).pigs
        check(lease);require(rows.all{it.farm_id==lease.scope.farmId})
        return rows.isEmpty()
    }
}
