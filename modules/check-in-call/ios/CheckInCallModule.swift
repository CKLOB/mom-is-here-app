import ExpoModulesCore

public class CheckInCallModule: Module {
  public func definition() -> ModuleDefinition {
    Name("CheckInCall")

    Events("onVoipToken", "onAnswer", "onDecline", "onEnd")

    OnCreate {
      let manager = CheckInCallManager.shared
      manager.onToken = { [weak self] token in self?.sendEvent("onVoipToken", ["token": token]) }
      manager.onAnswer = { [weak self] id in self?.sendEvent("onAnswer", ["checkInCallId": id]) }
      manager.onDecline = { [weak self] id in self?.sendEvent("onDecline", ["checkInCallId": id]) }
      manager.onEnd = { [weak self] id in self?.sendEvent("onEnd", ["checkInCallId": id]) }
    }

    OnDestroy {
      let manager = CheckInCallManager.shared
      manager.onToken = nil
      manager.onAnswer = nil
      manager.onDecline = nil
      manager.onEnd = nil
    }

    Function("getVoipToken") { () -> String? in
      CheckInCallManager.shared.voipToken
    }

    Function("takePending") { () -> [[String: Any]] in
      CheckInCallManager.shared.takePending()
    }

    Function("endCall") { (checkInCallId: Int) in
      CheckInCallManager.shared.end(checkInCallId: checkInCallId)
    }
  }
}
