package com.sentri.app

import android.app.Application

class SentriApp : Application() {
    val connections by lazy { Connections(this) }
}
