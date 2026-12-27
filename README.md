# Revision Tracker

An Obsidian plugin that shows how long each topic was taught, then schedules revisions from RAG ratings. Its display is modelled on the streak grid in [habit-tracker](https://github.com/zincplusplus/habit-tracker), with topic notes in place of habits and weeks in place of days.

Everything is stored in the frontmatter of your own topic notes. There is no separate database.

## Install

1. Copy `main.js`, `styles.css` and `manifest.json` into `<vault>/.obsidian/plugins/revision-tracker/`.
2. Reload Obsidian and enable **Revision Tracker** under Settings → Community plugins.
3. Run **Open revision tracker** from the command palette, or click the ribbon icon. The tracker opens in a main tab.

## Folder layout

One folder per subject, with the topic notes in a `notes` subfolder:

```
Maths/notes/2.5 Inequalities.md
Maths/notes/2.6 Polynomials.md
Physics/notes/3.2.1 Particles.md
```

With **Subject folders** left empty in settings, every top-level folder that contains a `notes` subfolder is treated as a subject. Every note under `<subject>/notes/` becomes a row, sorted naturally (2.9 before 2.10).

## Frontmatter

```yaml
---
teach: [2026-09-14, 2026-09-28, 2026-10-12, 2026-10-19]
rev: [2026-10-26 A, 2026-11-02 G]
title: Inequalities
color: "#4f8cff"
tracker: false
---
```

| Property | Purpose |
|---|---|
| `teach` | Weeks the topic was taught, as `[start, pause, ..., resume, end]`. Entries are paired, so each pair is one run of consecutive weeks. A list with an odd number of entries is treated as still being taught up to the current week. |
| `rev` | Revision log. Each entry is a week plus a rating: `R`, `A` or `G`. |
| `title` | Optional. Display name for the row, instead of the file name. |
| `color` | Optional. Any CSS colour. Overrides the subject colour for this row. |
| `tracker: false` | Optional. Hides the note from the tracker, useful for index or scratch notes in a `notes` folder. Also accepts the text values `false`, `no`, `off` and `hidden`, which the Properties editor can produce. |

Any date you type is snapped to the Monday of its week. Nothing is written to a note until you click something.

## Using the grid

Each row is a topic and each column is a week. The grid is centred and stretches to fill the tab up to a readable maximum width, then scrolls sideways if the tab is too narrow. The window ends at next week and shows 20 columns by default (18 past weeks, this week and next week).

- **Click a week cell** to toggle that week as taught. The plugin rewrites `teach` for you. Taught weeks form a bar, and the weeks between a pause and a resume show as a faded bridge.
- **Click the status text** on the right to log a revision this week as Red, Amber or Green, undo the last revision, or open the note.
- **Click a topic title** to open the note in a new tab.
- **Click a group heading** to collapse or expand it.
- **Use the dropdowns above the grid** to group and sort the topics (see below).
- **Right-click a week**, or click its date in the header or the Tests row, to mark it as a holiday or add a test (see below).

Reading a row: the number beside the status is the count of weeks taught, a coloured dot on a cell marks a week you revised, and a ring marks the week the next revision is due (orange when due, red when overdue). A small bar such as `7/11` shows practice questions done this week towards the weekly rule (see below). Subject headings show how many topics are due and how many have a latest rating of green, amber or red.

Right-click a week cell for a menu with every action for that topic and week: mark the week taught, log a revision, practise the topic, open the note, mark a holiday or add a test.

## Due list

Choose **Due list** in the **View** dropdown for a list of cards instead of the grid. It is grouped into Overdue, Due this week, Upcoming and Teaching, and is sorted with the most overdue first. Each card shows the topic's last 8 weeks, its last five ratings, this week's practice progress, and **Red**, **Amber** and **Green** buttons to log this week's revision in one tap. The **⋯** button opens the full menu.

## On a phone

- The tracker opens as the due list. Switch to the grid in the **View** dropdown; the choice for phone is remembered separately from desktop.
- The grid shows 8 weeks (setting **Weeks to show on phone**), with taller rows, larger dates, titles over two lines and a short status such as `−2w` or `now`.
- Tapping a week cell opens its menu instead of changing the note, so a mis-tap while scrolling can't mark a week. Tap **Edit weeks** to toggle weeks with single taps, and **Done editing** to lock them again.
- In the practice tab, answer boxes don't autocorrect or capitalise, use a 16px font so iOS doesn't zoom, and **Check** and **Next question** stay at the bottom of the screen.

## Progress and motivation

A line above the tracker shows:

- **Streak:** weeks in a row with at least one revision logged, including revisions logged automatically from practice. Holiday weeks are skipped and never break a streak. If this week has no revision yet, it reminds you to revise to keep the streak.
- **Exam countdown:** when an exam date is set, the weeks left and how many finished topics have never been revised. Hover to see which.
- **Redos due:** how many mistakes are ready to redo. Click it to start them.
- **Moved to green:** topics whose rating turned green this week.

**Revise due** above the tracker opens the practice tab on the practice topics linked to every due or overdue note, with a banner and a **Back to my topics** button. **Practise this topic** in a topic's menu does the same for one topic. A topic is linked when its practice questions count towards that note (see **Counts towards** below).

## Holidays and tests

Both are stored in a calendar note, `Revision calendar.md` by default, which is created the first time you add one. You can edit it by hand if you prefer.

```yaml
---
holidays: [2026-12-21, 2026-12-28]
tests: ["2027-01-18 | Maths | Pure test", "2027-01-20 |  | Mock"]
---
```

- **Holidays:** right-click any week (a topic cell, the date in the header, or the Tests row), or click the date in the header on a phone, and choose **Mark week as holiday**. Holiday weeks are shaded in every row. Choosing the same option again removes the holiday. Holidays do not change revision due dates.
- **Tests:** click **Add test** above the grid, pick a subject (or all subjects), a date in the test week and a label. A flag appears in the Tests row at that week in the subject's colour, and clicking the flag lets you edit or delete the test. Tests are written as `week | subject | label`, with the subject left blank for all subjects.

## Grouping and sorting

Two dropdowns and a direction button sit above the grid. Your choices are remembered between sessions.

**Group by**

| Option | Result |
|---|---|
| Subject | One group per subject folder (the default). |
| Status | Groups for Overdue, Due this week, Upcoming, Teaching and Not started, mixing subjects. Each row then shows its subject as a prefix. |
| None | A single flat list with no headings. |

**Sort by** (applied within each group)

| Option | Order with the arrow pointing up |
|---|---|
| Name | Natural order, so 2.9 comes before 2.10. |
| Start date | Earliest first week taught first. |
| End date | Earliest last week taught first. |
| Overdue | Most overdue first, then due soonest, then topics still being taught, then topics not started. |

The arrow button reverses the order. For start and end date, topics with no teaching recorded always stay at the bottom.

## Scheduling

A topic counts as finished once its last taught week is before the current week. Until then its status is **teaching**.

After that, revisions follow a ladder of intervals in weeks. The default is `1, 2, 4, 8, 12`.

- The first revision is due 1 week after teaching ends.
- **Green** moves up one stage, so the next gap is longer.
- **Amber** repeats the same interval.
- **Red** goes back to the first stage.
- The last value in the ladder repeats once you reach it.

The next due date is the week of your latest revision plus the interval for the stage you are now at. A revision logged before a topic's last taught week is ignored.

If you set an exam date, no revision is scheduled later than the week before it.

## Settings

| Setting | Default | Description |
|---|---|---|
| Subject folders | empty | Comma separated folder names, in display order. Empty means auto-detect. |
| Notes subfolder | `notes` | Folder inside each subject that holds the topic notes. |
| Calendar note | `Revision calendar.md` | Note that stores holidays and tests. |
| Weeks to show | `20` | Number of week columns. |
| Weeks to show on phone | `8` | Number of week columns on a phone. |
| Revision intervals | `1,2,4,8,12` | Weeks between revisions, one value per stage. |
| Exam date | empty | Optional, `YYYY-MM-DD`. |

## Practice inside Obsidian

Run **Open practice** (or click the pencil ribbon icon) to practise in a main tab. It uses the same question generators as the web page, stored in `practice.js` beside `main.js`; every question has fresh numbers.

- Choose the level and topics at the top; your choice is remembered.
- **Counts towards maths note** picks the topic note a practice topic is filed under, and is remembered per practice topic. Choose **Do not track** to leave the note alone.
- After **Check**, tick the marks you earned. Under any lost mark you can pick an error type and add a note. The mark scheme also shows your best score on the topic, your longest run of full marks, and **New best** when you beat it.
- Beside the note choice, `7/11 this week` shows progress towards the weekly rule for that note.
- **Timed** (on by default) counts down from the question's time, 1.2 minutes per mark, which is the pace of the real exam. When time runs out the timer turns red and keeps counting rather than stopping you. If you finish over time, every lost mark is set to **Timing**; change any that had another cause. Time taken is saved with each question, and the session total is shown at the top.
- **Redo due:** every lost mark you give a reason or note for becomes a mistake to redo after the **Redo gap** (7 days by default). Once it is due, **Redo due** serves a question of the same kind with new numbers, oldest first, and a banner shows what went wrong last time. Full marks clears the mistake. Otherwise it comes back after another gap; if you log new reasons, they replace the old entry. Until a redo is due, the top row shows how many are waiting and when the next one is.
- At level **A**, about one question in eight is an A* question marked **Challenge**.
- The question is saved when you press **Next question** (or close the tab): marks and errors go to Habit Radar (untick **Log to Habit Radar** to skip), and the question counts towards the weekly rule below.

Install note: copy `practice.js` along with `main.js`, `styles.css` and `manifest.json`.

## Practice page integration

The A-level practice page lets you note why each mark was lost (knowledge, wrong term, method error, misread or timing, plus an optional note) and collects every checked question in a Revision log. Press **Send to Revision Tracker** to open Obsidian with the session, or **Copy** and run the command **Import practice session** (paste the text into the box).

A dialog then lists the practice topics from the session. Pick the note each one belongs to (your choice is remembered; first-time guesses are only suggestions) and import.

- **Habit Radar:** if the plugin is enabled, the marks scored and completed go to today's revision score (when Habit Radar's revision score is switched on) and every error noted is added to that subject's `error log.md`, using Habit Radar's own table and mistake types.
- **Weekly rule:** when more than 10 practice questions have been imported for a topic in one week, that week is logged as revised on the topic, using the topic's latest RAG rating (the default rating setting if it has none). A week that already has a revision entry is left alone.
- **No double counting:** each question is remembered once imported, so sending an enlarged log again only adds the new questions.
- **For other plugins:** `app.plugins.plugins["revision-tracker"].dueSummary()` returns `{ due, overdue, redos, streak, topics }`, where each topic has `title`, `subject`, `path` and `weeksOverdue`. Habit Radar can use it to show what is due.

| Setting | Default | Description |
|---|---|---|
| Practice subject | `maths` | Subject folder the practice questions are filed under. |
| Practice questions per week | `10` | Imported questions needed (more than this) before the week counts as revised. |
| Default practice rating | `A` | Rating used when a topic has no revision rating yet. |
| Redo gap (days) | `7` | Days before a mistake comes back to redo, from 1 to 28. |

## Notes

- Changes are saved with Obsidian's frontmatter API, retried up to three times to cope with sync delays such as iCloud.
- Subject colours are assigned automatically from a built-in palette, in display order, and stay the same whichever grouping you pick.
- Collapsed groups reset when Obsidian restarts.
- Run the tests with `node --test test/*.test.js` (Node 18 or later). They cover the date, scheduling and frontmatter helpers, streaks and progress summaries, the practice import, and every question generator in `practice.js` (each answer must be accepted as shown, to 3 s.f. and with its unit), with a stub in place of the Obsidian API.
- This is an early version. It has been tested against mocked data but not extensively in Obsidian itself, so check the frontmatter that lands in a note after your first few clicks.
