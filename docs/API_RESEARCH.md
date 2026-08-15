# Super Productivity API research

Verified against the official Super Productivity repository at commit `b16d8a16f9afd128ea4ce91357d776837f7892b6` on 2026-08-15.

The public plugin API exposes:

- active and archived tasks;
- all projects;
- project creation and update;
- task creation, update, and selection;
- project/task update hooks;
- synced plugin persistence and file download.

The public `Task` includes `projectId` but no `sectionId`. The public `Project` exposes task and backlog IDs but no sections, and `PluginAppState` has no section collection. The application has an internal `Section` model (`id`, `contextId`, `contextType`, `title`, `taskIds`), but its service is not part of the public plugin contract.

Therefore v2 deliberately uses plugin-managed milestone assignments. Treating private application internals as a supported API would make the ZIP fragile and unsafe. If a public Section API is introduced later, an opt-in migration can map milestone columns to native sections.
