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
const DEFAULTS = { subjects: "", notesFolder: "notes", weeksToShow: 20, ladder: "1,2,4,8,12", examDate: "", calendar: "Revision calendar.md", groupBy: "subject", sortBy: "name", sortDesc: false, practiceSubject: "maths", practiceThreshold: 10, practiceRag: "A" };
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
    add("Practice subject", "Subject folder that practice-page questions are filed under, for example maths.", "practiceSubject");
    add("Practice questions per week", "A topic is marked revised for a week once more than this many practice questions are imported for it that week.", "practiceThreshold", true);
    add("Default practice rating", "R, A or G. Used for the automatic revision when the topic has no rating yet; otherwise its latest rating is reused.", "practiceRag");
    add("Exam date", "Optional, YYYY-MM-DD. No revision is scheduled later than the week before.", "examDate");
  }
}

/* ---------- practice import (from the A-level practice page) ---------- */
const ERR_TYPES = ["knowledge", "wrong term", "method error", "misread", "timing"];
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
        ty: ERR_TYPES.includes(e.ty) ? e.ty : "", nt: String(e.nt || "").trim(),
      })),
    }));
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
    const hr = plugin.app.plugins && plugin.app.plugins.plugins && plugin.app.plugins.plugins["habit-radar"];
    this.hr = hr && typeof hr._saveRevisionScore === "function" ? hr : null;
    this.sendHr = !!this.hr;
    this.topics = new Map();
    for (const it of items) {
      if (!this.topics.has(it.t)) this.topics.set(it.t, { id: it.t, name: it.tn, items: [] });
      this.topics.get(it.t).items.push(it);
    }
    const saved = plugin.settings.practice.map;
    for (const t of this.topics.values()) {
      const guess = PRACTICE_GUESS[t.id];
      const found = notes.find((n) => n.basename === saved[t.id]) || notes.find((n) => guess && n.basename.toLowerCase() === guess);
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
const ETYPE_LABELS = [["knowledge", "Knowledge"], ["wrong term", "Wrong term"], ["method error", "Method error"], ["misread", "Misread"], ["timing", "Timing"]];
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const stripHtml = (s) => String(s).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

class PracticeView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.MV = null;
    this.session = { n: 0, g: 0, o: 0 };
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
    let pool = MV.GENS.filter((g) => this.sel.includes(g.topic));
    if (!pool.length) pool = MV.GENS;
    let g = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && this.cur && g.id === this.cur.gid) g = pool[Math.floor(Math.random() * pool.length)];
    const lvl = this.diff === "Mixed" ? (Math.random() < 0.5 ? "A" : "A*") : this.diff;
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
    const { notes } = this.plugin.practiceNotes();
    const saved = this.plugin.settings.practice.map[topicId];
    if (saved === "") return null;
    const guess = PRACTICE_GUESS[topicId];
    return notes.find((n) => n.basename === saved) || notes.find((n) => guess && n.basename.toLowerCase() === guess) || null;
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
    const item = { k: `${this.cur.gid}:${this.cur.lvl}:${this.cur.seed}`, t: Q.topic, tn: this.topicName(Q.topic), q: Q.name, g: this.got(), o: Q.marks, d: Date.now(), e };
    const ok = await this.plugin.recordPractice([item], (id) => this.noteFor(id), this.plugin.settings.practiceSubject, this.plugin.settings.practice.sendHr !== false, true);
    if (ok) {
      this.saved = true;
      this.session.n++;
      this.session.g += item.g;
      this.session.o += item.o;
    }
    return ok;
  }

  check() {
    this.res = {};
    this.auto = {};
    this.Q.parts.forEach((p, i) => {
      const r = this.MV.grade(p, this.ans[i]);
      this.res[i] = r;
      if (r && r.ok === true) this.auto[i] = true;
    });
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
    const tally = lv.createSpan({ cls: "rt-p-muted rt-p-tally" });
    tally.setText(this.session.n ? `This session: ${this.session.n} question${this.session.n === 1 ? "" : "s"}, ${this.session.g}/${this.session.o} marks` : "Saved to your notes when you press Next");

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
        this.sel = g.topics.map((t) => t.id);
        await this.savePrefs();
        this.redraw();
      };
      for (const t of g.topics) {
        const b = row.createEl("button", { text: t.name, cls: "rt-p-chip" });
        b.toggleClass("is-on", this.sel.includes(t.id));
        b.onclick = async () => {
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
      this.sel = MV.TOPICS.map((t) => t.id);
      await this.savePrefs();
      this.redraw();
    };

    const grid = wrap.createDiv({ cls: "rt-p-grid" });
    const card = grid.createDiv({ cls: "rt-p-card" });
    const head = card.createDiv({ cls: "rt-p-head" });
    head.createEl("b", { text: this.topicName(Q.topic) });
    head.createSpan({ text: Q.name });
    head.createSpan({ text: Q.lvl, cls: "rt-p-tag" + (Q.lvl === "A*" ? " is-star" : "") });
    head.createSpan({ text: `${Q.marks} marks` });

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
      });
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
      else h += `<div class="rt-p-ans"><input data-i="${i}" type="text" autocomplete="off" spellcheck="false" placeholder="${escHtml(p.ph || "answer")}" value="${escHtml(this.ans[i] || "")}"${this.checked ? " disabled" : ""}>${p.u ? `<span class="rt-p-muted">${p.u}</span>` : ""}</div>`;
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
    const btns = card.createDiv({ cls: "rt-p-btns" });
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
    this.settings.practice = Object.assign({ map: {}, counts: {}, seen: [] }, this.settings.practice);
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
    items = items.filter((x) => !seen.has(x.k));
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

  async openPractice() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(PRACTICE_VIEW)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: PRACTICE_VIEW, active: true });
    }
    workspace.revealLeaf(leaf);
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
module.exports.lib = { decodePractice, PracticeModal, PracticeView, parseCalendar, toggleHoliday, addTest, dropTest, testString, isHidden, arrange, statusGroup, parseTeach, parseRev, weekSet, encodeTeach, schedule, toggleWeek, addRev, dropRev, mondayOf, parseLadder, fmt, addWeeks };
