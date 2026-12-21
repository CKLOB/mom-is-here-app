import ExpoModulesCore
import PushKit

/// 앱이 켜질 때 VoIP 푸시(PushKit) 수신을 등록하고, 푸시가 오면 수신 화면을 띄운다
public class CheckInCallSubscriber: ExpoAppDelegateSubscriber, PKPushRegistryDelegate {
  private var registry: PKPushRegistry?

  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let registry = PKPushRegistry(queue: .main)
    registry.delegate = self
    registry.desiredPushTypes = [.voIP]
    self.registry = registry
    return true
  }

  public func pushRegistry(
    _ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials,
    for type: PKPushType
  ) {
    guard type == .voIP else { return }
    let token = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    CheckInCallManager.shared.updateToken(token)
  }

  public func pushRegistry(
    _ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload,
    for type: PKPushType, completion: @escaping () -> Void
  ) {
    guard type == .voIP else { return completion() }
    let data = payload.dictionaryPayload
    // 서버는 값을 모두 문자열로 보낸다
    let id = (data["checkInCallId"] as? String).flatMap { Int($0) }
      ?? (data["checkInCallId"] as? Int)
    let name = (data["callerName"] as? String) ?? "엄마"
    CheckInCallManager.shared.reportIncoming(
      checkInCallId: data["type"] as? String == "CHECK_IN_CALL" ? id : nil,
      callerName: name,
      completion: completion)
  }
}
