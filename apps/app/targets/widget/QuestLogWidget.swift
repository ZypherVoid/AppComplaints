import SwiftUI
import WidgetKit

struct Entry: TimelineEntry {
  let date: Date
  let snap: Snapshot?
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> Entry { Entry(date: .now, snap: .placeholder) }
  func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
    completion(Entry(date: .now, snap: Store.load() ?? .placeholder))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    // The app reloads us on every change; this is just a fallback refresh.
    completion(Timeline(entries: [Entry(date: .now, snap: Store.load())], policy: .after(.now.addingTimeInterval(1800))))
  }
}

struct LevelHeader: View {
  let s: Snapshot
  var body: some View {
    let accent = Color(hex: s.color)
    VStack(alignment: .leading, spacing: 4) {
      HStack {
        Text("LV \(s.level)").font(.system(size: 22, weight: .black, design: .rounded)).foregroundStyle(accent)
        Spacer()
        Text("🔥 \(s.streak)").font(.system(size: 14, weight: .heavy, design: .rounded)).foregroundStyle(.white)
      }
      Text(s.rank.uppercased()).font(.system(size: 10, weight: .bold)).foregroundStyle(Color(hex: "#8A8AB0"))
      GeometryReader { g in
        ZStack(alignment: .leading) {
          Capsule().fill(Color(hex: "#1F1F38"))
          Capsule().fill(accent).frame(width: max(6, g.size.width * s.progress))
            .shadow(color: accent.opacity(0.8), radius: 4)
        }
      }.frame(height: 8)
      Text("\(s.xpInto) / \(s.xpNext) XP").font(.system(size: 10, weight: .semibold)).foregroundStyle(Color(hex: "#8A8AB0"))
    }
  }
}

struct TaskButton: View {
  let t: WidgetTask
  var body: some View {
    Button(intent: CompleteTaskIntent(taskId: t.id)) {
      HStack(spacing: 8) {
        RoundedRectangle(cornerRadius: 6).strokeBorder(Color.difficulty(t.difficulty), lineWidth: 2.5)
          .frame(width: 22, height: 22)
        Text(t.title).font(.system(size: 13, weight: .semibold)).foregroundStyle(.white).lineLimit(1)
        Spacer()
        Text("+\(t.xp)").font(.system(size: 12, weight: .heavy, design: .rounded)).foregroundStyle(Color.difficulty(t.difficulty))
      }
    }.buttonStyle(.plain)
  }
}

struct QuestLogWidgetView: View {
  @Environment(\.widgetFamily) var family
  let entry: Entry

  var body: some View {
    Group {
      if let s = entry.snap {
        if family == .systemSmall {
          VStack(alignment: .leading) { LevelHeader(s: s); Spacer() }
        } else {
          VStack(alignment: .leading, spacing: 6) {
            LevelHeader(s: s)
            if s.tasks.isEmpty {
              Text("All quests cleared! ✨").font(.system(size: 13, weight: .bold)).foregroundStyle(.white)
            }
            ForEach(s.tasks.prefix(3)) { TaskButton(t: $0) }
            Spacer(minLength: 0)
          }
        }
      } else {
        Text("Open QuestLog to begin your quest").font(.system(size: 13, weight: .bold)).foregroundStyle(.white)
      }
    }
    .containerBackground(Color(hex: "#0B0B14"), for: .widget)
  }
}

@main
struct QuestLogWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "QuestLogWidget", provider: Provider()) { entry in
      QuestLogWidgetView(entry: entry)
    }
    .configurationDisplayName("QuestLog")
    .description("Your level, streak and today's top quests.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}
