# Goals for Super Productivity

Goals turns every native Super Productivity Project into a goal dashboard. Inside a goal, plugin-managed Milestones form a horizontal Kanban board and native project tasks can be dragged between columns or returned to **Unassigned**.

## How it works

- One native Project equals one Goal. Project titles and tasks remain owned by Super Productivity.
- Milestones are Kanban columns stored by this plugin because the current public plugin API does not expose native Project Sections.
- Goal progress is `completed top-level project tasks / all top-level project tasks`.
- Milestone progress is `completed assigned tasks / all tasks assigned to that milestone`.
- Statistics include completion, project health, overdue/due-soon work, tracked versus estimated time, milestone completion, and assignment coverage.
- Key Results, Check-ins, Areas, manual progress modes, and a separate Goal lifecycle are not part of v2.

Task cards support desktop drag-and-drop and a **Move** action for touch and keyboard workflows. Deleting a milestone never deletes its native tasks; they become Unassigned.

## Install

1. Run `npm install` and `npm run package`, or use the packaged ZIP in `release/`.
2. In Super Productivity, open **Settings → Plugins → Install Plugin**.
3. Select `release/super-productivity-goals.zip`.

The packaged `index.html` is validated against Super Productivity's 100 KB per-file plugin limit.

## Development

```text
npm run dev
npm run lint
npm run typecheck
npm test
npm run package
```

Data is local-first and stored through Super Productivity synced plugin persistence. JSON export/import is available from Settings. See [Architecture](docs/ARCHITECTURE.md), [data model](docs/DATA_MODEL.md), [progress rules](docs/PROGRESS.md), and [API research](docs/API_RESEARCH.md).
