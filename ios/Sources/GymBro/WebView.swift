import SwiftUI
import WebKit
import UniformTypeIdentifiers
import UserNotifications

/// Hosts the bundled Vite build in a WKWebView.
///
/// Files are served through a custom `app://localhost` scheme rather than `file://`
/// so the page has a stable origin: that keeps localStorage (program, logs, skips)
/// persistent across launches and lets Vite's absolute `/assets/...` paths resolve.
/// The app's data is additionally mirrored to a native JSON file via `NativeStore`
/// (see src/storage.js), since iOS may evict a web view's localStorage.
struct WebView: UIViewRepresentable {
    static let scheme = "app"

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: Self.scheme)
        let store = NativeStore()
        config.userContentController.addUserScript(store.snapshotScript)
        config.userContentController.add(store, name: "gymbroStore")
        let share = ShareHandler()
        config.userContentController.add(share, name: "gymbroShare")
        config.userContentController.add(ScreenAwakeHandler(), name: "gymbroScreen")
        config.userContentController.add(RestNotifier(), name: "gymbroRest")

        let webView = WKWebView(frame: .zero, configuration: config)
        share.webView = webView
        store.webView = webView
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.scrollView.backgroundColor = .clear
        webView.scrollView.bounces = false
        webView.load(URLRequest(url: URL(string: "\(Self.scheme)://localhost/index.html")!))
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}
}

/// Serves files from the `web` resource folder, falling back to index.html for unknown paths.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    private let root = Bundle.module.url(forResource: "web", withExtension: nil)!

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }

        var fileURL = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        if !fileURL.path.hasPrefix(root.standardizedFileURL.path)
            || !FileManager.default.fileExists(atPath: fileURL.path) {
            fileURL = root.appendingPathComponent("index.html")
        }

        guard let data = try? Data(contentsOf: fileURL) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let mime = UTType(filenameExtension: fileURL.pathExtension)?.preferredMIMEType
            ?? "application/octet-stream"
        let response = HTTPURLResponse(
            url: url,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: [
                "Content-Type": mime,
                "Content-Length": String(data.count),
            ]
        )!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}

/// Key/value store persisted as a JSON file in Application Support (see src/storage.js).
/// Reads: the saved contents are injected at document start as `window.__gymbroNativeStore`.
/// Writes: `window.webkit.messageHandlers.gymbroStore.postMessage({ key, value })`.
/// The file is removed only when the app is deleted (reinstalling over it keeps it).
/// A write that fails is reported to the page by calling `window.__gymbroStoreFailed(key)`, so the app
/// can warn that the data is not being saved.
final class NativeStore: NSObject, WKScriptMessageHandler {
    private let fileURL: URL
    private var store: [String: String]
    weak var webView: WKWebView?

    override init() {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        fileURL = dir.appendingPathComponent("gymbro-store.json")
        if let data = try? Data(contentsOf: fileURL),
           let saved = try? JSONSerialization.jsonObject(with: data) as? [String: String] {
            store = saved
        } else {
            store = [:]
        }
    }

    var snapshotScript: WKUserScript {
        let data = (try? JSONSerialization.data(withJSONObject: store)) ?? Data("{}".utf8)
        let json = String(decoding: data, as: UTF8.self)
        return WKUserScript(
            source: "window.__gymbroNativeStore = \(json);",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let key = body["key"] as? String,
              let value = body["value"] as? String else { return }
        store[key] = value
        do {
            let data = try JSONSerialization.data(withJSONObject: store)
            try data.write(to: fileURL, options: .atomic)
        } catch {
            reportFailure(key: key)
        }
    }

    private func reportFailure(key: String) {
        let argument = (try? JSONSerialization.data(withJSONObject: [key]))
            .map { String(decoding: $0, as: UTF8.self) } ?? "[null]"
        webView?.evaluateJavaScript("window.__gymbroStoreFailed && window.__gymbroStoreFailed(...\(argument));")
    }
}

/// Keeps the screen on while the web app asks for it (see src/keepAwake.js).
/// Called as `window.webkit.messageHandlers.gymbroScreen.postMessage({ awake })`.
final class ScreenAwakeHandler: NSObject, WKScriptMessageHandler {
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let awake = body["awake"] as? Bool else { return }
        UIApplication.shared.isIdleTimerDisabled = awake
    }
}

/// Keeps a local notification in sync with the rest timer, so its end sounds with the screen locked
/// (see src/restNotification.js). iOS asks for permission the first time a rest starts.
/// Called as `window.webkit.messageHandlers.gymbroRest.postMessage({ endsAt })`: milliseconds since
/// the epoch, or null to just cancel.
final class RestNotifier: NSObject, WKScriptMessageHandler {
    private static let identifier = "rest-timer"
    private var latest = 0

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        latest += 1
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Self.identifier])
        center.removeDeliveredNotifications(withIdentifiers: [Self.identifier])
        guard let endsAt = body["endsAt"] as? Double else { return }
        let delay = endsAt / 1000 - Date().timeIntervalSince1970
        guard delay > 0 else { return }
        let request = latest
        Task {
            let center = UNUserNotificationCenter.current()
            guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true,
                  request == latest else { return } // A newer call replaced this one meanwhile.
            let content = UNMutableNotificationContent()
            content.title = "Recupero finito"
            content.body = "Inizia la prossima serie."
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: Self.identifier, content: content, trigger: trigger))
        }
    }
}

/// Presents the iOS share sheet for a file built by the web app (the exported xlsx), since a
/// WKWebView ignores `<a download>` links.
/// Called as `window.webkit.messageHandlers.gymbroShare.postMessage({ name, base64 })`.
final class ShareHandler: NSObject, WKScriptMessageHandler {
    weak var webView: WKWebView?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let name = body["name"] as? String,
              let base64 = body["base64"] as? String,
              let data = Data(base64Encoded: base64),
              let webView,
              var presenter = webView.window?.rootViewController else { return }

        let fileURL = FileManager.default.temporaryDirectory
            .appendingPathComponent((name as NSString).lastPathComponent)
        guard (try? data.write(to: fileURL, options: .atomic)) != nil else { return }

        while let presented = presenter.presentedViewController { presenter = presented }
        let sheet = UIActivityViewController(activityItems: [fileURL], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = webView
        sheet.popoverPresentationController?.sourceRect = CGRect(x: webView.bounds.midX, y: webView.bounds.midY, width: 0, height: 0)
        presenter.present(sheet, animated: true)
    }
}
