package com.sentri.nativeapp.pigs

import org.junit.Assert.*
import org.junit.Test

class DecodedSnapshotMemoTest {
    @Test fun unchangedSnapshotsReuseDecodedValuesButChangedPayloadsAndScopesDoNot() {
        val memo = DecodedSnapshotMemo<List<String>>()
        val scope = DataScope("dev", "oauth", "user", "farm")
        var decodes = 0
        val decode: (String) -> List<String> = { decodes++; listOf(it) }
        val first = memo.value(scope, StoredSnapshot("old", 1), decode)
        assertSame(first, memo.value(scope, StoredSnapshot("old", 1), decode))
        assertEquals(1, decodes)
        assertEquals(listOf("new"), memo.value(scope, StoredSnapshot("new", 1), decode))
        assertEquals(listOf("new"), memo.value(scope.copy(farmId = "another"), StoredSnapshot("new", 1), decode))
        assertEquals(3, decodes)
    }
}
