# SUPER PRODUCTIVITY GOALS

Hãy xây dựng một plugin production-ready hoàn chỉnh cho **Super Productivity** có tên:

# Super Productivity Goals

Plugin này sẽ bổ sung một hệ thống quản lý Goals hoàn chỉnh vào Super Productivity.

Đây không phải một danh sách mục tiêu đơn giản.

Tôi muốn nó trở thành một **Goal / OKR / Milestone / Progress Management System** gắn trực tiếp với:

- Tasks thật của Super Productivity
- Projects
- Tags
- Time tracking
- Subtasks
- Deadlines
- Recurring work nếu API cho phép
- Statistics/Analytics trong tương lai

Plugin phải phù hợp cho **personal life management**, không chỉ corporate OKRs.

---

# 0. BỐI CẢNH

Tôi đã có một plugin Statistics/Analytics cho Super Productivity.

Plugin Goals này là plugin tiếp theo trong hệ thống.

Mục tiêu dài hạn:

```text
Super Productivity
│
├── 🎯 Goals
│     ├── Areas
│     ├── Goals
│     ├── Key Results
│     ├── Milestones
│     └── Check-ins
│
├── ✅ Tasks
├── 📁 Projects
├── 🏷 Tags
├── ⏱ Time Tracking
│
└── 📊 Analytics
```

Không sửa core Super Productivity.

Không fork app chỉ để thêm Goals.

Goals phải là standalone plugin cài bằng ZIP.

---

# 1. NGUYÊN TẮC LÀM VIỆC

Hãy triển khai project thực tế.

Không chỉ viết plan.

Không dừng sau scaffold.

Không hỏi tôi từng quyết định nhỏ nếu có thể tự chọn giải pháp hợp lý.

Trước khi code:

1. clone/read repository chính thức:
   `super-productivity/super-productivity`;

2. kiểm tra plugin documentation hiện tại;

3. kiểm tra:
   - `packages/plugin-api`
   - plugin TypeScript types
   - plugin bridge
   - plugin-dev examples
   - manifest schema
   - permissions
   - synced plugin persistence
   - iframe plugin UI
   - task/project/tag APIs;

4. TypeScript interfaces hiện tại là source of truth;

5. không sử dụng API chỉ vì documentation cũ nói nó tồn tại;

6. nếu API không hỗ trợ feature nào đó, disable feature hoặc degrade gracefully.

---

# 2. MỤC TIÊU CUỐI CÙNG

Sau khi build:

```text
dist/super-productivity-goals.zip
```

Tôi phải có thể cài ZIP vào Super Productivity.

Sau khi cài:

```text
Super Productivity
→ Goals
```

xuất hiện như một plugin entry.

Bấm Goals sẽ mở Goal Dashboard ngay trong app.

Không mở browser ngoài.

Không cần server.

Không cần tài khoản khác.

Không cần database cloud khác.

---

# 3. TRIẾT LÝ SẢN PHẨM

Super Productivity quản lý:

```text
What am I doing?
```

Goals plugin quản lý:

```text
Why am I doing it?
```

Relationship:

```text
WHY
Goal
 ↓
Key Result
 ↓
Milestone
 ↓
WHAT
Task / Project / Habit-like work
 ↓
EXECUTION
Time Tracking
 ↓
FEEDBACK
Progress / Check-in / Analytics
```

Goals không được trở thành một task manager thứ hai.

Task vẫn phải là native Super Productivity task.

---

# 4. MAIN ENTITIES

Thiết kế ít nhất:

```text
Area
Goal
Key Result
Milestone
Check-in
Goal Link
Goal Snapshot
```

Không nhồi tất cả vào một object khổng lồ.

---

# 5. AREA

Area đại diện cho một lĩnh vực cuộc sống.

Ví dụ:

```text
Study
Career
Health
Fitness
Finance
Personal
Relationships
Projects
Chinese
Programming
```

Fields:

```ts
interface GoalArea {
  id: string
  name: string
  description?: string
  icon?: string
  color?: string

  order: number

  createdAt: number
  updatedAt: number

  archivedAt?: number
}
```

Area optional.

Goal có thể không thuộc Area.

---

# 6. GOAL MODEL

Thiết kế model tương đương:

```ts
interface Goal {
  id: string

  title: string
  description?: string

  areaId?: string | null

  parentGoalId?: string | null

  status:
    | 'not_started'
    | 'on_track'
    | 'at_risk'
    | 'off_track'
    | 'paused'
    | 'completed'
    | 'abandoned'
    | 'archived'

  priority:
    | 'low'
    | 'medium'
    | 'high'
    | 'critical'

  progressMode:
    | 'key_results'
    | 'milestones'
    | 'linked_tasks'
    | 'tracked_time'
    | 'manual'
    | 'hybrid'

  manualProgress?: number

  startDate?: string | null
  targetDate?: string | null

  createdAt: number
  updatedAt: number

  completedAt?: number | null
  archivedAt?: number | null

  keyResultIds: string[]
  milestoneIds: string[]

  linkedTaskIds: string[]
  linkedProjectIds: string[]
  linkedTagIds: string[]

  weight?: number

  notes?: string

  metadata?: Record<string, unknown>
}
```

Adapt fields nếu cần.

---

# 7. GOAL HIERARCHY

Hỗ trợ:

```text
Goal
└── Sub-goal
    └── Sub-goal
```

Ví dụ:

```text
Become proficient in Chinese
│
├── Pass HSK4
│
└── Hold a 15-minute conversation
```

Không giới hạn chỉ 1 level nếu architecture không cần.

Nhưng UI mặc định chỉ nên indent tối đa hợp lý để tránh rối.

---

# 8. PREVENT HIERARCHY CYCLES

Không cho:

```text
Goal A
→ child Goal B
→ child Goal C
→ parent Goal A
```

Validate cycles khi đổi parent.

Viết unit test cho case này.

---

# 9. GOAL STATUS

Có hai khái niệm riêng:

### Lifecycle status

```text
Not Started
Active
Paused
Completed
Abandoned
Archived
```

### Health

```text
On Track
At Risk
Off Track
No Data
```

Không trộn lifecycle với health trong internal model nếu có thể.

Recommended:

```ts
lifecycleStatus:
  'not_started'
  | 'active'
  | 'paused'
  | 'completed'
  | 'abandoned'
  | 'archived'

health:
  'on_track'
  | 'at_risk'
  | 'off_track'
  | 'no_data'
```

---

# 10. GOAL CREATE FLOW

Create Goal modal:

```text
Title *
Area
Description
Priority

Start date
Target date

Progress method

Parent goal
```

Advanced:

```text
Linked Projects
Linked Tags
```

Sau khi tạo:

