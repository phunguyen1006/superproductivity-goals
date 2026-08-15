import type { GoalsCoreData, GoalsDataBundle, NativeData, NativeIndexes, ProjectGoalDerived } from '../domain/types';
import { createEmptyCore, createProjectGoalConfig } from '../domain/defaults';
import { calculateGoalHealth } from '../engine/healthEngine';
import { calculateMilestoneProgress, calculateProjectProgress, projectTasks } from '../engine/progressEngine';
import { GoalsPersistence } from '../persistence/persistence';

export interface StoreStatus {
  loading: boolean;
  saving: boolean;
  error: string | null;
  recoveryWarnings: string[];
  lastSavedAt: number | null;
}

export class GoalsStore {
  core: GoalsCoreData = createEmptyCore();
  status: StoreStatus = { loading: true, saving: false, error: null, recoveryWarnings: [], lastSavedAt: null };
  private listeners = new Set<() => void>();
  private saveTimer: number | null = null;
  private persistence = new GoalsPersistence();

  subscribe(listener: () => void): () => void { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  notify(): void { this.listeners.forEach((listener) => listener()); }

  async initialize(): Promise<void> {
    this.status.loading = true; this.notify();
    try {
      const loaded = await this.persistence.load();
      this.core = loaded.core;
      this.status.recoveryWarnings = loaded.warnings;
      this.status.error = null;
    } catch (error) {
      this.status.error = error instanceof Error ? error.message : 'Unable to load Goals data.';
    } finally { this.status.loading = false; this.notify(); }
  }

  async reloadFromSync(): Promise<void> {
    try {
      const loaded = await this.persistence.load();
      if (loaded.core.revision >= this.core.revision) this.core = loaded.core;
      this.status.recoveryWarnings = loaded.warnings;
      this.status.error = null;
      this.notify();
    } catch (error) { this.status.error = `Sync reload failed: ${error instanceof Error ? error.message : 'unknown error'}`; this.notify(); }
  }

  mutateCore(mutator: (draft: GoalsCoreData) => void, immediate = false): void {
    const draft = structuredClone(this.core);
    mutator(draft);
    draft.revision += 1;
    draft.updatedAt = Date.now();
    this.core = draft;
    this.notify();
    this.scheduleSave(immediate ? 0 : 250);
  }

  async flush(): Promise<void> {
    if (this.saveTimer !== null) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    await this.save();
  }

  deriveAll(native: NativeData, indexes: NativeIndexes): ProjectGoalDerived[] {
    return native.projects.filter((project) => !isInboxProject(project)).map((project) => {
      const config = this.core.projectGoals[project.id] ?? createProjectGoalConfig(project.id, {}, project.created ?? Date.now());
      const tasks = projectTasks(project.id, indexes);
      const progress = calculateProjectProgress(project.id, indexes, this.core.settings.dueSoonDays);
      const milestones = Object.values(this.core.milestones)
        .filter((item) => item.projectId === project.id)
        .sort((a, b) => a.order - b.order)
        .map((milestone) => ({
          milestone,
          tasks: milestone.taskIds
            .map((id) => indexes.taskById.get(id))
            .filter((task): task is NonNullable<typeof task> => Boolean(task) && task?.projectId === project.id && !task.parentId),
          progress: calculateMilestoneProgress(milestone, indexes, this.core.settings.dueSoonDays),
        }));
      const assignedIds = new Set(milestones.flatMap((item) => item.milestone.taskIds));
      const unassignedTasks = tasks.filter((task) => !assignedIds.has(task.id));
      return {
        project,
        config,
        tasks,
        progress,
        health: calculateGoalHealth(config, progress.progress, progress.total > 0, this.core.settings.healthThresholds, Boolean(project.isArchived)),
        milestones,
        unassignedTasks,
        assignedCount: tasks.filter((task) => assignedIds.has(task.id)).length,
      };
    });
  }

  async exportData(): Promise<void> { await this.persistence.exportBundle(this.core); }

  async importData(bundle: GoalsDataBundle, mode: 'merge' | 'replace'): Promise<void> {
    if (mode === 'replace') await this.exportData();
    this.core = mode === 'replace' ? structuredClone(bundle.core) : mergeCore(this.core, bundle.core);
    this.core.revision += 1;
    this.notify();
    await this.flush();
  }

  resetError(): void { this.status.error = null; this.notify(); }

  private scheduleSave(delay: number): void {
    if (this.saveTimer !== null) clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => { this.saveTimer = null; void this.save(); }, delay);
  }

  private async save(): Promise<void> {
    this.status.saving = true; this.notify();
    try { await this.persistence.saveCore(this.core); this.status.lastSavedAt = Date.now(); this.status.error = null; }
    catch (error) { this.status.error = error instanceof Error ? error.message : 'Failed to save goal data.'; }
    finally { this.status.saving = false; this.notify(); }
  }
}

const newerMap = <T extends { updatedAt?: number; createdAt?: number }>(a: Record<string, T>, b: Record<string, T>): Record<string, T> => {
  const merged = structuredClone(a);
  for (const [id, incoming] of Object.entries(b)) {
    const existing = merged[id];
    if (!existing || (incoming.updatedAt ?? incoming.createdAt ?? 0) >= (existing.updatedAt ?? existing.createdAt ?? 0)) merged[id] = structuredClone(incoming);
  }
  return merged;
};

export const isInboxProject = (project: { id: string; title: string; icon?: string | null }): boolean => {
  const normalize = (value: string | null | undefined): string => (value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
  return normalize(project.id) === 'inboxproject' || normalize(project.title) === 'inbox' || normalize(project.icon) === 'inbox';
};

const mergeCore = (current: GoalsCoreData, incoming: GoalsCoreData): GoalsCoreData => ({
  ...current,
  projectGoals: newerMap(current.projectGoals, incoming.projectGoals),
  milestones: newerMap(current.milestones, incoming.milestones),
  settings: incoming.updatedAt >= current.updatedAt ? structuredClone(incoming.settings) : current.settings,
  deletedEntities: [...current.deletedEntities, ...incoming.deletedEntities].sort((a, b) => a.deletedAt - b.deletedAt).slice(-1000),
});
