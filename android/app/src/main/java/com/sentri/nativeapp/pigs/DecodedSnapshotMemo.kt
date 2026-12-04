package com.sentri.nativeapp.pigs

/** Bounded decoded values for one reader/codec. Always read the current durable snapshot first. */
internal class DecodedSnapshotMemo<T>(private val capacity: Int = 2) {
    private data class Entry<T>(val snapshot: StoredSnapshot, val value: T)
    private val entries = LinkedHashMap<DataScope, Entry<T>>(capacity, .75f, true)
    @Synchronized fun value(scope: DataScope, snapshot: StoredSnapshot, decode: (String) -> T): T {
        entries[scope]?.takeIf { it.snapshot == snapshot }?.let { return it.value }
        return decode(snapshot.payload).also { remember(scope, snapshot, it) }
    }
    @Synchronized fun remember(scope: DataScope, snapshot: StoredSnapshot, value: T) {
        entries[scope] = Entry(snapshot, value)
        if (entries.size > capacity) entries.remove(entries.keys.first())
    }
}