mở Goal Detail.

---

# 11. GOAL TEMPLATES

Có templates local.

Ít nhất:

```text
Simple Goal
OKR Goal
Learning Goal
Fitness Goal
Project Goal
Time Goal
Habit Goal
Financial Goal
```

Ví dụ:

### Learning Goal

```text
Goal:
Reach HSK 4

KR:
Vocabulary learned
0 / 1200

KR:
Mock exams completed
0 / 20

KR:
Listening score
0 / 100
```

Không hard-code content theo user.

Templates editable architecture.

---

# 12. KEY RESULT ENGINE

Key Result là phần quan trọng nhất.

Hỗ trợ nhiều loại KR.

```ts
type KeyResultType =
  | 'number_increase'
  | 'number_decrease'
  | 'percentage'
  | 'binary'
  | 'task_completion'
  | 'tracked_time'
  | 'milestone_completion'
  | 'manual'
```

Có thể thêm type nếu dữ liệu Super Productivity cho phép.

---

# 13. NUMERIC INCREASE KR

Ví dụ:

```text
Learn 1200 words

Start: 200
Current: 530
Target: 1200
```

Progress:

```text
(current - start)
/
(target - start)
```

Clamp:

```text
0–100%
```

Có option:

`Allow >100%`

để hiển thị achievement vượt target.

---

# 14. NUMERIC DECREASE KR

Ví dụ:

```text
Reduce average overdue tasks

Start: 20
Target: 5
Current: 12
```

Progress calculation phải đúng hướng ngược.

Không dùng cùng formula increase.

---

# 15. PERCENTAGE KR

```text
Target: 90%
Current: 72%
```

Có:

- target
- current
- unit
- precision

---

# 16. BINARY KR

```text
Pass HSK exam

○ Not achieved
● Achieved
```

Progress:

```text
0%
100%
```

---

# 17. MANUAL KR

User tự nhập progress.

```text
Research project

Progress:
65%
```

Dùng khi không có source tự động.

---

# 18. TASK COMPLETION KR

Cho phép KR tự động dựa trên tasks.

Ví dụ:

```text
Complete 50 Python exercises

Linked tasks: 32 / 50 complete
Progress: 64%
```

Task selector phải đọc native Super Productivity tasks.

Không copy task vào plugin.

Chỉ lưu task IDs.

---

# 19. TRACKED TIME KR

Ví dụ:

```text
Study Chinese for 100 hours
```

Linked source có thể là:

```text
specific tasks
project
tag
combination
```

Progress:

```text
tracked time / target duration
```

Ví dụ:

```text
42h 18m / 100h
42.3%
```

---

# 20. TIME SOURCE RULE

Phải tránh double-count.

Ví dụ Goal link:

```text
Project Study
Tag Chinese
Task ABC
```

Task ABC vừa nằm trong Project Study vừa có tag Chinese.

Không được tính thời gian 3 lần.

Deduplicate bằng native task ID trước khi aggregate.

---

# 21. MILESTONE MODEL

Milestone:

```ts
interface GoalMilestone {
  id: string
  goalId: string

  title: string
  description?: string

  dueDate?: string | null

  status:
    | 'not_started'
    | 'in_progress'
    | 'completed'
    | 'skipped'

  completedAt?: number

  order: number

  weight?: number

  linkedTaskIds?: string[]

  createdAt: number
  updatedAt: number
}
```

---

# 22. MILESTONE TIMELINE

Goal Detail phải có timeline:

```text
Aug
● Start

Sep
○ Finish fundamentals

Oct
○ Build first project

Nov
○ Build 3 projects

Dec
○ Goal deadline
```

Responsive trên mobile.

---

# 23. LINK NATIVE TASKS

Goal có:

```text
Linked Tasks
```

Task picker:

- search
- project filter
- tag filter
- active/completed
- multi-select

Display:

```text
☑ Learn functions
☑ Learn dictionaries
☐ Learn classes
☐ Build project
```

Task status phải lấy từ Super Productivity live.

---

# 24. DO NOT DUPLICATE TASK DATA

Goal plugin lưu:

```text
taskId
```

Không lưu:

```text
full task title
status
timeSpent
doneOn
```

làm source of truth.

Có thể cache để display performance nhưng native task luôn là canonical source.

---

# 25. ARCHIVED TASKS

Khi calculate historical progress:

đọc cả active và archived tasks nếu Plugin API cho phép.

Merge + dedupe theo ID.

Không để task vừa archived là Goal progress tụt về 0.

---

# 26. DELETED TASK HANDLING

Nếu linked task không còn tồn tại:

show:

```text
⚠ Missing task
```

Không crash.

Không silently remove relationship.

Cho user:

```text
Remove link
```

Nếu có đủ metadata an toàn, có thể hiển thị last-known title từ cache.

Nhưng mark rõ:

`Task no longer exists`.

---

# 27. LINK PROJECTS

Goal có thể link native project.

Ví dụ:

```text
Goal:
Learn Python

Linked Project:
Python Study
```

Derived metrics:

```text
Tasks completed
Tasks remaining
Tracked time
Estimated work
```

---

# 28. LINK TAGS

Goal link tag:

```text
#Chinese
```

Mọi task matching tag có thể contribute tùy configuration.

Options:

```text
Include current tasks only
Include historical tasks
```

Default historical where possible.

---

# 29. LINK MODES

Mỗi linked source phải có contribution settings.

Example:

```text
Linked Project: Python

[x] Count task completion
[x] Count tracked time
[ ] Use for progress
```

Không phải mọi linked source đều tự động ảnh hưởng progress.

---

# 30. PROGRESS ENGINE

Goal progress phải được tính qua engine riêng.

Không calculate trực tiếp trong component.

Example:

```ts
calculateGoalProgress(
  goal,
  keyResults,
  milestones,
  taskIndex,
  projectIndex,
  options
)
```

Return:

```ts
{
  progress: 68.4,
  source: 'key_results',
  breakdown: [...],
  confidence: ...
}
```

---

# 31. PROGRESS MODES

## KEY RESULTS

Weighted average của Key Results.

## MILESTONES

Weighted completed milestones.

## LINKED TASKS

Completed / eligible linked tasks.

## TRACKED TIME

Actual tracked / target.

## MANUAL

Manual percentage.

## HYBRID

Weighted combination.

---

# 32. WEIGHTS

Key Results có weights.

Example:

```text
Vocabulary        40%
Mock tests        30%
Listening score   30%
```

UI:

```text
Total weights: 100%
```

Nếu ≠100:

cho normalize automatically hoặc warn.

Default:

equal weights.

---

# 33. HYBRID PROGRESS

Ví dụ:

