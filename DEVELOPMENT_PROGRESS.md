# Development progress

The original workspace was empty. The Windows host provides Python 3.13, Node and a Chromium browser. Apple SDKs, signing credentials and an iOS device are unavailable here.

## Architecture and order of delivery

1. Share an embedded, dependency-free learning interface between WKWebView and an offline web app.
2. Keep the native boundary narrow. Swift handles iOS notifications, authentication, file export and system integration.
3. Package an original core curriculum locally. Deliver trusted content updates as data.
4. Compute metrics from recorded activity. Keep practice results manually attributed.
5. Authenticate cloud requests and call the configured model only on the server.
6. Exercise the frontend and service locally and provide a macOS build workflow for Apple-only checks.

## Stage record

| Stage | Delivered | Verification |
| --- | --- | --- |
| 1 · Architecture | SwiftUI/WKWebView iPhone shell, reusable web UI, local snapshots, optional FastAPI and relational database | Inspected toolchains, selected the hybrid architecture and documented it before implementation. |
| 2 · Design and navigation | Dark/light layouts, five primary destinations, mobile tab bar, keyboard search, focusable dialogs, original terrain artwork | Visually inspected the desktop dashboard. Chromium checked all main routes at 390 px. |
| 3 · iPhone foundation | Real Xcode application target, protected workspace file, bundled resources, native bridge and UI-test target | Six Swift files parsed, Xcode object links and property lists checked. SDK type checking and device execution await macOS. |
| 4 · Academies and library | 48 CP + 38 ML lessons, 57 technology guides, nine 90-day language plans, practice sets, timed contests, per-topic recall and ML project diagrams | All 86 bundled CP/ML Python fragments parsed. Engine checks cover well-formed lesson references and every generated day. Source links were consulted during authoring. Curriculum depth and teaching efficacy have not been independently assessed. |
| 5 · Study tools | Timer modes and recovery, notebooks, research links, recurring tasks, native and browser audio, reminders, analytics and exports | Browser tests ran persistence, timing, task recurrence, imported WAV decoding, playlists, reminder creation and theme changes. |
| 6 · Mentor | Configurable chat and Ollama adapters, coaching modes, daily recommendations, weekly report requests, local practice guide | Both protocols exercised through local HTTP fixtures. Tested provider failure, authentication, malformed input and missing configuration. |
| 7 · External integrations | System-browser links to source judges, topic-filtered research search, native Apple identity and notification interfaces | Manual outcomes are explicitly labeled. Verified identity signature and single-use challenge using a generated test identity. |
| 8 · Offline and cloud | Service worker, bundled iOS lessons, validated content refresh, explicit snapshot upload/restore, account deletion, Keychain authentication | Browser reloaded offline and opened a lesson. PostgreSQL test registered an account, accepted one concurrent revision, rejected the stale write, restored the snapshot, and invalidated the session on deletion. |
| 9 · Regression testing | Backend and learning-engine suites, browser acceptance runner, isolated PostgreSQL runner, XCTest and simulator workflow | Windows runtime results below. Apple checks remain pending. |
| 10 · Packaging | Xcode project, backend, SQL migrations, example configuration, installation/deployment guides, source ZIP builder | ZIP allowlist excludes local databases, credentials, personal notes, media imports, and unrelated workspace files. |

## Verified on Windows

- Ten Python tests passed with all backend extras installed. Coverage includes accounts, authorization, owner isolation, revocation, version conflicts, rate and input limits, provider protocol handling, Apple identity fixtures, timezone scheduling and migrations.
- Five Node tests passed for curriculum lookup, 810 language-plan days, timer recovery, revision intervals, invalid snapshots and local-day streaks.
- A disposable PostgreSQL cluster completed the integration test. Two simultaneous updates with the same revision produced one success and one conflict.
- Headless Chromium exercised navigation, plan setup, recall, note persistence, timer reload, practice logs, study tasks, technology search, guide completion, mentor fallback, cloud upload, curriculum refresh, imported audio and offline reload. It checked sixteen main screens at an iPhone-sized viewport.
- The Xcode project parsed as an OpenStep property list. The Swift sources parsed with a Swift grammar. These checks do not compile against an Apple SDK.

## Pending and externally blocked

- Build and run the included XCTest on macOS, then verify iPhone launch, safe areas, VoiceOver, background/lock-screen audio, interruptions, notification permissions, export share sheets, and Keychain behavior on a physical device.
- Supply the deployment HTTPS origin, production database and model credentials or local model server. A live model response and public cloud deployment have not been verified.
- Configure Apple identity/APNs keys and capabilities to test a real account, token exchange/revocation and push delivery. The native app and backend integration are included.
- Create a signed archive using the owner’s development team and provisioning. No signed IPA, TestFlight upload or App Store listing was produced.
- Browser and native study time are attributed to the session completion date. Cloud synchronization is a user-initiated snapshot operation. Imports and research notes remain under local learner control.
- Provider-generated reports and new exercises require a configured model. The offline guide uses the current lesson. The problem arena links to legitimate sources and relies on manual tracking. Language plans reuse five practice phases per unit, with language-specific examples and learner-adjusted practice time.


