# Architecture

The native Super Productivity project/task graph is the source of truth. Goals stores only project metadata and milestone-to-task assignments.

```text
Super Productivity API → NativeDataStore → indexes
                                     ↘
synced plugin storage → GoalsStore → derived project goals → UI/statistics
```

- `src/api` loads projects and active/archived tasks and builds indexes.
- `src/domain` defines the small schema-v2 model.
- `src/services` owns project-goal settings and all milestone mutations.
- `src/engine` derives project progress, milestone progress, health, and statistics.
- `src/persistence` normalizes, migrates, merges, imports, and exports plugin data.
- `src/ui` renders the project goal views and milestone Kanban.

The UI never deletes or duplicates native tasks. A task assignment is only an ID in one plugin-managed milestone. All derived values are recomputed from current native data.
