// The Mac app: a window onto the reviews on this Mac.
//
// It runs the server from the checkout that holds the official sections, so the app, the command agents use and the
// sections can never be of different versions. The checkout's path is in the home folder's `library` file, which
// scripts/build-app.sh writes.
import AppKit
import WebKit

private let port = 8155
private let home = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/5k-pr-review")

@main
final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    private var server: Process?
    private var titles: NSKeyValueObservation?
    private var quitting = false
    private let start = URL(string: "http://localhost:\(port)/")!

    static func main() {
        let app = NSApplication.shared
        let delegate = App()
        app.delegate = delegate
        app.setActivationPolicy(.regular)
        withExtendedLifetime(delegate) { app.run() }
    }

    func applicationDidFinishLaunching(_: Notification) {
        makeMenu()
        web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        web.underPageBackgroundColor = .windowBackgroundColor
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 940), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "5k-pr-review"
        window.contentView = web
        window.contentMinSize = NSSize(width: 480, height: 480)
        window.isReleasedWhenClosed = false
        window.center()
        window.setFrameAutosaveName("main")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate()
        // The title of the list starts with how many reviews are ready to read; the Dock shows it too.
        titles = web.observe(\.title) { web, _ in
            MainActor.assumeIsolated {
                let title = web.title ?? ""
                self.window.title = title.isEmpty ? "5k-pr-review" : title.replacingOccurrences(of: " - 5k-pr-review", with: "")
                if web.url?.path == "/" { NSApp.dockTile.badgeLabel = title.hasPrefix("(") ? String(title.dropFirst().prefix { $0.isNumber }) : nil }
            }
        }
        // An agent may have started the server already. Then there is nothing to run.
        answers { up in if up { self.web.load(URLRequest(url: self.start)) } else { self.startServer() } }
    }

    private func answers(_ then: @escaping (Bool) -> Void) {
        var request = URLRequest(url: start.appendingPathComponent("api/stamp"))
        request.timeoutInterval = 1
        URLSession.shared.dataTask(with: request) { _, response, _ in
            DispatchQueue.main.async { then((response as? HTTPURLResponse)?.statusCode == 200) }
        }.resume()
    }

    private func startServer() {
        let library = ((try? String(contentsOf: home.appendingPathComponent("library"), encoding: .utf8)) ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let program = URL(fileURLWithPath: library).deletingLastPathComponent().appendingPathComponent("build/5k-pr-review")
        guard !library.isEmpty, FileManager.default.isExecutableFile(atPath: program.path) else {
            return show("5k-pr-review isn't built", "In its checkout, run scripts/build-app.sh, then open the app again.")
        }
        let run = Process()
        run.executableURL = program
        run.arguments = ["serve", "--port", String(port), "--library", library, "--owner", String(getpid())]
        var environment = ProcessInfo.processInfo.environment
        environment["PATH"] = loginPath()
        run.environment = environment
        run.terminationHandler = { [weak self] _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
                guard let self, !self.quitting else { return }
                self.answers { up in if !up { self.startServer() } }
            }
        }
        do { try run.run() } catch { return show("5k-pr-review could not start", error.localizedDescription) }
        server = run
        waitForServer(tries: 60)
    }

    private func waitForServer(tries: Int) {
        answers { up in
            if up { if self.web.url == nil { self.web.load(URLRequest(url: self.start)) } }
            else if tries > 0 { DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { self.waitForServer(tries: tries - 1) } }
            else { self.show("5k-pr-review is not answering", "Something else may be using port \(port). Quit it and open the app again.") }
        }
    }

    private func show(_ title: String, _ text: String) {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = text
        alert.beginSheetModal(for: window)
    }

    /// Apps opened from the Dock get a bare PATH, without `gh`, `git` or `claude` from Homebrew or Nix.
    private func loginPath() -> String {
        let shell = Process(), out = Pipe()
        shell.executableURL = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SHELL"] ?? "/bin/zsh")
        shell.arguments = ["-lic", "printf '\\n%s' \"$PATH\""]
        shell.standardOutput = out
        shell.standardError = FileHandle.nullDevice
        shell.standardInput = FileHandle.nullDevice
        guard (try? shell.run()) != nil else { return "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin" }
        let text = String(decoding: out.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
        return text.split(separator: "\n").last.map(String.init) ?? "/usr/bin:/bin"
    }

    // Links that leave the app open in the browser. A section's frame may only ever show this app's own pages.
    func webView(_: WKWebView, createWebViewWith _: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures _: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, ["https", "http"].contains(url.scheme) { NSWorkspace.shared.open(url) }
        return nil
    }
    func webView(_: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if url.host() == "localhost" && url.port == port || url.scheme == "about" { return .allow }
        if action.navigationType == .linkActivated && action.targetFrame?.isMainFrame == true { NSWorkspace.shared.open(url) }
        return .cancel
    }

    func applicationShouldHandleReopen(_: NSApplication, hasVisibleWindows visible: Bool) -> Bool { if !visible { window.makeKeyAndOrderFront(nil) }; return true }
    func applicationWillTerminate(_: Notification) { quitting = true; server?.terminate() }

    @objc private func reload() { web.reload() }
    @objc private func back() { web.goBack() }
    @objc private func forward() { web.goForward() }
    @objc private func reviews() { web.load(URLRequest(url: start)) }
    @objc private func sections() { web.load(URLRequest(url: start.appendingPathComponent("sections"))) }

    private func makeMenu() {
        let bar = NSMenu()
        func add(_ title: String, _ items: [(String, Selector?, String)]) {
            let item = NSMenuItem(), menu = NSMenu(title: title)
            for (name, action, key) in items { if name == "-" { menu.addItem(.separator()) } else { menu.addItem(withTitle: name, action: action, keyEquivalent: key) } }
            item.submenu = menu
            bar.addItem(item)
        }
        add("5k-pr-review", [("About 5k-pr-review", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), ("-", nil, ""), ("Hide 5k-pr-review", #selector(NSApplication.hide(_:)), "h"), ("Quit 5k-pr-review", #selector(NSApplication.terminate(_:)), "q")])
        add("Edit", [("Undo", Selector(("undo:")), "z"), ("Redo", Selector(("redo:")), "Z"), ("-", nil, ""), ("Cut", #selector(NSText.cut(_:)), "x"), ("Copy", #selector(NSText.copy(_:)), "c"), ("Paste", #selector(NSText.paste(_:)), "v"), ("Select All", #selector(NSText.selectAll(_:)), "a")])
        add("View", [("Reviews", #selector(reviews), "1"), ("Sections", #selector(sections), "2"), ("-", nil, ""), ("Back", #selector(back), "["), ("Forward", #selector(forward), "]"), ("Reload", #selector(reload), "r")])
        add("Window", [("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Close", #selector(NSWindow.performClose(_:)), "w")])
        NSApp.mainMenu = bar
    }
}
