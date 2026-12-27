const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const resolve = Module._resolveFilename;
Module._resolveFilename = function (req, ...rest) {
  return req === "obsidian" ? require.resolve("./obsidian-stub.js") : resolve.call(this, req, ...rest);
};
const L = require("../main.js").lib;

const thisWeek = L.mondayOf("2026-12-21");
const wk = (n) => L.fmt(L.addWeeks(thisWeek, n));
const topic = (title, teach, rev) => {
  const fm = { teach, rev };
  const runs = L.parseTeach(fm, thisWeek);
  const revs = L.parseRev(fm);
  const last = runs.length ? new Date(Math.max(...runs.map((r) => r[1]))) : null;
  return { title, revs, sched: L.schedule(last, revs, [1, 2, 4], thisWeek, null) };
};

test("weekStreak counts back through holidays", () => {
  const streak = (weeks, hols = []) => L.weekStreak(new Set(weeks.map(wk)), new Set(hols.map(wk)), thisWeek);
  assert.deepEqual(streak([0, -1, -2]), { weeks: 3, thisWeek: true });
  assert.deepEqual(streak([-1, -2]), { weeks: 2, thisWeek: false });
  assert.deepEqual(streak([0, -1, -3], [-2]), { weeks: 3, thisWeek: true });
  assert.deepEqual(streak([0, -2]), { weeks: 1, thisWeek: true });
  assert.deepEqual(streak([]), { weeks: 0, thisWeek: false });
});

test("revisionWeeks and ragSummary use logged revisions", () => {
  const a = topic("A", [wk(-6), wk(-5)], [`${wk(-4)} R`, `${wk(-2)} G`]);
  const b = topic("B", [wk(-6), wk(-5)], [`${wk(-3)} A`]);
  const c = topic("C", [wk(-1)], []);
  assert.deepEqual([...L.revisionWeeks([a, b, c])].sort(), [wk(-4), wk(-3), wk(-2)]);
  assert.deepEqual(L.ragSummary([a, b, c]), { R: 0, A: 1, G: 1 });
});

test("movedToGreen lists topics turning green this week", () => {
  const up = topic("Up", [wk(-6), wk(-5)], [`${wk(-2)} A`, `${wk(0)} G`]);
  const stay = topic("Stay", [wk(-6), wk(-5)], [`${wk(-2)} G`, `${wk(0)} G`]);
  const old = topic("Old", [wk(-6), wk(-5)], [`${wk(-2)} G`]);
  assert.deepEqual(L.movedToGreen([up, stay, old], wk(0)).map((t) => t.title), ["Up"]);
});

test("examInfo counts weeks and topics never revised", () => {
  const done = topic("Done", [wk(-6), wk(-5)], [`${wk(-3)} A`]);
  const never = topic("Never", [wk(-6), wk(-5)], []);
  const teaching = topic("Teaching", [wk(-1)], []);
  const info = L.examInfo(new Date(2027, 1, 10), thisWeek, [done, never, teaching]);
  assert.equal(info.weeks, 7);
  assert.deepEqual(info.neverRevised.map((t) => t.title), ["Never"]);
  assert.equal(L.examInfo(new Date(2026, 10, 1), thisWeek, []), null);
  assert.equal(L.examInfo(null, thisWeek, []), null);
});

test("statusLabel has a compact form for phones", () => {
  const t = (sched) => ({ sched });
  assert.equal(L.statusLabel(t({ state: "scheduled", offset: -3 }), true).text, "\u22123w");
  assert.equal(L.statusLabel(t({ state: "scheduled", offset: -3 })).text, "overdue 3w");
  assert.equal(L.statusLabel(t({ state: "scheduled", offset: 0 }), true).text, "now");
  assert.equal(L.statusLabel(t({ state: "teaching" }), true).text, "teach");
});

test("linkedPracticeTopics finds practice topics filed under given notes", () => {
  const notes = [{ basename: "SUVAT", path: "M/notes/SUVAT.md" }, { basename: "Vectors", path: "M/notes/Vectors.md" }];
  const ids = ["suvat", "vec", "veck", "proof"];
  assert.deepEqual(L.linkedPracticeTopics(ids, notes, {}, new Set(["M/notes/Vectors.md"])), ["vec", "veck"]);
  assert.deepEqual(L.linkedPracticeTopics(ids, notes, { veck: "" }, new Set(["M/notes/Vectors.md"])), ["vec"]);
});

test("updateBest tracks best score and full-mark runs", () => {
  const best = {};
  const go = (g, o) => L.updateBest(best, { t: "suvat", g, o });
  assert.deepEqual(go(3, 5), { pct: 60, run: 0, bestRun: 0 });
  go(5, 5);
  assert.deepEqual(go(4, 4), { pct: 100, run: 2, bestRun: 2 });
  assert.deepEqual(go(1, 4), { pct: 100, run: 0, bestRun: 2 });
});

test("redo gap is clamped to 1 to 28 days", () => {
  const DAY = 86400000;
  assert.equal(L.redoGap(7), 7 * DAY);
  assert.equal(L.redoGap(""), 7 * DAY);
  assert.equal(L.redoGap(0.2), DAY);
  assert.equal(L.redoGap(60), 28 * DAY);
  assert.equal(L.redoGap(1), DAY);
});

test("dueMistakes only offers mistakes past their redo date, oldest first", () => {
  const DAY = 86400000;
  const now = Date.UTC(2026, 11, 27);
  const gap = L.redoGap(7);
  const old = { q: "old", d: now - 10 * DAY };
  const fresh = { q: "fresh", d: now - 2 * DAY };
  const rescheduled = { q: "again", d: now - 20 * DAY, due: now + 3 * DAY };
  const older = { q: "older", d: now - 12 * DAY };
  const list = [old, fresh, rescheduled, older];
  assert.deepEqual(L.dueMistakes(list, now, gap).map((m) => m.q), ["older", "old"]);
  assert.equal(L.nextRedo(list, now, gap), now + 3 * DAY);
  assert.equal(L.nextRedo([old], now, gap), null);
  assert.equal(L.mistakeDueAt(fresh, gap), fresh.d + 7 * DAY);
});

test("clock formats seconds as minutes and seconds", () => {
  assert.equal(L.clock(0), "0:00");
  assert.equal(L.clock(75.9), "1:15");
  assert.equal(L.clock(660), "11:00");
});
