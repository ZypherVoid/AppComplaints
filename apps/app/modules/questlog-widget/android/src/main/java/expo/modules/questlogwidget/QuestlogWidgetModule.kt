package expo.modules.questlogwidget

import androidx.glance.appwidget.updateAll
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class QuestlogWidgetModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("QuestlogWidget")

    AsyncFunction("setSnapshot") Coroutine { json: String ->
      WidgetStore.writeSnapshot(context, json)
      SmallWidget().updateAll(context)
      MediumWidget().updateAll(context)
    }

    Function("takeCompletionQueue") {
      WidgetStore.takeQueue(context)
    }
  }
}
