package com.cklob.momishere.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.media.ToneGenerator
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

class AlarmRingService : Service() {
  private var player: MediaPlayer? = null
  private var tone: ToneGenerator? = null
  private var vibrator: Vibrator? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var currentId: String? = null
  private val handler = Handler(Looper.getMainLooper())
  private val timeout = Runnable { finishAlarm(snooze = false) }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val id = intent?.getStringExtra(AlarmScheduler.EXTRA_ID)
    when (intent?.action) {
      ACTION_DISMISS, ACTION_SNOOZE -> {
        val snooze = intent?.action == ACTION_SNOOZE
        if (currentId != null && (id == null || id == currentId)) {
          finishAlarm(snooze)
        } else {
          if (id != null) settle(id, snooze)
          if (currentId == null) stopSelf()
        }
        return START_NOT_STICKY
      }
    }
    val entry = id?.let { AlarmStore.get(this, it) }
    if (entry == null) {
      if (currentId == null) stopSelf()
      return START_NOT_STICKY
    }
    currentId?.let { if (it != entry.id) AlarmStore.remove(this, it) }
    currentId = entry.id
    startInForeground(entry)
    ring(entry)
    handler.removeCallbacks(timeout)
    handler.postDelayed(timeout, RING_LIMIT_MS)
    return START_NOT_STICKY
  }

  private fun startInForeground(entry: AlarmEntry) {
    ensureChannel(this)
    val notification = buildNotification(entry)
    val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED else 0
    ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, type)
  }

  private fun buildNotification(entry: AlarmEntry): Notification {
    val title = entry.title.ifBlank { getString(R.string.alarm_default_title) }
    val full = PendingIntent.getActivity(
      this,
      entry.id.hashCode(),
      Intent(this, AlarmActivity::class.java)
        .putExtra(AlarmScheduler.EXTRA_ID, entry.id)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val time = android.text.format.DateFormat.getTimeFormat(this).format(java.util.Date(entry.at))
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title)
      .setContentText(time)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(full)
      .setFullScreenIntent(full, true)
      .addAction(0, getString(R.string.alarm_snooze, entry.snoozeMinutes), actionIntent(this, ACTION_SNOOZE, entry.id))
      .addAction(0, getString(R.string.alarm_dismiss), actionIntent(this, ACTION_DISMISS, entry.id))
      .build()
  }

  private fun ring(entry: AlarmEntry) {
    stopSound()
    acquireWakeLock()
    val attrs = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    if (soundUris(entry).none { tryPlay(it, attrs) }) playTone()
    vibrate()
  }

  private fun soundUris(entry: AlarmEntry): Sequence<Uri> = sequence {
    AlarmStore.soundFile(entry)?.let { yield(Uri.fromFile(it)) }
    RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)?.let { yield(it) }
    RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)?.let { yield(it) }
  }

  private fun tryPlay(uri: Uri, attrs: AudioAttributes): Boolean {
    val p = MediaPlayer()
    return try {
      p.setAudioAttributes(attrs)
      p.setDataSource(this, uri)
      p.isLooping = true
      p.prepare()
      p.start()
      player = p
      true
    } catch (e: Exception) {
      p.release()
      false
    }
  }

  private fun playTone() {
    tone = try {
      ToneGenerator(AudioManager.STREAM_ALARM, ToneGenerator.MAX_VOLUME).apply {
        startTone(ToneGenerator.TONE_SUP_RINGTONE)
      }
    } catch (e: RuntimeException) {
      null
    }
  }

  private fun vibrate() {
    val v = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      getSystemService(VibratorManager::class.java)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    } ?: return
    vibrator = v
    val pattern = longArrayOf(0, 800, 600)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      v.vibrate(VibrationEffect.createWaveform(pattern, 0))
    } else {
      @Suppress("DEPRECATION")
      v.vibrate(pattern, 0)
    }
  }

  private fun acquireWakeLock() {
    if (wakeLock?.isHeld == true) return
    val pm = getSystemService(PowerManager::class.java) ?: return
    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "momishere:alarm").apply {
      acquire(RING_LIMIT_MS + 60_000L)
    }
  }

  private fun stopSound() {
    player?.let {
      try {
        it.stop()
      } catch (e: Exception) {
      }
      it.release()
    }
    player = null
    tone?.release()
    tone = null
    vibrator?.cancel()
    vibrator = null
  }

  private fun finishAlarm(snooze: Boolean) {
    handler.removeCallbacks(timeout)
    currentId?.let { settle(it, snooze) }
    currentId = null
    stopSound()
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
    sendBroadcast(Intent(ACTION_CLOSED).setPackage(packageName))
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun settle(id: String, snooze: Boolean) {
    val entry = AlarmStore.get(this, id)
    if (snooze && entry != null) {
      val next = entry.copy(at = System.currentTimeMillis() + entry.snoozeMinutes * 60_000L)
      if (!AlarmScheduler.schedule(this, next)) AlarmStore.remove(this, id)
    } else {
      AlarmStore.remove(this, id)
    }
  }

  override fun onDestroy() {
    handler.removeCallbacks(timeout)
    stopSound()
    wakeLock?.let { if (it.isHeld) it.release() }
    super.onDestroy()
  }

  companion object {
    const val ACTION_DISMISS = "com.cklob.momishere.alarm.DISMISS"
    const val ACTION_SNOOZE = "com.cklob.momishere.alarm.SNOOZE"
    const val ACTION_CLOSED = "com.cklob.momishere.alarm.CLOSED"
    private const val CHANNEL_ID = "momishere-alarm"
    private const val NOTIFICATION_ID = 4189
    private const val RING_LIMIT_MS = 10 * 60 * 1000L

    fun start(context: Context, id: String) {
      if (!AlarmScheduler.canScheduleExact(context)) return
      val intent = Intent(context, AlarmRingService::class.java).putExtra(AlarmScheduler.EXTRA_ID, id)
      try {
        ContextCompat.startForegroundService(context, intent)
      } catch (e: Exception) {
      }
    }

    fun actionIntent(context: Context, action: String, id: String): PendingIntent {
      val intent = Intent(context, AlarmRingService::class.java)
        .setAction(action)
        .putExtra(AlarmScheduler.EXTRA_ID, id)
      return PendingIntent.getService(
        context,
        (action + id).hashCode(),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    fun ensureChannel(context: Context) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      val nm = context.getSystemService(NotificationManager::class.java) ?: return
      if (nm.getNotificationChannel(CHANNEL_ID) != null) return
      val channel = NotificationChannel(
        CHANNEL_ID,
        context.getString(R.string.alarm_channel_name),
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = context.getString(R.string.alarm_channel_description)
        setSound(null, null)
        enableVibration(false)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(channel)
    }
  }
}
