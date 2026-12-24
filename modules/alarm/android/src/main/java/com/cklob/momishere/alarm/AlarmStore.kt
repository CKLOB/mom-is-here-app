package com.cklob.momishere.alarm

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class AlarmEntry(
  val id: String,
  val at: Long,
  val title: String,
  val snoozeMinutes: Int,
  val soundPath: String?
) {
  fun toJson(): JSONObject = JSONObject()
    .put("id", id)
    .put("at", at)
    .put("title", title)
    .put("snoozeMinutes", snoozeMinutes)
    .put("soundPath", soundPath ?: JSONObject.NULL)

  companion object {
    fun fromJson(o: JSONObject): AlarmEntry = AlarmEntry(
      id = o.getString("id"),
      at = o.getLong("at"),
      title = o.optString("title", ""),
      snoozeMinutes = o.optInt("snoozeMinutes", 5),
      soundPath = if (o.isNull("soundPath")) null else o.optString("soundPath")
    )
  }
}

object AlarmStore {
  private const val PREFS = "com.cklob.momishere.alarm"
  private const val KEY = "alarms"

  @Synchronized
  fun all(context: Context): List<AlarmEntry> {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)
      ?: return emptyList()
    return try {
      val arr = JSONArray(raw)
      (0 until arr.length()).mapNotNull { i ->
        try {
          AlarmEntry.fromJson(arr.getJSONObject(i))
        } catch (e: Exception) {
          null
        }
      }
    } catch (e: Exception) {
      emptyList()
    }
  }

  @Synchronized
  fun get(context: Context, id: String): AlarmEntry? = all(context).firstOrNull { it.id == id }

  @Synchronized
  fun put(context: Context, entry: AlarmEntry) {
    save(context, all(context).filter { it.id != entry.id } + entry)
  }

  @Synchronized
  fun remove(context: Context, id: String) {
    save(context, all(context).filter { it.id != id })
  }

  @Synchronized
  fun replaceAll(context: Context, entries: List<AlarmEntry>) {
    save(context, entries)
  }

  private fun save(context: Context, entries: List<AlarmEntry>) {
    val arr = JSONArray()
    entries.sortedBy { it.at }.forEach { arr.put(it.toJson()) }
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, arr.toString()).apply()
  }
}
