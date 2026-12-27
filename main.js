const {
  Plugin,
  PluginSettingTab,
  Setting,
  ItemView,
  Menu,
  Notice,
  Modal,
  setIcon,
  DropdownComponent,
  ExtraButtonComponent,
  ButtonComponent,
  Platform,
} = require("obsidian");

const DAY = 86400000;
const VIEW_TYPE = "revision-tracker-view";
const DEFAULTS = { subjects: "", notesFolder: "notes", weeksToShow: 20, ladder: "1,2,4,8,12", examDate: "", calendar: "Revision calendar.md", groupBy: "subject", sortBy: "name", sortDesc: false, weeksToShowPhone: 8, view: "grid", viewPhone: "list", practiceSubject: "maths", practiceThreshold: 10, practiceRag: "A", redoDays: 7 };
const STATUS_ORDER = ["Overdue", "Due this week", "Upcoming", "Teaching", "Not started"];
const STATUS_COLOR = {
  Overdue: "var(--color-red)",
  "Due this week": "var(--color-orange)",
  Upcoming: "var(--text-muted)",
  Teaching: "var(--interactive-accent)",
  "Not started": "var(--text-faint)",
};
const PALETTE = ["#4f8cff", "#e0803a", "#34a77b", "#b05ce6", "#d9534f", "#c9a227"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const RAG_NAMES = { R: "Red", A: "Amber", G: "Green" };
const CHALLENGE_RATE = 0.125;
const isPhone = () => !!(Platform && Platform.isPhone);

const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const addWeeks = (d, n) => {
  const r = new Date(d);
  r.setDate(r.getDate() + 7 * n);
  return r;
};
const weeksBetween = (a, b) => Math.round((b - a) / (7 * DAY));

function parseDate(v) {
  if (v instanceof Date) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v == null ? "" : v).trim());
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

