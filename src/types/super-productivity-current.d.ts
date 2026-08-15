import type { PluginHooks } from '@super-productivity/plugin-api';

declare module '@super-productivity/plugin-api' {
  interface Task {
    dueDay?: string | null;
  }

  interface Project {
    isDone?: boolean;
    doneOn?: number | null;
  }

  interface PluginAPI {
    readonly Hooks: typeof PluginHooks;
    persistDataSynced(dataStr: string, key?: string): Promise<void>;
    loadSyncedData(key?: string): Promise<string | null>;
    getArchivedTasks(): Promise<Task[]>;
    getAppState(): Promise<PluginAppState>;
    selectTask(taskId: string): Promise<void>;
    addProject(projectData: Partial<Project>): Promise<string>;
    updateProject(projectId: string, updates: Partial<Project>): Promise<void>;
    downloadFile(filename: string, data: string): Promise<void>;
  }

  interface PluginCreateTaskData {
    dueDay?: string | null;
  }
}

export {};
