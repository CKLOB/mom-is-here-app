import Foundation
import SwiftUI
#if canImport(AlarmKit)
import AlarmKit
import ActivityKit
import AppIntents
#endif

public enum AlarmIntents {
  nonisolated(unsafe) public static var snooze: ((String) -> Any)?

  public static func runSnooze(_ id: String) async throws {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      try await AlarmKitBridge.snooze(id)
    }
    #endif
  }
}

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

  static func schedule(_ options: ScheduleAlarmOptions) async throws {
    let manager = AlarmManager.shared
    var state = manager.authorizationState
    if state == .notDetermined {
      state = (try? await manager.requestAuthorization()) ?? manager.authorizationState
    }
    guard state == .authorized else { throw AlarmNoPermissionException() }

    let date = Date(timeIntervalSince1970: options.at / 1000)
    guard !options.id.isEmpty, date > Date() else { throw AlarmFailedException("invalid time") }

    let previous = AlarmStore.find(options.id)
    let sound = AlarmSounds.add(options.soundPath)
    let entry = StoredAlarm(
      id: options.id,
      uuid: UUID(),
      at: options.at,
      title: options.title.isEmpty ? "알람" : options.title,
      sound: sound,
      snoozeMinutes: max(1, options.snoozeMinutes),
      stopLabel: options.stopLabel,
      snoozeLabel: options.snoozeLabel
    )
    do {
      try await register(entry)
    } catch {
      AlarmSounds.remove(sound)
      if manager.authorizationState != .authorized { throw AlarmNoPermissionException() }
      throw AlarmFailedException(error.localizedDescription)
    }
    if let previous {
      try? manager.cancel(id: previous.uuid)
      AlarmSounds.remove(previous.sound)
    }
    AlarmStore.put(entry)
  }

  static func snooze(_ id: String) async throws {
    guard let ringing = AlarmStore.find(id) else { return }
    let minutes = ringing.snoozeMinutes ?? 5
    let next = StoredAlarm(
      id: ringing.id,
      uuid: UUID(),
      at: Date().addingTimeInterval(TimeInterval(minutes * 60)).timeIntervalSince1970 * 1000,
      title: ringing.title,
      sound: ringing.sound,
      snoozeMinutes: minutes,
      stopLabel: ringing.stopLabel,
      snoozeLabel: ringing.snoozeLabel
    )
    try await register(next)
    AlarmStore.put(next)
    try? AlarmManager.shared.stop(id: ringing.uuid)
  }

  private static func text(_ value: String) -> LocalizedStringResource {
    LocalizedStringResource(String.LocalizationValue(value))
  }

  private static func register(_ entry: StoredAlarm) async throws {
    let minutes = entry.snoozeMinutes ?? 5
    let intent = AlarmIntents.snooze?(entry.id) as? any LiveActivityIntent
    let snoozeButton = AlarmButton(
      text: text(entry.snoozeLabel ?? "\(minutes)분 뒤 다시"),
      textColor: .white,
      systemImageName: "repeat"
    )
    let alert = AlarmPresentation.Alert(
      title: text(entry.title),
      stopButton: AlarmButton(
        text: text(entry.stopLabel ?? "끄기"),
        textColor: .white,
        systemImageName: "stop.circle"
      ),
      secondaryButton: intent == nil ? nil : snoozeButton,
      secondaryButtonBehavior: intent == nil ? nil : .custom
    )
    let attributes = AlarmAttributes<MomAlarmMetadata>(
      presentation: AlarmPresentation(alert: alert),
      metadata: MomAlarmMetadata(),
      tintColor: .orange
    )
    let sound: AlertConfiguration.AlertSound
    if let name = entry.sound, AlarmSounds.exists(name) {
      sound = .named(name)
    } else {
      sound = .default
    }
    let configuration = AlarmManager.AlarmConfiguration<MomAlarmMetadata>(
      countdownDuration: nil,
      schedule: AlarmKit.Alarm.Schedule.fixed(Date(timeIntervalSince1970: entry.at / 1000)),
      attributes: attributes,
      stopIntent: nil,
      secondaryIntent: intent,
      sound: sound
    )
    _ = try await AlarmManager.shared.schedule(id: entry.uuid, configuration: configuration)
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
      let left = Set(kept.map(\.uuid))
      entries.filter { !left.contains($0.uuid) }.forEach { AlarmSounds.remove($0.sound) }
      AlarmStore.save(kept)
    }
    return kept
      .sorted { $0.at < $1.at }
      .map { ["id": $0.id, "at": $0.at, "title": $0.title, "voice": AlarmSounds.exists($0.sound)] }
  }
}
#endif
