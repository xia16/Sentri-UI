package com.sentri.nativeapp

import androidx.compose.ui.test.*
import androidx.compose.ui.graphics.asAndroidBitmap
import android.graphics.Bitmap
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.test.platform.app.InstrumentationRegistry
import com.sentri.nativeapp.config.AppConfig
import com.sentri.nativeapp.design.SentriAppTheme
import com.sentri.nativeapp.network.FarmChoice
import com.sentri.nativeapp.ui.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

class ConnectionScreenTest {
    @get:Rule val compose=createComposeRule()
    private val context get()=InstrumentationRegistry.getInstrumentation().targetContext
    private val farms=listOf(FarmChoice("xx-dev","oauth",false,false),FarmChoice("yy-dev","oauth",false,true),FarmChoice("zz-dev","oauth",true,false))
    @Test fun farmListUsesOneTapSelectionWithoutDiagnosticControls(){
        var chosen:FarmChoice?=null
        compose.setContent{SentriAppTheme{ConnectionScreen(ConnectionUiState(page=Page.FARMS,farms=farms),AppConfig.current(),{},{},{chosen=it},{},{},{},{})}}
        compose.onNodeWithText(context.getString(R.string.choose_farm)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.auth_last_farm)).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.integration_title)).assertDoesNotExist()
        compose.onNodeWithText(context.getString(R.string.home_preview_entry)).assertDoesNotExist()
        context.cacheDir.resolve("farm-choice-preview.png").outputStream().use{compose.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG,100,it)}
        compose.onNodeWithTag("farm-choice-zz-dev").performClick()
        assertEquals(farms.last(),chosen)
    }
    @Test fun selectingFarmPreventsOtherChoicesAndShowsProgress(){
        compose.setContent{SentriAppTheme{ConnectionScreen(ConnectionUiState(page=Page.FARMS,farms=farms,busy=true,selectingFarmId="zz-dev"),AppConfig.current(),{},{},{error("Duplicate selection")},{},{},{},{})}}
        compose.onNodeWithTag("farm-choice-xx-dev").assertHasNoClickAction()
        compose.onNodeWithText(context.getString(R.string.auth_entering_farm,"zz-dev")).assertIsDisplayed()
        compose.onNodeWithText(context.getString(R.string.logout)).assertIsNotEnabled()
    }
    @Test fun failedFarmLoadCanRetryAndHasNoEndpointOrPreview(){
        var retried=false
        compose.setContent{SentriAppTheme{ConnectionScreen(ConnectionUiState(page=Page.FARMS,failure=UiFailure(Failure.NETWORK)),AppConfig.current(),{},{retried=true},{},{},{},{},{})}}
        compose.onNodeWithText(context.getString(R.string.auth_retry)).performClick();assertTrue(retried)
        compose.onNodeWithText(AppConfig.current().graphqlUrl,substring=true).assertDoesNotExist()
    }
    @Test fun restoringSessionHasNoConnectingTextOrManualLoginStep() {
        compose.setContent { SentriAppTheme { ConnectionScreen(
            ConnectionUiState(page = Page.ACCOUNT, busy = true), AppConfig.current(), {}, {}, {}, {}, {}, {}, {}) } }
        compose.onNodeWithText(context.getString(R.string.auth_loading)).assertDoesNotExist()
        compose.onNodeWithTag("auth-login").assertDoesNotExist()
    }

}
