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
} = require("obsidian");

const DAY = 86400000;
const VIEW_TYPE = "revision-tracker-view";
const DEFAULTS = { subjects: "", notesFolder: "notes", weeksToShow: 20, ladder: "1,2,4,8,12", examDate: "", calendar: "Revision calendar.md", groupBy: "subject", sortBy: "name", sortDesc: false };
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

function statusLabel(t) {
  const s = t.sched;
  if (s.state === "teaching") return { text: "teaching", cls: "teaching" };
  if (s.state !== "scheduled") return { text: "not started", cls: "idle" };
  if (s.offset < 0) return { text: `overdue ${-s.offset}w`, cls: "overdue" };
  if (s.offset === 0) return { text: "due now", cls: "due" };
  return { text: `due in ${s.offset}w`, cls: "ok" };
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
    const keep = this.scroller ? this.scroller.scrollLeft : null;
    el.empty();
    el.addClass("rt-root");
    const wrap = el.createDiv({ cls: "rt-wrap" });

    const thisWeek = thisMonday();
    const thisKey = fmt(thisWeek);
    this.week = thisKey;
    const n = Math.max(1, Math.min(104, Number(plugin.settings.weeksToShow) || 20));
    const first = addWeeks(thisWeek, 2 - n);
    const weeks = Array.from({ length: n }, (_, i) => addWeeks(first, i));

    const found = plugin.collect(thisWeek);
    if (!found.length) {
      wrap.createDiv({
        cls: "rt-empty",
        text: `No topic notes found. Put them in <subject>/${plugin.settings.notesFolder}/ or list your subject folders in the plugin settings.`,
      });
      return;
    }

    const { groupBy, sortBy, sortDesc } = plugin.settings;
    this.controls(wrap);
    const groups = arrange(found, groupBy, sortBy, sortDesc);
    const cal = plugin.calendar();
    const colours = new Map(plugin.sources().map((x, i) => [x.name, PALETTE[i % PALETTE.length]]));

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
        flag.style.color = colours.get(tests[0].subject) || "var(--text-muted)";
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
      const folded = headed && plugin.collapsed.has(g.name);
      if (headed) {
        const color = groupBy === "status" ? STATUS_COLOR[g.name] : PALETTE[g.topics[0].si % PALETTE.length];
        const dueCount = g.topics.filter((t) => t.sched.state === "scheduled" && t.sched.offset <= 0).length;
        const sub = grid.createDiv({ cls: "rt-subject" });
        sub.style.setProperty("--rt-color", color);
        const self = sub.createDiv({ cls: ["tree-item-self", "is-clickable", "rt-group"] });
        const icon = self.createDiv({ cls: folded ? ["tree-item-icon", "collapse-icon", "rt-folded"] : ["tree-item-icon", "collapse-icon"] });
        setIcon(icon, "right-triangle");
        self.createSpan({ cls: "rt-dot" });
        self.createDiv({ cls: "tree-item-inner", text: g.name });
        if (dueCount && groupBy === "subject") {
          self.createDiv({ cls: "tree-item-flair-outer" }).createSpan({ cls: "tree-item-flair", text: `${dueCount} due` });
        }
        self.onclick = () => {
          if (folded) plugin.collapsed.delete(g.name);
          else plugin.collapsed.add(g.name);
          this.draw();
        };
      }
      if (!folded) for (const t of g.topics) this.row(grid, t, weeks, thisWeek, groupBy !== "subject", cal);
    }

    requestAnimationFrame(() => {
      scroller.scrollLeft = keep == null ? scroller.scrollWidth : keep;
    });
  }

  controls(el) {
    const s = this.plugin.settings;
    const bar = el.createDiv({ cls: "rt-controls" });
    const save = async () => {
      await this.plugin.saveData(s);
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
    pick("Group", "groupBy", [["subject", "Subject"], ["status", "Status"], ["none", "None"]]);
    pick("Sort", "sortBy", [["name", "Name"], ["start", "Start date"], ["end", "End date"], ["overdue", "Overdue"]]);
    new ExtraButtonComponent(bar)
      .setIcon(s.sortDesc ? "arrow-down-wide-narrow" : "arrow-up-narrow-wide")
      .setTooltip("Reverse sort order")
      .onClick(() => {
        s.sortDesc = !s.sortDesc;
        save();
      });
    bar.createDiv({ cls: "rt-spacer" });
    new ButtonComponent(bar).setButtonText("Add test").onClick(() => this.plugin.openTestModal({}));
  }

  weekMenu(evt, key) {
    const plugin = this.plugin;
    const isHoliday = plugin.calendar().holidays.has(key);
    const label = shortDate(parseDate(key));
    const m = new Menu();
    m.addItem((i) =>
      i
        .setTitle(isHoliday ? `Remove holiday (week of ${label})` : `Mark week of ${label} as holiday`)
        .setIcon("sun")
        .onClick(() => editCalendar(plugin, (fm) => toggleHoliday(fm, key)))
    );
    m.addItem((i) => i.setTitle("Add test this week").setIcon("flag").onClick(() => plugin.openTestModal({ week: key })));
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
    const thisKey = fmt(thisWeek);
    const color = PALETTE[t.si % PALETTE.length];
    const row = grid.createDiv({ cls: "rt-row" });
    const custom = t.color && window.CSS && CSS.supports("color", String(t.color)) ? String(t.color) : color;
    row.style.setProperty("--rt-color", custom);

    const title = row.createDiv({ cls: "rt-title", attr: { title: t.file.path } });
    if (showSubject) title.createSpan({ cls: "rt-tag", text: `${t.subject} \u00b7 ` });
    title.createSpan({ text: t.title });
    title.onclick = () => this.plugin.app.workspace.getLeaf(true).openFile(t.file);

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
      cell.onclick = () => writeFm(this.plugin.app, t.file, (fm) => toggleWeek(fm, key, thisMonday()));
      cell.oncontextmenu = (e) => {
        e.preventDefault();
        this.weekMenu(e, key);
      };
    }

    const status = row.createDiv({ cls: "rt-status" });
    if (t.sched.rag) status.dataset.rag = t.sched.rag;
    status.createSpan({ cls: "rt-count", text: t.set.size ? `${t.set.size}w` : "" });
    const lab = statusLabel(t);
    status.createSpan({ cls: ["rt-state", lab.cls], text: lab.text });
    status.onclick = (evt) => this.menu(evt, t);
  }

  menu(evt, t) {
    const app = this.plugin.app;
    const thisKey = fmt(thisMonday());
    const m = new Menu();
    for (const r of ["R", "A", "G"]) {
      m.addItem((i) =>
        i.setTitle(`Revised this week: ${RAG_NAMES[r]}`).onClick(() => writeFm(app, t.file, (fm) => addRev(fm, thisKey, r)))
      );
    }
    if (t.revs.length) {
      m.addItem((i) => i.setTitle("Undo last revision").onClick(() => writeFm(app, t.file, (fm) => dropRev(fm))));
    }
    m.addItem((i) => i.setTitle("Open note").onClick(() => app.workspace.getLeaf(true).openFile(t.file)));
    m.showAtMouseEvent(evt);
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
    add("Revision intervals", "Weeks between revisions, one value per stage, comma separated.", "ladder");
    add("Exam date", "Optional, YYYY-MM-DD. No revision is scheduled later than the week before.", "examDate");
  }
}

class RevisionTrackerPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.collapsed = new Set();
    this.registerView(VIEW_TYPE, (leaf) => new TrackerView(leaf, this));
    this.addCommand({ id: "open-revision-tracker", name: "Open revision tracker", callback: () => this.openView() });
    this.addRibbonIcon("calendar-range", "Open revision tracker", () => this.openView());
    this.addSettingTab(new RevisionSettings(this.app, this));
  }

  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE);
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
module.exports.lib = { parseCalendar, toggleHoliday, addTest, dropTest, testString, isHidden, arrange, statusGroup, parseTeach, parseRev, weekSet, encodeTeach, schedule, toggleWeek, addRev, dropRev, mondayOf, parseLadder, fmt, addWeeks };
