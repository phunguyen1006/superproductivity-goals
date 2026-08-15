import type { Task } from '@super-productivity/plugin-api';
import type { GoalsCoreData, NativeIndexes, ProjectGoalDerived } from '../domain/types';
import type { PluginCapabilities } from '../api/capabilities';
import { calculateAnalytics } from '../engine/analyticsEngine';
import { daysUntil } from '../engine/healthEngine';
import { inspectDataQuality } from '../diagnostics/dataQuality';
import { escapeHtml, formatDate, formatDuration, formatPercent, healthLabel, priorityLabel, progressBar, safeJsonSize, titleCase } from './format';

export type Route = 'overview' | 'focus' | 'goals' | 'analytics' | 'archive' | 'settings' | 'detail';

export interface ViewContext {
  core: GoalsCoreData;
  derived: ProjectGoalDerived[];
  indexes: NativeIndexes;
  capabilities: PluginCapabilities;
  selectedProjectId: string | null;
  search: string;
}

const stat = (label: string, value: string | number, tone = ''): string => `<div class="stat ${tone}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`;
const metric = (label: string, value: string, note = ''): string => `<div class="metric-card"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>${note ? `<small>${escapeHtml(note)}</small>` : ''}</div>`;
const healthPill = (item: ProjectGoalDerived): string => item.health.health === 'no_data' ? '' : `<span class="pill health-${item.health.health}" title="${escapeHtml(item.health.explanation)}">● ${healthLabel(item.health.health)}</span>`;
const priorityPill = (item: ProjectGoalDerived): string => `<span class="pill priority-${item.config.priority}">${priorityLabel(item.config.priority)}</span>`;

