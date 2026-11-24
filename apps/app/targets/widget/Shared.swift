import Foundation
import SwiftUI

let appGroup = "group.app.questlog"
let snapshotKey = "snapshot"
let queueKey = "completionQueue"

struct WidgetTask: Codable, Identifiable, Hashable {
  let id: String
  let title: String
  let difficulty: String
  let xp: Int
}

struct Snapshot: Codable {
  var level: Int
  var rank: String
  var color: String
  var xpInto: Int
  var xpNext: Int
  var streak: Int
  var tasks: [WidgetTask]

  var progress: Double { xpNext > 0 ? min(Double(xpInto) / Double(xpNext), 1) : 0 }

  static let placeholder = Snapshot(
    level: 7, rank: "Silver", color: "#C8D6E5", xpInto: 620, xpNext: 1852, streak: 5,
    tasks: [
      WidgetTask(id: "1", title: "Write report", difficulty: "hard", xp: 50),
      WidgetTask(id: "2", title: "Gym session", difficulty: "medium", xp: 25),
      WidgetTask(id: "3", title: "Reply to emails", difficulty: "easy", xp: 10),
    ])
}

enum Store {
  static var defaults: UserDefaults? { UserDefaults(suiteName: appGroup) }

  static func load() -> Snapshot? {
    guard let s = defaults?.string(forKey: snapshotKey), let data = s.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(Snapshot.self, from: data)
  }

  static func save(_ snap: Snapshot) {
    if let data = try? JSONEncoder().encode(snap), let s = String(data: data, encoding: .utf8) {
      defaults?.set(s, forKey: snapshotKey)
    }
  }

  /// Queue the id for the app (which awards real XP with streak/combo/crit)
  /// and update the snapshot optimistically so the widget reacts instantly.
  static func complete(taskId: String) {
    var queue: [String] = []
    if let s = defaults?.string(forKey: queueKey), let d = s.data(using: .utf8) {
      queue = (try? JSONDecoder().decode([String].self, from: d)) ?? []
    }
    queue.append(taskId)
    if let d = try? JSONEncoder().encode(queue) { defaults?.set(String(data: d, encoding: .utf8), forKey: queueKey) }

    guard var snap = load() else { return }
    if let t = snap.tasks.first(where: { $0.id == taskId }) {
      snap.xpInto = min(snap.xpInto + t.xp, snap.xpNext)
    }
    snap.tasks.removeAll { $0.id == taskId }
    save(snap)
  }
}

extension Color {
  init(hex: String) {
    let h = hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))
    var v: UInt64 = 0
    Scanner(string: h).scanHexInt64(&v)
    self.init(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
  }

  static func difficulty(_ d: String) -> Color {
    switch d {
    case "easy": return Color(hex: "#2EE59D")
    case "medium": return Color(hex: "#48DBFB")
    case "hard": return Color(hex: "#FF9F43")
    case "epic": return Color(hex: "#FF4DDB")
    default: return Color(hex: "#8A8AB0")
    }
  }
}
