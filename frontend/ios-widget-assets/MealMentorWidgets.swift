import WidgetKit
import SwiftUI

struct MealMentorWidgetStats: Codable {
  var calories: Int = 0
  var targetCalories: Int = 2100
  var protein: Int = 0
  var targetProtein: Int = 125
  var carbs: Int = 0
  var targetCarbs: Int = 220
  var fat: Int = 0
  var targetFat: Int = 55
  var steps: Int = 0
  var targetSteps: Int = 8000
  var water: Int = 0
  var targetWater: Int = 8
  var sleep: Double = 0
  var targetSleep: Double = 8.0
  var workout: Int = 0
  var targetWorkout: Int = 45
  var medicineTaken: Int = 0
  var medicineTotal: Int = 0
  var weight: Double = 70.0
  var targetWeight: Double = 68.0
  var enabledTrackers: [String] = ["food", "hydration", "steps", "workout", "sleep", "medicine", "weight"]
  var themeMode: String = "light"
  var glassTransparency: Int = 55
}

private func resolvedWidgetGroupId() -> String? {
  if let altGroups = Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String],
     let firstAlt = altGroups.first, !firstAlt.isEmpty {
    return firstAlt
  }
  if let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
     let data = try? Data(contentsOf: url),
     let text = String(data: data, encoding: .isoLatin1),
     let startRange = text.range(of: "<?xml"),
     let endRange = text.range(of: "</plist>"),
     startRange.lowerBound < endRange.upperBound {
    let plistString = String(text[startRange.lowerBound..<endRange.upperBound])
    if let plistData = plistString.data(using: .utf8),
       let plist = try? PropertyListSerialization.propertyList(from: plistData, options: [], format: nil) as? [String: Any],
       let entitlements = plist["Entitlements"] as? [String: Any],
       let groups = entitlements["com.apple.security.application-groups"] as? [String],
       let firstGroup = groups.first, !firstGroup.isEmpty {
      return firstGroup
    }
  }
  return nil
}

private func loadMealMentorWidgetStats() -> MealMentorWidgetStats {
  if let groupId = resolvedWidgetGroupId(),
     let defaults = UserDefaults(suiteName: groupId),
     let jsonStr = defaults.string(forKey: "mealmentor_widget_payload_json"),
     let data = jsonStr.data(using: .utf8),
     let decoded = try? JSONDecoder().decode(MealMentorWidgetStats.self, from: data) {
    return decoded
  }
  return MealMentorWidgetStats()
}

struct MealMentorEntry: TimelineEntry {
  let date: Date
  let stats: MealMentorWidgetStats
}

struct MealMentorTimelineProvider: TimelineProvider {
  func placeholder(in context: Context) -> MealMentorEntry {
    MealMentorEntry(date: Date(), stats: MealMentorWidgetStats())
  }

  func getSnapshot(in context: Context, completion: @escaping (MealMentorEntry) -> Void) {
    completion(MealMentorEntry(date: Date(), stats: loadMealMentorWidgetStats()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<MealMentorEntry>) -> Void) {
    let entry = MealMentorEntry(date: Date(), stats: loadMealMentorWidgetStats())
    let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
    completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
  }
}

private extension Color {
  init(hex: String) {
    let clean = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
    var int: UInt64 = 0
    Scanner(string: clean).scanHexInt64(&int)
    let r = Double((int >> 16) & 0xFF) / 255.0
    let g = Double((int >> 8) & 0xFF) / 255.0
    let b = Double(int & 0xFF) / 255.0
    self.init(red: r, green: g, blue: b)
  }
}

private struct TrackerTileItem: Identifiable {
  let id: String
  let label: String
  let value: String
  let sub: String
  let accentHex: String
}

private func buildActiveTiles(from stats: MealMentorWidgetStats, limit: Int) -> [TrackerTileItem] {
  let enabled = Set(stats.enabledTrackers)
  let catalog: [TrackerTileItem] = [
    TrackerTileItem(
      id: "food",
      label: "CALORIES",
      value: "\(stats.calories) kcal",
      sub: "Goal \(stats.targetCalories) kcal",
      accentHex: "005C55"
    ),
    TrackerTileItem(
      id: "hydration",
      label: "HYDRATION",
      value: "\(stats.water) / \(stats.targetWater)",
      sub: String(format: "%.1f L water", Double(stats.water) * 0.25),
      accentHex: "0284C7"
    ),
    TrackerTileItem(
      id: "steps",
      label: "STEPS",
      value: "\(stats.steps)",
      sub: "Goal \(stats.targetSteps) steps",
      accentHex: "059669"
    ),
    TrackerTileItem(
      id: "workout",
      label: "WORKOUT",
      value: "\(stats.workout) min",
      sub: "Goal \(stats.targetWorkout) min",
      accentHex: "EA580C"
    ),
    TrackerTileItem(
      id: "sleep",
      label: "SLEEP",
      value: String(format: "%.1f hrs", stats.sleep),
      sub: String(format: "Goal %.1f hrs", stats.targetSleep),
      accentHex: "7C3AED"
    ),
    TrackerTileItem(
      id: "medicine",
      label: "MEDICINE",
      value: "\(stats.medicineTaken) / \(max(stats.medicineTotal, stats.medicineTaken))",
      sub: "Doses today",
      accentHex: "DB2777"
    ),
    TrackerTileItem(
      id: "weight",
      label: "WEIGHT",
      value: String(format: "%.1f kg", stats.weight),
      sub: String(format: "Goal %.1f kg", stats.targetWeight),
      accentHex: "D97706"
    )
  ]

  let filtered = catalog.filter { $0.id == "food" || enabled.contains($0.id) }
  return Array(filtered.prefix(limit))
}

struct MasterTrackersWidgetView: View {
  @Environment(\.widgetFamily) var family
  let entry: MealMentorEntry

