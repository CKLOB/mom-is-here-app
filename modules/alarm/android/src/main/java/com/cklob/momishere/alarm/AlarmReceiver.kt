package com.cklob.momishere.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getStringExtra(AlarmScheduler.EXTRA_ID) ?: return
    if (AlarmStore.get(context, id) == null) return
    AlarmRingService.start(context, id)
  }
}
