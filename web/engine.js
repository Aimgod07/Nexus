const fresh = () => ({
  version: 1,
  profile: {
    name: "Learner",
    goal: 50,
    theme: "dark",
    lang: 0,
    level: "Beginner",
  },
  done: [],
  reviews: {},
  events: [],
  attempts: [],
  sessions: [],
  timer: { mode: "Focus", length: 3000, elapsed: 0, start: null },
  notes: [],
  tasks: [],
  marks: [],
  saved: [],
  chats: [],
  reminders: [],
  links: [],
  ratings: [],
  contests: [],
  music: {
    playlists: [],
    playlist: "Deep focus",
    repeat: false,
    shuffle: false,
  },
  lastLesson: "cp-0",
});
const plain = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
function validateState(s) {
  if (
    !plain(s) ||
    s.version !== 1 ||
    !plain(s.profile) ||
    typeof s.profile.name !== "string" ||
    s.profile.name.length > 100 ||
    !Number.isInteger(s.profile.goal) ||
    s.profile.goal < 1 ||
    s.profile.goal > 1440 ||
    !["dark", "light", "system"].includes(s.profile.theme) ||
    !Number.isInteger(s.profile.lang) ||
    s.profile.lang < 0 ||
    s.profile.lang >= languages.length
  )
    throw Error("This backup has an invalid learner profile.");
  const types = {
    events: { at: "number", type: "string" },
    sessions: { at: "number", secs: "number", mode: "string" },
    attempts: { id: "number", at: "number", result: "string" },
    notes: { id: "string", title: "string", body: "string" },
    tasks: { id: "string", title: "string" },
    chats: { role: "string", text: "string" },
    reminders: { id: "string", title: "string", time: "string" },
    links: { title: "string", url: "string" },
    ratings: { at: "number", rating: "number" },
    contests: { at: "number", duration: "number" },
  };
  for (const [k, fields] of Object.entries(types))
    if (
      !Array.isArray(s[k]) ||
      !s[k].every(
        (v) =>
          plain(v) &&
          Object.entries(fields).every(
            ([p, t]) =>
              typeof v[p] === t && (t !== "number" || Number.isFinite(v[p])),
          ),
      )
    )
      throw Error("Invalid " + k + " in backup.");
  for (const k of ["done", "marks", "saved"])
    if (!Array.isArray(s[k]) || s[k].some((x) => typeof x !== "string"))
      throw Error("Invalid saved items.");
  if (
    !plain(s.reviews) ||
    Object.values(s.reviews).some(
      (v) =>
        !plain(v) ||
        ![v.due, v.right, v.wrong, v.interval].every(Number.isFinite),
    )
  )
    throw Error("Invalid revision history.");
  if (
    !plain(s.timer) ||
    !Number.isFinite(s.timer.length) ||
    s.timer.length < 1 ||
    !Number.isFinite(s.timer.elapsed) ||
    s.timer.elapsed < 0 ||
    !(s.timer.start === null || Number.isFinite(s.timer.start)) ||
    !plain(s.music)
  )
    throw Error("Invalid timer or player.");
  if (
    s.contests.some(
      (c) =>
        !Array.isArray(c.problems) ||
        c.problems.some((i) => !Number.isInteger(i) || !practiceProblems[i]),
    ) ||
    s.attempts.some((a) => !practiceProblems[a.id])
  )
    throw Error("Invalid problem references.");
  if (
    ![
      "Focus",
      "Short break",
      "Long break",
      "Deep work",
      "Custom",
      "Stopwatch",
    ].includes(s.timer.mode) ||
    s.timer.length > 86400
  )
    throw Error("Invalid session mode.");
  if (s.profile.path !== undefined && !Object.hasOwn(courses, s.profile.path))
    throw Error("Invalid plan selection.");
  if (
    typeof s.music.playlist !== "string" ||
    (s.music.playlists !== undefined &&
      (!Array.isArray(s.music.playlists) ||
        s.music.playlists.some((x) => typeof x !== "string")))
  )
    throw Error("Invalid playlists.");
  if (
    s.reminders.some(
      (r) =>
        !Number.isFinite(Date.parse(r.time)) ||
        !["Once", "Daily", "Weekly"].includes(r.repeat),
    )
  )
    throw Error("Invalid reminder schedule.");
  if (
    s.saved.length > 10000 ||
    s.done.length > 10000 ||
    s.links.some((l) => !cleanURL(l.url))
  )
    throw Error("Invalid library records.");
  return s;
}
const storageKey = "nexus.workspace.v1";
let state = fresh(),
  storageIssue = "";
