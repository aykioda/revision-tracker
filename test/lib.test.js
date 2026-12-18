const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const resolve = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) {
  return req === "obsidian" ? require.resolve("./obsidian-stub.js") : resolve.call(this, req, ...rest);
};
const L = require("../main.js").lib;

const thisWeek = L.mondayOf("2026-12-14");
const toggle = (teach, key) => {
  const fm = { teach };
  L.toggleWeek(fm, key, thisWeek);
  return fm.teach;
};
const dropRev = (rev) => {
  const fm = { rev };
  L.dropRev(fm);
  return fm.rev;
};

test("mondayOf snaps to the Monday of the week", () => {
  assert.equal(L.fmt(L.mondayOf("2026-12-20")), "2026-12-14");
  assert.equal(L.fmt(L.mondayOf("2026-12-14")), "2026-12-14");
  assert.equal(L.mondayOf("not a date"), null);
});

test("parseTeach treats an odd entry as running to this week", () => {
  const runs = L.parseTeach({ teach: ["2026-11-02"] }, thisWeek);
  assert.deepEqual(runs.map((r) => r.map(L.fmt)), [["2026-11-02", "2026-12-14"]]);
});

test("toggleWeek keeps an open run open", () => {
  assert.deepEqual(toggle(["2026-11-02"], "2026-10-19"), ["2026-10-19", "2026-10-19", "2026-11-02"]);
  assert.deepEqual(toggle(["2026-11-02"], "2026-10-26"), ["2026-10-26"]);
  assert.deepEqual(toggle(["2026-11-02"], "2026-11-16"), ["2026-11-02", "2026-11-09", "2026-11-23"]);
});

test("toggleWeek on the current week ends an open run", () => {
  assert.deepEqual(toggle(["2026-11-02"], "2026-12-14"), ["2026-11-02", "2026-12-07"]);
});

test("toggleWeek on closed runs", () => {
  assert.deepEqual(toggle(["2026-11-02", "2026-11-16"], "2026-11-30"), ["2026-11-02", "2026-11-16", "2026-11-30", "2026-11-30"]);
  assert.deepEqual(toggle(["2026-11-02", "2026-11-16"], "2026-11-23"), ["2026-11-02", "2026-11-23"]);
  assert.equal(toggle(["2026-11-02", "2026-11-02"], "2026-11-02"), undefined);
  assert.equal(toggle(["2027-01-04"], "2027-01-04"), undefined);
});

test("addRev replaces a revision in the same week", () => {
  const fm = { rev: ["2026-12-16 A", "2026-11-02 G"] };
  L.addRev(fm, "2026-12-14", "R");
  assert.deepEqual(fm.rev, ["2026-11-02 G", "2026-12-14 R"]);
});

test("dropRev removes the latest dated revision", () => {
  assert.deepEqual(dropRev(["2026-11-02 G", "2026-11-09 A", "todo"]), ["2026-11-02 G", "todo"]);
  assert.deepEqual(dropRev(["2026-11-09 A", "2026-11-02 G"]), ["2026-11-02 G"]);
  assert.equal(dropRev(["2026-11-02 G"]), undefined);
  assert.deepEqual(dropRev(["todo"]), ["todo"]);
});

test("schedule follows the ladder", () => {
  const ladder = [1, 2, 4];
  const last = L.mondayOf("2026-11-02");
  const rev = (week, rag) => ({ week: L.mondayOf(week), rag });
  const due = (revs) => L.fmt(L.schedule(last, revs, ladder, thisWeek, null).due);
  assert.equal(due([]), "2026-11-09");
  assert.equal(due([rev("2026-11-09", "G")]), "2026-11-23");
  assert.equal(due([rev("2026-11-09", "G"), rev("2026-11-23", "A")]), "2026-12-07");
  assert.equal(due([rev("2026-11-09", "G"), rev("2026-11-23", "R")]), "2026-11-30");
  assert.equal(due([rev("2026-10-26", "G")]), "2026-11-09");
  assert.equal(L.schedule(thisWeek, [], ladder, thisWeek, null).state, "teaching");
  assert.equal(L.schedule(null, [], ladder, thisWeek, null).state, "none");
});

test("schedule caps due dates before the exam", () => {
  const s = L.schedule(L.mondayOf("2026-12-07"), [], [8], thisWeek, new Date(2027, 0, 13));
  assert.equal(L.fmt(s.due), "2027-01-04");
});

test("parseCalendar reads holidays and tests", () => {
  const cal = L.parseCalendar({ holidays: ["2026-12-23"], tests: ["2027-01-20 | Maths | Pure", "2027-01-20 | Mock"] });
  assert.ok(cal.holidays.has("2026-12-21"));
  const tests = cal.testsByWeek.get("2027-01-18");
  assert.deepEqual(tests.map((t) => [t.subject, t.label]), [["Maths", "Pure"], ["", "Mock"]]);
});

test("isHidden accepts the documented values", () => {
  for (const v of [false, "false", "No", "off", "hidden"]) assert.ok(L.isHidden(v), String(v));
  for (const v of [undefined, true, "yes"]) assert.ok(!L.isHidden(v), String(v));
});
