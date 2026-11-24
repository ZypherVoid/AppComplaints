package expo.modules.questlogwidget

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class WidgetTask(val id: String, val title: String, val difficulty: String, val xp: Int)

data class Snapshot(
  val level: Int,
  val rank: String,
  val color: String,
  val xpInto: Int,
  val xpNext: Int,
  val streak: Int,
  val tasks: List<WidgetTask>,
) {
  val progress: Float get() = if (xpNext > 0) xpInto.toFloat() / xpNext else 0f
}

/** SharedPreferences shared between the app (via the Expo module) and the Glance widgets. */
object WidgetStore {
  private const val PREFS = "questlog_widget"
  private const val KEY_SNAPSHOT = "snapshot"
  private const val KEY_QUEUE = "completion_queue"

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun writeSnapshot(ctx: Context, json: String) = prefs(ctx).edit().putString(KEY_SNAPSHOT, json).apply()

  fun read(ctx: Context): Snapshot? {
    val raw = prefs(ctx).getString(KEY_SNAPSHOT, null) ?: return null
    return try {
      val o = JSONObject(raw)
      val arr = o.optJSONArray("tasks") ?: JSONArray()
      val tasks = (0 until arr.length()).map {
        val t = arr.getJSONObject(it)
        WidgetTask(t.getString("id"), t.getString("title"), t.optString("difficulty"), t.optInt("xp"))
      }
      Snapshot(
        o.optInt("level", 1), o.optString("rank", "Bronze"), o.optString("color", "#FF9F43"),
        o.optInt("xpInto"), o.optInt("xpNext", 100), o.optInt("streak"), tasks,
      )
    } catch (e: Exception) {
      null
    }
  }

  /**
   * Called from the widget checkbox. Queues the id for the app (which applies the real
   * XP with streak/combo/crit on next launch) and updates the snapshot optimistically.
   */
  fun markComplete(ctx: Context, taskId: String) {
    val p = prefs(ctx)
    val queue = JSONArray(p.getString(KEY_QUEUE, "[]"))
    queue.put(taskId)
    val raw = p.getString(KEY_SNAPSHOT, null)
    val edit = p.edit().putString(KEY_QUEUE, queue.toString())
    if (raw != null) {
      val o = JSONObject(raw)
      val arr = o.optJSONArray("tasks") ?: JSONArray()
      val kept = JSONArray()
      var gained = 0
      for (i in 0 until arr.length()) {
        val t = arr.getJSONObject(i)
        if (t.getString("id") == taskId) gained = t.optInt("xp") else kept.put(t)
      }
      o.put("tasks", kept)
      o.put("xpInto", minOf(o.optInt("xpInto") + gained, o.optInt("xpNext", 100)))
      edit.putString(KEY_SNAPSHOT, o.toString())
    }
    edit.apply()
  }

  fun takeQueue(ctx: Context): List<String> {
    val p = prefs(ctx)
    val arr = JSONArray(p.getString(KEY_QUEUE, "[]"))
    p.edit().putString(KEY_QUEUE, "[]").apply()
    return (0 until arr.length()).map { arr.getString(it) }
  }
}
