import Foundation
import Security

struct AcademyError: LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

enum Cloud {
    private static let base: URL? = {
        guard let text = Bundle.main.object(forInfoDictionaryKey: "NexusAPIOrigin") as? String,
              let u = URL(string: text), u.scheme == "https", u.host != nil,
              u.user == nil, u.password == nil else { return nil }
        return u
    }()

    private static let service = (Bundle.main.bundleIdentifier ?? "Nexus") + ".cloud"
    private static let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.timeoutIntervalForRequest = 65
        return URLSession(configuration: config, delegate: NoRedirect(), delegateQueue: nil)
    }()

    private class NoRedirect: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                        newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
            completionHandler(nil)
        }
    }

    private static var item: [String:Any] {
        [kSecClass as String:kSecClassGenericPassword, kSecAttrService as String:service,
         kSecAttrAccount as String:base?.absoluteString ?? "unconfigured"]
    }
    private static func credential() -> String? {
        var q = item
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &result) == errSecSuccess,
              let bytes = result as? Data else { return nil }
        return String(data: bytes, encoding: .utf8)
    }
    private static func remember(_ token: String) throws {
        var q = item
        let attrs: [String:Any] = [kSecValueData as String: Data(token.utf8),
                                   kSecAttrAccessible as String:kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        let status = SecItemUpdate(q as CFDictionary,attrs as CFDictionary)
        if status == errSecSuccess { return }
        guard status == errSecItemNotFound else { throw AcademyError("Keychain update failed.") }
        q.merge(attrs) { _, new in new }
        guard SecItemAdd(q as CFDictionary,nil) == errSecSuccess else { throw AcademyError("Keychain save failed.") }
    }
    static func call(_ path: String, method: String = "GET", data: Any? = nil) async throws -> [String:Any] {
        guard let base else { throw AcademyError("Set the HTTPS API origin in the iOS target to connect cloud services.") }
        let routes: [String:Set<String>] = ["push":["POST","DELETE"],"me":["GET","DELETE"],"sync":["GET","PUT"],"mentor":["POST"],
            "content":["GET"],"login":["POST"],"register":["POST"],"logout":["POST"],"apple":["POST"],"apple/challenge":["POST"]]
        guard routes[path]?.contains(method) == true else { throw AcademyError("Unknown cloud request.") }
        var req = URLRequest(url:base.appendingPathComponent("api").appendingPathComponent(path))
        req.httpMethod = method
        req.setValue("ios", forHTTPHeaderField:"X-Nexus-Client")
        req.setValue("application/json", forHTTPHeaderField:"Content-Type")
        if let token = credential() { req.setValue("Bearer " + token, forHTTPHeaderField:"Authorization") }
        if let data, !(data is NSNull) { req.httpBody = try JSONSerialization.data(withJSONObject:data) }
        let (body,raw) = try await session.data(for:req)
        let value = (try? JSONSerialization.jsonObject(with:body)) as? [String:Any] ?? [:]
        guard let response = raw as? HTTPURLResponse, (200..<300).contains(response.statusCode) else {
            throw AcademyError(value["detail"] as? String ?? "Cloud service unavailable.")
        }
        if let token = value["token"] as? String {
            try remember(token)
            return ["ok":true]
        }
        if path == "logout" || (path == "me" && method == "DELETE") { SecItemDelete(item as CFDictionary) }
        return value
    }
}

