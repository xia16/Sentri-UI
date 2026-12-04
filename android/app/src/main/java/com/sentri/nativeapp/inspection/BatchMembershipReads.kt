package com.sentri.nativeapp.inspection
import com.sentri.nativeapp.pigs.*
import com.sentri.nativeapp.production.*

data class BatchMembershipContext(val pig:PigProfile,val current:ProductionBatch?,val defaultBatch:ProductionBatch?,val cached:Boolean=false){
    init{require(pig.currentBatchId==current?.id&&listOfNotNull(current,defaultBatch).all{it.farmId==pig.farmId})}
    val productionBatch get()=current?.takeUnless{it.isDefaultBatch}
}
class BatchMembershipReads(private val pigs:PigProfileReads,private val batches:ProductionAuxiliaryReads){
    suspend fun context(lease:ScopeLease,id:String,networkOnly:Boolean=false):BatchMembershipContext{
        val pig=pigs.detail(lease,id);val value=requireNotNull(pig.value)
        val current=value.currentBatchId?.let{batches.batch(lease,it).also{r->requireNotNull(r.value)}}
        val origin=current?.value
        val default=origin?.takeUnless{it.isDefaultBatch}?.let{batches.batch(lease,"${it.lineId}-default")}
        val target=origin?.takeIf{it.isDefaultBatch}?:default?.value?.takeIf{it.isDefaultBatch&&it.id=="${origin?.lineId}-default"&&it.lineId==origin.lineId}
        if(networkOnly)require(listOfNotNull(pig.source,current?.source,default?.source).all{it==DataSource.NETWORK})
        return BatchMembershipContext(value,origin,target,listOfNotNull(pig.source,current?.source,default?.source).any{it==DataSource.CACHE})
    }
    suspend fun target(lease:ScopeLease,id:String,networkOnly:Boolean=false):ProductionBatch {
        val result=batches.batch(lease,id);if(networkOnly)require(result.source==DataSource.NETWORK);return requireNotNull(result.value)
    }
    suspend fun candidates(lease:ScopeLease,offset:Int):BatchPage=batches.batches(lease,BatchRequest.active().copy(offset=offset)).value
}
data class BatchMembershipCallbacks(val context:suspend(String)->BatchMembershipContext,val batches:suspend(Int)->BatchPage,
    val save:(suspend(BatchMembershipContext,ProductionBatch,Boolean)->BatchMembershipResult)?=null,
    val record:(suspend(String)->BatchMembershipResult?)?=null,val cancel:(suspend(String,String)->Unit)?=null)