function mondayOf(v) {
  const d = parseDate(v);
  if (!d) return null;
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function parseLadder(s) {
  const list = String(s).split(/[,\s]+/).map(Number).filter((n) => n > 0);
  return list.length ? list : [1, 2, 4, 8, 12];
}

function parseTeach(fm, thisWeek) {
  const marks = toList(fm && fm.teach).map(mondayOf).filter(Boolean);
  const runs = [];
  for (let i = 0; i < marks.length; i += 2) {
    const start = marks[i];
    const end = i + 1 < marks.length ? marks[i + 1] : start > thisWeek ? start : thisWeek;
    runs.push(start <= end ? [start, end] : [end, start]);
  }
  return runs;
}

const REV_RE = /^(\d{4}-\d{2}-\d{2})\s+([RAG])\s*$/i;
const thisMonday = () => mondayOf(new Date());

function parseRev(fm) {
  return toList(fm && fm.rev)
    .map((s) => {
      const m = REV_RE.exec(String(s).trim());
      return m ? { week: mondayOf(m[1]), rag: m[2].toUpperCase() } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.week - b.week);
}

function weekSet(runs) {
  const set = new Set();
  for (const [s, e] of runs) for (let w = s; w <= e; w = addWeeks(w, 1)) set.add(fmt(w));
  return set;
}

function encodeTeach(keys) {
  const days = [...keys].map(parseDate).sort((a, b) => a - b);
  const out = [];
  let start = null;
  let prev = null;
  for (const d of days) {
    if (prev && weeksBetween(prev, d) === 1) {
      prev = d;
      continue;
    }
    if (start) out.push(fmt(start), fmt(prev));
    start = d;
    prev = d;
  }
  if (start) out.push(fmt(start), fmt(prev));
  return out;
}

function schedule(last, revs, ladder, thisWeek, exam) {
  if (!last) return { state: "none" };
  if (weeksBetween(last, thisWeek) < 1) return { state: "teaching" };
  let stage = 0;
  let due = addWeeks(last, ladder[0]);
  let rag = null;
  for (const r of revs) {
    if (r.week < last) continue;
    stage = r.rag === "G" ? Math.min(stage + 1, ladder.length - 1) : r.rag === "R" ? 0 : stage;
    due = addWeeks(r.week, ladder[stage]);
    rag = r.rag;
  }
  if (exam && exam >= thisWeek) {
    const cap = addWeeks(mondayOf(exam), -1);
    if (due > cap) due = cap < thisWeek ? thisWeek : cap;
  }
  return { state: "scheduled", due, rag, offset: weeksBetween(thisWeek, due) };
}

function cellState(date, topic) {
  if (topic.set.has(fmt(date))) return "on";
  if (topic.first && date > topic.first && date < topic.last) return "gap";
  return "";
}

function toggleWeek(fm, key, thisWeek) {
  const runs = parseTeach(fm, thisWeek);
  const open = toList(fm && fm.teach).map(mondayOf).filter(Boolean).length % 2 === 1;
  const openEnd = open ? fmt(runs[runs.length - 1][1]) : null;
  const set = weekSet(runs);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  const list = encodeTeach(set);
  if (open && key !== openEnd && list[list.length - 1] === openEnd) list.pop();
  if (list.length) fm.teach = list;
  else delete fm.teach;
}

function addRev(fm, key, rag) {
  const list = toList(fm.rev)
    .map(String)
    .filter((x) => {
      const m = mondayOf(x.split(/\s+/)[0]);
      return !m || fmt(m) !== key;
    });
  list.push(`${key} ${rag}`);
  list.sort();
  fm.rev = list;
}

function dropRev(fm) {
  const list = toList(fm.rev).map(String);
  let at = -1;
  let latest = null;
  list.forEach((x, i) => {
    const m = REV_RE.exec(x.trim());
    const week = m && mondayOf(m[1]);
    if (week && (!latest || week >= latest)) {
      latest = week;
      at = i;
    }
  });
  if (at < 0) return;
  list.splice(at, 1);
  if (list.length) fm.rev = list;
  else delete fm.rev;
}

async function writeFm(app, file, fn) {
  for (let i = 0; i < 3; i++) {
    try {
      await app.fileManager.processFrontMatter(file, fn);
      return;
    } catch (e) {
      if (i === 2) {
        console.error(e);
        new Notice("Revision Tracker: could not save changes");
      } else {
        await new Promise((r) => setTimeout(r, 200 * (i + 1)));
      }
    }
  }
}

function statusLabel(t, compact) {
  const s = t.sched;
  if (s.state === "teaching") return { text: compact ? "teach" : "teaching", cls: "teaching" };
  if (s.state !== "scheduled") return { text: compact ? "\u2013" : "not started", cls: "idle" };
  if (s.offset < 0) return { text: compact ? `\u2212${-s.offset}w` : `overdue ${-s.offset}w`, cls: "overdue" };
  if (s.offset === 0) return { text: compact ? "now" : "due now", cls: "due" };
  return { text: compact ? `${s.offset}w` : `due in ${s.offset}w`, cls: "ok" };
}

function isHidden(v) {
  return v === false || (v != null && /^(false|no|off|0|hide|hidden)$/i.test(String(v).trim()));
}

function statusGroup(t) {
  const s = t.sched;
  if (s.state === "teaching") return "Teaching";
  if (s.state !== "scheduled") return "Not started";
  return s.offset < 0 ? "Overdue" : s.offset === 0 ? "Due this week" : "Upcoming";
}

function sortKey(t, by) {
  if (by === "start") return t.first ? +t.first : null;
  if (by === "end") return t.last ? +t.last : null;
  if (t.sched.state === "scheduled") return t.sched.offset;
  return t.sched.state === "teaching" ? 1e6 : 2e6;
}

function compareTopics(by, desc) {
  const dir = desc ? -1 : 1;
  const nat = (a, b) => a.file.basename.localeCompare(b.file.basename, undefined, { numeric: true });
  return (a, b) => {
    if (by !== "start" && by !== "end" && by !== "overdue") return dir * nat(a, b);
    const ka = sortKey(a, by);
    const kb = sortKey(b, by);
    if (ka == null || kb == null) return ka == null && kb == null ? nat(a, b) : ka == null ? 1 : -1;
    return dir * (ka - kb) || nat(a, b);
  };
}

function arrange(groups, groupBy, sortBy, desc) {
  const all = groups.flatMap((g) => g.topics);
  let out;
  if (groupBy === "status") out = STATUS_ORDER.map((name) => ({ name, topics: all.filter((t) => statusGroup(t) === name) }));
  else if (groupBy === "none") out = [{ name: "All topics", topics: all }];
  else out = groups.map((g) => ({ name: g.name, topics: [...g.topics] }));
  const cmp = compareTopics(sortBy, desc);
  return out.filter((g) => g.topics.length).map((g) => ({ name: g.name, topics: g.topics.sort(cmp) }));
}

function revisionWeeks(topics) {
  const set = new Set();
  for (const t of topics) for (const r of t.revs) set.add(fmt(r.week));
  return set;
}

function weekStreak(active, holidays, thisWeek) {
  const done = active.has(fmt(thisWeek));
  let weeks = done ? 1 : 0;
  let w = addWeeks(thisWeek, -1);
  for (let i = 0; i < 520; i++, w = addWeeks(w, -1)) {
    const k = fmt(w);
    if (active.has(k)) weeks++;
    else if (!holidays.has(k)) break;
  }
  return { weeks, thisWeek: done };
}

function ragSummary(topics) {
  const out = { R: 0, A: 0, G: 0 };
  for (const t of topics) if (t.sched.rag) out[t.sched.rag]++;
  return out;
}

function movedToGreen(topics, thisKey) {
  return topics.filter((t) => {
    const n = t.revs.length;
    return n > 0 && fmt(t.revs[n - 1].week) === thisKey && t.revs[n - 1].rag === "G" && (n < 2 || t.revs[n - 2].rag !== "G");
  });
}

function examInfo(exam, thisWeek, topics) {
  if (!exam) return null;
  const weeks = weeksBetween(thisWeek, mondayOf(exam));
  if (weeks < 0) return null;
  return { weeks, neverRevised: topics.filter((t) => t.sched.state === "scheduled" && !t.sched.rag) };
}

const shortDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

function parseCalendar(fm) {
  const holidays = new Set(
    toList(fm && fm.holidays)
      .map(mondayOf)
      .filter(Boolean)
      .map(fmt)
  );
  const testsByWeek = new Map();
  for (const raw of toList(fm && fm.tests).map(String)) {
    const parts = raw.split("|").map((x) => x.trim());
    const week = mondayOf(parts[0]);
    if (!week) continue;
    const three = parts.length >= 3;
    const test = { raw, week, subject: three ? parts[1] : "", label: (three ? parts.slice(2).join(" | ") : parts[1]) || "Test" };
    const key = fmt(week);
    if (!testsByWeek.has(key)) testsByWeek.set(key, []);
    testsByWeek.get(key).push(test);
  }
  return { holidays, testsByWeek };
}

const testString = (week, subject, label) => `${week} | ${subject} | ${label}`;

function toggleHoliday(fm, key) {
  const set = new Set(
    toList(fm.holidays)
      .map(mondayOf)
      .filter(Boolean)
      .map(fmt)
  );
  if (set.has(key)) set.delete(key);
  else set.add(key);
  fm.holidays = [...set].sort();
}

function addTest(fm, week, subject, label, oldRaw) {
  const list = toList(fm.tests)
    .map(String)
    .filter((x) => x !== oldRaw);
  list.push(testString(week, subject, label));
  fm.tests = list.sort();
}

function dropTest(fm, raw) {
  fm.tests = toList(fm.tests)
    .map(String)
    .filter((x) => x !== raw);
}

async function editCalendar(plugin, fn) {
  const { vault } = plugin.app;
  const path = plugin.calendarPath();
  let file = vault.getAbstractFileByPath(path);
  if (!file) {
    const dir = path.split("/").slice(0, -1).join("/");
    try {
      if (dir && !vault.getAbstractFileByPath(dir)) await vault.createFolder(dir);
      file = await vault.create(
        path,
        "---\nholidays: []\ntests: []\n---\n\nWeeks marked as holidays, and tests written as `week | subject | label`. Used by the Revision Tracker.\n"
      );
    } catch (e) {
      file = vault.getAbstractFileByPath(path);
      if (!file) {
        console.error(e);
        new Notice("Revision Tracker: could not create the calendar note");
        return;
      }
    }
  }
  if (!file.extension) {
    new Notice("Revision Tracker: the calendar path is a folder");
    return;
  }
  await writeFm(plugin.app, file, fn);
}

class TestModal extends Modal {
  constructor(app, subjects, initial, onSubmit) {
    super(app);
    this.subjects = subjects;
    this.onSubmit = onSubmit;
    this.v = Object.assign({ week: fmt(mondayOf(new Date())), subject: "", label: "", raw: "" }, initial);
  }

  onOpen() {
    const { contentEl } = this;
    const editing = !!this.v.raw;
    contentEl.createEl("h3", { text: editing ? "Edit test" : "Add test" });
    new Setting(contentEl).setName("Subject").addDropdown((d) => {
      d.addOption("", "All subjects");
      for (const name of this.subjects) d.addOption(name, name);
      d.setValue(this.v.subject).onChange((x) => (this.v.subject = x));
    });
    new Setting(contentEl)
      .setName("Week")
      .setDesc("Any date in the week of the test.")
      .addText((t) => {
        t.inputEl.type = "date";
        t.setValue(this.v.week).onChange((x) => (this.v.week = x));
      });
    new Setting(contentEl).setName("Label").addText((t) => {
      t.setPlaceholder("Pure test").setValue(this.v.label).onChange((x) => (this.v.label = x));
    });
    new Setting(contentEl).addButton((b) => b.setButtonText(editing ? "Save" : "Add").setCta().onClick(() => this.submit()));
  }

  submit() {
    const week = mondayOf(this.v.week);
    if (!week) {
      new Notice("Pick a valid date");
      return;
    }
    this.close();
    this.onSubmit({ week: fmt(week), subject: this.v.subject, label: this.v.label.trim() || "Test", raw: this.v.raw });
  }

  onClose() {
    this.contentEl.empty();
  }
}

class TrackerView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.timer = null;
    this.scroller = null;
    this.week = null;
  }

  getViewType() {
    return VIEW_TYPE;
  }

  getDisplayText() {
    return "Revision tracker";
  }

  getIcon() {
    return "calendar-range";
  }

  async onOpen() {
    const { vault, metadataCache } = this.plugin.app;
    this.registerEvent(metadataCache.on("changed", (f) => this.plugin.inScope(f.path) && this.refresh()));
    for (const ev of ["rename", "delete", "create"]) this.registerEvent(vault.on(ev, () => this.refresh()));
    const checkWeek = () => this.week && this.week !== fmt(thisMonday()) && this.draw();
    this.registerDomEvent(window, "focus", checkWeek);
    this.registerInterval(window.setInterval(checkWeek, 60000));
    this.draw();
  }

  async onClose() {
    clearTimeout(this.timer);
  }

  refresh() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.draw(), 150);
  }

  draw() {
    const plugin = this.plugin;
    const el = this.contentEl;
    const keepX = this.scroller ? this.scroller.scrollLeft : null;
    const keepY = el.scrollTop;
    el.empty();
    el.addClass("rt-root");
    const wrap = el.createDiv({ cls: "rt-wrap" });

    const thisWeek = thisMonday();
    this.week = fmt(thisWeek);
    const found = plugin.collect(thisWeek);
    if (!found.length) {
      wrap.createDiv({
        cls: "rt-empty",
        text: `No topic notes found. Put them in <subject>/${plugin.settings.notesFolder}/ or list your subject folders in the plugin settings.`,
      });
      return;
    }

    const s = plugin.settings;
    const mode = (isPhone() ? s.viewPhone : s.view) === "list" ? "list" : "grid";
    const cal = plugin.calendar();
    const all = found.flatMap((g) => g.topics);
    this.colours = new Map(plugin.sources().map((x, i) => [x.name, PALETTE[i % PALETTE.length]]));
    this.controls(wrap, mode, all);
    this.insights(wrap, all, cal, thisWeek);
    this.scroller = null;
    if (mode === "list") this.list(wrap, found, cal, thisWeek);
    else this.grid(wrap, found, cal, thisWeek, keepX);
    el.scrollTop = keepY;
  }

  topicColor(t) {
    const base = PALETTE[t.si % PALETTE.length];
    return t.color && window.CSS && CSS.supports("color", String(t.color)) ? String(t.color) : base;
  }

  heading(parent, g, color, ragCounts) {
    const plugin = this.plugin;
    const folded = plugin.collapsed.has(g.name);
    const dueCount = g.topics.filter((t) => t.sched.state === "scheduled" && t.sched.offset <= 0).length;
    const sub = parent.createDiv({ cls: "rt-subject" });
    sub.style.setProperty("--rt-color", color);
    const self = sub.createDiv({ cls: ["tree-item-self", "is-clickable", "rt-group"] });
    const icon = self.createDiv({ cls: folded ? ["tree-item-icon", "collapse-icon", "rt-folded"] : ["tree-item-icon", "collapse-icon"] });
    setIcon(icon, "right-triangle");
    self.createSpan({ cls: "rt-dot" });
    self.createDiv({ cls: "tree-item-inner", text: g.name });
    if (ragCounts) {
      const rs = self.createDiv({ cls: "rt-ragsum", attr: { title: "Topics by latest revision rating" } });
      for (const r of ["G", "A", "R"]) if (ragCounts[r]) rs.createSpan({ cls: "rt-ragsum-item", text: String(ragCounts[r]), attr: { "data-rag": r } });
    }
    if (dueCount && ragCounts) {
      self.createDiv({ cls: "tree-item-flair-outer" }).createSpan({ cls: "tree-item-flair", text: `${dueCount} due` });
    }
    self.onclick = () => {
      if (folded) plugin.collapsed.delete(g.name);
      else plugin.collapsed.add(g.name);
      this.draw();
    };
    return folded;
  }

  grid(wrap, found, cal, thisWeek, keepX) {
    const plugin = this.plugin;
    const { groupBy, sortBy, sortDesc } = plugin.settings;
    const thisKey = fmt(thisWeek);
    const phone = isPhone();
    const wanted = Number(phone ? plugin.settings.weeksToShowPhone : plugin.settings.weeksToShow) || (phone ? 8 : 20);
    const n = Math.max(1, Math.min(104, wanted));
    const first = addWeeks(thisWeek, 2 - n);
    const weeks = Array.from({ length: n }, (_, i) => addWeeks(first, i));
    const groups = arrange(found, groupBy, sortBy, sortDesc);

    const scroller = wrap.createDiv({ cls: "rt-scroll" });
    const grid = scroller.createDiv({ cls: "rt-grid" });
    grid.style.setProperty("--rt-weeks", String(n));
    this.scroller = scroller;

    const head = grid.createDiv({ cls: "rt-row" });
    head.createDiv({ cls: ["rt-title", "rt-head"] });
    weeks.forEach((w, i) => {
      const key = fmt(w);
      const cls = ["rt-wk"];
      if (key === thisKey) cls.push("now");
      if (cal.holidays.has(key)) cls.push("hol");
      const c = head.createDiv({ cls });
      c.createSpan({ text: i === 0 || w.getDate() <= 7 ? MONTHS[w.getMonth()] : "" });
      c.createSpan({ text: String(w.getDate()) });
      c.onclick = (e) => this.weekMenu(e, key);
      c.oncontextmenu = (e) => {
        e.preventDefault();
        this.weekMenu(e, key);
      };
    });
    head.createDiv({ cls: "rt-head" });

    const events = grid.createDiv({ cls: "rt-row" });
    events.createDiv({ cls: ["rt-title", "rt-head"] }).createSpan({ cls: "rt-tag", text: "Tests" });
    for (const w of weeks) {
      const key = fmt(w);
      const tests = cal.testsByWeek.get(key) || [];
      const cell = events.createDiv({ cls: cal.holidays.has(key) ? ["rt-ev", "hol"] : ["rt-ev"] });
      if (cal.holidays.has(key)) cell.setAttr("title", "Holiday");
      if (tests.length) {
        const flag = cell.createSpan({ cls: "rt-flag" });
        setIcon(flag, "flag");
        flag.style.color = this.colours.get(tests[0].subject) || "var(--text-muted)";
        flag.setAttr("title", tests.map((t) => (t.subject ? `${t.subject}: ` : "") + t.label).join("\n"));
        flag.onclick = (e) => {
          e.stopPropagation();
          this.testMenu(e, tests);
        };
      }
      cell.onclick = (e) => this.weekMenu(e, key);
      cell.oncontextmenu = (e) => {
        e.preventDefault();
        this.weekMenu(e, key);
      };
    }
    events.createDiv({ cls: "rt-head" });

    for (const g of groups) {
      const headed = groupBy !== "none";
      const color = groupBy === "status" ? STATUS_COLOR[g.name] : PALETTE[g.topics[0].si % PALETTE.length];
      const folded = headed && this.heading(grid, g, color, groupBy === "subject" ? ragSummary(g.topics) : null);
      if (!folded) for (const t of g.topics) this.row(grid, t, weeks, thisWeek, groupBy !== "subject", cal);
    }

    requestAnimationFrame(() => {
      scroller.scrollLeft = keepX == null ? scroller.scrollWidth : keepX;
    });
  }

  list(wrap, found, cal, thisWeek) {
    const groups = arrange(found, "status", "overdue", false).filter((g) => g.name !== "Not started");
    const box = wrap.createDiv({ cls: "rt-list" });
    if (!groups.length) {
      box.createDiv({ cls: "rt-empty", text: "Nothing is scheduled yet. Mark the weeks each topic was taught to start its revision schedule." });
      return;
    }
    for (const g of groups) {
      if (this.heading(box, g, STATUS_COLOR[g.name], null)) continue;
      for (const t of g.topics) this.card(box, t, thisWeek, cal);
    }
  }

  card(box, t, thisWeek, cal) {
    const app = this.plugin.app;
    const thisKey = fmt(thisWeek);
    const c = box.createDiv({ cls: "rt-card" });
    c.style.setProperty("--rt-color", this.topicColor(t));

    const top = c.createDiv({ cls: "rt-card-top" });
    const title = top.createDiv({ cls: "rt-card-title", attr: { title: t.file.path } });
    title.createSpan({ cls: "rt-tag", text: `${t.subject} \u00b7 ` });
    title.createSpan({ text: t.title });
    title.onclick = () => app.workspace.getLeaf(true).openFile(t.file);
    const lab = statusLabel(t);
    top.createSpan({ cls: ["rt-state", lab.cls], text: lab.text });

    const mid = c.createDiv({ cls: "rt-card-mid" });
    const revMap = new Map(t.revs.map((r) => [fmt(r.week), r.rag]));
    const bar = mid.createDiv({ cls: "rt-mini", attr: { title: "Last 8 weeks" } });
    for (let i = 7; i >= 0; i--) {
      const w = addWeeks(thisWeek, -i);
      const key = fmt(w);
      const st = cellState(w, t);
      const cls = ["rt-mini-cell"];
      if (st) cls.push(st);
      if (key === thisKey) cls.push("now");
      if (cal.holidays.has(key)) cls.push("hol");
      const d = bar.createDiv({ cls });
      if (revMap.has(key)) d.dataset.rag = revMap.get(key);
    }
    this.history(mid, t);
    this.progress(mid, t, thisKey);

    const btns = c.createDiv({ cls: "rt-card-btns" });
    const logged = revMap.get(thisKey);
    for (const r of ["R", "A", "G"]) {
      const b = btns.createEl("button", { text: RAG_NAMES[r], cls: "rt-rag-btn", attr: { "data-rag": r } });
      if (logged === r) b.addClass("is-on");
      b.onclick = () => writeFm(app, t.file, (fm) => addRev(fm, fmt(thisMonday()), r));
    }
    const more = btns.createEl("button", { cls: "rt-more", attr: { "aria-label": "More actions" } });
    setIcon(more, "more-horizontal");
    more.onclick = (e) => this.cellMenu(e, t, thisKey);
  }

  history(parent, t) {
    const recent = t.revs.slice(-5);
    if (!recent.length) return;
    const h = parent.createDiv({ cls: "rt-hist", attr: { title: recent.map((r) => `${shortDate(r.week)}: ${RAG_NAMES[r.rag]}`).join("\n") } });
    for (const r of recent) h.createSpan({ cls: "rt-hist-dot", attr: { "data-rag": r.rag } });
  }

  progress(parent, t, thisKey) {
    const p = this.plugin.practiceProgress(t.file, thisKey);
    if (!p || !p.count) return;
    const el = parent.createDiv({ cls: p.count >= p.goal ? ["rt-goal", "is-done"] : ["rt-goal"] });
    el.setAttr("title", `${p.count} practice question${p.count === 1 ? "" : "s"} this week; the week counts as revised after ${p.goal}`);
    el.createDiv({ cls: "rt-goal-bar" }).style.setProperty("--rt-goal", `${Math.min(100, (100 * p.count) / p.goal)}%`);
    el.createSpan({ text: `${Math.min(p.count, p.goal)}/${p.goal}` });
  }

  insights(wrap, all, cal, thisWeek) {
    const plugin = this.plugin;
    const box = wrap.createDiv({ cls: "rt-insights" });
    const item = (icon, text, title, cls) => {
      const el = box.createDiv({ cls: cls ? ["rt-insight", cls] : ["rt-insight"] });
      setIcon(el.createSpan({ cls: "rt-insight-icon" }), icon);
      el.createSpan({ text });
      if (title) el.setAttr("title", title);
      return el;
    };
    const st = weekStreak(revisionWeeks(all), cal.holidays, thisWeek);
    let text = st.weeks ? `${st.weeks}-week streak` : "No streak yet";
    if (!st.thisWeek) text += st.weeks ? " \u00b7 revise this week to keep it" : " \u00b7 log a revision to start one";
    item("flame", text, "Weeks in a row with at least one revision logged. Holiday weeks don't break a streak.", st.thisWeek ? "is-hot" : "");

    const ex = examInfo(parseDate(plugin.settings.examDate), thisWeek, all);
    if (ex) {
      const n = ex.neverRevised.length;
      const t = ex.weeks === 0 ? "Exam this week" : `Exam in ${ex.weeks} week${ex.weeks === 1 ? "" : "s"}`;
      item("graduation-cap", n ? `${t} \u00b7 ${n} topic${n === 1 ? "" : "s"} not yet revised` : t, n ? ex.neverRevised.map((x) => x.title).join("\n") : "", n ? "is-warn" : "");
    }

    const P = plugin.settings.practice;
    const gap = redoGap(plugin.settings.redoDays);
    const redos = dueMistakes(P.mistakes, Date.now(), gap).length;
    if (redos) {
      const el = item("rotate-ccw", `${redos} redo${redos === 1 ? "" : "s"} due`, "Questions you lost marks on, ready to redo. Click to start.", "is-warn");
      el.addClass("is-clickable");
      el.onclick = () => plugin.openPractice({ mode: "mistakes", ids: [], label: "redos" });
    }

    const green = movedToGreen(all, fmt(thisWeek));
    if (green.length) item("trending-up", `Moved to green: ${green.map((x) => x.title).join(", ")}`, "", "is-good");
  }

  controls(el, mode, all) {
    const plugin = this.plugin;
    const s = plugin.settings;
    const phone = isPhone();
    const bar = el.createDiv({ cls: "rt-controls" });
    const save = async () => {
      await plugin.saveData(s);
      this.draw();
    };
    const pick = (label, key, options) => {
      const wrap = bar.createDiv({ cls: "rt-control" });
      wrap.createSpan({ text: label });
      new DropdownComponent(wrap)
        .addOptions(Object.fromEntries(options))
        .setValue(s[key])
        .onChange((v) => {
          s[key] = v;
          save();
        });
    };
    pick("View", phone ? "viewPhone" : "view", [["grid", "Grid"], ["list", "Due list"]]);
    if (mode === "grid") {
      pick("Group", "groupBy", [["subject", "Subject"], ["status", "Status"], ["none", "None"]]);
      pick("Sort", "sortBy", [["name", "Name"], ["start", "Start date"], ["end", "End date"], ["overdue", "Overdue"]]);
      new ExtraButtonComponent(bar)
        .setIcon(s.sortDesc ? "arrow-down-wide-narrow" : "arrow-up-narrow-wide")
        .setTooltip("Reverse sort order")
        .onClick(() => {
          s.sortDesc = !s.sortDesc;
          save();
        });
    }
    bar.createDiv({ cls: "rt-spacer" });
    if (phone && mode === "grid") {
      const edit = new ButtonComponent(bar).setButtonText(plugin.editWeeks ? "Done editing" : "Edit weeks").onClick(() => {
        plugin.editWeeks = !plugin.editWeeks;
        this.draw();
      });
      if (plugin.editWeeks) edit.setCta();
    }
    const due = all.filter((t) => t.sched.state === "scheduled" && t.sched.offset <= 0).length;
    const rev = new ButtonComponent(bar).setButtonText(due ? `Revise due (${due})` : "Revise due").onClick(() => plugin.reviseDue());
    if (due) rev.setCta();
    new ButtonComponent(bar).setButtonText("Add test").onClick(() => plugin.openTestModal({}));
  }

  topicItems(m, t) {
    const plugin = this.plugin;
    const app = plugin.app;
    for (const r of ["R", "A", "G"]) {
      m.addItem((i) =>
        i.setTitle(`Revised this week: ${RAG_NAMES[r]}`).onClick(() => writeFm(app, t.file, (fm) => addRev(fm, fmt(thisMonday()), r)))
      );
    }
    if (t.revs.length) {
      m.addItem((i) => i.setTitle("Undo last revision").onClick(() => writeFm(app, t.file, (fm) => dropRev(fm))));
    }
    m.addItem((i) => i.setTitle("Practise this topic").setIcon("pencil").onClick(() => plugin.practiseTopics([t], t.title)));
    m.addItem((i) => i.setTitle("Open note").setIcon("file-text").onClick(() => app.workspace.getLeaf(true).openFile(t.file)));
  }

  weekItems(m, key) {
    const plugin = this.plugin;
    const isHoliday = plugin.calendar().holidays.has(key);
    const label = shortDate(parseDate(key));
    m.addItem((i) =>
      i
        .setTitle(isHoliday ? `Remove holiday (week of ${label})` : `Mark week of ${label} as holiday`)
        .setIcon("sun")
        .onClick(() => editCalendar(plugin, (fm) => toggleHoliday(fm, key)))
    );
    m.addItem((i) => i.setTitle(`Add test in week of ${label}`).setIcon("flag").onClick(() => plugin.openTestModal({ week: key })));
  }

  weekMenu(evt, key) {
    const m = new Menu();
    this.weekItems(m, key);
    m.showAtMouseEvent(evt);
  }

  cellMenu(evt, t, key) {
    const app = this.plugin.app;
    const m = new Menu();
    const label = shortDate(parseDate(key));
    m.addItem((i) =>
      i
        .setTitle(t.set.has(key) ? `Unmark taught (week of ${label})` : `Mark taught (week of ${label})`)
        .setIcon("check")
        .onClick(() => writeFm(app, t.file, (fm) => toggleWeek(fm, key, thisMonday())))
    );
    m.addSeparator();
    this.topicItems(m, t);
    m.addSeparator();
    this.weekItems(m, key);
    m.showAtMouseEvent(evt);
  }

  testMenu(evt, tests) {
    const plugin = this.plugin;
    const m = new Menu();
    tests.forEach((t, idx) => {
      if (idx) m.addSeparator();
      const name = (t.subject ? `${t.subject}: ` : "") + t.label;
      m.addItem((i) =>
        i
          .setTitle(`Edit ${name}`)
          .setIcon("pencil")
          .onClick(() => plugin.openTestModal({ week: fmt(t.week), subject: t.subject, label: t.label, raw: t.raw }))
      );
      m.addItem((i) =>
        i
          .setTitle(`Delete ${name}`)
          .setIcon("trash-2")
          .onClick(() => editCalendar(plugin, (fm) => dropTest(fm, t.raw)))
      );
    });
    m.showAtMouseEvent(evt);
  }

  row(grid, t, weeks, thisWeek, showSubject, cal) {
    const plugin = this.plugin;
    const thisKey = fmt(thisWeek);
    const phone = isPhone();
    const row = grid.createDiv({ cls: "rt-row" });
    row.style.setProperty("--rt-color", this.topicColor(t));

    const title = row.createDiv({ cls: "rt-title", attr: { title: t.file.path } });
    if (showSubject) title.createSpan({ cls: "rt-tag", text: `${t.subject} \u00b7 ` });
    title.createSpan({ text: t.title });
    title.onclick = () => plugin.app.workspace.getLeaf(true).openFile(t.file);

    const revMap = new Map(t.revs.map((r) => [fmt(r.week), r.rag]));
    const dueKey = t.sched.state === "scheduled" ? fmt(t.sched.due) : null;

    for (const w of weeks) {
      const key = fmt(w);
      const st = cellState(w, t);
      const cls = ["rt-cell"];
      if (st) cls.push(st);
      if (st === "on") {
        if (!cellState(addWeeks(w, -1), t)) cls.push("s");
        if (!cellState(addWeeks(w, 1), t)) cls.push("e");
      }
      if (key === thisKey) cls.push("now");
      if (cal.holidays.has(key)) cls.push("hol");
      if (key === dueKey) cls.push(t.sched.offset < 0 ? "overdue" : "due");
      const cell = row.createDiv({ cls });
      if (revMap.has(key)) cell.dataset.rag = revMap.get(key);
      cell.onclick = (e) => {
        if (phone && !plugin.editWeeks) this.cellMenu(e, t, key);
        else writeFm(plugin.app, t.file, (fm) => toggleWeek(fm, key, thisMonday()));
      };
      cell.oncontextmenu = (e) => {
        e.preventDefault();
        this.cellMenu(e, t, key);
      };
    }

    const status = row.createDiv({ cls: "rt-status" });
    if (t.sched.rag) status.dataset.rag = t.sched.rag;
    if (!phone) status.createSpan({ cls: "rt-count", text: t.set.size ? `${t.set.size}w` : "" });
    const lab = statusLabel(t, phone);
    status.createSpan({ cls: ["rt-state", lab.cls], text: lab.text });
    if (!phone) this.progress(status, t, thisKey);
    status.onclick = (evt) => {
      const m = new Menu();
      this.topicItems(m, t);
      m.showAtMouseEvent(evt);
    };
  }
}

class RevisionSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    const s = this.plugin.settings;
    containerEl.empty();
    const add = (name, desc, key, numeric) =>
      new Setting(containerEl)
        .setName(name)
        .setDesc(desc)
        .addText((t) =>
          t.setValue(String(s[key])).onChange(async (v) => {
            s[key] = numeric ? Number(v) || DEFAULTS[key] : v.trim();
            await this.plugin.saveData(s);
            this.plugin.refreshAll();
          })
        );
    add("Subject folders", "Comma separated, in display order. Leave empty to use every top-level folder that has a notes subfolder.", "subjects");
    add("Notes subfolder", "Name of the folder inside each subject that holds the topic notes.", "notesFolder");
    add("Calendar note", "Note that stores holidays and tests. It is created the first time you add one.", "calendar");
    add("Weeks to show", "Number of week columns in the grid.", "weeksToShow", true);
    add("Weeks to show on phone", "Number of week columns in the grid on a phone.", "weeksToShowPhone", true);
    add("Revision intervals", "Weeks between revisions, one value per stage, comma separated.", "ladder");
    add("Practice subject", "Subject folder that practice-page questions are filed under, for example maths.", "practiceSubject");
    add("Practice questions per week", "A topic is marked revised for a week once more than this many practice questions are imported for it that week.", "practiceThreshold", true);
    add("Redo gap (days)", "How long after a mistake its question comes back in Redo due, from 1 to 28 days. A failed redo comes back after the same gap.", "redoDays", true);
    add("Default practice rating", "R, A or G. Used for the automatic revision when the topic has no rating yet; otherwise its latest rating is reused.", "practiceRag");
    add("Exam date", "Optional, YYYY-MM-DD. No revision is scheduled later than the week before.", "examDate");
  }
}

