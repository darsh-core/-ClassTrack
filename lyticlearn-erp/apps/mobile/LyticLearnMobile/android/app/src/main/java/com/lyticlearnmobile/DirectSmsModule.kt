package com.lyticlearnmobile

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.telephony.SmsManager
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DirectSmsModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DirectSms"

  @ReactMethod
  fun sendDirectSms(phoneNumber: String, message: String, promise: Promise) {
    try {
      val cleanPhone = phoneNumber.replace(Regex("[^0-9+]"), "")
      if (cleanPhone.isBlank()) {
        promise.reject("INVALID_PHONE", "A valid phone number is required.")
        return
      }
      if (message.isBlank()) {
        promise.reject("INVALID_MESSAGE", "SMS message body cannot be empty.")
        return
      }

      val permStatus = ContextCompat.checkSelfPermission(
        reactApplicationContext,
        Manifest.permission.SEND_SMS
      )
      if (permStatus != PackageManager.PERMISSION_GRANTED) {
        promise.reject("PERMISSION_DENIED", "SMS permission was not granted.")
        return
      }

      val smsManager: SmsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        reactApplicationContext.getSystemService(SmsManager::class.java)
          ?: @Suppress("DEPRECATION") SmsManager.getDefault()
      } else {
        @Suppress("DEPRECATION")
        SmsManager.getDefault()
      }

      val parts = smsManager.divideMessage(message)
      if (parts.size > 1) {
        smsManager.sendMultipartTextMessage(cleanPhone, null, parts, null, null)
      } else {
        smsManager.sendTextMessage(cleanPhone, null, message, null, null)
      }

      val result = Arguments.createMap().apply {
        putBoolean("success", true)
        putString("phoneNumber", cleanPhone)
        putInt("parts", parts.size)
      }
      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("SMS_SEND_FAILED", e.message ?: "Failed to send SMS directly.", e)
    }
  }
}
