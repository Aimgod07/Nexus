import SwiftUI
import WebKit
import UIKit

@main
struct NexusApp: App {
    @UIApplicationDelegateAdaptor(PushDelegate.self) var pushDelegate
    var body: some Scene {
        WindowGroup {
            AcademyView()
                .background(Color(red: 0.055, green: 0.067, blue: 0.067))
                .ignoresSafeArea(.keyboard, edges: .bottom)
        }
    }
}

struct AcademyView: UIViewRepresentable {
    func makeCoordinator() -> AcademyBridge { AcademyBridge() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        if let bootstrap = WorkspaceFile.bootstrap() {
            config.userContentController.addUserScript(WKUserScript(source:bootstrap,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        }
        config.userContentController.add(context.coordinator, name: "nexus")
        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.055, green: 0.067, blue: 0.067, alpha: 1)
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.navigationDelegate = context.coordinator
        context.coordinator.web = web
        if let root = Bundle.main.url(forResource: "web", withExtension: nil) {
            web.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        }
        return web
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    static func dismantleUIView(_ view: WKWebView, coordinator: AcademyBridge) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "nexus")
    }
}

