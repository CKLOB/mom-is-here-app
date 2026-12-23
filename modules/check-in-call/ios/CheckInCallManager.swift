import AVFAudio
import CallKit
import Foundation

public final class CheckInCallManager: NSObject, CXProviderDelegate {
  public static let shared = CheckInCallManager()

  private static let ringSeconds: TimeInterval = 60

  private let provider: CXProvider
  private var calls: [UUID: Int] = [:]
  private var answered = Set<UUID>()
  private var timers: [UUID: Timer] = [:]
  private var pending: [[String: Any]] = []
  private var audioActive = false

  public private(set) var voipToken: String?

  public var onToken: ((String) -> Void)?
  public var onAnswer: ((Int) -> Void)?
  public var onDecline: ((Int) -> Void)?
  public var onEnd: ((Int) -> Void)?
  public var onAudioActivated: (() -> Void)?

  private override init() {
    let config = CXProviderConfiguration()
    config.supportsVideo = false
    config.maximumCallsPerCallGroup = 1
    config.supportedHandleTypes = [.generic]
    provider = CXProvider(configuration: config)
    super.init()
    provider.setDelegate(self, queue: .main)
  }

  public func updateToken(_ token: String) {
    voipToken = token
    onToken?(token)
  }

  public func reportIncoming(
    checkInCallId: Int?, callerName: String, completion: @escaping () -> Void
  ) {
    let uuid = UUID()
    let update = CXCallUpdate()
    update.remoteHandle = CXHandle(type: .generic, value: callerName)
    update.localizedCallerName = callerName
    update.hasVideo = false
    update.supportsHolding = false
    update.supportsGrouping = false
    update.supportsUngrouping = false
    update.supportsDTMF = false

    provider.reportNewIncomingCall(with: uuid, update: update) { [weak self] error in
      guard let self = self else { return completion() }
      if error != nil || checkInCallId == nil {
        self.provider.reportCall(with: uuid, endedAt: Date(), reason: .failed)
        return completion()
      }
      DispatchQueue.main.async {
        self.calls[uuid] = checkInCallId
        self.timers[uuid] = Timer.scheduledTimer(
          withTimeInterval: CheckInCallManager.ringSeconds, repeats: false
        ) { [weak self] _ in
          guard let self = self, !self.answered.contains(uuid) else { return }
          self.provider.reportCall(with: uuid, endedAt: Date(), reason: .unanswered)
          self.forget(uuid)
        }
      }
      completion()
    }
  }

  public func end(checkInCallId: Int) {
    onMain {
      for (uuid, id) in self.calls where id == checkInCallId {
        self.provider.reportCall(with: uuid, endedAt: Date(), reason: .remoteEnded)
        self.forget(uuid)
      }
    }
  }

  public func takePending() -> [[String: Any]] {
    onMain { () -> [[String: Any]] in
      let out = self.pending
      self.pending = []
      return out
    }
  }

  public func isWaitingForAudio(checkInCallId: Int) -> Bool {
    onMain {
      !self.audioActive
        && self.calls.contains { $0.value == checkInCallId && self.answered.contains($0.key) }
    }
  }

  private func configureAudioSession() {
    do {
      try AVAudioSession.sharedInstance().setCategory(
        .playAndRecord, mode: .voiceChat, options: [.defaultToSpeaker, .allowBluetoothHFP])
    } catch {
      NSLog("[CheckInCall] audio session category failed: %@", error.localizedDescription)
    }
  }

  private func onMain<T>(_ work: () -> T) -> T {
    Thread.isMainThread ? work() : DispatchQueue.main.sync(execute: work)
  }

  private func forget(_ uuid: UUID) {
    timers[uuid]?.invalidate()
    timers[uuid] = nil
    calls[uuid] = nil
    answered.remove(uuid)
  }

  private func deliver(action: String, id: Int) {
    let handler = action == "answer" ? onAnswer : onDecline
    if let handler = handler {
      handler(id)
    } else {
      pending.append(["action": action, "checkInCallId": id])
    }
  }

  public func providerDidReset(_ provider: CXProvider) {
    for timer in timers.values { timer.invalidate() }
    timers = [:]
    calls = [:]
    answered = []
    audioActive = false
  }

  public func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    if let id = calls[action.callUUID] {
      answered.insert(action.callUUID)
      timers[action.callUUID]?.invalidate()
      timers[action.callUUID] = nil
      configureAudioSession()
      deliver(action: "answer", id: id)
    }
    action.fulfill()
  }

  public func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    if let id = calls[action.callUUID] {
      if answered.contains(action.callUUID) {
        onEnd?(id)
      } else {
        deliver(action: "decline", id: id)
      }
      forget(action.callUUID)
    }
    action.fulfill()
  }

  public func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
    audioActive = true
    onAudioActivated?()
  }

  public func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
    audioActive = false
  }
}
