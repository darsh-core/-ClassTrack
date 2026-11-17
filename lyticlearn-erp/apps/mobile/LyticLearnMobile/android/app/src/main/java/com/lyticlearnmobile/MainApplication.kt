package com.lyticlearnmobile

import android.app.Application
import androidx.core.content.res.ResourcesCompat
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)

    try {
      val fontManager = ReactFontManager.getInstance()
      val typeface = ResourcesCompat.getFont(this, R.font.plus_jakarta_sans)
      if (typeface != null) {
        fontManager.addCustomFont("PlusJakartaSans", typeface)
        fontManager.addCustomFont("Plus Jakarta Sans", typeface)
        fontManager.addCustomFont("sans-serif", typeface)
        fontManager.addCustomFont("sans-serif-medium", typeface)
        fontManager.addCustomFont("sans-serif-light", typeface)
        fontManager.addCustomFont("Roboto", typeface)
        fontManager.addCustomFont("System", typeface)
      }
    } catch (e: Exception) {
      e.printStackTrace()
    }
  }
}
