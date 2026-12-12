let mentorMode = modes[0],
  sending = false,
  trackId = "",
  trackURL = "",
  tracks = [],
  audioDB,
  nowPlaying = false;
const audio = $("#audio");
function mentor() {
  return (
    head(
      "NEXUS Mentor",
      "A personal tutor for algorithms, programming, and machine learning.",
    ) +
    `<section class="panel">${sectionHead("Mentor studio")}${field("Teaching mode", select("mode", modes, mentorMode).replace("<select", '<select id="mentor-mode"'))}<div class="chatlog">${state.chats.map((m) => `<div class="bubble ${m.role === "user" ? "user" : ""}"><b>${m.role === "user" ? "You" : m.role === "guide" ? "Offline practice guide" : "NEXUS Mentor"}</b>${esc(m.text)}</div>`).join("") || empty("Choose a teaching mode and ask a question. The connected mentor uses your recent learning results. An offline guide can coach you through the bundled lessons.")}</div>${form("chat", field("Your message", area("message", sessionStorage.getItem("nexus.mentor-draft") || "", 'required maxlength="8000" placeholder="Ask about a concept or paste your code…"')) + `<div class="tools">${submit(sending ? "Waiting…" : "Send to mentor")}${button("Offline practice hint", "offlineHint", "", "secondary", "bolt").replace("<button", '<button type="button"')}</div>`)}</section>`
  );
}
handlers.offlineHint = () => {
  let l = resolveLesson(state.lastLesson) || nextLesson("cp");
  state.chats.push({
    role: "guide",
    text:
      l.title +
      "\n\n" +
      l.body +
      "\n\nTry this: " +
      l.exercise +
      "\n\n" +
      l.question,
  });
  save();
  render();
};
forms.chat = async (d) => {
  if (sending) return;
  mentorMode = $("#mentor-mode").value;
  const text = d.message.trim();
  if (!text) return;
  const metrics = {
    goal: state.profile.goal,
    level: state.profile.level,
    lessons: state.done.length,
    recentAttempts: state.attempts
      .slice(-6)
      .map((a) => ({ topic: practiceProblems[a.id]?.[1], result: a.result })),
    weak: Object.entries(state.reviews)
      .filter(([, r]) => r.wrong > 0)
      .slice(-8)
      .map(([id]) => resolveLesson(id)?.title),
    focusMinutes: Math.floor(focusSeconds() / 60),
  };
  sending = true;
  try {
    const res = await api("mentor", "POST", {
      mode: mentorMode,
      messages: [
        ...state.chats.filter((x) => x.role !== "guide").slice(-8),
        { role: "user", text },
      ].map((m) => ({ role: m.role, text: m.text.slice(-8000) })),
      context: metrics,
    });
    sessionStorage.removeItem("nexus.mentor-draft");
    state.chats.push(
      { role: "user", text },
      { role: "assistant", text: res.reply },
    );
    save();
  } finally {
    sending = false;
  }
  if (page === "mentor") {
    render();
    $(".chatlog")?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }
};
handlers.onboard = () =>
  modal(
    "Build your study plan",
    form(
      "onboard",
      field(
        "What should we call you?",
        input(
          "name",
          state.profile.name === "Learner" ? "" : state.profile.name,
          "text",
          'required maxlength="40"',
        ),
      ) +
        field(
          "Learning path",
          select(
            "path",
            Object.values(courses).map((c) => c.title),
            courses[state.profile.path || "cp"]?.title,
          ),
        ) +
        field(
          "Experience",
          select(
            "level",
            ["Beginner", "Intermediate", "Advanced"],
            state.profile.level,
          ),
        ) +
        field(
          "Minutes available each day",
          input(
            "goal",
            state.profile.goal,
            "number",
            'min="1" max="1440" required',
          ),
        ) +
        submit("Create my plan"),
    ),
  );