const dueText = (item: ProjectGoalDerived): string => {
  if (!item.config.targetDate) return 'No goal deadline';
  const days = daysUntil(item.config.targetDate);
  return days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d remaining`;
};

export const renderProjectCard = (item: ProjectGoalDerived): string => `<article class="goal-card-main ${item.project.isArchived ? 'archived' : ''}">
  <button class="goal-card-hit" data-action="open-project" data-id="${item.project.id}" aria-label="Open ${escapeHtml(item.project.title)}"></button>
  <div class="goal-title-row"><h2>${escapeHtml(item.project.title)}</h2>${item.config.isPinned ? '<span title="Pinned">★</span>' : ''}</div>
  ${item.config.description ? `<p class="goal-description">${escapeHtml(item.config.description)}</p>` : ''}
  <div class="card-badges">${healthPill(item)}${priorityPill(item)}</div>
  <div><div class="progress-label"><span>Progress</span><b>${formatPercent(item.progress.progress)}</b></div>${progressBar(item.progress.progress)}</div>
  <div class="card-metrics"><span><b>${item.progress.completed}/${item.progress.total}</b> tasks</span><span><b>${item.milestones.length}</b> milestones</span><span><b>${formatDuration(item.progress.trackedTimeMs)}</b> tracked</span></div>
  <div class="card-due"><span>${formatDate(item.config.targetDate)}</span><span>${dueText(item)}</span></div>
</article>`;

const active = (ctx: ViewContext): ProjectGoalDerived[] => ctx.derived.filter((item) => !item.project.isArchived);
const filtered = (ctx: ViewContext, archived = false): ProjectGoalDerived[] => {
  const query = ctx.search.trim().toLowerCase();
  return ctx.derived.filter((item) => Boolean(item.project.isArchived) === archived).filter((item) => !query || [item.project.title, item.config.description, item.config.notes, ...item.milestones.map((m) => m.milestone.title)].filter(Boolean).join(' ').toLowerCase().includes(query));
};

export const renderOverview = (ctx: ViewContext): string => {
  const items = active(ctx);
  const analytics = calculateAnalytics(ctx.derived);
  const featured = [...items].sort((a, b) => Number(b.config.isPinned) - Number(a.config.isPinned) || b.config.priority.localeCompare(a.config.priority)).slice(0, 6);
  const attention = items.filter((item) => item.progress.overdue || item.health.health === 'off_track' || item.health.health === 'at_risk').slice(0, 8);
  return `<section class="page"><div class="page-heading"><div><p class="eyebrow">PROJECT OUTCOMES</p><h1>Goals overview</h1><p>Every project is a goal. Native task completion is the source of truth.</p></div>${ctx.capabilities.projectCreation ? '<button class="btn-primary" data-action="new-project">＋ New project</button>' : ''}</div>
    <div class="stats-grid">${stat('Projects', analytics.activeProjects)}${stat('Completed tasks', analytics.completedTasks, 'good')}${stat('Open tasks', analytics.openTasks)}${stat('Overdue', analytics.overdueTasks, analytics.overdueTasks ? 'bad' : '')}${stat('Task progress', formatPercent(analytics.taskCompletionRate))}</div>
    <div class="section-heading"><h2>Projects</h2><button data-route="goals">View all</button></div><div class="goal-grid">${featured.map(renderProjectCard).join('') || '<div class="empty-state"><h2>No projects yet</h2><p>Create a Super Productivity project to start tracking it as a goal.</p></div>'}</div>
    <div class="section-heading"><h2>Needs attention</h2></div><div class="card list-stack">${attention.map((item) => `<button class="list-row" data-action="open-project" data-id="${item.project.id}"><span><strong>${escapeHtml(item.project.title)}</strong><small>${item.progress.overdue ? `${item.progress.overdue} overdue task(s)` : item.health.explanation}</small></span><b>${formatPercent(item.progress.progress)}</b></button>`).join('') || '<p class="text-muted">Nothing urgent. Your projects are moving cleanly.</p>'}</div>
  </section>`;
};

export const renderFocus = (ctx: ViewContext): string => {
  const items = active(ctx);
  const taskRows = items.flatMap((item) => item.tasks.filter((task) => !task.isDone && task.dueDay && daysUntil(task.dueDay) <= ctx.core.settings.dueSoonDays).map((task) => ({ item, task }))).sort((a, b) => (a.task.dueDay ?? '').localeCompare(b.task.dueDay ?? '')).slice(0, 20);
  const milestoneRows = items.flatMap((item) => item.milestones.filter((m) => m.milestone.dueDate && m.progress.progress < 100).map((milestone) => ({ item, milestone }))).sort((a, b) => (a.milestone.milestone.dueDate ?? '').localeCompare(b.milestone.milestone.dueDate ?? '')).slice(0, 12);
  return `<section class="page"><div class="page-heading"><div><p class="eyebrow">WHAT NEEDS MOVEMENT</p><h1>Focus</h1><p>Upcoming native tasks and milestone deadlines across projects.</p></div></div>
  <div class="detail-grid"><div class="card"><h2>Due tasks</h2><div class="list-stack">${taskRows.map(({ item, task }) => `<button class="list-row" data-action="open-task" data-id="${task.id}"><span><strong>${escapeHtml(task.title)}</strong><small>${escapeHtml(item.project.title)}</small></span><time>${formatDate(task.dueDay)}</time></button>`).join('') || '<p class="text-muted">No tasks are due soon.</p>'}</div></div>
  <div class="card"><h2>Milestones</h2><div class="list-stack">${milestoneRows.map(({ item, milestone }) => `<button class="list-row" data-action="open-project" data-id="${item.project.id}"><span><strong>${escapeHtml(milestone.milestone.title)}</strong><small>${escapeHtml(item.project.title)} · ${milestone.progress.completed}/${milestone.progress.total} tasks</small></span><time>${formatDate(milestone.milestone.dueDate)}</time></button>`).join('') || '<p class="text-muted">No milestone deadlines are approaching.</p>'}</div></div></div></section>`;
};

export const renderGoals = (ctx: ViewContext, archived = false): string => {
  const items = filtered(ctx, archived);
  return `<section class="page"><div class="page-heading"><div><p class="eyebrow">${archived ? 'PAST PROJECTS' : 'ONE PROJECT, ONE GOAL'}</p><h1>${archived ? 'Archive' : 'Goals'}</h1><p>${archived ? 'Archived Super Productivity projects remain available for reporting.' : 'Progress is completed top-level tasks divided by all top-level project tasks.'}</p></div>${!archived && ctx.capabilities.projectCreation ? '<button class="btn-primary" data-action="new-project">＋ New project</button>' : ''}</div>
  <div class="toolbar"><label class="search"><span>⌕</span><input data-filter="search" value="${escapeHtml(ctx.search)}" placeholder="Search projects and milestones…"/></label></div>
  <div class="goal-grid">${items.map(renderProjectCard).join('') || `<div class="empty-state"><h2>${archived ? 'No archived projects' : 'No matching projects'}</h2><p>${archived ? 'Archived projects from Super Productivity will appear here.' : 'Try another search or create a project.'}</p></div>`}</div></section>`;
};

const taskCard = (task: Task, projectId: string, milestoneId: string | null): string => `<article class="task-card ${task.isDone ? 'done' : ''}" draggable="true" data-task-id="${task.id}" data-project-id="${projectId}">
  <button class="task-open" data-action="open-task" data-id="${task.id}"><span>${task.isDone ? '✓' : '○'}</span><span><strong>${escapeHtml(task.title)}</strong><small>${task.dueDay ? formatDate(task.dueDay) : 'No due date'}</small></span></button>
  <button class="task-move" data-action="move-task" data-id="${task.id}" data-project-id="${projectId}" data-milestone-id="${milestoneId ?? ''}" aria-label="Move task">↔</button>
</article>`;

const kanbanColumn = (item: ProjectGoalDerived, milestoneId: string | null): string => {
  const derived = milestoneId ? item.milestones.find((entry) => entry.milestone.id === milestoneId)! : null;
  const tasks = derived ? derived.tasks : item.unassignedTasks;
  const progress = derived?.progress;
  return `<section class="kanban-column" data-drop-project="${item.project.id}" data-drop-milestone="${milestoneId ?? ''}">
    <header><div><h3>${escapeHtml(derived?.milestone.title ?? 'Unassigned')}</h3><small>${progress ? `${progress.completed}/${progress.total} complete` : `${tasks.length} task${tasks.length === 1 ? '' : 's'}`}</small></div>${derived ? `<button data-action="edit-milestone" data-id="${derived.milestone.id}">•••</button>` : ''}</header>
    ${progress ? progressBar(progress.progress) : ''}
    <div class="kanban-dropzone">${tasks.map((task) => taskCard(task, item.project.id, milestoneId)).join('') || '<p class="kanban-empty">Drop tasks here</p>'}</div>
  </section>`;
};

export const renderDetail = (ctx: ViewContext): string => {
  const item = ctx.derived.find((candidate) => candidate.project.id === ctx.selectedProjectId);
  if (!item) return '<section class="page"><div class="empty-state"><h2>Project not found</h2><button data-route="goals">Back to goals</button></div></section>';
  const columns = [kanbanColumn(item, null), ...item.milestones.map((entry) => kanbanColumn(item, entry.milestone.id))].join('');
  return `<section class="page detail-page"><button class="back-link" data-route="goals">← All goals</button>
  <div class="detail-header"><div><div class="card-badges">${healthPill(item)}${priorityPill(item)}${item.project.isArchived ? '<span class="pill">Archived project</span>' : ''}</div><h1>${escapeHtml(item.project.title)}</h1>${item.config.description ? `<p>${escapeHtml(item.config.description)}</p>` : ''}<div class="detail-actions"><button data-action="edit-project" data-id="${item.project.id}">Edit goal details</button>${ctx.capabilities.taskCreation ? `<button class="btn-primary" data-action="new-task" data-project-id="${item.project.id}">＋ Task</button>` : ''}<button data-action="new-milestone" data-project-id="${item.project.id}">＋ Milestone</button></div></div>
  <div class="hero-progress"><strong>${formatPercent(item.progress.progress)}</strong>${progressBar(item.progress.progress)}<small>${item.progress.completed} of ${item.progress.total} project tasks complete</small></div></div>
  <div class="detail-summary"><div><span>Open tasks</span><strong>${item.progress.open}</strong></div><div><span>Milestones</span><strong>${item.milestones.length}</strong></div><div><span>Kanban coverage</span><strong>${formatPercent(item.progress.total ? item.assignedCount / item.progress.total * 100 : 0)}</strong></div><div><span>Tracked time</span><strong>${formatDuration(item.progress.trackedTimeMs)}</strong></div></div>
  <div class="section-heading"><div><h2>Milestone Kanban</h2><p>Drag tasks between columns. Completion stays canonical in Super Productivity.</p></div><span class="pill">${item.assignedCount}/${item.progress.total} assigned</span></div>
  <div class="kanban-board">${columns}</div>
  ${item.config.notes ? `<section class="card notes-text"><h2>Notes</h2><p>${escapeHtml(item.config.notes)}</p></section>` : ''}
  </section>`;
};

export const renderAnalytics = (ctx: ViewContext): string => {
  const a = calculateAnalytics(ctx.derived);
  const projects = active(ctx).sort((x, y) => y.progress.progress - x.progress.progress);
  const maxTasks = Math.max(1, ...projects.map((item) => item.progress.total));
  return `<section class="page"><div class="page-heading"><div><p class="eyebrow">PROJECT DELIVERY</p><h1>Statistics</h1><p>Live calculations from native project tasks and plugin-managed milestone columns.</p></div></div>
  <div class="metrics-grid">${metric('Project progress', formatPercent(a.averageProjectProgress, 1), `Median ${formatPercent(a.medianProjectProgress, 1)}`)}${metric('Task completion', formatPercent(a.taskCompletionRate, 1), `${a.completedTasks}/${a.totalTasks} tasks`)}${metric('Open tasks', String(a.openTasks), `${a.overdueTasks} overdue`)}${metric('Tracked time', formatDuration(a.totalTrackedTimeMs), `Estimate ${formatDuration(a.totalEstimatedTimeMs)}`)}${metric('Milestones complete', formatPercent(a.milestoneCompletionRate, 1), `${a.completedMilestones}/${a.milestones}`)}${metric('Kanban coverage', formatPercent(a.assignmentCoverage, 1), `${a.assignedTasks}/${a.totalTasks} tasks assigned`)}${metric('On track', String(a.onTrack))}${metric('At risk / off track', `${a.atRisk} / ${a.offTrack}`)}</div>
  <div class="analytics-grid"><div class="card wide"><h2>Projects by task volume</h2><div class="bar-list">${projects.map((item) => `<div><span>${escapeHtml(item.project.title)} <small>${item.progress.completed}/${item.progress.total}</small></span><i><b style="width:${item.progress.total / maxTasks * 100}%"></b></i><strong>${formatPercent(item.progress.progress)}</strong></div>`).join('') || '<p class="text-muted">No active projects.</p>'}</div></div>
  <div class="card"><h2>Delivery health</h2><div class="diagnostic-list"><div><dt>On track / ahead</dt><dd>${a.onTrack}</dd></div><div><dt>At risk</dt><dd>${a.atRisk}</dd></div><div><dt>Off track</dt><dd>${a.offTrack}</dd></div></div></div>
  <div class="card"><h2>Deadlines</h2><div class="diagnostic-list"><div><dt>Overdue tasks</dt><dd>${a.overdueTasks}</dd></div><div><dt>Due soon</dt><dd>${a.dueSoonTasks}</dd></div><div><dt>Archived projects</dt><dd>${a.archivedProjects}</dd></div></div></div></div></section>`;
};

export const renderSettings = (ctx: ViewContext): string => {
  const issues = inspectDataQuality(ctx.core, ctx.indexes);
  const size = safeJsonSize(ctx.core);
  return `<section class="page"><div class="page-heading"><div><p class="eyebrow">CONTROL AND RECOVERY</p><h1>Settings & diagnostics</h1><p>Project health rules, backups, runtime capabilities and data quality.</p></div></div><div class="settings-grid">
  <form class="card" data-form="settings"><h2>Delivery health</h2><label>Ahead threshold (pp)<input name="ahead" type="number" value="${ctx.core.settings.healthThresholds.ahead}"/></label><label>On track threshold (pp)<input name="onTrack" type="number" value="${ctx.core.settings.healthThresholds.onTrack}"/></label><label>At risk threshold (pp)<input name="atRisk" type="number" value="${ctx.core.settings.healthThresholds.atRisk}"/></label><label>Due soon (days)<input name="dueSoonDays" type="number" min="1" max="365" value="${ctx.core.settings.dueSoonDays}"/></label><button class="btn-primary">Save settings</button></form>
  <div class="card"><h2>Backup & transfer</h2><p>Exports Project Goal configuration and Kanban assignments. Native projects and tasks remain in Super Productivity.</p><div class="button-stack"><button data-action="export">Export Goals data</button><button data-action="import">Import / preview</button></div></div>
  <div class="card"><h2>Storage</h2><dl class="diagnostic-list"><div><dt>Schema</dt><dd>v${ctx.core.schemaVersion}</dd></div><div><dt>Synced data</dt><dd>${(size / 1024).toFixed(1)} / 256 KiB</dd></div><div><dt>Project configs</dt><dd>${Object.keys(ctx.core.projectGoals).length}</dd></div><div><dt>Milestones</dt><dd>${Object.keys(ctx.core.milestones).length}</dd></div><div><dt>Native tasks loaded</dt><dd>${ctx.indexes.taskById.size}</dd></div></dl></div>
  <div class="card"><h2>Runtime capabilities</h2><dl class="diagnostic-list">${Object.entries(ctx.capabilities).map(([key, value]) => `<div><dt>${titleCase(key)}</dt><dd>${escapeHtml(String(value))}</dd></div>`).join('')}</dl></div>
  <div class="card wide"><h2>Data quality</h2>${issues.length ? `<div class="issue-list">${issues.map((issue) => `<div class="issue ${issue.severity}"><strong>${titleCase(issue.type)}</strong><span>${escapeHtml(issue.message)}</span></div>`).join('')}</div>` : '<p class="success-box">✓ No structural data issues detected.</p>'}</div>
  <div class="card wide"><h2>Native Section limitation</h2><p>Super Productivity's public Plugin API does not expose Section membership. Milestone columns are therefore stored by Goals; task completion, project membership, due dates and tracked time remain native.</p></div></div></section>`;
};

export const renderRoute = (route: Route, ctx: ViewContext): string => {
  switch (route) {
    case 'overview': return renderOverview(ctx);
    case 'focus': return renderFocus(ctx);
    case 'goals': return renderGoals(ctx);
    case 'analytics': return renderAnalytics(ctx);
    case 'archive': return renderGoals(ctx, true);
    case 'settings': return renderSettings(ctx);
    case 'detail': return renderDetail(ctx);
  }
};
