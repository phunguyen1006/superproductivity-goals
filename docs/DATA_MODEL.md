# Data model

Schema v2 persists two entity maps:

- `projectGoals[projectId]`: description, notes, priority, dates, pin state, and timestamps for a native Project.
- `milestones[id]`: project ID, title, description, due date, order, assigned native task IDs, and timestamps.

Settings contain due-soon and delivery-health thresholds. Bounded tombstones support safe merge behavior for deleted project configurations and milestones.

Project titles, archive state, tasks, task completion, due dates, estimates, and tracked time are not copied into plugin storage. They always come from Super Productivity. Task IDs missing from native data remain diagnosable. A task that has moved to another project is excluded from the old milestone's progress.
