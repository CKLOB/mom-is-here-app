import Foundation
import SwiftUI
#if canImport(AlarmKit)
import AlarmKit
import ActivityKit
#endif

enum AlarmBridge {
  static var isSupported: Bool {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      return true
    }
    #endif
    return false
  }

  static func permission() -> String {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      return AlarmKitBridge.permission()
    }
    #endif
    return "denied"
  }

  static func requestPermission() async -> String {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      return await AlarmKitBridge.requestPermission()
    }
    #endif
    return "denied"
  }

  static func schedule(_ options: ScheduleAlarmOptions) async throws {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      try await AlarmKitBridge.schedule(options)
      return
    }
    #endif
    throw AlarmFailedException("unsupported")
  }

  static func cancel(_ id: String) throws {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      try AlarmKitBridge.cancel(id)
      return
    }
    #endif
    AlarmStore.remove(id)
  }

  static func list() -> [[String: Any]] {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      return AlarmKitBridge.list()
    }
    #endif
    return []
  }
}

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct MomAlarmMetadata: AlarmMetadata {}

@available(iOS 26.0, *)
enum AlarmKitBridge {
  static func label(_ state: AlarmManager.AuthorizationState) -> String {
    switch state {
    case .authorized: return "granted"
    case .denied: return "denied"
    case .notDetermined: return "undetermined"
    @unknown default: return "undetermined"
    }
  }

  static func permission() -> String {
    label(AlarmManager.shared.authorizationState)
  }

  static func requestPermission() async -> String {
    do {
      return label(try await AlarmManager.shared.requestAuthorization())
    } catch {
      return permission()
    }
  }

  static func sound(_ path: String?) -> AlertConfiguration.AlertSound {
    guard let path, !path.isEmpty else { return .default }
    let source = URL(string: path).flatMap { $0.isFileURL ? $0 : nil } ?? URL(fileURLWithPath: path)
    guard FileManager.default.fileExists(atPath: source.path),
          let library = FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask).first else {
      return .default
    }
    let folder = library.appendingPathComponent("Sounds", isDirectory: true)
    let target = folder.appendingPathComponent(source.lastPathComponent)
    do {
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      if source.standardizedFileURL != target.standardizedFileURL {
        if FileManager.default.fileExists(atPath: target.path) {
          try FileManager.default.removeItem(at: target)
        }
        try FileManager.default.copyItem(at: source, to: target)
      }
      return .named(target.lastPathComponent)
    } catch {
      return .default
    }
  }

  static func schedule(_ options: ScheduleAlarmOptions) async throws {
    let manager = AlarmManager.shared
    var state = manager.authorizationState
    if state == .notDetermined {
      state = (try? await manager.requestAuthorization()) ?? manager.authorizationState
    }
    guard state == .authorized else { throw AlarmNoPermissionException() }

    let date = Date(timeIntervalSince1970: options.at / 1000)
    guard !options.id.isEmpty, date > Date() else { throw AlarmFailedException("invalid time") }

    if let previous = AlarmStore.find(options.id) {
      try? manager.cancel(id: previous.uuid)
      AlarmStore.remove(options.id)
    }

    let snoozeMinutes = max(1, options.snoozeMinutes)
    let title = options.title.isEmpty ? "알람" : options.title
    let stopButton = AlarmButton(text: "끄기", textColor: .white, systemImageName: "stop.circle")
    let snoozeButton = AlarmButton(text: "\(snoozeMinutes)분 뒤 다시", textColor: .white, systemImageName: "repeat")
    let alert = AlarmPresentation.Alert(
      title: LocalizedStringResource(String.LocalizationValue(title)),
      stopButton: stopButton,
      secondaryButton: snoozeButton,
      secondaryButtonBehavior: .countdown
    )
    let attributes = AlarmAttributes<MomAlarmMetadata>(
      presentation: AlarmPresentation(alert: alert),
      metadata: MomAlarmMetadata(),
      tintColor: .orange
    )
    let configuration = AlarmManager.AlarmConfiguration<MomAlarmMetadata>(
      countdownDuration: AlarmKit.Alarm.CountdownDuration(preAlert: nil, postAlert: TimeInterval(snoozeMinutes * 60)),
      schedule: AlarmKit.Alarm.Schedule.fixed(date),
      attributes: attributes,
      stopIntent: nil,
      secondaryIntent: nil,
      sound: sound(options.soundPath)
    )

    let uuid = UUID()
    do {
      _ = try await manager.schedule(id: uuid, configuration: configuration)
    } catch {
      if manager.authorizationState != .authorized { throw AlarmNoPermissionException() }
      throw AlarmFailedException(error.localizedDescription)
    }
    AlarmStore.put(StoredAlarm(id: options.id, uuid: uuid, at: options.at, title: title))
  }

  static func cancel(_ id: String) throws {
    guard let entry = AlarmStore.find(id) else { return }
    do {
      let alarms = try AlarmManager.shared.alarms
      if alarms.contains(where: { $0.id == entry.uuid }) {
        try AlarmManager.shared.cancel(id: entry.uuid)
      }
    } catch {
      throw AlarmFailedException(error.localizedDescription)
    }
    AlarmStore.remove(id)
  }

  static func list() -> [[String: Any]] {
    let entries = AlarmStore.all()
    var kept = entries
    if let alarms = try? AlarmManager.shared.alarms {
      let live = Set(alarms.map(\.id))
      kept = entries.filter { live.contains($0.uuid) }
    }
    if kept.count != entries.count {
      AlarmStore.save(kept)
    }
    return kept
      .sorted { $0.at < $1.at }
      .map { ["id": $0.id, "at": $0.at, "title": $0.title] }
  }
}
#endif
