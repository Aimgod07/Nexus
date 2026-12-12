const modeLengths = {
  Focus: 50,
  "Short break": 10,
  "Long break": 20,
  "Deep work": 90,
  Custom: 25,
  Stopwatch: 1,
};
const modes = [
  "Teach me",
  "Give me a challenge",
  "Review my code",
  "Explain an algorithm",
  "Debug my solution",
  "Prepare me for contests",
  "Test my knowledge",
  "Create my study plan",
  "Weekly learning report",
];
const submit = (label) =>
  `<button type="submit" class="primary">${esc(label)}</button>`;
const form = (id, body) => `<form data-form="${id}">${body}</form>`;
const input = (name, value = "", type = "text", extra = "") =>
  `<input name="${name}" type="${type}" value="${esc(value)}" ${extra}>`;
const select = (name, values, value) =>
  `<select name="${name}">${opts(values, value)}</select>`;
const area = (name, value = "", extra = "") =>
  `<textarea name="${name}" ${extra}>${esc(value)}</textarea>`;
function timer() {
  return (
    head(
      "Focus timer",
      "Choose a session and keep track of focused study time.",
    ) +
    `<section class="panel timerfull"><div class="tools">${Object.keys(
      modeLengths,
    )
      .map((m) =>
        button(
          m,
          "timerMode",
          m,
          m === state.timer.mode ? "primary" : "secondary",
        ),
      )
      .join(
        "",
      )}</div><div class="timerread" data-clock>${timerDisplay()}</div><p class="caption">${esc(state.timer.mode)}</p><div class="tools">${button(state.timer.start === null ? "Start / resume" : "Pause", "timerToggle", "", "primary", state.timer.start === null ? "play" : "pause")}${button("Finish & log", "finish", "", "secondary", "check")}${button("Reset", "timerReset", "", "secondary", "reset")}</div>${state.timer.mode === "Custom" ? form("duration", field("Minutes", input("minutes", state.timer.length / 60, "number", 'min="1" max="720" required')) + submit("Set duration")) : ""}</section><section class="panel">${sectionHead("Session history")}${
      state.sessions
        .slice(-30)
        .reverse()
        .map((s) =>
          row(
            s.mode,
            Math.floor(s.secs / 60) +
              "m " +
              (s.secs % 60) +
              "s · " +
              dateFmt(s.at),
            "go",
            "analytics",
            "timer",
          ),
        )
        .join("") || empty("Finished sessions appear here.")
    }</section>`
  );
}
function switchMode(mode) {
  state.timer = {
    mode,
    length: modeLengths[mode] * 60,
    elapsed: 0,
    start: null,
  };
  save();
  closeModal();
  render();
}
Object.assign(handlers, {
  timerToggle: () => {
    tick();
    const t = state.timer;
    if (t.start === null) t.start = Date.now();
    else {
      t.elapsed = elapsed();
      t.start = null;
    }
    save();
    render();
  },
  timerMode: (mode) => {
    if (state.timer.start !== null || state.timer.elapsed > 0) {
      modal(
        "Change session?",
        empty(
          "Changing mode discards the current elapsed time. Finish and log it first to keep it.",
        ) + button("Change mode", "switchMode", mode, "primary"),
      );
    } else switchMode(mode);
  },
  switchMode,
  timerReset: () => {
    if (!state.timer.start && !state.timer.elapsed)
      return toast("Timer is ready.");
    modal(
      "Reset this session?",
      empty("Elapsed time for this session will be discarded.") +
        button("Reset session", "confirmReset", "", "danger"),
    );
  },
  confirmReset: () => {
    state.timer.start = null;
    state.timer.elapsed = 0;
    save();
    closeModal();
    render();
  },
  finish: () => {
    if (!elapsed()) return toast("Start a session first.");
    finishTimer();
    render();
    toast("Session logged.");
  },
});
forms.duration = (d) => {
  if (state.timer.start !== null || state.timer.elapsed)
    throw Error("Finish or reset the current session first.");
  state.timer.length = Math.max(1, Math.min(720, +d.minutes)) * 60;
  save();
  render();
};
function tick() {
  const t = state.timer;
  if (t.start !== null && t.mode !== "Stopwatch" && elapsed() >= t.length) {
    const end = t.start + Math.max(0, t.length - t.elapsed) * 1000;
    finishTimer(end);
    render();
    toast(t.mode + " session finished.");
  }
  document
    .querySelectorAll("[data-clock]")
    .forEach((n) => (n.textContent = timerDisplay()));
}
function noteRows() {
  return (
    [...state.notes]
      .sort(
        (a, b) =>
          Number(!!b.pin) - Number(!!a.pin) || (b.at || 0) - (a.at || 0),
      )
      .filter((n) =>
        [n.title, n.body, n.folder, n.tags, n.topic]
          .join(" ")
          .toLowerCase()
          .includes(filter.toLowerCase()),
      )
      .map((n) =>
        row(
          n.title,
          (n.pin ? "Pinned · " : "") +
            [n.folder, n.tags, n.topic].filter(Boolean).join(" · "),
          "editNote",
          n.id,
          "notes",
          "violet",
        ),
      )
      .join("") ||
    empty(
      filter
        ? "No notes match your search."
        : "Capture an explanation, code snippet, or question in your first note.",
    )
  );
}
function notes() {
  return (
    head(
      "Notebook",
      "Keep your ideas, code snippets, and research together.",
      button("New note", "newNote", "", "primary", "plus"),
    ) +
    `<section class="panel"><input data-filter placeholder="Search notes, folders, or tags…" value="${esc(filter)}" aria-label="Search notes"><div id="filtered">${noteRows()}</div></section>`
  );
}
function noteEditor(n = {}) {
  modal(
    n.id ? "Edit note" : "New note",
    form(
      "note",
      input("id", n.id || "", "hidden") +
        field(
          "Title",
          input("title", n.title, "text", 'required maxlength="150"'),
        ) +
        field(
          "Markdown or code",
          area("body", n.body, 'rows="7" required maxlength="40000"'),
        ) +
        field("Folder", input("folder", n.folder || "Study")) +
        field("Tags", input("tags", n.tags)) +
        field("Linked topic", input("topic", n.topic)) +
        `<label><input type="checkbox" style="width:auto" name="pin" ${n.pin ? "checked" : ""}> Pin note</label><div class="tools">${submit("Save note")}</div>`,
    ) +
      (n.id
        ? `<div class="tools">${button("Read", "readNote", n.id)}${button("Markdown", "exportNote", n.id)}${button("PDF", "pdf", n.id)}${button("Delete", "deleteNote", n.id, "danger")}</div>`
        : ""),
  );
}
function markdown(body) {
  return body
    .split(/```/)
    .map((s, i) =>
      i % 2
        ? `<pre><code>${esc(s.replace(/^\w*\n/, "")).replace(/\b(def|return|var|const|let|class|if|while|for|import|from)\b/g, "<b>$1</b>")}</code></pre>`
        : esc(s)
            .replace(/^### (.+)$/gm, "<h3>$1</h3>")
            .replace(/^#{1,2} (.+)$/gm, "<h2>$1</h2>")
            .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
            .replace(/`([^`]+)`/g, "<code>$1</code>"),
    )
    .join("");
}
function taskView() {
  return (
    head(
      "Study planner",
      "Schedule practice, set reminders, and organize your daily goals.",
      button("New task", "newTask", "", "primary", "plus"),
    ) +
    `<section class="panel">${sectionHead("Tasks")}${
      [...state.tasks]
        .sort(
          (a, b) =>
            Number(a.done) - Number(b.done) ||
            String(a.due).localeCompare(String(b.due)),
        )
        .map(
          (t) =>
            `<div class="taskrow">${ib(t.done ? "Mark incomplete" : "Complete task", "taskDone", t.id, t.done ? "check" : "target")}<div class="rowtext"><strong class="${t.done ? "strike" : ""}">${esc(t.title)}</strong><small>${esc([t.due, t.priority, t.repeat, t.topic].filter(Boolean).join(" · "))}</small></div>${ib("Edit task", "editTask", t.id, "settings")}</div>`,
        )
        .join("") || empty("Your scheduled tasks will appear here.")
    }</section><section class="panel">${sectionHead("Reminders", "reminder", "Add reminder")}${state.reminders.map((r) => `<div class="taskrow"><div class="rowtext"><strong>${esc(r.title)}</strong><small>${esc(r.time + " · " + r.repeat + (r.native ? " · iOS notification" : " · in-app reminder"))}</small></div>${ib("Remove reminder", "removeReminder", r.id, "close")}</div>`).join("") || empty("Choose a time for a study or revision reminder.")}</section>`
  );
}
function taskEditor(t = {}) {
  modal(
    t.id ? "Edit task" : "New task",
    form(
      "task",
      input("id", t.id || "", "hidden") +
        field(
          "Task",
          input("title", t.title, "text", 'required maxlength="180"'),
        ) +
        field(
          "Due date",
          input("due", t.due || dateKey(), "date", "required"),
        ) +
        field(
          "Priority",
          select("priority", ["Normal", "High", "Low"], t.priority || "Normal"),
        ) +
        field(
          "Repeat",
          select("repeat", ["Once", "Daily", "Weekly"], t.repeat),
        ) +
        field("Linked lesson or problem", input("topic", t.topic)) +
        submit("Save task"),
    ) + (t.id ? button("Delete task", "deleteTask", t.id, "danger") : ""),
  );
}
Object.assign(handlers, {
  newNote: (topic) => noteEditor({ topic }),
  editNote: (id) => noteEditor(state.notes.find((n) => n.id === id)),
  readNote: (id) => {
    const n = state.notes.find((x) => x.id === id);
    modal(
      n.title,
      `<article class="notepreview">${markdown(n.body)}</article>`,
    );
  },
  exportNote: (id) => {
    const n = state.notes.find((x) => x.id === id);
    return exportFile(
      "nexus-note.md",
      "# " + n.title + "\n\n" + n.body,
      "text/markdown",
    );
  },
  pdf: async (id) => {
    const n = state.notes.find((x) => x.id === id);
    if (native()) await nativeCall("pdf", { title: n.title, body: n.body });
    else {
      closeModal();
      $("#main").innerHTML =
        `<article><h1>${esc(n.title)}</h1><div class="notepreview">${markdown(n.body)}</div></article>`;
      window.print();
      render();
    }
  },
  deleteNote: (id) =>
    modal(
      "Delete this note?",
      button("Delete permanently", "confirmNote", id, "danger"),
    ),
  confirmNote: (id) => {
    state.notes = state.notes.filter((n) => n.id !== id);
    save();
    closeModal();
    render();
  },
  newTask: () => taskEditor(),
  editTask: (id) => taskEditor(state.tasks.find((t) => t.id === id)),
  deleteTask: (id) =>
    modal("Delete task?", button("Delete task", "confirmTask", id, "danger")),
  confirmTask: (id) => {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    save();
    closeModal();
    render();
  },
  taskDone: (id) => {
    const t = state.tasks.find((t) => t.id === id);
    t.done = !t.done;
    if (t.done && t.repeat !== "Once" && !t.successor) {
      t.successor = uid();
      state.tasks.push({
        ...t,
        id: t.successor,
        successor: null,
        done: false,
        due: dateKey(
          offsetDay(
            t.repeat === "Daily" ? 1 : 7,
            new Date(t.due + "T12:00:00").valueOf(),
          ),
        ),
      });
    }
    save();
    render();
  },
  reminder: () =>
    modal(
      "Schedule reminder",
      form(
        "reminder",
        field("Topic", input("title", "", "text", 'required maxlength="120"')) +
          field(
            "Date and time",
            input("time", "", "datetime-local", "required"),
          ) +
          field("Repeat", select("repeat", ["Once", "Daily", "Weekly"])) +
          empty(
            native()
              ? "iOS will ask for notification permission."
              : "Browser reminders appear while this workspace is open.",
          ) +
          submit("Schedule"),
      ),
    ),
  removeReminder: async (id) => {
    if (native()) await nativeCall("cancelReminder", { id });
    state.reminders = state.reminders.filter((r) => r.id !== id);
    save();
    render();
  },
});
forms.task = (d) => {
  let t = state.tasks.find((t) => t.id === d.id) || { id: uid(), done: false };
  if (!d.id) state.tasks.push(t);
  Object.assign(t, {
    title: d.title.trim(),
    due: d.due,
    priority: d.priority,
    repeat: d.repeat,
    topic: d.topic,
  });
  save();
  closeModal();
  render();
};
forms.note = (d) => {
  let n = state.notes.find((n) => n.id === d.id) || { id: uid() };
  if (!d.id) state.notes.push(n);
  Object.assign(n, {
    title: d.title.trim(),
    body: d.body,
    folder: d.folder,
    tags: d.tags,
    topic: d.topic,
    pin: !!d.pin,
    at: Date.now(),
  });
  save();
  closeModal();
  render();
  toast("Note saved.");
};
forms.reminder = async (d) => {
  const at = new Date(d.time).valueOf();
  if (!Number.isFinite(at) || at <= Date.now())
    throw Error("Choose a future time.");
  const r = { ...d, id: uid(), native: native() };
  if (native()) await nativeCall("reminder", { ...r, at: at / 1000 });
  state.reminders.push(r);
  save();
  closeModal();
  render();
};
function reminderTick() {
  let changed = false;
  for (const r of state.reminders) {
    if (r.native || r.fired || new Date(r.time) > new Date()) continue;
    toast(r.title);
    if (r.repeat === "Once") r.fired = true;
    else {
      let d = new Date(r.time);
      do {
        d.setDate(d.getDate() + (r.repeat === "Daily" ? 1 : 7));
      } while (d <= new Date());
      r.time = dateKey(d) + "T" + d.toTimeString().slice(0, 5);
    }
    changed = true;
  }
  if (changed) save();
}
function problemRows() {
  return (
    practiceProblems
      .map((p, i) => [p, i])
      .filter(
        ([p]) =>
          (level === "All levels" || p[2] === level) &&
          p.join(" ").toLowerCase().includes(filter.toLowerCase()),
      )
      .map(([p, i]) =>
        row(
          p[0],
          p[1] + " · " + p[2] + " · " + p[3],
          "problem",
          i,
          "code",
          "violet",
        ),
      )
      .join("") || empty("No matching problems.")
  );
}
function practice() {
  const contest = state.contests.at(-1);
  return (
    head(
      "Practice arena",
      "Track your practice and open problems on their original platforms.",
      button(
        "Random problem",
        "problem",
        Math.floor(Math.random() * practiceProblems.length),
        "secondary",
        "bolt",
      ),
    ) +
    `<section class="panel">${sectionHead("Contest training", "contest", "New contest")}${contest ? `<p>${esc(contest.name)} · ${Math.max(0, Math.ceil((contest.at + contest.duration * 60000 - Date.now()) / 60000))} min left</p><div class="tools">${contest.problems.map((i) => button(practiceProblems[i][0], "problem", i)).join("")}</div>` : empty("Start a daily practice, weekly mock, or monthly assessment.")}</section><section class="panel"><div class="tools"><input data-filter placeholder="Search by problem or topic…" aria-label="Search problems">${select("difficulty", ["All levels", "Introductory", "Intermediate", "Advanced"], level).replace("<select", '<select data-change="level"')}</div><div id="filtered">${problemRows()}</div></section><section class="panel">${sectionHead("Problem sources")}<div class="tools">${[
      ["Codeforces", "https://codeforces.com/problemset"],
      ["AtCoder", "https://atcoder.jp/contests/"],
      ["CSES", "https://cses.fi/problemset/"],
      ["USACO", "https://usaco.org/"],
      ["ICPC", "https://icpc.global/"],
    ]
      .map(([t, u]) => button(t, "external", u, "secondary", "ext"))
      .join("")}</div></section>`
  );
}
function problem() {
  const i = Number(param),
    p = practiceProblems[i];
  if (!p) return practice();
  return (
    head(p[0], p[3] + " · " + p[1] + " · " + p[2]) +
    `<section class="panel">${sectionHead("Practice session")}<div class="tools">${button("Open original problem", "external", p[4], "primary", "ext")}${toggleMarked("p-" + i)}${button("Start stopwatch", "practiceTimer", i, "secondary", "timer")}</div>${form("attempt", field("Manual result", select("result", ["Attempted", "Solved manually", "Needs reattempt"])) + field("Minutes spent", input("minutes", 0, "number", 'min="0" max="1440" required')) + field("Mistake or insight", area("note")) + submit("Log attempt"))}</section><section class="panel">${sectionHead("Attempt history")}${
      state.attempts
        .filter((a) => a.id === i)
        .reverse()
        .map(
          (a) =>
            `<p>${esc(a.result + " · " + dateFmt(a.at) + " · " + a.minutes + " min")}<br><small>${esc(a.note)}</small></p>`,
        )
        .join("") || empty("No attempts recorded.")
    }</section>`
  );
}
handlers.practiceTimer = () => {
  if (state.timer.start !== null || state.timer.elapsed) return go("timer");
  switchMode("Stopwatch");
  state.timer.start = Date.now();
  save();
  go("timer");
};
handlers.contest = () =>
  modal(
    "Start a contest",
    form(
      "contest",
      field(
        "Format",
        select("name", ["Daily practice", "Weekly mock", "Monthly assessment"]),
      ) +
        field(
          "Time limit in minutes",
          input("duration", 45, "number", 'min="1" max="360" required'),
        ) +
        submit("Start contest"),
    ),
  );
forms.contest = (d) => {
  const prev = state.contests.at(-1);
  if (prev && prev.at + prev.duration * 60000 > Date.now())
    throw Error("Finish the current contest before starting another.");
  const pool = practiceProblems.map((_, i) => i);
  for (let i = pool.length - 1; i; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  state.contests.push({
    name: d.name,
    at: Date.now(),
    duration: +d.duration,
    problems: pool.slice(
      0,
      d.name === "Daily practice" ? 2 : d.name === "Weekly mock" ? 3 : 5,
    ),
  });
  save();
  closeModal();
  render();
};
forms.attempt = (d) => {
  const at = Date.now(),
    id = Number(param);
  state.attempts.push({
    at,
    id,
    minutes: +d.minutes,
    note: d.note,
    result: d.result,
  });
  if (d.result === "Needs reattempt")
    state.tasks.push({
      id: uid(),
      title: "Reattempt " + practiceProblems[id][0],
      done: false,
      priority: "High",
      due: dateKey(offsetDay(1)),
      topic: practiceProblems[id][1],
      repeat: "Once",
    });
  save();
  render();
  toast("Manual attempt recorded.");
};
function online() {
  return (
    head(
      "Online study",
      "Search trusted sources and keep your research in your notebook.",
    ) +
    `<section class="panel">${form("search", field("Question", input("query", "", "search", "required")) + field("Topic", select("category", ["Programming documentation", "Competitive programming", "Mathematics", "Data structures", "Framework tutorials", "Machine learning research", "Coding interviews", "Open-source projects"])) + field("Source", select("source", ["Web search", "Official Python docs", "arXiv", "GitHub", "Codeforces"])) + submit("Open search"))}</section><section class="panel">${sectionHead("Research bookmarks", "newLink", "Save URL")}${state.links.map((l) => row(l.title, l.url, "external", l.url, "globe")).join("") || empty("Save a useful resource for your next session.")}<div class="tools">${button("Write research note", "newNote", "Online study", "secondary", "notes")}</div></section>`
  );
}
forms.search = (d) => {
  const sites = {
    "Official Python docs": "docs.python.org",
    arXiv: "arxiv.org",
    GitHub: "github.com",
    Codeforces: "codeforces.com",
  };
  external(
    "https://www.google.com/search?q=" +
      encodeURIComponent(
        [
          d.query,
          d.category,
          sites[d.source] ? "site:" + sites[d.source] : "",
        ].join(" "),
      ),
  );
};
handlers.newLink = () =>
  modal(
    "Save resource",
    form(
      "link",
      field("Title", input("title", "", "text", "required")) +
        field("URL", input("url", "", "url", "required")) +
        submit("Save"),
    ),
  );
forms.link = (d) => {
  const url = cleanURL(d.url);
  if (!url) throw Error("Enter a valid web address.");
  state.links.push({ title: d.title, url });
  save();
  closeModal();
  render();
};