```text
Key Results      60%
Milestones       20%
Linked Tasks     20%
```

Total 100%.

Không hard-code.

---

# 34. PROGRESS >100%

Internally có thể giữ:

```text
achievement = 127%
```

UI main progress bar default clamp 100.

Nhưng show:

```text
127% of target
```

nếu user bật overachievement.

---

# 35. EXPECTED PROGRESS

Nếu Goal có:

```text
startDate
targetDate
```

calculate:

```text
elapsed time %
```

Ví dụ:

```text
Time elapsed: 60%
Goal progress: 48%
```

Dùng cho health.

---

# 36. GOAL HEALTH ENGINE

Default thresholds configurable.

Example:

```text
Ahead:
progress >= expected + 10pp

On Track:
progress >= expected - 5pp

At Risk:
progress >= expected - 20pp

Off Track:
progress < expected - 20pp
```

Không áp health nếu:

- no target date
- paused
- completed
- insufficient progress source

Then:

```text
No Data
```

---

# 37. HEALTH MUST BE TRANSPARENT

Tooltip:

```text
Why is this goal At Risk?

Expected progress: 64%
Actual progress:   48%
Difference:       -16pp
```

Không opaque AI judgement.

---

# 38. TARGET DATE

Goal date UI:

```text
Starts: Aug 15
Due: Dec 31

138 days remaining
```

Also:

```text
48% progress
38% time elapsed
+10pp ahead
```

---

# 39. CHECK-INS

Goal supports check-ins.

Check-in:

```ts
interface GoalCheckIn {
  id: string
  goalId: string

  createdAt: number

  progressAtCheckIn: number

  confidence?:
    | 'low'
    | 'medium'
    | 'high'

  healthAtCheckIn?: string

  note?: string

  blockers?: string
  nextActions?: string

  keyResultSnapshot?: ...
}
```

---

# 40. CHECK-IN UX

Example:

```text
Weekly Check-in

Progress
64% → 71%

How confident are you?
○ Low
● Medium
○ High

What changed?
...

Blockers
...

Next actions
...
```

---

# 41. CHECK-IN HISTORY

Timeline:

```text
Aug 02    31%
Aug 09    38%
Aug 16    46%
Aug 23    55%
```

Chart:

`Goal Progress Over Time`

---

# 42. AUTO SNAPSHOTS

Do not create massive synced data.

Snapshots should be efficient.

Possible rules:

- on manual check-in;
- on significant goal edit;
- optional weekly automatic snapshot when plugin is opened.

Do not poll/background spam.

---

# 43. GOAL PROGRESS HISTORY

Store enough history to plot actual historical progress.

Do NOT fake historical progress from current task state.

If historical snapshot doesn't exist:

show:

```text
Historical goal progress unavailable before first snapshot.
```

---

# 44. GOAL OVERVIEW DASHBOARD

Top:

```text
GOALS

Active       8
On Track     5
At Risk      2
Off Track    1
Completed   14
```

Then:

```text
Overall Progress
Goals Due Soon
Recently Updated
Needs Check-in
```

---

# 45. GOAL CARDS

Card:

```text
🎯 Reach HSK 4

Study

██████████████░░░░░ 72%

On Track

3 / 4 Key Results
12 / 18 Tasks

42h 18m invested

Due Dec 31
138 days left
```

Keep compact.

---

# 46. GOAL LIST VIEW

Columns:

```text
Goal
Area
Progress
Health
Priority
Key Results
Tasks
Time
Due
Last Check-in
```

Sortable.

---

# 47. BOARD VIEW

Kanban:

```text
NOT STARTED

ACTIVE

PAUSED

COMPLETED
```

Option health board:

```text
ON TRACK

AT RISK

OFF TRACK
```

Drag status only if persistence handling safe.

---

# 48. TREE VIEW

Goal hierarchy:

```text
▾ Chinese
  ├─ HSK 4          72%
  ├─ Conversation   45%
  └─ Reading        31%

▾ Programming
  └─ Learn Python   68%
```

Expand/collapse.

---

# 49. ROADMAP VIEW

Timeline by target date.

```text
Aug     Sep     Oct     Nov     Dec

HSK4    █████████████████████────>

Python       ███████████████>

Fitness █████████████████████████>
```

Simple Gantt-style visualization.

No dependency engine required initially.

---

# 50. FOCUS VIEW

Page:

```text
Focus
```

show only:

- critical goals
- goals due soon
- at risk/off track
- next milestones
- relevant tasks

Purpose:

reduce dashboard overload.

---

# 51. GOAL DETAIL PAGE

Sections:

```text
Header
Progress
Health
Dates

Key Results
Milestones

Linked Tasks
Linked Projects
Linked Tags

Time Invested

Progress History
Check-ins

Goal Notes
```

---

# 52. GOAL HEADER

Example:

```text
Reach HSK 4

STUDY · HIGH PRIORITY

72%
████████████████░░░░

ON TRACK
Due Dec 31
138 days remaining
```

Actions:

```text
Check in
Edit
Pause
Complete
Archive
...
```

---

# 53. TIME INVESTED

Calculate time from linked native task IDs.

Goal detail:

```text
TIME INVESTED

Total        42h 18m
This week     6h 12m
Last week     4h 41m

Avg/week      5h 03m
```

Only show metrics supported by actual time data.

---

# 54. GOAL TASK CONTRIBUTION

Show:

```text
TASKS

Completed      34
Remaining      16

Completion     68%
```

If subtasks included, define counting mode.

Settings:

```text
All tasks
Parent tasks only
```

---

# 55. GOAL ANALYTICS

Goals plugin should include its own goal-specific analytics.

Do NOT rebuild the entire Statistics plugin.

Goal analytics should focus on Goals:

- Active goals
- Completed goals
- Completion rate
- Goal success rate
- Goal abandonment rate
- Average progress
- Median progress
- On Track %
- At Risk %
- Off Track %
- Goals overdue
- Goals due soon
- Average goal duration
- Median goal duration
- Time invested per goal
- Tasks completed per goal
- Key Results achieved
- Milestones achieved
- Goal progress velocity
- Check-in consistency

---

# 56. AREA ANALYTICS

Example:

```text
Study
4 active goals
67% avg progress
52h invested

Fitness
2 active goals
81% avg progress
18h invested
```

Charts:

- goals by area
- time by area
- completed goals by area
- goal health by area

---

# 57. GOAL COMPLETION HISTORY

Charts:

```text
Goals completed by month
Goals created by month
```

Don't call `created / completed` a success rate unless cohort definition supports it.

---

# 58. GOAL CYCLE TIME

For completed Goals:

```text
completedAt - startDate
```

or:

```text
completedAt - createdAt
```

