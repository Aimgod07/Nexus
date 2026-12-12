import WebKit
import SwiftUI
import UserNotifications
import AuthenticationServices
import CryptoKit

@MainActor
final class AcademyBridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    weak var web: WKWebView?
    let player = StudyPlayer()
    private var signIn: CheckedContinuation<[String:String], Error>?
    private var authorization: ASAuthorizationController?

    var host: UIViewController? {
        var view = web?.window?.rootViewController
        while let next = view?.presentedViewController { view = next }
        return view
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let root = Bundle.main.resourceURL?.appendingPathComponent("web/index.html").standardizedFileURL.path
        if let url = action.request.url, url.isFileURL, url.standardizedFileURL.path == root {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let body = message.body as? [String:Any], let id = body["id"] as? String,
              let action = body["action"] as? String else { return }
        let data = body["data"] as? [String:Any] ?? [:]
        Task {
            do {
                let result = try await process(action, data)
                try await reply(id, result, NSNull())
            } catch {
                try? await reply(id, NSNull(), error.localizedDescription)
            }
        }
    }

    private func reply(_ id: String, _ value: Any, _ error: Any) async throws {
        _ = try await web?.callAsyncJavaScript("window.nexusReply(id,value,error)",
            arguments:["id":id,"value":value,"error":error], in:nil, contentWorld:.page)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    private func process(_ action: String, _ d: [String:Any]) async throws -> Any {
        switch action {
        case "store":
            guard let text = d["state"] as? String else { throw AcademyError("Invalid workspace state.") }
            try WorkspaceFile.write(text)
        case "open":
            guard let text = d["url"] as? String, let u = URL(string:text), ["https","http"].contains(u.scheme ?? ""),
                  u.host != nil, await UIApplication.shared.open(u) else { throw AcademyError("Could not open this address.") }
        case "api":
            return try await Cloud.call(d["path"] as? String ?? "", method:d["method"] as? String ?? "GET", data:d["data"])
        case "apple":
            let challenge = try await Cloud.call("apple/challenge", method:"POST")
            guard let nonce = challenge["nonce"] as? String, signIn == nil, web?.window != nil else { throw AcademyError("Sign-in unavailable.") }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.nonce = SHA256.hash(data:Data(nonce.utf8)).map { String(format:"%02x",$0) }.joined()
            let proof: [String:String] = try await withCheckedThrowingContinuation { continuation in
                signIn = continuation
                let controller = ASAuthorizationController(authorizationRequests:[request])
                authorization = controller
                controller.delegate = self
                controller.presentationContextProvider = self
                controller.performRequests()
            }
            return try await Cloud.call("apple", method:"POST", data:proof.merging(["nonce":nonce]) { _,new in new })
        case "push":
            let token = try await PushDelegate.register()
            return try await Cloud.call("push", method:"POST", data:["token":token,"zone":TimeZone.current.identifier,"study_time":d["time"] as? String ?? "18:00"])
        case "reminder":
            guard let id = d["id"] as? String, let title = d["title"] as? String,
                  let at = d["at"] as? Double else { throw AcademyError("Invalid reminder.") }
            let center = UNUserNotificationCenter.current()
            guard try await center.requestAuthorization(options:[.alert,.sound]) else { throw AcademyError("Enable notifications in iOS Settings to schedule reminders.") }
            let date = Date(timeIntervalSince1970:at)
            guard date > Date() else { throw AcademyError("Choose a future date.") }
            let repeatMode = d["repeat"] as? String ?? "Once"
            let parts: Set<Calendar.Component> = repeatMode == "Weekly" ? [.weekday,.hour,.minute] :
                repeatMode == "Daily" ? [.hour,.minute] : [.year,.month,.day,.hour,.minute]
            let trigger = UNCalendarNotificationTrigger(dateMatching:Calendar.current.dateComponents(parts,from:date),repeats:repeatMode != "Once")
            let content = UNMutableNotificationContent()
            content.title = "NEXUS"
            content.body = title
            content.sound = .default
            try await center.add(UNNotificationRequest(identifier:id,content:content,trigger:trigger))
        case "cancelReminder":
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers:[d["id"] as? String ?? ""])
        case "clearReminders":
            UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
            UNUserNotificationCenter.current().removeAllDeliveredNotifications()
        case "pdf", "export":
            guard let host else { throw AcademyError("Share sheet unavailable.") }
            let name = action == "pdf" ? "nexus-note.pdf" : (d["name"] as? String ?? "nexus.txt")
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
            let url = dir.appendingPathComponent((name as NSString).lastPathComponent)
            let text = d["body"] as? String ?? ""
            if action == "pdf" {
                let note = (d["title"] as? String ?? "Note") + "\n\n" + text
                let formatter = UISimpleTextPrintFormatter(text:note)
                formatter.font = .systemFont(ofSize:12)
                let renderer = NoteRenderer()
                renderer.addPrintFormatter(formatter,startingAtPageAt:0)
                try UIGraphicsPDFRenderer(bounds:renderer.paperRect).writePDF(to:url) { ctx in
                    for page in 0..<renderer.numberOfPages {
                        ctx.beginPage()
                        renderer.drawPage(at:page,in:renderer.paperRect)
                    }
                }
            } else { try Data(text.utf8).write(to:url,options:.atomic) }
            let share = UIActivityViewController(activityItems:[url],applicationActivities:nil)
            share.popoverPresentationController?.sourceView = host.view
            share.popoverPresentationController?.sourceRect = CGRect(x:host.view.bounds.midX,y:host.view.bounds.midY,width:1,height:1)
            share.completionWithItemsHandler = { _,_,_,_ in try? FileManager.default.removeItem(at:dir) }
            host.present(share,animated:true)
        case "music":
            return try await player.perform(d, host:host)
        default:
            throw AcademyError("Unsupported iPhone action.")
        }
        return ["ok":true]
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        web?.window ?? ASPresentationAnchor()
    }
    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization result: ASAuthorization) {
        defer { signIn = nil; authorization = nil }
        if let apple = result.credential as? ASAuthorizationAppleIDCredential,
           let data = apple.identityToken, let token = String(data:data,encoding:.utf8),
           let auth = apple.authorizationCode, let code = String(data:auth,encoding:.utf8) {
            signIn?.resume(returning:["identity_token":token,"code":code])
        } else { signIn?.resume(throwing:AcademyError("Apple identity unavailable.")) }
    }
    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        signIn?.resume(throwing:error)
        signIn = nil
        authorization = nil
    }
}

enum WorkspaceFile {
    private static var url: URL {
        FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("workspace-v1.json")
    }
    static func write(_ text:String) throws {
        let data = Data(text.utf8)
        guard data.count <= 4_000_000 else { throw AcademyError("Workspace is larger than 4 MB. Export your notes to free space.") }
        try FileManager.default.createDirectory(at:url.deletingLastPathComponent(),withIntermediateDirectories:true)
        try data.write(to:url,options:[.atomic,.completeFileProtectionUntilFirstUserAuthentication])
    }
    static func bootstrap() -> String? {
        guard let data = try? Data(contentsOf:url), let state = String(data:data,encoding:.utf8),
              let literal = try? JSONEncoder().encode(state), let js = String(data:literal,encoding:.utf8) else { return nil }
        return "if(!localStorage.getItem('nexus.workspace.v1'))localStorage.setItem('nexus.workspace.v1'," + js + ");"
    }
}

final class NoteRenderer: UIPrintPageRenderer {
    override var paperRect: CGRect { CGRect(x:0,y:0,width:595,height:842) }
    override var printableRect: CGRect { paperRect.insetBy(dx:40,dy:40) }
}

