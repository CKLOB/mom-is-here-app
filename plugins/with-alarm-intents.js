const { withAppDelegate, IOSConfig } = require('@expo/config-plugins');

const INSTALL = 'MomAlarmIntents.install()';
const LAUNCH = /(didFinishLaunchingWithOptions[^{]*->\s*Bool\s*\{\n)/;

const SOURCE = `internal import Alarm
import AppIntents
import Foundation

@available(iOS 26.0, *)
struct MomAlarmSnoozeIntent: LiveActivityIntent {
  static var title: LocalizedStringResource = "Snooze"
  static var isDiscoverable: Bool = false
  static var openAppWhenRun: Bool = false

  @Parameter(title: "Alarm ID") var alarmId: String

  init() {}

  init(alarmId: String) {
    self.alarmId = alarmId
  }

  func perform() async throws -> some IntentResult {
    try await AlarmIntents.runSnooze(alarmId)
    return .result()
  }
}

enum MomAlarmIntents {
  static func install() {
    if #available(iOS 26.0, *) {
      AlarmIntents.snooze = { MomAlarmSnoozeIntent(alarmId: $0) }
    }
  }
}
`;

const withInstall = (config) =>
  withAppDelegate(config, (c) => {
    const src = c.modResults.contents;
    if (src.includes(INSTALL)) return c;
    if (!LAUNCH.test(src))
      throw new Error('[with-alarm-intents] AppDelegate에서 삽입 위치를 찾지 못했어요');
    c.modResults.contents = src.replace(LAUNCH, `$1    ${INSTALL}\n`);
    return c;
  });

module.exports = (config) =>
  withInstall(
    IOSConfig.XcodeProjectFile.withBuildSourceFile(config, {
      filePath: 'MomAlarmIntents.swift',
      contents: SOURCE,
      overwrite: true,
    }),
  );
