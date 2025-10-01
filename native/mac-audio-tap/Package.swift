// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "MacAudioTapHelper",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .executable(name: "mac-audio-tap", targets: ["MacAudioTapHelper"])
    ],
    dependencies: [],
    targets: [
        .executableTarget(
            name: "MacAudioTapHelper",
            path: "Sources",
            swiftSettings: [
                .unsafeFlags(["-parse-as-library"])
            ]
        )
    ]
)