if no start date.

Clearly define methodology.

Metrics:

- mean
- median
- shortest
- longest

---

# 59. KEY RESULT ANALYTICS

Metrics:

- total KRs
- achieved KRs
- active KRs
- achievement %
- numeric vs automated
- average KR progress
- KRs overdue
- KRs at risk

---

# 60. MILESTONE ANALYTICS

Metrics:

- completed milestones
- remaining milestones
- overdue milestones
- on-time milestones
- average milestone completion delay

Only calculate if dates exist.

---

# 61. GOAL VELOCITY

Use snapshots/check-ins.

For example:

```text
Progress gained / week
```

Do not calculate historical velocity using current state.

Example:

```text
+6.3 percentage points/week
```

Use `pp/week`.

---

# 62. PROJECTED COMPLETION

Experimental.

Based on progress snapshots.

If sufficient data:

simple linear projection.

Show:

```text
Projected completion:
Nov 24

Target:
Dec 31

Likely ahead by ~37 days
```

Label:

`Experimental projection`

Do not imply certainty.

Minimum snapshot count.

---

# 63. NEEDS ATTENTION

Dashboard section:

```text
Needs Attention
```

Criteria:

- off track
- at risk
- overdue
- no progress recently
- no check-in
- due soon with low progress
- blocked milestone

Transparent reason.

---

# 64. STALE GOALS

Configurable:

```text
No update for:
7
14
30
60 days
```

Show:

```text
No activity for 23 days
```

Activity can include:

- check-in
- goal edit
- linked task completion
- tracked time

Only if those timestamps can be reliably calculated.

---

# 65. GOAL PRIORITIES

Support:

```text
Critical
High
Medium
Low
```

Default UI filters.

Do not force Eisenhower matrix.

---

# 66. FAVORITES

Allow:

```text
Pin goal
```

Pinned Goals appear top in Overview.

Persist synced.

---

# 67. NOTES

Goal description and notes.

Markdown if easy and safe.

No giant rich-text editor unless needed.

Support:

- headings
- lists
- links
- bold
- italic

Sanitize rendered HTML.

---

# 68. SEARCH

Search across:

- Goal title
- descriptions
- Key Result names
- Milestones
- Areas

Fast local search.

---

# 69. FILTER SYSTEM

Filters:

```text
Area
Lifecycle
Health
Priority
Due
Progress range
Has linked tasks
Has linked project
Parent/subgoal
```

Presets:

```text
Active
Due Soon
At Risk
Completed
No Deadline
No Check-in
```

---

# 70. SORT

Sort:

- Priority
- Progress
- Due date
- Health
- Recently updated
- Created
- Time invested
- Tasks completed

---

# 71. ARCHIVE

Completed ≠ archived.

Completed Goals can remain visible.

Archive hides Goals from normal views.

Archived page available.

Restore supported.

---

# 72. ABANDON GOAL

Separate status:

```text
Abandoned
```

Optional reason:

```text
No longer relevant
Changed priority
Too ambitious
Merged with another goal
Other
```

Do not treat abandoned as successfully completed.

---

# 73. COMPLETE GOAL

When marking complete:

if progress <100:

show confirmation:

```text
This goal is currently 82% complete.

Complete anyway?
```

Yes is allowed.

Reality > rigid software.

---

# 74. REOPEN GOAL

Completed Goal can be reopened.

Store history.

Do not lose completedAt history entirely.

Possible event entry.

---

# 75. GOAL EVENTS

Maintain lightweight event log.

Examples:

```text
created
updated
completed
reopened
paused
resumed
archived
check_in
progress_manual_update
```

Do not log every render/recalculation.

---

# 76. EVENT MODEL

Example:

```ts
interface GoalEvent {
  id: string
  goalId: string

  type: GoalEventType

  timestamp: number

  payload?: Record<string, unknown>
}
```

Keep payload compact.

---

# 77. DATA STORAGE

Goal source data must sync through Super Productivity's official synced plugin persistence mechanism.

Before coding:

inspect current API.

If current API provides keyed synced persistence:

use it appropriately.

If it only provides a single synced plugin blob:

design around that limitation.

No external database.

---

# 78. SYNC DATA

Synced data should include:

```text
Areas
Goals
Key Results
Milestones
Check-ins
Snapshots
Goal Events
Synced Settings
Templates if user-created
```

Do NOT sync:

- chart caches
- derived progress
- task title cache unless needed
- temporary UI state
- calculated analytics

Derived data recompute locally.

---

# 79. SYNC BLOB SCHEMA

Example:

```ts
interface GoalsSyncedData {
  schemaVersion: number

  areas: Record<string, GoalArea>
  goals: Record<string, Goal>
  keyResults: Record<string, KeyResult>
  milestones: Record<string, GoalMilestone>
  checkIns: Record<string, GoalCheckIn>
  snapshots: Record<string, GoalSnapshot>
  events: Record<string, GoalEvent>

  settings: SyncedGoalsSettings

  deletedEntities?: Tombstone[]
}
```

Prefer keyed objects over arrays for merge/performance if appropriate.

---

# 80. CROSS-DEVICE IS A CORE REQUIREMENT

Plugin must be designed for:

```text
Windows
iPhone
iPad
Android
Linux
macOS
Web
```

where Super Productivity plugin system supports it.

Goal data must not be laptop-only.

---

# 81. SYNC CONFLICTS

Investigate current Super Productivity plugin persistence conflict semantics.

Do not claim CRDT if it isn't CRDT.

If synced persistence remains whole-blob LWW:

implement best-effort safety:

- updatedAt for entities
- schema version
- atomic mutations
- reload latest before writes where practical
- compact tombstones
- avoid write spam
- debounce noncritical writes

Document limitation:

simultaneous offline editing from multiple devices may still produce conflicts depending on host sync semantics.

Do not falsely claim conflict-free sync.

---

# 82. TOMBSTONES

If needed to prevent deleted entities returning after merge:

```ts
{
  entityType: 'goal',
  entityId: '...',
  deletedAt: ...
}
```

Keep bounded retention.

Example:

90 days.

Only implement if useful under actual sync semantics.

---

# 83. PERSISTENCE THROTTLING

Typing Goal notes must not persist the entire synced blob on every keystroke.

Use:

- local draft state;
- debounce;
- save on blur;
- explicit Save where appropriate.

Respect any Super Productivity plugin persistence rate/size limits.

---

# 84. DATA SIZE

Check synced data size.

Avoid saving huge duplicate history.

Snapshots should contain metrics, not full task copies.

Example:

```ts
{
  goalId,
  timestamp,
  progress,
  krProgress: {
     kr1: 75,
     kr2: 42
  }
}
```

---

