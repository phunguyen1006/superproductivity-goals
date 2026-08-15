# Testing

Run:

```text
npm run lint
npm run typecheck
npm test
npm run package
```

Automated tests cover project and milestone progress, subtask deduplication, active/archive overlap, missing and cross-project task assignments, time and deadlines, delivery health, Kanban moves, deletion behavior, statistics, schema-v1 migration, import recovery, validation, and responsive Kanban CSS.

Manual smoke test:

1. Open Goals and verify every native project appears once.
2. Create a project goal and confirm it appears in Super Productivity.
3. Add two milestones and several native tasks.
4. Drag tasks between Unassigned and milestone columns; also test the Move action.
5. Complete a task in Super Productivity and verify project, milestone, and statistics progress refresh.
6. Delete a milestone and verify its tasks remain native and appear as Unassigned.
7. Export, reload, and import the JSON backup.
