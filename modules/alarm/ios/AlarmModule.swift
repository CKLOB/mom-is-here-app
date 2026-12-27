import ExpoModulesCore

struct ScheduleAlarmOptions: Record {
  @Field var id: String = ""
  @Field var at: Double = 0
  @Field var title: String = ""
  @Field var snoozeMinutes: Int = 5
  @Field var soundPath: String? = nil
  @Field var stopLabel: String? = nil
  @Field var snoozeLabel: String? = nil
}

final class AlarmNoPermissionException: Exception {
  override var code: String { "NO_PERMISSION" }
  override var reason: String { "Alarm permission is not granted" }
}

final class AlarmFailedException: GenericException<String> {
  override var code: String { "FAILED" }
  override var reason: String { "Could not schedule the alarm: \(param)" }
}

public class AlarmModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Alarm")

    Function("isSupported") { () -> Bool in
      AlarmBridge.isSupported
    }

    AsyncFunction("getPermission") { () async -> String in
      AlarmBridge.permission()
    }

    AsyncFunction("requestPermission") { () async -> String in
      await AlarmBridge.requestPermission()
    }

    AsyncFunction("schedule") { (options: ScheduleAlarmOptions) async throws in
      try await AlarmBridge.schedule(options)
    }

    AsyncFunction("cancel") { (id: String) async throws in
      try AlarmBridge.cancel(id)
    }

    AsyncFunction("clearSound") { (id: String) -> Void in
      AlarmStore.clearSound(id)
    }

    AsyncFunction("clearSounds") { () -> Void in
      AlarmStore.clearSounds()
    }

    AsyncFunction("list") { () async -> [[String: Any]] in
      AlarmBridge.list()
    }
  }
}
