const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
function engine() {
  const ctx = vm.createContext({
    window: {},
    localStorage: { getItem() {}, setItem() {} },
    Date,
    URL,
    toast() {},
  });
  for (const f of [
    "content",
    "library",
    "catalog",
    "academy",
    "plans",
    "engine",
  ])
    vm.runInContext(fs.readFileSync("web/" + f + ".js", "utf8"), ctx);
  return (s) => vm.runInContext(s, ctx);
}
test("all lesson references and generated days resolve", () => {
  let run = engine();
  assert.ok(
    run(
      "lessons.every(l=>resolveLesson(l.id)===l && l.choices.includes(l.answer) && cleanURL(l.source))",
    ),
  );
  assert.ok(
    run(
      'languages.every((_,i)=>Array.from({length:90},(_,d)=>resolveLesson("day-"+i+"-"+(d+1))).every(l=>l && l.exercise && l.question))',
    ),
  );
  assert.equal(run('resolveLesson("day-0-91")'), undefined);
});
test("clock survives suspension and caps a completed countdown", () => {
  let r = engine();
  r('state.timer={mode:"Focus",length:3000,elapsed:15,start:1000}');
  assert.equal(r("elapsed(6000)"), 20);
  assert.equal(r("finishTimer(4000000)"), 3000);
  assert.equal(r("finishTimer(4000100)"), 0);
  assert.equal(r("state.sessions.length"), 1);
});
test("missed recall resets interval and keeps independent evidence", () => {
  let r = engine();
  r('review("cp-0",true);review("cp-0",true);review("cp-0",false)');
  assert.equal(r('state.reviews["cp-0"].interval'), 1);
  assert.equal(r('state.reviews["cp-0"].right'), 2);
  assert.equal(r("state.done.length"), 0);
});
test("state round trip and invalid restore", () => {
  let r = engine();
  assert.equal(
    r("validateState(JSON.parse(JSON.stringify(fresh()))).version"),
    1,
  );
  assert.throws(() => r("validateState({...fresh(),notes:[null]})"));
  assert.throws(() => r('validateState({...fresh(),profile:{name:"x"}})'));
});
test("study days use local dates and exclude breaks", () => {
  let r = engine();
  r(
    'state.events.push({type:"completed",at:offsetDay(-1)});state.sessions.push({mode:"Short break",at:Date.now(),secs:600})',
  );
  assert.equal(r("streak()"), 1);
  assert.equal(r("focusSeconds()"), 0);
});
