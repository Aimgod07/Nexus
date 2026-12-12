const $ = (s) => document.querySelector(s);
const navGroups = [
  [
    "Academy",
    [
      ["home", "Home", "grid"],
      ["learn", "Learn", "learn"],
      ["tech", "Technologies", "layers"],
      ["mentor", "AI Mentor", "mentor"],
    ],
  ],
  [
    "Workspace",
    [
      ["timer", "Focus timer", "timer"],
      ["notes", "Notebook", "notes"],
      ["tasks", "Study planner", "cal"],
      ["music", "Music player", "headphones"],
      ["search", "Online study", "globe"],
    ],
  ],
];
const names = {
  ...Object.fromEntries(
    navGroups.flatMap((g) => g[1].map(([id, label]) => [id, label])),
  ),
  profile: "Profile",
  practice: "Practice arena",
  analytics: "Learning analytics",
  course: "Learning path",
  lesson: "Lesson",
  doc: "Technology guide",
  problem: "Practice problem",
};
const act = (a, id = "") => `data-act="${esc(a)}" data-id="${esc(id)}"`;
const button = (label, a, id = "", cl = "secondary", ic = "") =>
  `<button class="${cl}" ${act(a, id)}>${ic ? icon(ic, 16) : ""}${esc(label)}</button>`;
const ib = (label, a, id, ic) =>
  `<button class="iconbtn" title="${esc(label)}" aria-label="${esc(label)}" ${act(a, id)}>${icon(ic)}</button>`;
const chip = (ic, color = "mint", sz = 20) =>
  `<span class="chipicon ${color}">${icon(ic, sz)}</span>`;
const field = (label, html) =>
  `<label class="field"><span>${esc(label)}</span>${html}</label>`;
const opts = (values, sel) =>
  values
    .map((v) => `<option ${v == sel ? "selected" : ""}>${esc(v)}</option>`)
    .join("");
const progress = (n, total) =>
  `<div class="track" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${Math.min(n, total)}"><i style="width:${Math.min(100, (n / total) * 100)}%"></i></div>`;
const head = (title, sub = "", action = "") =>
  `<section class="pagehead"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ""}</div>${action}</section>`;
const sectionHead = (title, a = "", label = "", id = "") =>
  `<div class="secthead"><h2>${esc(title)}</h2>${a ? `<button class="textbtn" ${act(a, id)}>${esc(label)} ${icon("arrow", 15)}</button>` : ""}</div>`;
const row = (title, sub, a, id, ic = "book", color = "mint", end = "") =>
  `<button class="row" ${act(a, id)}>${chip(ic, color)}<span class="rowtext"><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>${end}${icon("right", 15)}</button>`;
const empty = (msg) => `<p class="empty">${esc(msg)}</p>`;
const dateFmt = (at, format = { month: "short", day: "numeric" }) =>
  new Date(at).toLocaleDateString("en-US", format);
const toggleMarked = (id) =>
  button(
    state.marks.includes(id) ? "Bookmarked" : "Bookmark",
    "mark",
    id,
    "secondary",
    "bookmark",
  );
let page = "home",
  param = "",
  period = 7,
  filter = "",
  level = "All levels",
  responseMsg = "",
  weekOffset = 0;
let account = null,
  syncVersion = null,
  cloudBusy = false;
const handlers = {},
  forms = {};
