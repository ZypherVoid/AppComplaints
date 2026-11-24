import AppIntents
import WidgetKit

struct CompleteTaskIntent: AppIntent {
  static var title: LocalizedStringResource = "Complete Task"
  static var openAppWhenRun: Bool = false

  @Parameter(title: "Task ID") var taskId: String

  init() {}
  init(taskId: String) { self.taskId = taskId }

  func perform() async throws -> some IntentResult {
    Store.complete(taskId: taskId)
    // WidgetKit reloads the widget's timeline automatically after an intent runs.
    return .result()
  }
}