forms.onboard = (d) => {
  const path =
    Object.keys(courses).find((k) => courses[k].title === d.path) || "cp";
  Object.assign(state.profile, {
    name: d.name.trim() || "Learner",
    goal: +d.goal,
    level: d.level,
    path,
    onboarded: true,
  });
  const l = adaptiveLesson();
  state.tasks.push({
    id: uid(),
    title: "Study " + l.title,
    topic: l.title,
    due: dateKey(),
    repeat: "Once",
    priority: "Normal",
    done: false,
  });
  state.lastLesson = l.id;
  save();
  closeModal();
  render();
  toast("Your study plan is ready.");
};
handlers.dailyAdvice = async () => {
  if (!account)
    return modal(
      "Connect NEXUS Mentor",
      empty(
        "Sign in to request personalized recommendations from your configured AI provider.",
      ) + button("Open profile", "go", "profile", "primary"),
    );
  toast("Asking NEXUS Mentor…");
  const l = adaptiveLesson();
  const r = await api("mentor", "POST", {
    mode: "Create my study plan",
    messages: [
      {
        role: "user",
        text: "Give me one specific study recommendation for today in under 65 words.",
      },
    ],
    context: {
      goalMinutes: state.profile.goal,
      level: state.profile.level,
      next: l.title,
      focusMinutes: Math.floor(focusSeconds(dateKey()) / 60),
      completed: state.done.length,
      missedRecalls: state.reviews[l.id]?.wrong || 0,
    },
  });
  state.profile.adviceDay = dateKey();
  state.profile.advice = r.reply;
  save();
  render();
};
handlers.remediate = (id) => {
  const l = resolveLesson(id);
  go("mentor");
  mentorMode = "Teach me";
  sessionStorage.setItem(
    "nexus.mentor-draft",
    "I missed the recall check on " +
      l.title +
      ". Give me one simpler example and a similar exercise. Begin with a hint.",
  );
};
function analytics() {
  const solved = state.attempts.filter((a) => a.result === "Solved manually"),
    reviews = Object.values(state.reviews),
    right = reviews.reduce((n, r) => n + r.right, 0),
    wrong = reviews.reduce((n, r) => n + r.wrong, 0);
  return (
    head(
      "Learning analytics",
      "Recorded activity and recall outcomes from this workspace.",
    ) +
    `<div class="split"><section class="panel">${sectionHead("Study activity")}<div class="tools">${[7, 30].map((n) => button("Last " + n + " days", "period", n, period === n ? "primary" : "secondary")).join("")}</div>${activityChart(period)}</section><section class="panel">${sectionHead("Practice outcomes")}<p>${solved.length} solved attempts / ${state.attempts.length} logged · ${state.attempts.length ? Math.round((100 * solved.length) / state.attempts.length) + "%" : "—"}</p><p>${right} correct / ${right + wrong} recall checks</p><p>${streak()} consecutive study days</p>${progress(right, Math.max(1, right + wrong))}</section></div><section class="panel">${sectionHead("Learning path progress")}${Object.keys(courses).map(courseCard).join("")}</section><section class="panel">${sectionHead("Technology progress")}<p>${new Set(state.events.filter((e) => e.type === "guide-studied").map((e) => e.id)).size} / ${docs.length} guides marked studied</p>${progress(new Set(state.events.filter((e) => e.type === "guide-studied").map((e) => e.id)).size, docs.length)}</section><section class="panel">${sectionHead("Topics to revisit")}${
      Object.entries(state.reviews)
        .filter(([, r]) => r.wrong > 0)
        .sort((a, b) => b[1].wrong - a[1].wrong)
        .map(([id, r]) =>
          row(
            resolveLesson(id)?.title || id,
            r.wrong + " missed · next review " + dateFmt(r.due),
            "lesson",
            id,
            "reset",
            "amber",
          ),
        )
        .join("") || empty("Missed quiz questions will appear here.")
    }</section><div class="split"><section class="panel">${sectionHead("Rating log", "rating", "Log rating")}${
      state.ratings
        .slice(-12)
        .reverse()
        .map(
          (r) =>
            `<p>${esc(r.platform)} · ${r.rating} <small>${dateFmt(r.at)}</small></p>`,
        )
        .join("") || empty("Record a published contest rating manually.")
    }</section><section class="panel">${sectionHead("Contest history")}${
      state.contests
        .slice(-10)
        .reverse()
        .map((c) => {
          const a = state.attempts.filter(
            (x) =>
              x.at >= c.at &&
              x.at <= c.at + c.duration * 60000 &&
              c.problems.includes(x.id),
          );
          return `<p>${esc(c.name)} · ${dateFmt(c.at)}<br><small>${a.filter((x) => x.result === "Solved manually").length} solved attempts / ${a.length} logged</small></p>`;
        })
        .join("") || empty("Complete a timed practice set to see its results.")
    }</section></div>`
  );
}
handlers.pushReminder = () =>
  modal(
    "Daily push reminder",
    form(
      "pushReminder",
      field("Local study time", input("time", "18:00", "time", "required")) +
        submit("Enable daily reminder"),
    ) + button("Disable on all devices", "disablePush", "", "secondary"),
  );