# 85. LOCAL UI SETTINGS

May remain local:

```text
last opened tab
expanded tree nodes
table column width
temporary filters
```

Unless user expects them synced.

---

# 86. SYNCED USER SETTINGS

Sync:

```text
Areas
Goal data
progress rules
health thresholds
custom templates
default stale threshold
check-in cadence
```

---

# 87. MOBILE UX

Do not shrink desktop layout.

Create mobile-specific responsive behavior.

Mobile navigation:

```text
Overview
Goals
Focus
More
```

Goal detail uses stacked cards.

---

# 88. MOBILE GOAL CARD

Example:

```text
HSK 4

72%

██████████████░░

ON TRACK

Due Dec 31
3 KRs · 18 Tasks
```

No tiny 12-column table.

---

# 89. MOBILE CREATE

Create Goal should be fast.

Step 1:

```text
Goal name
Area
Deadline
```

Create.

Everything else editable after.

Do not force 20 fields before creation.

---

# 90. SWIPE / TOUCH

Touch targets at least comfortable mobile size.

No essential interaction hover-only.

Everything must work without mouse.

---

# 91. NATIVE THEME

Use Super Productivity theme variables.

Support:

- dark
- light
- accent colors

Do not hard-code white background.

---

# 92. VISUAL STYLE

Goal plugin should match Statistics plugin style if source/project is available.

Style:

```text
minimal
black/white-friendly
compact
data rich
clean
no flashy gradients
no excessive glassmorphism
```

---

# 93. GOAL COLORS

Areas may use colors.

But don't turn UI into rainbow.

Use Area color mainly for:

- icon
- small accent
- charts

---

# 94. PROGRESS VISUALIZATION

Use:

- progress bars
- rings sparingly
- trend mini charts
- milestone timeline
- KR bars

Don't put 10 gauges on one screen.

---

# 95. KEY RESULT CARD

Example:

```text
Vocabulary

530 / 1200

████████░░░░░░░ 44%

Weight: 40%

Updated today
```

---

# 96. KEY RESULT UPDATE

Numeric KR:

quick update button:

```text
+ Update
```

Input:

```text
Current value: 530
```

Option:

```text
Add +50
Set 580
```

History event recorded.

---

# 97. KR HISTORY

Store manual value updates:

```text
Aug 01  300
Aug 08  420
Aug 15  530
```

Chart.

---

# 98. TASK-AUTOMATED KR

For automated KR:

do not manually edit calculated value by default.

Show:

```text
Automatically calculated from 18 linked tasks.
```

Allow change source.

---

# 99. CREATE TASK FROM GOAL

Investigate Plugin API.

If a supported native task creation API exists:

Goal Detail can include:

```text
+ Create Task
```

New task is native Super Productivity task and automatically linked to Goal.

If API does not safely support this:

DO NOT hack.

Only expose:

```text
Link Existing Task
```

and document limitation.

---

# 100. TASK UPDATE SAFETY

Do not mutate native task properties unless feature explicitly requires it.

Goal plugin should mostly READ Super Productivity task data.

Linking a task should only change Goals plugin relationship data.

Never alter task just to encode goal linkage.

---

# 101. NO FAKE TAG HACK

Do not create hidden tags like:

```text
_goal_28373
```

unless I explicitly request it later.

Goal relationship belongs to Goals plugin storage.

---

# 102. NAVIGATE TO TASK

Investigate whether Plugin API has supported action/navigation to open a native task.

If supported:

click linked task → open task.

If unsupported:

don't implement undocumented DOM hacks.

---

# 103. AUTOMATIC RECALCULATION

Progress should update when relevant native task data changes.

If supported hooks exist:

listen to relevant task events.

Otherwise refresh when:

- plugin opens
- Goal detail opens
- user presses Refresh
- safe periodic refresh only if necessary

Avoid aggressive polling.

---

# 104. REFRESH

Header:

```text
Updated just now
```

Button:

```text
↻ Refresh
```

---

# 105. DATA INDEXES

Load native tasks once.

Build:

```ts
taskById
tasksByProject
tasksByTag
archivedTaskById
timeByTask
```

Goal calculations use indexes.

Do not repeatedly call Plugin API for each Goal.

---

# 106. PERFORMANCE TARGET

Handle:

```text
100 Goals
500 Key Results
1,000 Milestones
10,000 Super Productivity tasks
```

without obvious lag.

---

# 107. MEMOIZATION

Cache derived calculations by:

```text
goal data version
native task version
filter state
```

Avoid recalculating every Goal on every component render.

---

# 108. PLUGIN STRUCTURE

Recommended:

```text
super-productivity-goals/
│
├── src/
│   ├── api/
│   │   ├── pluginApi.ts
│   │   ├── taskLoader.ts
│   │   ├── persistence.ts
│   │   └── capabilities.ts
│   │
│   ├── domain/
│   │   ├── goal.ts
│   │   ├── area.ts
│   │   ├── keyResult.ts
│   │   ├── milestone.ts
│   │   ├── checkIn.ts
│   │   ├── snapshot.ts
│   │   └── event.ts
│   │
│   ├── engine/
│   │   ├── progressEngine.ts
│   │   ├── healthEngine.ts
│   │   ├── timeEngine.ts
│   │   ├── taskContributionEngine.ts
│   │   ├── projectionEngine.ts
│   │   └── analyticsEngine.ts
│   │
│   ├── stores/
│   │   ├── goalsStore.ts
│   │   ├── nativeDataStore.ts
│   │   ├── filterStore.ts
│   │   └── uiStore.ts
│   │
│   ├── pages/
│   │   ├── Overview.tsx
│   │   ├── Goals.tsx
│   │   ├── GoalDetail.tsx
│   │   ├── Focus.tsx
│   │   ├── Roadmap.tsx
│   │   ├── CheckIns.tsx
│   │   ├── Analytics.tsx
│   │   ├── Archive.tsx
│   │   └── Settings.tsx
│   │
│   ├── components/
│   ├── charts/
│   ├── persistence/
│   │   ├── schema.ts
│   │   ├── migration.ts
│   │   ├── sync.ts
│   │   └── validation.ts
│   │
│   └── App.tsx
│
├── tests/
├── docs/
├── manifest.json
├── package.json
└── README.md
```

Modify if official boilerplate dictates better architecture.

---

# 109. DATA FLOW

Architecture:

```text
Super Productivity Plugin API
            │
            ▼
     Native Data Loader
            │
            ▼
          Indexes
            │
            │
Goals Sync Storage
            │
            ▼
        Goal Store
            │
            ▼
     Progress Engine
            │
            ▼
      Derived Selectors
            │
            ▼
           UI
```

---

