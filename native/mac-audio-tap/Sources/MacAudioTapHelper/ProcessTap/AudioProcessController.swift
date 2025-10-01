import Foundation
import AudioToolbox
import OSLog
import AppKit

@available(macOS 14.2, *)
struct AudioProcess: Identifiable, Hashable, Sendable, Codable {
    enum Kind: String, Sendable, Codable {
        case process
        case app
    }
    var id: pid_t
    var kind: Kind
    var name: String
    var audioActive: Bool
    var bundleID: String?
    var bundleURL: URL?
    var objectID: AudioObjectID
}

@available(macOS 14.2, *)
struct AudioProcessGroup: Identifiable, Hashable, Sendable {
    var id: String
    var title: String
    var processes: [AudioProcess]
}

extension String: @retroactive LocalizedError {
    public var errorDescription: String? { self }
}

@available(macOS 14.2, *)
final class AudioProcessController {
    
    private let logger = Logger(subsystem: kAppSubsystem, category: String(describing: AudioProcessController.self))
    
    private(set) var processes = [AudioProcess]()
    private(set) var processGroups = [AudioProcessGroup]()
    
    init() {}
    
    func activate() {
        logger.debug(#function)
        reload()
    }
    
    private func reload() {
        logger.debug(#function)
        
        let apps = NSWorkspace.shared.runningApplications
            .filter { $0.processIdentifier != ProcessInfo.processInfo.processIdentifier }
        
        do {
            let objectIdentifiers = try AudioObjectID.readProcessList()
            
            let updatedProcesses: [AudioProcess] = objectIdentifiers.compactMap { objectID in
                do {
                    let proc = try AudioProcess(objectID: objectID, runningApplications: apps)
                    return proc
                } catch {
                    logger.warning("Failed to initialize process with object ID #\(objectID): \(error)")
                    return nil
                }
            }
            
            self.processes = updatedProcesses
                .sorted {
                    if $0.name.localizedStandardCompare($1.name) == .orderedAscending {
                        $1.audioActive && !$0.audioActive ? false : true
                    } else {
                        $0.audioActive && !$1.audioActive ? true : false
                    }
                }
                
            self.processGroups = AudioProcessGroup.groups(with: processes)
        } catch {
            logger.error("Error reading process list: \(error)")
        }
    }
}

// MARK: - Process Initialization

@available(macOS 14.2, *)
private extension AudioProcess {
    init(app: NSRunningApplication, objectID: AudioObjectID) {
        let name = app.localizedName ?? app.bundleURL?.deletingPathExtension().lastPathComponent ?? app.bundleIdentifier?.components(separatedBy: ".").last ?? "Unknown \(app.processIdentifier)"
        
        self.init(
            id: app.processIdentifier,
            kind: .app,
            name: name,
            audioActive: objectID.readProcessIsRunning(),
            bundleID: app.bundleIdentifier,
            bundleURL: app.bundleURL,
            objectID: objectID
        )
    }
    
    init(objectID: AudioObjectID, runningApplications apps: [NSRunningApplication]) throws {
        let pid: pid_t = try objectID.read(kAudioProcessPropertyPID, defaultValue: -1)
        
        if let app = apps.first(where: { $0.processIdentifier == pid }) {
            self.init(app: app, objectID: objectID)
        } else {
            try self.init(objectID: objectID, pid: pid)
        }
    }
    
    init(objectID: AudioObjectID, pid: pid_t) throws {
        let bundleID = objectID.readProcessBundleID()
        let bundleURL: URL?
        let name: String
        
        (name, bundleURL) = if let info = processInfo(for: pid) {
            (info.name, URL(fileURLWithPath: info.path).parentBundleURL())
        } else if let id = bundleID?.lastReverseDNSComponent {
            (id, nil)
        } else {
            ("Unknown (\(pid))", nil)
        }
        
        self.init(
            id: pid,
            kind: bundleURL?.isApp == true ? .app : .process,
            name: name,
            audioActive: objectID.readProcessIsRunning(),
            bundleID: bundleID.flatMap { $0.isEmpty ? nil : $0 },
            bundleURL: bundleURL,
            objectID: objectID
        )
    }
}

// MARK: - Grouping

@available(macOS 14.2, *)
extension AudioProcessGroup {
    static func groups(with processes: [AudioProcess]) -> [AudioProcessGroup] {
        var byKind = [AudioProcess.Kind: AudioProcessGroup]()
        
        for process in processes {
            byKind[process.kind, default: .init(for: process.kind)].processes.append(process)
        }
        
        return byKind.values.sorted(by: { $0.title.localizedStandardCompare($1.title) == .orderedAscending })
    }
}

@available(macOS 14.2, *)
extension AudioProcessGroup {
    init(for kind: AudioProcess.Kind) {
        self.init(id: kind.rawValue, title: kind.groupTitle, processes: [])
    }
}

@available(macOS 14.2, *)
extension AudioProcess.Kind {
    var groupTitle: String {
        switch self {
        case .process: "Processes"
        case .app: "Apps"
        }
    }
}

// MARK: - Helpers

private func processInfo(for pid: pid_t) -> (name: String, path: String)? {
    let nameBuffer = UnsafeMutablePointer<UInt8>.allocate(capacity: Int(MAXPATHLEN))
    let pathBuffer = UnsafeMutablePointer<UInt8>.allocate(capacity: Int(MAXPATHLEN))
    
    defer {
        nameBuffer.deallocate()
        pathBuffer.deallocate()
    }
    
    var result: (String, String)?
    
    let status = proc_name(pid, nameBuffer, UInt32(MAXPATHLEN))
    
    guard status > 0 else { return nil }
    
    let pathStatus = proc_pidpath(pid, pathBuffer, UInt32(MAXPATHLEN))
    
    guard pathStatus > 0 else { return nil }
    
    let name = String(cString: nameBuffer)
    let path = String(cString: pathBuffer)
    
    result = (name, path)
    
    return result
}

private extension URL {
    func parentBundleURL() -> URL? {
        var current = self
        
        while current.path != "/" {
            if current.pathExtension == "app" {
                return current
            }
            current = current.deletingLastPathComponent()
        }
        
        return nil
    }
    
    var isApp: Bool {
        pathExtension == "app"
    }
}

private extension String {
    var lastReverseDNSComponent: String? {
        components(separatedBy: ".").last
    }
}