forms.pushReminder = async (d) => {
  await nativeCall("push", { time: d.time });
  closeModal();
  toast("Daily push reminder enabled.");
};
handlers.disablePush = async () => {
  await api("push", "DELETE");
  closeModal();
  toast("Cloud reminders disabled.");
};
handlers.period = (id) => {
  period = Number(id);
  render();
};
handlers.rating = () =>
  modal(
    "Record published rating",
    form(
      "rating",
      field(
        "Platform",
        select("platform", ["Codeforces", "AtCoder", "Other"]),
      ) +
        field(
          "Rating",
          input("rating", "", "number", 'min="-1000" max="10000" required'),
        ) +
        submit("Record"),
    ),
  );
forms.rating = (d) => {
  state.ratings.push({
    at: Date.now(),
    rating: +d.rating,
    platform: d.platform,
  });
  save();
  closeModal();
  render();
};
function savedItem(id) {
  if (id.startsWith("doc-") && docs[id.slice(4)])
    return row(
      docs[id.slice(4)][0],
      "Technology guide",
      "doc",
      id.slice(4),
      "layers",
      "blue",
    );
  if (id.startsWith("p-") && practiceProblems[id.slice(2)])
    return row(
      practiceProblems[id.slice(2)][0],
      "Practice problem",
      "problem",
      id.slice(2),
      "code",
      "violet",
    );
  const l = resolveLesson(id);
  return l ? row(l.title, l.chapter, "lesson", id) : "";
}
function profile() {
  return (
    head(
      "Your profile",
      "Personalize your academy and manage your learning data.",
    ) +
    `<div class="split"><section class="panel">${sectionHead("Learning preferences", "onboard", "Plan setup")}${form("preferences", field("Display name", input("name", state.profile.name, "text", 'required maxlength="40"')) + field("Daily focus goal (minutes)", input("goal", state.profile.goal, "number", 'required min="1" max="1440"')) + field("Experience level", select("level", ["Beginner", "Intermediate", "Advanced"], state.profile.level)) + field("Appearance", select("theme", ["dark", "light", "system"], state.profile.theme)) + submit("Save preferences"))}</section><section class="panel">${sectionHead("Cloud account")}<p class="caption">${account ? "Signed in as " + esc(account.name) : "Local workspace · Sign in to use the configured AI provider and sync your study data."}</p><div class="tools">${account ? button("Upload changes", "push") + button("Restore cloud copy", "pull") + button("Sign out", "logout") + button("Delete cloud account", "deleteAccount", "", "danger") + (native() ? button("Daily push reminder", "pushReminder") : "") : button("Sign in", "auth", "login") + button("Create account", "auth", "register") + (native() ? button("Sign in with Apple", "apple") : "")}</div>${sectionHead("Learning tools")}${row("Learning analytics", "Activity and recall outcomes", "go", "analytics", "chart")}${row("Practice arena", "Contests and manual submissions", "go", "practice", "trophy", "amber")}</section></div><section class="panel">${sectionHead("Study workspace")}<div class="tools">${navGroups[1][1].map(([id, t, ic]) => button(t, "go", id, "secondary", ic)).join("")}</div></section><section class="panel">${sectionHead("Offline library & bookmarks")}${[...new Set([...state.saved, ...state.marks])].map(savedItem).join("") || empty("Saved lessons, guides, and practice bookmarks appear here.")}</section><section class="panel">${sectionHead("Data & privacy")}<p class="caption">Cloud sync includes notes, practice history, and mentor conversations. Imported audio stays on this device. Mentor requests send your message and recent study metrics to the configured provider.</p><div class="tools">${localStorage.getItem("nexus.recovery.v1") ? button("Export unreadable snapshot", "recovery") : ""}${button("Backup JSON", "backup")}${button("Restore backup", "restore")}${button("Progress CSV", "csv")}${button("Schedule CSV", "scheduleCSV")}${button("Refresh curriculum", "refreshContent")}${button("Erase local data", "erase", "", "danger")}</div><input hidden type="file" id="restore-file" accept=".json,application/json"></section>`
  );
}
function authDialog(mode) {
  modal(
    mode === "register" ? "Create account" : "Sign in",
    form(
      "auth",
      input("mode", mode, "hidden") +
        field(
          "Email",
          input(
            "email",
            "",
            "email",
            'required maxlength="254" autocomplete="email"',
          ),
        ) +
        field(
          "Password",
          input(
            "password",
            "",
            "password",
            `required minlength="12" maxlength="128" autocomplete="${mode === "register" ? "new-password" : "current-password"}"`,
          ),
        ) +
        submit(mode === "register" ? "Create account" : "Sign in"),
    ),
  );
}
forms.preferences = (d) => {
  state.profile = {
    ...state.profile,
    name: d.name.trim() || "Learner",
    goal: +d.goal,
    theme: d.theme,
    level: d.level,
  };
  save();
  render();
  toast("Preferences saved.");
};
async function accountInfo() {
  try {
    account = await api("me");
    const seen = localStorage.getItem("nexus.sync." + account.id);
    syncVersion = seen !== null ? Number(seen) : 0;
  } catch {
    account = null;
    syncVersion = null;
  }
  if (page === "profile") render();
}
forms.auth = async (d) => {
  await api(d.mode, "POST", { email: d.email, password: d.password });
  closeModal();
  await accountInfo();
  toast("Signed in.");
};
function exportCSV(name, rows) {
  const q = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+\-@\t\r]/, (x) => "'" + x)
      .replace(/"/g, '""') +
    '"';
  return exportFile(
    name,
    "\uFEFF" + rows.map((r) => r.map(q).join(",")).join("\r\n"),
    "text/csv",
  );
}
let pendingRestore = null;
async function restoreWorkspace(snapshot) {
  const restored = validateState(snapshot);
  if (native()) await nativeCall("clearReminders");
  for (const reminder of restored.reminders) {
    reminder.native = false;
    let when = new Date(reminder.time);
    if (when <= new Date() && reminder.repeat === "Once") {
      reminder.fired = true;
      continue;
    }
    while (when <= new Date()) {
      when.setDate(when.getDate() + (reminder.repeat === "Weekly" ? 7 : 1));
    }
    reminder.time = dateKey(when) + "T" + when.toTimeString().slice(0, 5);
    if (native()) {
      try {
        await nativeCall("reminder", { ...reminder, at: when.valueOf() / 1000 });
        reminder.native = true;
      } catch {
        // The restored schedule remains usable as an in-app reminder.
      }
    }
  }
  state = restored;
  save();
}
Object.assign(handlers, {
  auth: authDialog,
  apple: async () => {
    await nativeCall("apple");
    await accountInfo();
  },
  logout: async () => {
    await api("logout", "POST", {});
    await accountInfo();
    toast("Signed out.");
  },
  push: () =>
    modal(
      "Upload this workspace?",
      empty(
        "This replaces the current cloud copy. A conflicting revision will be rejected.",
      ) + button("Upload workspace", "confirmPush", "", "primary"),
    ),
  confirmPush: async () => {
    const r = await api("sync", "PUT", { revision: syncVersion, state });
    syncVersion = r.revision;
    localStorage.setItem("nexus.sync." + account.id, String(r.revision));
    closeModal();
    toast("Cloud copy saved.");
  },
  pull: () =>
    modal(
      "Restore cloud workspace?",
      empty(
        "This replaces the local learning data. Export a backup first if you want to keep it.",
      ) + button("Restore cloud copy", "confirmPull", "", "primary"),
    ),
  confirmPull: async () => {
    const r = await api("sync");
    if (!r.state) throw Error("This account has no cloud backup.");
    await restoreWorkspace(r.state);
    syncVersion = r.revision;
    localStorage.setItem("nexus.sync." + account.id, String(r.revision));
    save();
    closeModal();
    render();
  },
  deleteAccount: () =>
    modal(
      "Delete cloud account?",
      empty(
        "The account, its sessions, and its cloud copy will be permanently deleted.",
      ) + button("Delete cloud account", "confirmAccount", "", "danger"),
    ),
  confirmAccount: async () => {
    const r = await api("me", "DELETE");
    closeModal();
    await accountInfo();
    if (r.manualAppleRevocation)
      modal(
        "Account deleted",
        empty(
          "Apple could not be reached for token revocation. Remove NEXUS from your Sign in with Apple settings.",
        ) +
          button(
            "Apple instructions",
            "external",
            "https://support.apple.com/en-us/102571",
          ),
      );
  },
  recovery: () =>
    exportFile(
      "nexus-recovery.json",
      localStorage.getItem("nexus.recovery.v1") || "",
      "application/json",
    ),
  backup: () =>
    exportFile(
      "nexus-backup.json",
      JSON.stringify(state, null, 2),
      "application/json",
    ),
  restore: () => $("#restore-file").click(),
  confirmRestore: async () => {
    if (!pendingRestore) return;
    await restoreWorkspace(pendingRestore);
    pendingRestore = null;
    save();
    closeModal();
    render();
    toast("Backup restored.");
  },
  csv: () =>
    exportCSV("nexus-progress.csv", [
      ["Event", "Topic", "Date", "Value"],
      ...state.events.map((x) => [
        x.type,
        x.id,
        new Date(x.at).toISOString(),
        "",
      ]),
      ...state.sessions.map((x) => [
        "session",
        x.mode,
        new Date(x.at).toISOString(),
        x.secs,
      ]),
      ...state.attempts.map((x) => [
        x.result,
        practiceProblems[x.id][0],
        new Date(x.at).toISOString(),
        x.minutes,
      ]),
    ]),
  scheduleCSV: () =>
    exportCSV("nexus-schedule.csv", [
      ["Title", "Due", "Repeat", "Status"],
      ...state.tasks.map((t) => [
        t.title,
        t.due,
        t.repeat,
        t.done ? "Done" : "Open",
      ]),
      ...state.reminders.map((r) => [r.title, r.time, r.repeat, "Reminder"]),
    ]),
  erase: () =>
    modal(
      "Erase this device’s workspace?",
      empty("This permanently removes local study data and imported music.") +
        button("Erase local data", "confirmErase", "", "danger"),
    ),
  confirmErase: async () => {
    if (native()) await nativeCall("clearReminders");
    if (native()) await nativeMusic("clear");
    else await musicStore("readwrite", (s) => s.clear());
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    trackId = "";
    tracks = [];
    if (trackURL) URL.revokeObjectURL(trackURL);
    for (const k of Object.keys(localStorage))
      if (
        k.startsWith("nexus.sync.") ||
        k === "nexus.content.v1" ||
        k === "nexus.recovery.v1"
      )
        localStorage.removeItem(k);
    sessionStorage.removeItem("nexus.mentor-draft");
    state = fresh();
    save();
    closeModal();
    go("home");
    toast("Local workspace erased.");
  },
});
document.addEventListener("change", async (e) => {
  try {
    if (e.target.id === "restore-file") {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 4e6) throw Error("Backup exceeds 4 MB.");
      pendingRestore = validateState(JSON.parse(await f.text()));
      modal(
        "Replace local data?",
        empty(
          "This backup contains " +
            pendingRestore.done.length +
            " completed lessons and " +
            pendingRestore.notes.length +
            " notes.",
        ) + button("Restore backup", "confirmRestore", "", "primary"),
      );
    }
    if (e.target.id === "mentor-mode") mentorMode = e.target.value;
    if (e.target.id === "track-file") await importAudio(e.target.files);
    if (e.target.id === "playlist") {
      state.music.playlist = e.target.value;
      save();
      render();
    }
    if (e.target.id === "volume") {
      if (native())
        await nativeMusic("volume", { volume: Number(e.target.value) });
      else audio.volume = Number(e.target.value);
    }
    if (e.target.id === "seek" && native())
      await nativeMusic("seek", { seconds: Number(e.target.value) });
  } catch (err) {
    toast(err.message);
  }
});
function musicStore(mode, action) {
  return new Promise((resolve, reject) => {
    let req = indexedDB.open("nexus-audio", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("tracks", { keyPath: "id" });
    req.onerror = () => reject(Error("Audio storage unavailable."));
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("tracks", mode),
        r = action(tx.objectStore("tracks"));
      tx.oncomplete = () => {
        db.close();
        resolve(r.result);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(Error("Audio file could not be stored. Check available space."));
      };
    };
  });
}
const playlists = () => [
  ...new Set([
    "Deep focus",
    "Lo-fi",
    "Classical",
    "Ambient",
    "Rain sounds",
    "White noise",
    state.music.playlist,
    ...(state.music.playlists || []),
    ...tracks.map((t) => t.playlist),
  ]),
];
let nativeAudio = { time: 0, duration: 0, volume: 1 };
async function nativeMusic(command, details = {}) {
  const s = await nativeCall("music", { ...state.music, command, ...details });
  const changed = s.playing !== nowPlaying || s.current !== trackId;
  tracks = s.tracks;
  trackId = s.current;
  nowPlaying = s.playing;
  nativeAudio = s;
  if (page === "music" && (changed || command !== "status")) render();
  const seek = $("#seek");
  if (seek) {
    seek.max = s.duration;
    seek.value = s.time;
  }
}
async function loadTracks() {
  if (native()) {
    await nativeMusic("status");
    if (page === "music") render();
    return;
  }
  tracks = await musicStore("readonly", (s) => s.getAll());
  if (page === "music") render();
}
async function importAudio(files) {
  for (const f of files) {
    if (
      !f.type.startsWith("audio/") &&
      !/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name)
    )
      throw Error("Choose an audio file.");
    await musicStore("readwrite", (s) =>
      s.put({
        id: uid(),
        name: f.name,
        playlist: state.music.playlist,
        blob: f,
      }),
    );
  }
  await loadTracks();
  toast("Audio imported.");
}
async function playTrack(id) {
  if (native()) return nativeMusic("play", { id });
  const t = tracks.find((t) => t.id === id);
  if (!t) return;
  if (id === trackId && !audio.paused) {
    audio.pause();
    render();
    return;
  }
  if (id !== trackId) {
    if (trackURL) URL.revokeObjectURL(trackURL);
    trackURL = URL.createObjectURL(t.blob);
    audio.src = trackURL;
    trackId = id;
  }
  await audio.play();
  if ("mediaSession" in navigator)
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.name,
      album: t.playlist,
    });
  render();
}
function skip(dir = 1) {
  if (native()) return nativeMusic("skip", { direction: dir });
  const list = tracks.filter((t) => t.playlist === state.music.playlist);
  if (!list.length) return;
  let i = list.findIndex((t) => t.id === trackId),
    next =
      state.music.shuffle && list.length > 1
        ? (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
        : (i + dir + list.length) % list.length;
  return playTrack(list[next].id);
}
function music() {
  const list = tracks.filter((t) => t.playlist === state.music.playlist),
    current = tracks.find((t) => t.id === trackId);
  return (
    head(
      "Music player",
      "Study with audio imported from your own files.",
      button("Import audio", "importAudio", "", "primary", "plus"),
    ) +
    `<section class="panel">${field("Playlist", `<select id="playlist">${opts(playlists(), state.music.playlist)}</select>`)}<div class="tools">${button("New playlist", "playlist")}${button("Shuffle " + (state.music.shuffle ? "on" : "off"), "audioSetting", "shuffle")}${button("Repeat " + (state.music.repeat ? "on" : "off"), "audioSetting", "repeat")}</div><input hidden id="track-file" type="file" accept="audio/*,.m4a,.mp3" multiple>${list.map((t) => row(t.name, t.playlist, "playTrack", t.id, t.id === trackId && (native() ? nowPlaying : !audio.paused) ? "pause" : "play", "violet")).join("") || empty("Import audio to build this playlist.")}</section><section class="panel">${sectionHead(current ? current.name : "Playback")}<div class="tools">${button("Previous", "skip", "-1")}${button((native() ? !nowPlaying : audio.paused) ? "Play" : "Pause", "playAudio", "", "secondary", (native() ? !nowPlaying : audio.paused) ? "play" : "pause")}${button("Next", "skip", "1")}</div>${field("Seek", `<input type="range" id="seek" min="0" max="${native() ? nativeAudio.duration : audio.duration || 0}" value="${native() ? nativeAudio.time : audio.currentTime}">`)}${field("Volume", '<input type="range" id="volume" min="0" max="1" step=".05" value="' + (native() ? nativeAudio.volume : audio.volume) + '">')}</section>`
  );
}
Object.assign(handlers, {
  importAudio: () =>
    native() ? nativeMusic("import") : $("#track-file").click(),
  playTrack,
  skip: (id) => skip(Number(id)),
  playAudio: () => (trackId ? playTrack(trackId) : skip()),
  audioSetting: (key) => {
    state.music[key] = !state.music[key];
    audio.loop = !!state.music.repeat;
    save();
    render();
  },
  playlist: () =>
    modal(
      "New playlist",
      form(
        "playlist",
        field("Name", input("name", "", "text", 'required maxlength="80"')) +
          submit("Create"),
      ),
    ),
});
forms.playlist = (d) => {
  const name = d.name.trim();
  if (!name) throw Error("Enter a playlist name.");
  state.music.playlist = name;
  state.music.playlists = [
    ...new Set([...(state.music.playlists || []), name]),
  ];
  save();
  closeModal();
  render();
};
audio.loop = !!state.music.repeat;
audio.addEventListener("ended", () => skip()?.catch((e) => toast(e.message)));
audio.addEventListener("error", () =>
  toast("This audio file could not be played."),
);
audio.addEventListener("timeupdate", () => {
  if ($("#seek")) {
    $("#seek").max = audio.duration || 0;
    $("#seek").value = audio.currentTime;
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "seek" && Number.isFinite(audio.duration))
    audio.currentTime = Number(e.target.value);
});
if ("mediaSession" in navigator)
  for (const [key, fn] of Object.entries({
    play: () => audio.play(),
    pause: () => audio.pause(),
    nexttrack: () => skip(),
    previoustrack: () => skip(-1),
    seekto: (d) => {
      if (Number.isFinite(d.seekTime)) audio.currentTime = d.seekTime;
    },
  })) {
    try {
      navigator.mediaSession.setActionHandler(key, fn);
    } catch {}
  }
function applyPack(pack) {
  if (
    !plain(pack) ||
    pack.version !== 1 ||
    !Array.isArray(pack.lessons) ||
    pack.lessons.length > 500
  )
    throw Error("Invalid curriculum pack.");
  const keys = [
    "id",
    "title",
    "chapter",
    "course",
    "level",
    "body",
    "code",
    "exercise",
    "question",
    "answer",
    "source",
  ];
  for (const l of pack.lessons) {
    if (
      !plain(l) ||
      !keys.every((k) => typeof l[k] === "string" && l[k].length <= 20000) ||
      !["cp", "ml"].includes(l.course) ||
      !new RegExp("^" + l.course + "-[a-z0-9-]+$").test(l.id) ||
      !Array.isArray(l.choices) ||
      !l.choices.every((a) => typeof a === "string") ||
      !l.choices.includes(l.answer) ||
      !cleanURL(l.source)
    )
      throw Error("Invalid curriculum lesson.");
  }
  for (const l of pack.lessons) {
    const i = lessons.findIndex((x) => x.id === l.id);
    if (i < 0) lessons.push(l);
    else lessons[i] = l;
  }
}
handlers.refreshContent = async () => {
  const pack = await api("content");
  applyPack(pack);
  localStorage.setItem("nexus.content.v1", JSON.stringify(pack));
  render();
  toast("Curriculum is up to date.");
};
try {
  const pack = localStorage.getItem("nexus.content.v1");
  if (pack) applyPack(JSON.parse(pack));
} catch {}
window.addEventListener("storage", (e) => {
  if (e.key === storageKey && e.newValue) {
    try {
      state = validateState(JSON.parse(e.newValue));
      if (!$("#dialog").open) render();
    } catch {
      toast("Another tab saved an unreadable workspace.");
    }
  }
});
const studyScreens = {
  timer,
  notes,
  tasks: taskView,
  search: online,
  practice,
  problem,
  mentor,
  analytics,
  profile,
  music,
};
route();
tick();
if (storageIssue) toast(storageIssue);
setInterval(tick, 500);
setInterval(reminderTick, 15000);
setInterval(() => {
  if (native() && page === "music" && !document.hidden)
    nativeMusic("status").catch(() => {});
}, 1500);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    tick();
    reminderTick();
  }
});
loadTracks().catch(() => {});
if (location.protocol !== "file:" || native()) accountInfo();
if ("serviceWorker" in navigator && location.protocol !== "file:" && !native())
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("Offline browser installation is unavailable."));