# 110. IMMUTABLE DOMAIN LOGIC

Prefer pure functions for:

- progress
- health
- deadline calculations
- weighting
- time aggregation
- analytics

Easy to unit test.

---

# 111. VALIDATION

Use schema validation when loading synced plugin data.

For corrupt data:

do not crash.

Attempt:

```text
parse
migrate
validate
recover
```

If failed:

show recovery screen.

---

# 112. BACKUP / EXPORT

Goals Settings:

```text
Export Goals Data
```

JSON.

Includes:

- Goals
- Areas
- KRs
- Milestones
- Check-ins

No native tasks copied.

---

# 113. IMPORT

Import same schema.

Before import:

show preview.

Modes:

```text
Merge
Replace
Cancel
```

Always backup current goal data before Replace if feasible.

---

# 114. MIGRATIONS

Synced schema:

```text
schemaVersion: 1
```

Future:

```ts
migrateV1ToV2()
```

Never break users after plugin update.

---

# 115. ERROR HANDLING

Top-level Error Boundary.

Examples:

```text
Couldn't load Goals data.

Retry
Export diagnostic information
Restore from backup
```

Don't white-screen.

---

# 116. EMPTY STATE

First run:

```text
Turn your tasks into progress.

Create your first Goal.
```

Buttons:

```text
Create Goal
Use Template
```

---

# 117. SAMPLE DATA

Do not insert fake sample Goals into production user data.

Preview screenshots/tests may use fixtures.

---

# 118. ACCESSIBILITY

Support:

- keyboard navigation
- focus states
- semantic buttons
- aria labels
- contrast
- screen width zoom
- no color-only health indication

Health:

```text
● At Risk
```

not red dot only.

---

# 119. KEYBOARD SHORTCUTS

If plugin framework allows safely:

```text
N = new goal
/ = search
C = check-in
```

But don't conflict with Super Productivity global shortcuts.

Disable when typing in inputs.

---

# 120. GOAL QUICK ADD

Desktop:

compact quick-create.

```text
New Goal: ___________________
```

Enter creates Simple Goal.

Advanced config later.

---

# 121. CHECK-IN REMINDERS

Do NOT build push notification infrastructure externally.

But support:

```text
Check-in cadence:
None
Weekly
Every 2 weeks
Monthly
```

Dashboard shows:

```text
Check-in due
```

If Super Productivity Plugin API officially exposes notifications/reminders, investigate.

Use only if safe and supported.

---

# 122. NEXT ACTIONS

Check-in may store:

```text
Next Actions
```

These are text, not native tasks.

Optional button:

`Create tasks from actions`

ONLY if native task creation API is supported.

---

# 123. GOAL DEPENDENCIES

Optional v1.1 architecture:

```text
Goal B depends on Goal A
```

Do not need full dependency scheduler for v1.

Data model should not prevent future feature.

---

# 124. LIFE AREA BALANCE

Goal Analytics optional:

```text
Active Goals by Area
Time Invested by Area
```

Do not produce pseudo-scientific "life balance score".

---

# 125. GOAL CAPACITY

Show:

```text
Active Goals: 12
Critical: 4
Due in 30d: 6
```

Could warn:

```text
You currently have many simultaneous high-priority goals.
```

But no patronizing wording.

---

# 126. STATISTICS PLUGIN INTEGRATION

There is already another plugin:

```text
Super Productivity Analytics
```

Do not break or modify it unless source is explicitly available in workspace and change is safe.

Goals plugin should expose clean internal analytics/data adapters for future integration.

Create:

```text
src/integration/
  goalAnalyticsContract.ts
```

Document potential integration.

---

# 127. PLUGIN-TO-PLUGIN COMMUNICATION

Investigate official Super Productivity Plugin API.

If supported official plugin-to-plugin messaging/data access exists:

create optional read-only Goals data provider.

If not:

DO NOT:

- scrape another iframe
- use DOM hacks
- read another plugin's private storage
- abuse global window state

Instead document:

`Direct Analytics plugin integration requires host-supported plugin communication or future consolidation.`

---

# 128. FUTURE COMBINED PLUGIN

Architecture should allow later combining:

```text
Goals
+
Analytics
```

without rewriting domain logic.

Analytics calculations should live in pure reusable modules.

---

# 129. CODEX / MCP FUTURE

Goals data is plugin-owned.

Do not build an insecure local server just so AI can modify Goals.

However create domain service interfaces such as:

```ts
createGoal()
updateGoal()
archiveGoal()
createKeyResult()
updateKeyResult()
linkTask()
createCheckIn()
```

so a future MCP/API bridge can call them.

---

# 130. GOAL SERVICE

No UI component directly manipulates persistence.

Use:

```text
GoalService
KeyResultService
MilestoneService
CheckInService
```

Flow:

```text
UI
↓
Service
↓
Domain validation
↓
Store
↓
Persistence
```

---

# 131. UNDO

For destructive actions:

```text
Archive
Delete
Abandon
```

prefer:

- confirmation;
- or Undo toast.

Permanent delete should be intentionally harder.

---

# 132. DELETE GOAL

Deleting Goal does NOT delete native tasks.

Confirmation:

```text
Delete this goal?

Linked Super Productivity tasks will NOT be deleted.
```

Critical requirement.

---

# 133. DELETE AREA

If Area contains Goals:

ask:

```text
Move Goals to No Area
or
Cancel
```

Do not cascade-delete Goals.

---

# 134. DELETE KEY RESULT

Does not affect native tasks.

Only relationship/goal calculation.

---

# 135. PROGRESS RECALCULATION AFTER DELETE

If KR deleted:

renormalize weights or warn.

Never leave invalid `NaN`.

---

# 136. DATE EDGE CASES

Test:

- deadline today
- start = deadline
- deadline before start
- leap year
- timezone midnight
- month/year boundaries

Invalid date range prevented.

---

# 137. NUMBER EDGE CASES

Test:

```text
start == target
target = 0
negative target
current beyond target
decreasing goal
decimal values
```

No division by zero.

---

# 138. DURATION KR

Human input:

```text
100h
90m
1h 30m
```

Store normalized milliseconds/minutes.

UI formats human readable.

---

# 139. UNITS

Numeric KR allows:

```text
words
books
kg
km
$
hours
points
%
custom
```

Unit is label, not business logic except known duration/percentage types.

---

# 140. CURRENCY

Do not implement exchange rates.

Currency KR is just numeric + currency symbol/code.

---

# 141. PROGRESS CONFIDENCE

Automated Goal progress confidence:

```text
High
```

only means data source coverage, not psychological likelihood.

Potentially avoid this metric unless clearly useful.

Do not confuse with check-in confidence.

---