try {
  const raw = localStorage.getItem(storageKey);
  if (raw) state = validateState(JSON.parse(raw));
} catch (e) {
  storageIssue =
    "Saved data could not be loaded. Profile has a recovery export.";
  try {
    const damaged = localStorage.getItem(storageKey);
    if (damaged) localStorage.setItem("nexus.recovery.v1", damaged);
  } catch {}
}
function save() {
  try {
    const snapshot = JSON.stringify(state);
    localStorage.setItem(storageKey, snapshot);
    if (native())
      nativeCall("store", { state: snapshot }).catch((e) => toast(e.message));
  } catch {
    toast("Storage is full or unavailable. Export your data from Profile.");
  }
}
const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  Date.now().toString(36) + Math.random().toString(36).slice(2);
function dateKey(at = Date.now()) {
  const d = new Date(at);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function offsetDay(n, at = Date.now()) {
  const d = new Date(at);
  d.setDate(d.getDate() + n);
  return d.valueOf();
}
const focusSeconds = (day) =>
  state.sessions
    .filter((x) => !x.mode.includes("break") && (!day || dateKey(x.at) === day))
    .reduce((a, v) => a + v.secs, 0);
function streak() {
  const days = new Set(
    [
      ...state.events,
      ...state.sessions.filter((x) => !x.mode.includes("break")),
      ...state.attempts,
    ].map((x) => dateKey(x.at)),
  );
  let n = 0,
    i = days.has(dateKey()) ? 0 : -1;
  while (days.has(dateKey(offsetDay(i--)))) n++;
  return n;
}
function review(id, correct, at = Date.now()) {
  const r = state.reviews[id] || { right: 0, wrong: 0, interval: 0 };
  if (correct) {
    r.right++;
    r.interval = Math.min(60, Math.max(1, r.interval * 2));
  } else {
    r.wrong++;
    r.interval = 1;
  }
  r.due = offsetDay(r.interval, at);
  state.reviews[id] = r;
  state.events.push({
    type: correct ? "recall-correct" : "recall-missed",
    id,
    at,
  });
  save();
}
function elapsed(now = Date.now()) {
  const t = state.timer;
  return (
    t.elapsed + (t.start === null ? 0 : Math.max(0, (now - t.start) / 1000))
  );
}
function finishTimer(now = Date.now()) {
  const t = state.timer;
  const sec = Math.floor(
    t.mode === "Stopwatch" ? elapsed(now) : Math.min(elapsed(now), t.length),
  );
  if (sec > 0) state.sessions.push({ mode: t.mode, at: now, secs: sec });
  t.start = null;
  t.elapsed = 0;
  save();
  return sec;
}
function resolveLesson(id) {
  const m = /^day-(\d+)-(\d{1,2})$/.exec(id);
  if (m && +m[1] < languages.length && +m[2] >= 1 && +m[2] <= 90)
    return languageDay(+m[1], +m[2]);
  return lessons.find((x) => x.id === id);
}
function nextLesson(course) {
  if (course === "lang") {
    const l = state.profile.lang;
    let day = 1;
    while (day < 90 && state.done.includes("day-" + l + "-" + day)) day++;
    return languageDay(l, day);
  }
  return (
    lessons.find((x) => x.course === course && !state.done.includes(x.id)) ||
    lessons.find((x) => x.course === course)
  );
}
function adaptiveLesson() {
  const due = Object.entries(state.reviews)
    .filter(([id, r]) => resolveLesson(id) && r.due <= Date.now())
    .sort((a, b) => b[1].wrong - a[1].wrong || a[1].due - b[1].due);
  if (due.length) return resolveLesson(due[0][0]);
  const focus = state.profile.path || "cp";
  if (focus === "lang") return nextLesson("lang");
  return (
    lessons.find(
      (l) =>
        l.course === focus &&
        l.level === state.profile.level &&
        !state.done.includes(l.id),
    ) ||
    nextLesson(focus) ||
    nextLesson("cp")
  );
}
function toggleItem(key, id) {
  const arr = state[key];
  if (arr.includes(id)) arr.splice(arr.indexOf(id), 1);
  else arr.push(id);
  save();
}
function cleanURL(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const native = () => !!window.webkit?.messageHandlers?.nexus;
let calls = new Map();
function nativeCall(action, data = {}) {
  return new Promise((resolve, reject) => {
    const id = uid();
    const timer = setTimeout(() => {
      calls.delete(id);
      reject(Error("The iPhone request timed out."));
    }, 120000);
    calls.set(id, { resolve, reject, timer });
    window.webkit.messageHandlers.nexus.postMessage({ id, action, data });
  });
}
window.nexusReply = (id, value, error) => {
  const call = calls.get(id);
  if (!call) return;
  clearTimeout(call.timer);
  calls.delete(id);
  if (error) call.reject(Error(error));
  else call.resolve(value);
};
function external(url) {
  url = cleanURL(url);
  if (!url) return toast("Enter a valid web address.");
  if (native())
    return nativeCall("open", { url }).catch((e) => toast(e.message));
  window.open(url, "_blank", "noopener,noreferrer");
}
async function api(path, method = "GET", data) {
  if (native()) return nativeCall("api", { path, method, data: data ?? null });
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok)
    throw Error(
      typeof result.detail === "string"
        ? result.detail
        : "Service unavailable.",
    );
  return result;
}
async function exportFile(name, body, type = "text/plain") {
  if (native()) return nativeCall("export", { name, body, type });
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
