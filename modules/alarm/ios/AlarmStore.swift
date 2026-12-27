import AVFoundation
import Foundation

struct StoredAlarm: Codable {
  let id: String
  let uuid: UUID
  let at: Double
  let title: String
  var sound: String?
  var snoozeMinutes: Int?
  var stopLabel: String?
  var snoozeLabel: String?
}

enum AlarmSounds {
  private static let prefix = "momishere-alarm-"
  private static let maxSeconds = 29.0

  private static var folder: URL? {
    FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask).first?
      .appendingPathComponent("Sounds", isDirectory: true)
  }

  static func add(_ path: String?) -> String? {
    guard let path, !path.isEmpty, let folder else { return nil }
    let source = URL(string: path).flatMap { $0.isFileURL ? $0 : nil } ?? URL(fileURLWithPath: path)
    let name = "\(prefix)\(UUID().uuidString).caf"
    var target = folder.appendingPathComponent(name)
    do {
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      try convert(source, to: target)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try target.setResourceValues(values)
      return name
    } catch {
      remove(name)
      return nil
    }
  }

  static func exists(_ name: String?) -> Bool {
    guard let name, let folder else { return false }
    return FileManager.default.fileExists(atPath: folder.appendingPathComponent(name).path)
  }

  static func remove(_ name: String?) {
    guard let name, let folder else { return }
    try? FileManager.default.removeItem(at: folder.appendingPathComponent(name))
  }

  static func removeAll() {
    guard let folder, let names = try? FileManager.default.contentsOfDirectory(atPath: folder.path) else { return }
    names.filter { $0.hasPrefix(prefix) }.forEach { remove($0) }
  }

  private static func convert(_ source: URL, to target: URL) throws {
    let input = try AVAudioFile(forReading: source)
    let format = input.processingFormat
    let output = try AVAudioFile(
      forWriting: target,
      settings: [
        AVFormatIDKey: kAudioFormatLinearPCM,
        AVSampleRateKey: format.sampleRate,
        AVNumberOfChannelsKey: format.channelCount,
        AVLinearPCMBitDepthKey: 16,
        AVLinearPCMIsFloatKey: false,
        AVLinearPCMIsBigEndianKey: false
      ],
      commonFormat: format.commonFormat,
      interleaved: format.isInterleaved
    )
    guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 16_384) else {
      throw CocoaError(.fileWriteUnknown)
    }
    let limit = min(input.length, AVAudioFramePosition(format.sampleRate * maxSeconds))
    while input.framePosition < limit {
      let left = AVAudioFrameCount(limit - input.framePosition)
      guard (try? input.read(into: buffer, frameCount: min(left, buffer.frameCapacity))) != nil,
            buffer.frameLength > 0 else { break }
      try output.write(from: buffer)
    }
    guard output.length > 0 else { throw CocoaError(.fileReadCorruptFile) }
  }
}

enum AlarmStore {
  private static let key = "momishere.alarm.entries"

  static func all() -> [StoredAlarm] {
    guard let data = UserDefaults.standard.data(forKey: key),
          let entries = try? JSONDecoder().decode([StoredAlarm].self, from: data) else {
      return []
    }
    return entries
  }

  static func save(_ entries: [StoredAlarm]) {
    guard let data = try? JSONEncoder().encode(entries) else { return }
    UserDefaults.standard.set(data, forKey: key)
  }

  static func find(_ id: String) -> StoredAlarm? {
    all().first { $0.id == id }
  }

  static func put(_ entry: StoredAlarm) {
    save(all().filter { $0.id != entry.id } + [entry])
  }

  static func remove(_ id: String) {
    AlarmSounds.remove(find(id)?.sound)
    save(all().filter { $0.id != id })
  }

  static func clearSound(_ id: String) {
    guard var entry = find(id) else { return }
    AlarmSounds.remove(entry.sound)
    entry.sound = nil
    put(entry)
  }

  static func clearSounds() {
    AlarmSounds.removeAll()
    save(all().map {
      var entry = $0
      entry.sound = nil
      return entry
    })
  }
}
