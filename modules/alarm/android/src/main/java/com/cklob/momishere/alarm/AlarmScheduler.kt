package com.cklob.momishere.alarm

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationManagerCompat

object AlarmScheduler {
  const val EXTRA_ID = "com.cklob.momishere.alarm.ID"
  private const val MISSED_GRACE_MS = 10 * 60 * 1000L

  fun canScheduleExact(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    val am = context.getSystemService(AlarmManager::class.java) ?: return false
    return am.canScheduleExactAlarms()
  }

  fun canNotify(context: Context): Boolean =
    NotificationManagerCompat.from(context).areNotificationsEnabled()

  fun canFullScreen(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < 34) return true
    val nm = context.getSystemService(NotificationManager::class.java) ?: return false
    return nm.canUseFullScreenIntent()
  }

  fun isReady(context: Context): Boolean =
    canScheduleExact(context) && canNotify(context) && canFullScreen(context)

  private fun requestCode(id: String): Int = id.hashCode()

  private fun firePendingIntent(context: Context, id: String): PendingIntent {
    val intent = Intent(context, AlarmReceiver::class.java)
      .setAction("com.cklob.momishere.alarm.FIRE")
      .setData(android.net.Uri.parse("momishere-alarm://$id"))
      .putExtra(EXTRA_ID, id)
    return PendingIntent.getBroadcast(
      context,
      requestCode(id),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun showPendingIntent(context: Context, id: String): PendingIntent {
    val intent = Intent(context, AlarmActivity::class.java)
      .putExtra(EXTRA_ID, id)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(
      context,
      requestCode(id),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun arm(context: Context, entry: AlarmEntry): Boolean {
    if (!canScheduleExact(context)) return false
    val am = context.getSystemService(AlarmManager::class.java) ?: return false
    return try {
      am.setAlarmClock(
        AlarmManager.AlarmClockInfo(entry.at, showPendingIntent(context, entry.id)),
        firePendingIntent(context, entry.id)
      )
      true
    } catch (e: SecurityException) {
      false
    }
  }

  fun disarm(context: Context, id: String) {
    val am = context.getSystemService(AlarmManager::class.java) ?: return
    am.cancel(firePendingIntent(context, id))
  }

  fun schedule(context: Context, entry: AlarmEntry): Boolean {
    if (!arm(context, entry)) return false
    AlarmStore.put(context, entry)
    return true
  }

  fun cancel(context: Context, id: String) {
    disarm(context, id)
    AlarmStore.remove(context, id)
  }

  fun restoreAll(context: Context) {
    AlarmStore.purgeSounds(context)
    val now = System.currentTimeMillis()
    val kept = AlarmStore.all(context).filter { it.at > now - MISSED_GRACE_MS }
    AlarmStore.replaceAll(context, kept)
    kept.forEach { entry ->
      if (entry.at <= now) {
        AlarmRingService.start(context, entry.id)
      } else {
        arm(context, entry)
      }
    }
  }
}
