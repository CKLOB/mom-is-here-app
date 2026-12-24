package com.cklob.momishere.alarm

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat

class AlarmActivity : Activity() {
  private var alarmId: String? = null

  private val closed = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      finish()
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    wakeUp()
    ContextCompat.registerReceiver(
      this,
      closed,
      IntentFilter(AlarmRingService.ACTION_CLOSED),
      ContextCompat.RECEIVER_NOT_EXPORTED
    )
    render(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    render(intent)
  }

  override fun onDestroy() {
    try {
      unregisterReceiver(closed)
    } catch (e: Exception) {
    }
    super.onDestroy()
  }

  private fun wakeUp() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
          WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
      )
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
  }

  private fun render(intent: Intent?) {
    val id = intent?.getStringExtra(AlarmScheduler.EXTRA_ID)
    val entry = id?.let { AlarmStore.get(this, it) }
    if (id == null || entry == null) {
      finish()
      return
    }
    alarmId = id
    val density = resources.displayMetrics.density
    val pad = (24 * density).toInt()
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(pad, pad, pad, pad)
    }
    val time = TextView(this).apply {
      text = android.text.format.DateFormat.getTimeFormat(this@AlarmActivity).format(java.util.Date(entry.at))
      textSize = 56f
      typeface = Typeface.DEFAULT_BOLD
      gravity = Gravity.CENTER
    }
    val title = TextView(this).apply {
      text = entry.title.ifBlank { getString(R.string.alarm_default_title) }
      textSize = 22f
      gravity = Gravity.CENTER
      setPadding(0, pad / 2, 0, pad * 2)
    }
    val dismiss = Button(this).apply {
      text = getString(R.string.alarm_dismiss)
      textSize = 22f
      setOnClickListener { send(AlarmRingService.ACTION_DISMISS) }
    }
    val snooze = Button(this).apply {
      text = getString(R.string.alarm_snooze, entry.snoozeMinutes)
      textSize = 20f
      setOnClickListener { send(AlarmRingService.ACTION_SNOOZE) }
    }
    val buttonParams = LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      (72 * density).toInt()
    ).apply { topMargin = pad / 2 }
    root.addView(time)
    root.addView(title)
    root.addView(dismiss, buttonParams)
    root.addView(snooze, LinearLayout.LayoutParams(buttonParams))
    setContentView(root)
  }

  private fun send(action: String) {
    val id = alarmId ?: run {
      finish()
      return
    }
    startService(
      Intent(this, AlarmRingService::class.java)
        .setAction(action)
        .putExtra(AlarmScheduler.EXTRA_ID, id)
    )
    finish()
  }
}
