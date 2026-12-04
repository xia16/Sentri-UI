package com.sentri.nativeapp
import com.sentri.nativeapp.network.*
import com.sentri.nativeapp.ui.*
import org.junit.Assert.*
import org.junit.Test
class AppRoutingTest {
    private val account=AccountContext(Identity("user","name",null,"user",emptyList()),Farm("farm","Farm"))
    @Test fun authenticatedAccountEntersRealHome(){assertTrue(shouldShowHome(ConnectionUiState(page=Page.ACCOUNT,account=account)))}
    @Test fun loginFarmChoiceAndHostedAuthNeverEnterHome(){
        assertFalse(shouldShowHome(ConnectionUiState()))
        assertFalse(shouldShowHome(ConnectionUiState(page=Page.FARMS)))
        assertFalse(shouldShowHome(ConnectionUiState(page=Page.ACCOUNT)))
        assertFalse(shouldShowHome(ConnectionUiState(page=Page.ACCOUNT,account=account,webUrl="https://example.invalid/auth")))
    }
}
