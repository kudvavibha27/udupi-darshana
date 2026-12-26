import AuthenticationServices
import Capacitor
import CryptoKit
import SwiftUI

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AppViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class AppViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(NativeLogin())
    }
}

// Login with the iPhone's own Apple window, and with Google in Apple's secure login sheet. The person never leaves the app.
// Both give back a signed ticket. Our server checks the signature; nothing is trusted here.
@objc(NativeLogin)
class NativeLogin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate,
    ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    let identifier = "NativeLogin"
    let jsName = "NativeLogin"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "apple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "google", returnType: CAPPluginReturnPromise)
    ]
    private var waiting: CAPPluginCall?
    private var controller: ASAuthorizationController?
    private var session: ASWebAuthenticationSession?

    private var window: ASPresentationAnchor { bridge?.viewController?.view.window ?? ASPresentationAnchor() }
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { window }
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { window }

    @objc func apple(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.waiting?.reject("closed", "closed")
            self.waiting = call
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = call.getString("nonce")
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.controller = controller
            controller.performRequests()
        }
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { waiting = nil; self.controller = nil }
        guard let person = authorization.credential as? ASAuthorizationAppleIDCredential,
              let data = person.identityToken, let ticket = String(data: data, encoding: .utf8) else {
            waiting?.reject("no ticket", "failed")
            return
        }
        let name = [person.fullName?.givenName, person.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
        let code = person.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        waiting?.resolve(["ticket": ticket, "name": name, "code": code])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let closed = (error as? ASAuthorizationError)?.code == .canceled
        waiting?.reject(error.localizedDescription, closed ? "closed" : "failed")
        waiting = nil
        self.controller = nil
    }

    @objc func google(_ call: CAPPluginCall) {
        guard let client = call.getString("client"), client.hasSuffix(".apps.googleusercontent.com") else {
            call.reject("no client", "failed")
            return
        }
        let scheme = client.split(separator: ".").reversed().joined(separator: ".")
        let back = scheme + ":/login"
        let secret = Self.random(), state = Self.random()
        let proof = Self.base64(Data(SHA256.hash(data: Data(secret.utf8))))
        var page = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        page.queryItems = [
            URLQueryItem(name: "client_id", value: client), URLQueryItem(name: "redirect_uri", value: back),
            URLQueryItem(name: "response_type", value: "code"), URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: proof), URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "state", value: state), URLQueryItem(name: "prompt", value: "select_account")
        ]
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: page.url!, callbackURLScheme: scheme) { url, error in
                DispatchQueue.main.async { self.session = nil }
                let items = url.flatMap { URLComponents(url: $0, resolvingAgainstBaseURL: false)?.queryItems } ?? []
                guard error == nil, items.first(where: { $0.name == "state" })?.value == state,
                      let code = items.first(where: { $0.name == "code" })?.value else {
                    let closed = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                    call.reject("not finished", closed ? "closed" : "failed")
                    return
                }
                Self.exchange(code: code, client: client, back: back, secret: secret, call: call)
            }
            session.presentationContextProvider = self
            self.session = session
            if !session.start() { call.reject("did not open", "failed") }
        }
    }

    private static func exchange(code: String, client: String, back: String, secret: String, call: CAPPluginCall) {
        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "client_id", value: client), URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "code_verifier", value: secret), URLQueryItem(name: "grant_type", value: "authorization_code"),
            URLQueryItem(name: "redirect_uri", value: back)
        ]
        var request = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        request.httpBody = form.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B").data(using: .utf8)
        URLSession.shared.dataTask(with: request) { data, _, _ in
            let json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
            if let ticket = json?["id_token"] as? String { call.resolve(["ticket": ticket]) } else { call.reject("no ticket", "failed") }
        }.resume()
    }

    private static func random() -> String { base64(Data((0..<32).map { _ in UInt8.random(in: .min ... .max) })) }
    private static func base64(_ data: Data) -> String {
        data.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}