  var body: some View {
    let isDark = entry.stats.themeMode == "dark"
    let isGlass = entry.stats.themeMode == "glass"
    let maxTiles = (family == .systemLarge) ? 6 : 4
    let tiles = buildActiveTiles(from: entry.stats, limit: maxTiles)
    let columns = [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)]

    VStack(alignment: .leading, spacing: 8) {
      HStack {
        Text("MealMentor AI • Daily Trackers")
          .font(.system(size: 12, weight: .bold))
          .foregroundColor(isDark ? Color(hex: "2DD4BF") : Color(hex: "005C55"))
        Spacer()
        Text("\(tiles.count) active")
          .font(.system(size: 10, weight: .semibold))
          .foregroundColor(isDark ? Color(hex: "94A3B8") : Color(hex: "64748B"))
      }

      LazyVGrid(columns: columns, spacing: 6) {
        ForEach(tiles) { tile in
          VStack(alignment: .leading, spacing: 2) {
            Text(tile.label)
              .font(.system(size: 9, weight: .bold))
              .foregroundColor(isDark ? Color(hex: "5EEAD4") : Color(hex: tile.accentHex))
            Text(tile.value)
              .font(.system(size: 14, weight: .bold))
              .foregroundColor(isDark ? Color(hex: "F1F5F9") : Color(hex: "0F172A"))
              .lineLimit(1)
            Text(tile.sub)
              .font(.system(size: 9, weight: .medium))
              .foregroundColor(isDark ? Color(hex: "94A3B8") : Color(hex: "64748B"))
              .lineLimit(1)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(8)
          .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
              .fill(
                isDark
                  ? Color(hex: "172A31")
                  : (isGlass ? Color.white.opacity(0.45) : Color(hex: "F8FAFC"))
              )
          )
          .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
              .stroke(
                isDark ? Color(hex: "233D47") : (isGlass ? Color.white.opacity(0.65) : Color(hex: "E2E8F0")),
                lineWidth: 1
              )
          )
        }
      }

      Spacer(minLength: 0)
    }
    .padding(12)
    .widgetURL(URL(string: "mealmentorai://dashboard"))
    .applyWidgetSurface(isDark: isDark, isGlass: isGlass)
  }
}

struct MacroRingColumnView: View {
  let label: String
  let current: Int
  let target: Int
  let unit: String
  let hexColor: String
  let ringSize: CGFloat
  let lineWidth: CGFloat
  let isDark: Bool

