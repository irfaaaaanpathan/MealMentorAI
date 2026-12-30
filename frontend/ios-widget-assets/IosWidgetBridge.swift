import Foundation
import WidgetKit

private func resolveMealMentorAppGroup() -> String {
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
  return "group.com.mealmentor.ai"
}

@objc(IosWidgetBridge)
class IosWidgetBridge: NSObject {

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc(updateWidgetJson:)
  func updateWidgetJson(_ jsonStr: String) {
    DispatchQueue.global(qos: .utility).async {
      let groupId = resolveMealMentorAppGroup()
      if let defaults = UserDefaults(suiteName: groupId) {
        defaults.set(jsonStr, forKey: "mealmentor_widget_payload_json")
        defaults.synchronize()
      }
      if #available(iOS 14.0, *) {
        DispatchQueue.main.async {
          WidgetCenter.shared.reloadAllTimelines()
        }
      }
    }
  }
}