# 142. ROADMAP FILTERS

Filter:

```text
Area
Priority
Status
Health
Quarter
Year
```

---

# 143. QUARTER VIEW

Support useful presets:

```text
Q1
Q2
Q3
Q4
Year
```

Goals do not have to be OKRs.

---

# 144. GOAL PERIOD LABEL

Optional:

```text
2026 Q3
2026
August Sprint
Custom
```

Can help filtering.

---

# 145. GOAL DUPLICATION

Action:

```text
Duplicate Goal
```

Options:

```text
Include Key Results
Include Milestones
Include task links
Reset progress
```

Default reset progress.

---

# 146. RECURRING GOALS

Do NOT implement true recurring Goals in v1 unless architecture is clean.

Could support:

```text
Duplicate as new period
```

Example:

```text
Q3 Goal → Create Q4 copy
```

Much safer than hidden recurrence complexity.

---

# 147. GOAL TEMPLATES FROM EXISTING

Action:

```text
Save as Template
```

Template stores structure.

Not progress/history/task links by default.

---

# 148. CHECK-IN DASHBOARD

Page:

```text
Check-ins
```

Sections:

```text
Due
Upcoming
Recently checked in
Never checked in
```

---

# 149. WEEKLY REVIEW

Optional page/card:

```text
Weekly Goal Review
```

Shows:

- goals progressed
- goals stalled
- milestones completed
- time invested
- upcoming deadlines
- check-ins due

No AI required.

---

# 150. GOAL INSIGHTS

Rule-based insights only.

Examples:

```text
HSK 4 gained +12pp in the last 30 days.

Python received 18h of tracked work this month.

Fitness has had no linked task activity for 21 days.
```

Every insight backed by actual data.

---

# 151. NO FAKE AI

Don't label ordinary rules as AI.

No external AI API.

No token requirement.

---

# 152. ANALYTICS VISUALIZATIONS

Goal Analytics should have:

- Goal progress distribution
- Goal health donut/bar
- Goals by Area
- Time by Goal
- Progress trend
- Completed Goals by month
- KR achievement rate
- Milestone completion
- Goal duration distribution
- Goal deadline timeline

---

# 153. HEATMAP OPTIONAL

Goal Activity Heatmap can use reliable event data:

```text
Goal check-ins
KR manual updates
milestone completion
```

Do not claim it means productivity.

---

# 154. DATA QUALITY

Settings/diagnostics show:

- missing linked tasks
- invalid parents
- orphan KRs
- orphan milestones
- invalid weights
- broken Areas
- invalid dates
- duplicate IDs
- corrupted snapshots

Do not auto-delete silently.

---

# 155. REPAIR TOOL

Optional:

```text
Repair Data
```

Only safe repairs:

- remove duplicate relationship references
- normalize missing arrays
- fix orphan relationship pointer

Show preview first.

---

# 156. DIAGNOSTICS

Page:

```text
About / Diagnostics
```

Display:

- plugin version
- schema version
- Goal count
- KR count
- Milestone count
- synced blob size
- native tasks loaded
- capabilities detected

No sensitive notes in diagnostic copy by default.

---

# 157. CAPABILITY DETECTION

Create capability layer.

Example:

```ts
{
  syncedPersistence: true,
  keyedPersistence: false,
  archivedTasks: true,
  taskCreation: true/false,
  taskUpdate: true/false,
  taskEvents: true/false,
  appState: true/false,
  navigation: true/false
}
```

Based on actual runtime API.

Features respond accordingly.

---

# 158. HOST VERSION

Detect/document minimum supported Super Productivity version based on APIs actually used.

Don't guess.

Set manifest accordingly.

---

# 159. MANIFEST

Create valid manifest from current official interface.

Only request necessary permissions.

Goal plugin should not require:

```text
Node execution
HTTP
filesystem
```

unless absolutely required.

Expected target:

local/offline plugin.

---

# 160. PRIVACY

README:

```text
Super Productivity Goals stores goal data using Super Productivity's plugin persistence system.

No goal, task, or productivity data is sent to external servers by this plugin.
```

Only say this if architecture remains fully local/synced through host.

---

# 161. BUILD SYSTEM

Provide:

```bash
npm run dev
npm run test
npm run lint
npm run typecheck
npm run build
npm run package
```

Final:

```text
dist/super-productivity-goals.zip
```

---

# 162. IFRAME BUILD

Follow current Super Productivity iframe/plugin asset constraints.

No CDN.

Bundle JS/CSS.

ZIP must be self-contained.

---

# 163. ZIP VALIDATION

Validate:

- manifest
- icon
- runtime HTML
- JS bundle
- permissions
- no node_modules
- no source env
- no secrets
- no unnecessary source maps

---

# 164. UNIT TESTS — PROGRESS

Test:

- numeric increasing
- decreasing
- percentage
- binary
- manual
- tracked time
- tasks
- milestones
- weighted KRs
- hybrid
- >100%
- zero denominator

---

# 165. UNIT TESTS — HEALTH

Test:

- ahead
- on track
- at risk
- off track
- no deadline
- paused
- completed
- dates equal
- deadline passed

---

# 166. UNIT TESTS — TASK LINKING

Test:

- active task
- completed task
- archived task
- deleted/missing task
- same task linked through project + tag
- task dedupe
- subtasks

---

# 167. UNIT TESTS — HIERARCHY

Test:

- parent
- child
- deep nesting
- cycle prevention
- deleting parent
- archiving parent

---

# 168. UNIT TESTS — SYNC MODEL

Test:

- save/load
- empty data
- schema migration
- invalid JSON
- missing fields
- old version
- deleted record
- merge if implemented
- debounced writes

---

# 169. UNIT TESTS — MOBILE

At minimum component/responsive testing where practical.

Test widths:

```text
320
375
430
768
1024
1440
```

---

# 170. E2E MANUAL TEST

On actual Super Productivity:

1. install plugin;
2. create Area;
3. create Goal;
4. create numeric KR;
5. link task;
6. complete native task;
7. refresh Goal;
8. confirm progress updates;
9. link project;
10. confirm time tracked;
11. create milestone;
12. check in;
13. close app;
14. reopen;
15. verify persistence;
16. run SuperSync;
17. test second device if available.

---

# 171. MOBILE SYNC TEST

If iOS/Android available:

1. install plugin on phone;
2. sync Super Productivity;
3. open Goals;
4. verify same Goal;
5. edit Goal;
6. sync;
7. verify desktop;
8. test check-in;
9. test task progress.

Document actual result.

---

# 172. STATISTICS PLUGIN COEXISTENCE

Install both:

```text
Super Productivity Analytics
Super Productivity Goals
```

Verify:

