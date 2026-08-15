import type { GoalMilestone, GoalsSettings, ProjectGoalConfig } from '../domain/types';
import { createMilestone, createProjectGoalConfig, DEFAULT_SETTINGS } from '../domain/defaults';
import { assertNonEmpty, unique, validateDateRange } from '../domain/validation';
import { GoalsStore } from '../stores/goalsStore';

export class ProjectGoalService {
  constructor(private store: GoalsStore) {}

  ensure(projectId: string): ProjectGoalConfig {
    return this.store.core.projectGoals[projectId] ?? createProjectGoalConfig(projectId);
  }

  update(projectId: string, updates: Partial<ProjectGoalConfig>): ProjectGoalConfig {
    const current = this.ensure(projectId);
    const next = { ...current, ...updates, projectId, updatedAt: Date.now() };
    validateDateRange(next.startDate, next.targetDate);
    this.store.mutateCore((core) => { core.projectGoals[projectId] = next; }, true);
    return next;
  }

  removeConfig(projectId: string): void {
    this.store.mutateCore((core) => {
      delete core.projectGoals[projectId];
      core.deletedEntities.push({ entityType: 'project_config', entityId: projectId, deletedAt: Date.now() });
    }, true);
  }
}

export class MilestoneService {
  constructor(private store: GoalsStore) {}

  create(projectId: string, title: string, input: Partial<GoalMilestone> = {}): GoalMilestone {
    assertNonEmpty(title, 'Milestone title');
    const order = Object.values(this.store.core.milestones).filter((item) => item.projectId === projectId).length;
    const milestone = createMilestone(projectId, title, order, input);
    this.store.mutateCore((core) => { core.milestones[milestone.id] = milestone; }, true);
    return milestone;
  }

  update(id: string, updates: Partial<GoalMilestone>): GoalMilestone {
    const current = this.store.core.milestones[id];
    if (!current) throw new Error('Milestone not found.');
    const next = { ...current, ...updates, id, projectId: current.projectId, title: (updates.title ?? current.title).trim(), taskIds: unique(updates.taskIds ?? current.taskIds), updatedAt: Date.now() };
    assertNonEmpty(next.title, 'Milestone title');
    this.store.mutateCore((core) => { core.milestones[id] = next; }, true);
    return next;
  }

  delete(id: string): void {
    if (!this.store.core.milestones[id]) return;
    this.store.mutateCore((core) => {
      delete core.milestones[id];
      core.deletedEntities.push({ entityType: 'milestone', entityId: id, deletedAt: Date.now() });
      normalizeOrders(core.milestones);
    }, true);
  }

  moveTask(projectId: string, taskId: string, milestoneId: string | null, beforeTaskId?: string | null): void {
    this.store.mutateCore((core) => {
      const projectMilestones = Object.values(core.milestones).filter((item) => item.projectId === projectId);
      projectMilestones.forEach((item) => { item.taskIds = item.taskIds.filter((id) => id !== taskId); item.updatedAt = Date.now(); });
      if (!milestoneId) return;
      const target = core.milestones[milestoneId];
      if (!target || target.projectId !== projectId) throw new Error('Milestone does not belong to this project.');
      const index = beforeTaskId ? target.taskIds.indexOf(beforeTaskId) : -1;
      if (index >= 0) target.taskIds.splice(index, 0, taskId);
      else target.taskIds.push(taskId);
    }, true);
  }

  reorder(projectId: string, milestoneIds: string[]): void {
    this.store.mutateCore((core) => {
      milestoneIds.forEach((id, order) => { const item = core.milestones[id]; if (item?.projectId === projectId) { item.order = order; item.updatedAt = Date.now(); } });
    }, true);
  }
}

const normalizeOrders = (milestones: Record<string, GoalMilestone>): void => {
  const groups = new Map<string, GoalMilestone[]>();
  Object.values(milestones).forEach((item) => { const list = groups.get(item.projectId) ?? []; list.push(item); groups.set(item.projectId, list); });
  groups.forEach((items) => items.sort((a, b) => a.order - b.order).forEach((item, order) => { item.order = order; }));
};

export class SettingsService {
  constructor(private store: GoalsStore) {}
  update(updates: Partial<GoalsSettings>): void {
    this.store.mutateCore((core) => { core.settings = { ...DEFAULT_SETTINGS, ...core.settings, ...updates, healthThresholds: { ...core.settings.healthThresholds, ...(updates.healthThresholds ?? {}) } }; }, true);
  }
}