/* ---------- practice import (from the A-level practice page) ---------- */
const ETYPE_LABELS = [["knowledge", "Knowledge"], ["wrong term", "Wrong term"], ["method error", "Method error"], ["misread", "Misread"], ["timing", "Timing"]];
const PRACTICE_GUESS = {
  suvat: "suvat", vt: "suvat", vert: "suvat", chase: "suvat", proj: "suvat", calc: "suvat",
  veck: "vectors", vec: "vectors", vgeo: "vectors", rel: "vectors",
  newton: "forces", conn: "forces", fric: "forces", forces: "forces",
  sdata: "sampling", regr: "sampling",
  prob: "probability", tree: "probability", binom: "probability", normal: "probability", htbin: "probability", htnorm: "probability",
  diff: "differentiation", implicit: "differentiation", integ: "integration", intTech: "integration", de: "integration",
  seq: "algebraic methods", bexp: "algebraic methods", numer: "algebraic methods",
  trig: "trigonometry", explog: "logarithm", param: "graphs", func: "functions", proof: "proofs",
};

function decodePractice(text) {
  let t = String(text || "").trim();
  const m = /[?&]data=([^&\s]+)/.exec(t);
  if (m) t = decodeURIComponent(m[1]);
  if (!t.startsWith("{")) {
    const b = t.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
    t = decodeURIComponent(Array.from(bin, (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""));
  }
  const d = JSON.parse(t);
  if (!d || d.v !== 1 || !Array.isArray(d.items)) throw new Error("not a practice session");
  return d.items
    .filter((x) => x && typeof x.k === "string" && Number.isSafeInteger(x.g) && Number.isSafeInteger(x.o) && x.o > 0 && x.g >= 0 && x.g <= x.o)
    .map((x) => ({
      k: x.k, t: String(x.t), tn: String(x.tn || x.t), q: String(x.q || ""), g: x.g, o: x.o, d: Number(x.d) || Date.now(),
      e: (Array.isArray(x.e) ? x.e : []).map((e) => ({
        p: String(e.p || ""), c: String(e.c || ""), m: String(e.m || ""),
        ty: ETYPE_LABELS.some((t) => t[0] === e.ty) ? e.ty : "", nt: String(e.nt || "").trim(),
      })),
    }));
}

function practiceNote(notes, topicId, map) {
  const saved = map[topicId];
  if (saved === "") return null;
  const guess = PRACTICE_GUESS[topicId];
  return notes.find((n) => n.basename === saved) || notes.find((n) => guess && n.basename.toLowerCase() === guess) || null;
}

function linkedPracticeTopics(ids, notes, map, paths) {
  return ids.filter((id) => {
    const n = practiceNote(notes, id, map);
    return !!n && paths.has(n.path);
  });
}

function redoGap(days) {
  return Math.max(1, Math.min(28, Math.round(Number(days) || 7))) * DAY;
}

function mistakeDueAt(m, gap) {
  return m.due != null ? m.due : (m.d || 0) + gap;
}

function dueMistakes(list, now, gap) {
  return list.filter((m) => mistakeDueAt(m, gap) <= now).sort((a, b) => mistakeDueAt(a, gap) - mistakeDueAt(b, gap));
}

function nextRedo(list, now, gap) {
  const later = list.map((m) => mistakeDueAt(m, gap)).filter((t) => t > now);
  return later.length ? Math.min(...later) : null;
}

const clock = (secs) => `${Math.floor(secs / 60)}:${pad(Math.floor(secs % 60))}`;

function updateBest(best, item) {
  const b = best[item.t] || { pct: 0, run: 0, bestRun: 0 };
  b.pct = Math.max(b.pct, Math.round((100 * item.g) / item.o));
  b.run = item.g === item.o ? b.run + 1 : 0;
  b.bestRun = Math.max(b.bestRun, b.run);
  best[item.t] = b;
  return b;
}

function latestRag(fm) {
  const revs = parseRev(fm);
  return revs.length ? revs[revs.length - 1].rag : null;
}

class PasteModal extends Modal {
  constructor(app, onSubmit) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h3", { text: "Import practice session" });
    contentEl.createEl("p", { text: "Paste the text copied from the practice page's Revision log.", cls: "setting-item-description" });
    this.area = contentEl.createEl("textarea", { cls: "rt-paste" });
    this.area.rows = 6;
    new Setting(contentEl).addButton((b) => b.setButtonText("Continue").setCta().onClick(() => {
      const v = this.area.value;
      this.close();
      this.onSubmit(v);
    }));
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then((t) => { if (t && t.includes('"items"') && !this.area.value) this.area.value = t; }, () => {});
    }
  }

  onClose() {
    this.contentEl.empty();
  }
}