  var body: some View {
    let safeTarget = max(1, target)
    let ratio = min(1.0, max(0.0, Double(current) / Double(safeTarget)))
    let pct = Int(round((Double(current) / Double(safeTarget)) * 100.0))

    VStack(spacing: 4) {
      ZStack {
        Circle()
          .stroke(isDark ? Color(hex: "233D47") : Color(hex: "E2E8F0"), lineWidth: lineWidth)
        Circle()
          .trim(from: 0, to: ratio)
          .stroke(
            Color(hex: hexColor),
            style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
          )
          .rotationEffect(.degrees(-90))
        Text("\(pct)%")
          .font(.system(size: ringSize * 0.24, weight: .bold))
          .foregroundColor(isDark ? Color(hex: "F1F5F9") : Color(hex: "0F172A"))
      }
      .frame(width: ringSize, height: ringSize)

      Text(label)
        .font(.system(size: 9, weight: .bold))
        .foregroundColor(Color(hex: hexColor))

      Text("\(current)/\(target)\(unit)")
        .font(.system(size: 10, weight: .bold))
        .foregroundColor(isDark ? Color(hex: "F1F5F9") : Color(hex: "0F172A"))
        .lineLimit(1)
        .minimumScaleFactor(0.75)
    }
    .frame(maxWidth: .infinity)
  }
}

struct DailyMacroRingsWidgetView: View {
  let entry: MealMentorEntry

  var body: some View {
    let s = entry.stats
    let isDark = s.themeMode == "dark"
    let isGlass = s.themeMode == "glass"
    let remaining = max(0, s.targetCalories - s.calories)

    VStack(alignment: .leading, spacing: 10) {
      HStack {
        Text("Daily Overview • Macros")
          .font(.system(size: 13, weight: .bold))
          .foregroundColor(isDark ? Color(hex: "2DD4BF") : Color(hex: "005C55"))
        Spacer()
        Text("\(remaining) kcal left")
          .font(.system(size: 11, weight: .bold))
          .foregroundColor(isDark ? Color(hex: "94A3B8") : Color(hex: "64748B"))
      }

      Spacer(minLength: 0)

      HStack(spacing: 6) {
        MacroRingColumnView(
          label: "CALORIES",
          current: s.calories,
          target: s.targetCalories,
          unit: "",
          hexColor: "10B981",
          ringSize: 54,
          lineWidth: 6,
          isDark: isDark
        )
        MacroRingColumnView(
          label: "PROTEIN",
          current: s.protein,
          target: s.targetProtein,
          unit: "g",
          hexColor: "0EA5E9",
          ringSize: 48,
          lineWidth: 5,
          isDark: isDark
        )
        MacroRingColumnView(
          label: "CARBS",
          current: s.carbs,
          target: s.targetCarbs,
          unit: "g",
          hexColor: "F59E0B",
          ringSize: 48,
          lineWidth: 5,
          isDark: isDark
        )
        MacroRingColumnView(
          label: "FAT",
          current: s.fat,
          target: s.targetFat,
          unit: "g",
          hexColor: "F97316",
          ringSize: 48,
          lineWidth: 5,
          isDark: isDark
        )
      }

      Spacer(minLength: 0)
    }
    .padding(14)
    .widgetURL(URL(string: "mealmentorai://dashboard"))
    .applyWidgetSurface(isDark: isDark, isGlass: isGlass)
  }
}

private extension View {
  @ViewBuilder
  func applyWidgetSurface(isDark: Bool, isGlass: Bool) -> some View {
    if #available(iOS 17.0, *) {
      self.containerBackground(for: .widget) {
        if isDark {
          Color(hex: "0F1B20")
        } else if isGlass {
          Color.white.opacity(0.65)
        } else {
          Color.white
        }
      }
    } else {
      self.background(isDark ? Color(hex: "0F1B20") : Color.white)
    }
  }
}

struct MasterTrackersWidget: Widget {
  let kind: String = "MasterTrackersWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: MealMentorTimelineProvider()) { entry in
      MasterTrackersWidgetView(entry: entry)
    }
    .configurationDisplayName("MealMentor • Daily Trackers")
    .description("Master dashboard showing the daily health trackers you turned on.")
    .supportedFamilies([.systemMedium, .systemLarge])
  }
}

struct DailyMacroRingsWidget: Widget {
  let kind: String = "DailyMacroRingsWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: MealMentorTimelineProvider()) { entry in
      DailyMacroRingsWidgetView(entry: entry)
    }
    .configurationDisplayName("MealMentor • Daily Overview")
    .description("Circular progress rings for Calories, Protein, Carbs, and Fat.")
    .supportedFamilies([.systemMedium])
  }
}

@main
struct MealMentorWidgetsBundle: WidgetBundle {
  var body: some Widget {
    MasterTrackersWidget()
    DailyMacroRingsWidget()
  }
}
