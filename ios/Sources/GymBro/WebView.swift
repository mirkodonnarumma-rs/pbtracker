import SwiftUI
import WebKit
import UniformTypeIdentifiers

/// Hosts the bundled Vite build in a WKWebView.
///
/// Files are served through a custom `app://localhost` scheme rather than `file://`
/// so the page has a stable origin: that keeps localStorage (program, logs, skips)
/// persistent across launches and lets Vite's absolute `/assets/...` paths resolve.
struct WebView: UIViewRepresentable {
    static let scheme = "app"

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: Self.scheme)

        let webView = WKWebView(frame: .zero, configuration: config)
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
