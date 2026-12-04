package com.sentri.nativeapp.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.sentri.nativeapp.R
import com.sentri.nativeapp.config.AppConfig
import com.sentri.nativeapp.design.*
import com.sentri.nativeapp.network.FarmChoice

/** Production authentication shell. Hosted login owns credentials; native UI owns farm choice. */
@Composable
fun ConnectionScreen(state:ConnectionUiState,config:AppConfig,onLogin:()->Unit,onRefresh:()->Unit,
    onChoose:(FarmChoice)->Unit,onLogout:()->Unit,onCallback:(String)->Unit,onCloseWeb:()->Unit,onWebFailure:()->Unit){
    val colors=SentriTheme.colors
    if(state.webUrl!=null){
        Box(Modifier.fillMaxSize().background(colors.background).safeDrawingPadding()){
            LoginWebView(state.webUrl,config,onCallback,onCloseWeb,onWebFailure,Modifier.fillMaxSize())
        }
        return
    }
    if (state.busy && state.page != Page.FARMS && state.failure == null) {
        Box(Modifier.fillMaxSize().background(colors.background))
        return
    }
    Column(Modifier.fillMaxSize().background(colors.background).safeDrawingPadding().padding(horizontal=SentriDimens.gutter)){
        Spacer(Modifier.height(32.dp))
        Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)){
            SentriIcon("barn",null,Modifier.size(24.dp))
            Text(stringResource(R.string.auth_brand),fontFamily=SentriType.sans,fontSize=20.sp,fontWeight=FontWeight.Bold,color=colors.ink)
        }
        Spacer(Modifier.height(30.dp))
        if (state.page != Page.ACCOUNT) Text(stringResource(if (state.page == Page.FARMS) R.string.choose_farm else R.string.auth_welcome),
            fontFamily=SentriType.sans,fontSize=28.sp,lineHeight=36.sp,fontWeight=FontWeight.SemiBold,color=colors.ink)
        Spacer(Modifier.height(8.dp))
        if(state.page==Page.FARMS)Text(stringResource(R.string.auth_farm_hint),fontFamily=SentriType.sans,fontSize=14.sp,color=colors.muted)
        Spacer(Modifier.height(24.dp))
        state.failure?.let{failure->
            SentriPanel{Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                Text(stringResource(when(failure.kind){Failure.NETWORK->R.string.network_error;Failure.AUTHENTICATION->R.string.session_expired;Failure.LOGIN->R.string.login_error;Failure.BUSINESS->R.string.business_error;Failure.UNKNOWN->R.string.unknown_error}),color=colors.red)
                SentriButton(stringResource(R.string.auth_retry),if(state.page==Page.LOGIN)onLogin else onRefresh,Modifier.fillMaxWidth(),enabled=!state.busy)
            }}
            Spacer(Modifier.height(16.dp))
        }
        if(state.page==Page.FARMS){
            LazyColumn(Modifier.weight(1f),contentPadding=PaddingValues(bottom=16.dp)){
                if(state.farms.isNotEmpty())item{
                    SentriPanel{Column{
                        state.farms.forEachIndexed{index,farm->
                            if(index>0)HorizontalDivider(Modifier.padding(start=64.dp,end=14.dp),color=colors.rule)
                            SentriRow(farm.farmId,when{farm.isChosen->stringResource(R.string.auth_last_farm);farm.isDefault->stringResource(R.string.default_farm);else->null},"barn",
                                if(!state.busy)({onChoose(farm)})else null,Modifier.testTag("farm-choice-${farm.farmId}"))
                        }
                    }}
                }
                if(state.farms.isEmpty()&&!state.busy&&state.failure==null)item{
                    SentriPanel{Column(Modifier.fillMaxWidth().padding(24.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(16.dp)){
                        SentriIcon("barn",null,Modifier.size(32.dp),colors.muted)
                        Text(stringResource(R.string.no_farms),color=colors.muted)
                        SentriButton(stringResource(R.string.auth_retry),onRefresh,primary=false)
                    }}
                }
            }
        }else{
            Spacer(Modifier.weight(1f))
            if(!state.busy&&state.failure==null)SentriButton(stringResource(R.string.login),onLogin,Modifier.fillMaxWidth().testTag("auth-login"))
        }
        if(state.busy && state.page == Page.FARMS)Row(Modifier.fillMaxWidth().padding(vertical=16.dp),horizontalArrangement=Arrangement.spacedBy(10.dp,Alignment.CenterHorizontally),verticalAlignment=Alignment.CenterVertically){
            CircularProgressIndicator(Modifier.size(18.dp),color=colors.ink,strokeWidth=2.dp)
            Text(if(state.selectingFarmId!=null)stringResource(R.string.auth_entering_farm,state.selectingFarmId)else stringResource(R.string.auth_loading_farms),color=colors.muted,fontSize=13.sp)
        }
        if(state.page==Page.FARMS)SentriButton(stringResource(R.string.logout),onLogout,Modifier.fillMaxWidth().padding(bottom=16.dp),primary=false,enabled=!state.busy)
        Spacer(Modifier.height(16.dp))
    }
}
