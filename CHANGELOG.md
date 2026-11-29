# Changelog

All notable changes to this project will be documented in this file.


## [10.1.3](https://github.com/Quorafind/Obsidian-Task-Genius/compare/10.1.2...10.1.3) (2026-11-29)

### Bug Fixes

* **quick-capture:** save desktop quick capture tasks with one checkbox ([2c19ccc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2c19ccc))
  - The desktop quick capture window formats each line of its input as a task ("- [ ] text"), and WriteAPI.createTask / createTaskInDailyNote add "- [ ] " to the content again, so captured tasks were saved as "- [ ] - [ ] text". Split the first line's list marker and checkbox off before calling the write API; a checked box ("[x]") is saved as completed. Later lines of a multi-line capture keep their markers and stay separate tasks.

### Refactors

* **lint:** replace !important with selector specificity ([5909f41](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5909f41))
  - Obsidian's review scanner warns about !important. Each rule now wins
* **lint:** replace :has selectors with classes the code sets ([2b560bb](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2b560bb))
  - Obsidian's review scanner warns about :has because of its broad selector
* **lint:** drop duplicate CSS declarations and partial browser features ([c5c698d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c5c698d))
  - Remove the earlier copy of each property that a later declaration in the
* **lint:** narrow TFile with instanceof, use createEl, drop unused `_` ([fde2830](https://github.com/Quorafind/Obsidian-Task-Genius/commit/fde2830))
  - Scanner rules (obsidianmd 0.4.1): no-tfile-tfolder-cast 1 -> 0,
* **lint:** drop unnecessary type assertions and any-collapsing unions ([6d8a997](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6d8a997))
  - Scanner rules (obsidianmd 0.4.1): no-unnecessary-type-assertion
* **lint:** import Node built-ins lazily with a Platform.isDesktop guard ([7028d64](https://github.com/Quorafind/Obsidian-Task-Genius/commit/7028d64))
  - Scanner rules (obsidianmd 0.4.1): no-nodejs-modules 7 -> 0,
* **lint:** use window timers and drop global/globalThis references ([bb4fb18](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bb4fb18))
  - Scanner rules (obsidianmd 0.4.1): prefer-window-timers 13 -> 0,
* **lint:** wrap async callbacks and thenable checks the scanner flags ([06fccab](https://github.com/Quorafind/Obsidian-Task-Genius/commit/06fccab))
  - Scanner rule @typescript-eslint/no-misused-promises (obsidianmd 0.4.1,
* **lint:** drop code that only fed removed console logs ([e231a9d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e231a9d))
  - Remove the timers (Date.now/performance.now), counters, destructured
* **lint:** remove debug console logging ([0e75068](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0e75068))
  - Delete the console.log/time/timeEnd calls flagged by the Obsidian
* **lint:** report failures with console.error/warn instead of console.log ([ee0ef85](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ee0ef85))
  - Failure paths that logged with console.log now use console.error (failed

### Tests

* **ics:** check the parse cache directly instead of timing it ([8c84549](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8c84549))
  - "should benefit from caching on repeated parsing" required the cached parse to take under half the time of the first one. Both take about a millisecond, and the cache hit still hashes the whole content, so a GC pause on CI flips the result (it failed PR #725's CI with 1.3 ms vs 2.8 ms). Assert the cache behaviour instead: the second parse of the same content doesn't parse again (unfoldLines runs once), the cache holds one entry, and the result is a copy.

## [10.1.2](https://github.com/Quorafind/Obsidian-Task-Genius/compare/10.1.1...10.1.2) (2026-11-29)

### Bug Fixes

* **mcp:** generate MCP auth tokens with crypto.getRandomValues ([c82c988](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c82c988))
  - generateToken picked characters with Math.random, whose output is predictable and not meant for secrets (CWE-338). Draw bytes from the Web Crypto random number generator instead, and skip bytes that would bias the character choice. Web Crypto is available on desktop and mobile, so no Node module is needed.
* **mcp:** compare the MCP auth token in constant time ([b510b0a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b510b0a))
  - validateRequest compared the bearer token with ===, which returns at the first differing character, so response times could reveal how much of a guessed token is right (CWE-208). Compare with a loop whose time depends only on the lengths. It is plain JavaScript, so nothing pulls in Node's crypto module. Refs #575.

## [10.1.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/10.1.0...10.1.1) (2026-11-28)

### Bug Fixes

* **build:** bundle localforage without its Promise polyfill ([aa82ecd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/aa82ecd))
  - localforage's default build bundles the lie Promise polyfill, whose immediate fallback creates <script> elements at runtime. Obsidian's automated review flags that as an error (code obfuscation) and failed 10.1.0. Alias localforage to its nopromises build; Obsidian's Electron has native Promise.
* **canvas:** stamp duplicated tasks with the local date ([d243622](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d243622))
  - Duplicating a Canvas task appended "(duplicated YYYY-MM-DD)" from toISOString(), the UTC date, so between midnight and the UTC offset it showed yesterday. Use getTodayLocalDateString(), as completion dates already do.

### Documentation

* **changelog:** drop test-only entries from 10.1.0 ([88deb09](https://github.com/Quorafind/Obsidian-Task-Genius/commit/88deb09))
  - The 10.1.0 section listed two CI test-timing commits under Tests; keep the changelog to user-facing features and fixes, as for 10.0.0 (#678).

### Tests

* **canvas:** expect the local completion date ([3e2b1dd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/3e2b1dd))
  - The canvas updater writes completion dates in local time, but the test expected the UTC date, so it failed between 00:00 and 08:00 in the pinned Asia/Shanghai timezone (it failed CI for the 10.1.0 release commit).

# Changelog

All notable changes to this project will be documented in this file.


## [10.1.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/10.0.1...10.1.0) (2026-11-28)

### Features

* **file-source:** list status mappings in settings with remove buttons ([228f289](https://github.com/Quorafind/Obsidian-Task-Genius/commit/228f289))
  - Custom "metadata value -> task symbol" mappings were saved but never
* **quick-capture:** add default tags to captured tasks ([59f079e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/59f079e))
  - Quick capture had no way to tag every new task, which users of the
* **progress:** option to count abandoned tasks as completed ([cc04462](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cc04462))
  - Progress bars only counted completed marks as done, so abandoned tasks
* **status:** auto-abandon parent task when all subtasks are abandoned ([d5c9a1b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d5c9a1b))
  - Parent automation could only complete the parent (all children [x]) or
* **forecast:** show completed tasks on their completion date ([5aa8045](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5aa8045))
  - Forecast placed tasks only by scheduled or due date (getRelevantDate),
* **sort:** sort by completed date, created date and file path ([e12d107](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e12d107))
  - The task comparator already handled completedDate, createdDate and

### Bug Fixes

* **views:** show only the matching branch of context parents in tree mode ([3597dba](https://github.com/Quorafind/Obsidian-Task-Genius/commit/3597dba))
  - In tree mode a section's task whose parent is outside the section is shown
* **filter:** accept relative dates like "today" in date filters ([edd67fa](https://github.com/Quorafind/Obsidian-Task-Genius/commit/edd67fa))
  - The date conditions of view filters used a native date picker and parsed
* **views:** make Gantt and calendar task text readable on its colours ([ab59426](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ab59426))
  - Gantt labels drawn beside narrow bars had no fill, so the SVG text was
* **gutter:** keep the task gutter off indented task checkboxes ([aa967ac](https://github.com/Quorafind/Obsidian-Task-Genius/commit/aa967ac))
  - The task gutter column, placed after the text, carried CodeMirror's
* **fluent:** include subprojects when selecting a parent in project tree ([58a0f03](https://github.com/Quorafind/Obsidian-Task-Genius/commit/58a0f03))
  - In the sidebar's project tree a parent's count includes its subprojects,
* **status:** show configured status names in task views ([c6dce94](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c6dce94))
  - The task views' status indicator and the Bases view's "Switch status"
* **views:** fix "Plugin no longer active" on restored Task Genius tabs ([b391467](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b391467))
  - The main Task Genius view (and its side leaves), the setup guide and the
* **icons:** fill the completed icon in themes that restyle checkmarks ([b267fec](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b267fec))
  - The completed icon's ::after only set its mask and colour and borrowed the
* **icons:** leave checkboxes in community plugin READMEs unstyled ([b9ac2e1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b9ac2e1))
  - The icon manager gave data-tg-status to every task checkbox in the window,
* **commands:** add the commands that open each view at startup ([d7063e6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d7063e6))
  - The per-view commands (Inbox, Forecast, custom views, ...) were only
* **fluent:** match sidebar project counts to the tasks a project shows ([96c0849](https://github.com/Quorafind/Obsidian-Task-Genius/commit/96c0849))
  - The sidebar project list counted every indexed task, including tasks the
* **fluent:** show the Task Genius tab when picking a view in side leaves ([4354e2a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4354e2a))
  - With "Use workspace side leaves" on, choosing a view or project in the
* **task-view:** apply view sort rules to top-level tasks in tree mode ([69841d6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/69841d6))
  - The shared task list renderer (Projects, Tags, Forecast, Review and
* **parent-task:** reset parent when children are back to not started ([c17e563](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c17e563))
  - "Mark parent as 'In Progress'" only moved parents forward, so a parent
* **sort:** keep nested list items with their task when sorting ([0272c9f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0272c9f))
  - The in-editor sort only moved task lines, so plain list items nested under
* **calendar:** capture tasks to the clicked day's daily note ([95fe761](https://github.com/Quorafind/Obsidian-Task-Genius/commit/95fe761))
  - Quick capture always resolved the daily note path with moment(), so a
* **editor:** don't toggle task status on paste, drop or line rewrites ([09da471](https://github.com/Quorafind/Obsidian-Task-Genius/commit/09da471))
  - The status cycler took any change starting with a task prefix or holding
* **index:** drop tasks of deleted files from the restored cache ([29fea50](https://github.com/Quorafind/Obsidian-Task-Genius/commit/29fea50))
  - On startup the index is restored from its saved snapshot without a vault
* **file-tasks:** stop showing a time on date-only file task dates ([40e898f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/40e898f))
  - FileSource and the file metadata parser read frontmatter dates with
* **habit:** show habits added in settings without restarting ([b999333](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b999333))
  - The habit manager was only created at startup when habits were enabled, so
* **table:** show dates as YYYY-MM-DD instead of the locale format ([73791dd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/73791dd))
  - The table and its tree mode formatted dates with toLocaleDateString(),
* **workflow:** create the next stage task when moving past a stage ([63c1b2b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/63c1b2b))
  - createWorkflowStageTransition receives a 0-based line number but passed it

## [10.0.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/10.0.0...10.0.1) (2026-11-28)

### Features

* **changelog:** show only user-facing changes in the plugin ([98e1bac](https://github.com/Quorafind/Obsidian-Task-Genius/commit/98e1bac))
  - CHANGELOG.md lists every conventional commit, so a release section in
* **settings:** put About first and show the changelog in it ([b45424e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b45424e))
  - The Information group (About) is now the first group in the Task

### Bug Fixes

* **onboarding:** restore the setup guide ([aaf635c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/aaf635c))
  - The v10 entry refactor (f28ea8e9) also dropped onboarding: the
* **changelog:** load the changelog view styles again ([e10efc7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e10efc7))
  - The v10 entry refactor also dropped the import of styles/changelog.scss
* **changelog:** restore the changelog view, command and update notice ([a9d84d4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a9d84d4))
  - The v10 entry refactor (f28ea8e9) dropped the ChangelogManager and the
* **settings:** pad and scroll the settings sidebar again ([12bfb3a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/12bfb3a))
  - Since Obsidian 1.15, .modal.mod-settings .vertical-tab-header has no

### Documentation

* **changelog:** drop development-only entries from 10.0.0 ([8e319a6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8e319a6))
  - The in-app changelog reads CHANGELOG.md from master. Seven 10.0.0

# Changelog

All notable changes to this project will be documented in this file.


## [10.0.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.13.1...10.0.0) (2026-11-28)

### Features

* **calendar:** add Apple CalDAV two-way sync with write operations ([97f28e7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/97f28e7))
  - Implement createEvent, updateEvent, deleteEvent methods in AppleCaldavProvider
* integrate calendar auth manager and update styles ([5610bc4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5610bc4))
  - Register CalendarAuthManager in plugin entry point
* **dataflow:** enhance WriteAPI and project data handling ([3d4c4ed](https://github.com/Quorafind/Obsidian-Task-Genius/commit/3d4c4ed))
  - Extend WriteAPI with new task manipulation methods
* **ics:** enhance ICS calendar integration ([c456c38](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c456c38))
  - Extend IcsManager with improved event parsing and caching
* **calendar:** add Google/Outlook Calendar OAuth integration ([cfa4671](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cfa4671))
  - Add CalendarAuthManager with PKCE OAuth 2.0 flow
* **widgets:** add embeddable widget system with codeblock support ([bb3cc33](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bb3cc33))
  - Introduce a new widget architecture for embedding task views directly in
* **settings:** add modal settings interface with vertical tabs ([c3165c5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c3165c5))
  - Introduce a new SettingsModal component that provides a full-featured

### Bug Fixes

* **migration:** keep the timeline sidebar for users upgrading to 10.0.0 ([b9b9e9c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b9b9e9c))
  - #612 made Enable Timeline Sidebar gate every way the sidebar opens and
* **settings:** align entry page section headings with their grids ([f963c8c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f963c8c))
  - Setting headings get 16px inline padding in Obsidian 1.15's settings
* **settings:** use setHeading for the settings entry page sections ([6f09fdd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6f09fdd))
  - The Obsidian review action raises
* **lint:** reset inline styles without static style assignments ([43ce6ef](https://github.com/Quorafind/Obsidian-Task-Genius/commit/43ce6ef))
  - The Obsidian review action raises obsidianmd/no-static-styles-assignment
* **lint:** use the u flag for emoji character classes and drop useless escapes ([5ca3784](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5ca3784))
  - Scanner rules: no-misleading-character-class 85 -> 0,
* **timeline:** enable the timeline sidebar by default ([aa79dad](https://github.com/Quorafind/Obsidian-Task-Genius/commit/aa79dad))
  - Now that the option actually gates the sidebar, a false default would
* **settings:** apply the LYTMode status theme ([84933b3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/84933b3))
  - The theme picker looked up `value.toLowerCase() + "SupportedStatuses"`
* **mcp:** start the MCP server again on plugin load ([f5e2495](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f5e2495))
  - The entry-point refactor in f28ea8e9 removed the code that created and
* **icons:** load checkbox icon styles from styles.css ([9f3f0af](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9f3f0af))
  - TaskGeniusIconManager generated its CSS at runtime, one rule set per
* **security:** evaluate progress text expressions without new Function ([473b6fe](https://github.com/Quorafind/Obsidian-Task-Genius/commit/473b6fe))
  - Obsidian's directory scanner reports the Function constructor as an
* **security:** stop assigning HTML strings to innerHTML ([50b8961](https://github.com/Quorafind/Obsidian-Task-Genius/commit/50b8961))
  - Obsidian's directory scanner reports innerHTML assignments as errors
* **render:** hide the legacy 🚀 start date in task text ([5536ef9](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5536ef9))
  - Task lists render content through clearAllMarks, which stripped 🛫
* **kanban:** map the "Lowest" priority column to priority 1 ([1bbcb69](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1bbcb69))
  - getColumnValueFromTitle checked title.includes("Low") before "Lowest",
* **auto-date:** write canonical start date marker and read legacy one ([b22b9ad](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b22b9ad))
  - The auto date manager wrote start dates as 🚀 while the parser, task
* **write:** keep trailing block reference last when writing metadata ([afc9ebc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/afc9ebc))
  - WriteAPI appended or regenerated metadata on the whole task line, so a
* **fluent:** stop auto-collapse from undoing the side-leaf toggle ([8bfef2f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8bfef2f))
  - The narrow-pane auto-collapse calls toggleSidebar(), which in side-leaves
* **settings:** re-render settings tabs after changes in the modal ([2e02691](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2e02691))
  - Tab renderers get the SettingsModal as `settingTab` and call
* **timeline:** make "Enable Timeline Sidebar" gate the sidebar ([7154cb4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/7154cb4))
  - The setting was only checked for auto-open: the command always opened
* **settings:** make status cycle name and mark inputs editable ([08baf85](https://github.com/Quorafind/Obsidian-Task-Genius/commit/08baf85))
  - The status reorder Sortable filters ".setting-item", which wraps every
* **calendar:** make the year view scrollable when it does not fit ([153042e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/153042e))
  - The year view renders into the TG calendar's .tg-view-container, which
* **calendar:** update the date label on prev/next/today ([512a94e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/512a94e))
  - With the TG calendar mounted, navigate() and goToToday() moved the
* **dataflow:** apply project detection to File Source tasks ([1c1943a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1c1943a))
  - File Source tasks went straight to the repository without project
* **status:** use configured marks in task details status selector ([4b6eeb5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4b6eeb5))
  - StatusComponent took the first mark of each taskStatuses group (">" for
* **project:** resolve #project/ tags to the file's detected project ([419fffc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/419fffc))
  - Tags cannot hold spaces, so the write path stores a detected project
* **filter:** open the Add filter dropdown in the view's window ([9fe47bd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9fe47bd))
  - FilterDropdown appended itself to the main window's document.body and
* **quadrant:** complete tasks from the Matrix card checkbox ([e304c6b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e304c6b))
  - The card checkbox sent a hardcoded "x"/" " mark via onTaskStatusUpdate,
* **dataflow:** normalise project values before tasks are stored ([2421cae](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2421cae))
  - Non-string frontmatter project values (number, list, [[link]]) reached
* **inline-editor:** stop saving typed metadata on a timer ([6440030](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6440030))
  - Every input event in an inline metadata field queued an 800 ms debounced
* **fluent:** persist status changes from the Status (kanban) view ([b34c1ae](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b34c1ae))
  - Fluent built the ViewComponentManager handlers without onTaskStatusUpdate,
* **recurrence:** skip weekends for "every weekday" tasks ([5e1328e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5e1328e))
  - The "every <unit>" fallback in calculateNextDueDate had no weekday case,
* **quick-capture:** format sidebar captures as tasks ([f6ff905](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f6ff905))
  - The timeline sidebar Quick Capture passed the raw editor text to
* **fluent:** apply status chosen from the Switch status menu ([8fa319f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8fa319f))
  - The multi-cycle menu items built the updated task first and passed it as
* **task-edit:** keep task time when saving dates from date inputs ([b233f46](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b233f46))
  - localDateStringToTimestamp stored picked dates at 12:00 UTC (20:00 in
* **recurrence:** shift all task dates with the next occurrence ([ffab629](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ffab629))
  - createRecurringTask wrote the computed date only into the base field and
* **quick-capture:** normalize target path before looking up the file ([355879f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/355879f))
  - saveCapture looked the target up by the raw joined path, so a daily note
* **fluent:** drop sidebar project filter when switching views ([7a6e5c3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/7a6e5c3))
  - Selecting a project in the sidebar adds a project filter group to the
* **date-picker:** align weekday headers with locale week start ([fd26263](https://github.com/Quorafind/Obsidian-Task-Genius/commit/fd26263))
  - The grid starts at startOf("week"), which follows the moment locale
* **release:** honor changelog preset types; backfill beta.6 notes ([dff841d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/dff841d))
  - @release-it/conventional-changelog 10.0.2 passed only preset.name to the
* **release:** correct require path in beta-continue config ([c9971b8](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c9971b8))

### Refactors

* **lint:** drop the redundant jest namespace augmentation ([7cc4a99](https://github.com/Quorafind/Obsidian-Task-Genius/commit/7cc4a99))
  - test-setup.ts re-declared jest.Mock's call signature in a global
* **lint:** build the About tab donate link with DOM APIs ([12d9c62](https://github.com/Quorafind/Obsidian-Task-Genius/commit/12d9c62))
  - The donate button was replaced by assigning an HTML string to
* **lint:** replace explicit any in shared metadata and event contracts ([d283c32](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d283c32))
  - Scanner rule: @typescript-eslint/no-explicit-any ("Unexpected any").
* **lint:** replace explicit any in dataflow workers ([82b15af](https://github.com/Quorafind/Obsidian-Task-Genius/commit/82b15af))
  - Scanner rule: @typescript-eslint/no-explicit-any ("Unexpected any").
* **lint:** replace explicit any in the dataflow layer ([b960659](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b960659))
  - Scanner rule: @typescript-eslint/no-explicit-any ("Unexpected any").
* **lint:** replace explicit any in utils, parsers, cache and core ([0627aac](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0627aac))
  - Scanner rule: @typescript-eslint/no-explicit-any ("Unexpected any").
* **lint:** replace explicit any in shared type definitions ([04344c9](https://github.com/Quorafind/Obsidian-Task-Genius/commit/04344c9))
  - Scanner rule: @typescript-eslint/no-explicit-any ("Unexpected any").
* **lint:** replace explicit any in mcp, services and misc modules ([04d1141](https://github.com/Quorafind/Obsidian-Task-Genius/commit/04d1141))
  - Scanner rule @typescript-eslint/no-explicit-any ("Unexpected any") in
* **lint:** replace explicit any in editor extensions, pages and commands ([30db641](https://github.com/Quorafind/Obsidian-Task-Genius/commit/30db641))
  - Scanner rule @typescript-eslint/no-explicit-any:
* **lint:** replace explicit any in managers ([69cee16](https://github.com/Quorafind/Obsidian-Task-Genius/commit/69cee16))
  - Scanner rule @typescript-eslint/no-explicit-any:
* **lint:** replace explicit any in on-completion, workflow and quick-capture components ([40980f5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/40980f5))
  - Scanner rule @typescript-eslint/no-explicit-any in
* **lint:** replace explicit any in shared ui components ([bdd5c9a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bdd5c9a))
  - Scanner rule @typescript-eslint/no-explicit-any in src/components/ui:
* **lint:** replace explicit any in calendar, gantt, kanban and related views ([b26c13e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b26c13e))
  - Scanner rule: @typescript-eslint/no-explicit-any.
* **lint:** replace explicit any in settings and onboarding components ([03e35fc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/03e35fc))
  - Scanner rule @typescript-eslint/no-explicit-any in
* **lint:** replace explicit any in task view and table components ([33f9146](https://github.com/Quorafind/Obsidian-Task-Genius/commit/33f9146))
  - Scanner rule: @typescript-eslint/no-explicit-any
* **lint:** replace explicit any in fluent view components ([1e588bc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1e588bc))
  - Scanner rule: @typescript-eslint/no-explicit-any
* **lint:** tighten union, enum, function and this typings ([6889de2](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6889de2))
  - Scanner rules (before -> after):
* **lint:** drop unnecessary type assertions ([e5cbb36](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e5cbb36))
  - Scanner rule @typescript-eslint/no-unnecessary-type-assertion: 385 -> 0.
* **lint:** move static inline styles into stylesheet classes ([798abfe](https://github.com/Quorafind/Obsidian-Task-Genius/commit/798abfe))
  - Scanner rule obsidianmd/no-static-styles-assignment: 101 -> 0.
* **lint:** stop passing promises where void is expected ([9b74bc2](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9b74bc2))
  - Scanner rules:
* **lint:** mark fire-and-forget promises explicitly ([464cfc3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/464cfc3))
  - Scanner rule @typescript-eslint/no-floating-promises: 249 -> 0.
* **lint:** guard Node modules, drop confirm() and plugin-as-component ([cc68311](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cc68311))
  - Scanner rules:
* **lint:** keep view preferences in vault-scoped localStorage ([ce1b7e8](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ce1b7e8))
  - Scanner rule no-restricted-globals (raw localStorage): 19 -> 0
* **lint:** narrow files with instanceof and cross-window instanceOf ([0ec85fa](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0ec85fa))
  - Scanner rules:
* **lint:** replace deprecated API usage ([e5df435](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e5df435))
  - Scanner rule @typescript-eslint/no-deprecated: 48 -> 0
* **lint:** fix empty blocks, expression statements and small JS findings ([c825af1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c825af1))
  - Scanner rules:
* **lint:** remove unused imports, locals and catch bindings ([ee4bb37](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ee4bb37))
  - Scanner rule @typescript-eslint/no-unused-vars: 392 -> 0
* **lint:** use the right window's document for popout windows ([e66c414](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e66c414))
  - Scanner rules: obsidianmd/prefer-active-doc 68 -> 4,
* **lint:** use window-scoped timers for popout window compatibility ([938a238](https://github.com/Quorafind/Obsidian-Task-Genius/commit/938a238))
  - Scanner rule obsidianmd/prefer-window-timers: 220 -> 0.
* **lint:** use Obsidian createDiv/createSpan/createFragment helpers ([e973b87](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e973b87))
  - Clear the obsidianmd/prefer-create-el scanner findings:
* **lint:** wrap switch cases with lexical declarations in blocks ([0b3b748](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0b3b748))
  - Scanner rule no-case-declarations: 113 -> 0.
* **project:** type project-name helpers without any ([682480b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/682480b))
  - Obsidian's review scanner flags the Record<string, any> metadata access
* **project:** type project-name helpers without any ([b644602](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b644602))
  - Obsidian's review scanner flags the Record<string, any> metadata access
* **project:** add shared project name normalisation helpers ([309ca2c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/309ca2c))
  - Project values from tags, inline fields, frontmatter, detection and File
* **v10:** modularize entry + gantt year-view and project grouping fixes ([f28ea8e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f28ea8e))
  - Decompose the monolithic plugin entry into bootstrap modules and extracted
* **settings:** improve settings modal UI and tabs ([00ac2b0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/00ac2b0))
  - Update SettingsModal with calendar settings integration
* **styles:** migrate from CSS to SCSS ([7116bb1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/7116bb1))
  - Convert all .css files to .scss format

### Documentation

* **changelog:** backfill commits hidden from 9.14.0-beta.5 notes ([d335945](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d335945))
  - Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
* **v10:** self-contained worktree briefs for Phase 1-4 ([d5d03cf](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d5d03cf))
  - Splits the v10 Phase 1-4 work into 5 self-contained briefs in
* Phase 0 deferred items + Phase 1-4 worktree split plan ([e90fc53](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e90fc53))
  - PHASE0_DEFERRED.md tracks the two W6 items that couldn't ship in Phase 0:
* update README and simplify DEVELOPMENT structure ([b1caa05](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b1caa05))
  - Update README installation links to correct GitHub repo

### Tests

* pin suite timezone to UTC+8; relax suggest perf budget on CI ([fdc02ae](https://github.com/Quorafind/Obsidian-Task-Genius/commit/fdc02ae))
  - Date fixtures hardcode epoch values for local midnight in UTC+8, so the
* **dataflow:** critical-path integration tests (Phase 0 W5) ([d583e96](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d583e96))
  - Adds three integration tests that exercise the full dataflow pipeline
* **dataflow:** add integration test fixtures for orchestrator ([dd3fe89](https://github.com/Quorafind/Obsidian-Task-Genius/commit/dd3fe89))
  - Phase 0 W0 of the v10 refactor: introduce a buildOrchestrator()

### Styles

* apply eslint --fix (prefer-const, no-inferrable-types) ([e30638d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e30638d))
  - Mechanical auto-fix only: let -> const for never-reassigned bindings and
* format test files with consistent spacing ([4d3116c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4d3116c))
  - Apply consistent code formatting to integration test files
* **fluent:** simplify theme by removing redundant backgrounds and borders ([62f235a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/62f235a))
  - Comment out background-color on sidebar container

## [9.13.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.13.0...9.13.1) (2025-12-11)

## [9.13.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.6...9.13.0) (2025-12-09)

### Features

* **timer:** add timer statistics panel and Working On view ([9be6bf7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9be6bf7))
  - Add TimerStatisticsPanel component for displaying active and completed timers

## [9.12.6](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.5...9.12.6) (2025-12-07)

### Features

* **quick-capture:** auto-fill metadata from active filter state ([bb79032](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bb79032))

## [9.12.5](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.4...9.12.5) (2025-12-04)

### Bug Fixes

* **view:** update sidebar list based on filtered tasks in two-column views ([555782b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/555782b))
* **quick-capture:** initialize default filename when input is empty ([d2845e6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d2845e6))

## [9.12.4](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.3...9.12.4) (2025-12-03)

### Features

* **fluent:** add drag and drop support for sidebar items ([35422e2](https://github.com/Quorafind/Obsidian-Task-Genius/commit/35422e2))
* **kanban:** add column visibility toggle with hide/unhide functionality ([6ce9671](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6ce9671))

## [9.12.3](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.2...9.12.3) (2025-12-01)

### Features

* **mcp:** add meta tools and field filtering for reduced token usage ([f997b18](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f997b18))

## [9.12.2](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.1...9.12.2) (2025-11-30)

### Features

* **bases:** enhance metadata mapping and frontmatter updates ([2a7d245](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2a7d245))
  - Add comprehensive property mapping system with metadata mappings support

## [9.12.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.12.0...9.12.1) (2025-11-30)

### Features

* **time-parsing:** improve emoji-based date type detection and time preservation ([82a2020](https://github.com/Quorafind/Obsidian-Task-Genius/commit/82a2020))

### Refactors

* **calendar:** use built-in DateFnsAdapter from @taskgenius/calendar ([5fb5ff6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5fb5ff6))
  - Remove redundant custom date adapter implementations in favor of the DateFnsAdapter exported directly from @taskgenius/calendar library.

## [9.12.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.11.0...9.12.0) (2025-11-29)

### Features

* **quick-capture:** add date-only input mode toggle ([25fe82d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/25fe82d))
* **release:** include commit body in changelog output ([b1e3c22](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b1e3c22))
* **quick-capture:** add datetime-local support for task dates ([359ea6d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/359ea6d))
* **calendar:** add custom calendar views with configurable options ([e8c1dd1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e8c1dd1))
* **date:** add time component support for task dates ([568dcbe](https://github.com/Quorafind/Obsidian-Task-Genius/commit/568dcbe))
  - Extend regex patterns to support HH:mm time format in date fields

### Bug Fixes

* **calendar:** preserve allDay property and fix context menu task lookup ([e89e3e5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e89e3e5))
* **calendar:** integrate @taskgenius/calendar and fix date handling ([8ffd5ce](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8ffd5ce))
  - Refactor calendar component to use @taskgenius/calendar for month/week/day views

### Refactors

* **api:** use formatDateSmart for frontmatter date fields ([47a6565](https://github.com/Quorafind/Obsidian-Task-Genius/commit/47a6565))
* **calendar:** update calendar component integration and styles ([6987fdd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6987fdd))
  - Add TaskCalendarAdapter for task-to-calendar event conversion

### Styles

* **calendar:** improve theming and add allday section styles ([428d3af](https://github.com/Quorafind/Obsidian-Task-Genius/commit/428d3af))
* apply code formatting and trailing comma fixes ([5b6e488](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5b6e488))
  - Standardize trailing comma style across codebase

## [9.11.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.10.3...9.11.0) (2025-11-19)

### Features

* **status:** extend multi-cycle support to all task switching contexts ([6894195](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6894195))
* **kanban:** prevent dragging tasks into Other column ([c821558](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c821558))
* **kanban:** add cycle selector and Other column for unmatched tasks ([36d8340](https://github.com/Quorafind/Obsidian-Task-Genius/commit/36d8340))
* **status:** add multi-cycle status support with priority-based selection ([7244d91](https://github.com/Quorafind/Obsidian-Task-Genius/commit/7244d91))

### Bug Fixes

* add async/await to habit operations and mark parameter to status config ([bf36bf2](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bf36bf2))

## [9.10.3](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.10.2...9.10.3) (2025-11-17)

### Bug Fixes

* **editor:** correct transaction filter execution order for status cycling ([0da1978](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0da1978))

## [9.10.2](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.10.1...9.10.2) (2025-11-14)

### Refactors

* improve error handling and status mark display ([37606e0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/37606e0))

## [9.10.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.10.0...9.10.1) (2025-11-13)

### Bug Fixes

* **quick-capture:** prevent duplicate tags when typing multi-level tags ([88787d5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/88787d5))

## [9.10.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.9...9.10.0) (2025-11-13)

### Features

* **fluent:** add custom button support to top navigation ([2177d9a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2177d9a))
* **grouping:** add task grouping system with multiple dimensions ([bcd3f2b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bcd3f2b))

### Refactors

* improve code quality and use Obsidian API methods ([0878bf1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0878bf1))

### Styles

* update group-by style issue ([2b7301b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2b7301b))

## [9.9.9](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.8...9.9.9) (2025-11-12)

### Features

* **mcp:** add server logging system with modal viewer ([586e861](https://github.com/Quorafind/Obsidian-Task-Genius/commit/586e861))

## [9.9.8](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.7...9.9.8) (2025-11-11)

### Features

* **fluent:** add modern/classic interface style option ([f74966e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f74966e))

### Bug Fixes

* **quick-capture:** prevent double-adding # to tags ([0da1f19](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0da1f19))

### Refactors

* **mcp:** optimize server initialization and fix UTF-8 encoding ([79aae98](https://github.com/Quorafind/Obsidian-Task-Genius/commit/79aae98))
* **details:** restructure task details DOM hierarchy ([32bb832](https://github.com/Quorafind/Obsidian-Task-Genius/commit/32bb832))
* **fluent:** extract overdue task checking logic ([6745487](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6745487))

### Styles

* **fluent:** implement modern interface styles ([447f637](https://github.com/Quorafind/Obsidian-Task-Genius/commit/447f637))
* **fluent:** format code and fix linting issues ([bd2a438](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bd2a438))

## [9.9.7](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.6...9.9.7) (2025-11-09)

### Styles

* **ui:** refine colors and improve visual consistency ([021dc1d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/021dc1d))
* **ui:** refactor CSS imports and modernize task item styling ([54e55f4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/54e55f4))

## [9.9.6](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.5...9.9.6) (2025-11-06)

### Features

* support indicator for better status handling ([d36026c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d36026c))

### Bug Fixes

* calculate recurrence date shoudld work with due date rather than only with current date ([c5677e6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c5677e6))

### Performance

* improve onboarding performance when open view with Obsidian onloading ([baa280e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/baa280e))

### Styles

* update bumped styles ([2d959e9](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2d959e9))
* update task indicator style ([82df80c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/82df80c))

## [9.9.5](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.4...9.9.5) (2025-11-03)

### Features

* Add key mapping for 'repeat' to 'recurrence' ([0da3bc1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0da3bc1))

### Refactors

* **editor:** improve date picker stability and architecture ([befbd6d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/befbd6d))

## [9.9.4](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.3...9.9.4) (2025-10-30)

### Features

* **rendering:** use originalMarkdown for file-source tasks ([20838fd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/20838fd))
* **file-source:** add frontmatter update support in WriteAPI ([d1132e1](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d1132e1))
* **file-source:** add metadata field mapping configuration ([f7456af](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f7456af))

### Bug Fixes

* **file-source:** remove project tag when deriving project from tags ([4f0dc24](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4f0dc24))
* project tag is not recognized when index file tasks ([66e1f6a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/66e1f6a))
* tag input event issue ([4d04384](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4d04384))

### Refactors

* **task-view:** remove debouncing from task list rendering ([dc74b9c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/dc74b9c))

### Styles

* format code with prettier ([bc3a1d3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bc3a1d3))

## [9.9.3](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.2...9.9.3) (2025-10-26)

### Features

* **fluent:** add automatic sorting to data manager ([e9e8979](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e9e8979))

### Bug Fixes

* **fluent:** resolve view mode availability and navigation rendering ([3fbdf4f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/3fbdf4f))

## [9.9.2](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.1...9.9.2) (2025-10-23)

### Features

* **fluent:** add responsive sidebar auto-collapse ([d5f27b7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d5f27b7))

### Bug Fixes

* **fluent:** resolve filter state loading and flickering issues ([8c89618](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8c89618))
* **bulk-ops:** fix project list not showing in bulk move menu ([0f3726d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0f3726d))
* **fluent:** remove auto-expand behavior from responsive sidebar ([9e3e95d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9e3e95d))

## [9.9.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.9.0...9.9.1) (2025-10-21)

### Refactors

* implement filter notice and remove unused code ([b566533](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b566533))
* **storage:** migrate from localStorage to Obsidian app storage API ([01bbd43](https://github.com/Quorafind/Obsidian-Task-Genius/commit/01bbd43))

### Styles

* **fluent:** add responsive tab text hiding for narrow views ([a1fc6b6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a1fc6b6))

## [9.9.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.14...9.9.0) (2025-10-21)

### Features

- **Fluent Interface**: Brand new modern interface mode

![task_genius_dark](https://github.com/Quorafind/Obsidian-Task-Genius/blob/master/media/fluent.png?raw=true)

- **Bulk Operations**: Select and manage multiple tasks at once
  - Multi-task Selection: Select multiple tasks with pressing `Shift` key
  - Bulk Operations when you right click on these selected tasks
- **Quick Capture Enhancements**: More powerful task capture
  - Multi-mode Capture: Create tasks or entire files
  - Template Folder Support: Use templates from folders with content merging
  - File Name Template Dropdown: Quick access to common filename patterns
  - Comprehensive Frontmatter: Auto-generate frontmatter for new files
  - Mode Persistence: Remembers your last capture mode
- **Module Visibility Control**: Show/hide modules in fluent interface
- **In-app Changelog Viewer**: View release notes directly in the app with auto-display on updates
- **Enhanced Onboarding**: Guided setup experience
  - Fluent/Legacy Mode Selection: Choose your preferred interface
  - Theme-aware Preview Images: See what each mode looks like
  - Progressive Steps: Step-by-step configuration
  - File Filter Configuration: Set up task sources during onboarding
- **Bases Integration**: Full support Obsidian 1.10.0+
- **Settings Improvements**:
  - Dedicated Interface Settings Tab: Easily switch between Fluent/Legacy modes
  - Tabbed Source Configuration: Better organized index settings
  - Workspace Selector Component: Quickly navigate between workspaces

### Fixes

- **Editor Extensions**: Resolved transaction conflicts between workflow and date managers
- **Workspace**: Improved async handling and error recovery in module visibility
- **Filter**: Fixed proper initialization of filter components
- **Workspace**: Fixed filter state persistence and restoration issues
- **Task Mover**: Prevented archive markers on non-task lines and preserved folded content
- **Settings**: Manage workspace setting now correctly jumps to workspace settings tab
- **Editor**: Improved date positioning in task content (cancel date now goes before task content)
- **Changelog**: Improved cache serialization
- **UI**: Corrected translation interpolation and button alignment

### Improvements

- **State Management**: Improved workspace state management and persistence reliability
- **Code Quality**: Removed void keywords and standardized code formatting
- **Quick Capture**: Consolidated modal imports and improved code quality
- **View Copy**: Enhanced with intelligent two-column preset detection
- **Workflow**: Improved code quality and type safety
- **Performance**: Optimized view initialization and reduced unnecessary renders
- **Search**: Made search query ephemeral across workspace switches
- **License**: Added FSL-1.1-ALv2 license and contributor license agreement
- **Documentation**: Updated with CLA and license information, added PR template


## [9.8.14](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.13...9.8.14) (2025-09-19)

### Bug Fixes

* **write:** sanitize spaces in project and context tags for Tasks format ([3362968](https://github.com/Quorafind/Obsidian-Task-Genius/commit/3362968))
* **write:** preserve spaces in project and context tags when updating tasks ([f770126](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f770126))

### Refactors

* remove unused plus token regex pattern ([c8dfe57](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c8dfe57))
* extract token regexes to centralized location ([ede2379](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ede2379))

### Styles

* **icons:** enhance checkbox hover effects ([58a22af](https://github.com/Quorafind/Obsidian-Task-Genius/commit/58a22af))

## [9.8.13](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.12...9.8.13) (2025-09-17)

### Bug Fixes

* **write:** preserve unknown dataview fields when updating task metadata ([01613e5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/01613e5))
* **write:** preserve wiki links and inline code when updating task metadata ([a787cee](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a787cee))

## [9.8.12](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.11...9.8.12) (2025-09-16)

### Bug Fixes

* **view:** prevent rendering when container not visible ([2d5c117](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2d5c117))
* **write:** unify status→date pipeline; correct date insert positions; prevent clearing content; improve recurring due-date calc (weekly/monthly) and new task generation; ensure single write events; safer delete/batch ops; refs #444 #446 #431 #415 ([c75f207](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c75f207))
* **tags:** ignore escaped \#tag to align with Obsidian behavior; refs #438 ([4a15c61](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4a15c61))
* **view:** ensure single-instance activation for main view and timeline sidebar; dedupe duplicate leaves; refs #428 ([a94d20d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a94d20d))
* **status-cycler:** prevent status cycling on normal typing in empty checkbox; avoids conflicts with Easy Typing capitalization; refs #409 ([25b2349](https://github.com/Quorafind/Obsidian-Task-Genius/commit/25b2349))

### Refactors

* improve task parsing, date management, and tag handling ([cf51bdb](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cf51bdb))

## [9.8.11](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.10...9.8.11) (2025-09-15)

### Features

* **dataflow:** enhance project configuration and metadata handling ([ab5b945](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ab5b945))
* **settings:** add reset all settings functionality ([fd6df16](https://github.com/Quorafind/Obsidian-Task-Genius/commit/fd6df16))

### Bug Fixes

* **tasks:** improve task completion handling and metadata updates ([46197db](https://github.com/Quorafind/Obsidian-Task-Genius/commit/46197db))

### Refactors

* **projects:** optimize popover creation with Obsidian APIs ([574fbc8](https://github.com/Quorafind/Obsidian-Task-Genius/commit/574fbc8))

## [9.8.10](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.9...9.8.10) (2025-09-13)

### Bug Fixes

* **tasks:** restore recurring task creation on completion ([e3a9f69](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e3a9f69))

### Refactors

* **dataflow:** improve ObsidianSource lifecycle management ([0da0bd8](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0da0bd8))

## [9.8.9](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.8...9.8.9) (2025-09-11)

### Bug Fixes

* **date-picker:** improve robustness when document changes ([9a92ba6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9a92ba6))
* **tasks:** restore recurring task creation on completion ([4ba8b97](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4ba8b97))

## [9.8.8](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.7...9.8.8) (2025-09-11)

### Bug Fixes

* **file-filter:** correct folder rule matching for nested paths ([895444c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/895444c))

## [9.8.7](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.6...9.8.7) (2025-09-09)

### Bug Fixes

* **task-view:** allow task selection when inline editor is disabled ([81f7775](https://github.com/Quorafind/Obsidian-Task-Genius/commit/81f7775))
* **metadata:** add reindexing prompts for inheritance settings and improve augmentor sync ([6c51119](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6c51119))

### Refactors

* **debounce:** use Obsidian's built-in debounce utility and reduce log spam ([36ca266](https://github.com/Quorafind/Obsidian-Task-Genius/commit/36ca266))

## [9.8.6](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.5...9.8.6) (2025-09-07)

### Bug Fixes

* **project:** restore project config settings synchronization ([42d67c6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/42d67c6))

## [9.8.5](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.4...9.8.5) (2025-09-07)

### Bug Fixes

* **kanban:** improve status mark resolution and task selection ([9c5b27c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9c5b27c))

## [9.8.4](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.3...9.8.4) (2025-09-06)

### Bug Fixes

* **habit:** improve count habit display and prevent dataflow loops ([f868c16](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f868c16))

## [9.8.3](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.2...9.8.3) (2025-09-06)

### Features

* **habit:** add quick create habit button in habit view ([dad5480](https://github.com/Quorafind/Obsidian-Task-Genius/commit/dad5480))

### Bug Fixes

* **sidebar:** open habit settings tab directly instead of modal ([37ef1a8](https://github.com/Quorafind/Obsidian-Task-Genius/commit/37ef1a8))
* **habit:** use boolean values for daily habit completion tracking ([5550cb0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5550cb0))

### Styles

* **habit:** add container for habit create button ([b0f8912](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b0f8912))

## [9.8.2](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.1...9.8.2) (2025-09-05)

### Features

* **task-view:** add modifier key navigation to open tasks in source file ([8700e54](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8700e54))

### Refactors

* **dataflow:** improve file filtering and task indexing performance ([937d7b7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/937d7b7))

## [9.8.1](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.8.0...9.8.1) (2025-09-05)

### Bug Fixes

* **quick-capture:** prevent window height expansion during text input ([f4c0ebc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f4c0ebc))

## [9.8.0](https://github.com/Quorafind/Obsidian-Task-Genius/compare/9.7.6...9.8.0) (2025-09-04)

### Breaking Changes

* **dataflow:** complete TaskManager to Dataflow migration with enhanced APIs ([a5884b3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a5884b3))
  TaskManager has been removed in favor of the new Dataflow architecture

### Features

* **settings:** add global Ctrl+K/Cmd+K shortcut for search ([612a979](https://github.com/Quorafind/Obsidian-Task-Genius/commit/612a979))
* **views:** add region-based organization with drag-and-drop sorting ([393fb48](https://github.com/Quorafind/Obsidian-Task-Genius/commit/393fb48))
* **projects:** add completed/total task counts to project badges ([1848f3d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1848f3d))
* **projects:** add progress bar to Projects view ([cfdd402](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cfdd402))
* **tasks:** add task deletion with cascade support ([1cec2cc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1cec2cc))
* **quick-capture:** add start and scheduled date fields to electron quick capture ([cbfb2fc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cbfb2fc))
* **quick-capture:** add electron-based quick capture window ([ae80f14](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ae80f14))
* **parser:** add case-insensitive tag prefix matching ([6e20a7a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6e20a7a))
* **habits:** improve habit property handling and add reindex command ([40bb407](https://github.com/Quorafind/Obsidian-Task-Genius/commit/40bb407))
* **settings:** improve heading filter UI and fix matching logic ([1e20055](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1e20055))
* **settings:** improve input fields with native HTML5 types ([e617890](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e617890))
* **tray:** add theme-aware Task Genius icon for system tray ([6faded9](https://github.com/Quorafind/Obsidian-Task-Genius/commit/6faded9))
* **notifications:** add flexible tray modes and improve task filtering ([9d65bd5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9d65bd5))
* **notifications:** add desktop notifications and tray menu integration ([06b162a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/06b162a))
* **settings:** add bases-support URL and improve modal styling ([b10a757](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b10a757))
* **modal:** add external link button to IframeModal header ([5511203](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5511203))
* **filesource:** add status mapping between checkboxes and file metadata ([9f671ab](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9f671ab))
* **time-parsing:** add enhanced time parsing with date inheritance and timeline improvements ([dc364df](https://github.com/Quorafind/Obsidian-Task-Genius/commit/dc364df))
* **time-parsing:** add enhanced time parsing with range and component extraction ([86b64b0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/86b64b0))
* **uri:** add enhanced deep-link support with path-based routing ([a175bf4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a175bf4))
* **core:** integrate FileSource and add URI handler support ([a7e4daf](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a7e4daf))
* **manager:** enhance FileTaskManager with expanded functionality ([8e292cb](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8e292cb))
* **filesource:** enhance FileSource task handling and WriteAPI support ([4c5f560](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4c5f560))
* **filter:** enhance file filter manager and settings UI ([c7db2b5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c7db2b5))
* **file-source:** add path-based task recognition strategy ([5fc1ad0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5fc1ad0))
* **settings:** add automatic settings migration system ([1b2e26d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1b2e26d))
* **filesource:** implement file-based task recognition system ([691952a](https://github.com/Quorafind/Obsidian-Task-Genius/commit/691952a))
* **dataflow:** implement WriteAPI with event-based skip mechanism for views ([1dcedc0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/1dcedc0))
* **dataflow:** add WriteAPI for task write operations ([d989762](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d989762))
* **mcp:** add batch task creation and fix subtask insertion ([559008c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/559008c))

### Bug Fixes

* **settings:** correct event reason from 'view-deleted' to 'view-updated' ([9e595e7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9e595e7))
* **habits:** prevent all habits being checked when selecting one ([28a061e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/28a061e))
* **task-view:** resolve text display sync issues in markdown rendering ([99861bd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/99861bd))
* **filter:** improve filter input performance with increased debounce delays ([8dd02bf](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8dd02bf))
* **quick-capture:** resolve tag duplication in autocomplete suggestions ([05d9022](https://github.com/Quorafind/Obsidian-Task-Genius/commit/05d9022))
* **parser:** respect custom project/context/area prefixes in task parsing ([527cb36](https://github.com/Quorafind/Obsidian-Task-Genius/commit/527cb36))
* **dates:** apply timezone handling to InlineEditor and TaskPropertyTwoColumnView ([77d21e4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/77d21e4))
* **dates:** correct timezone handling for date display in task views ([f1a3c10](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f1a3c10))
* improve task regex to prevent matching nested brackets in status ([26cd602](https://github.com/Quorafind/Obsidian-Task-Genius/commit/26cd602))
* **habits:** improve habit sync and progress visualization ([d18267c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d18267c))
* **tray:** improve icon visibility and window focus behavior ([a5aedad](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a5aedad))
* resolve memory leaks by adding proper cleanup handlers ([2d85f38](https://github.com/Quorafind/Obsidian-Task-Genius/commit/2d85f38))
* **tray:** add cleanup handler for hard reloads and improve electron API access ([29e000c](https://github.com/Quorafind/Obsidian-Task-Genius/commit/29e000c))
* **dataflow:** correct event cleanup in DataflowOrchestrator ([0401a63](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0401a63))
* **renderer:** remove priority emojis from markdown content regardless of position ([ba52d97](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ba52d97))
* **task-view:** resolve task sorting instability and scroll jumping ([ac54fdb](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ac54fdb))
* **date:** date and priority issue when using inline editor update content ([f6a82d3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/f6a82d3))
* **type:** type issue with TFile ([ff488e8](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ff488e8))
* **writeapi:** prevent writing empty tag arrays to frontmatter ([c1ac3e3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/c1ac3e3))
* **writeapi:** correct typo in console log message ([5117c63](https://github.com/Quorafind/Obsidian-Task-Genius/commit/5117c63))
* **settings:** make performSearch method public for external access ([d4d9d02](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d4d9d02))
* **views:** exclude badge tasks from forecast view ([44900dd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/44900dd))
* **ics:** restore workspace event listeners for ICS updates ([316518d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/316518d))
* **dataflow:** resolve initialization race condition causing empty data on first load ([771d9f7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/771d9f7))
* **priority:** resolve priority parsing and caching issues ([b8f4586](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b8f4586))
* **dataflow:** resolve data loss on restart and integrate FileSource ([172e5fc](https://github.com/Quorafind/Obsidian-Task-Genius/commit/172e5fc))
* **calendar:** display ICS badge events in calendar views ([8408636](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8408636))
* **dataflow:** resolve blank TaskView and integrate ICS events ([deef893](https://github.com/Quorafind/Obsidian-Task-Genius/commit/deef893))
* **dataflow:** resolve data persistence and task parsing issues ([3c67a73](https://github.com/Quorafind/Obsidian-Task-Genius/commit/3c67a73))
* **dataflow:** resolve data persistence and task parsing issues ([b84389e](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b84389e))
* **build:** resolve merge conflicts and compilation errors after rebase ([87bee19](https://github.com/Quorafind/Obsidian-Task-Genius/commit/87bee19))
* **mcp:** improve task retrieval after creation and updates ([e273301](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e273301))

### Performance

* optimize view settings updates to avoid full refresh ([e26e6d5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e26e6d5))

### Refactors

* **styles:** extract inline styles to CSS files ([e93c78b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e93c78b))
* **settings:** replace custom list UI with ListConfigModal and use native debounce ([a6d94a5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a6d94a5))
* **build:** migrate to TypeScript path aliases and update esbuild to v0.25.9 ([77dd5f5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/77dd5f5))
* **components:** add missing re-exports for backward compatibility (phase 5) ([a720293](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a720293))
* **components:** add barrel exports for ui modules (phase 4) ([a009352](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a009352))
* **settings:** standardize settings under features/settings with tabs/components/core structure (phase 3) ([28efa41](https://github.com/Quorafind/Obsidian-Task-Genius/commit/28efa41))
* **components:** consolidate feature modules under src/components/features/* with transitional re-exports (phase 2) ([b9ace94](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b9ace94))
* **components:** extract shared UI into src/components/ui/* with transitional re-exports (phase 1) ([88bcca4](https://github.com/Quorafind/Obsidian-Task-Genius/commit/88bcca4))
* **settings:** restructure beta features into dedicated tabs ([b0431ce](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b0431ce))
* **quadrant:** replace custom feedback elements with Obsidian Notice API ([b2b4ce9](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b2b4ce9))
* **settings:** consolidate dataflowEnabled into enableIndexer ([e599302](https://github.com/Quorafind/Obsidian-Task-Genius/commit/e599302))
* **bases:** enhance Bases API compatibility and content handling ([cfaa2dd](https://github.com/Quorafind/Obsidian-Task-Genius/commit/cfaa2dd))
* **canvas:** consolidate Canvas parsing into core CanvasParser ([52573bf](https://github.com/Quorafind/Obsidian-Task-Genius/commit/52573bf))
* **worker:** remove unused imports from WorkerOrchestrator fallback ([ec032f0](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ec032f0))
* **dataflow:** consolidate time parsing types and remove debug files ([13bd8f3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/13bd8f3))
* **orchestrator:** clean up FileSource initialization ([8388455](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8388455))
* **settings:** update settings UI for FileSource configuration ([d58f487](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d58f487))
* **settings:** convert File Task configuration to dynamic add/remove components ([96162af](https://github.com/Quorafind/Obsidian-Task-Genius/commit/96162af))
* **dataflow:** complete TaskManager to Dataflow migration with enhanced APIs ([a5884b3](https://github.com/Quorafind/Obsidian-Task-Genius/commit/a5884b3))
* **dataflow:** major architecture improvements and bug fixes ([55fbc63](https://github.com/Quorafind/Obsidian-Task-Genius/commit/55fbc63))
* **components:** improve view management and ICS integration ([d3a850b](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d3a850b))
* **dataflow:** optimize single task updates and cache invalidation ([0c6db25](https://github.com/Quorafind/Obsidian-Task-Genius/commit/0c6db25))
* **settings:** consolidate project configuration into unified tab ([b600490](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b600490))
* **dataflow:** optimize worker parallelization and fix tgProject handling ([4e78382](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4e78382))
* **editor-extensions:** restructure editor-ext and standardize kebab-case naming ([effbf91](https://github.com/Quorafind/Obsidian-Task-Genius/commit/effbf91))
* **dataflow:** reorganize workers and fix import paths ([8c256a9](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8c256a9))
* **dataflow:** fix import paths and add dataflow event support ([8e68e01](https://github.com/Quorafind/Obsidian-Task-Genius/commit/8e68e01))
* **architecture:** complete dataflow migration and file reorganization ([ac682e5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/ac682e5))
* **dataflow:** implement new task data architecture foundation ([062379f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/062379f))

### Documentation

* add bug review and fix documentation ([88f0d16](https://github.com/Quorafind/Obsidian-Task-Genius/commit/88f0d16))
* update architecture documentation and file specifications ([449348d](https://github.com/Quorafind/Obsidian-Task-Genius/commit/449348d))
* **filesource:** add comprehensive specification and implementation docs ([738d7aa](https://github.com/Quorafind/Obsidian-Task-Genius/commit/738d7aa))
* add editor-extensions refactoring plan documentation ([9831541](https://github.com/Quorafind/Obsidian-Task-Genius/commit/9831541))

### Tests

* **priority:** add user scenario test for priority parsing ([b323886](https://github.com/Quorafind/Obsidian-Task-Genius/commit/b323886))
* **filesource:** add comprehensive test suite for FileSource feature ([4c82ab5](https://github.com/Quorafind/Obsidian-Task-Genius/commit/4c82ab5))

### Styles

* apply prettier formatting to task view components ([27f4457](https://github.com/Quorafind/Obsidian-Task-Genius/commit/27f4457))
* fix indentation and improve configuration passing ([fbb9417](https://github.com/Quorafind/Obsidian-Task-Genius/commit/fbb9417))
* apply code formatting and linting updates ([d43186f](https://github.com/Quorafind/Obsidian-Task-Genius/commit/d43186f))
* **task-list:** improve multi-line content layout flexibility ([bd56cd6](https://github.com/Quorafind/Obsidian-Task-Genius/commit/bd56cd6))
* **settings:** add tg- prefix to CSS classes to avoid conflicts ([449a1b7](https://github.com/Quorafind/Obsidian-Task-Genius/commit/449a1b7))

## [9.7.6](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.5...9.7.6) (2025-08-18)

### Bug Fixes

* **mcp:** correct Accept header validation for POST requests ([641b8c0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/641b8c0314bb29367985ef4020dff8e60be7437a))
* **mcp:** improve protocol compliance and error handling ([329e1f9](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/329e1f913e00ca9ff8410193172ff74a90eba506))
* **mcp:** restrict POST endpoint to /mcp path only ([f9b37e7](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f9b37e7a4c6f67ed259d92a1b6422b01c2a8a43b))

## [9.7.5](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.4...9.7.5) (2025-08-18)

### Bug Fixes

* **mcp:** correct Accept header validation logic ([81e7b68](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/81e7b68ea46d306b429ef8c11165bfa0ff565dad))

### Chores

* remove dist folder in repo ([b4bdc85](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b4bdc858d2caba4b77649037fc288d8a21a4d1a0))
* remove dist folder in repo ([b92371c](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b92371c0880311bcda4e1ee64c7e5787006c6605))
* update version in repos ([023674a](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/023674af9c4dd063a1798ffd806c0867a94b3bb5))

## [9.7.5](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.4...9.7.5) (2025-08-18)

### Chores

* remove dist folder in repo ([b92371c](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b92371c0880311bcda4e1ee64c7e5787006c6605))

## [9.7.4](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.3...9.7.4) (2025-08-18)

### Bug Fixes

* **mcp:** ensure protocol compliance and consistent tag formatting ([cdeb1fc](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/cdeb1fcea400e76ba7b2b07aa91fb644506e5f7e))

### Refactors

* reorganize architecture and add dataflow foundation ([7afc7a2](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/7afc7a2e7b0f30ee0e5e916255cf5f6ba33760b1))

## [9.7.3](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.2...9.7.3) (2025-08-17)

## [9.7.2](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.1...9.7.2) (2025-08-16)

### Bug Fixes

* filter out abandoned/cancelled tasks in timeline sidebar ([01f6ce6](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/01f6ce600d9339beffa5c2f43cabae66ddfca883)), closes [#374](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/issues/374)

## [9.7.1](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.7.0...9.7.1) (2025-08-16)

### Refactors

* **date-parsing:** migrate to date-fns and add custom date format support ([8dff8d1](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/8dff8d1b861761ad1e82d49c54218fcebf51f054))

### Chores

* **i18n:** add onboarding and setup wizard translations ([dc98350](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/dc98350f30cd5c19ba5f92c039b4660d3887c44e))

## [9.7.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.3...9.6.4) (2025-08-15)

### Features

* **mcp:** add MCP server integration for external tool connections ([2b685db](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/2b685db09798e123963351014cbb49a33bfdaf9a))
* **security:** add confirmation dialogs for MCP server security settings ([b2efd27](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b2efd277b2adb1154249ce7f86d3d6c969e20a52))

### Bug Fixes

* **mcp:** only initialize MCP server when explicitly enabled ([4dcfaa9](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/4dcfaa93f3465f80134375408d7bdd8abc07fd2a))
* **mcp:** resolve CORS and requestUrl compatibility issues ([6ef0b6b](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/6ef0b6b38560c9c2b8ed5f0bdef5dd01b7f972c2))
* **mcp:** update MCP integration settings and server implementation ([cc26dba](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/cc26dba12dd6f0299e8a813dbd607237e20bfc3f))

### Chores

* **dependency:** remove unused files in package.json ([f472229](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f472229354e8a8a8c53730f06977076d2462c131))
* **release:** bump version to 9.7.0 ([5e3b8b6](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/5e3b8b6aa510e0e5e61c795544d42fce1bd75be1))
* **release:** bump version to 9.7.0 ([b081262](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b081262e9c6887da68095d87ab37559a532e3dbf))
* remove conflict from styles.css ([220a761](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/220a7612a30e93869d37e7176eaf930e28dfb34d))
## [9.6.4](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.3...9.6.4) (2025-08-14)

### Refactors

* **editor:** extend suggest system to quick capture panel ([45c62a3](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/45c62a3430ec0a2df4388bef16e2b8ae52c2ccce))

### Chores

* **release:** bump version to 9.6.4 ([68123c1](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/68123c196b084ea6fce6c5394d912b7b02d59856))

## [9.7.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.4...9.7.0) (2025-08-15)

### Features

* **mcp:** add MCP server integration for external tool connections ([2b685db](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/2b685db09798e123963351014cbb49a33bfdaf9a))
* **security:** add confirmation dialogs for MCP server security settings ([b2efd27](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b2efd277b2adb1154249ce7f86d3d6c969e20a52))

### Bug Fixes

* **mcp:** only initialize MCP server when explicitly enabled ([4dcfaa9](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/4dcfaa93f3465f80134375408d7bdd8abc07fd2a))

### Chores

* **dependency:** remove unused files in package.json ([f472229](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f472229354e8a8a8c53730f06977076d2462c131))
* **release:** bump version to 9.7.0 ([b081262](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b081262e9c6887da68095d87ab37559a532e3dbf))
* remove conflict from styles.css ([220a761](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/220a7612a30e93869d37e7176eaf930e28dfb34d))

## [9.7.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.4...9.7.0) (2025-08-15)

### Features

* **mcp:** add MCP server integration for external tool connections ([2b685db](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/2b685db09798e123963351014cbb49a33bfdaf9a))
* **security:** add confirmation dialogs for MCP server security settings ([b2efd27](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b2efd277b2adb1154249ce7f86d3d6c969e20a52))

### Bug Fixes

* **mcp:** only initialize MCP server when explicitly enabled ([4dcfaa9](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/4dcfaa93f3465f80134375408d7bdd8abc07fd2a))

### Chores

* **dependency:** remove unused files in package.json ([f472229](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f472229354e8a8a8c53730f06977076d2462c131))
* **release:** bump version to 9.7.0 ([b081262](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b081262e9c6887da68095d87ab37559a532e3dbf))
* remove conflict from styles.css ([220a761](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/220a7612a30e93869d37e7176eaf930e28dfb34d))

## [9.7.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.4...9.7.0) (2025-08-15)

### Features

* **mcp:** add MCP server integration for external tool connections ([2b685db](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/2b685db09798e123963351014cbb49a33bfdaf9a))
* **security:** add confirmation dialogs for MCP server security settings ([b2efd27](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b2efd277b2adb1154249ce7f86d3d6c969e20a52))

### Bug Fixes

* **mcp:** only initialize MCP server when explicitly enabled ([4dcfaa9](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/4dcfaa93f3465f80134375408d7bdd8abc07fd2a))

### Chores

* **dependency:** remove unused files in package.json ([f472229](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f472229354e8a8a8c53730f06977076d2462c131))
* remove conflict from styles.css ([220a761](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/220a7612a30e93869d37e7176eaf930e28dfb34d))

## [9.6.4](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.3...9.6.4) (2025-08-14)

### Refactors

* **editor:** extend suggest system to quick capture panel ([45c62a3](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/45c62a3430ec0a2df4388bef16e2b8ae52c2ccce))

## [9.6.3](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.2...9.6.3) (2025-08-13)

### Bug Fixes

* **table:** resolve sorting issues for metadata-based task properties ([eab936e](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/eab936ed575115e6522091ec1de164ec0119fe8e))

## [9.6.2](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.1...9.6.2) (2025-08-12)

### Features

* **settings:** enhance settings search with DOM-based indexing ([38859db](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/38859db6570a59bf3038823cde53008fda111316))

### Refactors

* **quadrant:** migrate event listeners to registerDomEvent ([3a0d380](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/3a0d38084c2b707543dc68755cc056f2c5203e45))

## [9.6.1](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.6.0...9.6.1) (2025-08-12)

### Bug Fixes

* **kanban:** only show header checkbox as checked for completed column ([f331344](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f331344efdecab7540ed9b08c33da023a5157098))
* **ui:** resolve icon display issues for non-completed task states ([51ca203](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/51ca2033814e815bf9e306a51784751b67800de4))

### Chores

* **file:** remove unused file generated by claude ([a81c905](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/a81c90517d283cf6261d13bbb9d7ff7a1c8d68dc))

## [9.6.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.5.0...9.6.0) (2025-08-12)

### Features

* **projects:** add hierarchical tree view for nested projects ([c2cb144](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/c2cb144e6bd878e5b612a4514a220fb49d92e347))

### Refactors

* **ui:** improve projects sidebar header button layout ([0de2fff](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/0de2fff32ad8626834ebc8d8efd3f39da2831f0d))

## [9.5.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.4.0...9.5.0) (2025-08-11)

### Features

* **settings:** add search functionality with fuzzy matching ([8a8dec0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/8a8dec0f1bfc96823d6c7cfca67a246f6e535648))

### Bug Fixes

* **settings:** improve search functionality and UI integration ([8feecd0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/8feecd0cafedeb736621d34b46aa7f8dddf2b259))

### Refactors

* **settings:** migrate SettingsSearchComponent to inherit Component class ([b9bc9ce](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b9bc9ce997570952c2867b1b262c56662824f2bd))

### Chores

* **conflict:** fix conflict between styles.css ([837c647](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/837c647c0de63b82674e40785e87d730748ae506))
* resolve merge conflicts ([a57d5ba](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/a57d5bac2a51fcfc50da944f9688593c8af2e94e))
* **style:** update input style in settings search container ([f7ec982](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/f7ec9827cd7642e34b15f7b3b0e860d15460f8b9))

## [9.4.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.3.0...9.4.0) (2025-08-09)

### Features

* **settings:** add configurable dynamic metadata positioning ([c034862](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/c034862d576490acae3e2d65e5a3908136ce164a))

### Chores

* **ci:** remove GitHub Actions release workflows ([9ea08c2](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/9ea08c2509547b2060e2511ce786abaf2001bde7))
* resolve conflict of styles. css ([6a25d44](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/6a25d4475effd544e29fe4f8590863b4b04994fd))
* resolve conflict of styles. css ([14d2844](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/14d2844cbb873c61cd5accc38361cf21bcaa82e7))

## [9.3.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.2.2...9.3.0) (2025-08-09)

### Features

* **task-view:** implement dynamic metadata positioning ([662f5a6](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/662f5a69de599dd6ba087b20329c34d6f6d31628))

### Bug Fixes

* task gutter select date ([9e9af7f](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/9e9af7f4840eea2929198933395e36de347dfeb7))

### Chores

* bump release ([b9ba970](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b9ba970d20a7cf6993849647bf29ab01f56b53f0))
* bump release ([1590071](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/1590071b43abd3e44cdea2fa16b7ad1ebb5d99a8))
* bump version ([b7f06dd](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b7f06ddc679e59b718880eccfbb39214c5f44b59))
* bump version ([34a25cf](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/34a25cf1c635507bd18d8bc5e0171916ef7084a7))
* **release:** bump version to 9.3.0 ([82c1bed](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/82c1bed09d5a2aca9cef919535057771af24a2f4))
* **release:** bump version to 9.3.0 ([8269846](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/82698464f760cea439442b964d239a639ea637b8))
* styles conflict ([750c74e](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/750c74e16ecff0cbd8e250e5f0101159e245d3c3))

### Tests

* improve test reliability and fix flaky date tests ([d66a13a](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/d66a13a5f41a5ea74d22c7b9215087aef80b5b07))

## [9.3.1](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.3.0...9.3.1) (2025-08-09)

## [9.3.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.2.2...9.3.0) (2025-08-09)

### Features

* **task-view:** implement dynamic metadata positioning ([662f5a6](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/662f5a69de599dd6ba087b20329c34d6f6d31628))

### Bug Fixes

* task gutter select date ([9e9af7f](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/9e9af7f4840eea2929198933395e36de347dfeb7))

### Chores

* bump release ([b9ba970](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/b9ba970d20a7cf6993849647bf29ab01f56b53f0))
* bump release ([1590071](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/1590071b43abd3e44cdea2fa16b7ad1ebb5d99a8))
* **release:** bump version to 9.3.0 ([8269846](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/82698464f760cea439442b964d239a639ea637b8))
* styles conflict ([750c74e](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/750c74e16ecff0cbd8e250e5f0101159e245d3c3))

### Tests

* improve test reliability and fix flaky date tests ([d66a13a](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/d66a13a5f41a5ea74d22c7b9215087aef80b5b07))

## [9.3.0](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/compare/9.2.2...9.3.0) (2025-08-09)

### Features

* **task-view:** implement dynamic metadata positioning ([662f5a6](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/662f5a69de599dd6ba087b20329c34d6f6d31628))

### Bug Fixes

* task gutter select date ([9e9af7f](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/9e9af7f4840eea2929198933395e36de347dfeb7))

### Chores

* bump release ([1590071](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/1590071b43abd3e44cdea2fa16b7ad1ebb5d99a8))
* styles conflict ([750c74e](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/750c74e16ecff0cbd8e250e5f0101159e245d3c3))

### Tests

* improve test reliability and fix flaky date tests ([d66a13a](https://github.com/Quorafind/Obsidian-Task-Progress-Bar/commit/d66a13a5f41a5ea74d22c7b9215087aef80b5b07))