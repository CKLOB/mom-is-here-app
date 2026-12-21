import CallKit
import Foundation

/// CallKit 수신 화면을 띄우고, 받기·거절을 JS로 넘긴다.
/// 통화 자체(AI 음성)는 앱이 WebSocket으로 하므로 CallKit은 "전화가 왔다"는 화면과 받기·거절 용도다.
public final class CheckInCallManager: NSObject, CXProviderDelegate {
  public static let shared = CheckInCallManager()

  /// 서버 ringTimeoutSeconds 기본값. 이 시간이 지나면 서버가 부재중으로 바꾼다
  private static let ringSeconds: TimeInterval = 60

  private let provider: CXProvider
  /// CallKit 통화 UUID → 서버 안부 전화 ID
  private var calls: [UUID: Int] = [:]
  private var answered = Set<UUID>()
  private var timers: [UUID: Timer] = [:]
  private var pending: [[String: Any]] = []

  public private(set) var voipToken: String?

  // JS 모듈이 살아 있는 동안만 연결된다. 없을 때 온 받기·거절은 pending에 쌓아 둔다
  public var onToken: ((String) -> Void)?
  public var onAnswer: ((Int) -> Void)?
  public var onDecline: ((Int) -> Void)?
  public var onEnd: ((Int) -> Void)?

  private override init() {
    let config = CXProviderConfiguration()
    config.supportsVideo = false
    config.maximumCallsPerCallGroup = 1
    config.supportedHandleTypes = [.generic]
    provider = CXProvider(configuration: config)
    super.init()
    provider.setDelegate(self, queue: .main)
  }

  // MARK: 토큰

  public func updateToken(_ token: String) {
    voipToken = token
    onToken?(token)
  }

  // MARK: 수신

  /// VoIP 푸시를 받으면 반드시 이 안에서 수신 화면을 띄워야 한다 (아니면 iOS가 앱을 종료한다)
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
        // 잘못된 푸시나 방해 금지 등으로 표시하지 못했다. 바로 끝낸다
        self.provider.reportCall(with: uuid, endedAt: Date(), reason: .failed)
        return completion()
      }
      DispatchQueue.main.async {
        self.calls[uuid] = checkInCallId
        // 아무도 받지 않으면 수신 화면을 닫는다 (서버도 같은 시간에 부재중 처리)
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

  /// 앱이 통화를 마쳤을 때 CallKit 통화도 끝낸다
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

  // MARK: CXProviderDelegate

  public func providerDidReset(_ provider: CXProvider) {
    for timer in timers.values { timer.invalidate() }
    timers = [:]
    calls = [:]
    answered = []
  }

  public func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    if let id = calls[action.callUUID] {
      answered.insert(action.callUUID)
      timers[action.callUUID]?.invalidate()
      timers[action.callUUID] = nil
      deliver(action: "answer", id: id)
    }
    action.fulfill()
  }

  public func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    if let id = calls[action.callUUID] {
      // 받기 전에 끊으면 거절. 통화 중에 끊는 것은 앱의 통화 종료가 처리한다
      if answered.contains(action.callUUID) {
        onEnd?(id)
      } else {
        deliver(action: "decline", id: id)
      }
      forget(action.callUUID)
    }
    action.fulfill()
  }
}
