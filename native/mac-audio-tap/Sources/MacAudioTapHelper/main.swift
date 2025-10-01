import Foundation
import AudioToolbox
import CoreAudio
import OSLog
import AppKit

@main
@available(macOS 14.2, *)
struct MacAudioTapMain {
    static func main() async {
        do {
            try await run()
        } catch {
            fputs("Error: \(error.localizedDescription)\n", stderr)
            exit(1)
        }
    }
    
    private static func run() async throws {
        let args = CommandLine.arguments.dropFirst()
        guard let command = args.first else {
            printUsage()
            exit(1)
        }
        
        switch command {
        case "--list":
            try await listProcesses()
        case "--tap":
            guard let modeArg = args.dropFirst().first else {
                printUsage(); exit(1)
            }
            
            if modeArg == "system" {
                let controller = AudioProcessController()
                controller.activate()
                
                // For system-wide capture, use first audio process
                guard let systemProcess = controller.processes.first else {
                    throw TapError.message("No audio processes found.")
                }
                try await runTap(process: systemProcess)
            } else if modeArg.hasPrefix("pid:") {
                let pidString = String(modeArg.dropFirst(4))
                guard let pid = pid_t(pidString) else {
                    throw TapError.message("Invalid PID: \(pidString)")
                }
                
                let controller = AudioProcessController()
                controller.activate()
                
                guard let process = controller.processes.first(where: { $0.id == pid }) else {
                    throw TapError.message("Process with PID \(pid) not found")
                }
                
                try await runTap(process: process)
            } else {
                printUsage(); exit(1)
            }
        default:
            printUsage(); exit(1)
        }
    }
    
    private static func listProcesses() async throws {
        let controller = AudioProcessController()
        controller.activate()
        
        // Give controller a moment to enumerate processes
        try await Task.sleep(for: .milliseconds(200))
        
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted]
        let data = try encoder.encode(controller.processes)
        FileHandle.standardOutput.write(data)
    }
    
    private static func runTap(process: AudioProcess) async throws {
        let tap = ProcessTap(process: process, muteWhenRunning: false)
        tap.activate()
        
        guard let description = tap.tapStreamDescription else {
            throw TapError.message("Tap stream description unavailable")
        }
        
        let stdout = FileHandle.standardOutput
        let queue = DispatchQueue(label: "com.lemonchat.capture-helper.audio")
        
        try tap.run(on: queue) { (nowPtr, inputData, inputTime, outputData, outputTime) in
            let audioBufferList = UnsafeMutableAudioBufferListPointer(outputData)
            guard let buffer = audioBufferList.first, let mData = buffer.mData else { return }
            
            let byteCount = Int(buffer.mDataByteSize)
            let rawPointer = UnsafeRawPointer(mData)
            let data = Data(bytes: rawPointer, count: byteCount)
            stdout.write(data)
        } invalidationHandler: { _ in
            exit(0)
        }
        
        // Keep process alive
        await withCheckedContinuation { (continuation: CheckedContinuation<Void, Never>) in
            // Never resume - this runs until interrupted
        }
    }
    
    private static func printUsage() {
        fputs("Usage: mac-audio-tap --list | --tap system | --tap pid:<PID>\n", stderr)
    }
}

@available(macOS 14.2, *)
enum TapError: LocalizedError {
    case message(String)
    
    var errorDescription: String? {
        switch self {
        case .message(let value):
            return value
        }
    }
}
