# Progress and health

Only top-level tasks are counted, matching a project/section-style board without double-counting subtasks.

- Project progress: `completed top-level project tasks / total top-level project tasks × 100`.
- Milestone progress: `completed valid assigned tasks / total valid assigned tasks × 100`.
- A milestone with no tasks has 0% progress and is not treated as completed.
- Missing task IDs remain in a milestone denominator and are reported by diagnostics.
- Tasks now owned by another project are excluded and reported as invalid assignments.

Delivery health compares actual project progress with linear expected progress between start and target dates. Projects without tasks or a target date, and archived projects, report `no_data` rather than inventing a status.
