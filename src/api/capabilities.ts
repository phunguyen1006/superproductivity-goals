import { getPluginApi } from './pluginApi';

export interface PluginCapabilities {
  hostRuntime: boolean;
  syncedPersistence: boolean;
  keyedPersistence: boolean;
  archivedTasks: boolean;
  taskCreation: boolean;
  taskUpdate: boolean;
  taskEvents: boolean;
  projectEvents: boolean;
  projectCreation: boolean;
  projectUpdate: boolean;
  appState: boolean;
  taskNavigation: boolean;
  notifications: boolean;
  downloads: boolean;
  pluginToPlugin: false;
  platform: string;
  appVersion: string;
}

export const detectCapabilities = (): PluginCapabilities => {
  const api = getPluginApi();
  const has = (name: string): boolean => Boolean(api && typeof (api as unknown as Record<string, unknown>)[name] === 'function');
  return {
    hostRuntime: Boolean(api),
    syncedPersistence: has('persistDataSynced') && has('loadSyncedData'),
    keyedPersistence: has('persistDataSynced') && has('loadSyncedData'),
    archivedTasks: has('getArchivedTasks'),
    taskCreation: has('addTask'),
    taskUpdate: has('updateTask'),
    taskEvents: has('registerHook'),
    projectEvents: has('registerHook'),
    projectCreation: has('addProject'),
    projectUpdate: has('updateProject'),
    appState: has('getAppState'),
    taskNavigation: has('selectTask'),
    notifications: has('notify'),
    downloads: has('downloadFile') || Boolean(api),
    pluginToPlugin: false,
    platform: api?.cfg?.platform ?? 'browser-preview',
    appVersion: api?.cfg?.appVersion ?? 'not-connected',
  };
};
