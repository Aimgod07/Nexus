# Deploy NEXUS

## Application service

Serve FastAPI and the web interface from the same HTTPS origin. The service automatically applies ordered SQL migrations on startup. For local development it creates `backend/nexus.sqlite3`. In a hosted deployment use a dedicated PostgreSQL database and application role with ownership of its application schema. Protect transport to the database using the TLS options required by your host. Keep a verified backup of the database before upgrading.

Install `backend/requirements.txt` into a virtual environment and launch:

```sh
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Configure a TLS reverse proxy to preserve the original Host header and forward to port 8000. Set `NEXUS_ORIGIN` to that public HTTPS origin. Forward client addresses only from a trusted proxy. The service uses the immediate client address for authentication limits. Set an upstream request-size limit of 4 MB and a timeout exceeding the model request timeout of 50 seconds. Monitor `GET /api/health` and test a signed-in save after deployment.

A container build is included:

```sh
docker build -f backend/Dockerfile -t nexus-academy .
docker run --env-file .env -p 127.0.0.1:8000:8000 -v nexus-data:/data nexus-academy
```

Use an environment manager or service configuration to export the settings listed in `.env.example`. Docker’s `--env-file` reads that file. A plain Python launch reads exported environment variables. Store production credentials in a secret manager.

## Settings

| Variable | Meaning |
| --- | --- |
| NEXUS_ORIGIN | Canonical HTTPS origin for Host and browser Origin checks. Leave unset for loopback development. |
| DATABASE_URL | PostgreSQL connection string, including any required TLS options. Omit for SQLite. |
| NEXUS_DB | Optional SQLite file path. |
| NEXUS_CONTENT | Optional path to the trusted publisher’s JSON curriculum pack. |
| LLM_PROVIDER | `compatible` for chat-completion APIs or `ollama` for a self-hosted Ollama model. |
| LLM_BASE_URL | Compatible API base including its API version, or the Ollama server origin. HTTPS is required except on loopback. |
| LLM_MODEL | Exact deployed model identifier. |
| LLM_API_KEY | Server-side provider credential when required. |
| APPLE_CLIENT_ID | The exact native bundle identifier registered for Sign in with Apple. |
| APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_KEY_FILE | Team identifier, Sign in with Apple key identifier, and protected server-side path to the Apple private key. |
| APPLE_GRANT_KEY | Fernet key used to encrypt refresh grants. Keep this stable, backed up, and separate from the database. |
| APNS_TEAM_ID, APNS_KEY_ID, APNS_KEY_FILE | Team, key identifier and protected path to an authorized APNs signing key. |
| APNS_TOPIC, APNS_ENV | The app bundle identifier and `production` or `sandbox`. Use production for TestFlight and App Store builds. |

## Mentor

For a compatible provider, set its documented base URL and model. The adapter appends `/chat/completions` and sends the conversation, selected teaching mode and a compact learner summary. For Ollama, install and pull your chosen model on the server, set `LLM_PROVIDER=ollama` and `LLM_BASE_URL=http://127.0.0.1:11434`. The adapter calls `/api/chat`. Inside a container, loopback refers to that container. Place a remote model service behind authenticated HTTPS. [Chat completions](https://developers.openai.com/api/reference/resources/chat) · [Ollama chat](https://docs.ollama.com/api/chat)

Sign in from Profile and use **AI Mentor → Teach me** to send a question. Test with the production model before opening access. Model requests are limited per authenticated account. Registration is open when the service is publicly reachable. Set provider budget limits for public deployments. Transcript rendering treats replies as text. The application does not execute submitted learner code.

## Accounts and synchronization

Passwords use salted scrypt. Session tokens expire after fourteen days and the database holds token digests. Browser sessions use HttpOnly, SameSite cookies, with Secure cookies for hosted use. The native client keeps the bearer token in the Keychain. Requests are parameterized and user-scoped. Content reads are public. Model requests, cloud backup and push registration require a session. [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

**Upload changes** sends a versioned snapshot and compares its revision atomically in the database. **Restore cloud copy** replaces local study state with the selected account’s saved snapshot. If another client has written a newer revision, export the local JSON before pulling. Uploaded state includes learner notes and mentor conversations. Imported audio is device-local. Use the in-app deletion action to remove the account, sessions, device registrations and saved workspace.

## Apple identity

The server supplies a short-lived nonce. The app sends its digest to Apple and returns the signed identity token, authorization code and original nonce to the configured backend. The server checks signature, issuer, audience, expiry and nonce, consumes the challenge, exchanges the code and verifies the returned identity. The encrypted refresh grant supports revocation during account deletion. If Apple cannot complete revocation, the server deletes the account and the app presents Apple’s manual revocation instructions. Generate the encryption key using `cryptography.fernet.Fernet.generate_key()` in your secret provisioning system. [Apple identity verification](https://developer.apple.com/documentation/signinwithapple/verifying-a-user) · [Apple account deletion guidance](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple)

## Notifications

Local reminders use iOS notification authorization and calendar triggers. One-time reminders use the selected date and time. Recurring reminders match the selected local time daily, or weekday and time weekly. Browser reminders are checked while the workspace runs.

For daily remote reminders, enable the Push Notifications entitlement, configure APNs credentials on the server, sign in on an iPhone and select the local delivery time in Profile. Run the following command every minute in the same service environment:

```sh
python -m backend.push
```

The dispatcher claims due rows, uses HTTP/2 with a short-lived ES256 provider token, schedules the next occurrence in the learner’s time zone, retries temporary failures and removes invalid device tokens. Each dispatch pass handles up to 100 due devices. Multiple workers use leases. A provider-accepted notification and a worker crash before local acknowledgment can cause a retry. Delivery ultimately depends on APNs, connectivity, permission, and device settings. **Disable on all devices** removes the account’s registrations. [Sending requests to APNs](https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns)

## Publishing content

Edit the original bundled sources under `web/` to ship a new complete bundle. For remote lesson updates, place JSON matching `backend/content.json` at `NEXUS_CONTENT`. Version 1 accepts up to 500 CP/ML lessons with stable IDs, a chapter, difficulty, explanation, example, exercise, quiz, correct answer and reference URL. Serve only material you have permission to distribute. **Profile → Refresh curriculum** validates and stores the downloaded pack. Updates replace matching IDs and preserve learner history. Browser shell changes require a new cache version in `web/sw.js`. Reference-guide and language-template changes currently ship with the application bundle.

## Release verification

Run the backend, engine, browser and PostgreSQL tests from the root. The browser test starts its own backend. Verify the production model, database backup/restore, HTTPS configuration, service account permissions and environment-specific Apple capabilities. Complete the iPhone acceptance pass in the installation guide before representing a build as device-tested or distributing it to learners.
