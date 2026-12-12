# NEXUS

**Learn Deeper. Think Faster. Build Anything.**

NEXUS is an offline-first computer science academy with an iPhone application, an installable web interface, and an optional FastAPI service. An account is optional for studying. Sign in to use cloud backup or the configured model provider.

## Run locally

From the project root, using Python 3.11 or newer:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
.\.venv\Scripts\python -m uvicorn backend.main:app --host 127.0.0.1 --port 5173
```

Open [NEXUS on localhost](http://127.0.0.1:5173). On macOS or Linux use `.venv/bin/python` for the last two commands. With the Python dependencies already available, `npm run dev` starts the same service. The interface needs no JavaScript package install or build step.

## First session

1. Open **Home → Today’s plan → Set up plan**. Choose a display name, path, experience level and daily time budget.
2. Open a recommended lesson. Trace the example, try the exercise and answer the recall question. Lesson completion and recall results are tracked independently.
3. Start a focus session. Pause, resume, or finish to record it. Reopening the app recovers elapsed time from stored timestamps.
4. Use **Learn → Practice arena** for source problems and timed contests. Log outcomes manually. Each reattempt adds a dated task.
5. Open **Profile** to change appearance or daily goals, access workspace tools, export data or configure an account. On small screens, the bottom navigation includes all five primary sections.

## Included

| Area | Working behavior |
| --- | --- |
| Curriculum | 48 competitive-programming lessons, 38 ML and AI lessons, original examples, exercises, recall checks, diagrams for the ML track, sources, and difficulty filters. The server ships one additional downloadable binary-lifting lesson. |
| Languages | Nine configurable 90-day plans. Five practice phases per unit, native-language snippets, project extensions and revision prompts. The schedule is an intensive target. |
| Technology library | 57 searchable original companion guides with examples, exercises, pitfalls, trade-offs, interview prompts and reference links. OpenCV has separate Python and C++ guides. |
| Mentor | Eight coaching modes plus weekly reports, hint-first prompts, recent activity context, daily recommendations, compatible chat-completion and Ollama providers. Offline practice uses bundled material. |
| Productivity | Persistent countdowns and stopwatch, recurring tasks, reminders, Markdown notes, code snippets, note pinning, linked topics, research bookmarks and external search. |
| Music | User-imported audio, playlists, seek, repeat, shuffle and volume. The iOS target uses the system document picker, AVAudioPlayer and media remote commands. |
| Progress | Actual study time, streaks, recall outcomes, lesson progress, manual problem accuracy, contest history, rating log and revision scheduling. |
| Data | Offline application shell and bundled content, saved library, manual revision-checked cloud sync, JSON backup/restore, CSV exports, Markdown export and printable PDF notes. |

## Project layout

```text
ios/                    SwiftUI app, WKWebView bridge and shared Xcode scheme
  Nexus/                Keychain, notifications, native audio, export and identity
  NEXUS.xcodeproj/      Open this project on macOS
web/                    Embedded and browser interfaces, content, original artwork
backend/                FastAPI application, model adapters, APNs dispatch
  migrations/           Ordered SQLite/PostgreSQL migrations
  content.json          Example of a separately deliverable content update
tests/                  Engine, API, browser and PostgreSQL integration tests
tools/                  Artwork generation and source distribution packaging
docs/                   Installation and deployment instructions
.github/workflows/      macOS simulator build and launch workflow
```

The Swift target bundles the same interface tested in Chromium. Native code handles iOS permissions, media playback, the Keychain, Apple identity, PDF generation and the system browser. Local study state uses a versioned snapshot, with an additional protected file in the native app. The backend scopes database access to the authenticated learner. SQLite supports local setup and PostgreSQL supports deployment.

## Install and deploy

- [iPhone installation and signing](docs/INSTALL_IOS.md)
- [Backend, model providers, PostgreSQL, Apple services and content updates](docs/DEPLOYMENT.md)
- [Implementation status and verification boundaries](DEVELOPMENT_PROGRESS.md)

## Tests

```sh
python -m unittest discover -s tests -p "test_*.py"
node --test tests/engine.test.cjs
node tests/browser.cjs
python tests/postgres.py --bin /path/to/postgresql/bin
```

The browser test needs Node 22+ and Chrome or Edge. Set `CHROME` to a Chromium executable when autodetection does not find it. It creates a temporary profile, database and local HTTP server. The PostgreSQL test initializes a disposable cluster on loopback. Install the backend requirements to include Apple signature tests. See the progress record for the exact checks run.

## Data ownership

Local JSON backups and Markdown/CSV exports contain readable learner data. Choose where to save or share them. Cloud upload is an explicit Profile action and can replace an earlier cloud copy. A stale revision is rejected. Export your local workspace before resolving a conflict. Audio files stay on the importing device. Local notifications follow device permissions and OS scheduling. Hosted mentor prompts are transmitted only when requested.

## Content and attribution

Explanations, exercises and illustrations are authored for this app. The technology guides link to their reference sites, with the review date displayed in the reader. Practice problems open on the publisher’s site. The external judge controls grading and editorial access. The ML labs include exercises using the iris and handwritten-digits datasets obtainable through scikit-learn. Example fragments sometimes assume variables or imports defined by the surrounding exercise. [scikit-learn datasets](https://scikit-learn.org/stable/datasets/toy_dataset.html)