- both menu entries work;
- styles don't conflict;
- storage doesn't conflict;
- plugin IDs unique;
- no global CSS leakage;
- no shared global names collision.

---

# 173. GOAL PLUGIN ID

Use stable unique ID.

Example:

```text
super-productivity-goals
```

Verify manifest requirements.

Do not change ID after release without migration consequences.

---

# 174. VERSION

Initial:

```text
1.0.0
```

Use semantic versioning.

---

# 175. README

README must include:

- screenshots placeholder
- features
- goal concepts
- installation
- mobile installation
- sync behavior
- task linking
- progress modes
- build
- privacy
- limitations
- troubleshooting
- development
- roadmap

---

# 176. SYNC DOCUMENTATION

Explicitly explain:

```text
Plugin installation and plugin data sync are separate concepts.
```

Document what current Super Productivity version actually does.

Do not claim plugin ZIP auto-installs across devices unless verified.

---

# 177. DATA_MODEL.md

Document:

```text
Area
Goal
KR
Milestone
Check-in
Snapshot
Event
```

Relationships + examples.

---

# 178. PROGRESS.md

Document every progress formula.

No magic.

---

# 179. SYNC.md

Document:

- persistence APIs
- blob/key strategy
- write strategy
- conflict semantics
- limits
- migration
- data size

---

# 180. INTEGRATION.md

Document:

```text
Native tasks
Projects
Tags
Time tracking
Statistics plugin future integration
Codex/MCP future integration
```

---

# 181. ROADMAP.md

Possible future features:

```text
v1.1
- improved Analytics integration
- Goal dependencies
- recurring/period Goals
- richer automation

v1.2
- optional MCP support if safe official pathway exists

v2
- potentially Goals + Analytics unified experience
```

Do not implement future scope at expense of v1 quality.

---

# 182. DEVELOPMENT PHASE 1 — RESEARCH

First:

- inspect official repo;
- document exact plugin APIs;
- inspect synced persistence;
- verify mobile plugin compatibility;
- inspect task APIs;
- inspect hooks;
- inspect manifest.

Create:

```text
docs/API_RESEARCH.md
```

Include exact findings.

---

# 183. PHASE 2 — FOUNDATION

Build:

- manifest
- iframe
- theme integration
- navigation
- persistence
- schema
- migrations
- Areas
- Goals CRUD

Exit:

Goal survives restart/sync.

---

# 184. PHASE 3 — GOAL ENGINE

Implement:

- KRs
- milestones
- progress
- health
- hierarchy
- task linkage
- project/tag linkage
- tracked time

Exit:

Goal progress genuinely reflects Super Productivity data.

---

# 185. PHASE 4 — PRODUCT EXPERIENCE

Implement:

- Overview
- Goal List
- Tree
- Board
- Roadmap
- Goal Detail
- Focus
- Check-ins
- mobile responsive

---

# 186. PHASE 5 — ANALYTICS

Implement:

- Goal Analytics
- Areas
- KR analytics
- milestones
- progress history
- time invested
- deadlines
- insights

---

# 187. PHASE 6 — HARDENING

Implement:

- tests
- sync safety
- mobile
- performance
- accessibility
- diagnostics
- export/import
- docs
- package validation

---

# 188. CRITICAL COMPLETION CRITERIA

Project is NOT complete because:

```text
Goal CRUD works
```

It is complete only when:

- Goal creation works;
- synced persistence works;
- mobile layout works;
- Areas work;
- hierarchy works;
- KRs work;
- numeric KR works;
- binary KR works;
- task KR works;
- tracked-time KR works;
- milestones work;
- linked native tasks work;
- archived linked tasks work;
- progress engine works;
- health engine works;
- Goal Detail works;
- check-ins work;
- progress history works;
- Goal Analytics works;
- no external requests;
- tests pass;
- build passes;
- ZIP installs.

---

# 189. FINAL DELIVERABLES

Provide:

```text
dist/super-productivity-goals.zip

README.md

docs/
  API_RESEARCH.md
  ARCHITECTURE.md
  DATA_MODEL.md
  PROGRESS.md
  SYNC.md
  INTEGRATION.md
  TESTING.md
  ROADMAP.md

tests/

CHANGELOG.md
LICENSE
```

---

# 190. FINAL REPORT

When finished report:

```text
Plugin version
Super Productivity version tested

ZIP path

Goals features implemented
KR types implemented
Views implemented
Analytics implemented

Tests:
x passed
x failed

Mobile:
tested/not tested

SuperSync:
tested/not tested

Known limitations
```

---

# 191. FINAL PRODUCT EXPERIENCE

The end result should feel like Goals was always meant to exist inside Super Productivity.

Example:

```text
SUPER PRODUCTIVITY

Today
Planner

Goals
│
├─ Overview
├─ Focus
├─ All Goals
├─ Roadmap
└─ Check-ins

Analytics

Projects
Tags
```

A Goal should connect naturally to actual work:

```text
🎯 Learn Python

68%
ON TRACK

KEY RESULTS
██████████████░░ 75%  Finish fundamentals
██████████░░░░░░ 52%  Build 5 projects
████████████████ 86%  Complete 100 exercises

MILESTONES
✓ Fundamentals
✓ Snake Game
○ OOP Project
○ API Project

WORK
34 / 50 tasks completed
42h 18m invested

THIS WEEK
6 tasks completed
7h 12m invested
+5pp progress

DEADLINE
Dec 31
138 days remaining
```

The entire point is:

```text
Goal
   ↓
Progress
   ↑
Tasks + Projects + Tags + Time
```

I should not need to manually update a Goal when Super Productivity already contains enough data to calculate it.

At the same time, manual Goals and manual KRs must still be supported.

---

# 192. QUALITY BAR

Do not build:

```text
Goal title
Progress bar
Deadline
Done.
```

This should be a serious Goals system comparable in depth to dedicated goal-management software.

Priorities:

1. reliable synced data;
2. correct progress calculations;
3. excellent native task integration;
4. useful Goal hierarchy;
5. Key Results;
6. milestones;
7. check-ins;
8. mobile experience;
9. goal analytics;
10. clean UX.

---

# 193. MOST IMPORTANT RULE

Never fake integration.

If Super Productivity does not expose data/API needed for a feature:

inspect source carefully.

If it truly isn't available:

disable that feature and document why.

Never use fragile DOM hacks just to make the feature appear implemented.

Build around official supported APIs wherever possible.

---

Begin now.

First inspect the exact current Super Productivity plugin API and write `docs/API_RESEARCH.md`.

Then implement the entire project through all phases without stopping after planning.

The final goal is a polished, installable, cross-device **Super Productivity Goals** plugin ready to publish as an open-source GitHub project.