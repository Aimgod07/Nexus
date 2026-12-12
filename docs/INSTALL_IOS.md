# Install NEXUS on an iPhone

The source archive includes a complete Xcode project with the shared NEXUS scheme. Keep the `ios` and `web` directories beside each other when extracting it. The project copies `../web` into the application bundle, so its initial learning content is available without a network connection.

## Development build

1. Use a Mac with Xcode and an installed iOS SDK supporting the phone’s OS. The project deployment target is iOS 17.0. Open `ios/NEXUS.xcodeproj`.
2. Under **Xcode → Settings → Accounts**, add your Apple account. Select the **NEXUS** target and open **Signing & Capabilities**.
3. Choose your team, keep automatic signing enabled, and replace `org.nexusacademy.Nexus` with a unique bundle identifier you control.
4. Connect and trust the iPhone. Enable Developer Mode if iOS asks. Select the phone as the run destination and press **Run**. Follow any device trust prompt.
5. Open a lesson, answer a recall question, create a note and finish a focus session. Relaunch with airplane mode enabled and verify that your data remains available.

A personal team can be used for basic on-device development subject to Apple’s signing limits. Capabilities such as remote push and Sign in with Apple require an eligible team, matching identifiers and provisioning. Local learning, audio, timer and notebook features are usable before connecting those services. [Apple account and membership overview](https://developer.apple.com/help/account/basics/about-your-developer-account)

## Cloud configuration

In the app target’s **Build Settings**, add the user-defined string `NEXUS_API_ORIGIN` with the HTTPS origin of your FastAPI installation, for example `https://academy.example.com`. Supply the origin directly in the Xcode field. The app appends `/api` and the route. The phone must be able to reach that host. A phone’s loopback address refers to the phone itself.

For Sign in with Apple, enable the capability on the app identifier and target. Select the matching entitlements file in **Code Signing Entitlements**. A sample is included at `ios/Nexus/AppleSignIn.entitlements`. For remote notifications, add **Push Notifications** in Xcode and regenerate provisioning. If Xcode generates an entitlements file, keep all enabled capabilities in the selected file. Configure the corresponding backend settings before using **Profile → Daily push reminder**. [Apple remote notification setup](https://developer.apple.com/documentation/usernotifications/setting-up-a-remote-notification-server)

## Build and launch on a simulator

```sh
xcodebuild -project ios/NEXUS.xcodeproj -scheme NEXUS \
  -configuration Debug -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
```

Run the NEXUS scheme in Xcode to launch on an installed iPhone simulator. A macOS workflow in `.github/workflows/ios.yml` also builds, installs and launches on an available simulator when run in a GitHub repository with Actions enabled. The Windows build workspace could not execute this workflow.

## Distribution choices

| Delivery | How installation works |
| --- | --- |
| Development build | Xcode signs and installs the app for a development team and eligible device. It runs under the provisioning profile’s limits. |
| IPA file | An IPA is an archive containing the built app. Device installation depends on the signature, profile, distribution channel, and eligibility of that phone. Downloading an IPA alone grants no installation authorization. |
| Ad Hoc | An eligible program member registers device identifiers, exports a signed archive with matching Ad Hoc provisioning, and installs on the registered devices through an appropriate distribution tool. |
| TestFlight | Archive a release configuration in Xcode, distribute to App Store Connect, complete applicable beta review and add testers. Testers install the authorized build through TestFlight. |
| App Store | Upload a signed archive to App Store Connect, complete metadata, privacy disclosures, review information and applicable App Review. Approved releases are installed through the App Store. |

See Apple’s [distribution guide](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases) and [TestFlight guide](https://developer.apple.com/testflight/).

## Web installation

Deploy NEXUS at an HTTPS origin, open it in Safari on the phone, and choose **Share → Add to Home Screen**. Open the app online once for its service worker to cache the bundled interface and lessons. Browser storage follows iOS website-data rules. The native archive adds AVAudioPlayer, Apple identity, Keychain storage, system notifications and native PDF sharing. On the browser version, stay in the workspace for in-app reminders, and use Print or Save as PDF for notes.

## Physical-device acceptance

Check timer recovery after force-quit, offline notes and lessons, reminder authorization denied/granted, cancellation, local audio import, background playback, lock-screen controls, interruptions, external search and return, PDF export, a valid Apple identity, APNs delivery, and VoiceOver navigation. Record the model, OS and build identifier. Device validation and signing remain outstanding for this delivery.