class PracticeModal extends Modal {
  constructor(plugin, items, notes, subject) {
    super(plugin.app);
    this.plugin = plugin;
    this.items = items;
    this.notes = notes;
    this.subject = subject;
    this.hr = plugin.habitRadar();
    this.sendHr = !!this.hr;
    this.topics = new Map();
    for (const it of items) {
      if (!this.topics.has(it.t)) this.topics.set(it.t, { id: it.t, name: it.tn, items: [] });
      this.topics.get(it.t).items.push(it);
    }
    for (const t of this.topics.values()) {
      const found = practiceNote(notes, t.id, plugin.settings.practice.map);
      t.note = found ? found.path : "";
    }
  }

  onOpen() {
    const { contentEl } = this;
    const g = this.items.reduce((s, x) => s + x.g, 0);
    const o = this.items.reduce((s, x) => s + x.o, 0);
    const errs = this.items.reduce((s, x) => s + x.e.filter((e) => e.ty || e.nt).length, 0);
    contentEl.createEl("h3", { text: "Import practice session" });
    contentEl.createEl("p", { text: `${this.items.length} new question${this.items.length === 1 ? "" : "s"}, ${g}/${o} marks, ${errs} error${errs === 1 ? "" : "s"} noted. Choose which ${this.subject} note each practice topic belongs to.`, cls: "setting-item-description" });
    for (const t of this.topics.values()) {
      const tg = t.items.reduce((s, x) => s + x.g, 0);
      const to = t.items.reduce((s, x) => s + x.o, 0);
      new Setting(contentEl)
        .setName(t.name)
        .setDesc(`${t.items.length} question${t.items.length === 1 ? "" : "s"}, ${tg}/${to} marks`)
        .addDropdown((d) => {
          d.addOption("", "Do not track");
          for (const n of this.notes) d.addOption(n.path, n.basename);
          d.setValue(t.note).onChange((v) => (t.note = v));
        });
    }
    if (this.hr) {
      new Setting(contentEl)
        .setName("Send to Habit Radar")
        .setDesc(this.hr.settings.revisionEnabled ? "Adds marks to today's revision score and errors to the subject error log." : "Revision score is off in Habit Radar, so only errors are added to the subject error log.")
        .addToggle((tg) => tg.setValue(true).onChange((v) => (this.sendHr = v)));
    } else {
      contentEl.createEl("p", { text: "Habit Radar is not enabled, so marks and errors will not be logged there.", cls: "setting-item-description" });
    }
    this.status = contentEl.createEl("div", { cls: "setting-item-description" });
    new Setting(contentEl).addButton((b) => b.setButtonText("Import").setCta().onClick(() => this.run(b)));
  }

  async run(button) {
    button.setDisabled(true);
    this.status.setText("Importing…");
    try {
      const ok = await this.plugin.applyPractice(this);
      if (ok) this.close();
      else {
        this.status.setText("Nothing was imported. See the notice for details, fix it and retry.");
        button.setDisabled(false);
      }
    } catch (e) {
      console.error(e);
      this.status.setText("Import failed. Check the console.");
      button.setDisabled(false);
    }
  }

  onClose() {
    this.contentEl.empty();
  }
}

/* ---------- in-Obsidian practice view ---------- */
const PRACTICE_VIEW = "revision-tracker-practice";
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const stripHtml = (s) => String(s).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

