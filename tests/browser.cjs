// Real browser integration test. All study data lives in a temporary profile and database.
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "nexus-browser-"));
const exe =
  process.env.CHROME ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => fs.existsSync(p));
const delay = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function until(fn, why) {
  for (let i = 0; i < 120; i++) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {}
    await delay(80);
  }
  throw Error("Timed out: " + why);
}
(async () => {
  let chrome, server, ws;
  const errors = [],
    pending = new Map();
  let seq = 0;
  try {
    assert.ok(exe, "Set CHROME to an installed Chromium browser.");
    const port = await new Promise((resolve) => {
      const s = require("node:net").createServer();
      s.listen(0, "127.0.0.1", () => {
        const p = s.address().port;
        s.close(() => resolve(p));
      });
    });
    const url = "http://127.0.0.1:" + port;
    server = spawn(
      process.env.PYTHON || "python",
      [
        "-m",
        "uvicorn",
        "backend.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        env: {
          ...process.env,
          NEXUS_DB: path.join(temporary, "test.sqlite3"),
          DATABASE_URL: "",
          NEXUS_ORIGIN: "",
          LLM_BASE_URL: "",
        },
        stdio: "ignore",
        windowsHide: true,
      },
    );
    await until(
      () => fetch(url + "/api/health").then((r) => r.ok),
      "test server",
    );
    chrome = spawn(
      exe,
      [
        "--headless=new",
        "--disable-gpu",
        "--disable-extensions",
        "--no-first-run",
        "--remote-debugging-port=0",
        "--user-data-dir=" + temporary,
        "about:blank",
      ],
      { stdio: "ignore", windowsHide: true },
    );
    const cport = await until(
      () =>
        fs
          .readFileSync(path.join(temporary, "DevToolsActivePort"), "utf8")
          .split("\n")[0],
      "Chrome DevTools port",
    );
    const tabs = await (
      await fetch("http://127.0.0.1:" + cport + "/json/list")
    ).json();
    ws = new WebSocket(
      tabs.find((t) => t.type === "page").webSocketDebuggerUrl,
    );
    await new Promise((res, rej) => {
      ws.onopen = res;
      ws.onerror = rej;
    });
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.method === "Runtime.exceptionThrown")
        errors.push(
          d.params.exceptionDetails.exception?.description ||
            d.params.exceptionDetails.text,
        );
      if (d.id && pending.has(d.id)) {
        const [ok, fail] = pending.get(d.id);
        pending.delete(d.id);
        d.error ? fail(Error(d.error.message)) : ok(d.result);
      }
    };
    const cdp = (method, params = {}) =>
      new Promise((ok, fail) => {
        const id = ++seq;
        pending.set(id, [ok, fail]);
        ws.send(JSON.stringify({ id, method, params }));
      });
    const run = async (expression) => {
      const r = await cdp("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (r.exceptionDetails)
        throw Error(
          r.exceptionDetails.exception?.description || r.exceptionDetails.text,
        );
      return r.result.value;
    };
    const click = (selector) =>
      run(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const visible = (selector) =>
      until(
        () => run(`!!document.querySelector(${JSON.stringify(selector)})`),
        selector,
      );
    const navigate = async (hash) => {
      await run(`location.hash=${JSON.stringify(hash)}`);
      await until(
        () => run(`page===${JSON.stringify(hash.split("/")[0])}`),
        hash,
      );
    };
    await cdp("Runtime.enable");
    await cdp("Page.enable");
    await cdp("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp("Page.navigate", { url });
    await visible(".hero");
    if (process.env.NEXUS_SCREENSHOT) {
      const img = await cdp("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(
        process.env.NEXUS_SCREENSHOT,
        Buffer.from(img.data, "base64"),
      );
    }
    await click(".hero .primary");
    await visible(".prose");
    await click('[data-act="answer"]');
    await click('[data-act="complete"]');
    assert.equal(await run("state.done.length"), 1);
    await navigate("notes");
    await click('[data-act="newNote"]');
    await run(
      `document.querySelector('[name=title]').value='Trace notes';document.querySelector('[name=body]').value='**Invariant**';document.querySelector('form').requestSubmit()`,
    );
    await until(() => run("state.notes.length===1"), "save note");
    await cdp("Page.reload");
    await visible("#filtered .row");
    assert.equal(await run("state.notes[0].title"), "Trace notes");
    await navigate("timer");
    await click('[data-act="timerToggle"]');
    await delay(1100);
    await cdp("Page.reload");
    await visible("[data-clock]");
    assert.ok(await run("state.timer.start"));
    await click('[data-act="finish"]');
    assert.equal(await run("state.sessions.length"), 1);
    await navigate("tasks");
    await click('[data-act="newTask"]');
    await run(
      `document.querySelector('[name=title]').value='Solve a problem';document.querySelector('[name=repeat]').value='Daily';document.querySelector('form').requestSubmit()`,
    );
    await visible(".taskrow");
    await click('[data-act="taskDone"]');
    assert.equal(await run("state.tasks.length"), 2);
    await navigate("problem/0");
    await run(
      `document.querySelector('[name=result]').value='Needs reattempt';document.querySelector('form').requestSubmit()`,
    );
    assert.equal(await run("state.attempts.length"), 1);
    assert.equal(await run("state.tasks.length"), 3);
    await navigate("tech");
    await run(
      `const f=document.querySelector('[data-filter]');f.value='NumPy';f.dispatchEvent(new Event('input',{bubbles:true}))`,
    );
    assert.equal(
      await run("document.querySelectorAll('#filtered .row').length"),
      1,
    );
    await click("#filtered .row");
    await visible("[data-act=saveLesson]");
    await click("[data-act=saveLesson]");
    await navigate("mentor");
    await click("[data-act=offlineHint]");
    assert.equal(await run("state.chats[0].role"), "guide");
    await navigate("profile");
    await click("[data-act=auth][data-id=register]");
    await run(
      `document.querySelector('[name=email]').value='student@example.org';document.querySelector('[name=password]').value='unique-study-password';document.querySelector('dialog form').requestSubmit()`,
    );
    await visible("[data-act=push]");
    await click("[data-act=push]");
    await click("[data-act=confirmPush]");
    await until(() => run("syncVersion===1"), "upload cloud state");
    await run("document.querySelector('[data-form=preferences] [name=name]').value='Temporary edit';document.querySelector('[data-form=preferences]').requestSubmit()");
    await click("[data-act=pull]");
    await click("[data-act=confirmPull]");
    await until(() => run("state.profile.name==='Learner'"), "restore cloud state");
    await run("const backupInput=document.querySelector('#restore-file');const backupData=new DataTransfer();const snapshot=JSON.parse(JSON.stringify(state));snapshot.profile.name='Restored learner';backupData.items.add(new File([JSON.stringify(snapshot)],'backup.json',{type:'application/json'}));backupInput.files=backupData.files;backupInput.dispatchEvent(new Event('change',{bubbles:true}))");
    await visible("[data-act=confirmRestore]");
    await click("[data-act=confirmRestore]");
    await until(() => run("state.profile.name==='Restored learner'"), "restore JSON file");
    await click("[data-act=refreshContent]");
    await until(
      () => run("!!resolveLesson('cp-binary-lifting')"),
      "new content",
    );
    await navigate("home");
    await click("[data-act=onboard]");
    await run(
      "document.querySelector('[name=name]').value='Ada';document.querySelector('dialog form').requestSubmit()",
    );
    assert.equal(await run("state.profile.onboarded"), true);
    await navigate("course/lang");
    await run(
      "const sel=document.querySelector('[data-change=language]');sel.value='Rust';sel.dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await click("[data-act=lesson][data-id=day-5-75]");
    await visible(".prose");
    assert.ok(
      (await run("document.querySelector('.prose').innerText")).includes(
        "Mini project",
      ),
    );
    await navigate("doc/4");
    await click("[data-act=studyDoc]");
    assert.ok(await run("state.events.some(e=>e.type==='guide-studied')"));
    await navigate("music");
    await click("[data-act=playlist]");
    await run(
      "document.querySelector('dialog [name=name]').value='Study mix';document.querySelector('dialog form').requestSubmit()",
    );
    await visible("#track-file");
    const wav = Buffer.alloc(44 + 8000);
    wav.write("RIFF");
    wav.writeUInt32LE(8036, 4);
    wav.write("WAVE", 8);
    wav.write("fmt ", 12);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(8000, 40);
    wav.fill(128, 44);
    await run(
      "const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(" +
        JSON.stringify(wav.toString("base64")) +
        "),c=>c.charCodeAt(0))],'study-test.wav',{type:'audio/wav'}));document.querySelector('#track-file').files=dt.files;document.querySelector('#track-file').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await visible("[data-act=playTrack]");
    await cdp("Page.reload");
    await visible("[data-act=playTrack]");
    assert.equal(await run("tracks[0].playlist"), "Study mix");
    await cdp("Runtime.evaluate", {
      expression: "document.querySelector('[data-act=playTrack]').click()",
      userGesture: true,
    });
    await until(
      () => run("audio.readyState>=2 && audio.duration>0"),
      "audio decoding",
    );
    await navigate("tasks");
    await click("[data-act=reminder]");
    await run(
      "document.querySelector('[name=title]').value='Review arrays';document.querySelector('[name=time]').value=dateKey(offsetDay(1))+'T18:00';document.querySelector('dialog form').requestSubmit()",
    );
    await until(() => run("state.reminders.length===1"), "reminder scheduling");
    await navigate("profile");
    await run(
      "document.querySelector('[name=theme]').value='light';document.querySelector('[data-form=preferences]').requestSubmit()",
    );
    assert.equal(await run("document.documentElement.dataset.theme"), "light");
    await cdp("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    for (const hash of [
      "home",
      "learn",
      "course/lang",
      "lesson/day-3-71",
      "tech",
      "doc/2",
      "mentor",
      "profile",
      "practice",
      "problem/1",
      "analytics",
      "notes",
      "tasks",
      "search",
      "timer",
      "music",
    ]) {
      await navigate(hash);
      assert.ok(
        await run("document.documentElement.scrollWidth<=innerWidth+1"),
        "Overflow on " + hash,
      );
    }
    await run("navigator.serviceWorker.ready.then(()=>true)");
    await until(
      () => run("!!navigator.serviceWorker.controller"),
      "offline controller",
    );
    await cdp("Network.enable");
    await cdp("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await cdp("Page.reload");
    await visible("#track-file");
    await navigate("lesson/cp-0");
    await visible(".prose");
    assert.deepEqual(errors, []);
    console.log(
      "PASS • desktop and iPhone layouts, lesson recall, persisted notes, timer recovery, recurring tasks, manual attempts, document search, plan creation, guide progress, audio import and decoding, reminders, light theme, offline hints, account and cloud backup, content updates, offline reload.",
    );
  } finally {
    ws?.close();
    chrome?.kill();
    server?.kill();
    await delay(500);
    if (
      path.dirname(temporary) === os.tmpdir() &&
      path.basename(temporary).startsWith("nexus-browser-")
    ) {
      try {
        fs.rmSync(temporary, {
          recursive: true,
          force: true,
          maxRetries: 3,
          retryDelay: 100,
        });
      } catch {}
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
