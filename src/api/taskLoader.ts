import type { Project, Task } from '@super-productivity/plugin-api';
import type { NativeData, NativeIndexes } from '../domain/types';
import { getPluginApi } from './pluginApi';

const emptyData = (): NativeData => ({ tasks: [], archivedTasks: [], projects: [], tags: [], loadedAt: Date.now() });

export const loadNativeData = async (): Promise<NativeData> => {
  const api = getPluginApi();
  if (!api) return emptyData();
  const [tasks, archivedTasks, projects] = await Promise.all([
    api.getTasks().catch(() => [] as Task[]),
    typeof api.getArchivedTasks === 'function' ? api.getArchivedTasks().catch(() => [] as Task[]) : Promise.resolve([] as Task[]),
    api.getAllProjects().catch(() => [] as Project[]),
  ]);
  return { tasks, archivedTasks, projects, tags: [], loadedAt: Date.now() };
};

export const buildNativeIndexes = (data: NativeData): NativeIndexes => {
  const taskById = new Map<string, Task>();
  const archivedTaskIds = new Set<string>();
  for (const task of data.archivedTasks) {
    taskById.set(task.id, task);
    archivedTaskIds.add(task.id);
  }
  for (const task of data.tasks) taskById.set(task.id, task);

  const tasksByProject = new Map<string, Set<string>>();
  const tasksByTag = new Map<string, Set<string>>();
  for (const task of taskById.values()) {
    if (task.projectId) {
      const set = tasksByProject.get(task.projectId) ?? new Set<string>();
      set.add(task.id);
      tasksByProject.set(task.projectId, set);
    }
    for (const tagId of task.tagIds ?? []) {
      const set = tasksByTag.get(tagId) ?? new Set<string>();
      set.add(task.id);
      tasksByTag.set(tagId, set);
    }
  }
  for (const project of data.projects) {
    const set = tasksByProject.get(project.id) ?? new Set<string>();
    [...(project.taskIds ?? []), ...(project.backlogTaskIds ?? [])].forEach((id) => set.add(id));
    tasksByProject.set(project.id, set);
  }
  for (const tag of data.tags) {
    const set = tasksByTag.get(tag.id) ?? new Set<string>();
    (tag.taskIds ?? []).forEach((id) => set.add(id));
    tasksByTag.set(tag.id, set);
  }
  return {
    taskById,
    archivedTaskIds,
    tasksByProject,
    tasksByTag,
    projectById: new Map(data.projects.map((project) => [project.id, project])),
    tagById: new Map(data.tags.map((tag) => [tag.id, tag])),
  };
};

export class NativeDataStore {
  data: NativeData = emptyData();
  indexes: NativeIndexes = buildNativeIndexes(this.data);
  private listeners = new Set<() => void>();
  private refreshPromise: Promise<void> | null = null;
  private refreshTimer: number | null = null;

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async refresh(): Promise<void> {
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = (async () => {
      this.data = await loadNativeData();
      this.indexes = buildNativeIndexes(this.data);
      this.listeners.forEach((listener) => listener());
    })().finally(() => {
      this.refreshPromise = null;
    });
    return this.refreshPromise;
  }

  scheduleRefresh(delay = 250): void {
    if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer);
    this.refreshTimer = window.setTimeout(() => {
      this.refreshTimer = null;
      void this.refresh();
    }, delay);
  }
}
