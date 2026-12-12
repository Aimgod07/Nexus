import UIKit
import UserNotifications

@MainActor
final class PushDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    static var registrationID = UUID()
    static var pending: CheckedContinuation<String,Error>?
    func application(_ application:UIApplication,didFinishLaunchingWithOptions options:[UIApplication.LaunchOptionsKey:Any]? = nil)->Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }
    func application(_ application:UIApplication,didRegisterForRemoteNotificationsWithDeviceToken deviceToken:Data) {
        Self.pending?.resume(returning:deviceToken.map{String(format:"%02x",$0)}.joined())
        Self.pending = nil
    }
    func application(_ application:UIApplication,didFailToRegisterForRemoteNotificationsWithError error:Error) {
        Self.pending?.resume(throwing:error)
        Self.pending = nil
    }
    func userNotificationCenter(_ center:UNUserNotificationCenter,willPresent notification:UNNotification,
                                withCompletionHandler completionHandler:@escaping (UNNotificationPresentationOptions)->Void) {
        completionHandler([.banner,.sound])
    }
    static func register() async throws -> String {
        guard pending == nil else { throw AcademyError("Registration is already in progress.") }
        guard try await UNUserNotificationCenter.current().requestAuthorization(options:[.alert,.sound]) else {
            throw AcademyError("Allow notifications in iOS Settings first.")
        }
        return try await withCheckedThrowingContinuation { continuation in
            let id = UUID()
            registrationID = id
            pending = continuation
            UIApplication.shared.registerForRemoteNotifications()
            Task { @MainActor in
                try? await Task.sleep(nanoseconds:30_000_000_000)
                if registrationID == id, let p = pending { pending = nil; p.resume(throwing:AcademyError("Apple push registration timed out.")) }
            }
        }
    }
}