function toast(msg) {
  $("#toast").textContent = msg;
  $("#toast").classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $("#toast").classList.remove("show"), 3500);
}
function modal(title, body) {
  const d = $("#dialog");
  d.innerHTML = `<div class="secthead"><h2>${esc(title)}</h2>${ib("Close dialog", "close", "", "close")}</div>${body}`;
  if (!d.open) d.showModal();
}
function closeModal() {
  if ($("#dialog").open) $("#dialog").close();
}
function go(p, id = "") {
  const hash = "#" + p + (id ? "/" + encodeURIComponent(id) : "");
  closeModal();
  if (location.hash === hash) route();
  else location.hash = hash;
}
function route() {
  let [p, id] = location.hash.slice(1).split("/");
  page = Object.hasOwn(names, p) ? p : "home";
  try {
    param = decodeURIComponent(id || "");
  } catch {
    param = "";
  }
  if (page === "course" && !Object.hasOwn(courses, param)) {
    page = "learn";
    param = "";
  }
  if (page === "doc" && (!/^\d+$/.test(param) || !docs[Number(param)])) {
    page = "tech";
    param = "";
  }
  if (
    page === "problem" &&
    (!/^\d+$/.test(param) || !practiceProblems[Number(param)])
  ) {
    page = "practice";
    param = "";
  }
  filter = "";
  level = "All levels";
  responseMsg = "";
  render();
  window.scrollTo(0, 0);
}
function currentNav() {
  return (
    {
      course: "learn",
      lesson: "learn",
      doc: "tech",
      problem: "learn",
      practice: "learn",
      analytics: "profile",
    }[page] || page
  );
}
function chrome() {
  const active = currentNav();
  $("#sidebar").innerHTML =
    `<a class="brand" href="#home">${brand}<b>NEXUS</b></a><div class="sidenav">${navGroups.map(([group, items]) => `<div class="navlabel">${group}</div>${items.map(([id, title, ic]) => `<a href="#${id}" aria-label="${esc(title)}" class="navlink ${id === active ? "active" : ""}">${icon(ic)}<span>${title}</span>${id === "mentor" ? '<i class="mentor-dot"></i>' : ""}</a>`).join("")}`).join("")}</div><a href="#profile" class="account"><span class="avatar">${esc(state.profile.name.slice(0, 1).toUpperCase())}</span><span><b>${esc(state.profile.name)}</b><small>Personal workspace</small></span>${icon("settings", 16)}</a>`;
  $("#mobile").innerHTML = [...navGroups[0][1], ["profile", "Profile", "user"]]
    .map(
      ([id, t, ic]) =>
        `<a class="${active === id ? "active" : ""}" href="#${id}">${icon(ic, 20)}<small>${t}</small></a>`,
    )
    .join("");
  $("#top").innerHTML =
    `<div class="breadcrumbs">${icon("layers", 16)} <span>Workspace</span><em>/</em><b>${esc(names[page])}</b></div><div class="top-actions"><button class="finder" ${act("find")}>${icon("search", 16)}<span>Search workspace</span><kbd>⌘ K</kbd></button>${ib("Upcoming reminders", "agenda", "", "bell")}<button class="avatar mini" aria-label="Open profile" ${act("go", "profile")}>${esc(state.profile.name[0]?.toUpperCase() || "L")}</button></div>`;
  document.documentElement.dataset.theme =
    state.profile.theme === "system"
      ? matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"
      : state.profile.theme;
}
function courseCard(id) {
  let c = courses[id],
    n = id === "lang" ? 90 : lessons.filter((l) => l.course === id).length,
    done = state.done.filter((k) =>
      k.startsWith(
        id === "lang" ? "day-" + state.profile.lang + "-" : id + "-",
      ),
    ).length;
  return `<button class="pathrow" ${act("course", id)}>${chip(c.icon, c.color, 22)}<span class="rowtext"><strong>${c.title}</strong><small>${id === "lang" ? esc(languages[state.profile.lang][0]) + " · 90-day plan" : n + " lessons · " + (id === "cp" ? "Algorithms & data structures" : "Mathematics & AI")}</small></span><span class="rowprogress"><small>${Math.round((done / n) * 100)}%</small>${progress(done, n)}</span>${icon("right", 16)}</button>`;
}
function timerDisplay() {
  let t = state.timer,
    sec =
      t.mode === "Stopwatch"
        ? Math.floor(elapsed())
        : Math.max(0, Math.ceil(t.length - elapsed()));
  return (
    String(Math.floor(sec / 60)).padStart(2, "0") +
    ":" +
    String(sec % 60).padStart(2, "0")
  );
}
function focusCard() {
  return `<section class="panel focus"><div class="secthead"><h2>${icon("timer", 18)} Focus timer</h2>${ib("Timer settings", "go", "timer", "settings")}</div><div class="timerread" data-clock>${timerDisplay()}</div><span class="timerlabel"><i></i>${esc(state.timer.mode)} session</span><div class="focus-actions">${button(state.timer.start === null ? (state.timer.elapsed ? "Resume focus" : "Start session") : "Pause session", "timerToggle", "", "secondary", state.timer.start === null ? "play" : "pause")}${ib("Reset timer", "timerReset", "", "reset")}</div></section>`;
}
function todayPlan() {
  let items = state.tasks
    .filter((t) => !t.done && (!t.due || t.due <= dateKey()))
    .slice(0, 3);
  if (items.length)
    return items
      .map((t) =>
        row(t.title, t.priority + " priority", "go", "tasks", "list", "amber"),
      )
      .join("");
  const next = adaptiveLesson();
  return (
    row(next.title, "Suggested lesson", "lesson", next.id, "learn", "mint") +
    row(
      "Daily challenge",
      practiceProblems[dailyProblem()][0],
      "problem",
      dailyProblem(),
      "code",
      "violet",
    )
  );
}
function dailyProblem() {
  const d = new Date();
  return (
    Math.floor(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000,
    ) % practiceProblems.length
  );
}
function home() {
  const minutes = Math.floor(focusSeconds(dateKey()) / 60),
    solved = new Set(
      state.attempts
        .filter((p) => p.result === "Solved manually")
        .map((p) => p.id),
    ).size;
  const stats = [
    ["clock", "mint", "Study time", minutes, "min", "Today"],
    [
      "flame",
      "amber",
      "Current streak",
      streak(),
      "days",
      "Study days in a row",
    ],
    ["code", "violet", "Problems solved", solved, "", "Manually recorded"],
    [
      "learn",
      "blue",
      "Lessons completed",
      state.done.length,
      "",
      "Across learning paths",
    ],
  ];
  const next = resolveLesson(state.lastLesson) || nextLesson("cp"),
    c = courses[next.course],
    day = dateFmt(Date.now(), {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  return (
    head(
      "Learning dashboard",
      "Your learning activity, practice, and focus in one place.",
      `<div class="datepill">${icon("cal", 15)} ${esc(day)}</div>`,
    ) +
    `<div class="stats">${stats.map(([ic, col, title, n, unit, sub]) => `<button class="stat panel" ${act("go", "analytics")}><span class="statlabel"><span class="smallchip ${col}">${icon(ic, 16)}</span>${title}</span><span class="statnum">${n} <small>${unit}</small></span><span class="statfoot">${ic === "clock" ? `<i class="dot mintdot"></i> ${minutes} / ${state.profile.goal} min goal` : esc(sub)}</span></button>`).join("")}</div><div class="dashboardgrid"><section class="hero"><div class="hero-inner"><span class="hero-label"><i></i> ${state.done.length ? "CURRENT LEARNING PATH" : "FEATURED LEARNING PATH"}</span><h2>${c.title}</h2><p>${c.desc}</p><button class="primary" ${act("lesson", state.done.includes(next.id) ? nextLesson(next.course).id : next.id)}>${state.events.length || state.done.length ? "Continue learning" : "Start learning"} ${icon("arrow", 16)}</button></div></section>${focusCard()}<section class="panel">${sectionHead("Learning paths", "go", "Explore", "learn")}<div class="list">${Object.keys(courses).map(courseCard).join("")}</div></section><section class="panel">${sectionHead("Today’s plan", state.profile.onboarded ? "go" : "onboard", state.profile.onboarded ? "Planner" : "Set up plan", state.profile.onboarded ? "tasks" : "")}<div class="list">${todayPlan()}</div></section><section class="panel">${sectionHead("Study activity", "go", "Analytics", "analytics")}${activityChart(7)}</section><section class="panel">${sectionHead("Revision queue")}${revisionList()}</section><section class="panel">${sectionHead("Mentor recommendations", "dailyAdvice", "Ask mentor")}${dailyAdviceView()}</section><section class="panel">${sectionHead("Upcoming sessions", "go", "Schedule", "tasks")}${upcomingView()}</section></div>`
  );
}
function upcomingView() {
  const future = state.reminders
    .filter(
      (r) => !r.fired && (r.repeat !== "Once" || new Date(r.time) > new Date()),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  return (
    future
      .slice(0, 3)
      .map((r) =>
        row(
          r.title,
          r.time.replace("T", " ") + " · " + r.repeat,
          "go",
          "tasks",
          "cal",
        ),
      )
      .join("") ||
    empty("Schedule a topic or revision reminder in your planner.")
  );
}
function dailyAdviceView() {
  return state.profile.adviceDay === dateKey()
    ? '<p class="bubble">' + esc(state.profile.advice) + "</p>"
    : row(
        adaptiveLesson().title,
        "Suggested next lesson · based on your recall history",
        "lesson",
        adaptiveLesson().id,
        "mentor",
        "violet",
      );
}
function activityChart(days) {
  const vals = Array.from({ length: days }, (_, i) => {
    const at = offsetDay(i - days + 1);
    return { at, v: Math.round(focusSeconds(dateKey(at)) / 60) };
  });
  let max = Math.max(1, ...vals.map((x) => x.v));
  return `<div class="chart">${vals.map(({ v, at }, i) => `<div title="${dateFmt(at)} · ${v} min"><span style="height:${Math.max(1, (v / max) * 85)}%"></span><small>${days <= 7 ? dateFmt(at, { weekday: "narrow" }) : i % 7 === 0 ? new Date(at).getDate() : ""}</small></div>`).join("")}</div><p class="caption">Last ${days} days · ${vals.reduce((a, x) => a + x.v, 0)} focused minutes</p>`;
}
function revisionList() {
  let due = Object.entries(state.reviews).filter(
    ([id, r]) => r.due <= Date.now() && resolveLesson(id),
  );
  return due.length
    ? due
        .map(([id, r]) =>
          row(
            resolveLesson(id).title,
            r.wrong + " missed recalls",
            "lesson",
            id,
            "reset",
            "amber",
          ),
        )
        .join("")
    : empty("No reviews due. Your quiz answers set the next review date.");
}
function learn() {
  return (
    head(
      "Learning academy",
      "Choose a path or put your skills into practice.",
    ) +
    `<div class="panel">${Object.keys(courses).map(courseCard).join("")}</div><div class="split"><section class="panel">${sectionHead("Practice arena")}${row("Problem sets & contests", "Filter by difficulty, track attempts and run a timed contest.", "go", "practice", "trophy", "amber")}</section><section class="panel">${sectionHead("Spaced revision")}${revisionList()}</section></div>`
  );
}
function course() {
  const c = courses[param];
  if (!c) return learn();
  let rows =
    param === "lang"
      ? Array.from({ length: 90 }, (_, i) =>
          languageDay(state.profile.lang, i + 1),
        )
      : lessons.filter((l) => l.course === param);
  return (
    head(
      c.title,
      c.desc,
      button("Save course", "saveCourse", param, "secondary", "download"),
    ) +
    `<section class="panel">${
      param === "lang"
        ? `<p>90 days is an intensive target. Set your pace with your daily focus goal and choose a starting day.</p>${field(
            "Language",
            `<select data-change="language">${opts(
              languages.map((l) => l[0]),
              languages[state.profile.lang][0],
            )}</select>`,
          )}`
        : ""
    }${field("Difficulty", `<select data-change="level">${opts(["All levels", ...new Set(rows.map((l) => l.level))], level)}</select>`)}${rows
      .filter((l) => level === "All levels" || l.level === level)
      .map((l) =>
        row(
          l.title,
          l.chapter + " · " + l.level,
          "lesson",
          l.id,
          state.done.includes(l.id) ? "check" : "learn",
          c.color,
        ),
      )
      .join("")}</section>`
  );
}
function lesson() {
  const l = resolveLesson(param);
  if (!l) return learn();
  let r = state.reviews[l.id];
  const choices = [...l.choices].sort((a, b) => a.localeCompare(b));
  return (
    head(
      l.title,
      l.chapter + " · " + l.level,
      button("Learning path", "course", l.course, "secondary", "learn"),
    ) +
    `<article class="panel prose"><div class="tools">${toggleMarked(l.id)}${button(state.saved.includes(l.id) ? "Saved offline" : "Save offline", "saveLesson", l.id, "secondary", "download")}${button("Take a note", "newNote", l.title, "secondary", "notes")}</div>${l.objective ? `<h2>Learning objective</h2><p>${esc(l.objective)}</p>` : ""}<h2>Concept</h2><p>${esc(l.body)}</p>${labView(l)}<h2>Worked example</h2><pre><code>${esc(l.code)}</code></pre><h2>Practice</h2><p>${esc(l.exercise)}</p>${l.project ? `<h2>Mini project</h2><p>${esc(l.project)}</p><h2>Completion criteria</h2><p>${esc(l.criteria)}</p>` : ""}${l.revision ? `<p>${esc(l.revision)}</p>` : ""}<h2>Knowledge check</h2><p>${esc(l.question)}</p><div class="tools">${choices.map((a, i) => button(a, "answer", String(i))).join("")}</div><p role="status" class="feedback">${esc(responseMsg)}</p>${r && r.wrong >= 2 ? `<h2>Revisit the concept</h2><p>Use a smaller input. Write down the value before and after each step, then try the question again tomorrow.</p><div class="tools">${button("Ask for a simpler explanation", "remediate", l.id, "secondary", "mentor")}</div>` : ""}${r ? `<small>Next recall ${dateFmt(r.due)} · ${r.right} correct / ${r.wrong} missed</small>` : ""}<div class="articlefoot">${button(state.done.includes(l.id) ? "Completed" : "Mark lesson complete", "complete", l.id, "primary", "check")}${button("Source reference", "external", l.source, "textbtn", "ext")}</div></article>`
  );
}
function techniques() {
  return (
    head(
      "Technologies",
      "Search your reference library by tool or ecosystem.",
    ) +
    `<section class="panel"><input class="query" data-filter placeholder="Search technologies…" aria-label="Search technologies" value="${esc(filter)}"><div id="filtered">${docRows()}</div></section>`
  );
}
function docRows() {
  return (
    docs
      .map((d, i) => [d, i])
      .filter(([d]) =>
        d.slice(0, 3).join(" ").toLowerCase().includes(filter.toLowerCase()),
      )
      .map(([d, i]) =>
        row(d[0], d[1] + " · " + d[2], "doc", i, "layers", "blue"),
      )
      .join("") || empty("No matching guides.")
  );
}
function docPage() {
  let d = docs[param];
  if (!d) return techniques();
  const [alternative, tradeoff, interview] = guideComparisons[d[0]];
  return (
    head(d[0], d[1] + " · " + d[2]) +
    `<article class="panel prose"><div class="tools">${toggleMarked("doc-" + param)}${button(state.saved.includes("doc-" + param) ? "Saved offline" : "Save guide", "saveLesson", "doc-" + param, "secondary", "download")}</div>${[
      ["How it works", d[3]],
      ["Environment setup", d[4]],
    ]
      .map(([t, p]) => `<h2>${t}</h2><p>${esc(p)}</p>`)
      .join(
        "",
      )}<h2>Example</h2><pre>${esc(d[5])}</pre><h2>Build a project</h2><p>${esc(d[6])}</p><h2>Common mistakes & performance</h2><p>${esc(d[7])}</p><h2>Compare with ${esc(alternative)}</h2><p>${esc(tradeoff)}</p><h2>Interview practice</h2><p>${esc(interview)}</p><div class="tools">${button("Record your answer", "newNote", d[0], "secondary", "notes")}${button(state.events.some((e) => e.type === "guide-studied" && e.id === "doc-" + param) ? "Study recorded" : "Mark guide studied", "studyDoc", param, "primary", "check")}</div><div class="articlefoot">${button("Source documentation", "external", d[8], "secondary", "ext")}<small>Reference checked Dec 12, 2026</small></div></article>`
  );
}
function findRows(q) {
  const entries = [
    ...Object.entries(names)
      .filter(([id]) => !["lesson", "course", "doc", "problem"].includes(id))
      .map(([id, title]) => [title, "Workspace", "go", id]),
    ...lessons.map((l) => [l.title, courses[l.course].title, "lesson", l.id]),
    ...docs.map((d, i) => [d[0], d[1], "doc", i]),
    ...state.notes.map((n) => [n.title, "Notebook", "editNote", n.id]),
  ];
  return (
    entries
      .filter((r) =>
        r.slice(0, 2).join(" ").toLowerCase().includes(q.toLowerCase()),
      )
      .slice(0, 15)
      .map((r) => row(...r))
      .join("") || empty("No results.")
  );
}
function render() {
  chrome();
  const screens = {
    home,
    learn,
    course,
    lesson,
    tech: techniques,
    doc: docPage,
    ...studyScreens,
  };
  $("#main").innerHTML = (screens[page] || home)();
  document.title = names[page] + " · NEXUS";
}
Object.assign(handlers, {
  studyDoc: (id) => {
    if (
      !state.events.some(
        (e) => e.type === "guide-studied" && e.id === "doc-" + id,
      )
    )
      state.events.push({
        type: "guide-studied",
        id: "doc-" + id,
        at: Date.now(),
      });
    save();
    render();
  },
  go: (id) => go(id),
  course: (id) => go("course", id),
  lesson: (id) => {
    state.lastLesson = id;
    save();
    go("lesson", id);
  },
  doc: (id) => go("doc", id),
  problem: (id) => go("problem", String(id)),
  close: closeModal,
  external,
  find: () => {
    modal(
      "Search workspace",
      '<input id="find" placeholder="Lessons, notes, technologies…" aria-label="Search workspace"><div id="findrows">' +
        findRows("") +
        "</div>",
    );
    $("#find").focus();
  },
  agenda: () =>
    modal(
      "Upcoming reminders",
      state.reminders
        .map((r) => row(r.title, r.time, "go", "tasks", "bell"))
        .join("") ||
        empty("No reminders scheduled.") +
          button("Open study planner", "go", "tasks", "secondary", "cal"),
    ),
  mark: (id) => {
    toggleItem("marks", id);
    render();
  },
  saveLesson: (id) => {
    if (!state.saved.includes(id)) state.saved.push(id);
    save();
    render();
    toast("Saved in your offline library.");
  },
  saveCourse: (id) => {
    let ids =
      id === "lang"
        ? Array.from(
            { length: 90 },
            (_, i) => languageDay(state.profile.lang, i + 1).id,
          )
        : lessons.filter((l) => l.course === id).map((l) => l.id);
    state.saved = [...new Set([...state.saved, ...ids])];
    save();
    toast("Course saved in your offline library.");
  },
  complete: (id) => {
    if (!state.done.includes(id)) {
      state.done.push(id);
      state.events.push({ type: "completed", id, at: Date.now() });
      save();
    }
    render();
    toast("Lesson completion recorded.");
  },
  answer: (id) => {
    const l = resolveLesson(param),
      a = [...l.choices].sort((a, b) => a.localeCompare(b))[Number(id)];
    const correct = a === l.answer;
    review(l.id, correct);
    responseMsg = correct
      ? "Correct. Explain the reasoning in your own words."
      : "Revisit the worked example and trace one step at a time. Try again.";
    render();
  },
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  try {
    await handlers[b.dataset.act]?.(b.dataset.id);
  } catch (err) {
    toast(err.message || "The action could not be completed.");
  }
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form[data-form]");
  if (!f) return;
  e.preventDefault();
  const b = f.querySelector("[type=submit]");
  if (b) b.disabled = true;
  try {
    await forms[f.dataset.form](Object.fromEntries(new FormData(f)), f);
  } catch (err) {
    toast(err.message);
  } finally {
    if (b) b.disabled = false;
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "find")
    $("#findrows").innerHTML = findRows(e.target.value);
  if (e.target.hasAttribute("data-filter")) {
    filter = e.target.value;
    $("#filtered").innerHTML = {
      tech: docRows,
      notes: noteRows,
      practice: problemRows,
    }[page]();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.change === "language") {
    state.profile.lang = languages.findIndex((l) => l[0] === e.target.value);
    save();
    render();
  }
  if (e.target.dataset.change === "level") {
    level = e.target.value;
    render();
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    handlers.find();
  }
});
window.addEventListener("hashchange", route);
