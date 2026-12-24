import Foundation

struct StoredAlarm: Codable {
  let id: String
  let uuid: UUID
  let at: Double
  let title: String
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
    save(all().filter { $0.id != id })
  }
}
