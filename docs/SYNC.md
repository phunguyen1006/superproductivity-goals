# Sync, import, and recovery

Schema v2 uses the `goals-core` synced plugin key. Each mutation increments a revision and updates a timestamp. Import can merge newer entities or replace data after an automatic JSON backup.

The v1 migration retains only goals linked to native projects and their milestones. `linkedTaskIds` become milestone `taskIds`. Areas, Key Results, Check-ins, snapshots, manual lifecycle, and other retired v1 fields are intentionally dropped with recovery warnings.

Malformed documents recover to a safe empty core instead of preventing the plugin from opening. Diagnostics report missing projects, missing tasks, orphan milestones, invalid dates, and tasks assigned to milestones from the wrong project.