class PracticeView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.MV = null;
    this.session = { n: 0, g: 0, o: 0 };
    this.mode = "normal";
    this.focus = null;
    this.mistake = null;
    this.challenge = false;
  }

  getViewType() {
    return PRACTICE_VIEW;
  }

  getDisplayText() {
    return "Practice";
  }

  getIcon() {
    return "pencil";
  }

  async onOpen() {
    this.MV = await this.plugin.loadPracticeCore();
    const root = this.contentEl;
    root.empty();
    root.addClass("rt-practice");
    if (!this.MV) {
      root.createEl("p", { text: "practice.js is missing from the plugin folder.", cls: "rt-p-muted" });
      return;
    }
    const P = this.plugin.settings.practice;
    const ids = this.MV.TOPICS.map((t) => t.id);
    this.sel = (P.sel || []).filter((x) => ids.includes(x));
    if (!this.sel.length) this.sel = ids;
    this.diff = ["A", "A*", "Mixed"].includes(P.diff) ? P.diff : "Mixed";
    this.newQ();
    this.draw();
    this.registerInterval(window.setInterval(() => this.tickTimer(), 1000));
    await this.applyFocus();
  }

  async applyFocus() {
    const f = this.plugin.pendingFocus;
    if (!f || !this.MV) return;
    this.plugin.pendingFocus = null;
    if (!(await this.flush())) return;
    const ids = this.MV.TOPICS.map((t) => t.id);
    this.focus = { ids: (f.ids || []).filter((x) => ids.includes(x)), label: f.label };
    this.mode = f.mode === "mistakes" ? "mistakes" : this.focus.ids.length ? "focus" : "normal";
    this.newQ();
    this.draw();
    this.contentEl.scrollTop = 0;
  }

  async setMode(mode) {
    if (!(await this.flush())) return;
    this.mode = mode;
    if (mode !== "focus") this.focus = null;
    this.newQ();
    this.draw();
  }

  async onClose() {
    await this.flush();
  }

  async savePrefs() {
    this.plugin.settings.practice.sel = this.sel;
    this.plugin.settings.practice.diff = this.diff;
    await this.plugin.saveData(this.plugin.settings);
  }

  newQ() {
    const MV = this.MV;
    const mistakes = dueMistakes(this.plugin.settings.practice.mistakes, Date.now(), redoGap(this.plugin.settings.redoDays));
    this.challenge = false;
    this.mistake = null;
    this.started = Date.now();
    this.elapsed = null;
    this.overtime = false;
    if (this.mode === "mistakes" && !mistakes.length) this.mode = "normal";
    let pool;
    if (this.mode === "mistakes") {
      this.mistake = mistakes[0];
      pool = MV.GENS.filter((g) => g.id === this.mistake.gid);
      if (!pool.length) pool = MV.GENS.filter((g) => g.topic === this.mistake.t);
    } else {
      const sel = this.mode === "focus" && this.focus ? this.focus.ids : this.sel;
      pool = MV.GENS.filter((g) => sel.includes(g.topic));
    }
    if (!pool.length) pool = MV.GENS;
    let g = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && this.cur && g.id === this.cur.gid) g = pool[Math.floor(Math.random() * pool.length)];
    let lvl = this.diff === "Mixed" ? (Math.random() < 0.5 ? "A" : "A*") : this.diff;
    if (this.mistake && ["A", "A*"].includes(this.mistake.lvl)) lvl = this.mistake.lvl;
    else if (this.diff === "A" && this.mode !== "mistakes" && Math.random() < CHALLENGE_RATE) {
      lvl = "A*";
      this.challenge = true;
    }
    this.cur = { gid: g.id, lvl, seed: 1 + Math.floor(Math.random() * 2e9) };
    this.ans = {};
    this.tick = {};
    this.auto = {};
    this.err = {};
    this.res = {};
    this.checked = false;
    this.saved = false;
    this.Q = MV.generate(g.id, lvl, this.cur.seed);
  }

  got() {
    let n = 0;
    this.Q.parts.forEach((p, i) => {
      for (let j = 0; j < p.m; j++) if (this.auto[i] || this.tick[`${i}.${j}`]) n++;
    });
    return n;
  }

  topicName(id) {
    const t = this.MV.TOPICS.find((x) => x.id === id);
    return t ? t.name : id;
  }

  noteFor(topicId) {
    return practiceNote(this.plugin.practiceNotes().notes, topicId, this.plugin.settings.practice.map);
  }

  async flush() {
    if (!this.MV || !this.checked || this.saved) return true;
    const Q = this.Q;
    const e = [];
    Q.parts.forEach((p, i) => p.ms.forEach((m, j) => {
      const k = `${i}.${j}`;
      const x = this.err[k];
      if (!(this.auto[i] || this.tick[k]) && x && (x.ty || x.nt)) e.push({ p: p.l, c: m.c, m: stripHtml(m.t), ty: x.ty || "", nt: (x.nt || "").trim() });
    }));
    const item = { k: `${this.cur.gid}:${this.cur.lvl}:${this.cur.seed}`, t: Q.topic, tn: this.topicName(Q.topic), q: Q.name, g: this.got(), o: Q.marks, d: Date.now(), s: Math.round(this.elapsed || 0), lim: Q.time * 60, e };
    const P = this.plugin.settings.practice;
    if (this.mistake) {
      const i = P.mistakes.indexOf(this.mistake);
      if (i >= 0) P.mistakes.splice(i, 1);
      if (item.g < item.o && !e.length) {
        P.mistakes.push(Object.assign({}, this.mistake, { due: Date.now() + redoGap(this.plugin.settings.redoDays), tries: (this.mistake.tries || 0) + 1 }));
      }
    }
    const ok = await this.plugin.recordPractice([item], (id) => this.noteFor(id), this.plugin.settings.practiceSubject, this.plugin.settings.practice.sendHr !== false, true);
    if (ok) {
      this.saved = true;
      this.session.n++;
      this.session.g += item.g;
      this.session.o += item.o;
      this.session.s = (this.session.s || 0) + item.s;
    }
    return ok;
  }

  check() {
    this.elapsed = (Date.now() - this.started) / 1000;
    this.overtime = this.elapsed > this.Q.time * 60;
    this.res = {};
    this.auto = {};
    this.Q.parts.forEach((p, i) => {
      const r = this.MV.grade(p, this.ans[i]);
      this.res[i] = r;
      if (r && r.ok === true) this.auto[i] = true;
    });
    if (this.overtime && this.timed()) {
      this.Q.parts.forEach((p, i) => {
        if (this.auto[i]) return;
        p.ms.forEach((_, j) => {
          const x = (this.err[`${i}.${j}`] = this.err[`${i}.${j}`] || {});
          if (!x.ty) x.ty = "timing";
        });
      });
    }
    this.checked = true;
    this.draw();
  }

  redraw() {
    const el = this.contentEl;
    const y = el.scrollTop;
    this.draw();
    el.scrollTop = y;
  }

  draw() {
    const MV = this.MV;
    const Q = this.Q;
    const root = this.contentEl;
    root.empty();
    const wrap = root.createDiv({ cls: "rt-p-wrap" });

    const top = wrap.createDiv({ cls: "rt-p-top" });
    const lv = top.createDiv({ cls: "rt-p-row" });
    lv.createSpan({ text: "Level", cls: "rt-p-label" });
    for (const l of ["A", "A*", "Mixed"]) {
      const b = lv.createEl("button", { text: l, cls: "rt-p-chip" });
      b.toggleClass("is-on", this.diff === l);
      b.onclick = async () => {
        if (!(await this.flush())) return;
        this.diff = l;
        await this.savePrefs();
        this.newQ();
        this.draw();
      };
    }
    const P = this.plugin.settings.practice;
    const timedChip = lv.createEl("button", { text: "Timed", cls: "rt-p-chip", attr: { title: "Count down from the question's time: 1.2 minutes per mark, the pace of the real exam" } });
    timedChip.toggleClass("is-on", this.timed());
    timedChip.onclick = async () => {
      P.timed = !this.timed();
      await this.plugin.saveData(this.plugin.settings);
      this.redraw();
    };
    const gap = redoGap(this.plugin.settings.redoDays);
    const dueN = dueMistakes(P.mistakes, Date.now(), gap).length;
    if (dueN || this.mode === "mistakes") {
      const fix = lv.createEl("button", { text: `Redo due (${dueN})`, cls: "rt-p-chip rt-p-fix" });
      fix.toggleClass("is-on", this.mode === "mistakes");
      fix.onclick = () => this.setMode(this.mode === "mistakes" ? "normal" : "mistakes");
    } else if (P.mistakes.length) {
      const next = nextRedo(P.mistakes, Date.now(), gap);
      lv.createSpan({ cls: "rt-p-muted", text: `${P.mistakes.length} mistake${P.mistakes.length === 1 ? "" : "s"} to redo` + (next ? `, next on ${shortDate(new Date(next))}` : "") });
    }
    const tally = lv.createSpan({ cls: "rt-p-muted rt-p-tally" });
    tally.setText(this.session.n ? `This session: ${this.session.n} question${this.session.n === 1 ? "" : "s"}, ${this.session.g}/${this.session.o} marks, ${Math.round((this.session.s || 0) / 60)} min` : "Saved to your notes when you press Next");

    const groups = [];
    for (const t of MV.TOPICS) {
      let g = groups.find((x) => x.name === t.grp);
      if (!g) groups.push((g = { name: t.grp, topics: [] }));
      g.topics.push(t);
    }
    const tp = top.createEl("details", { cls: "rt-p-topics" });
    tp.open = !!this.topicsOpen;
    tp.ontoggle = () => (this.topicsOpen = tp.open);
    tp.createEl("summary", { text: `Topics (${this.sel.length} of ${MV.TOPICS.length})` });
    for (const g of groups) {
      const row = tp.createDiv({ cls: "rt-p-row" });
      const gl = row.createSpan({ text: g.name, cls: "rt-p-label rt-p-grp" });
      gl.onclick = async () => {
        this.leaveFocus();
        this.sel = g.topics.map((t) => t.id);
        await this.savePrefs();
        this.redraw();
      };
      for (const t of g.topics) {
        const b = row.createEl("button", { text: t.name, cls: "rt-p-chip" });
        b.toggleClass("is-on", this.sel.includes(t.id));
        b.onclick = async () => {
          this.leaveFocus();
          const i = this.sel.indexOf(t.id);
          if (i >= 0) {
            if (this.sel.length > 1) this.sel.splice(i, 1);
          } else this.sel.push(t.id);
          await this.savePrefs();
          this.redraw();
        };
      }
    }
    const allRow = tp.createDiv({ cls: "rt-p-row" });
    allRow.createSpan({ cls: "rt-p-label" });
    const all = allRow.createEl("button", { text: "All topics", cls: "rt-p-chip" });
    all.onclick = async () => {
      this.leaveFocus();
      this.sel = MV.TOPICS.map((t) => t.id);
      await this.savePrefs();
      this.redraw();
    };

    this.banner(wrap);

    const grid = wrap.createDiv({ cls: "rt-p-grid" });
    const card = grid.createDiv({ cls: "rt-p-card" });
    const head = card.createDiv({ cls: "rt-p-head" });
    head.createEl("b", { text: this.topicName(Q.topic) });
    head.createSpan({ text: Q.name });
    head.createSpan({ text: Q.lvl, cls: "rt-p-tag" + (Q.lvl === "A*" ? " is-star" : "") });
    if (this.challenge) head.createSpan({ text: "Challenge", cls: "rt-p-tag is-challenge", attr: { title: "An A* question mixed into A-level practice" } });
    head.createSpan({ text: `${Q.marks} marks \u00b7 ${Q.time} min` });
    this.timerEl = null;
    if (this.timed() && !this.checked) {
      this.timerEl = head.createSpan({ cls: "rt-p-timer" });
      this.tickTimer();
    }

    const { src, notes } = this.plugin.practiceNotes();
    const fileRow = card.createDiv({ cls: "rt-p-file" });
    if (src) {
      fileRow.createSpan({ text: `Counts towards ${src.name} note`, cls: "rt-p-muted" });
      const dd = new DropdownComponent(fileRow);
      dd.addOption("", "Do not track");
      for (const n of notes) dd.addOption(n.path, n.basename);
      const cur = this.noteFor(Q.topic);
      dd.setValue(cur ? cur.path : "");
      dd.onChange(async (v) => {
        const f = notes.find((n) => n.path === v);
        this.plugin.settings.practice.map[Q.topic] = f ? f.basename : "";
        await this.plugin.saveData(this.plugin.settings);
        this.redraw();
      });
      if (cur) {
        const prog = this.plugin.practiceProgress(cur, fmt(thisMonday()));
        const done = prog.count >= prog.goal;
        const g = fileRow.createSpan({ cls: done ? "rt-p-goal is-done" : "rt-p-goal" });
        g.setText(done ? `\u2713 ${cur.basename} revised this week` : `${prog.count}/${prog.goal} this week`);
        g.setAttr("title", `After ${prog.goal} practice questions in a week, the week is logged as revised on ${cur.basename}`);
      }
    } else {
      fileRow.createSpan({ text: `No subject folder "${this.plugin.settings.practiceSubject}" found; check the Practice subject setting.`, cls: "rt-p-muted" });
    }
    if (this.plugin.habitRadar()) {
      const hrl = fileRow.createEl("label", { cls: "rt-p-hr" });
      const cb = hrl.createEl("input", { type: "checkbox" });
      cb.checked = this.plugin.settings.practice.sendHr !== false;
      cb.onchange = async () => {
        this.plugin.settings.practice.sendHr = cb.checked;
        await this.plugin.saveData(this.plugin.settings);
      };
      hrl.appendText(" Log to Habit Radar");
    }

    let h = `<div class="rt-p-q">${Q.stem}`;
    if (Q.fig) h += `<div class="rt-p-fig">${Q.fig}</div>`;
    h += '<div class="rt-p-tools">' + ["√", "π", "^", "/", "i", "j", "k", "−"].map((c) => `<button class="rt-p-chip" data-ins="${c}" type="button">${c}</button>`).join("") + "</div>";
    Q.parts.forEach((p, i) => {
      h += `<div class="rt-p-part"><div class="rt-p-pl">(${p.l})</div><div class="rt-p-pt"><span>${p.t}</span><span class="rt-p-pm">[${p.m}]</span></div>`;
      if (p.ans.k === "self") h += '<div class="rt-p-ans"><span class="rt-p-muted">Write your answer on paper, then Check to self-mark.</span></div>';
      else h += `<div class="rt-p-ans"><input data-i="${i}" type="text" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" enterkeyhint="next" placeholder="${escHtml(p.ph || "answer")}" value="${escHtml(this.ans[i] || "")}"${this.checked ? " disabled" : ""}>${p.u ? `<span class="rt-p-muted">${p.u}</span>` : ""}</div>`;
      if (this.checked) {
        const r = this.res[i];
        let m;
        if (r && r.ok === true) m = `<span class="rt-p-ok">✓ Correct: all ${p.m} mark${p.m > 1 ? "s" : ""} (cao)</span>`;
        else if (p.ans.k === "self") m = '<span class="rt-p-warn">Self-mark against the scheme.</span>';
        else if (r && r.ok === false) m = `<span class="rt-p-no">✗ ${escHtml(r.msg || "Not matching")}</span> <span class="rt-p-warn">Method marks may still be earned.</span>`;
        else m = '<span class="rt-p-warn">No answer entered. Self-mark if you worked it on paper.</span>';
        h += `<div class="rt-p-fb">${m}</div>`;
      }
      h += "</div>";
    });
    h += "</div>";
    card.createDiv().innerHTML = h;
    const btns = isPhone() ? wrap.createDiv({ cls: "rt-p-btns rt-p-btns-fixed" }) : card.createDiv({ cls: "rt-p-btns" });
    const chk = btns.createEl("button", { text: "Check", cls: "mod-cta" });
    chk.disabled = this.checked;
    chk.onclick = () => this.check();
    const nxt = btns.createEl("button", { text: "Next question" });
    nxt.onclick = async () => {
      nxt.disabled = true;
      if (!(await this.flush())) {
        nxt.disabled = false;
        return;
      }
      this.newQ();
      this.draw();
      this.contentEl.scrollTop = 0;
    };

    const side = grid.createDiv({ cls: "rt-p-card rt-p-side" });
    if (!this.checked) {
      side.createEl("h4", { text: "Mark scheme" });
      side.createEl("p", { text: "Appears after you check, with a tick-box for every M, A and B mark. For any mark you lose you can note why.", cls: "rt-p-muted" });
    } else {
      side.createEl("h4", { text: `Mark scheme · ${this.got()} / ${Q.marks}` });
      this.best(side);
      if (this.elapsed != null) {
        const lim = Q.time * 60;
        const t = side.createDiv({ cls: this.overtime ? "rt-p-time is-over" : "rt-p-time" });
        if (!this.overtime) t.setText(`Time: ${clock(this.elapsed)} of ${clock(lim)}`);
        else t.setText(`Time: ${clock(this.elapsed)}, ${clock(this.elapsed - lim)} over the ${Q.time} minutes.` + (this.timed() && this.got() < Q.marks ? " Lost marks are set to Timing; change any that had another cause." : ""));
      }
      const sp = Q.sol.match(/<p>[\s\S]*?<\/p>/g) || [];
      let s = "";
      Q.parts.forEach((p, i) => {
        const fa = MV.fmt(p);
        s += `<div class="rt-p-mp"><b>(${p.l})${fa ? ` <span class="rt-p-ok">Answer: ${fa}</span>` : ""}</b>`;
        p.ms.forEach((m, j) => {
          const k = `${i}.${j}`;
          const on = this.auto[i] || this.tick[k];
          s += `<label class="rt-p-mk${on ? " is-t" : ""}"><input type="checkbox" data-t="${k}"${on ? " checked" : ""}${this.auto[i] ? " disabled" : ""}><span class="rt-p-c">${m.c}</span><span>${m.t}</span></label>`;
          if (!on) {
            const e = this.err[k] || {};
            s += `<div class="rt-p-er"><select class="dropdown" data-ety="${k}"><option value="">Why was it lost? (optional)</option>${ETYPE_LABELS.map((t) => `<option value="${t[0]}"${e.ty === t[0] ? " selected" : ""}>${t[1]}</option>`).join("")}</select>`;
            if (e.ty || e.nt) s += `<input type="text" data-ent="${k}" placeholder="Note (optional)" value="${escHtml(e.nt || "")}" autocomplete="off">`;
            s += "</div>";
          }
        });
        const w = (sp[i] || "").replace(/^<p>\s*<b>\([a-z]\)<\/b>\s*/, "").replace(/<\/p>$/, "");
        if (w) s += `<div class="rt-p-wk"><span class="rt-p-wl">Worked solution</span><div class="rt-p-sol">${w}</div></div>`;
        s += "</div>";
      });
      side.createDiv().innerHTML = s;
      side.createEl("p", { text: "Tick each mark you earned. A correct final answer scores full marks; otherwise method marks need to be seen in your working.", cls: "rt-p-muted" });
    }
    this.wire(card, side);
  }

  timed() {
    return this.plugin.settings.practice.timed !== false;
  }

  tickTimer() {
    const el = this.timerEl;
    if (!el || !el.isConnected || this.checked || !this.Q) return;
    const lim = this.Q.time * 60;
    const secs = (Date.now() - this.started) / 1000;
    const over = secs > lim;
    el.setText(over ? `+${clock(secs - lim)} over` : `${clock(lim - secs)} left`);
    el.toggleClass("is-over", over);
  }

  leaveFocus() {
    if (this.mode === "focus") {
      this.mode = "normal";
      this.focus = null;
    }
  }

  banner(wrap) {
    if (this.mode === "focus" && this.focus) {
      const b = wrap.createDiv({ cls: "rt-p-banner" });
      b.createSpan({ text: `Revising ${this.focus.label}: ${this.focus.ids.map((id) => this.topicName(id)).join(", ")}` });
      const x = b.createEl("button", { text: "Back to my topics" });
      x.onclick = () => this.setMode("normal");
    } else if (this.mode === "mistakes" && this.mistake) {
      const m = this.mistake;
      const b = wrap.createDiv({ cls: "rt-p-banner is-fix" });
      const why = (ETYPE_LABELS.find((t) => t[0] === m.ty) || [null, ""])[1];
      const when = m.d ? shortDate(new Date(m.d)) : "earlier";
      let text = `Redo${m.tries ? ` (attempt ${m.tries + 1})` : ""}: on ${when} you lost ${m.c || "a mark"}${m.p ? ` in part (${m.p})` : ""} of ${m.q || m.tn}`;
      if (why) text += `: ${why.toLowerCase()}`;
      b.createSpan({ text: text + "." });
      if (m.nt) b.createEl("i", { text: ` Your note: \u201c${m.nt}\u201d` });
      b.createSpan({ cls: "rt-p-muted", text: ` Get full marks to clear it; otherwise it comes back in ${Math.round(redoGap(this.plugin.settings.redoDays) / DAY)} days.` });
    }
  }

  best(side) {
    const Q = this.Q;
    const b = this.plugin.settings.practice.best[Q.topic];
    const pct = Math.round((100 * this.got()) / Q.marks);
    const el = side.createDiv({ cls: "rt-p-best" });
    if (!b) el.setText(`Score: ${pct}%. Your first result on ${this.topicName(Q.topic)} sets your best.`);
    else if (pct > b.pct) {
      el.addClass("is-new");
      el.setText(`New best on ${this.topicName(Q.topic)}: ${pct}% (was ${b.pct}%)`);
    } else {
      const run = this.got() === Q.marks ? b.run + 1 : 0;
      el.setText(`Your best: ${b.pct}% \u00b7 longest full-mark run ${Math.max(b.bestRun, run)}` + (run > 1 ? ` \u00b7 current run ${run}` : ""));
    }
  }

  wire(card, side) {
    let last = null;
    const inputs = Array.from(card.querySelectorAll("input[data-i]"));
    inputs.forEach((el) => {
      el.oninput = () => (this.ans[el.dataset.i] = el.value);
      el.onfocus = () => (last = el);
      el.onkeydown = (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const k = inputs.indexOf(el);
        if (k < inputs.length - 1) inputs[k + 1].focus();
        else if (!this.checked) this.check();
      };
    });
    card.querySelectorAll("[data-ins]").forEach((b) => {
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => {
        const el = last && card.contains(last) ? last : card.querySelector("input[data-i]:not(:disabled)");
        if (!el) return;
        const c = b.dataset.ins;
        const s = el.selectionStart == null ? el.value.length : el.selectionStart;
        const e2 = el.selectionEnd == null ? s : el.selectionEnd;
        el.value = el.value.slice(0, s) + c + el.value.slice(e2);
        el.focus();
        el.setSelectionRange(s + c.length, s + c.length);
        this.ans[el.dataset.i] = el.value;
      };
    });
    side.querySelectorAll("input[data-t]").forEach((el) => {
      el.onchange = () => {
        this.tick[el.dataset.t] = el.checked;
        this.redraw();
      };
    });
    side.querySelectorAll("[data-ety]").forEach((el) => {
      el.onchange = () => {
        const k = el.dataset.ety;
        (this.err[k] = this.err[k] || {}).ty = el.value;
        this.redraw();
      };
    });
    side.querySelectorAll("[data-ent]").forEach((el) => {
      el.oninput = () => {
        const k = el.dataset.ent;
        (this.err[k] = this.err[k] || {}).nt = el.value;
      };
    });
  }
}

class RevisionTrackerPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.collapsed = new Set();
    this.editWeeks = false;
    this.pendingFocus = null;
    this.settings.practice = Object.assign({ map: {}, counts: {}, seen: [], best: {}, mistakes: [] }, this.settings.practice);
    this.registerView(VIEW_TYPE, (leaf) => new TrackerView(leaf, this));
    this.registerView(PRACTICE_VIEW, (leaf) => new PracticeView(leaf, this));
    this.addCommand({ id: "open-practice", name: "Open practice", callback: () => this.openPractice() });
    this.addRibbonIcon("pencil", "Open practice", () => this.openPractice());
    this.addCommand({ id: "open-revision-tracker", name: "Open revision tracker", callback: () => this.openView() });
    this.addCommand({ id: "import-practice-session", name: "Import practice session", callback: () => new PasteModal(this.app, (t) => this.importPractice(t)).open() });
    this.registerObsidianProtocolHandler("revision-tracker", (params) => {
      if (params && params.data) this.importPractice(params.data);
    });
    this.addRibbonIcon("calendar-range", "Open revision tracker", () => this.openView());
    this.addSettingTab(new RevisionSettings(this.app, this));
  }

  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE);
    this.app.workspace.detachLeavesOfType(PRACTICE_VIEW);
  }

  async openView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  practiceNotes() {
    const want = String(this.settings.practiceSubject || "").trim().toLowerCase();
    const src = this.sources().find((x) => x.name.toLowerCase() === want);
    if (!src) return { src: null, notes: [] };
    const notes = this.app.vault.getMarkdownFiles()
      .filter((f) => f.path.startsWith(src.prefix))
      .filter((f) => {
        const fm = (this.app.metadataCache.getFileCache(f) || {}).frontmatter || {};
        return !isHidden(fm.tracker);
      })
      .sort((a, b) => a.basename.localeCompare(b.basename, undefined, { numeric: true }));
    return { src, notes };
  }

  importPractice(text) {
    let items;
    try {
      items = decodePractice(text);
    } catch (e) {
      console.error(e);
      new Notice("Revision Tracker: could not read that practice session");
      return;
    }
    const seen = new Set(this.settings.practice.seen);
    items = items.filter((x) => !seen.has(x.k) && seen.add(x.k));
    if (!items.length) {
      new Notice("Revision Tracker: nothing new in that practice session");
      return;
    }
    const { src, notes } = this.practiceNotes();
    if (!src) {
      new Notice(`Revision Tracker: no subject folder named "${this.settings.practiceSubject}" (see the Practice subject setting)`);
      return;
    }
    new PracticeModal(this, items, notes, src.name).open();
  }

  async openPractice(focus) {
    const { workspace } = this.app;
    if (focus) this.pendingFocus = focus;
    let leaf = workspace.getLeavesOfType(PRACTICE_VIEW)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: PRACTICE_VIEW, active: true });
    }
    workspace.revealLeaf(leaf);
    if (leaf.view instanceof PracticeView && leaf.view.MV) await leaf.view.applyFocus();
  }

  async practiseTopics(topics, label) {
    const MV = await this.loadPracticeCore();
    if (!MV) return;
    const { src, notes } = this.practiceNotes();
    const paths = new Set(topics.filter((t) => src && t.file.path.startsWith(src.prefix)).map((t) => t.file.path));
    const ids = linkedPracticeTopics(MV.TOPICS.map((x) => x.id), notes, this.settings.practice.map, paths);
    if (!ids.length) {
      new Notice(`Revision Tracker: none of these topics is linked to a practice topic yet. Link them with "Counts towards" in the practice tab.`);
      return;
    }
    await this.openPractice({ ids, label });
  }

  reviseDue() {
    const due = this.dueSummary().topics.map((x) => x.topic);
    if (!due.length) {
      new Notice("Revision Tracker: nothing is due this week");
      return;
    }
    return this.practiseTopics(due, "due topics");
  }

  dueSummary() {
    const thisWeek = thisMonday();
    const all = this.collect(thisWeek).flatMap((g) => g.topics);
    const topics = all
      .filter((t) => t.sched.state === "scheduled" && t.sched.offset <= 0)
      .sort((a, b) => a.sched.offset - b.sched.offset)
      .map((t) => ({ topic: t, title: t.title, subject: t.subject, path: t.file.path, weeksOverdue: -t.sched.offset }));
    return {
      overdue: topics.filter((x) => x.weeksOverdue > 0).length,
      due: topics.length,
      redos: dueMistakes(this.settings.practice.mistakes, Date.now(), redoGap(this.settings.redoDays)).length,
      streak: weekStreak(revisionWeeks(all), this.calendar().holidays, thisWeek).weeks,
      topics,
    };
  }

  practiceProgress(file, key) {
    const counts = this.settings.practice.counts[file.path];
    const goal = (Number(this.settings.practiceThreshold) || 10) + 1;
    return { count: (counts && counts[key]) || 0, goal };
  }

  async loadPracticeCore() {
    if (this.MV) return this.MV;
    try {
      const code = await this.app.vault.adapter.read(`${this.manifest.dir}/practice.js`);
      const mod = { exports: {} };
      new Function("module", "exports", code)(mod, mod.exports);
      if (!mod.exports || typeof mod.exports.generate !== "function") throw new Error("practice.js did not export generators");
      this.MV = mod.exports;
      return this.MV;
    } catch (e) {
      console.error(e);
      new Notice("Revision Tracker: could not load practice.js");
      return null;
    }
  }

  habitRadar() {
    const hr = this.app.plugins && this.app.plugins.plugins && this.app.plugins.plugins["habit-radar"];
    return hr && typeof hr._saveRevisionScore === "function" ? hr : null;
  }

  async applyPractice(modal) {
    const fileOf = (id) => {
      const t = modal.topics.get(id);
      const f = t && t.note ? this.app.vault.getAbstractFileByPath(t.note) : null;
      return f && f.extension === "md" ? f : null;
    };
    for (const t of modal.topics.values()) {
      const f = fileOf(t.id);
      this.settings.practice.map[t.id] = f ? f.basename : "";
    }
    return this.recordPractice(modal.items, fileOf, modal.subject, modal.sendHr && !!modal.hr, false);
  }

  async recordPractice(items, noteFor, subject, sendHr, quiet) {
    const total = items.reduce((a, x) => ({ g: a.g + x.g, o: a.o + x.o }), { g: 0, o: 0 });
    const hr = sendHr ? this.habitRadar() : null;
    if (hr) {
      const errors = [];
      for (const it of items) {
        const f = noteFor(it.t);
        for (const e of it.e) {
          if (!e.ty && !e.nt) continue;
          const where = `${it.tn} ${e.p} ${e.c}`.trim();
          errors.push({ subject, topic: f ? f.basename : it.tn, type: e.ty, fix: `${e.nt || e.m} [practice: ${where}]` });
        }
      }
      const scoreOn = !!hr.settings.revisionEnabled;
      if (errors.length || scoreOn) {
        const res = await hr._saveRevisionScore({
          scored: total.g, completed: total.o, errors,
          errorLogPath: hr.settings.revisionErrorLogPath,
          skipScore: !scoreOn,
        });
        if (!res || !res.errorsSaved || (scoreOn && !res.scoreSaved)) {
          new Notice("Revision Tracker: Habit Radar did not accept the log, so nothing was recorded");
          return false;
        }
      }
    }

    const P = this.settings.practice;
    for (const it of items) {
      updateBest(P.best, it);
      const gid = String(it.k).split(":")[0];
      const lvl = String(it.k).split(":")[1];
      for (const e of it.e) {
        if (e.ty || e.nt) P.mistakes.push({ t: it.t, tn: it.tn, gid, lvl, q: it.q, p: e.p, c: e.c, m: e.m, ty: e.ty, nt: e.nt, d: it.d, due: it.d + redoGap(this.settings.redoDays) });
      }
    }
    if (P.mistakes.length > 300) P.mistakes = P.mistakes.slice(-300);
    const touched = new Map();
    for (const it of items) {
      const f = noteFor(it.t);
      if (!f) continue;
      const wk = fmt(mondayOf(new Date(it.d)));
      const c = (P.counts[f.path] = P.counts[f.path] || {});
      c[wk] = (c[wk] || 0) + 1;
      if (!touched.has(f.path)) touched.set(f.path, { file: f, weeks: new Set() });
      touched.get(f.path).weeks.add(wk);
      P.map[it.t] = f.basename;
    }
    const threshold = Number(this.settings.practiceThreshold) || 10;
    const defRag = String(this.settings.practiceRag || "").toUpperCase();
    const marked = [];
    for (const { file, weeks } of touched.values()) {
      for (const wk of weeks) {
        if (P.counts[file.path][wk] <= threshold) continue;
        const fm0 = (this.app.metadataCache.getFileCache(file) || {}).frontmatter || {};
        if (parseRev(fm0).some((r) => fmt(r.week) === wk)) continue;
        const rag = latestRag(fm0) || (["R", "A", "G"].includes(defRag) ? defRag : "A");
        await writeFm(this.app, file, (fm) => addRev(fm, wk, rag));
        marked.push(`${file.basename} ${rag}`);
      }
    }
    for (const it of items) P.seen.push(it.k);
    if (P.seen.length > 2000) P.seen = P.seen.slice(-1500);
    for (const k of Object.keys(P.counts)) {
      const w = Object.keys(P.counts[k]).sort();
      while (w.length > 12) delete P.counts[k][w.shift()];
      if (!w.length) delete P.counts[k];
    }
    await this.saveData(this.settings);
    this.refreshAll();
    if (!quiet) new Notice(`Revision Tracker: ${items.length} question${items.length === 1 ? "" : "s"} imported` + (marked.length ? `; marked revised: ${marked.join(", ")}` : ""));
    else if (marked.length) new Notice(`Revision Tracker: marked revised this week: ${marked.join(", ")}`);
    return true;
  }

  refreshAll() {
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => l.view && l.view.refresh && l.view.refresh());
  }

  openTestModal(initial) {
    const subjects = this.sources().map((x) => x.name);
    new TestModal(this.app, subjects, initial, (r) =>
      editCalendar(this, (fm) => addTest(fm, r.week, r.subject, r.label, r.raw))
    ).open();
  }

  calendarPath() {
    const p = String(this.settings.calendar || DEFAULTS.calendar).trim().replace(/^\/+/, "");
    return p.endsWith(".md") ? p : `${p}.md`;
  }

  calendar() {
    const f = this.app.vault.getAbstractFileByPath(this.calendarPath());
    const fm = f && (this.app.metadataCache.getFileCache(f) || {}).frontmatter;
    return parseCalendar(fm || {});
  }

  sources() {
    const clean = (p) => String(p).trim().replace(/^\/+|\/+$/g, "");
    const sub = clean(this.settings.notesFolder) || "notes";
    let folders = String(this.settings.subjects).split(",").map(clean).filter(Boolean);
    if (!folders.length) {
      const seen = new Set();
      for (const f of this.app.vault.getMarkdownFiles()) {
        const parts = f.path.split("/");
        if (parts.length >= 3 && parts[1] === sub) seen.add(parts[0]);
      }
      folders = [...seen].sort((a, b) => a.localeCompare(b));
    }
    return folders.map((p) => ({ name: p.split("/").pop(), prefix: `${p}/${sub}/` }));
  }

  inScope(path) {
    return path === this.calendarPath() || this.sources().some((s) => path.startsWith(s.prefix));
  }

  collect(thisWeek) {
    const ladder = parseLadder(this.settings.ladder);
    const exam = parseDate(this.settings.examDate);
    const files = this.app.vault.getMarkdownFiles();

    return this.sources()
      .map(({ name, prefix }, si) => {
        const topics = [];
        for (const f of files) {
          if (!f.path.startsWith(prefix)) continue;
          const fm = (this.app.metadataCache.getFileCache(f) || {}).frontmatter || {};
          if (isHidden(fm.tracker)) continue;
          const runs = parseTeach(fm, thisWeek);
          const revs = parseRev(fm);
          const first = runs.length ? new Date(Math.min(...runs.map((r) => r[0]))) : null;
          const last = runs.length ? new Date(Math.max(...runs.map((r) => r[1]))) : null;
          topics.push({
            file: f,
            subject: name,
            si,
            title: String(fm.title || f.basename),
            color: fm.color,
            runs,
            revs,
            set: weekSet(runs),
            first,
            last,
            sched: schedule(last, revs, ladder, thisWeek, exam),
          });
        }
        topics.sort((a, b) => a.file.basename.localeCompare(b.file.basename, undefined, { numeric: true }));
        return { name, topics };
      })
      .filter((g) => g.topics.length);
  }
}

module.exports = RevisionTrackerPlugin;
module.exports.lib = { redoGap, mistakeDueAt, dueMistakes, nextRedo, clock, decodePractice, practiceNote, linkedPracticeTopics, updateBest, revisionWeeks, weekStreak, ragSummary, movedToGreen, examInfo, statusLabel, parseCalendar, toggleHoliday, addTest, dropTest, testString, isHidden, arrange, statusGroup, parseTeach, parseRev, weekSet, encodeTeach, schedule, toggleWeek, addRev, dropRev, mondayOf, parseLadder, fmt, addWeeks };
