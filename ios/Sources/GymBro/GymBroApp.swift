import SwiftUI

@main
struct GymBroApp: App {
    var body: some Scene {
        WindowGroup {
            WebView()
                // Matches --bg in src/index.css so the safe-area insets blend in.
                .background(Color(red: 0x11 / 255, green: 0x0c / 255, blue: 0x1f / 255))
                .preferredColorScheme(.dark)
        }
    }
}
