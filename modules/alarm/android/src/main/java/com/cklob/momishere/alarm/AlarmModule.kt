package com.cklob.momishere.alarm

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import expo.modules.interfaces.permissions.PermissionsResponseListener
import java.io.File

class ScheduleOptions : Record {
  @Field
  var id: String = ""

  @Field
  var at: Double = 0.0

  @Field
  var title: String = ""

  @Field
  var snoozeMinutes: Int = 5

  @Field
  var soundPath: String? = null
}

class AlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val prefs
    get() = context.getSharedPreferences("com.cklob.momishere.alarm.permission", Context.MODE_PRIVATE)

  override fun definition() = ModuleDefinition {
    Name("Alarm")

    Function("isSupported") {
      true
    }

    AsyncFunction("getPermission") {
      status()
    }

    AsyncFunction("requestPermission") { promise: Promise ->
      request(promise)
    }

    AsyncFunction("schedule") { options: ScheduleOptions ->
      val ctx = context
      if (!AlarmScheduler.isReady(ctx)) throw CodedException("NO_PERMISSION", "Alarm permissions are missing", null)
      if (options.id.isBlank() || options.at <= System.currentTimeMillis()) {
        throw CodedException("FAILED", "Invalid alarm", null)
      }
      val sound = options.soundPath
        ?.let { Uri.parse(it).path }
        ?.let { AlarmStore.importSound(ctx, File(it)) }
      val entry = AlarmEntry(
        id = options.id,
        at = options.at.toLong(),
        title = options.title,
        snoozeMinutes = options.snoozeMinutes.coerceIn(1, 60),
        soundPath = sound
      )
      if (!AlarmScheduler.schedule(ctx, entry)) {
        sound?.let { File(it).delete() }
        throw CodedException("FAILED", "Could not schedule alarm", null)
      }
      Unit
    }

    AsyncFunction("cancel") { id: String ->
      AlarmScheduler.cancel(context, id)
    }

    AsyncFunction("list") {
      val now = System.currentTimeMillis()
      AlarmStore.all(context)
        .filter { it.at > now }
        .map { mapOf("id" to it.id, "at" to it.at.toDouble(), "title" to it.title, "voice" to (AlarmStore.soundFile(it) != null)) }
    }

    AsyncFunction("clearSound") { id: String ->
      AlarmStore.clearSound(context, id)
    }

    AsyncFunction("clearSounds") {
      AlarmStore.clearSounds(context)
    }
  }

  private fun notificationsGranted(ctx: Context): Boolean =
    Build.VERSION.SDK_INT < 33 ||
      ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

  private fun status(): String {
    val ctx = context
    if (AlarmScheduler.isReady(ctx)) return "granted"
    if (!notificationsGranted(ctx) && !prefs.getBoolean("askedNotifications", false)) return "undetermined"
    return "denied"
  }

  private fun request(promise: Promise) {
    val ctx = context
    if (!notificationsGranted(ctx) && !prefs.getBoolean("askedNotifications", false)) {
      val permissions = appContext.permissions
      if (permissions != null) {
        prefs.edit().putBoolean("askedNotifications", true).apply()
        permissions.askForPermissions(
          PermissionsResponseListener { promise.resolve(status()) },
          Manifest.permission.POST_NOTIFICATIONS
        )
        return
      }
    }
    when {
      !AlarmScheduler.canNotify(ctx) -> openSettings(
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
      )
      !AlarmScheduler.canScheduleExact(ctx) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> openSettings(
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${ctx.packageName}"))
      )
      !AlarmScheduler.canFullScreen(ctx) && Build.VERSION.SDK_INT >= 34 -> openSettings(
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${ctx.packageName}"))
      )
    }
    promise.resolve(status())
  }

  private fun openSettings(intent: Intent) {
    val activity = appContext.currentActivity
    try {
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    } catch (e: Exception) {
      val fallback = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(fallback)
      } catch (ignored: Exception) {
      }
    }
  }
}
