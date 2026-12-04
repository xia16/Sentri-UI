package com.sentri.nativeapp.pigs

/** Presentation reads only. Command validation/reconciliation must keep their explicit network reads. */
suspend fun <T> cacheFirstRead(read: suspend (cacheOnly: Boolean) -> CachedResult<T>,
    publish: (CachedResult<T>) -> Unit) {
    val cached = try { read(true) }
    catch (_: CacheMiss) { null }
    catch (_: CacheInvalid) { null }
    if (cached != null) publish(cached)
    try {
        val fresh = read(false)
        if (fresh != cached) publish(fresh)
    } catch (failure: Exception) {
        if (cached == null || (failure !is com.sentri.nativeapp.network.ApiFailure.Network &&
                failure !is com.sentri.nativeapp.auth.AuthUnavailable)) throw failure
        publish(cached.copy(refreshFailure = failure))
    }
}
