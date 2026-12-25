internal import Expo
internal import React
import UIKit

enum ReactHostStarter {
  @MainActor
  static func startIfNeeded() {
    guard NSClassFromString("EXDevLauncherController") == nil,
      let provider = UIApplication.shared.delegate as? ExpoReactNativeFactoryProvider,
      let factory = provider.reactNativeFactory
    else { return }
    factory.rootViewFactory.initializeReactHost(
      launchOptions: nil,
      bundleConfiguration: factory.bundleConfiguration,
      devMenuConfiguration: factory.devMenuConfiguration ?? RCTDevMenuConfiguration.default())
  }
}
