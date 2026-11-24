package expo.modules.questlogwidget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.actionStartActivity
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

private val Bg = Color(0xFF0B0B14)
private val Card = Color(0xFF1F1F38)
private val Muted = Color(0xFF8A8AB0)
private val TextC = Color(0xFFF5F5FF)

private fun parse(hex: String) = try {
  Color(android.graphics.Color.parseColor(hex))
} catch (e: Exception) {
  Color(0xFFFF9F43)
}

private fun diffColor(d: String) = when (d) {
  "easy" -> Color(0xFF2EE59D)
  "medium" -> Color(0xFF48DBFB)
  "hard" -> Color(0xFFFF9F43)
  "epic" -> Color(0xFFFF4DDB)
  else -> Muted
}

private fun launchApp(ctx: Context) =
  ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let { actionStartActivity(it) }

@Composable
private fun Header(s: Snapshot) {
  val accent = parse(s.color)
  Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
    Text("LV ${s.level}", style = TextStyle(color = ColorProvider(accent), fontSize = 20.sp, fontWeight = FontWeight.Bold))
    Spacer(GlanceModifier.defaultWeight())
    Text("🔥 ${s.streak}", style = TextStyle(color = ColorProvider(TextC), fontSize = 14.sp, fontWeight = FontWeight.Bold))
  }
  Text(s.rank.uppercase(), style = TextStyle(color = ColorProvider(Muted), fontSize = 10.sp))
  Spacer(GlanceModifier.height(6.dp))
  LinearProgressIndicator(
    progress = s.progress,
    modifier = GlanceModifier.fillMaxWidth().height(8.dp),
    color = ColorProvider(accent),
    backgroundColor = ColorProvider(Card),
  )
  Text("${s.xpInto} / ${s.xpNext} XP", style = TextStyle(color = ColorProvider(Muted), fontSize = 10.sp))
}

@Composable
private fun Empty() {
  Text("Open QuestLog to start your quest", style = TextStyle(color = ColorProvider(TextC), fontSize = 12.sp))
}

@Composable
private fun Frame(content: @Composable () -> Unit) {
  val ctx = LocalContext.current
  val base = GlanceModifier.fillMaxSize().background(Bg).cornerRadius(20.dp).padding(12.dp)
  Column(launchApp(ctx)?.let { base.clickable(it) } ?: base) { content() }
}

class SmallWidget : GlanceAppWidget() {
  override suspend fun provideGlance(context: Context, id: GlanceId) {
    provideContent {
      // Read on every composition so updateAll() shows fresh data.
      val s = WidgetStore.read(LocalContext.current)
      Frame { if (s == null) Empty() else Header(s) }
    }
  }
}

class MediumWidget : GlanceAppWidget() {
  override suspend fun provideGlance(context: Context, id: GlanceId) {
    provideContent {
      val s = WidgetStore.read(LocalContext.current)
      Frame {
        if (s == null) {
          Empty()
          return@Frame
        }
        Header(s)
        Spacer(GlanceModifier.height(6.dp))
        if (s.tasks.isEmpty()) {
          Text("All quests cleared! ✨", style = TextStyle(color = ColorProvider(TextC), fontSize = 13.sp))
        }
        s.tasks.take(3).forEach { t -> TaskRow(t) }
      }
    }
  }
}

@Composable
private fun TaskRow(t: WidgetTask) {
  Row(
    GlanceModifier.fillMaxWidth().padding(vertical = 3.dp)
      .clickable(actionRunCallback<CompleteTaskAction>(actionParametersOf(TaskIdKey to t.id))),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    // Big tappable checkbox
    Box(
      GlanceModifier.size(22.dp).cornerRadius(6.dp).background(diffColor(t.difficulty)).padding(2.dp),
    ) {
      Box(GlanceModifier.fillMaxSize().cornerRadius(5.dp).background(Bg)) {}
    }
    Spacer(GlanceModifier.width(8.dp))
    Text(t.title, maxLines = 1, style = TextStyle(color = ColorProvider(TextC), fontSize = 13.sp), modifier = GlanceModifier.defaultWeight())
    Text("+${t.xp}", style = TextStyle(color = ColorProvider(diffColor(t.difficulty)), fontSize = 12.sp, fontWeight = FontWeight.Bold))
  }
}

val TaskIdKey = ActionParameters.Key<String>("taskId")

class CompleteTaskAction : ActionCallback {
  override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
    val id = parameters[TaskIdKey] ?: return
    WidgetStore.markComplete(context, id)
    MediumWidget().updateAll(context)
    SmallWidget().updateAll(context)
  }
}

class SmallWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = SmallWidget()
}

class MediumWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = MediumWidget()
}
