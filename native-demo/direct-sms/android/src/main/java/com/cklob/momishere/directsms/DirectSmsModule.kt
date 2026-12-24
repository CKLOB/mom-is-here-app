package com.cklob.momishere.directsms

import android.Manifest
import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telephony.SmsManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.UUID

class DirectSmsModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  private val handler = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("DirectSms")

    Function("isGranted") { granted() }

    AsyncFunction("send") { number: String, body: String, promise: Promise ->
      handler.post { send(number, body) { promise.resolve(it) } }
    }
  }

  private fun granted() =
    ContextCompat.checkSelfPermission(context, Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED

  private fun smsManager(ctx: Context): SmsManager? =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      ctx.getSystemService(SmsManager::class.java)
    } else {
      @Suppress("DEPRECATION")
      SmsManager.getDefault()
    }

  private fun send(number: String, body: String, done: (String) -> Unit) {
    val ctx = context.applicationContext
    if (!granted() || number.isBlank() || body.isBlank()) return done(FAILED)
    val phone = ctx.getSystemService(TelephonyManager::class.java)
    if (phone?.simState != TelephonyManager.SIM_STATE_READY) return done(NO_SIM)
    val sms = smsManager(ctx) ?: return done(FAILED)
    val parts = sms.divideMessage(body)
    val action = "com.cklob.momishere.directsms.SENT.${UUID.randomUUID()}"
    var left = parts.size
    var sent = 0
    var finished = false
    lateinit var receiver: BroadcastReceiver

    fun finish(result: String) {
      if (finished) return
      finished = true
      handler.removeCallbacksAndMessages(action)
      runCatching { ctx.unregisterReceiver(receiver) }
      done(result)
    }

    receiver = object : BroadcastReceiver() {
      override fun onReceive(c: Context, intent: Intent) {
        left--
        if (resultCode == Activity.RESULT_OK) sent++
        if (left > 0) return
        finish(
          when (sent) {
            parts.size -> SENT
            0 -> FAILED
            else -> UNKNOWN
          },
        )
      }
    }
    ContextCompat.registerReceiver(ctx, receiver, IntentFilter(action), ContextCompat.RECEIVER_NOT_EXPORTED)
    val intents = ArrayList(
      parts.indices.map { i ->
        PendingIntent.getBroadcast(
          ctx,
          i,
          Intent(action).setPackage(ctx.packageName),
          PendingIntent.FLAG_ONE_SHOT or PendingIntent.FLAG_IMMUTABLE,
        )
      },
    )
    handler.postAtTime({ finish(UNKNOWN) }, action, android.os.SystemClock.uptimeMillis() + TIMEOUT_MS)
    try {
      sms.sendMultipartTextMessage(number, null, parts, intents, null)
    } catch (e: Exception) {
      finish(FAILED)
    }
  }

  private companion object {
    const val SENT = "SENT"
    const val FAILED = "FAILED"
    const val NO_SIM = "NO_SIM"
    const val UNKNOWN = "UNKNOWN"
    const val TIMEOUT_MS = 60_000L
  }
}
